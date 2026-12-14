import { employeeOptions } from "@/features/hr/lib/format";

export const leaveTypeOptions = (lookups) => (lookups?.leaveTypes || []).map((t) => ({ value: t.id, label: t.name }));

/** HR registers leave on behalf of an employee. */
export const leaveRequestFields = (lookups) => [
  { name: "employee_id", label: "Employee", type: "select", required: true, options: employeeOptions(lookups?.employees) },
  { name: "leave_type_id", label: "Leave type", type: "select", required: true, options: leaveTypeOptions(lookups) },
  { name: "start_date", label: "Start date", type: "date", required: true },
  { name: "end_date", label: "End date", type: "date", required: true },
  { name: "reason", label: "Reason", type: "textarea" },
  { name: "document", label: "Supporting document", type: "file", full: true },
];

export const NEW_LEAVE_TYPE = { is_paid: true, tracks_balance: true, is_active: true };

export const leaveTypeFields = [
  { name: "name", label: "Name", required: true },
  { name: "code", label: "Code", required: true },
  { name: "annual_entitlement_days", label: "Days per year", type: "number", required: true },
  {
    name: "accrual_method",
    label: "Accrual",
    type: "select",
    default: "annual",
    options: [
      { value: "annual", label: "All days at the start of the year" },
      { value: "monthly", label: "One twelfth each month" },
    ],
  },
  { name: "max_carry_forward_days", label: "Maximum carry forward", type: "number" },
  { name: "is_paid", label: "Paid leave", type: "checkbox" },
  { name: "tracks_balance", label: "Track balance", type: "checkbox" },
  { name: "allow_carry_forward", label: "Allow carry forward", type: "checkbox" },
  { name: "requires_document", label: "Requires a document", type: "checkbox" },
  { name: "is_active", label: "Active", type: "checkbox" },
  { name: "description", label: "Description", type: "textarea" },
];
