import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useLeaveActions } from "../api/leaveApi";
import { leaveRequestFields } from "./leaveFields";

export default function AddLeaveRequest({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createRequest } = useLeaveActions();
  return <HrFormCard fields={leaveRequestFields(lookups)} onSubmit={createRequest} onSuccess={onSuccess} onCancel={onCancel} />;
}
