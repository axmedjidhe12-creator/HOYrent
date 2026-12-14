import { HrFormCard } from "@/features/hr/components/HrForm";
import { loanFields } from "@/features/hr/loans/components/loanFields";
import { useSelfServiceActions } from "../api/selfServiceApi";

export default function MyLoanRequest({ onSuccess, onCancel }) {
  const { applyForLoan } = useSelfServiceActions();
  return <HrFormCard submitLabel="Submit" fields={loanFields} onSubmit={applyForLoan} onSuccess={onSuccess} onCancel={onCancel} />;
}
