import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useRecruitmentActions } from "../api/recruitmentApi";
import { VacancyForm } from "./VacancyForm";

export default function EditVacancy({ id, onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { record, loading, error } = useListRecord("/recruitment/vacancies", id, "Vacancy");
  const { updateVacancy } = useRecruitmentActions();
  return <VacancyForm lookups={lookups} loading={loading} error={error} initial={record} onSubmit={(values) => updateVacancy(id, values)} onSuccess={onSuccess} onCancel={onCancel} />;
}
