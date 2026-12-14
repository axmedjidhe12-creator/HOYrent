import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useAttendanceActions } from "../api/attendanceApi";
import { bulkFields } from "./attendanceFields";

/** The same values are saved for every selected employee. */
export default function BulkAttendance({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createBulk } = useAttendanceActions();
  return (
    <HrFormCard
      fields={bulkFields(lookups)}
      onSubmit={({ date, employee_ids, ...row }) => createBulk({ date, records: employee_ids.map((employee_id) => ({ employee_id, ...row })) })}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
