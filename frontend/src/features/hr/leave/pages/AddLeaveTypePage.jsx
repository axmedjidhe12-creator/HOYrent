import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddLeaveType from "../components/AddLeaveType";

export default function AddLeaveTypePage() {
  const navigate = useNavigate();
  const back = "/hr/leave?tab=types";
  return (
    <HrFormPage title="Add leave type" back={back} backLabel="Back to leave types">
      <AddLeaveType onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
