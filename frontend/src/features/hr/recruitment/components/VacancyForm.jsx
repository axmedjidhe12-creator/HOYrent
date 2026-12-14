import { HrFormCard } from "@/features/hr/components/HrForm";
import { vacancyFields } from "./recruitmentFields";

/** Vacancy form shared by the add and edit pages. */
export function VacancyForm({ lookups, ...props }) {
  return <HrFormCard fields={vacancyFields(lookups)} {...props} />;
}
