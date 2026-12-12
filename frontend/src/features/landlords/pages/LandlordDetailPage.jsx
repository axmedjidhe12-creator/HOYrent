import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailLandlord from "../components/DetailLandlord";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function LandlordDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("landlord"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Edit Landlord Profile", "Edit Landlords"]);

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No landlord selected.</p>
          <Button variant="link" onClick={() => navigate("/landlords")}>
            Back to landlords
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
            Landlord Details
          </h1>
          <p className="text-muted-foreground">
            Identity verification and profile information.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/landlords")}>
            <ArrowLeftIcon />
            Back to landlords
          </Button>
          {canEdit ? (
            <Button onClick={() => navigate("/landlords/edit")}>
              <PencilIcon />
              Edit profile
            </Button>
          ) : null}
        </div>
      </div>

      <ContentPanel title="Landlord Overview">
        <DetailLandlord landlordId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
