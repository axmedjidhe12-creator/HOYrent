const express = require('express');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const Company = require('../../models/Company');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const { HR, HrError, can, isSuperAdmin, handle, scopeWhere } = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { sendExport } = require('../../utils/hr/exporters');
const { today, addDays } = require('../../utils/hr/workCalendar');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const { balancesFor, currentYear } = require('./LeaveController');
const v = require('../../utils/hr/validate');

const col = (label, key, width, align) => ({ label, key, width, ...(align ? { align } : {}) });
const EMPLOYEE_COLS = [col('Code', 'code', 60), col('Name', 'name', 140), col('Department', 'department', 110)];
const NAME = `e.code, CONCAT(e.first_name, ' ', e.last_name) AS name, COALESCE(d.name, 'Unassigned') AS department`;
const FROM = `FROM Employees e LEFT JOIN HrDepartments d ON d.id = e.department_id`;

const SALARY_PERMS = [HR.SAL_VIEW, HR.SAL_MANAGE];
const PAYROLL_PERMS = [HR.PAY_VIEW];
// Reports about people need HR-wide employee access (Finance gets financial reports only).
const PEOPLE_PERMS = [HR.EMP_VIEW];

/** SQL conditions shared by the reports. Values are always bound, never concatenated. */
function context(req) {
    const f = {
        from: v.date(req.query.date_from, { field: 'From' }),
        to: v.date(req.query.date_to, { field: 'To' }),
        department_id: v.id(req.query.department_id, { field: 'Department' }),
        employee_id: v.id(req.query.employee_id, { field: 'Employee' }),
        status: v.str(req.query.status, { field: 'Status', max: 30 }),
        currency: v.oneOf(req.query.currency, CURRENCIES, { field: 'Currency' }),
        run_id: v.id(req.query.run_id, { field: 'Payroll' }),
    };
    f.from = f.from || `${today().slice(0, 4)}-01-01`;
    f.to = f.to || today();
    const replacements = { ...f, companyId: req.tenant?.companyId ?? -1, today: today() };
    const org = (alias) => (isSuperAdmin(req) ? '' : `AND ${alias}.record_company_id = :companyId`);
    const employee = () =>
        `e.isRecordArchived = 0 ${org('e')} ${f.department_id ? 'AND e.department_id = :department_id' : ''} ${f.employee_id ? 'AND e.id = :employee_id' : ''}`;
    const run = async (sql) => (await db.query(sql, { replacements }))[0];
    return { f, org, employee, run };
}

const REPORTS = {
    directory: {
        title: 'Employee directory',
        columns: [...EMPLOYEE_COLS, col('Position', 'position', 100), col('Phone', 'phone', 80), col('Email', 'email', 140), col('Joined', 'join_date', 65), col('Status', 'status', 60)],
        rows: ({ employee, f, run }) =>
            run(`SELECT ${NAME}, p.title AS position, e.phone, e.email, e.join_date, e.status ${FROM}
                 LEFT JOIN HrPositions p ON p.id = e.position_id
                 WHERE ${employee()} ${f.status ? 'AND e.status = :status' : ''} ORDER BY e.code`),
    },
    distribution: {
        title: 'Employee distribution',
        columns: [col('Department', 'department', 180), col('Employment type', 'employee_type', 120), col('Employees', 'total', 80, 'right')],
        rows: ({ employee, run }) =>
            run(`SELECT COALESCE(d.name, 'Unassigned') AS department, e.employee_type, COUNT(*) AS total ${FROM}
                 WHERE ${employee()} AND e.status NOT IN ('resigned','terminated','retired')
                 GROUP BY department, e.employee_type ORDER BY department`),
    },
    status: {
        title: 'Employee status',
        columns: [...EMPLOYEE_COLS, col('Status', 'status', 80), col('Separation date', 'separation_date', 90), col('Probation ends', 'probation_end_date', 90)],
        rows: ({ employee, f, run }) =>
            run(`SELECT ${NAME}, e.status, e.separation_date, e.probation_end_date ${FROM}
                 WHERE ${employee()} ${f.status ? 'AND e.status = :status' : ''} ORDER BY e.status, e.code`),
    },
    turnover: {
        title: 'New hires and turnover',
        columns: [...EMPLOYEE_COLS, col('Event', 'event', 80), col('Date', 'date', 80), col('Status', 'status', 80)],
        rows: ({ employee, run }) =>
            run(`SELECT ${NAME}, 'Hired' AS event, e.join_date AS date, e.status ${FROM}
                   WHERE ${employee()} AND e.join_date BETWEEN :from AND :to
                 UNION ALL
                 SELECT ${NAME}, 'Left' AS event, e.separation_date AS date, e.status ${FROM}
                   WHERE ${employee()} AND e.separation_date BETWEEN :from AND :to
                 ORDER BY date DESC`),
    },
    attendance: {
        title: 'Attendance',
        columns: [...EMPLOYEE_COLS, col('Date', 'date', 70), col('In', 'check_in', 40), col('Out', 'check_out', 40), col('Hours', 'hours', 45, 'right'), col('Status', 'status', 60)],
        rows: ({ employee, f, org, run }) =>
            run(`SELECT ${NAME}, a.date, a.check_in, a.check_out, ROUND(a.worked_minutes / 60, 2) AS hours, a.status ${FROM}
                 JOIN HrAttendances a ON a.employee_id = e.id ${org('a')}
                 WHERE ${employee()} AND a.date BETWEEN :from AND :to ${f.status ? 'AND a.status = :status' : ''}
                 ORDER BY a.date DESC, e.code LIMIT 5000`),
    },
    absence: {
        title: 'Absence and lateness',
        columns: [...EMPLOYEE_COLS, col('Absent', 'absent', 55, 'right'), col('Late', 'late', 45, 'right'), col('Late minutes', 'late_minutes', 75, 'right'), col('Half days', 'half_days', 60, 'right')],
        rows: ({ employee, org, run }) =>
            run(`SELECT ${NAME}, SUM(a.status = 'absent') AS absent, SUM(a.status = 'late') AS late,
                        SUM(a.late_minutes) AS late_minutes, SUM(a.status = 'half_day') AS half_days ${FROM}
                 JOIN HrAttendances a ON a.employee_id = e.id ${org('a')}
                 WHERE ${employee()} AND a.date BETWEEN :from AND :to
                 GROUP BY e.id, e.code, name, department
                 HAVING absent + late + half_days > 0 ORDER BY absent DESC, late DESC`),
    },
    leave_utilisation: {
        title: 'Leave utilisation',
        columns: [...EMPLOYEE_COLS, col('Leave type', 'leave_type', 100), col('From', 'start_date', 70), col('To', 'end_date', 70), col('Days', 'days', 40, 'right'), col('Status', 'status', 70)],
        rows: ({ employee, f, org, run }) => {
            const status = HrLeaveRequest.STATUSES.includes(f.status) ? 'AND l.status = :status' : "AND l.status = 'approved'";
            return run(`SELECT ${NAME}, t.name AS leave_type, l.start_date, l.end_date, l.days, l.status ${FROM}
                 JOIN HrLeaveRequests l ON l.employee_id = e.id ${org('l')}
                 JOIN HrLeaveTypes t ON t.id = l.leave_type_id
                 WHERE ${employee()} ${status} AND l.start_date <= :to AND l.end_date >= :from ORDER BY l.start_date DESC`);
        },
    },
    leave_balance: {
        title: 'Leave balances',
        columns: [col('Code', 'employee_code', 60), col('Name', 'employee_name', 140), col('Leave type', 'leave_type', 110), col('Entitled', 'entitled', 55, 'right'), col('Accrued', 'accrued', 55, 'right'), col('Carried', 'carried_forward', 55, 'right'), col('Adjusted', 'adjusted', 55, 'right'), col('Used', 'used', 45, 'right'), col('Remaining', 'remaining', 65, 'right')],
        rows: async ({ f }, req) => {
            const where = { ...scopeWhere(req), isRecordArchived: false };
            if (f.department_id) where.department_id = f.department_id;
            if (f.employee_id) where.id = f.employee_id;
            const employees = await Employee.findAll({ where, order: [['code', 'ASC']], limit: 500 });
            return balancesFor(req, employees, await currentYear(req));
        },
    },
    salary: {
        title: 'Salary expenditure',
        permissions: SALARY_PERMS,
        columns: [...EMPLOYEE_COLS, col('Currency', 'currency', 60), col('Monthly basic', 'basic_salary', 90, 'right')],
        rows: ({ employee, f, run }) =>
            run(`SELECT ${NAME}, e.salary_currency AS currency, e.basic_salary ${FROM}
                 WHERE ${employee()} AND e.status NOT IN ('resigned','terminated','retired') AND e.basic_salary IS NOT NULL
                 ${f.currency ? 'AND e.salary_currency = :currency' : ''} ORDER BY e.salary_currency, e.code`),
    },
    payroll_summary: {
        title: 'Payroll summary',
        permissions: PAYROLL_PERMS,
        columns: [col('Reference', 'reference', 85), col('From', 'start_date', 65), col('To', 'end_date', 65), col('Status', 'status', 75), col('Currency', 'currency', 50), col('Employees', 'employee_count', 60, 'right'), col('Earnings', 'total_earnings', 80, 'right'), col('Deductions', 'total_deductions', 80, 'right'), col('Net', 'total_net', 80, 'right'), col('Paid', 'total_paid', 80, 'right')],
        rows: ({ f, org, run }) =>
            run(`SELECT r.reference, r.start_date, r.end_date, r.status, r.currency, r.employee_count, r.total_earnings, r.total_deductions, r.total_net, r.total_paid
                 FROM HrPayrollRuns r WHERE r.status <> 'cancelled' ${org('r')} AND r.start_date <= :to AND r.end_date >= :from
                 ${f.run_id ? 'AND r.id = :run_id' : ''} ${f.currency ? 'AND r.currency = :currency' : ''} ORDER BY r.start_date DESC`),
    },
    payroll_payment: {
        title: 'Payroll payments',
        permissions: PAYROLL_PERMS,
        columns: [col('Payroll', 'reference', 85), col('Code', 'code', 55), col('Name', 'name', 130), col('Currency', 'currency', 50), col('Net', 'net_salary', 75, 'right'), col('Paid', 'paid_amount', 75, 'right'), col('Status', 'payment_status', 50), col('Payment reference', 'payment_reference', 120)],
        rows: ({ f, org, run }) =>
            run(`SELECT r.reference, i.employee_code AS code, i.employee_name AS name, i.currency, i.net_salary, i.paid_amount, i.payment_status, i.payment_reference
                 FROM HrPayrollItems i JOIN HrPayrollRuns r ON r.id = i.payroll_run_id
                 WHERE r.status IN ('finalized','partially_paid','paid') ${org('r')} AND r.start_date <= :to AND r.end_date >= :from
                 ${f.run_id ? 'AND r.id = :run_id' : ''} ${f.employee_id ? 'AND i.employee_id = :employee_id' : ''}
                 ${f.currency ? 'AND r.currency = :currency' : ''} ${f.status ? 'AND i.payment_status = :status' : ''}
                 ORDER BY r.start_date DESC, i.employee_code`),
    },
    loans: {
        title: 'Loans and advances outstanding',
        permissions: [HR.LOANS, HR.PAY_VIEW],
        columns: [...EMPLOYEE_COLS, col('Type', 'type', 55), col('Currency', 'currency', 55), col('Amount', 'amount', 75, 'right'), col('Outstanding', 'outstanding_balance', 80, 'right'), col('Installment', 'installment_amount', 75, 'right'), col('Status', 'status', 65)],
        rows: ({ employee, f, org, run }) =>
            run(`SELECT ${NAME}, l.type, l.currency, l.amount, l.outstanding_balance, l.installment_amount, l.status ${FROM}
                 JOIN HrLoans l ON l.employee_id = e.id ${org('l')}
                 WHERE ${employee()} ${f.status ? 'AND l.status = :status' : "AND l.status = 'disbursed'"}
                 ${f.currency ? 'AND l.currency = :currency' : ''} ORDER BY e.code`),
    },
    contract_expiry: {
        title: 'Contract expiry',
        columns: [...EMPLOYEE_COLS, col('Type', 'employee_type', 70), col('Contract start', 'contract_start_date', 80), col('Contract end', 'contract_end_date', 80), col('Days left', 'days_left', 60, 'right')],
        rows: ({ employee, run, f }) => {
            // Default window: already expired and expiring within 90 days.
            f.to = f.to && f.to > today() ? f.to : addDays(today(), 90);
            return run(`SELECT ${NAME}, e.employee_type, e.contract_start_date, e.contract_end_date, DATEDIFF(e.contract_end_date, :today) AS days_left ${FROM}
                 WHERE ${employee()} AND e.status NOT IN ('resigned','terminated','retired')
                   AND e.contract_end_date IS NOT NULL AND e.contract_end_date <= DATE_ADD(:today, INTERVAL 90 DAY) ORDER BY e.contract_end_date`);
        },
    },
};

const permitted = (req, report) => isSuperAdmin(req) || can(req, ...(report.permissions || PEOPLE_PERMS));

route.get('/', verifyRoles(Roles.hr_reportRoles), handle(async (req, res) => {
    res.json(Object.entries(REPORTS).filter(([, r]) => permitted(req, r)).map(([key, r]) => ({ key, title: r.title })));
}));

route.get('/:type', verifyRoles(Roles.hr_reportRoles), handle(async (req, res) => {
    const report = REPORTS[req.params.type];
    if (!report || !Object.prototype.hasOwnProperty.call(REPORTS, req.params.type)) throw new HrError('Unknown report', 404);
    if (!permitted(req, report)) throw new HrError('You do not have permission to view this report', 403);
    const ctx = context(req);
    const rows = await report.rows(ctx, req);
    const format = req.query.format;
    if (!['csv', 'pdf', 'xlsx'].includes(format)) {
        return res.json({ key: req.params.type, title: report.title, columns: report.columns, rows });
    }
    const company = req.tenant?.companyId ? await Company.findByPk(req.tenant.companyId) : null;
    await audit(req, { entity: 'report', action: 'export', summary: `${report.title} (${format})` });
    return sendExport(res, {
        format,
        filename: `hr-${req.params.type}-${today()}`,
        title: report.title,
        subtitle: `${ctx.f.from} to ${ctx.f.to} · ${rows.length} row(s)`,
        organisation: company?.name,
        columns: report.columns,
        rows,
    });
}));

module.exports = route;
