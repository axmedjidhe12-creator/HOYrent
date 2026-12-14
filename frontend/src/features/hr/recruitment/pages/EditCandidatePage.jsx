import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditCandidate from "../components/EditCandidate";

export default function EditCandidatePage() {
  const navigate = useNavigate();
  const { vacancyId, id } = useParams();
  const back = `/hr/recruitment?vacancy=${vacancyId}`;
  return (
    <HrFormPage title="Update candidate" back={back} backLabel="Back to candidates">
      <EditCandidate vacancyId={vacancyId} id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
