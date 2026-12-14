import { employeeOptions } from "@/features/hr/lib/format";

/** Fields of the department add/edit form. */
export const departmentFields = (lookups) => [
  { name: "name", label: "Name", required: true },
  { name: "code", label: "Code" },
  { name: "head_employee_id", label: "Department head", type: "select", full: true, options: employeeOptions(lookups?.employees) },
  { name: "description", label: "Description", type: "textarea" },
  { name: "is_active", label: "Active", type: "checkbox" },
];

export const NEW_DEPARTMENT = { is_active: true };
