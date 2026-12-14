import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetDepartmentsQuery = () => useHrQuery("/departments");

export function useDepartmentActions() {
  const [run, busy] = useHrAction();
  return {
    busy,
    createDepartment: (body) => run("/departments", body),
    updateDepartment: (id, body) => run(`/departments/${id}`, body, "PUT"),
    deleteDepartment: (id) => run(`/departments/${id}`, undefined, "DELETE"),
    assignManager: (id, body) => run(`/departments/${id}/assign`, body),
  };
}
