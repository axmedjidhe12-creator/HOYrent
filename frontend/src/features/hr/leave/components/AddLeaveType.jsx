import { useLeaveActions } from "../api/leaveApi";
import { NEW_LEAVE_TYPE } from "./leaveFields";
import { LeaveTypeForm } from "./LeaveTypeForm";

export default function AddLeaveType({ onSuccess, onCancel }) {
  const { createType } = useLeaveActions();
  return <LeaveTypeForm initial={NEW_LEAVE_TYPE} onSubmit={createType} onSuccess={onSuccess} onCancel={onCancel} />;
}
