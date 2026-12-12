import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import DetailCompany from "../components/DetailCompany";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { PageContainer } from "@/components/common/PageContainer";
import { selectEditId } from "@/app/slices/commonSlice";

export default function CompanyDetailPage() {
  const navigate = useNavigate();
  const id = useSelector(selectEditId("company"));
  const { canAccess } = usePermissions();
  const canEdit = canAccess(["Manage Companies", "Preferences"]);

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
          <h1 className="text-2xl font-semibold tracking-tight">Company Details</h1>
          <p className="text-muted-foreground">
            Full information and settings for this company.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/companies")}>
            <ArrowLeftIcon />
            Back to companies
          </Button>
          {canEdit ? (
            <Button onClick={() => navigate(`/companies/edit`)}>
              <PencilIcon />
              Edit company
            </Button>
          ) : null}
        </div>
      </div>

      <ContentPanel title="Company Overview">
        <DetailCompany companyId={id} />
      </ContentPanel>
    </PageContainer>
  );
}
