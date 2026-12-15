import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddUser from "../components/AddUser";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddUserPage() {
  const navigate = useNavigate();

  return (
    <PageContainer variant="narrow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-h1">Create User</h1>
          <p className="text-muted-foreground">
            Fill out the form to add a new user to your organization.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/users")}>
          <ArrowLeftIcon />
          Back to users
        </Button>
      </div>

      <AddUser onSuccess={() => navigate("/users")} />
    </PageContainer>
  );
}
