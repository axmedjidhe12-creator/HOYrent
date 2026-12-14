import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetMyLeaveQuery, useSelfServiceActions } from "../api/selfServiceApi";
import { myLeaveFields } from "./selfServiceFields";

export default function MyLeaveRequest({ onSuccess, onCancel }) {
  const { data, loading, error } = useGetMyLeaveQuery();
  const { requestLeave } = useSelfServiceActions();
  return <HrFormCard submitLabel="Submit" loading={loading} error={error} fields={myLeaveFields(data?.types)} onSubmit={requestLeave} onSuccess={onSuccess} onCancel={onCancel} />;
}
