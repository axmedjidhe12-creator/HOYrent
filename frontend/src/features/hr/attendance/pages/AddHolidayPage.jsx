import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddHoliday from "../components/AddHoliday";

export default function AddHolidayPage() {
  const navigate = useNavigate();
  const back = "/hr/attendance?tab=calendars";
  return (
    <HrFormPage title="Add holiday" back={back} backLabel="Back to holidays">
      <AddHoliday onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
