import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useAttendanceActions } from "../api/attendanceApi";
import { addRecordFields } from "./attendanceFields";

export default function AddAttendance({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createRecord } = useAttendanceActions();
  return <HrFormCard fields={addRecordFields(lookups)} onSubmit={createRecord} onSuccess={onSuccess} onCancel={onCancel} />;
}
