import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useDepartmentActions } from "../api/departmentsApi";
import { DepartmentForm } from "./DepartmentForm";

export default function EditDepartment({ id, onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { record, loading, error } = useListRecord("/departments", id, "Department");
  const { updateDepartment } = useDepartmentActions();
  return <DepartmentForm lookups={lookups} loading={loading} error={error} initial={record} onSubmit={(values) => updateDepartment(id, values)} onSuccess={onSuccess} onCancel={onCancel} />;
}
