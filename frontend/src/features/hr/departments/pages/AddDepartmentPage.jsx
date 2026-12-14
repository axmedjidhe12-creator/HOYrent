import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddDepartment from "../components/AddDepartment";

export default function AddDepartmentPage() {
  const navigate = useNavigate();
  const back = "/hr/departments";
  return (
    <HrFormPage title="Add department" back={back} backLabel="Back to departments">
      <AddDepartment onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
