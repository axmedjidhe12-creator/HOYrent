import { options } from "@/features/hr/lib/format";

/** Defaults for a new payroll: the current month. The currency is left empty so the API uses the HR settings default. */
export const newPayroll = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { period_type: "monthly", start_date: iso(start), end_date: iso(end), payment_date: iso(end) };
};

export const payrollFields = (lookups) => {
  const enums = lookups?.enums || {};
  return [
    { name: "name", label: "Name", full: true },
    { name: "period_type", label: "Period type", type: "select", required: true, options: options(enums.payrollPeriodTypes) },
    { name: "currency", label: "Currency", type: "select", placeholder: "HR settings default", hint: "Leave empty to use the default currency from HR settings.", options: (enums.currencies || []).map((c) => ({ value: c, label: c })) },
    { name: "start_date", label: "Start date", type: "date", required: true },
    { name: "end_date", label: "End date", type: "date", required: true },
    { name: "payment_date", label: "Payment date", type: "date" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];
};
