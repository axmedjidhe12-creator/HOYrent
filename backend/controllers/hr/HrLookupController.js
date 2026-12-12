const express = require('express');
const route = express.Router();
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const db = require('../../database');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const HrWorkSchedule = require('../../models/HrWorkSchedule');
const HrLeaveType = require('../../models/HrLeaveType');
const HrSalaryComponent = require('../../models/HrSalaryComponent');
const HrAttendance = require('../../models/HrAttendance');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrPayrollRun = require('../../models/HrPayrollRun');
const HrLoan = require('../../models/HrLoan');
const HrJobApplication = require('../../models/HrJobApplication');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const { HR, can, handle, scopeWhere, employeeFilter, isSuperAdmin } = require('../../utils/hr/hrAccess');
const { CURRENCIES } = require('../../utils/hr/modelColumns');

/** Reference lists and enums used by HR forms and filters (scoped to the caller's organisation). */
route.get(
    '/',
    verifyRoles(Roles.hr_lookupRoles),
    handle(async (req, res) => {
        const scope = scopeWhere(req);
        const empFilter = await employeeFilter(req, 'id');
        const [departments, positions, employees, schedules, leaveTypes, components] = await Promise.all([
            HrDepartment.findAll({ where: scope, attributes: ['id', 'name', 'code', 'is_active', 'head_employee_id'], order: [['name', 'ASC']] }),
            HrPosition.findAll({ where: scope, attributes: ['id', 'title', 'department_id', 'is_active', 'level'], order: [['title', 'ASC']] }),
            Employee.findAll({
                where: { ...scope, ...empFilter, isRecordArchived: false },
                attributes: ['id', 'code', 'first_name', 'middle_name', 'last_name', 'department_id', 'position_id', 'status'],
                order: [['first_name', 'ASC']],
            }),
            HrWorkSchedule.findAll({ where: { ...scope, is_active: true }, order: [['name', 'ASC']] }),
            HrLeaveType.findAll({ where: scope, order: [['name', 'ASC']] }),
            can(req, HR.SAL_VIEW, HR.SAL_MANAGE) || isSuperAdmin(req)
                ? HrSalaryComponent.findAll({ where: scope, order: [['type', 'DESC'], ['sort_order', 'ASC']] })
                : [],
        ]);
        res.json({
            departments,
            positions,
            employees,
            schedules,
            leaveTypes,
            components,
            enums: {
                currencies: CURRENCIES,
                employmentTypes: Employee.EMPLOYMENT_TYPES,
                employmentStatuses: Employee.EMPLOYMENT_STATUSES,
                paymentMethods: Employee.PAYMENT_METHODS,
                positionLevels: HrPosition.LEVELS,
                attendanceStatuses: HrAttendance.STATUSES,
                leaveStatuses: HrLeaveRequest.STATUSES,
                payrollStatuses: HrPayrollRun.STATUSES,
                payrollPeriodTypes: HrPayrollRun.PERIOD_TYPES,
                loanStatuses: HrLoan.STATUSES,
                applicationStatuses: HrJobApplication.STATUSES,
                documentTypes: HrEmployeeDocument.DOCUMENT_TYPES,
                componentCategories: HrSalaryComponent.CATEGORIES,
                componentCalculations: HrSalaryComponent.CALCULATIONS,
                systemCategories: HrSalaryComponent.SYSTEM_CATEGORIES,
            },
        });
    })
);

/** Login accounts in the organisation that are not yet linked to an employee record. */
route.get(
    '/linkable-users',
    verifyRoles([...Roles.hr_employee_createRoles, ...Roles.hr_employee_updateRoles]),
    handle(async (req, res) => {
        const search = String(req.query.search || '').trim();
        const companyId = req.tenant?.companyId ?? null;
        const where = ['u.employee_id IS NULL', 'u.active = 1'];
        const replacements = {};
        if (!isSuperAdmin(req)) {
            where.push('u.record_company_id = :companyId');
            replacements.companyId = companyId;
        }
        if (search) {
            where.push('(u.username LIKE :q OR u.email LIKE :q OR u.first_name LIKE :q OR u.last_name LIKE :q)');
            replacements.q = `%${search}%`;
        }
        const [rows] = await db.query(
            `SELECT u.id, u.username, u.email, u.first_name, u.last_name, r.role
             FROM Users u LEFT JOIN Roles r ON r.id = u.role_id
             WHERE ${where.join(' AND ')} ORDER BY u.first_name LIMIT 50`,
            { replacements }
        );
        res.json(rows);
    })
);

module.exports = route;
