import { useGetLinkableUsersQuery, useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useCan } from "@/features/hr/lib/useHr";
import { useEmployeeActions } from "../api/employeesApi";
import { EmployeeForm } from "./EmployeeForm";

export default function AddEmployee({ onSuccess, onCancel }) {
  const can = useCan();
  const { data: lookups } = useGetLookupsQuery();
  const { data: users } = useGetLinkableUsersQuery();
  const { createEmployee } = useEmployeeActions();
  return <EmployeeForm lookups={lookups} users={users} canSalary={can("Manage Salary")} onSubmit={createEmployee} onSuccess={onSuccess} onCancel={onCancel} />;
}
