const HrAuditLog = require('../../models/HrAuditLog');

/** Fields whose values must never be written to the audit trail in clear text. */
const MASKED = new Set(['account_number', 'wallet_number', 'national_id', 'passport_number']);

function diff(before = {}, after = {}, fields = null) {
    const keys = fields || [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])];
    const changes = {};
    keys.forEach((key) => {
        if (['updatedAt', 'createdAt', 'updated_by'].includes(key)) return;
        const a = before?.[key] ?? null;
        const b = after?.[key] ?? null;
        if (String(a) !== String(b)) {
            changes[key] = MASKED.has(key) ? { from: a ? '••••' : null, to: b ? '••••' : null } : { from: a, to: b };
        }
    });
    return changes;
}

/**
 * Record an HR action. Runs inside the caller's transaction when provided so
 * an audit entry exists if and only if the change was committed.
 */
async function audit(req, { entity, entity_id = null, employee_id = null, action, summary = null, changes = null }, transaction) {
    return HrAuditLog.create(
        {
            entity,
            entity_id,
            employee_id,
            action,
            summary: summary ? String(summary).slice(0, 250) : null,
            changes: changes && Object.keys(changes).length ? JSON.stringify(changes) : null,
            performed_by: req?.user?.id ?? null,
            ip_address: req?.ip ? String(req.ip).slice(0, 60) : null,
            record_client_id: req?.tenant?.clientId ?? req?.user?.client ?? null,
            record_company_id: req?.tenant?.companyId ?? req?.user?.company ?? null,
        },
        { transaction }
    );
}

module.exports = { audit, diff };
