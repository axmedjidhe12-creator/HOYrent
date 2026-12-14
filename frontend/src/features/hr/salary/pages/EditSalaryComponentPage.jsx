import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditSalaryComponent from "../components/EditSalaryComponent";

export default function EditSalaryComponentPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/salary?tab=components";
  return (
    <HrFormPage title="Edit salary component" back={back} backLabel="Back to components">
      <EditSalaryComponent id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
