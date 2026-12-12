/**
 * Human Resource Management module. Registered automatically by
 * modules/index.js: associations at boot, routes after verifyJWT + tenantScope.
 */
const User = require('../models/User');
const Employee = require('../models/Employee');
const HrDepartment = require('../models/HrDepartment');
const HrPosition = require('../models/HrPosition');
const HrEmploymentHistory = require('../models/HrEmploymentHistory');
const HrEmployeeDocument = require('../models/HrEmployeeDocument');
const HrWorkSchedule = require('../models/HrWorkSchedule');
const HrAttendance = require('../models/HrAttendance');
const HrAttendanceCorrection = require('../models/HrAttendanceCorrection');
const HrLeaveType = require('../models/HrLeaveType');
const HrLeaveBalance = require('../models/HrLeaveBalance');
const HrLeaveRequest = require('../models/HrLeaveRequest');
const HrSalaryComponent = require('../models/HrSalaryComponent');
const HrEmployeeSalaryComponent = require('../models/HrEmployeeSalaryComponent');
const HrSalaryHistory = require('../models/HrSalaryHistory');
const HrPayrollRun = require('../models/HrPayrollRun');
const HrPayrollItem = require('../models/HrPayrollItem');
const HrPayrollLine = require('../models/HrPayrollLine');
const HrLoan = require('../models/HrLoan');
const HrLoanRepayment = require('../models/HrLoanRepayment');
const HrJobVacancy = require('../models/HrJobVacancy');
const HrJobApplication = require('../models/HrJobApplication');
const HrOnboardingTask = require('../models/HrOnboardingTask');
const HrAuditLog = require('../models/HrAuditLog');
require('../models/HrHoliday');
require('../models/HrLeaveBalanceTransaction');
require('../models/HrSetting');

// Integrity is enforced in the HR services (scoped lookups + transactions);
// DB-level FK constraints are disabled so alter-sync never fails on the
// Employee ↔ Department cycle.
const opts = (as, foreignKey) => ({ as, foreignKey, constraints: false });

const associate = () => {
    Employee.belongsTo(HrDepartment, opts('Department', 'department_id'));
    HrDepartment.hasMany(Employee, opts('Employees', 'department_id'));
    Employee.belongsTo(HrPosition, opts('Position', 'position_id'));
    HrPosition.hasMany(Employee, opts('PositionEmployees', 'position_id'));
    Employee.belongsTo(Employee, opts('Manager', 'manager_id'));
    Employee.belongsTo(HrWorkSchedule, opts('Schedule', 'schedule_id'));
    HrDepartment.belongsTo(Employee, opts('Head', 'head_employee_id'));
    HrPosition.belongsTo(HrDepartment, opts('Department', 'department_id'));
    HrDepartment.hasMany(HrPosition, opts('Positions', 'department_id'));

    [
        HrEmploymentHistory,
        HrEmployeeDocument,
        HrAttendance,
        HrAttendanceCorrection,
        HrLeaveBalance,
        HrLeaveRequest,
        HrEmployeeSalaryComponent,
        HrSalaryHistory,
        HrPayrollItem,
        HrLoan,
        HrOnboardingTask,
    ].forEach((Model) => Model.belongsTo(Employee, opts('Employee', 'employee_id')));

    HrLeaveRequest.belongsTo(HrLeaveType, opts('LeaveType', 'leave_type_id'));
    HrLeaveBalance.belongsTo(HrLeaveType, opts('LeaveType', 'leave_type_id'));
    HrLeaveRequest.belongsTo(User, opts('Reviewer', 'reviewer_id'));
    HrAttendanceCorrection.belongsTo(User, opts('Reviewer', 'reviewed_by'));

    HrEmployeeSalaryComponent.belongsTo(HrSalaryComponent, opts('Component', 'component_id'));
    HrSalaryHistory.belongsTo(User, opts('ChangedBy', 'added_by'));

    HrPayrollRun.hasMany(HrPayrollItem, opts('Items', 'payroll_run_id'));
    HrPayrollItem.belongsTo(HrPayrollRun, opts('Run', 'payroll_run_id'));
    HrPayrollItem.hasMany(HrPayrollLine, opts('Lines', 'payroll_item_id'));
    HrPayrollRun.belongsTo(User, opts('PreparedBy', 'prepared_by'));
    HrPayrollRun.belongsTo(User, opts('ReviewedBy', 'reviewed_by'));
    HrPayrollRun.belongsTo(User, opts('ApprovedBy', 'approved_by'));
    HrPayrollRun.belongsTo(User, opts('FinalizedBy', 'finalized_by'));

    HrLoan.hasMany(HrLoanRepayment, opts('Repayments', 'loan_id'));

    HrJobVacancy.hasMany(HrJobApplication, opts('Applications', 'vacancy_id'));
    HrJobApplication.belongsTo(HrJobVacancy, opts('Vacancy', 'vacancy_id'));
    HrJobVacancy.belongsTo(HrDepartment, opts('Department', 'department_id'));
    HrJobVacancy.belongsTo(HrPosition, opts('Position', 'position_id'));

    HrAuditLog.belongsTo(User, opts('Actor', 'performed_by'));
    HrEmploymentHistory.belongsTo(User, opts('Actor', 'added_by'));
};

const assignRoutes = (app) => {
    app.use('/api/hr/me', require('../controllers/hr/SelfServiceController'));
    app.use('/api/hr/dashboard', require('../controllers/hr/HrDashboardController'));
    app.use('/api/hr/lookups', require('../controllers/hr/HrLookupController'));
    app.use('/api/hr/employees', require('../controllers/hr/EmployeeController'));
    app.use('/api/hr/departments', require('../controllers/hr/DepartmentController'));
    app.use('/api/hr/positions', require('../controllers/hr/PositionController'));
    app.use('/api/hr/attendance', require('../controllers/hr/AttendanceController'));
    app.use('/api/hr/leave', require('../controllers/hr/LeaveController'));
    app.use('/api/hr/salary', require('../controllers/hr/SalaryController'));
    app.use('/api/hr/payroll', require('../controllers/hr/PayrollController'));
    app.use('/api/hr/payslips', require('../controllers/hr/PayslipController'));
    app.use('/api/hr/loans', require('../controllers/hr/LoanController'));
    app.use('/api/hr/recruitment', require('../controllers/hr/RecruitmentController'));
    app.use('/api/hr/reports', require('../controllers/hr/HrReportController'));
    app.use('/api/hr/settings', require('../controllers/hr/HrSettingsController'));

    require('../utils/hr/hrScheduler').start();
};

module.exports = { associate, assignRoutes };
