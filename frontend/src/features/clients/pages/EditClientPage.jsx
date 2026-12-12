import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon } from "lucide-react";
import EditClient from "../components/EditClient";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function EditClientPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("client"));

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No client selected.</p>
          <Button variant="link" onClick={() => navigate("/clients")}>
            Back to clients
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit Client</h1>
          <p className="text-muted-foreground">
            Update the client's information and allocated resources.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/clients/detail`)}>
          <ArrowLeftIcon />
          Back to details
        </Button>
      </div>

      <EditClient clientId={id} onSuccess={() => navigate("/clients")} />
    </PageContainer>
  );
}
