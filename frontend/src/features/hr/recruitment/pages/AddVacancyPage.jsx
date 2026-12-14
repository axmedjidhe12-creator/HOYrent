import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddVacancy from "../components/AddVacancy";

export default function AddVacancyPage() {
  const navigate = useNavigate();
  const back = "/hr/recruitment";
  return (
    <HrFormPage title="Add vacancy" back={back} backLabel="Back to vacancies">
      <AddVacancy onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
