import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddCandidate from "../components/AddCandidate";

export default function AddCandidatePage() {
  const navigate = useNavigate();
  const { vacancyId } = useParams();
  const back = `/hr/recruitment?vacancy=${vacancyId}`;
  return (
    <HrFormPage title="Add candidate" back={back} backLabel="Back to candidates">
      <AddCandidate vacancyId={vacancyId} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
