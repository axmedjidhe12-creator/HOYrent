import { HrFormCard } from "@/features/hr/components/HrForm";
import { useRecruitmentActions } from "../api/recruitmentApi";
import { candidateFields } from "./recruitmentFields";

export default function AddCandidate({ vacancyId, onSuccess, onCancel }) {
  const { addCandidate } = useRecruitmentActions();
  return <HrFormCard fields={candidateFields} onSubmit={(values) => addCandidate(vacancyId, values)} onSuccess={onSuccess} onCancel={onCancel} />;
}
