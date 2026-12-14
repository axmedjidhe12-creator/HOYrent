import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useSalaryActions } from "../api/salaryApi";
import { bracketsToText, componentBody } from "./salaryComponentFields";
import { SalaryComponentForm } from "./SalaryComponentForm";

export default function EditSalaryComponent({ id, onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { record, loading, error } = useListRecord("/salary/components", id, "Salary component");
  const { updateComponent } = useSalaryActions();
  return (
    <SalaryComponentForm
      lookups={lookups}
      loading={loading}
      error={error}
      initial={record ? { ...record, bracket_lines: bracketsToText(record.brackets) } : undefined}
      onSubmit={(values) => updateComponent(id, componentBody(values))}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
