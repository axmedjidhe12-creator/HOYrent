import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import MyCorrection from "../components/MyCorrection";

export default function MyCorrectionPage() {
  const navigate = useNavigate();
  const back = "/my-hr?tab=attendance";
  return (
    <HrFormPage title="Request an attendance correction" back={back} backLabel="Back to my attendance">
      <MyCorrection onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
