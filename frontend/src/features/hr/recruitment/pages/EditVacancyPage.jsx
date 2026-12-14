import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditVacancy from "../components/EditVacancy";

export default function EditVacancyPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/recruitment";
  return (
    <HrFormPage title="Edit vacancy" back={back} backLabel="Back to vacancies">
      <EditVacancy id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
