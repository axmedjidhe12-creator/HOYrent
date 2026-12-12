const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Company = require('../../models/Company');
const HrPayrollRun = require('../../models/HrPayrollRun');
const HrPayrollItem = require('../../models/HrPayrollItem');
const HrPayrollLine = require('../../models/HrPayrollLine');
const { HrError, can, isSuperAdmin, handle, scopeWhere, getAuthEmployee, pageParams, paged } = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { getSettings } = require('../../utils/hr/hrSettings');
const { payslipPdf } = require('../../utils/hr/exporters');
const v = require('../../utils/hr/validate');

const RUN_ATTRS = ['id', 'reference', 'name', 'start_date', 'end_date', 'payment_date', 'status', 'currency'];
const canSeeAll = (req) => isSuperAdmin(req) || can(req, ...Roles.hr_payslipRoles);
const anyPayslipRole = [...Roles.hr_payslipRoles, ...Roles.hr_selfRoles];

/** A published payslip the caller may open: HR payslip permission, or their own. */
async function loadPayslip(req) {
    const item = await HrPayrollItem.findOne({
        where: { id: v.id(req.params.id, { required: true }), published_at: { [Op.ne]: null }, ...scopeWhere(req) },
    });
    if (!item) throw new HrError('Payslip not found', 404);
    if (!canSeeAll(req)) {
        const self = await getAuthEmployee(req, { required: true });
        // Same answer as "missing", so ids of other payslips cannot be probed.
        if (Number(item.employee_id) !== Number(self.id)) throw new HrError('Payslip not found', 404);
    }
    const [run, lines] = await Promise.all([
        HrPayrollRun.findByPk(item.payroll_run_id, { attributes: RUN_ATTRS }),
        HrPayrollLine.findAll({ where: { payroll_item_id: item.id }, order: [['type', 'DESC'], ['id', 'ASC']] }),
    ]);
    return { item, run, lines };
}

route.get('/', verifyRoles(Roles.hr_payslipRoles), handle(async (req, res) => {
    const p = pageParams(req);
    const where = { ...scopeWhere(req), published_at: { [Op.ne]: null } };
    if (req.query.employee_id) where.employee_id = v.id(req.query.employee_id);
    if (req.query.run_id) where.payroll_run_id = v.id(req.query.run_id);
    const search = v.str(req.query.search, { max: 80 });
    if (search) where[Op.or] = ['employee_name', 'employee_code', 'payslip_number'].map((f) => ({ [f]: { [Op.like]: `%${search}%` } }));
    const result = await HrPayrollItem.findAndCountAll({
        where,
        include: [{ model: HrPayrollRun, as: 'Run', attributes: RUN_ATTRS }],
        order: [['published_at', 'DESC'], ['employee_code', 'ASC']],
        limit: p.limit,
        offset: p.offset,
    });
    res.json(paged(result, p));
}));

route.get('/:id', verifyRoles(anyPayslipRole), handle(async (req, res) => {
    const { item, run, lines } = await loadPayslip(req);
    res.json({ ...item.toJSON(), Run: run, lines });
}));

route.get('/:id/pdf', verifyRoles(anyPayslipRole), handle(async (req, res) => {
    const { item, run, lines } = await loadPayslip(req);
    const [company, settings] = await Promise.all([
        item.record_company_id ? Company.findByPk(item.record_company_id) : null,
        getSettings(item.record_company_id, item.record_client_id),
    ]);
    const organisation = company
        ? { name: company.name, address: company.address, phone: company.phone, email: company.email }
        : { name: 'HooyRent' };
    const pdf = payslipPdf({ organisation, item, run, lines, footer: settings.payslip_footer });
    await audit(req, { entity: 'payslip', entity_id: item.id, employee_id: item.employee_id, action: 'download', summary: item.payslip_number });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${String(item.payslip_number || item.id).replace(/[^\w.-]/g, '_')}.pdf"`);
    res.send(pdf);
}));

module.exports = route;
