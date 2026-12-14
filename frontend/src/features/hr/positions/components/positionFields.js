import { departmentOptions, options } from "@/features/hr/lib/format";

/** Fields of the position add/edit form. */
export const positionFields = (lookups) => [
  { name: "title", label: "Title", required: true },
  { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
  { name: "level", label: "Level", type: "select", options: options(lookups?.enums?.positionLevels) },
  { name: "currency", label: "Currency", type: "select", options: options(lookups?.enums?.currencies) },
  { name: "salary_min", label: "Minimum salary", type: "number" },
  { name: "salary_max", label: "Maximum salary", type: "number" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "responsibilities", label: "Responsibilities", type: "textarea" },
  { name: "qualifications", label: "Required qualifications", type: "textarea" },
  { name: "is_active", label: "Active", type: "checkbox" },
];

export const NEW_POSITION = { is_active: true, currency: "ETB" };
