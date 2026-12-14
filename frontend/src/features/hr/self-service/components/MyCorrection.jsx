import { HrFormCard } from "@/features/hr/components/HrForm";
import { useSelfServiceActions } from "../api/selfServiceApi";
import { correctionFields } from "./selfServiceFields";

export default function MyCorrection({ onSuccess, onCancel }) {
  const { requestCorrection } = useSelfServiceActions();
  return <HrFormCard submitLabel="Submit" fields={correctionFields} onSubmit={requestCorrection} onSuccess={onSuccess} onCancel={onCancel} />;
}
