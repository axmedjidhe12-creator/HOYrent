import { useSelector } from "react-redux";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
import { ErrorAlert } from "@/components/error-alert";
import { ProfileDetails } from "@/features/profile/components/ProfileDetails";
import { ChangePasswordForm } from "@/features/profile/components/ChangePasswordForm";

export default function ProfilePage() {
  const user = useSelector(selectCurrentUser);

  if (!user) {
    return (
      <PageContainer variant="narrow">
        <ErrorAlert
          title="Not signed in"
          description="Sign in to view your profile."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
        <p className="text-muted-foreground">
          View your account details and update your password.
        </p>
      </div>

      <ContentPanel title="Profile">
        <ProfileDetails user={user} />
      </ContentPanel>

      <ContentPanel title="Security">
        <ChangePasswordForm />
      </ContentPanel>
    </PageContainer>
  );
}
