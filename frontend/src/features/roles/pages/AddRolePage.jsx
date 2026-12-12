import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddRole from "../components/AddRole";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddRolePage() {
  const navigate = useNavigate();

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create Role</h1>
          <p className="text-muted-foreground">
            Define a new role. Assign permissions after creating it.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/roles")}>
          <ArrowLeftIcon />
          Back to roles
        </Button>
      </div>

      <AddRole onSuccess={() => navigate("/roles")} />
    </PageContainer>
  );
}
