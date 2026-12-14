import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditDepartment from "../components/EditDepartment";

export default function EditDepartmentPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/departments";
  return (
    <HrFormPage title="Edit department" back={back} backLabel="Back to departments">
      <EditDepartment id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
