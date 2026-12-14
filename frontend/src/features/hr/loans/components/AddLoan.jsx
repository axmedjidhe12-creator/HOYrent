import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { employeeOptions } from "@/features/hr/lib/format";
import { useLoanActions } from "../api/loansApi";
import { loanFields } from "./loanFields";

/** HR records a loan application on behalf of an employee. */
export default function AddLoan({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createLoan } = useLoanActions();
  const fields = [{ name: "employee_id", label: "Employee", type: "select", required: true, full: true, options: employeeOptions(lookups?.employees) }, ...loanFields];
  return <HrFormCard fields={fields} onSubmit={createLoan} onSuccess={onSuccess} onCancel={onCancel} />;
}
