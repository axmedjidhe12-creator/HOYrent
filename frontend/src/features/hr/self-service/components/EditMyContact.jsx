import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetMyRecordQuery, useSelfServiceActions } from "../api/selfServiceApi";
import { contactFields } from "./selfServiceFields";

export default function EditMyContact({ onSuccess, onCancel }) {
  const { data, loading, error } = useGetMyRecordQuery();
  const { updateContact } = useSelfServiceActions();
  return (
    <HrFormCard
      loading={loading}
      error={error || (!loading && !data ? "Could not load your record" : null)}
      initial={data?.employee}
      fields={contactFields}
      onSubmit={updateContact}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
