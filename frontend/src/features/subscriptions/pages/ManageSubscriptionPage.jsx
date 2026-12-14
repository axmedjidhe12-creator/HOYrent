import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import ManageSubscription from "../components/ManageSubscription";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function ManageSubscriptionPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = () => navigate("/subscriptions");

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manage subscription</h1>
          <p className="text-muted-foreground">Activate or assign a plan. Currency is admin-controlled.</p>
        </div>
        <Button variant="outline" onClick={back}>
          <ArrowLeftIcon />
          Back to subscriptions
        </Button>
      </div>

      <ManageSubscription id={id} onSuccess={back} onCancel={back} />
    </PageContainer>
  );
}
