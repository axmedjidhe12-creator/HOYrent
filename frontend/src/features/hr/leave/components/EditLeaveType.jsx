import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useLeaveActions } from "../api/leaveApi";
import { LeaveTypeForm } from "./LeaveTypeForm";

export default function EditLeaveType({ id, onSuccess, onCancel }) {
  const { record, loading, error } = useListRecord("/leave/types", id, "Leave type");
  const { updateType } = useLeaveActions();
  return <LeaveTypeForm loading={loading} error={error} initial={record} onSubmit={(values) => updateType(id, values)} onSuccess={onSuccess} onCancel={onCancel} />;
}
