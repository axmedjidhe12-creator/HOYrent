import HrDashboardPage from "./pages/HrDashboardPage";
import EmployeesPage from "./pages/EmployeesPage";
import EmployeeDetailPage from "./pages/EmployeeDetailPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import PositionsPage from "./pages/PositionsPage";
import AttendancePage from "./pages/AttendancePage";
import LeavePage from "./pages/LeavePage";
import SalaryPage from "./pages/SalaryPage";
import PayrollPage from "./pages/PayrollPage";
import PayrollRunPage from "./pages/PayrollRunPage";
import PayslipsPage from "./pages/PayslipsPage";
import LoansPage from "./pages/LoansPage";
import RecruitmentPage from "./pages/RecruitmentPage";
import ReportsPage from "./pages/ReportsPage";
import HrSettingsPage from "./pages/HrSettingsPage";
import MyHrPage from "./pages/MyHrPage";
import mergedRoles from "@/app/slices/role";

const { hr } = mergedRoles;

/** [path, permissions (any of), page]. The API enforces the same permissions. */
export const hrRoutes = [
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
