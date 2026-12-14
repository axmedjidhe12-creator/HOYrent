import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddLeaveRequest from "../components/AddLeaveRequest";

export default function AddLeaveRequestPage() {
  const navigate = useNavigate();
  const back = "/hr/leave";
  return (
    <HrFormPage title="Register leave for an employee" back={back} backLabel="Back to leave">
      <AddLeaveRequest onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
