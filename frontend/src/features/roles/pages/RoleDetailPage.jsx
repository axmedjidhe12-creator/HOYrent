import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailRole from "../components/DetailRole";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function RoleDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("role"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Edit Role"]);

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No role selected.</p>
          <Button variant="link" onClick={() => navigate("/roles")}>
            Back to roles
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Role Details</h1>
          <p className="text-muted-foreground">
            Members and assigned permissions for this role.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/roles")}>
            <ArrowLeftIcon />
            Back to roles
          </Button>
          {canEdit ? (
            <Button onClick={() => navigate(`/roles/edit`)}>
              <PencilIcon />
              Edit role
            </Button>
          ) : null}
        </div>
      </div>

      <ContentPanel title="Role Overview">
        <DetailRole roleId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
