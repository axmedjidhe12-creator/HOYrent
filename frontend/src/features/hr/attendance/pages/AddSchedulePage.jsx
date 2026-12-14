import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddSchedule from "../components/AddSchedule";

export default function AddSchedulePage() {
  const navigate = useNavigate();
  const back = "/hr/attendance?tab=calendars";
  return (
    <HrFormPage title="Add work schedule" back={back} backLabel="Back to schedules">
      <AddSchedule onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
