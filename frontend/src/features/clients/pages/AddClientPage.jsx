import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddClient from "../components/AddClient";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddClientPage() {
  const navigate = useNavigate();

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create Client</h1>
          <p className="text-muted-foreground">
            Register a new client entity in the system.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/clients")}>
          <ArrowLeftIcon />
          Back to clients
        </Button>
      </div>

      <AddClient onSuccess={() => navigate("/clients")} />
    </PageContainer>
  );
}
