import { useNavigate } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import EditMyContact from "../components/EditMyContact";

export default function EditMyContactPage() {
  const navigate = useNavigate();
  const back = "/my-hr";
  return (
    <HrFormPage title="Update contact details" description="Employment and salary information is maintained by HR." back={back} backLabel="Back to My HR">
      <EditMyContact onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
