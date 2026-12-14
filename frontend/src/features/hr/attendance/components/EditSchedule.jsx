import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useAttendanceActions } from "../api/attendanceApi";
import { parseDays } from "./attendanceFields";
import { ScheduleForm } from "./ScheduleForm";

export default function EditSchedule({ id, onSuccess, onCancel }) {
  const { record, loading, error } = useListRecord("/attendance/schedules", id, "Schedule");
  const { updateSchedule } = useAttendanceActions();
  return (
    <ScheduleForm
      loading={loading}
      error={error}
      initial={record ? { ...record, work_days: parseDays(record.work_days) } : undefined}
      onSubmit={(values) => updateSchedule(id, values)}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
