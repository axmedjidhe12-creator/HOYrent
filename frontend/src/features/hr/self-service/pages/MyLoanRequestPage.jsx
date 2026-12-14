import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import MyLoanRequest from "../components/MyLoanRequest";

export default function MyLoanRequestPage() {
  const navigate = useNavigate();
  const back = "/my-hr?tab=loans";
  return (
    <HrFormPage title="Apply for a loan or advance" back={back} backLabel="Back to my loans">
      <MyLoanRequest onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
