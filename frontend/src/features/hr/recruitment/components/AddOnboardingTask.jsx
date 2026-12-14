import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useRecruitmentActions } from "../api/recruitmentApi";
import { onboardingTaskFields } from "./recruitmentFields";

export default function AddOnboardingTask({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createTask } = useRecruitmentActions();
  return <HrFormCard fields={onboardingTaskFields(lookups)} onSubmit={createTask} onSuccess={onSuccess} onCancel={onCancel} />;
}
