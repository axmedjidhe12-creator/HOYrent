import { useLocation, useNavigate, useParams } from "react-router-dom";
import { HrFormPage } from "@/features/hr/components/HrForm";
import { day, personName } from "@/features/hr/lib/format";
import CorrectAttendance from "../components/CorrectAttendance";

export default function CorrectAttendancePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { state } = useLocation();
  const record = String(state?.record?.id) === String(id) ? state.record : null;
  const back = "/hr/attendance";
  return (
    <HrFormPage title="Correct attendance" description={record ? `${personName(record.Employee)} · ${day(record.date)}` : undefined} back={back} backLabel="Back to attendance">
      <CorrectAttendance id={id} record={record} onSuccess={() => navigate(back)} onCancel={() => navigate(back)} />
    </HrFormPage>
  );
}
