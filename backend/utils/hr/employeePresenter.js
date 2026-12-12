const { HR, can, isSuperAdmin } = require('./hrAccess');

const FINANCIAL = ['basic_salary', 'payment_method', 'bank', 'account_holder_name', 'account_number', 'wallet_number'];
const PERSONAL = [
    'national_id',
    'passport_number',
    'date_of_birth',
    'marital_status',
    'address',
    'emergency_contact',
    'emergency_contact_name',
    'emergency_contact_relationship',
    'emergency_contact_phone',
    'skills',
    'work_experience_if_any',
];

/**
 * Strip fields the caller is not allowed to see.
 *  - salary & bank details need View Salary / Manage Salary
 *  - personal identity details need HR-wide access (View Employees)
 *  - `self` = the employee viewing their own record (self-service)
 */
function presentEmployee(employee, req, { self = false, allowSalary = false } = {}) {
    if (!employee) return null;
    const data = typeof employee.toJSON === 'function' ? employee.toJSON() : { ...employee };
    const superAdmin = isSuperAdmin(req);
    const salaryOk = superAdmin || can(req, HR.SAL_VIEW, HR.SAL_MANAGE) || (self && allowSalary);
    const personalOk = superAdmin || self || can(req, HR.EMP_VIEW);
    if (!salaryOk) {
        FINANCIAL.forEach((f) => delete data[f]);
        data.salary_restricted = true;
    } else if (!superAdmin && !can(req, HR.SAL_MANAGE)) {
        // Viewers see masked account numbers; only salary managers see them in full.
        if (data.account_number) data.account_number = `••••${String(data.account_number).slice(-4)}`;
        if (data.wallet_number) data.wallet_number = `••••${String(data.wallet_number).slice(-4)}`;
    }
    if (!personalOk) PERSONAL.forEach((f) => delete data[f]);
    if (data.Manager) {
        data.Manager = { id: data.Manager.id, code: data.Manager.code, first_name: data.Manager.first_name, last_name: data.Manager.last_name };
    }
    return data;
}

module.exports = { presentEmployee, FINANCIAL, PERSONAL };
