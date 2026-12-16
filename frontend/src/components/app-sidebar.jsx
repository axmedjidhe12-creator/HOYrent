import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { NavUser } from "@/components/nav-user";
import { BrandLogo, BrandName } from "@/components/common/BrandLogo";
import { useNavigation } from "@/config/navigation";
import {
  selectCurrentUser,
  logOut,
} from "@/features/auth/store/authSlice";
import { useLogoutMutation } from "@/features/auth/api/authApiSlice";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar({ ...props }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const [logout] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      toast.success("Signed out successfully");
    } catch {
      toast.warning("Signed out locally", {
        description: "Your session was cleared on this device.",
      });
    }
    dispatch(logOut());
    navigate("/auth/login");
  };

  const fullName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ");

  const { visibleNav } = useNavigation();

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-auto data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link to="/" />}
            >
              {/* Collapsed, only the mark is left. */}
              <BrandLogo className="h-7! w-auto! group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:h-5!" />
              <BrandName className="text-base group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {visibleNav.map((section) => (
          <SidebarGroup key={section.section}>
            <SidebarGroupLabel>{section.section}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive = location.pathname === item.path;

                  return (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        className="h-10 p-1"
                        render={<Link to={item.path} />}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted-surface-active">
                          <img src={item.icon} alt="" className="size-6" />
                        </span>
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={{
            name: fullName || user?.username || "User",
            email: user?.email || "",
            avatar: user?.img_url || "",
          }}
          onLogout={handleLogout}
        />
      </SidebarFooter>
    </Sidebar>
  );
}
