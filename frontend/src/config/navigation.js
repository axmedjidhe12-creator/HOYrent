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
