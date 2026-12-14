import { HrFormCard } from "@/features/hr/components/HrForm";
import { useAttendanceActions } from "../api/attendanceApi";
import { correctRecordFields } from "./attendanceFields";

/** `record` comes from the attendance list, which passes it along when it opens this page. */
export default function CorrectAttendance({ id, record, onSuccess, onCancel }) {
  const { correctRecord } = useAttendanceActions();
  return (
    <HrFormCard
      error={record ? null : "Open this record again from the attendance list."}
      initial={record}
      fields={correctRecordFields}
      onSubmit={(values) => correctRecord(id, values)}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
