import { HrFormCard } from "@/features/hr/components/HrForm";
import { departmentFields } from "./departmentFields";

/** Department form shared by the add and edit pages. */
export function DepartmentForm({ lookups, ...props }) {
  return <HrFormCard fields={departmentFields(lookups)} {...props} />;
}
