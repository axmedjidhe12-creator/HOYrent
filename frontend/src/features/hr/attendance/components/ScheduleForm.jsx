import { HrFormCard } from "@/features/hr/components/HrForm";
import { scheduleFields } from "./attendanceFields";

/** Work schedule form shared by the add and edit pages. */
export function ScheduleForm(props) {
  return <HrFormCard fields={scheduleFields} {...props} />;
}
