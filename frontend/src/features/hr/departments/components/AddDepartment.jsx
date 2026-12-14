import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useDepartmentActions } from "../api/departmentsApi";
import { NEW_DEPARTMENT } from "./departmentFields";
import { DepartmentForm } from "./DepartmentForm";

export default function AddDepartment({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createDepartment } = useDepartmentActions();
  return <DepartmentForm lookups={lookups} initial={NEW_DEPARTMENT} onSubmit={createDepartment} onSuccess={onSuccess} onCancel={onCancel} />;
}
