import { useAttendanceActions } from "../api/attendanceApi";
import { NEW_SCHEDULE } from "./attendanceFields";
import { ScheduleForm } from "./ScheduleForm";

export default function AddSchedule({ onSuccess, onCancel }) {
  const { createSchedule } = useAttendanceActions();
  return <ScheduleForm initial={NEW_SCHEDULE} onSubmit={createSchedule} onSuccess={onSuccess} onCancel={onCancel} />;
}
