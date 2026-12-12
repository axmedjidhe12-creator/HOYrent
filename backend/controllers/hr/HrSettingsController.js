const express = require('express');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const { handle } = require('../../utils/hr/hrAccess');
const { audit, diff } = require('../../utils/hr/hrAudit');
const { getSettings } = require('../../utils/hr/hrSettings');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const v = require('../../utils/hr/validate');

const own = (req) => getSettings(req.tenant?.companyId ?? null, req.tenant?.clientId ?? null);

route.get('/', verifyRoles(Roles.hr_settingsRoles), handle(async (req, res) => {
    res.json(await own(req));
}));

route.put('/', verifyRoles(Roles.hr_settingsRoles), handle(async (req, res) => {
    const settings = await own(req);
    const body = { ...settings.toJSON(), ...(req.body || {}) };
    const data = {
        default_currency: v.oneOf(body.default_currency, CURRENCIES, { field: 'Currency', required: true }),
        leave_year_start_month: v.int(body.leave_year_start_month, { field: 'Leave year start month', min: 1, max: 12, required: true }),
        deduct_absences: v.bool(body.deduct_absences),
        require_payroll_dual_control: v.bool(body.require_payroll_dual_control),
        employees_can_view_salary: v.bool(body.employees_can_view_salary),
        employees_can_check_in: v.bool(body.employees_can_check_in),
        contract_alert_days: v.int(body.contract_alert_days, { field: 'Contract alert days', min: 1, max: 365, required: true }),
        max_installment_percent: v.num(body.max_installment_percent, { field: 'Maximum installment %', max: 100 }),
        payslip_footer: v.text(body.payslip_footer, { field: 'Payslip footer', max: 300 }),
    };
    await db.transaction(async (t) => {
        const before = settings.toJSON();
        await settings.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'hr_settings', entity_id: settings.id, action: 'update', changes: diff(before, settings.toJSON(), Object.keys(data)) }, t);
    });
    res.json({ message: 'Settings saved', settings });
}));

module.exports = route;
