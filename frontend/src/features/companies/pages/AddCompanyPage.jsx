import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import AddCompany from "../components/AddCompany";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";

export default function AddCompanyPage() {
  const navigate = useNavigate();

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create Company</h1>
          <p className="text-muted-foreground">
            Add a new business entity to the system.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/companies")}>
          <ArrowLeftIcon />
          Back to companies
        </Button>
      </div>

      <AddCompany onSuccess={() => navigate("/companies")} />
    </PageContainer>
  );
}
