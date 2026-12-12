const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const { HrError, handle, scopeWhere, stamp, findScoped } = require('../../utils/hr/hrAccess');
const { audit, diff } = require('../../utils/hr/hrAudit');
const { today } = require('../../utils/hr/workCalendar');
const v = require('../../utils/hr/validate');

async function parseDepartment(req, body, id = null) {
    const name = v.str(body.name, { field: 'Name', required: true, max: 120 });
    const head = v.id(body.head_employee_id, { field: 'Department head' });
    if (head) {
        const e = await Employee.findOne({ where: { id: head, ...scopeWhere(req), isRecordArchived: false } });
        if (!e) throw new HrError('Department head not found');
    }
    const clash = await HrDepartment.findOne({
        where: { ...scopeWhere(req), name, ...(id ? { id: { [Op.ne]: id } } : {}) },
    });
    if (clash) throw new HrError('A department with this name already exists');
    return {
        name,
        code: v.str(body.code, { field: 'Code', max: 30 }),
        description: v.text(body.description, { field: 'Description' }),
        head_employee_id: head,
        is_active: v.bool(body.is_active, true),
    };
}

/** Departments with workforce statistics. */
route.get(
    '/',
    verifyRoles(Roles.hr_departmentViewRoles),
    handle(async (req, res) => {
        const scope = scopeWhere(req);
        const departments = await HrDepartment.findAll({
            where: scope,
            include: [{ model: Employee, as: 'Head', attributes: ['id', 'code', 'first_name', 'last_name'] }],
            order: [['name', 'ASC']],
        });
        const ids = departments.map((d) => d.id);
        const stats = ids.length
            ? (
                  await db.query(
                      `SELECT department_id,
                          COUNT(*) AS total,
                          SUM(status IN ('active','on_probation','on_leave')) AS active,
                          SUM(status = 'on_probation') AS on_probation,
                          SUM(status IN ('resigned','terminated','retired') OR status = 'suspended') AS inactive,
                          SUM(join_date >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)) AS new_hires
                       FROM Employees WHERE department_id IN (:ids) AND isRecordArchived = 0
                       GROUP BY department_id`,
                      { replacements: { ids } }
                  )
              )[0]
            : [];
        const positions = ids.length
            ? (await db.query('SELECT department_id, COUNT(*) AS c FROM HrPositions WHERE department_id IN (:ids) GROUP BY department_id', { replacements: { ids } }))[0]
            : [];
        const today_ = today();
        const onLeave = ids.length
            ? (
                  await db.query(
                      `SELECT e.department_id, COUNT(DISTINCT e.id) AS c FROM HrLeaveRequests l
                       JOIN Employees e ON e.id = l.employee_id
                       WHERE l.status = 'approved' AND l.start_date <= :d AND l.end_date >= :d AND e.department_id IN (:ids)
                       GROUP BY e.department_id`,
                      { replacements: { ids, d: today_ } }
                  )
              )[0]
            : [];
        const unassigned = await Employee.count({ where: { ...scope, department_id: null, isRecordArchived: false } });
        const byId = (rows, key = 'department_id') => new Map(rows.map((r) => [r[key], r]));
        const s = byId(stats);
        const p = byId(positions);
        const l = byId(onLeave);
        res.json({
            data: departments.map((d) => ({
                ...d.toJSON(),
                stats: {
                    total: Number(s.get(d.id)?.total || 0),
                    active: Number(s.get(d.id)?.active || 0),
                    on_probation: Number(s.get(d.id)?.on_probation || 0),
                    inactive: Number(s.get(d.id)?.inactive || 0),
                    new_hires: Number(s.get(d.id)?.new_hires || 0),
                    on_leave_today: Number(l.get(d.id)?.c || 0),
                    positions: Number(p.get(d.id)?.c || 0),
                },
            })),
            unassigned,
        });
    })
);

route.post(
    '/',
    verifyRoles(Roles.hr_departmentManageRoles),
    handle(async (req, res) => {
        const data = await parseDepartment(req, req.body || {});
        const dept = await db.transaction(async (t) => {
            const created = await HrDepartment.create({ ...data, ...stamp(req) }, { transaction: t });
            await audit(req, { entity: 'department', entity_id: created.id, action: 'create', summary: created.name }, t);
            return created;
        });
        res.json({ message: 'Department created', department: dept });
    })
);

route.put(
    '/:id',
    verifyRoles(Roles.hr_departmentManageRoles),
    handle(async (req, res) => {
        const dept = await findScoped(HrDepartment, req, req.params.id);
        const data = await parseDepartment(req, { ...dept.toJSON(), ...(req.body || {}) }, dept.id);
        if (data.is_active === false && dept.is_active) {
            const active = await Employee.count({ where: { department_id: dept.id, isRecordArchived: false, status: { [Op.notIn]: Employee.SEPARATED_STATUSES } } });
            if (active > 0) throw new HrError(`Move the ${active} active employee(s) out of this department before deactivating it`);
        }
        const before = dept.toJSON();
        await db.transaction(async (t) => {
            await dept.update({ ...data, updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'department', entity_id: dept.id, action: 'update', summary: dept.name, changes: diff(before, dept.toJSON(), Object.keys(data)) }, t);
        });
        res.json({ message: 'Department updated', department: dept });
    })
);

/** Assign employees to a department (records a transfer in each employee's history). */
route.post(
    '/:id/assign',
    verifyRoles(Roles.hr_departmentManageRoles),
    handle(async (req, res) => {
        const dept = await findScoped(HrDepartment, req, req.params.id);
        if (!dept.is_active) throw new HrError('Activate the department before assigning employees');
        const ids = v.ids(req.body?.employee_ids, { field: 'Employee' });
        if (!ids.length) throw new HrError('Select at least one employee');
        const employees = await Employee.findAll({ where: { id: { [Op.in]: ids }, ...scopeWhere(req), isRecordArchived: false } });
        if (employees.length !== ids.length) throw new HrError('One or more employees were not found');
        const HrEmploymentHistory = require('../../models/HrEmploymentHistory');
        await db.transaction(async (t) => {
            for (const e of employees) {
                if (Number(e.department_id) === dept.id) continue;
                const from = e.department_id;
                // A position tied to another department no longer applies.
                let positionReset = false;
                if (e.position_id) {
                    const pos = await HrPosition.findByPk(e.position_id, { transaction: t });
                    if (pos?.department_id && Number(pos.department_id) !== dept.id) positionReset = true;
                }
                await e.update({ department_id: dept.id, ...(positionReset ? { position_id: null } : {}), updated_by: req.user.id }, { transaction: t });
                await HrEmploymentHistory.create(
                    { employee_id: e.id, change_type: 'department_transfer', from_value: from, to_value: dept.id, effective_date: today(), notes: positionReset ? 'Position cleared (belonged to previous department)' : null, ...stamp(req) },
                    { transaction: t }
                );
            }
            await audit(req, { entity: 'department', entity_id: dept.id, action: 'assign_employees', summary: `${employees.length} employee(s) assigned to ${dept.name}` }, t);
        });
        res.json({ message: 'Employees assigned' });
    })
);

route.delete(
    '/:id',
    verifyRoles(Roles.hr_departmentManageRoles),
    handle(async (req, res) => {
        const dept = await findScoped(HrDepartment, req, req.params.id);
        const [employees, positions] = await Promise.all([
            Employee.count({ where: { department_id: dept.id } }),
            HrPosition.count({ where: { department_id: dept.id } }),
        ]);
        if (employees || positions) throw new HrError('This department has employees or positions. Deactivate it instead.');
        await db.transaction(async (t) => {
            await audit(req, { entity: 'department', entity_id: dept.id, action: 'delete', summary: dept.name }, t);
            await dept.destroy({ transaction: t });
        });
        res.json({ message: 'Department deleted' });
    })
);

module.exports = route;
