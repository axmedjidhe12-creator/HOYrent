import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddSalaryComponent from "../components/AddSalaryComponent";

export default function AddSalaryComponentPage() {
  const navigate = useNavigate();
  const back = "/hr/salary?tab=components";
  return (
    <HrFormPage title="Add salary component" back={back} backLabel="Back to components">
      <AddSalaryComponent onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
