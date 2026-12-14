import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import BulkAttendance from "../components/BulkAttendance";

export default function BulkAttendancePage() {
  const navigate = useNavigate();
  const back = "/hr/attendance";
  return (
    <HrFormPage title="Bulk attendance" description="The same values are applied to every selected employee. Existing records are not overwritten." back={back} backLabel="Back to attendance">
      <BulkAttendance onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
