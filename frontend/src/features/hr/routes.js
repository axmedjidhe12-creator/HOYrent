import HrDashboardPage from "./dashboard/pages/HrDashboardPage";
import EmployeesPage from "./employees/pages/EmployeesPage";
import EmployeeDetailPage from "./employees/pages/EmployeeDetailPage";
import DepartmentsPage from "./departments/pages/DepartmentsPage";
import PositionsPage from "./positions/pages/PositionsPage";
import AttendancePage from "./attendance/pages/AttendancePage";
import LeavePage from "./leave/pages/LeavePage";
import SalaryPage from "./salary/pages/SalaryPage";
import PayrollPage from "./payroll/pages/PayrollPage";
import PayrollRunPage from "./payroll/pages/PayrollRunPage";
import PayslipsPage from "./payroll/pages/PayslipsPage";
import LoansPage from "./loans/pages/LoansPage";
import RecruitmentPage from "./recruitment/pages/RecruitmentPage";
import ReportsPage from "./reports/pages/ReportsPage";
import HrSettingsPage from "./settings/pages/HrSettingsPage";
import MyHrPage from "./self-service/pages/MyHrPage";
import AddAttendancePage from "./attendance/pages/AddAttendancePage";
import AddCandidatePage from "./recruitment/pages/AddCandidatePage";
import AddDepartmentPage from "./departments/pages/AddDepartmentPage";
import AddEmployeePage from "./employees/pages/AddEmployeePage";
import AddHolidayPage from "./attendance/pages/AddHolidayPage";
import AddLeaveRequestPage from "./leave/pages/AddLeaveRequestPage";
import AddLeaveTypePage from "./leave/pages/AddLeaveTypePage";
import AddLoanPage from "./loans/pages/AddLoanPage";
import AddOnboardingTaskPage from "./recruitment/pages/AddOnboardingTaskPage";
import AddPayrollPage from "./payroll/pages/AddPayrollPage";
import AddPositionPage from "./positions/pages/AddPositionPage";
import AddSalaryComponentPage from "./salary/pages/AddSalaryComponentPage";
import AddSchedulePage from "./attendance/pages/AddSchedulePage";
import AddVacancyPage from "./recruitment/pages/AddVacancyPage";
import BulkAttendancePage from "./attendance/pages/BulkAttendancePage";
import CorrectAttendancePage from "./attendance/pages/CorrectAttendancePage";
import EditCandidatePage from "./recruitment/pages/EditCandidatePage";
import EditDepartmentPage from "./departments/pages/EditDepartmentPage";
import EditEmployeePage from "./employees/pages/EditEmployeePage";
import EditHrSettingsPage from "./settings/pages/EditHrSettingsPage";
import EditLeaveTypePage from "./leave/pages/EditLeaveTypePage";
import EditMyContactPage from "./self-service/pages/EditMyContactPage";
import EditPositionPage from "./positions/pages/EditPositionPage";
import EditSalaryComponentPage from "./salary/pages/EditSalaryComponentPage";
import EditSchedulePage from "./attendance/pages/EditSchedulePage";
import EditVacancyPage from "./recruitment/pages/EditVacancyPage";
import MyCorrectionPage from "./self-service/pages/MyCorrectionPage";
import MyLeaveRequestPage from "./self-service/pages/MyLeaveRequestPage";
import MyLoanRequestPage from "./self-service/pages/MyLoanRequestPage";
import mergedRoles from "@/app/slices/role";

const { hr } = mergedRoles;

/** [path, permissions (any of), page]. The API enforces the same permissions. */
export const hrRoutes = [
  // Add and edit forms, each on its own page
  ["/hr/employees/add", ["Add Employees"], AddEmployeePage],
  ["/hr/employees/:id/edit", ["Edit Employees"], EditEmployeePage],
  ["/hr/departments/add", ["Manage Departments"], AddDepartmentPage],
  ["/hr/departments/:id/edit", ["Manage Departments"], EditDepartmentPage],
  ["/hr/positions/add", ["Manage Positions"], AddPositionPage],
  ["/hr/positions/:id/edit", ["Manage Positions"], EditPositionPage],
  ["/hr/attendance/add", ["Manage Attendance"], AddAttendancePage],
  ["/hr/attendance/bulk", ["Manage Attendance"], BulkAttendancePage],
  ["/hr/attendance/:id/edit", ["Manage Attendance"], CorrectAttendancePage],
  ["/hr/attendance/schedules/add", ["Manage Attendance", "Manage HR Settings"], AddSchedulePage],
  ["/hr/attendance/schedules/:id/edit", ["Manage Attendance", "Manage HR Settings"], EditSchedulePage],
  ["/hr/attendance/holidays/add", ["Manage Attendance", "Manage HR Settings"], AddHolidayPage],
  ["/hr/leave/add", ["Approve Leave"], AddLeaveRequestPage],
  ["/hr/leave/types/add", ["Manage HR Settings", "Approve Leave"], AddLeaveTypePage],
  ["/hr/leave/types/:id/edit", ["Manage HR Settings", "Approve Leave"], EditLeaveTypePage],
  ["/hr/salary/components/add", ["Manage Salary"], AddSalaryComponentPage],
  ["/hr/salary/components/:id/edit", ["Manage Salary"], EditSalaryComponentPage],
  ["/hr/payroll/add", ["Create Payroll"], AddPayrollPage],
  ["/hr/loans/add", hr.loans, AddLoanPage],
  ["/hr/recruitment/vacancies/add", hr.recruitment, AddVacancyPage],
  ["/hr/recruitment/vacancies/:id/edit", hr.recruitment, EditVacancyPage],
  ["/hr/recruitment/vacancies/:vacancyId/candidates/add", hr.recruitment, AddCandidatePage],
  ["/hr/recruitment/vacancies/:vacancyId/candidates/:id/edit", hr.recruitment, EditCandidatePage],
  ["/hr/recruitment/onboarding/add", hr.recruitment, AddOnboardingTaskPage],
  ["/hr/settings/edit", hr.settings, EditHrSettingsPage],
  ["/my-hr/profile/edit", hr.self, EditMyContactPage],
  ["/my-hr/leave/add", hr.self, MyLeaveRequestPage],
  ["/my-hr/loans/add", hr.self, MyLoanRequestPage],
  ["/my-hr/corrections/add", hr.self, MyCorrectionPage],
  // Screens
  ["/hr/dashboard", hr.dashboard, HrDashboardPage],
  ["/hr/employees", hr.employees, EmployeesPage],
  ["/hr/employees/:id", hr.employees, EmployeeDetailPage],
  ["/hr/departments", hr.departments, DepartmentsPage],
  ["/hr/positions", hr.positions, PositionsPage],
  ["/hr/attendance", hr.attendance, AttendancePage],
  ["/hr/leave", hr.leave, LeavePage],
  ["/hr/salary", hr.salary, SalaryPage],
  ["/hr/payroll", hr.payroll, PayrollPage],
  ["/hr/payroll/:id", hr.payroll, PayrollRunPage],
  ["/hr/payslips", hr.payslips, PayslipsPage],
  ["/hr/loans", hr.loans, LoansPage],
  ["/hr/recruitment", hr.recruitment, RecruitmentPage],
  ["/hr/reports", hr.reports, ReportsPage],
  ["/hr/settings", hr.settings, HrSettingsPage],
  ["/my-hr", hr.self, MyHrPage],
];
