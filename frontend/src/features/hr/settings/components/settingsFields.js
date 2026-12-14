export const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
}));

export const settingsFields = (lookups, current) => [
  {
    name: "default_currency",
    label: "Default currency",
    type: "select",
    required: true,
    options: (lookups?.enums?.currencies || [current?.default_currency]).filter(Boolean).map((c) => ({ value: c, label: c })),
  },
  { name: "leave_year_start_month", label: "Leave year starts", type: "select", required: true, options: MONTHS },
  { name: "contract_alert_days", label: "Contract alert (days before)", type: "number", step: "1", required: true },
  { name: "max_installment_percent", label: "Max loan installment (% of basic)", type: "number" },
  { name: "deduct_absences", label: "Deduct unpaid absences from pay", type: "checkbox" },
  { name: "require_payroll_dual_control", label: "Approver must differ from preparer", type: "checkbox" },
  { name: "employees_can_view_salary", label: "Employees can see their salary", type: "checkbox" },
  { name: "employees_can_check_in", label: "Employees can check in and out", type: "checkbox" },
  { name: "payslip_footer", label: "Payslip footer", type: "textarea" },
];
