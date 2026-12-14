import { HrFormCard } from "@/features/hr/components/HrForm";
import { leaveTypeFields } from "./leaveFields";

/** Leave type form shared by the add and edit pages. */
export function LeaveTypeForm(props) {
  return <HrFormCard fields={leaveTypeFields} {...props} />;
}
