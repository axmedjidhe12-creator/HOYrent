import { HrFormCard } from "@/features/hr/components/HrForm";
import { employeeFields } from "./employeeFields";

/** Employee form shared by the add and edit pages. */
export function EmployeeForm({ lookups, users, isEdit = false, employeeId, canSalary, ...props }) {
  return <HrFormCard fields={employeeFields({ lookups, users, isEdit, employeeId, canSalary })} {...props} />;
}
