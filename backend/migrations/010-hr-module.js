const fs = require('fs');
const path = require('path');
const db = require('../database');
const PermissionCategory = require('../models/PermissionCategory');
const Employee = require('../models/Employee');
const { ensureRolePermission, ensureUserPermission, ensureColumn } = require('./helpers/permissionSql');

const HR_CATEGORY = 12;

// name → UI group. The first block already exists (ids 12–15) and is only regrouped.
const PERMISSIONS = [
    ['View Employees', 'Manage Employees'],
    ['Add Employees', 'Manage Employees'],
    ['Edit Employees', 'Manage Employees'],
    ['Delete Employees', 'Manage Employees'],
    ['Archive Employees', 'Manage Employees'],
    ['Manage Employee Documents', 'Manage Employees'],
    ['Manage Team', 'Manage Employees'],
    ['View HR Dashboard', 'HR General'],
    ['Manage Departments', 'HR General'],
    ['Manage Positions', 'HR General'],
    ['View HR Reports', 'HR General'],
    ['Manage HR Settings', 'HR General'],
    ['Manage Recruitment', 'HR General'],
    ['View Attendance', 'Attendance & Leave'],
    ['Manage Attendance', 'Attendance & Leave'],
    ['View Leave', 'Attendance & Leave'],
    ['Request Leave', 'Attendance & Leave'],
    ['Approve Leave', 'Attendance & Leave'],
    ['View Salary', 'Salary & Payroll'],
    ['Manage Salary', 'Salary & Payroll'],
    ['View Payroll', 'Salary & Payroll'],
    ['Create Payroll', 'Salary & Payroll'],
    ['Calculate Payroll', 'Salary & Payroll'],
    ['Approve Payroll', 'Salary & Payroll'],
    ['Finalize Payroll', 'Salary & Payroll'],
    ['Record Payroll Payments', 'Salary & Payroll'],
    ['View Payslips', 'Salary & Payroll'],
    ['Manage Loans', 'Salary & Payroll'],
    ['Employee Self Service', 'Self Service'],
];

// HR Manager prepares payroll. Salary changes, payroll approval/finalisation/payment
// and loans are deliberately NOT granted; a Super Admin can add them to the role.
const HR_MANAGER = [
    'View HR Dashboard',
    'View Employees',
    'Add Employees',
    'Edit Employees',
    'Archive Employees',
    'Manage Employee Documents',
    'Manage Departments',
    'Manage Positions',
    'View Attendance',
    'Manage Attendance',
    'View Leave',
    'Request Leave',
    'Approve Leave',
    'View Salary',
    'View Payroll',
    'Create Payroll',
    'Calculate Payroll',
    'View Payslips',
    'Manage Recruitment',
    'View HR Reports',
    'Manage HR Settings',
    'Employee Self Service',
];

const BASELINE = ['View Profile', 'Public Access'];

// parent 1 = only a Super Admin can assign the role (it can approve money).
const NEW_ROLES = [
    {
        role: 'Department Manager',
        plural: 'Department Managers',
        color: '#0e7490',
        parent: 2,
        permissions: ['View HR Dashboard', 'Manage Team', 'Request Leave', 'Approve Leave', 'Employee Self Service', ...BASELINE],
    },
    {
        role: 'Finance Officer',
        plural: 'Finance Officers',
        color: '#15803d',
        parent: 1,
        permissions: [
            'View Salary',
            'View Payroll',
            'Approve Payroll',
            'Finalize Payroll',
            'Record Payroll Payments',
            'View Payslips',
            'Manage Loans',
            'View HR Reports',
            'Request Leave',
            'Employee Self Service',
            ...BASELINE,
        ],
    },
    {
        role: 'Employee',
        plural: 'Employees',
        color: '#475569',
        parent: 2,
        permissions: ['Request Leave', 'Employee Self Service', ...BASELINE],
    },
];

// Editable starting points, not statutory values.
const LEAVE_TYPES = [
    { code: 'ANNUAL', name: 'Annual leave', annual_entitlement_days: 16, allow_carry_forward: true, max_carry_forward_days: 5 },
    { code: 'SICK', name: 'Sick leave', annual_entitlement_days: 10 },
    { code: 'MATERNITY', name: 'Maternity leave', annual_entitlement_days: 90 },
    { code: 'PATERNITY', name: 'Paternity leave', annual_entitlement_days: 3 },
    { code: 'EMERGENCY', name: 'Emergency leave', annual_entitlement_days: 3 },
    { code: 'COMPASSIONATE', name: 'Compassionate leave', annual_entitlement_days: 3 },
    { code: 'UNPAID', name: 'Unpaid leave', annual_entitlement_days: 0, is_paid: false, tracks_balance: false },
];

// Earnings only: tax and pension rules must be entered by the organisation.
const COMPONENTS = [
    { code: 'HOUSING', name: 'Housing allowance', type: 'earning', category: 'housing' },
    { code: 'TRANSPORT', name: 'Transport allowance', type: 'earning', category: 'transport' },
    { code: 'MEAL', name: 'Meal allowance', type: 'earning', category: 'meal' },
    { code: 'COMMUNICATION', name: 'Communication allowance', type: 'earning', category: 'communication' },
    { code: 'OVERTIME', name: 'Overtime', type: 'earning', category: 'overtime' },
    { code: 'BONUS', name: 'Bonus', type: 'earning', category: 'bonus' },
];

const select = async (sql, replacements) => (await db.query(sql, { replacements }))[0];

/** Bring the pre-existing Employees table up to the HR model without dropping it. */
async function upgradeEmployees() {
    const queryInterface = db.getQueryInterface();
    const table = Employee.getTableName();
    const existing = await select("SHOW TABLES LIKE 'employees'");
    // sync() on an old table would try to index columns that are not there yet.
    if (!existing.length) return Employee.sync();
    const columns = await queryInterface.describeTable(table);
    if (!columns.department_id) {
        // Old value sets differ: widen to text, translate, then apply the new types.
        await db.query(`ALTER TABLE \`${table}\` MODIFY status VARCHAR(40) NULL, MODIFY employee_type VARCHAR(40) NULL`);
        await db.query(`UPDATE \`${table}\` SET status = CASE status WHEN 'Inactive' THEN 'suspended' ELSE 'active' END`);
        await db.query(
            `UPDATE \`${table}\` SET employee_type = CASE employee_type WHEN 'Part Time' THEN 'part_time' WHEN 'Contract' THEN 'contract' ELSE 'full_time' END`
        );
        await db.query(`UPDATE \`${table}\` SET first_name = COALESCE(first_name, '-'), last_name = COALESCE(last_name, '-')`);
    }
    const retype = ['status', 'employee_type', 'account_number', 'date_of_birth', 'join_date', 'code', 'first_name', 'last_name'];
    for (const [name, attribute] of Object.entries(Employee.rawAttributes)) {
        if (name === 'id' || name === 'createdAt' || name === 'updatedAt') continue;
        if (!columns[name]) await queryInterface.addColumn(table, name, attribute);
        else if (!columns.department_id && retype.includes(name)) await queryInterface.changeColumn(table, name, attribute);
    }
    const indexes = (await queryInterface.showIndex(table)).map((i) => i.name);
    for (const index of Employee.options.indexes) {
        if (!indexes.includes(index.name)) await queryInterface.addIndex(table, index.fields, { name: index.name, unique: !!index.unique });
    }
}

async function permissionId(name, group) {
    const [found] = await select('SELECT id FROM Permissions WHERE permission = ? ORDER BY id LIMIT 1', [name]);
    if (found) {
        if (group) await select('UPDATE Permissions SET category_id = ?, grouped_under = ? WHERE id = ?', [HR_CATEGORY, group, found.id]);
        return found.id;
    }
    if (!group) throw new Error(`Permission "${name}" is missing; run earlier migrations first`);
    await db.query('INSERT INTO Permissions (permission, system, category_id, grouped_under) VALUES (?, 1, ?, ?)', {
        replacements: [name, HR_CATEGORY, group],
    });
    return permissionId(name, group);
}

async function ensureRole({ role, plural, color, parent }) {
    const [found] = await select('SELECT id FROM Roles WHERE role = ? AND record_client_id IS NULL LIMIT 1', [role]);
    if (found) return { id: found.id, created: false };
    await db.query('INSERT INTO Roles (role, plural, color, system, record_client_id, parent) VALUES (?, ?, ?, 1, NULL, ?)', {
        replacements: [role, plural, color, parent],
    });
    const [created] = await select('SELECT id FROM Roles WHERE role = ? AND record_client_id IS NULL LIMIT 1', [role]);
    return { id: created.id, created: true };
}

async function seedCompany(company, models) {
    const owner = { record_company_id: company.id, record_client_id: company.record_client_id, added_by: 1 };
    const { HrLeaveType, HrWorkSchedule, HrSalaryComponent, HrSetting } = models;
    await HrSetting.findOrCreate({ where: { record_company_id: company.id }, defaults: owner });
    if (!(await HrWorkSchedule.count({ where: { record_company_id: company.id } }))) {
        await HrWorkSchedule.create({ ...owner, name: 'Standard week (Mon–Fri)', work_days: '[1,2,3,4,5]', start_time: '08:30', end_time: '17:30', break_minutes: 60, grace_minutes: 15, is_default: true });
    }
    for (const type of LEAVE_TYPES) {
        await HrLeaveType.findOrCreate({
            where: { record_company_id: company.id, code: type.code },
            defaults: { ...owner, description: 'Default value – adjust to your policy', ...type },
        });
    }
    if (!(await HrSalaryComponent.count({ where: { record_company_id: company.id } }))) {
        await HrSalaryComponent.bulkCreate(COMPONENTS.map((c, i) => ({ ...owner, ...c, calculation: 'fixed', sort_order: i })));
    }
}

const hrModule = async () => {
    await upgradeEmployees();

    const models = {};
    const modelsDir = path.join(__dirname, '..', 'models');
    for (const file of fs.readdirSync(modelsDir).filter((f) => /^Hr\w+\.js$/.test(f))) {
        const name = path.basename(file, '.js');
        models[name] = require(path.join(modelsDir, file));
        await models[name].sync();
    }
    await ensureColumn('Users', 'employee_id', 'INT NULL');
    await ensureColumn('HrLeaveTypes', 'accrual_method', "VARCHAR(10) NOT NULL DEFAULT 'annual'");

    await PermissionCategory.upsert({ id: HR_CATEGORY, name: 'Human Resources', system: 1 });
    const ids = {};
    for (const [name, group] of PERMISSIONS) ids[name] = await permissionId(name, group);
    for (const name of BASELINE) ids[name] = await permissionId(name, null);

    const [admin] = await select('SELECT id FROM Users WHERE id = 1');
    for (const [name] of PERMISSIONS) {
        await ensureRolePermission(1, ids[name], 1);
        if (admin) await ensureUserPermission(1, ids[name]);
    }
    for (const name of HR_MANAGER) await ensureRolePermission(2, ids[name], 1);

    for (const definition of NEW_ROLES) {
        const { id, created } = await ensureRole(definition);
        // Only on first creation, so an administrator's later changes are kept.
        if (created) for (const name of definition.permissions) await ensureRolePermission(id, ids[name], 1);
    }

    const companies = await select('SELECT id, record_client_id FROM Companies');
    for (const company of companies) await seedCompany(company, models);
};

module.exports = hrModule;
