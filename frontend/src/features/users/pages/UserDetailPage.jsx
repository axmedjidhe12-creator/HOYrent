import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailUser from "../components/DetailUser";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function UserDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("user"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Edit Users"]);

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No user selected.</p>
          <Button variant="link" onClick={() => navigate("/users")}>
            Back to users
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">User Details</h1>
          <p className="text-muted-foreground">
            Full information and assigned permissions for this user.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/users")}>
            <ArrowLeftIcon />
            Back to users
          </Button>
          {canEdit ? (
            <Button onClick={() => navigate(`/users/edit`)}>
              <PencilIcon />
              Edit user
            </Button>
          ) : null}
        </div>
      </div>

      <ContentPanel title="User Profile">
        <DetailUser userId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
