import { HrFormCard } from "@/features/hr/components/HrForm";
import { positionFields } from "./positionFields";

/** Position form shared by the add and edit pages. */
export function PositionForm({ lookups, ...props }) {
  return <HrFormCard fields={positionFields(lookups)} {...props} />;
}
