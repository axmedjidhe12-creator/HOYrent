import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon } from "lucide-react";
import EditCompany from "../components/EditCompany";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function EditCompanyPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("company"));

  if (!id) {
    return (
      <PageContainer variant="narrow">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">No company selected.</p>
          <Button variant="link" onClick={() => navigate("/companies")}>
            Back to companies
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit Company</h1>
          <p className="text-muted-foreground">
            Update the company's details, location, and preferences.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/companies/detail`)}>
          <ArrowLeftIcon />
          Back to details
        </Button>
      </div>

      <EditCompany companyId={id} onSuccess={() => navigate("/companies")} />
    </PageContainer>
  );
}
