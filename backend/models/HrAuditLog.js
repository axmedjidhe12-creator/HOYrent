const db = require('../database');
const Sequelize = require('sequelize');

/** Append-only audit trail for sensitive HR actions. */
const HrAuditLog = db.define(
    'HrAuditLog',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        entity: { type: Sequelize.STRING(40), allowNull: false },
        entity_id: { type: Sequelize.INTEGER, allowNull: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: true },
        action: { type: Sequelize.STRING(60), allowNull: false },
        summary: { type: Sequelize.STRING, allowNull: true },
        changes: { type: Sequelize.TEXT, allowNull: true },
        performed_by: { type: Sequelize.INTEGER, allowNull: true },
        ip_address: { type: Sequelize.STRING(64), allowNull: true },
        record_client_id: { type: Sequelize.INTEGER, allowNull: true },
        record_company_id: { type: Sequelize.INTEGER, allowNull: true },
    },
    {
        updatedAt: false,
        indexes: [
            { name: 'hr_audit_entity_idx', fields: ['entity', 'entity_id'] },
            { name: 'hr_audit_employee_idx', fields: ['employee_id'] },
        ],
    }
);

module.exports = HrAuditLog;
