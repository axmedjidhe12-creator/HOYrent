import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditSchedule from "../components/EditSchedule";

export default function EditSchedulePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/attendance?tab=calendars";
  return (
    <HrFormPage title="Edit work schedule" back={back} backLabel="Back to schedules">
      <EditSchedule id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
