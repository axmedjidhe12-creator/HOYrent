import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useListRecord } from "@/features/hr/lib/useListRecord";
import { useRecruitmentActions } from "../api/recruitmentApi";
import { candidateUpdateFields, toLocalInput } from "./recruitmentFields";

/** Moves a candidate through the pipeline: status, interview and notes. */
export default function EditCandidate({ vacancyId, id, onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { record, loading, error } = useListRecord(`/recruitment/vacancies/${vacancyId}/applications`, id, "Candidate");
  const { updateCandidate } = useRecruitmentActions();
  return (
    <HrFormCard
      loading={loading}
      error={error}
      initial={record ? { ...record, interview_at: toLocalInput(record.interview_at) } : undefined}
      fields={candidateUpdateFields(lookups)}
      onSubmit={(values) => updateCandidate(id, values)}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />
  );
}
