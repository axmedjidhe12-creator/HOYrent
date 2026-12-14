import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetSalariesQuery = (params) => useHrQuery("/salary/employees", params);
export const useGetEmployeeSalaryQuery = (employeeId) => useHrQuery(`/salary/employees/${employeeId}`);
export const useGetSalaryComponentsQuery = () => useHrQuery("/salary/components");

export function useSalaryActions() {
  const [run, busy] = useHrAction();
  return {
    busy,
    createComponent: (body) => run("/salary/components", body),
    updateComponent: (id, body) => run(`/salary/components/${id}`, body, "PUT"),
    deleteComponent: (id) => run(`/salary/components/${id}`, undefined, "DELETE"),
    changeSalary: (employeeId, body) => run(`/salary/employees/${employeeId}/change`, body),
    assignComponent: (employeeId, body) => run(`/salary/employees/${employeeId}/components`, body),
    removeAssignment: (id) => run(`/salary/assignments/${id}`, undefined, "DELETE"),
  };
}
