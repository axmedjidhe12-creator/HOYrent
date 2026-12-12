const express = require('express');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const HrJobVacancy = require('../../models/HrJobVacancy');
const HrJobApplication = require('../../models/HrJobApplication');
const HrOnboardingTask = require('../../models/HrOnboardingTask');
const HrEmploymentHistory = require('../../models/HrEmploymentHistory');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const HrSalaryHistory = require('../../models/HrSalaryHistory');
const { HR, HrError, can, isSuperAdmin, handle, scopeWhere, stamp, findScoped } = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { getUpload, savePrivateFile, sendPrivateFile } = require('../../utils/hr/hrFiles');
const { notifyPermissionHolders } = require('../../utils/hr/hrNotify');
const { parseAmount } = require('../../utils/hr/money');
const { today, addDays } = require('../../utils/hr/workCalendar');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const v = require('../../utils/hr/validate');

const roles = Roles.hr_recruitmentRoles;
const DEFAULT_TASKS = [
    { title: 'Sign employment contract', days: 0 },
    { title: 'Collect identification and certificates', days: 3 },
    { title: 'Create system login account and link it', days: 1 },
    { title: 'Set up salary and payment details', days: 7 },
    { title: 'Department introduction and induction', days: 1 },
    { title: 'Probation review', days: 80 },
];

async function scopedRef(Model, req, id, field) {
    const value = v.id(id, { field });
    if (!value) return null;
    return (await findScoped(Model, req, value)).id;
}

async function parseVacancy(req, body) {
    return {
        title: v.str(body.title, { field: 'Title', required: true, max: 160 }),
        department_id: await scopedRef(HrDepartment, req, body.department_id, 'Department'),
        position_id: await scopedRef(HrPosition, req, body.position_id, 'Position'),
        employment_type: v.oneOf(body.employment_type, Employee.EMPLOYMENT_TYPES, { field: 'Employment type' }),
        description: v.text(body.description, { field: 'Description' }),
        requirements: v.text(body.requirements, { field: 'Requirements' }),
        openings: v.int(body.openings, { field: 'Openings', min: 1, max: 1000 }) ?? 1,
        deadline: v.date(body.deadline, { field: 'Deadline' }),
        status: v.oneOf(body.status, ['draft', 'open', 'closed', 'filled'], { field: 'Status' }) || 'draft',
    };
}

// ——— Vacancies ———
route.get('/vacancies', verifyRoles(roles), handle(async (req, res) => {
    const rows = await HrJobVacancy.findAll({
        where: scopeWhere(req),
        include: [
            { model: HrDepartment, as: 'Department', attributes: ['id', 'name'] },
            { model: HrPosition, as: 'Position', attributes: ['id', 'title'] },
            { model: HrJobApplication, as: 'Applications', attributes: ['id', 'status'] },
        ],
        order: [['createdAt', 'DESC']],
    });
    res.json(rows.map((r) => {
        const { Applications = [], ...vacancy } = r.toJSON();
        return { ...vacancy, applications: Applications.length, hired: Applications.filter((a) => a.status === 'hired').length };
    }));
}));

route.post('/vacancies', verifyRoles(roles), handle(async (req, res) => {
    const data = await parseVacancy(req, req.body || {});
    const vacancy = await db.transaction(async (t) => {
        const created = await HrJobVacancy.create({ ...data, ...stamp(req) }, { transaction: t });
        await audit(req, { entity: 'vacancy', entity_id: created.id, action: 'create', summary: created.title }, t);
        return created;
    });
    res.json({ message: 'Vacancy created', vacancy });
}));

route.put('/vacancies/:id', verifyRoles(roles), handle(async (req, res) => {
    const vacancy = await findScoped(HrJobVacancy, req, req.params.id);
    const data = await parseVacancy(req, { ...vacancy.toJSON(), ...(req.body || {}) });
    await db.transaction(async (t) => {
        await vacancy.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'vacancy', entity_id: vacancy.id, action: 'update', summary: `${vacancy.title} (${vacancy.status})` }, t);
    });
    res.json({ message: 'Vacancy updated', vacancy });
}));

route.delete('/vacancies/:id', verifyRoles(roles), handle(async (req, res) => {
    const vacancy = await findScoped(HrJobVacancy, req, req.params.id);
    if (await HrJobApplication.count({ where: { vacancy_id: vacancy.id } })) throw new HrError('This vacancy has applications. Close it instead.');
    await db.transaction(async (t) => {
        await audit(req, { entity: 'vacancy', entity_id: vacancy.id, action: 'delete', summary: vacancy.title }, t);
        await vacancy.destroy({ transaction: t });
    });
    res.json({ message: 'Vacancy deleted' });
}));

// ——— Applications ———
route.get('/vacancies/:id/applications', verifyRoles(roles), handle(async (req, res) => {
    const vacancy = await findScoped(HrJobVacancy, req, req.params.id);
    const rows = await HrJobApplication.findAll({ where: { vacancy_id: vacancy.id }, order: [['createdAt', 'DESC']] });
    res.json(rows.map((r) => {
        const { cv_storage_key, ...rest } = r.toJSON();
        return { ...rest, has_cv: Boolean(cv_storage_key) };
    }));
}));

route.post('/vacancies/:id/applications', verifyRoles(roles), handle(async (req, res) => {
    const vacancy = await findScoped(HrJobVacancy, req, req.params.id);
    if (vacancy.status !== 'open') throw new HrError('Applications can only be added to an open vacancy');
    const body = req.body || {};
    const data = {
        first_name: v.str(body.first_name, { field: 'First name', required: true, max: 80 }),
        last_name: v.str(body.last_name, { field: 'Last name', required: true, max: 80 }),
        email: v.email(body.email),
        phone: v.phone(body.phone),
        source: v.str(body.source, { field: 'Source', max: 120 }),
        cover_note: v.text(body.cover_note, { field: 'Cover note' }),
    };
    if (data.email) {
        const duplicate = await HrJobApplication.findOne({ where: { vacancy_id: vacancy.id, email: data.email } });
        if (duplicate) throw new HrError('This candidate already applied for this vacancy');
    }
    const file = getUpload(req, 'cv');
    const cv = file ? await savePrivateFile(file, 'cv') : null;
    const application = await db.transaction(async (t) => {
        const created = await HrJobApplication.create(
            {
                ...data,
                vacancy_id: vacancy.id,
                cv_storage_key: cv?.storage_key ?? null,
                cv_original_name: cv?.original_name ?? null,
                cv_mimetype: cv?.mimetype ?? null,
                ...stamp(req),
                record_company_id: vacancy.record_company_id,
                record_client_id: vacancy.record_client_id,
            },
            { transaction: t }
        );
        await audit(req, { entity: 'application', entity_id: created.id, action: 'create', summary: `${data.first_name} ${data.last_name} for ${vacancy.title}` }, t);
        return created;
    });
    res.json({ message: 'Candidate added', id: application.id });
}));

route.put('/applications/:id', verifyRoles(roles), handle(async (req, res) => {
    const application = await findScoped(HrJobApplication, req, req.params.id);
    if (application.status === 'hired') throw new HrError('This candidate is already hired');
    const body = req.body || {};
    const data = {};
    if (body.status !== undefined) {
        if (body.status === 'hired') throw new HrError('Use “Hire” to create the employee record');
        data.status = v.oneOf(body.status, HrJobApplication.STATUSES, { field: 'Status', required: true });
    }
    if (body.interview_at !== undefined) {
        const at = body.interview_at ? new Date(body.interview_at) : null;
        if (at && Number.isNaN(at.getTime())) throw new HrError('Interview date is invalid');
        data.interview_at = at;
    }
    if (body.interview_notes !== undefined) data.interview_notes = v.text(body.interview_notes, { field: 'Interview notes' });
    if (body.decision_notes !== undefined) data.decision_notes = v.text(body.decision_notes, { field: 'Decision notes' });
    await db.transaction(async (t) => {
        const from = application.status;
        await application.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'application', entity_id: application.id, action: 'update', summary: data.status ? `${from} → ${data.status}` : 'details updated' }, t);
    });
    res.json({ message: 'Application updated' });
}));

route.get('/applications/:id/cv', verifyRoles(roles), handle(async (req, res) => {
    const application = await findScoped(HrJobApplication, req, req.params.id);
    if (!application.cv_storage_key) throw new HrError('No CV uploaded', 404);
    sendPrivateFile(res, application.cv_storage_key, application.cv_original_name, application.cv_mimetype);
}));

/** Turn an approved candidate into an employee and open their onboarding tasks. */
route.post('/applications/:id/hire', verifyRoles(roles), handle(async (req, res) => {
    if (!isSuperAdmin(req) && !can(req, HR.EMP_ADD)) throw new HrError('You need permission to add employees to hire a candidate', 403);
    const found = await findScoped(HrJobApplication, req, req.params.id);
    const body = req.body || {};
    const join_date = v.date(body.join_date, { field: 'Start date', required: true });
    const probation_end_date = v.date(body.probation_end_date, { field: 'Probation end' });
    if (probation_end_date && probation_end_date < join_date) throw new HrError('Probation cannot end before the start date');
    const contract_end_date = v.date(body.contract_end_date, { field: 'Contract end' });
    if (contract_end_date && contract_end_date < join_date) throw new HrError('Contract cannot end before the start date');
    const salaryAllowed = isSuperAdmin(req) || can(req, HR.SAL_MANAGE);
    let salary = null;
    if (body.basic_salary !== undefined && body.basic_salary !== '') {
        if (!salaryAllowed) throw new HrError('You do not have permission to set the salary', 403);
        try {
            salary = parseAmount(body.basic_salary, { field: 'Basic salary' });
        } catch (err) {
            throw new HrError(err.message);
        }
    }
    const currency = v.oneOf(body.salary_currency, CURRENCIES, { field: 'Currency' }) || 'ETB';

    const employee = await db.transaction(async (t) => {
        const application = await HrJobApplication.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        if (application.status === 'hired') throw new HrError('This candidate is already hired');
        if (['rejected', 'withdrawn'].includes(application.status)) throw new HrError(`A ${application.status} candidate cannot be hired`);
        const vacancy = await HrJobVacancy.findByPk(application.vacancy_id, { transaction: t, lock: t.LOCK.UPDATE });
        const department_id = (await scopedRef(HrDepartment, req, body.department_id, 'Department')) ?? vacancy.department_id;
        const position_id = (await scopedRef(HrPosition, req, body.position_id, 'Position')) ?? vacancy.position_id;
        const manager_id = await scopedRef(Employee, req, body.manager_id, 'Manager');
        const owner = { ...stamp(req), record_company_id: application.record_company_id, record_client_id: application.record_client_id };

        const created = await Employee.create(
            {
                first_name: application.first_name,
                last_name: application.last_name,
                email: application.email,
                phone: application.phone,
                department_id,
                position_id,
                manager_id,
                employee_type: v.oneOf(body.employee_type, Employee.EMPLOYMENT_TYPES, { field: 'Employment type' }) || vacancy.employment_type || 'full_time',
                status: probation_end_date ? 'on_probation' : 'active',
                join_date,
                probation_end_date,
                contract_start_date: contract_end_date ? join_date : null,
                contract_end_date,
                basic_salary: salary,
                salary_currency: currency,
                ...owner,
            },
            { transaction: t }
        );
        await HrEmploymentHistory.create(
            { employee_id: created.id, change_type: 'hired', to_value: created.status, effective_date: join_date, notes: `Hired from vacancy: ${vacancy.title}`, ...owner },
            { transaction: t }
        );
        if (salary) {
            await HrSalaryHistory.create(
                { employee_id: created.id, new_salary: salary, currency, effective_date: join_date, change_type: 'initial', reason: 'Starting salary', ...owner },
                { transaction: t }
            );
        }
        if (application.cv_storage_key) {
            await HrEmployeeDocument.create(
                {
                    employee_id: created.id,
                    document_type: 'cv',
                    title: 'Curriculum vitae',
                    original_name: application.cv_original_name,
                    storage_key: application.cv_storage_key,
                    mimetype: application.cv_mimetype,
                    ...owner,
                },
                { transaction: t }
            );
        }
        await HrOnboardingTask.bulkCreate(
            DEFAULT_TASKS.map((task) => ({ employee_id: created.id, title: task.title, due_date: addDays(join_date, task.days), ...owner })),
            { transaction: t }
        );
        await application.update({ status: 'hired', employee_id: created.id, updated_by: req.user.id }, { transaction: t });
        const hired = await HrJobApplication.count({ where: { vacancy_id: vacancy.id, status: 'hired' }, transaction: t });
        if (hired >= vacancy.openings) await vacancy.update({ status: 'filled' }, { transaction: t });
        await audit(req, { entity: 'employee', entity_id: created.id, employee_id: created.id, action: 'hire', summary: `Hired from application #${application.id}` }, t);
        return created;
    });
    await notifyPermissionHolders(req, { permissions: [HR.EMP_VIEW], message: `New employee: ${employee.first_name} ${employee.last_name} (${employee.code})`, link: `/hr/employees/${employee.id}` });
    res.json({ message: 'Candidate hired', employee_id: employee.id });
}));

// ——— Onboarding ———
route.get('/onboarding', verifyRoles(roles), handle(async (req, res) => {
    const where = { ...scopeWhere(req) };
    if (req.query.employee_id) where.employee_id = v.id(req.query.employee_id);
    if (req.query.status) where.status = v.oneOf(req.query.status, ['pending', 'done', 'skipped']);
    const rows = await HrOnboardingTask.findAll({
        where,
        include: [{ model: Employee, as: 'Employee', attributes: ['id', 'code', 'first_name', 'last_name', 'probation_end_date', 'status'] }],
        order: [['status', 'ASC'], ['due_date', 'ASC']],
        limit: 500,
    });
    res.json(rows);
}));

route.post('/onboarding', verifyRoles(roles), handle(async (req, res) => {
    const employee = await findScoped(Employee, req, req.body?.employee_id);
    const data = {
        title: v.str(req.body?.title, { field: 'Title', required: true, max: 200 }),
        description: v.text(req.body?.description, { field: 'Description' }),
        due_date: v.date(req.body?.due_date, { field: 'Due date' }) || addDays(today(), 7),
    };
    await db.transaction(async (t) => {
        const task = await HrOnboardingTask.create(
            { ...data, employee_id: employee.id, ...stamp(req), record_company_id: employee.record_company_id, record_client_id: employee.record_client_id },
            { transaction: t }
        );
        await audit(req, { entity: 'onboarding_task', entity_id: task.id, employee_id: employee.id, action: 'create', summary: data.title }, t);
    });
    res.json({ message: 'Task added' });
}));

route.put('/onboarding/:id', verifyRoles(roles), handle(async (req, res) => {
    const task = await findScoped(HrOnboardingTask, req, req.params.id);
    const status = v.oneOf(req.body?.status, ['pending', 'done', 'skipped'], { field: 'Status', required: true });
    await db.transaction(async (t) => {
        await task.update(
            { status, completed_by: status === 'pending' ? null : req.user.id, completed_at: status === 'pending' ? null : new Date() },
            { transaction: t }
        );
        await audit(req, { entity: 'onboarding_task', entity_id: task.id, employee_id: task.employee_id, action: status, summary: task.title }, t);
    });
    res.json({ message: 'Task updated' });
}));

module.exports = route;
