import { HrFormCard } from "@/features/hr/components/HrForm";
import { componentFields } from "./salaryComponentFields";

/** Salary component form shared by the add and edit pages. */
export function SalaryComponentForm({ lookups, ...props }) {
  return <HrFormCard fields={componentFields(lookups)} {...props} />;
}
