import { options } from "@/features/hr/lib/format";

/** Fields of a loan or salary-advance application (HR and self-service). */
export const loanFields = [
  { name: "type", label: "Type", type: "select", required: true, default: "loan", options: options(["loan", "advance"]) },
  { name: "amount", label: "Amount", type: "number", required: true },
  { name: "repayment_months", label: "Repayment period (months)", type: "number", step: "1", required: true, default: 1 },
  { name: "repayment_start_date", label: "Start deductions from", type: "date" },
  { name: "reason", label: "Reason", type: "textarea", required: true },
];
