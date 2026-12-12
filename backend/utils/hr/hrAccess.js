const { Op } = require('sequelize');
const db = require('../../database');

/**
 * HR permission names. They follow the existing Title Case naming used by
 * the rest of the RBAC (e.g. "View Employees"), mapped from the hr.* identifiers
 * in the assignment brief.
 */
const HR = {
    DASHBOARD: 'View HR Dashboard', // hr.dashboard.view
    EMP_VIEW: 'View Employees', // hr.employees.view
    EMP_ADD: 'Add Employees', // hr.employees.create
    EMP_EDIT: 'Edit Employees', // hr.employees.update
    EMP_ARCHIVE: 'Archive Employees', // hr.employees.archive
    DOCS: 'Manage Employee Documents',
    DEPTS: 'Manage Departments', // hr.departments.manage
    POSITIONS: 'Manage Positions', // hr.positions.manage
    ATT_VIEW: 'View Attendance', // hr.attendance.view
    ATT_MANAGE: 'Manage Attendance', // hr.attendance.manage
    LEAVE_VIEW: 'View Leave', // hr.leave.view
    LEAVE_REQUEST: 'Request Leave', // hr.leave.request
    LEAVE_APPROVE: 'Approve Leave', // hr.leave.approve
    SAL_VIEW: 'View Salary', // hr.salary.view
    SAL_MANAGE: 'Manage Salary', // hr.salary.manage
    PAY_VIEW: 'View Payroll', // hr.payroll.view
    PAY_CREATE: 'Create Payroll', // hr.payroll.create
    PAY_CALC: 'Calculate Payroll', // hr.payroll.calculate
    PAY_APPROVE: 'Approve Payroll', // hr.payroll.approve
    PAY_FINALIZE: 'Finalize Payroll', // hr.payroll.finalize
    PAY_PAY: 'Record Payroll Payments', // hr.payroll.pay
    PAYSLIPS: 'View Payslips', // hr.payslips.view (all employees)
    LOANS: 'Manage Loans', // hr.loans.manage
    RECRUIT: 'Manage Recruitment', // hr.recruitment.manage
    REPORTS: 'View HR Reports', // hr.reports.view
    SETTINGS: 'Manage HR Settings', // hr.settings.manage
    SELF: 'Employee Self Service',
    TEAM: 'Manage Team', // department manager scope
};

const perms = (req) => req?.user?.permissions || [];
const can = (req, ...names) => names.some((n) => perms(req).includes(n));
const isSuperAdmin = (req) => Boolean(req?.tenant?.isSuperAdmin);

class HrError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}

/** Ownership filter for every HR query. Super Admin sees all organisations. */
function scopeWhere(req) {
    if (isSuperAdmin(req)) return {};
    const companyId = req?.tenant?.companyId ?? req?.user?.company ?? null;
    const clientId = req?.tenant?.clientId ?? req?.user?.client ?? null;
    if (!companyId) return { id: -1 }; // no organisation → no HR data
    return { record_company_id: companyId, record_client_id: clientId };
}

/** Ownership + author stamp for new HR records. */
function stamp(req) {
    return {
        record_client_id: req?.tenant?.clientId ?? req?.user?.client ?? null,
        record_company_id: req?.tenant?.companyId ?? req?.user?.company ?? null,
        added_by: req?.user?.id ?? null,
        updated_by: req?.user?.id ?? null,
    };
}

function belongsToScope(req, record) {
    if (!record) return false;
    if (isSuperAdmin(req)) return true;
    const companyId = req?.tenant?.companyId ?? req?.user?.company ?? null;
    return companyId != null && Number(record.record_company_id) === Number(companyId);
}

/** Load a record by id inside the caller's organisation, or throw 404. */
async function findScoped(Model, req, id, options = {}) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) throw new HrError('Invalid id', 400);
    const record = await Model.findOne({
        ...options,
        where: { ...(options.where || {}), id: numericId, ...scopeWhere(req) },
    });
    if (!record) throw new HrError(`${Model.name.replace(/^Hr/, '')} not found`, 404);
    return record;
}

/** The HR employee record linked to the signed-in user (Users.employee_id). */
async function getAuthEmployee(req, { required = false } = {}) {
    const Employee = require('../../models/Employee');
    const [rows] = await db.query('SELECT employee_id, record_company_id FROM Users WHERE id = ? LIMIT 1', {
        replacements: [req?.user?.id ?? 0],
    });
    const employeeId = rows?.[0]?.employee_id;
    let employee = employeeId ? await Employee.findByPk(employeeId) : null;
    // A link that crosses organisations is never honoured.
    if (employee && Number(employee.record_company_id) !== Number(rows[0].record_company_id)) employee = null;
    if (!employee && required) {
        throw new HrError('Your account is not linked to an employee record. Contact HR.', 403);
    }
    return employee;
}

/**
 * Which employees the caller may see.
 *  - HR-wide (View Employees / Super Admin): all employees in scope → { all: true }
 *  - Department manager (Manage Team): employees they manage directly or whose
 *    department they head → { ids: [...] }
 *  - Otherwise only themselves.
 */
async function employeeAccess(req, { hrPermission = HR.EMP_VIEW } = {}) {
    if (isSuperAdmin(req) || can(req, ...[].concat(hrPermission))) return { all: true, ids: null };
    const self = await getAuthEmployee(req);
    if (!self) return { all: false, ids: [] };
    const ids = new Set([self.id]);
    if (can(req, HR.TEAM)) {
        const [rows] = await db.query(
            `SELECT e.id FROM Employees e
             LEFT JOIN HrDepartments d ON d.id = e.department_id
             WHERE (e.manager_id = ? OR d.head_employee_id = ?) AND e.isRecordArchived = 0`,
            { replacements: [self.id, self.id] }
        );
        rows.forEach((r) => ids.add(r.id));
    }
    return { all: false, ids: [...ids], selfId: self.id };
}

/** Sequelize where-fragment restricting employee_id to what the caller may access. */
async function employeeFilter(req, field = 'employee_id', options) {
    const access = await employeeAccess(req, options);
    if (access.all) return {};
    return { [field]: { [Op.in]: access.ids.length ? access.ids : [-1] } };
}

async function assertEmployeeAccess(req, employeeId, options) {
    const access = await employeeAccess(req, options);
    if (access.all) return true;
    if (!access.ids.includes(Number(employeeId))) {
        throw new HrError('You are not authorized to access this employee', 403);
    }
    return true;
}

/** Wrap an async route handler: consistent JSON error shape used across the API. */
const handle = (fn) => async (req, res) => {
    try {
        await fn(req, res);
    } catch (err) {
        const status = err instanceof HrError ? err.status : 500;
        if (status === 500) console.error('[HR]', err);
        const message =
            err?.errors?.[0]?.message ||
            (err?.name === 'SequelizeUniqueConstraintError' ? 'A record with these details already exists' : null) ||
            err?.message ||
            'Something went wrong';
        res.status(status === 500 ? 500 : 200).json({ error: true, status, message });
    }
};

const pageParams = (req, defaultLimit = 25) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || defaultLimit));
    return { page, limit, offset: (page - 1) * limit };
};

const paged = ({ rows, count }, { page, limit }) => ({
    data: rows,
    meta: { total: count, page, limit, pages: Math.max(1, Math.ceil(count / limit)) },
});

module.exports = {
    HR,
    HrError,
    can,
    isSuperAdmin,
    scopeWhere,
    stamp,
    belongsToScope,
    findScoped,
    getAuthEmployee,
    employeeAccess,
    employeeFilter,
    assertEmployeeAccess,
    handle,
    pageParams,
    paged,
};
