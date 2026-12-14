import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import AddPosition from "../components/AddPosition";

export default function AddPositionPage() {
  const navigate = useNavigate();
  const back = "/hr/positions";
  return (
    <HrFormPage title="Add position" back={back} backLabel="Back to positions">
      <AddPosition onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
