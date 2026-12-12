import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailClient from "../components/DetailClient";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function ClientDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("client"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Manage Clients"]);

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No client selected.</p>
          <Button variant="link" onClick={() => navigate("/clients")}>
            Back to clients
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Client Details</h1>
          <p className="text-muted-foreground">
            Full profile and resource allocation for this client.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/clients")}>
            <ArrowLeftIcon />
            Back to clients
          </Button>
          {canEdit ? (
            <Button onClick={() => navigate(`/clients/edit`)}>
              <PencilIcon />
              Edit client
            </Button>
          ) : null}
        </div>
      </div>

      <ContentPanel title="Client Overview">
        <DetailClient clientId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
