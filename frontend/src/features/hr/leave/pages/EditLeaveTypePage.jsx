import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditLeaveType from "../components/EditLeaveType";

export default function EditLeaveTypePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/leave?tab=types";
  return (
    <HrFormPage title="Edit leave type" back={back} backLabel="Back to leave types">
      <EditLeaveType id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
