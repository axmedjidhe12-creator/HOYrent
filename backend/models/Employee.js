const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'contract', 'temporary', 'internship'];
const EMPLOYMENT_STATUSES = [
    'active',
    'on_probation',
    'on_leave',
    'suspended',
    'resigned',
    'terminated',
    'retired',
];
const SEPARATED_STATUSES = ['resigned', 'terminated', 'retired'];
const PAYMENT_METHODS = ['bank_transfer', 'mobile_money', 'cash', 'cheque', 'other'];

/**
 * HR employee record. Linked to a login account through Users.employee_id
 * (the existing User → Employee association), never duplicated.
 */
const Employee = db.define(
    'Employee',
    {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            allowNull: false,
            autoIncrement: true,
        },
        // 1. Personal information
        code: { type: Sequelize.STRING(40), allowNull: true },
        first_name: { type: Sequelize.STRING, allowNull: false },
        middle_name: { type: Sequelize.STRING, allowNull: true },
        last_name: { type: Sequelize.STRING, allowNull: false },
        gender: enumOf(['Male', 'Female'], null, true),
        date_of_birth: { type: Sequelize.DATEONLY, allowNull: true },
        national_id: { type: Sequelize.STRING, allowNull: true },
        passport_number: { type: Sequelize.STRING, allowNull: true },
        marital_status: enumOf(['single', 'married', 'divorced', 'widowed'], null, true),
        profile_picture: { type: Sequelize.TEXT, allowNull: true },

        // 2. Contact information
        phone: { type: Sequelize.STRING, allowNull: true },
        alt_phone: { type: Sequelize.STRING, allowNull: true },
        email: { type: Sequelize.STRING, allowNull: true },
        address: { type: Sequelize.TEXT, allowNull: true },
        city: { type: Sequelize.STRING, allowNull: true },
        emergency_contact: { type: Sequelize.TEXT, allowNull: true },
        emergency_contact_name: { type: Sequelize.STRING, allowNull: true },
        emergency_contact_relationship: { type: Sequelize.STRING, allowNull: true },
        emergency_contact_phone: { type: Sequelize.STRING, allowNull: true },

        // 3. Employment information
        department_id: { type: Sequelize.INTEGER, allowNull: true },
        position_id: { type: Sequelize.INTEGER, allowNull: true },
        manager_id: { type: Sequelize.INTEGER, allowNull: true },
        schedule_id: { type: Sequelize.INTEGER, allowNull: true },
        employee_type: enumOf(EMPLOYMENT_TYPES, 'full_time'),
        status: enumOf(EMPLOYMENT_STATUSES, 'active'),
        join_date: { type: Sequelize.DATEONLY, allowNull: true },
        contract_start_date: { type: Sequelize.DATEONLY, allowNull: true },
        contract_end_date: { type: Sequelize.DATEONLY, allowNull: true },
        probation_end_date: { type: Sequelize.DATEONLY, allowNull: true },
        separation_date: { type: Sequelize.DATEONLY, allowNull: true },
        work_location: { type: Sequelize.STRING, allowNull: true },
        photo_key: { type: Sequelize.STRING, allowNull: true },
        photo_mimetype: { type: Sequelize.STRING(40), allowNull: true },
        basic_salary: money(true),
        salary_currency: enumOf(CURRENCIES, 'ETB', true),

        // 4. Financial and payment information (restricted)
        payment_method: enumOf(PAYMENT_METHODS, null, true),
        bank: { type: Sequelize.STRING, allowNull: true },
        account_holder_name: { type: Sequelize.STRING, allowNull: true },
        account_number: { type: Sequelize.STRING, allowNull: true },
        wallet_number: { type: Sequelize.STRING, allowNull: true },

        skills: { type: Sequelize.TEXT, allowNull: true },
        work_experience_if_any: { type: Sequelize.TEXT, allowNull: true },
        contract_alert_sent_for: { type: Sequelize.DATEONLY, allowNull: true },

        isRecordArchived: { type: Sequelize.BOOLEAN, defaultValue: false },
        archived_reason: { type: Sequelize.TEXT, allowNull: true },
        is_system_record: { type: Sequelize.BOOLEAN, defaultValue: false },
        is_record_active: { type: Sequelize.BOOLEAN, defaultValue: true },
        record_inactive_reason: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'employees_company_code_unique', unique: true, fields: ['record_company_id', 'code'] },
            { name: 'employees_department_idx', fields: ['department_id'] },
            { name: 'employees_status_idx', fields: ['status'] },
        ],
    }
);

Employee.addHook('beforeCreate', async (record, options) => {
    if (record.code) return;
    const [rows] = await db.query(
        `SELECT code FROM Employees WHERE record_company_id <=> ? AND code LIKE 'EMP%'
         ORDER BY CAST(SUBSTRING(code, 4) AS UNSIGNED) DESC LIMIT 1`,
        { replacements: [record.record_company_id ?? null], transaction: options?.transaction }
    );
    const last = parseInt(String(rows?.[0]?.code || '').replace(/\D/g, ''), 10);
    const next = Number.isFinite(last) ? last + 1 : 1;
    record.code = `EMP${String(next).padStart(4, '0')}`;
});

// The storage key stays on the server; clients only learn whether a photo exists.
Employee.prototype.toJSON = function toJSON() {
    const data = { ...this.get({ plain: true }) };
    if ('photo_key' in data) {
        data.has_photo = Boolean(data.photo_key);
        delete data.photo_key;
        delete data.photo_mimetype;
    }
    return data;
};

Employee.EMPLOYMENT_TYPES = EMPLOYMENT_TYPES;
Employee.EMPLOYMENT_STATUSES = EMPLOYMENT_STATUSES;
Employee.SEPARATED_STATUSES = SEPARATED_STATUSES;
Employee.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = Employee;
