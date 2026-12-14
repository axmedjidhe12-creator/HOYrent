import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddLoan from "../components/AddLoan";

export default function AddLoanPage() {
  const navigate = useNavigate();
  const back = "/hr/loans";
  return (
    <HrFormPage title="Record loan application" back={back} backLabel="Back to loans">
      <AddLoan onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
