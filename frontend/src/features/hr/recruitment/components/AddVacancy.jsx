import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useRecruitmentActions } from "../api/recruitmentApi";
import { VacancyForm } from "./VacancyForm";

export default function AddVacancy({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createVacancy } = useRecruitmentActions();
  return <VacancyForm lookups={lookups} onSubmit={createVacancy} onSuccess={onSuccess} onCancel={onCancel} />;
}
