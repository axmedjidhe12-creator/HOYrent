import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditHrSettings from "../components/EditHrSettings";

export default function EditHrSettingsPage() {
  const navigate = useNavigate();
  const back = "/hr/settings";
  return (
    <HrFormPage title="Edit HR settings" back={back} backLabel="Back to settings">
      <EditHrSettings onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
