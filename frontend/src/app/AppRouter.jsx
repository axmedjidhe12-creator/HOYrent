import { Route, Routes } from "react-router-dom";
import RequireAuth from "@/features/auth/components/RequireAuth";
import RequireGuest from "@/features/auth/components/RequireGuest";
import PermissionGuard from "@/features/auth/components/PermissionGuard";
import LoginPage from "@/features/auth/pages/LoginPage";
import SignupPage from "@/features/auth/pages/SignupPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import LandingPage from "@/features/landing/pages/LandingPage";
import PublicListingsPage from "@/features/landing/pages/PublicListingsPage";
import PublicPropertyDetailPage from "@/features/landing/pages/PublicPropertyDetailPage";
import AboutPage from "@/features/landing/pages/AboutPage";
import ContactPage from "@/features/landing/pages/ContactPage";
import PrivacyPage from "@/features/landing/pages/PrivacyPage";
import TermsPage from "@/features/landing/pages/TermsPage";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import UsersPage from "@/features/users/pages/UsersPage";
import AddUserPage from "@/features/users/pages/AddUserPage";
import EditUserPage from "@/features/users/pages/EditUserPage";
import UserDetailPage from "@/features/users/pages/UserDetailPage";
import RolesPage from "@/features/roles/pages/RolesPage";
import AddRolePage from "@/features/roles/pages/AddRolePage";
import EditRolePage from "@/features/roles/pages/EditRolePage";
import RoleDetailPage from "@/features/roles/pages/RoleDetailPage";
import PermissionsPage from "@/features/permissions/pages/PermissionsPage";
import CompaniesPage from "@/features/companies/pages/CompaniesPage";
import AddCompanyPage from "@/features/companies/pages/AddCompanyPage";
import EditCompanyPage from "@/features/companies/pages/EditCompanyPage";
import CompanyDetailPage from "@/features/companies/pages/CompanyDetailPage";
import ClientsPage from "@/features/clients/pages/ClientsPage";
import AddClientPage from "@/features/clients/pages/AddClientPage";
import EditClientPage from "@/features/clients/pages/EditClientPage";
import ClientDetailPage from "@/features/clients/pages/ClientDetailPage";
import GeneralSettingsPage from "@/features/settings/pages/GeneralSettingsPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import LandlordsPage from "@/features/landlords/pages/LandlordsPage";
import AddLandlordPage from "@/features/landlords/pages/AddLandlordPage";
import EditLandlordPage from "@/features/landlords/pages/EditLandlordPage";
import LandlordDetailPage from "@/features/landlords/pages/LandlordDetailPage";
import PropertiesPage from "@/features/properties/pages/PropertiesPage";
import AddPropertyPage from "@/features/properties/pages/AddPropertyPage";
import EditPropertyPage from "@/features/properties/pages/EditPropertyPage";
import PropertyDetailPage from "@/features/properties/pages/PropertyDetailPage";
import BrowsePropertiesPage from "@/features/properties/pages/BrowsePropertiesPage";
import RentalRequestsPage from "@/features/rental-requests/pages/RentalRequestsPage";
import QueuePage from "@/features/queue/pages/QueuePage";
import RentalAdminPage from "@/features/rental-admin/pages/RentalAdminPage";
import SubscriptionPage from "@/features/subscriptions/pages/SubscriptionPage";
import CheckoutPage from "@/features/subscriptions/pages/CheckoutPage";
import AdminSubscriptionsPage from "@/features/subscriptions/pages/AdminSubscriptionsPage";
import AddPlanPage from "@/features/subscriptions/pages/AddPlanPage";
import EditPlanPage from "@/features/subscriptions/pages/EditPlanPage";
import ManageSubscriptionPage from "@/features/subscriptions/pages/ManageSubscriptionPage";
import StyleGuidePage from "@/features/style-guide/pages/StyleGuidePage";
import ErrorPage from "@/features/common/pages/ErrorPage";
import AppLayout from "@/components/layout/AppLayout";
import { hrRoutes } from "@/features/hr/routes";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/listings" element={<PublicListingsPage />} />
      <Route path="/listings/:id" element={<PublicPropertyDetailPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
      <Route path="/style-guide" element={<StyleGuidePage />} />

      <Route element={<RequireGuest />}>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/signup" element={<SignupPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={
            <PermissionGuard permissions={["Public Access"]} silent>
              <DashboardPage />
            </PermissionGuard>
          } />
          <Route
            path="/rental-admin"
            element={
              <PermissionGuard
                permissions={[
                  "View Admin Dashboard",
                  "Manage Verifications",
                  "Manage Clients",
                ]}
              >
                <RentalAdminPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/browse"
            element={
              <PermissionGuard permissions={["View Verified Properties"]}>
                <BrowsePropertiesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/landlords"
            element={
              <PermissionGuard
                permissions={[
                  "View Landlords",
                  "Verify Landlords",
                  "Manage Verifications",
                  "Edit Landlord Profile",
                ]}
              >
                <LandlordsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/landlords/add"
            element={
              <PermissionGuard permissions={["Edit Landlord Profile", "Add Landlords"]}>
                <AddLandlordPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/landlords/detail"
            element={
              <PermissionGuard
                permissions={[
                  "View Landlords",
                  "Verify Landlords",
                  "Edit Landlord Profile",
                ]}
              >
                <LandlordDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/landlords/edit"
            element={
              <PermissionGuard permissions={["Edit Landlord Profile", "Edit Landlords"]}>
                <EditLandlordPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/properties"
            element={
              <PermissionGuard
                permissions={[
                  "View Properties",
                  "Add Properties",
                  "Edit Properties",
                  "Verify Properties",
                  "View Own Properties",
                  "Edit Own Properties",
                ]}
              >
                <PropertiesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/properties/add"
            element={
              <PermissionGuard permissions={["Add Properties"]}>
                <AddPropertyPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/properties/detail"
            element={
              <PermissionGuard
                permissions={[
                  "View Properties",
                  "View Verified Properties",
                  "Add Properties",
                  "Edit Properties",
                  "Verify Properties",
                  "View Own Properties",
                  "Edit Own Properties",
                ]}
              >
                <PropertyDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/properties/edit"
            element={
              <PermissionGuard permissions={["Edit Properties", "Add Properties", "Edit Own Properties"]}>
                <EditPropertyPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/rental-requests"
            element={
              <PermissionGuard
                permissions={[
                  "View Rental Requests",
                  "Submit Rental Request",
                  "Manage Rental Queue",
                  "View Queue",
                  "View Own Requests",
                ]}
              >
                <RentalRequestsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/queue"
            element={
              <PermissionGuard
                permissions={[
                  "View Queue",
                  "Manage Rental Queue",
                  "View Properties",
                  "Submit Rental Request",
                  "View Rental Requests",
                ]}
              >
                <QueuePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/users"
            element={
              <PermissionGuard permissions={["View Users"]}>
                <UsersPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/users/add"
            element={
              <PermissionGuard permissions={["Add Users"]}>
                <AddUserPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/users/detail"
            element={
              <PermissionGuard permissions={["View Users"]}>
                <UserDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/users/edit"
            element={
              <PermissionGuard permissions={["Edit Users"]}>
                <EditUserPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/roles"
            element={
              <PermissionGuard permissions={["View Role"]}>
                <RolesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/roles/add"
            element={
              <PermissionGuard permissions={["Add Role"]}>
                <AddRolePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/roles/detail"
            element={
              <PermissionGuard permissions={["View Role"]}>
                <RoleDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/roles/edit"
            element={
              <PermissionGuard permissions={["Edit Role"]}>
                <EditRolePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/permissions"
            element={
              <PermissionGuard permissions={["View Role"]}>
                <PermissionsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/companies"
            element={
              <PermissionGuard
                permissions={["Preferences", "Manage Companies"]}
              >
                <CompaniesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/companies/add"
            element={
              <PermissionGuard
                permissions={["Preferences", "Manage Companies"]}
              >
                <AddCompanyPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/companies/detail"
            element={
              <PermissionGuard
                permissions={["Preferences", "Manage Companies"]}
              >
                <CompanyDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/companies/edit"
            element={
              <PermissionGuard
                permissions={["Preferences", "Manage Companies"]}
              >
                <EditCompanyPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/clients"
            element={
              <PermissionGuard
                permissions={["Manage Clients"]}
              >
                <ClientsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/clients/add"
            element={
              <PermissionGuard permissions={["Manage Clients"]}>
                <AddClientPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/clients/detail"
            element={
              <PermissionGuard
                permissions={["Manage Clients"]}
              >
                <ClientDetailPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/clients/edit"
            element={
              <PermissionGuard permissions={["Manage Clients"]}>
                <EditClientPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/profile"
            element={
              <PermissionGuard permissions={["View Profile"]} silent>
                <ProfilePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscription"
            element={
              <PermissionGuard
                permissions={[
                  "View Subscription",
                  "Manage Own Subscription",
                  "Manage Subscriptions",
                ]}
              >
                <SubscriptionPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscription/checkout"
            element={
              <PermissionGuard permissions={["Manage Own Subscription"]}>
                <CheckoutPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscriptions"
            element={
              <PermissionGuard
                permissions={["Manage Subscriptions", "Manage Clients"]}
              >
                <AdminSubscriptionsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscriptions/plans/add"
            element={
              <PermissionGuard
                permissions={["Manage Subscriptions", "Manage Clients"]}
              >
                <AddPlanPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscriptions/plans/:id/edit"
            element={
              <PermissionGuard
                permissions={["Manage Subscriptions", "Manage Clients"]}
              >
                <EditPlanPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/subscriptions/:id/manage"
            element={
              <PermissionGuard
                permissions={["Manage Subscriptions", "Manage Clients"]}
              >
                <ManageSubscriptionPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/settings/general"
            element={
              <PermissionGuard permissions={["Preferences"]}>
                <GeneralSettingsPage />
              </PermissionGuard>
            }
          />
          {hrRoutes.map(([path, permissions, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <PermissionGuard permissions={permissions}>
                  <Page />
                </PermissionGuard>
              }
            />
          ))}
        </Route>
      </Route>

      <Route path="*" element={<ErrorPage />} />
    </Routes>
  );
}
