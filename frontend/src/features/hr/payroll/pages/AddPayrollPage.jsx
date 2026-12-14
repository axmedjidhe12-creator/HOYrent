import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddPayroll from "../components/AddPayroll";

export default function AddPayrollPage() {
  const navigate = useNavigate();
  const back = "/hr/payroll";
  return (
    <HrFormPage title="Create payroll" description="All eligible employees in the chosen currency are included. You can remove individuals afterwards." back={back} backLabel="Back to payroll">
      <AddPayroll onSuccess={(result) => navigate(`/hr/payroll/${result.id}`)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
