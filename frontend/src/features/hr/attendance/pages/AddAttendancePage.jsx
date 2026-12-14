import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddAttendance from "../components/AddAttendance";

export default function AddAttendancePage() {
  const navigate = useNavigate();
  const back = "/hr/attendance";
  return (
    <HrFormPage title="Record attendance" back={back} backLabel="Back to attendance">
      <AddAttendance onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
