import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import EditPlan from "../components/EditPlan";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function EditPlanPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = () => navigate("/subscriptions?tab=plans");

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit plan</h1>
          <p className="text-muted-foreground">Update pricing, property limits and visibility.</p>
        </div>
        <Button variant="outline" onClick={back}>
          <ArrowLeftIcon />
          Back to plans
        </Button>
      </div>

      <EditPlan id={id} onSuccess={back} onCancel={back} />
    </PageContainer>
  );
}
