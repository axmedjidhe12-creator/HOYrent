import { useSelector } from "react-redux";
import { filterNavByPermissions } from "@/utils/permissions";
import { selectCurrentPermissions } from "@/features/auth/store/authSlice";

/** A colour picture from src/assets/nav. */
const navIcon = (name) =>
  new URL(`../assets/nav/${name}.webp`, import.meta.url).href;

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
          icon: navIcon("dashboard"),
          permissions: ["Public Access"],
        },
        {
          title: "Rental Admin",
          path: "/rental-admin",
          icon: navIcon("rental-admin"),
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
          icon: navIcon("browse"),
          permissions: permissions.property.browse,
        },
        {
          title: "Properties",
          path: "/properties",
          icon: navIcon("properties"),
          permissions: permissions.property.view,
        },
        {
          title: "Landlords",
          path: "/landlords",
          icon: navIcon("landlords"),
          permissions: permissions.landlord.view,
        },
        {
          title: "Rental Requests",
          path: "/rental-requests",
          icon: navIcon("requests"),
          permissions: permissions.rentalRequest.view,
        },
        {
          title: "Queue",
          path: "/queue",
          icon: navIcon("queue"),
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
          icon: navIcon("hr-dashboard"),
          permissions: permissions.hr.dashboard,
        },
        {
          title: "Employees",
          path: "/hr/employees",
          icon: navIcon("employees"),
          permissions: permissions.hr.employees,
        },
        {
          title: "Departments",
          path: "/hr/departments",
          icon: navIcon("departments"),
          permissions: permissions.hr.departments,
        },
        {
          title: "Positions",
          path: "/hr/positions",
          icon: navIcon("positions"),
          permissions: permissions.hr.positions,
        },
        {
          title: "Attendance",
          path: "/hr/attendance",
          icon: navIcon("attendance"),
          permissions: permissions.hr.attendance,
        },
        {
          title: "Leave Management",
          path: "/hr/leave",
          icon: navIcon("leave"),
          permissions: permissions.hr.leave,
        },
        {
          title: "Salary & Compensation",
          path: "/hr/salary",
          icon: navIcon("salary"),
          permissions: permissions.hr.salary,
        },
        {
          title: "Payroll",
          path: "/hr/payroll",
          icon: navIcon("payroll"),
          permissions: permissions.hr.payroll,
        },
        {
          title: "Payslips",
          path: "/hr/payslips",
          icon: navIcon("payslips"),
          permissions: permissions.hr.payslips,
        },
        {
          title: "Loans & Advances",
          path: "/hr/loans",
          icon: navIcon("loans"),
          permissions: permissions.hr.loans,
        },
        {
          title: "Recruitment",
          path: "/hr/recruitment",
          icon: navIcon("recruitment"),
          permissions: permissions.hr.recruitment,
        },
        {
          title: "Reports",
          path: "/hr/reports",
          icon: navIcon("reports"),
          permissions: permissions.hr.reports,
        },
        {
          title: "HR Settings",
          path: "/hr/settings",
          icon: navIcon("hr-settings"),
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
          icon: navIcon("users"),
          permissions: permissions.user.view,
        },
        {
          title: "Roles",
          path: "/roles",
          icon: navIcon("roles"),
          permissions: permissions.role.view,
        },
        {
          title: "Subscription Mgmt",
          path: "/subscriptions",
          icon: navIcon("subscription"),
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
          icon: navIcon("my-hr"),
          permissions: permissions.hr.self,
        },
        {
          title: "Profile",
          path: "/profile",
          icon: navIcon("profile"),
          permissions: permissions.account.view,
        },
        {
          title: "Subscription",
          path: "/subscription",
          icon: navIcon("subscription"),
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
          icon: navIcon("companies"),
          permissions: permissions.company.view,
        },
        {
          title: "Clients",
          path: "/clients",
          icon: navIcon("clients"),
          permissions: permissions.client.view,
        },
        {
          title: "General",
          path: "/settings/general",
          icon: navIcon("settings"),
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
