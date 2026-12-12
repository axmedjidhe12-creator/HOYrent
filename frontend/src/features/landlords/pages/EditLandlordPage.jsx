import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon } from "lucide-react";
import EditLandlord from "../components/EditLandlord";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function EditLandlordPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("landlord"));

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
          <h1 className="text-2xl font-semibold tracking-tight">Edit Landlord</h1>
          <p className="text-muted-foreground">
            Update identity and profile information.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/landlords/detail")}>
          <ArrowLeftIcon />
          Back to details
        </Button>
      </div>

      <EditLandlord landlordId={id} onSuccess={() => navigate("/landlords")} />
    </PageContainer>
  );
}
