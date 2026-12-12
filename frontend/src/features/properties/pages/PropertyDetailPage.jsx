import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailProperty from "../components/DetailProperty";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function PropertyDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("property"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Edit Properties", "Add Properties"]);

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No property selected.</p>
          <Button variant="link" onClick={() => navigate("/properties")}>
            Back to properties
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Property Details
          </h1>
          <p className="text-muted-foreground">
            Listing information, verification, and queue actions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/properties")}>
            <ArrowLeftIcon />
            Back to properties
          </Button>
          {/* {canEdit ? (
            <Button onClick={() => navigate("/properties/edit")}>
              <PencilIcon />
              Edit property
            </Button>
          ) : null} */}
        </div>
      </div>

      <ContentPanel title="Property Overview">
        <DetailProperty propertyId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
