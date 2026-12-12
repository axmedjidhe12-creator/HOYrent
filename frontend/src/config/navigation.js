import { useSelector } from "react-redux";
import {
  LayoutDashboard,
  Users,
  Shield,
  Building2,
  Building,
  UserCircle,
  Settings,
  Home,
  KeyRound,
  Search,
  ClipboardList,
  ListOrdered,
  ShieldCheck,
  CreditCard,
  ChartColumn,
  Contact,
  Network,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  Banknote,
  Wallet,
  ReceiptText,
  HandCoins,
  UserPlus,
  FileChartColumn,
  SlidersHorizontal,
  IdCard,
} from "lucide-react";
import { filterNavByPermissions } from "@/utils/permissions";
import { selectCurrentPermissions } from "@/features/auth/store/authSlice";

export const useNavigation = () => {
  const permissions = useSelector((state) => state.common.permissions);
  const userPermissions = useSelector(selectCurrentPermissions);

  const navigation = [
    {
      section: "Main",
      items: [
        {
          title: "Dashboard",
          path: "/dashboard",
          icon: LayoutDashboard,
          permissions: ["Public Access"],
        },
        {
          title: "Rental Admin",
          path: "/rental-admin",
          icon: ShieldCheck,
          permissions: permissions.rentalAdmin.view,
        },
      ],
    },
    {
      section: "Rentals",
      items: [
        {
          title: "Browse Homes",
          path: "/browse",
          icon: Search,
          permissions: permissions.property.browse,
        },
        {
          title: "Properties",
          path: "/properties",
          icon: Home,
          permissions: permissions.property.view,
        },
        {
          title: "Landlords",
          path: "/landlords",
          icon: KeyRound,
          permissions: permissions.landlord.view,
        },
        {
          title: "Rental Requests",
          path: "/rental-requests",
          icon: ClipboardList,
          permissions: permissions.rentalRequest.view,
        },
        {
          title: "Queue",
          path: "/queue",
          icon: ListOrdered,
          permissions: permissions.queue.view,
        },
      ],
    },
    {
      section: "HR Management",
      items: [
        {
          title: "Dashboard",
          path: "/hr/dashboard",
          icon: ChartColumn,
          permissions: permissions.hr.dashboard,
        },
        {
          title: "Employees",
          path: "/hr/employees",
          icon: Contact,
          permissions: permissions.hr.employees,
        },
        {
          title: "Departments",
          path: "/hr/departments",
          icon: Network,
          permissions: permissions.hr.departments,
        },
        {
          title: "Positions",
          path: "/hr/positions",
          icon: Briefcase,
          permissions: permissions.hr.positions,
        },
        {
          title: "Attendance",
          path: "/hr/attendance",
          icon: CalendarCheck,
          permissions: permissions.hr.attendance,
        },
        {
          title: "Leave Management",
          path: "/hr/leave",
          icon: CalendarDays,
          permissions: permissions.hr.leave,
        },
        {
          title: "Salary & Compensation",
          path: "/hr/salary",
          icon: Banknote,
          permissions: permissions.hr.salary,
        },
        {
          title: "Payroll",
          path: "/hr/payroll",
          icon: Wallet,
          permissions: permissions.hr.payroll,
        },
        {
          title: "Payslips",
          path: "/hr/payslips",
          icon: ReceiptText,
          permissions: permissions.hr.payslips,
        },
        {
          title: "Loans & Advances",
          path: "/hr/loans",
          icon: HandCoins,
          permissions: permissions.hr.loans,
        },
        {
          title: "Recruitment",
          path: "/hr/recruitment",
          icon: UserPlus,
          permissions: permissions.hr.recruitment,
        },
        {
          title: "Reports",
          path: "/hr/reports",
          icon: FileChartColumn,
          permissions: permissions.hr.reports,
        },
        {
          title: "HR Settings",
          path: "/hr/settings",
          icon: SlidersHorizontal,
          permissions: permissions.hr.settings,
        },
      ],
    },
    {
      section: "Administration",
      items: [
        {
          title: "Users",
          path: "/users",
          icon: Users,
          permissions: permissions.user.view,
        },
        {
          title: "Roles",
          path: "/roles",
          icon: Shield,
          permissions: permissions.role.view,
        },
        {
          title: "Subscription Mgmt",
          path: "/subscriptions",
          icon: CreditCard,
          permissions: permissions.subscription.admin,
        },
      ],
    },
    {
      section: "Account",
      items: [
        {
          title: "My HR",
          path: "/my-hr",
          icon: IdCard,
          permissions: permissions.hr.self,
        },
        {
          title: "Profile",
          path: "/profile",
          icon: UserCircle,
          permissions: permissions.account.view,
        },
        {
          title: "Subscription",
          path: "/subscription",
          icon: CreditCard,
          permissions: permissions.subscription.view,
        },
      ],
    },
    {
      section: "Settings",
      items: [
        {
          title: "Companies",
          path: "/companies",
          icon: Building2,
          permissions: permissions.company.view,
        },
        {
          title: "Clients",
          path: "/clients",
          icon: Building,
          permissions: permissions.client.view,
        },
        {
          title: "General",
          path: "/settings/general",
          icon: Settings,
          permissions: permissions.settings.view,
        },
      ],
    },
  ];

  const visibleNav = navigation
    .map((section) => ({
      ...section,
      items: filterNavByPermissions(section.items, userPermissions),
    }))
    .filter((section) => section.items.length > 0);

  const firstItem = visibleNav[0]?.items[0];
  const initialPath = firstItem?.path || "/";

  return {
    navigation,
    visibleNav,
    initialPath,
  };
};
