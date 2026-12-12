// HR module permission groups (any listed permission grants access).
// Super Admin holds every HR permission through migration 010.
module.exports = {
    hr_dashboardRoles: ['View HR Dashboard'],
    hr_lookupRoles: [
        'View HR Dashboard',
        'View Employees',
        'Manage Team',
        'Manage Attendance',
        'View Attendance',
        'View Leave',
        'Approve Leave',
        'View Payroll',
        'Manage Salary',
        'View Salary',
        'Manage Loans',
        'Manage Recruitment',
        'View HR Reports',
        'Manage HR Settings',
    ],

    hr_employee_viewRoles: ['View Employees', 'Manage Team'],
    hr_employee_createRoles: ['Add Employees'],
    hr_employee_updateRoles: ['Edit Employees'],
    hr_employee_archiveRoles: ['Archive Employees'],
    hr_documentRoles: ['Manage Employee Documents'],

    hr_departmentViewRoles: ['Manage Departments', 'View Employees', 'Manage Team', 'View HR Dashboard'],
    hr_departmentManageRoles: ['Manage Departments'],
    hr_positionViewRoles: ['Manage Positions', 'View Employees', 'Manage Recruitment'],
    hr_positionManageRoles: ['Manage Positions'],

    hr_attendance_viewRoles: ['View Attendance', 'Manage Attendance', 'Manage Team'],
    hr_attendance_manageRoles: ['Manage Attendance'],
    hr_attendance_reviewRoles: ['Manage Attendance', 'Manage Team'],

    hr_leave_viewRoles: ['View Leave', 'Approve Leave', 'Manage Team'],
    hr_leave_requestRoles: ['Request Leave', 'Approve Leave', 'View Leave'],
    hr_leave_approveRoles: ['Approve Leave'],
    hr_leave_configRoles: ['Manage HR Settings', 'Approve Leave'],

    hr_salary_viewRoles: ['View Salary', 'Manage Salary'],
    hr_salary_manageRoles: ['Manage Salary'],

    hr_payroll_viewRoles: ['View Payroll'],
    hr_payroll_createRoles: ['Create Payroll'],
    hr_payroll_calculateRoles: ['Calculate Payroll'],
    hr_payroll_approveRoles: ['Approve Payroll'],
    hr_payroll_finalizeRoles: ['Finalize Payroll'],
    hr_payroll_payRoles: ['Record Payroll Payments'],
    hr_payslipRoles: ['View Payslips', 'View Payroll'],

    hr_loanRoles: ['Manage Loans'],
    hr_recruitmentRoles: ['Manage Recruitment'],
    hr_reportRoles: ['View HR Reports'],
    hr_settingsRoles: ['Manage HR Settings'],
    hr_selfRoles: ['Employee Self Service'],
};
