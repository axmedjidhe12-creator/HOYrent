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
const { parseAmount, toCents } = require('../../utils/hr/money');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const v = require('../../utils/hr/validate');

async function parsePosition(req, body, id = null) {
    const title = v.str(body.title, { field: 'Title', required: true, max: 120 });
    const department_id = v.id(body.department_id, { field: 'Department' });
    if (department_id && !(await HrDepartment.findOne({ where: { id: department_id, ...scopeWhere(req) } }))) {
        throw new HrError('Department not found');
    }
    const salary_min = parseAmount(body.salary_min, { field: 'Minimum salary', allowNull: true });
    const salary_max = parseAmount(body.salary_max, { field: 'Maximum salary', allowNull: true });
    if (salary_min && salary_max && toCents(salary_max) < toCents(salary_min)) {
        throw new HrError('Maximum salary cannot be lower than the minimum');
    }
    const clash = await HrPosition.findOne({
        where: { ...scopeWhere(req), title, department_id, ...(id ? { id: { [Op.ne]: id } } : {}) },
    });
    if (clash) throw new HrError('This position already exists in the department');
    return {
        title,
        department_id,
        description: v.text(body.description, { field: 'Description' }),
        responsibilities: v.text(body.responsibilities, { field: 'Responsibilities' }),
        qualifications: v.text(body.qualifications, { field: 'Qualifications' }),
        level: v.oneOf(body.level, HrPosition.LEVELS, { field: 'Level' }),
        salary_min,
        salary_max,
        currency: v.oneOf(body.currency, CURRENCIES, { field: 'Currency' }) || 'ETB',
        is_active: v.bool(body.is_active, true),
    };
}

route.get(
    '/',
    verifyRoles(Roles.hr_positionViewRoles),
    handle(async (req, res) => {
        const where = { ...scopeWhere(req) };
        if (req.query.department_id) where.department_id = v.id(req.query.department_id);
        const positions = await HrPosition.findAll({
            where,
            include: [{ model: HrDepartment, as: 'Department', attributes: ['id', 'name'] }],
            order: [['title', 'ASC']],
        });
        const ids = positions.map((p) => p.id);
        const [counts] = ids.length
            ? await db.query(
                  `SELECT position_id, COUNT(*) AS c FROM Employees
                   WHERE position_id IN (:ids) AND isRecordArchived = 0 AND status NOT IN ('resigned','terminated','retired')
                   GROUP BY position_id`,
                  { replacements: { ids } }
              )
            : [[]];
        const map = new Map(counts.map((r) => [r.position_id, Number(r.c)]));
        res.json(positions.map((p) => ({ ...p.toJSON(), employee_count: map.get(p.id) || 0 })));
    })
);

route.post(
    '/',
    verifyRoles(Roles.hr_positionManageRoles),
    handle(async (req, res) => {
        const data = await parsePosition(req, req.body || {});
        const position = await db.transaction(async (t) => {
            const created = await HrPosition.create({ ...data, ...stamp(req) }, { transaction: t });
            await audit(req, { entity: 'position', entity_id: created.id, action: 'create', summary: created.title }, t);
            return created;
        });
        res.json({ message: 'Position created', position });
    })
);

route.put(
    '/:id',
    verifyRoles(Roles.hr_positionManageRoles),
    handle(async (req, res) => {
        const position = await findScoped(HrPosition, req, req.params.id);
        const data = await parsePosition(req, { ...position.toJSON(), ...(req.body || {}) }, position.id);
        if (data.department_id !== position.department_id) {
            const holders = await Employee.count({ where: { position_id: position.id, isRecordArchived: false } });
            if (holders) throw new HrError('Employees hold this position; reassign them before moving it to another department');
        }
        const before = position.toJSON();
        await db.transaction(async (t) => {
            await position.update({ ...data, updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'position', entity_id: position.id, action: 'update', summary: position.title, changes: diff(before, position.toJSON(), Object.keys(data)) }, t);
        });
        res.json({ message: 'Position updated', position });
    })
);

route.delete(
    '/:id',
    verifyRoles(Roles.hr_positionManageRoles),
    handle(async (req, res) => {
        const position = await findScoped(HrPosition, req, req.params.id);
        if (await Employee.count({ where: { position_id: position.id } })) {
            throw new HrError('Employees have held this position. Deactivate it instead.');
        }
        await db.transaction(async (t) => {
            await audit(req, { entity: 'position', entity_id: position.id, action: 'delete', summary: position.title }, t);
            await position.destroy({ transaction: t });
        });
        res.json({ message: 'Position deleted' });
    })
);

module.exports = route;
