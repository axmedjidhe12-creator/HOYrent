import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddOnboardingTask from "../components/AddOnboardingTask";

export default function AddOnboardingTaskPage() {
  const navigate = useNavigate();
  const back = "/hr/recruitment?tab=onboarding";
  return (
    <HrFormPage title="Add onboarding task" back={back} backLabel="Back to onboarding">
      <AddOnboardingTask onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
