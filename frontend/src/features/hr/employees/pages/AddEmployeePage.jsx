import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddEmployee from "../components/AddEmployee";

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const back = "/hr/employees";
  return (
    <HrFormPage title="Add employee" description="Personal, employment, salary and payment details." back={back} backLabel="Back to employees">
      <AddEmployee onSuccess={(result) => navigate(`/hr/employees/${result.employee.id}`)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
