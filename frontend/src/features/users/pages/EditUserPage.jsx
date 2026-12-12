import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon } from "lucide-react";
import EditUser from "../components/EditUser";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function EditUserPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("user"));

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No user selected.</p>
          <Button variant="link" onClick={() => navigate("/users")}>
            Back to users
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit User</h1>
          <p className="text-muted-foreground">
            Update the user's profile, role, and privileges.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/users/detail`)}>
          <ArrowLeftIcon />
          Back to details
        </Button>
      </div>

      <EditUser userId={id} onSuccess={() => navigate("/users")} />
    </PageContainer>
  );
}
