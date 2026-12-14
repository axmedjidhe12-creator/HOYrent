import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { todayStr } from "@/features/hr/lib/format";
import { useEmployeeActions, useGetEmployeeQuery } from "../api/employeesApi";
import { EmployeeForm } from "./EmployeeForm";

export default function EditEmployee({ id, onSuccess, onCancel }) {
  const { data: employee, loading, error } = useGetEmployeeQuery(id);
  const { data: lookups } = useGetLookupsQuery();
  const { updateEmployee } = useEmployeeActions();
  return (
    <EmployeeForm
      isEdit
      lookups={lookups}
      employeeId={employee?.id}
      canSalary={employee?.permissions?.canManageSalary}
      loading={loading}
      error={error || (!loading && !employee ? "Employee not found" : null)}
      initial={employee ? { ...employee, effective_date: todayStr() } : undefined}
      onSubmit={(values) => updateEmployee(id, values)}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
