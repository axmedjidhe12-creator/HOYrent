const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrSalaryComponent = require('../../models/HrSalaryComponent');
const HrEmployeeSalaryComponent = require('../../models/HrEmployeeSalaryComponent');
const HrSalaryHistory = require('../../models/HrSalaryHistory');
const HrEmploymentHistory = require('../../models/HrEmploymentHistory');
const HrPayrollLine = require('../../models/HrPayrollLine');
const User = require('../../models/User');
const {
    HrError,
    isSuperAdmin,
    handle,
    scopeWhere,
    stamp,
    findScoped,
    getAuthEmployee,
    pageParams,
    paged,
} = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { basicSalaryAt, fullName } = require('../../utils/hr/payrollService');
const { parseAmount, toCents, fromCents } = require('../../utils/hr/money');
const { today, addDays } = require('../../utils/hr/workCalendar');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const v = require('../../utils/hr/validate');

const { CATEGORIES, SYSTEM_CATEGORIES, CALCULATIONS } = HrSalaryComponent;

function amount(value, field) {
    try {
        return parseAmount(value, { field, allowNull: true });
    } catch (err) {
        throw new HrError(err.message);
    }
}

/** Nobody sets their own pay (Super Admin excepted). */
async function assertNotOwn(req, employeeId) {
    if (isSuperAdmin(req)) return;
    const self = await getAuthEmployee(req);
    if (self && Number(self.id) === Number(employeeId)) throw new HrError('You cannot change your own salary', 403);
}

function parseBrackets(value) {
    let list = value;
    if (typeof value === 'string') {
        try {
            list = JSON.parse(value || '[]');
        } catch {
            throw new HrError('Brackets are not valid');
        }
    }
    if (!Array.isArray(list) || !list.length) throw new HrError('Add at least one bracket');
    const rows = list.map((b) => ({
        from: v.num(b.from, { field: 'Bracket from' }) ?? 0,
        to: v.num(b.to, { field: 'Bracket to' }),
        rate: v.num(b.rate, { field: 'Bracket rate', max: 100, required: true }),
    }));
    rows.sort((a, b) => a.from - b.from);
    rows.forEach((r, i) => {
        if (r.to !== null && r.to <= r.from) throw new HrError('Each bracket must end above its start');
        if (i && (rows[i - 1].to === null || r.from < rows[i - 1].to)) throw new HrError('Brackets must not overlap');
    });
    return JSON.stringify(rows);
}

function parseComponent(body) {
    const type = v.oneOf(body.type, ['earning', 'deduction'], { field: 'Type', required: true });
    const category = v.oneOf(body.category, CATEGORIES[type], { field: 'Category', required: true });
    if (SYSTEM_CATEGORIES.includes(category)) throw new HrError('Loan, advance and unpaid leave deductions are calculated automatically');
    const calculation = v.oneOf(body.calculation, CALCULATIONS, { field: 'Calculation' }) || 'fixed';
    if (['bracket', 'percent_of_gross'].includes(calculation) && type !== 'deduction') {
        throw new HrError('Brackets and percent of gross are only available for deductions');
    }
    const rate = v.num(body.rate, { field: 'Rate (%)', max: 100 });
    if (calculation.startsWith('percent') && rate === null) throw new HrError('Enter the percentage rate');
    return {
        name: v.str(body.name, { field: 'Name', required: true, max: 120 }),
        code: v.str(body.code, { field: 'Code', required: true, max: 40 }).toUpperCase().replace(/\s+/g, '_'),
        type,
        category,
        calculation,
        default_amount: calculation === 'fixed' ? amount(body.default_amount, 'Default amount') : null,
        rate: calculation.startsWith('percent') ? rate : null,
        brackets: calculation === 'bracket' ? parseBrackets(body.brackets) : null,
        applies_to_all: v.bool(body.applies_to_all),
        is_taxable: v.bool(body.is_taxable, true),
        is_estimate: v.bool(body.is_estimate),
        is_active: v.bool(body.is_active, true),
        sort_order: v.int(body.sort_order, { field: 'Order' }) ?? 0,
    };
}

// ——— Components ———
route.get('/components', verifyRoles(Roles.hr_salary_viewRoles), handle(async (req, res) => {
    res.json(await HrSalaryComponent.findAll({ where: scopeWhere(req), order: [['type', 'ASC'], ['sort_order', 'ASC'], ['name', 'ASC']] }));
}));

route.post('/components', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const data = parseComponent(req.body || {});
    const component = await db.transaction(async (t) => {
        const created = await HrSalaryComponent.create({ ...data, ...stamp(req) }, { transaction: t });
        await audit(req, { entity: 'salary_component', entity_id: created.id, action: 'create', summary: created.name }, t);
        return created;
    });
    res.json({ message: 'Component created', component });
}));

route.put('/components/:id', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const component = await findScoped(HrSalaryComponent, req, req.params.id);
    const data = parseComponent({ ...component.toJSON(), ...(req.body || {}) });
    await db.transaction(async (t) => {
        const before = component.toJSON();
        await component.update({ ...data, updated_by: req.user.id }, { transaction: t });
        const changes = {};
        ['default_amount', 'rate', 'brackets', 'applies_to_all', 'is_active', 'calculation'].forEach((f) => {
            if (String(before[f]) !== String(component[f])) changes[f] = { from: before[f], to: component[f] };
        });
        await audit(req, { entity: 'salary_component', entity_id: component.id, action: 'update', summary: component.name, changes }, t);
    });
    res.json({ message: 'Component updated', component });
}));

route.delete('/components/:id', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const component = await findScoped(HrSalaryComponent, req, req.params.id);
    const [assigned, used] = await Promise.all([
        HrEmployeeSalaryComponent.count({ where: { component_id: component.id } }),
        HrPayrollLine.count({ where: { component_id: component.id } }),
    ]);
    if (assigned || used) throw new HrError('This component is in use. Deactivate it instead.');
    await db.transaction(async (t) => {
        await audit(req, { entity: 'salary_component', entity_id: component.id, action: 'delete', summary: component.name }, t);
        await component.destroy({ transaction: t });
    });
    res.json({ message: 'Component deleted' });
}));

// ——— Employee salaries ———
route.get('/employees', verifyRoles(Roles.hr_salary_viewRoles), handle(async (req, res) => {
    const p = pageParams(req);
    const where = { ...scopeWhere(req), isRecordArchived: false };
    if (req.query.department_id) where.department_id = v.id(req.query.department_id);
    const search = v.str(req.query.search, { max: 80 });
    if (search) where[Op.or] = ['first_name', 'last_name', 'code'].map((f) => ({ [f]: { [Op.like]: `%${search}%` } }));
    const result = await Employee.findAndCountAll({
        where,
        include: [{ model: HrDepartment, as: 'Department', attributes: ['id', 'name'] }],
        order: [['code', 'ASC']],
        limit: p.limit,
        offset: p.offset,
    });
    const rows = [];
    for (const e of result.rows) {
        const current = await basicSalaryAt(e, today());
        const components = await HrEmployeeSalaryComponent.count({
            where: { employee_id: e.id, effective_from: { [Op.lte]: today() }, [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gte]: today() } }] },
        });
        rows.push({
            id: e.id,
            code: e.code,
            name: fullName(e),
            department: e.Department?.name ?? null,
            status: e.status,
            basic_salary: fromCents(current.cents),
            currency: current.currency,
            components,
        });
    }
    res.json(paged({ rows, count: result.count }, p));
}));

route.get('/employees/:id', verifyRoles(Roles.hr_salary_viewRoles), handle(async (req, res) => {
    const employee = await findScoped(Employee, req, req.params.id);
    const current = await basicSalaryAt(employee, today());
    const [assignments, history] = await Promise.all([
        HrEmployeeSalaryComponent.findAll({
            where: { employee_id: employee.id },
            include: [{ model: HrSalaryComponent, as: 'Component' }],
            order: [['effective_from', 'DESC']],
        }),
        HrSalaryHistory.findAll({
            where: { employee_id: employee.id },
            include: [{ model: User, as: 'ChangedBy', attributes: ['id', 'first_name', 'last_name'] }],
            order: [['effective_date', 'DESC'], ['id', 'DESC']],
        }),
    ]);
    res.json({
        employee: { id: employee.id, code: employee.code, name: fullName(employee) },
        basic_salary: fromCents(current.cents),
        currency: current.currency,
        assignments,
        history,
    });
}));

/** Authorised salary change workflow. Finalised payroll keeps its own snapshot. */
route.post('/employees/:id/change', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const found = await findScoped(Employee, req, req.params.id);
    await assertNotOwn(req, found.id);
    const body = req.body || {};
    const next = amount(body.new_salary, 'New salary');
    if (next === null || toCents(next) <= 0) throw new HrError('Enter the new salary');
    const effective = v.date(body.effective_date, { field: 'Effective date', required: true });
    const reason = v.text(body.reason, { field: 'Reason', required: true });

    await db.transaction(async (t) => {
        const employee = await Employee.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        if (employee.isRecordArchived) throw new HrError('This employee is archived');
        const currency = v.oneOf(body.currency, CURRENCIES, { field: 'Currency' }) || employee.salary_currency || 'ETB';
        const previous = await basicSalaryAt(employee, effective, t);
        const count = await HrSalaryHistory.count({ where: { employee_id: employee.id }, transaction: t });
        // Keep the old salary payable for dates before the change.
        if (!count && toCents(employee.basic_salary) > 0) {
            const before = addDays(effective, -1);
            const start = employee.join_date && employee.join_date < before ? employee.join_date : before;
            await HrSalaryHistory.create(
                { employee_id: employee.id, previous_salary: null, new_salary: employee.basic_salary, currency: employee.salary_currency, effective_date: start, change_type: 'initial', reason: 'Salary before first recorded change', ...stamp(req) },
                { transaction: t }
            );
        }
        const prevCents = previous.cents;
        const change_type =
            v.oneOf(body.change_type, ['initial', 'increase', 'decrease', 'adjustment', 'promotion'], { field: 'Change type' }) ||
            (!prevCents ? 'initial' : toCents(next) > prevCents ? 'increase' : toCents(next) < prevCents ? 'decrease' : 'adjustment');
        await HrSalaryHistory.create(
            { employee_id: employee.id, previous_salary: prevCents ? fromCents(prevCents) : null, new_salary: next, currency, effective_date: effective, change_type, reason, ...stamp(req) },
            { transaction: t }
        );
        // The employee record mirrors the salary in force today; future changes are applied by the scheduler.
        if (effective <= today()) {
            const now = await basicSalaryAt(employee, today(), t);
            await employee.update({ basic_salary: fromCents(now.cents), salary_currency: now.currency, updated_by: req.user.id }, { transaction: t });
        }
        await HrEmploymentHistory.create(
            { employee_id: employee.id, change_type: 'salary_change', from_value: prevCents ? `${previous.currency} ${fromCents(prevCents)}` : null, to_value: `${currency} ${next}`, effective_date: effective, notes: reason, ...stamp(req) },
            { transaction: t }
        );
        await audit(req, { entity: 'salary', entity_id: employee.id, employee_id: employee.id, action: change_type, summary: reason, changes: { basic_salary: { from: fromCents(prevCents), to: next }, currency, effective_date: effective } }, t);
    });
    res.json({ message: 'Salary change recorded' });
}));

// ——— Salary structure ———
function assignmentData(component, body) {
    const data = {
        amount: component.calculation === 'fixed' ? amount(body.amount, 'Amount') : null,
        rate: component.calculation.startsWith('percent') ? v.num(body.rate, { field: 'Rate (%)', max: 100 }) : null,
        effective_from: v.date(body.effective_from, { field: 'Effective from', required: true }),
        effective_to: v.date(body.effective_to, { field: 'Effective to' }),
        notes: v.text(body.notes, { field: 'Notes' }),
    };
    if (component.calculation === 'fixed' && data.amount === null && component.default_amount === null) throw new HrError('Enter an amount');
    if (data.effective_to && data.effective_to < data.effective_from) throw new HrError('Effective to cannot be before effective from');
    return data;
}

async function assertNoOverlap(employeeId, componentId, data, excludeId, transaction) {
    const clash = await HrEmployeeSalaryComponent.findOne({
        where: {
            employee_id: employeeId,
            component_id: componentId,
            ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
            ...(data.effective_to ? { effective_from: { [Op.lte]: data.effective_to } } : {}),
            [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gte]: data.effective_from } }],
        },
        transaction,
    });
    if (clash) throw new HrError('This component is already assigned for an overlapping period');
}

route.post('/employees/:id/components', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const employee = await findScoped(Employee, req, req.params.id);
    await assertNotOwn(req, employee.id);
    const component = await findScoped(HrSalaryComponent, req, req.body?.component_id);
    if (!component.is_active) throw new HrError('This component is inactive');
    if (Number(component.record_company_id) !== Number(employee.record_company_id)) throw new HrError('SalaryComponent not found', 404);
    const data = assignmentData(component, req.body || {});
    await db.transaction(async (t) => {
        await assertNoOverlap(employee.id, component.id, data, null, t);
        const created = await HrEmployeeSalaryComponent.create(
            { ...data, employee_id: employee.id, component_id: component.id, ...stamp(req), record_company_id: employee.record_company_id, record_client_id: employee.record_client_id },
            { transaction: t }
        );
        await audit(req, { entity: 'salary_structure', entity_id: created.id, employee_id: employee.id, action: 'assign', summary: `${component.name} from ${data.effective_from}`, changes: { amount: data.amount, rate: data.rate } }, t);
    });
    res.json({ message: 'Component assigned' });
}));

route.put('/assignments/:id', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const assignment = await findScoped(HrEmployeeSalaryComponent, req, req.params.id);
    await assertNotOwn(req, assignment.employee_id);
    const component = await findScoped(HrSalaryComponent, req, assignment.component_id);
    const data = assignmentData(component, { ...assignment.toJSON(), ...(req.body || {}) });
    await db.transaction(async (t) => {
        await assertNoOverlap(assignment.employee_id, component.id, data, assignment.id, t);
        const before = { amount: assignment.amount, rate: assignment.rate, effective_from: assignment.effective_from, effective_to: assignment.effective_to };
        await assignment.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'salary_structure', entity_id: assignment.id, employee_id: assignment.employee_id, action: 'update', summary: component.name, changes: { before, after: data } }, t);
    });
    res.json({ message: 'Assignment updated' });
}));

route.delete('/assignments/:id', verifyRoles(Roles.hr_salary_manageRoles), handle(async (req, res) => {
    const assignment = await findScoped(HrEmployeeSalaryComponent, req, req.params.id);
    await assertNotOwn(req, assignment.employee_id);
    const used = await HrPayrollLine.count({ where: { employee_id: assignment.employee_id, component_id: assignment.component_id } });
    await db.transaction(async (t) => {
        if (used && assignment.effective_from <= today()) {
            // Already paid through payroll: end it instead of erasing the history.
            let end = assignment.effective_to && assignment.effective_to < today() ? assignment.effective_to : addDays(today(), -1);
            if (end < assignment.effective_from) end = assignment.effective_from;
            await assignment.update({ effective_to: end, updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'salary_structure', entity_id: assignment.id, employee_id: assignment.employee_id, action: 'end', summary: 'Assignment ended' }, t);
        } else {
            await audit(req, { entity: 'salary_structure', entity_id: assignment.id, employee_id: assignment.employee_id, action: 'remove', summary: 'Assignment removed' }, t);
            await assignment.destroy({ transaction: t });
        }
    });
    res.json({ message: 'Assignment removed' });
}));

module.exports = route;
