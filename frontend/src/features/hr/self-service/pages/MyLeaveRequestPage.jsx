import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import MyLeaveRequest from "../components/MyLeaveRequest";

export default function MyLeaveRequestPage() {
  const navigate = useNavigate();
  const back = "/my-hr?tab=leave";
  return (
    <HrFormPage title="Request leave" back={back} backLabel="Back to my leave">
      <MyLeaveRequest onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
