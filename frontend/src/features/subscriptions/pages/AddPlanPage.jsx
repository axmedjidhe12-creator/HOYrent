import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddPlan from "../components/AddPlan";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddPlanPage() {
  const navigate = useNavigate();
  const back = () => navigate("/subscriptions?tab=plans");

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create plan</h1>
          <p className="text-muted-foreground">Set pricing and property limits. Currency is chosen by the administrator.</p>
        </div>
        <Button variant="outline" onClick={back}>
          <ArrowLeftIcon />
          Back to plans
        </Button>
      </div>

      <AddPlan onSuccess={back} onCancel={back} />
    </PageContainer>
  );
}
