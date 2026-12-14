import { HrFormCard } from "@/features/hr/components/HrForm";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { usePayrollActions } from "../api/payrollApi";
import { newPayroll, payrollFields } from "./payrollFields";

export default function AddPayroll({ onSuccess, onCancel }) {
  const { data: lookups } = useGetLookupsQuery();
  const { createPayroll } = usePayrollActions();
  return <HrFormCard submitLabel="Create" initial={newPayroll()} fields={payrollFields(lookups)} onSubmit={createPayroll} onSuccess={onSuccess} onCancel={onCancel} />;
}
