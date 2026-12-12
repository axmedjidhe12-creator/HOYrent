const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const HrWorkSchedule = require('../../models/HrWorkSchedule');
const HrEmploymentHistory = require('../../models/HrEmploymentHistory');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const HrSalaryHistory = require('../../models/HrSalaryHistory');
const HrAuditLog = require('../../models/HrAuditLog');
const HrAttendance = require('../../models/HrAttendance');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrPayrollItem = require('../../models/HrPayrollItem');
const HrLoan = require('../../models/HrLoan');
const User = require('../../models/User');
const {
    HR,
    HrError,
    can,
    isSuperAdmin,
    handle,
    scopeWhere,
    stamp,
    findScoped,
    employeeFilter,
    assertEmployeeAccess,
    pageParams,
    paged,
} = require('../../utils/hr/hrAccess');
const { audit, diff } = require('../../utils/hr/hrAudit');
const { presentEmployee } = require('../../utils/hr/employeePresenter');
const { notifyPermissionHolders, notifyEmployee } = require('../../utils/hr/hrNotify');
const { getUpload, savePrivateFile, sendPrivateFile, removePrivateFile } = require('../../utils/hr/hrFiles');
const { parseAmount } = require('../../utils/hr/money');
const { today } = require('../../utils/hr/workCalendar');
const v = require('../../utils/hr/validate');
const { CURRENCIES } = require('../../utils/hr/modelColumns');

const INCLUDE = [
    { model: HrDepartment, as: 'Department', attributes: ['id', 'name', 'head_employee_id'] },
    { model: HrPosition, as: 'Position', attributes: ['id', 'title', 'level'] },
    { model: Employee, as: 'Manager', attributes: ['id', 'code', 'first_name', 'last_name'] },
    { model: HrWorkSchedule, as: 'Schedule', attributes: ['id', 'name', 'start_time', 'end_time'] },
];
const fullName = (e) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' ');

/** Parse and validate the editable profile fields of an employee payload. */
function parseProfile(body, { partial = false } = {}) {
    const out = {};
    const set = (key, fn) => {
        if (partial && body[key] === undefined) return;
        out[key] = fn(body[key]);
    };
    set('first_name', (x) => v.str(x, { field: 'First name', required: !partial || x !== undefined }));
    set('middle_name', (x) => v.str(x, { field: 'Middle name' }));
    set('last_name', (x) => v.str(x, { field: 'Last name', required: !partial || x !== undefined }));
    set('gender', (x) => v.oneOf(x, ['Male', 'Female'], { field: 'Gender' }));
    set('date_of_birth', (x) => v.date(x, { field: 'Date of birth' }));
    set('national_id', (x) => v.str(x, { field: 'National ID', max: 60 }));
    set('passport_number', (x) => v.str(x, { field: 'Passport number', max: 60 }));
    set('marital_status', (x) => v.oneOf(x, ['single', 'married', 'divorced', 'widowed'], { field: 'Marital status' }));
    set('phone', (x) => v.phone(x, { field: 'Primary phone' }));
    set('alt_phone', (x) => v.phone(x, { field: 'Alternative phone' }));
    set('email', (x) => v.email(x));
    set('address', (x) => v.text(x, { field: 'Address' }));
    set('city', (x) => v.str(x, { field: 'City', max: 120 }));
    set('emergency_contact_name', (x) => v.str(x, { field: 'Emergency contact name' }));
    set('emergency_contact_relationship', (x) => v.str(x, { field: 'Emergency contact relationship', max: 60 }));
    set('emergency_contact_phone', (x) => v.phone(x, { field: 'Emergency contact phone' }));
    set('employee_type', (x) => v.oneOf(x, Employee.EMPLOYMENT_TYPES, { field: 'Employment type', required: false }) || 'full_time');
    set('join_date', (x) => v.date(x, { field: 'Hire date', required: !partial }));
    set('contract_start_date', (x) => v.date(x, { field: 'Contract start date' }));
    set('contract_end_date', (x) => v.date(x, { field: 'Contract end date' }));
    set('probation_end_date', (x) => v.date(x, { field: 'Probation end date' }));
    set('work_location', (x) => v.str(x, { field: 'Work location' }));
    set('skills', (x) => v.text(x, { field: 'Skills' }));
    set('work_experience_if_any', (x) => v.text(x, { field: 'Work experience' }));
    if (out.contract_start_date && out.contract_end_date && out.contract_end_date < out.contract_start_date) {
        throw new HrError('Contract end date cannot be before the contract start date');
    }
    if (out.employee_type === 'contract' && !partial && !out.contract_end_date) {
        throw new HrError('Contract employees need a contract end date');
    }
    if (out.date_of_birth && out.date_of_birth > today()) throw new HrError('Date of birth cannot be in the future');
    return out;
}

function parseFinancial(body) {
    const out = {};
    if (body.payment_method !== undefined) out.payment_method = v.oneOf(body.payment_method, Employee.PAYMENT_METHODS, { field: 'Payment method' });
    if (body.bank !== undefined) out.bank = v.str(body.bank, { field: 'Bank name' });
    if (body.account_holder_name !== undefined) out.account_holder_name = v.str(body.account_holder_name, { field: 'Account holder' });
    if (body.account_number !== undefined) out.account_number = v.str(body.account_number, { field: 'Account number', max: 60 });
    if (body.wallet_number !== undefined) out.wallet_number = v.str(body.wallet_number, { field: 'Mobile money number', max: 60 });
    return out;
}

/** Validate department / position / manager / schedule references belong to the same organisation. */
async function parseAssignments(req, body, employeeId = null, { partial = false } = {}) {
    const out = {};
    const scope = scopeWhere(req);
    if (!partial || body.department_id !== undefined) {
        out.department_id = v.id(body.department_id, { field: 'Department' });
        if (out.department_id && !(await HrDepartment.findOne({ where: { id: out.department_id, ...scope } }))) {
            throw new HrError('Department not found');
        }
    }
    if (!partial || body.position_id !== undefined) {
        out.position_id = v.id(body.position_id, { field: 'Position' });
        if (out.position_id) {
            const pos = await HrPosition.findOne({ where: { id: out.position_id, ...scope } });
            if (!pos) throw new HrError('Position not found');
            const deptId = out.department_id !== undefined ? out.department_id : body.current_department_id;
            if (pos.department_id && deptId && Number(pos.department_id) !== Number(deptId)) {
                throw new HrError('The selected position belongs to a different department');
            }
        }
    }
    if (!partial || body.manager_id !== undefined) {
        out.manager_id = v.id(body.manager_id, { field: 'Reporting manager' });
        if (out.manager_id) {
            if (employeeId && Number(out.manager_id) === Number(employeeId)) throw new HrError('An employee cannot report to themselves');
            const mgr = await Employee.findOne({ where: { id: out.manager_id, ...scope, isRecordArchived: false } });
            if (!mgr) throw new HrError('Reporting manager not found');
            // Prevent reporting cycles (A → B → A)
            let cursor = mgr;
            for (let depth = 0; cursor?.manager_id && depth < 50; depth += 1) {
                if (Number(cursor.manager_id) === Number(employeeId)) throw new HrError('This manager assignment would create a reporting cycle');
                cursor = await Employee.findByPk(cursor.manager_id, { attributes: ['id', 'manager_id'] });
            }
        }
    }
    if (!partial || body.schedule_id !== undefined) {
        out.schedule_id = v.id(body.schedule_id, { field: 'Working schedule' });
        if (out.schedule_id && !(await HrWorkSchedule.findOne({ where: { id: out.schedule_id, ...scope } }))) {
            throw new HrError('Working schedule not found');
        }
    }
    return out;
}

async function linkUser(req, employee, userId, transaction) {
    const user = await User.findOne({ where: { id: userId }, transaction });
    if (!user) throw new HrError('User account not found');
    if (!isSuperAdmin(req) && Number(user.record_company_id) !== Number(employee.record_company_id)) {
        throw new HrError('The user account belongs to another organisation');
    }
    const [rows] = await db.query('SELECT employee_id FROM Users WHERE id = ?', { replacements: [userId], transaction });
    const current = rows?.[0]?.employee_id;
    if (current && Number(current) !== Number(employee.id)) throw new HrError('This user account is already linked to another employee');
    // One account per employee: unlink any previous account first.
    await db.query('UPDATE Users SET employee_id = NULL WHERE employee_id = ? AND id <> ?', { replacements: [employee.id, userId], transaction });
    await db.query('UPDATE Users SET employee_id = ? WHERE id = ?', { replacements: [employee.id, userId], transaction });
}

async function linkedUser(employeeId) {
    const [rows] = await db.query(
        `SELECT u.id, u.username, u.email, r.role FROM Users u LEFT JOIN Roles r ON r.id = u.role_id WHERE u.employee_id = ? LIMIT 1`,
        { replacements: [employeeId] }
    );
    return rows?.[0] || null;
}

async function addHistory(req, employee, { change_type, from_value, to_value, effective_date, notes }, transaction) {
    return HrEmploymentHistory.create(
        {
            employee_id: employee.id,
            change_type,
            from_value: from_value == null ? null : String(from_value),
            to_value: to_value == null ? null : String(to_value),
            effective_date: effective_date || today(),
            notes: notes || null,
            ...stamp(req),
        },
        { transaction }
    );
}

// ——— List ———
route.get(
    '/',
    verifyRoles(Roles.hr_employee_viewRoles),
    handle(async (req, res) => {
        const p = pageParams(req);
        const where = { ...scopeWhere(req), ...(await employeeFilter(req, 'id')) };
        const q = String(req.query.search || '').trim();
        if (q) {
            where[Op.or] = ['first_name', 'last_name', 'code', 'email', 'phone'].map((f) => ({ [f]: { [Op.like]: `%${q}%` } }));
        }
        if (req.query.department_id) where.department_id = v.id(req.query.department_id);
        if (req.query.position_id) where.position_id = v.id(req.query.position_id);
        if (req.query.status) where.status = v.oneOf(req.query.status, Employee.EMPLOYMENT_STATUSES, { field: 'Status' });
        if (req.query.employee_type) where.employee_type = v.oneOf(req.query.employee_type, Employee.EMPLOYMENT_TYPES);
        const archived = req.query.archived;
        if (archived === 'only') where.isRecordArchived = true;
        else if (archived !== 'all') where.isRecordArchived = false;

        const sortable = ['code', 'first_name', 'join_date', 'status', 'createdAt'];
        const sort = sortable.includes(req.query.sort) ? req.query.sort : 'code';
        const dir = req.query.dir === 'desc' ? 'DESC' : 'ASC';
        const result = await Employee.findAndCountAll({
            where,
            include: INCLUDE,
            order: [[sort, dir]],
            limit: p.limit,
            offset: p.offset,
            distinct: true,
        });
        const out = paged(result, p);
        out.data = result.rows.map((e) => presentEmployee(e, req));
        res.json(out);
    })
);

// ——— Detail ———
route.get(
    '/:id',
    verifyRoles(Roles.hr_employee_viewRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id, { include: INCLUDE });
        await assertEmployeeAccess(req, employee.id);
        const [user, directReports, documentsCount] = await Promise.all([
            linkedUser(employee.id),
            Employee.count({ where: { manager_id: employee.id, isRecordArchived: false } }),
            HrEmployeeDocument.count({ where: { employee_id: employee.id, isRecordArchived: false } }),
        ]);
        res.json({
            ...presentEmployee(employee, req),
            linked_user: user,
            direct_reports: directReports,
            documents_count: documentsCount,
            permissions: {
                canEdit: can(req, HR.EMP_EDIT) || isSuperAdmin(req),
                canArchive: can(req, HR.EMP_ARCHIVE) || isSuperAdmin(req),
                canViewSalary: can(req, HR.SAL_VIEW, HR.SAL_MANAGE) || isSuperAdmin(req),
                canManageSalary: can(req, HR.SAL_MANAGE) || isSuperAdmin(req),
                canManageDocuments: can(req, HR.DOCS) || isSuperAdmin(req),
                canViewPayroll: can(req, HR.PAY_VIEW, HR.PAYSLIPS) || isSuperAdmin(req),
            },
        });
    })
);

// ——— Create ———
route.post(
    '/',
    verifyRoles(Roles.hr_employee_createRoles),
    handle(async (req, res) => {
        const body = req.body || {};
        const profile = parseProfile(body);
        const assignments = await parseAssignments(req, body);
        const salaryAllowed = can(req, HR.SAL_MANAGE) || isSuperAdmin(req);
        const financial = salaryAllowed ? parseFinancial(body) : {};
        const basic = salaryAllowed && body.basic_salary !== undefined && body.basic_salary !== ''
            ? parseAmount(body.basic_salary, { field: 'Basic salary' })
            : null;
        const currency = v.oneOf(body.salary_currency, CURRENCIES, { field: 'Salary currency' }) || 'ETB';
        const status = v.oneOf(body.status, ['active', 'on_probation'], { field: 'Initial status' }) || (profile.probation_end_date ? 'on_probation' : 'active');
        const userId = v.id(body.user_id, { field: 'User account' });
        if (!salaryAllowed && (body.basic_salary || body.account_number)) {
            // Silently ignoring would hide a mistake; say why it was not saved.
            throw new HrError('You do not have permission to set salary or bank details. Leave them empty.', 403);
        }

        const employee = await db.transaction(async (t) => {
            const created = await Employee.create(
                {
                    ...profile,
                    ...assignments,
                    ...financial,
                    basic_salary: basic,
                    salary_currency: currency,
                    status,
                    ...stamp(req),
                },
                { transaction: t }
            );
            await addHistory(req, created, { change_type: 'hired', to_value: status, effective_date: profile.join_date, notes: 'Employee registered' }, t);
            if (basic) {
                await HrSalaryHistory.create(
                    {
                        employee_id: created.id,
                        previous_salary: null,
                        new_salary: basic,
                        currency,
                        effective_date: profile.join_date,
                        change_type: 'initial',
                        reason: 'Starting salary',
                        ...stamp(req),
                    },
                    { transaction: t }
                );
            }
            if (userId) await linkUser(req, created, userId, t);
            await audit(req, { entity: 'employee', entity_id: created.id, employee_id: created.id, action: 'create', summary: `Registered ${fullName(created)} (${created.code})` }, t);
            return created;
        });

        await notifyPermissionHolders(req, {
            permissions: [HR.EMP_VIEW],
            message: `New employee registered: ${fullName(employee)} (${employee.code})`,
            link: `/hr/employees/${employee.id}`,
        });
        res.json({ message: 'Employee created', employee: presentEmployee(employee, req) });
    })
);

// ——— Update profile / employment details ———
route.put(
    '/:id',
    verifyRoles(Roles.hr_employee_updateRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        if (employee.isRecordArchived) throw new HrError('Restore this employee before editing');
        const body = req.body || {};
        const profile = parseProfile(body, { partial: true });
        const assignments = await parseAssignments(req, { ...body, current_department_id: employee.department_id }, employee.id, { partial: true });
        const salaryAllowed = can(req, HR.SAL_MANAGE) || isSuperAdmin(req);
        const financial = salaryAllowed ? parseFinancial(body) : {};
        if (body.basic_salary !== undefined && String(body.basic_salary) !== String(employee.basic_salary ?? '')) {
            throw new HrError('Change salary through Salary & Compensation so the change is approved and recorded in salary history');
        }
        const effective = v.date(body.effective_date, { field: 'Effective date' }) || today();
        const before = employee.toJSON();
        const changes = { ...profile, ...assignments, ...financial };
        if (Object.keys(financial).length === 0 && ['payment_method', 'bank', 'account_number'].some((k) => body[k] !== undefined) && !salaryAllowed) {
            throw new HrError('You do not have permission to change bank or payment details', 403);
        }

        await db.transaction(async (t) => {
            await employee.update({ ...changes, updated_by: req.user.id }, { transaction: t });
            const tracked = [
                ['department_id', 'department_transfer'],
                ['position_id', 'position_change'],
                ['manager_id', 'manager_change'],
                ['contract_end_date', 'contract_change'],
            ];
            for (const [field, type] of tracked) {
                if (changes[field] !== undefined && String(before[field] ?? '') !== String(changes[field] ?? '')) {
                    await addHistory(req, employee, { change_type: type, from_value: before[field], to_value: changes[field], effective_date: effective, notes: v.text(body.change_notes) }, t);
                }
            }
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'update', summary: `Updated ${fullName(employee)}`, changes: diff(before, employee.toJSON(), Object.keys(changes)) }, t);
        });
        res.json({ message: 'Employee updated', employee: presentEmployee(employee, req) });
    })
);

// ——— Employment status ———
route.post(
    '/:id/status',
    verifyRoles(Roles.hr_employee_updateRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const status = v.oneOf(req.body?.status, Employee.EMPLOYMENT_STATUSES, { field: 'Status', required: true });
        const effective = v.date(req.body?.effective_date, { field: 'Effective date' }) || today();
        const reason = v.text(req.body?.reason, { field: 'Reason', required: Employee.SEPARATED_STATUSES.includes(status) });
        if (status === employee.status) throw new HrError('The employee already has this status');
        const before = employee.status;
        await db.transaction(async (t) => {
            employee.status = status;
            employee.separation_date = Employee.SEPARATED_STATUSES.includes(status) ? effective : null;
            employee.updated_by = req.user.id;
            await employee.save({ transaction: t });
            await addHistory(req, employee, { change_type: 'status_change', from_value: before, to_value: status, effective_date: effective, notes: reason }, t);
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'status_change', summary: `${before} → ${status}`, changes: { status: { from: before, to: status }, reason } }, t);
        });
        await notifyEmployee(req, employee.id, { message: `Your employment status was updated to ${status.replace('_', ' ')}`, link: '/my-hr' });
        res.json({ message: 'Status updated', employee: presentEmployee(employee, req) });
    })
);

// ——— Link / unlink login account ———
route.post(
    '/:id/link-user',
    verifyRoles(Roles.hr_employee_updateRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const userId = v.id(req.body?.user_id, { field: 'User account' });
        await db.transaction(async (t) => {
            if (userId) await linkUser(req, employee, userId, t);
            else await db.query('UPDATE Users SET employee_id = NULL WHERE employee_id = ?', { replacements: [employee.id], transaction: t });
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: userId ? 'link_user' : 'unlink_user', summary: userId ? `Linked user #${userId}` : 'Unlinked login account' }, t);
        });
        res.json({ message: userId ? 'Login account linked' : 'Login account unlinked', linked_user: await linkedUser(employee.id) });
    })
);

// ——— Archive / restore / delete ———
route.post(
    '/:id/archive',
    verifyRoles(Roles.hr_employee_archiveRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        if (employee.isRecordArchived) throw new HrError('Employee is already archived');
        const reason = v.text(req.body?.reason, { field: 'Reason', required: true });
        const [rows] = await db.query(
            `SELECT r.reference FROM HrPayrollItems i JOIN HrPayrollRuns r ON r.id = i.payroll_run_id
             WHERE i.employee_id = ? AND r.status IN ('draft','calculated','under_review','approved') LIMIT 1`,
            { replacements: [employee.id] }
        );
        if (rows.length) throw new HrError(`Remove this employee from open payroll ${rows[0].reference} before archiving`);
        await db.transaction(async (t) => {
            await employee.update({ isRecordArchived: true, is_record_active: false, archived_reason: reason, updated_by: req.user.id }, { transaction: t });
            await addHistory(req, employee, { change_type: 'archived', notes: reason }, t);
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'archive', summary: reason }, t);
        });
        res.json({ message: 'Employee archived' });
    })
);

route.post(
    '/:id/restore',
    verifyRoles(Roles.hr_employee_archiveRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        if (!employee.isRecordArchived) throw new HrError('Employee is not archived');
        await db.transaction(async (t) => {
            await employee.update({ isRecordArchived: false, is_record_active: true, archived_reason: null, updated_by: req.user.id }, { transaction: t });
            await addHistory(req, employee, { change_type: 'restored' }, t);
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'restore' }, t);
        });
        res.json({ message: 'Employee restored' });
    })
);

/** Permanent delete is allowed only for records created by mistake (no history at all). */
route.delete(
    '/:id',
    verifyRoles(Roles.hr_employee_archiveRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const where = { employee_id: employee.id };
        const counts = await Promise.all([
            HrAttendance.count({ where }),
            HrLeaveRequest.count({ where }),
            HrPayrollItem.count({ where }),
            HrLoan.count({ where }),
            HrEmployeeDocument.count({ where }),
            HrSalaryHistory.count({ where }),
            HrEmploymentHistory.count({ where: { ...where, change_type: { [Op.ne]: 'hired' } } }),
        ]);
        const [linked] = await db.query('SELECT id FROM Users WHERE employee_id = ? LIMIT 1', { replacements: [employee.id] });
        // Only a record entered by mistake (nothing but its registration) may be deleted.
        if (linked.length || counts.some((c) => c > 0)) {
            throw new HrError('This employee has salary, attendance, leave, payroll, loan, document or account history. Archive the record instead.');
        }
        await db.transaction(async (t) => {
            await HrEmploymentHistory.destroy({ where, transaction: t });
            await audit(req, { entity: 'employee', entity_id: employee.id, action: 'delete', summary: `Deleted ${fullName(employee)} (${employee.code})` }, t);
            await employee.destroy({ transaction: t });
        });
        res.json({ message: 'Employee deleted' });
    })
);

// ——— History & audit ———
route.get(
    '/:id/history',
    verifyRoles(Roles.hr_employee_viewRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        await assertEmployeeAccess(req, employee.id);
        const [history, auditLog] = await Promise.all([
            HrEmploymentHistory.findAll({
                where: { employee_id: employee.id },
                include: [{ model: User, as: 'Actor', attributes: ['id', 'first_name', 'last_name', 'username'] }],
                order: [['createdAt', 'DESC']],
            }),
            can(req, HR.EMP_VIEW) || isSuperAdmin(req)
                ? HrAuditLog.findAll({
                      where: { employee_id: employee.id },
                      include: [{ model: User, as: 'Actor', attributes: ['id', 'first_name', 'last_name', 'username'] }],
                      order: [['createdAt', 'DESC']],
                      limit: 200,
                  })
                : [],
        ]);
        const salaryVisible = can(req, HR.SAL_VIEW, HR.SAL_MANAGE) || isSuperAdmin(req);
        res.json({
            history: history.filter((h) => salaryVisible || h.change_type !== 'salary_change'),
            audit: auditLog.filter((a) => salaryVisible || !String(a.action).startsWith('salary')),
        });
    })
);

// ——— Documents ———
route.get(
    '/:id/documents',
    verifyRoles([...Roles.hr_documentRoles]),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const docs = await HrEmployeeDocument.findAll({
            where: { employee_id: employee.id, isRecordArchived: false },
            attributes: { exclude: ['storage_key'] },
            order: [['createdAt', 'DESC']],
        });
        res.json(docs);
    })
);

route.post(
    '/:id/documents',
    verifyRoles(Roles.hr_documentRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const body = req.body || {};
        const document_type = v.oneOf(body.document_type, HrEmployeeDocument.DOCUMENT_TYPES, { field: 'Document type', required: true });
        const title = v.str(body.title, { field: 'Title', required: true });
        const issue_date = v.date(body.issue_date, { field: 'Issue date' });
        const expiry_date = v.date(body.expiry_date, { field: 'Expiry date' });
        if (issue_date && expiry_date && expiry_date < issue_date) throw new HrError('Expiry date cannot be before the issue date');
        const saved = await savePrivateFile(getUpload(req, 'file'), `employees/${employee.id}`);
        try {
            const doc = await db.transaction(async (t) => {
                const created = await HrEmployeeDocument.create(
                    { employee_id: employee.id, document_type, title, issue_date, expiry_date, visible_to_employee: v.bool(body.visible_to_employee, true), ...saved, ...stamp(req) },
                    { transaction: t }
                );
                await audit(req, { entity: 'document', entity_id: created.id, employee_id: employee.id, action: 'upload', summary: `${document_type}: ${title}` }, t);
                return created;
            });
            const out = doc.toJSON();
            delete out.storage_key;
            res.json({ message: 'Document uploaded', document: out });
        } catch (err) {
            removePrivateFile(saved.storage_key);
            throw err;
        }
    })
);

route.get(
    '/documents/:docId/download',
    verifyRoles(Roles.hr_documentRoles),
    handle(async (req, res) => {
        const doc = await findScoped(HrEmployeeDocument, req, req.params.docId);
        await audit(req, { entity: 'document', entity_id: doc.id, employee_id: doc.employee_id, action: 'download', summary: doc.title });
        sendPrivateFile(res, doc.storage_key, doc.original_name, doc.mimetype);
    })
);

route.delete(
    '/documents/:docId',
    verifyRoles(Roles.hr_documentRoles),
    handle(async (req, res) => {
        const doc = await findScoped(HrEmployeeDocument, req, req.params.docId);
        await db.transaction(async (t) => {
            await doc.update({ isRecordArchived: true, updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'document', entity_id: doc.id, employee_id: doc.employee_id, action: 'archive', summary: doc.title }, t);
        });
        res.json({ message: 'Document removed' });
    })
);

// ——— Photograph ———
route.get(
    '/:id/photo',
    verifyRoles(Roles.hr_employee_viewRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        await assertEmployeeAccess(req, employee.id);
        if (!employee.photo_key) throw new HrError('No photo uploaded', 404);
        sendPrivateFile(res, employee.photo_key, 'photo', employee.photo_mimetype);
    })
);

route.post(
    '/:id/photo',
    verifyRoles(Roles.hr_employee_updateRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.params.id);
        const saved = await savePrivateFile(getUpload(req, 'photo'), `employees/${employee.id}/photo`);
        if (!saved.mimetype.startsWith('image/')) {
            removePrivateFile(saved.storage_key);
            throw new HrError('The photograph must be a JPG, PNG or WEBP image');
        }
        const previous = employee.photo_key;
        await db.transaction(async (t) => {
            await employee.update({ photo_key: saved.storage_key, photo_mimetype: saved.mimetype, updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'photo', summary: 'Profile photograph updated' }, t);
        });
        if (previous) removePrivateFile(previous);
        res.json({ message: 'Photograph saved' });
    })
);

module.exports = route;
