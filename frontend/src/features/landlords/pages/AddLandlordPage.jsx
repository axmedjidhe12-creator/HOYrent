import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddLandlord from "../components/AddLandlord";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddLandlordPage() {
  const navigate = useNavigate();

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Landlord Registration
          </h1>
          <p className="text-muted-foreground">
            Submit your identity details for verification.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/landlords")}>
          <ArrowLeftIcon />
          Back to landlords
        </Button>
      </div>

      <AddLandlord onSuccess={() => navigate("/landlords")} />
    </PageContainer>
  );
}
