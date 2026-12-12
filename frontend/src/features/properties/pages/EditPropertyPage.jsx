import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon } from "lucide-react";
import EditProperty from "../components/EditProperty";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function EditPropertyPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("property"));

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
          <h1 className="text-2xl font-semibold tracking-tight">Edit Property</h1>
          <p className="text-muted-foreground">
            Update listing details and availability.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/properties/detail")}>
          <ArrowLeftIcon />
          Back to details
        </Button>
      </div>

      <EditProperty propertyId={id} onSuccess={() => navigate("/properties")} />
    </PageContainer>
  );
}
