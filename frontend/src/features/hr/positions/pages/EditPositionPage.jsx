import { useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditPosition from "../components/EditPosition";

export default function EditPositionPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const back = "/hr/positions";
  return (
    <HrFormPage title="Edit position" back={back} backLabel="Back to positions">
      <EditPosition id={id} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
