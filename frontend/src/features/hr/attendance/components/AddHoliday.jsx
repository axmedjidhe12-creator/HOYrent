import { HrFormCard } from "@/features/hr/components/HrForm";
import { useAttendanceActions } from "../api/attendanceApi";
import { holidayFields } from "./attendanceFields";

export default function AddHoliday({ onSuccess, onCancel }) {
  const { createHoliday } = useAttendanceActions();
  return <HrFormCard fields={holidayFields} onSubmit={createHoliday} onSuccess={onSuccess} onCancel={onCancel} />;
}
