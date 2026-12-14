import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditEmployee from "../components/EditEmployee";

export default function EditEmployeePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = `/hr/employees/${id}`;
  return (
    <HrFormPage title="Edit employee" description="Changes to department, position, manager or salary are recorded in the employee's history." back={back} backLabel="Back to employee">
      <EditEmployee id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
