import { departmentOptions, employeeOptions, options } from "@/features/hr/lib/format";

export const VACANCY_STATUSES = ["draft", "open", "closed", "filled"];

export const vacancyFields = (lookups) => [
  { name: "title", label: "Job title", required: true, full: true },
  { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
  { name: "position_id", label: "Position", type: "select", options: (lookups?.positions || []).map((p) => ({ value: p.id, label: p.title })) },
  { name: "employment_type", label: "Employment type", type: "select", options: options(lookups?.enums?.employmentTypes) },
  { name: "openings", label: "Openings", type: "number", step: "1", default: 1 },
  { name: "deadline", label: "Application deadline", type: "date" },
  { name: "status", label: "Status", type: "select", required: true, default: "open", options: options(VACANCY_STATUSES) },
  { name: "description", label: "Description", type: "textarea" },
  { name: "requirements", label: "Requirements", type: "textarea" },
];

export const candidateFields = [
  { name: "first_name", label: "First name", required: true },
  { name: "last_name", label: "Last name", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone" },
  { name: "source", label: "Source" },
  { name: "cv", label: "CV (PDF, image or Word)", type: "file", accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx" },
  { name: "cover_note", label: "Cover note", type: "textarea" },
];

export const candidateUpdateFields = (lookups) => [
  { name: "status", label: "Status", type: "select", required: true, options: options((lookups?.enums?.applicationStatuses || []).filter((s) => s !== "hired")) },
  { name: "interview_at", label: "Interview date and time", type: "datetime-local" },
  { name: "interview_notes", label: "Interview notes", type: "textarea" },
  { name: "decision_notes", label: "Decision notes", type: "textarea" },
];

/** ISO timestamp → the value a datetime-local input expects (local time). */
export function toLocalInput(value) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const onboardingTaskFields = (lookups) => [
  { name: "employee_id", label: "Employee", type: "select", required: true, full: true, options: employeeOptions(lookups?.employees) },
  { name: "title", label: "Task", required: true },
  { name: "due_date", label: "Due date", type: "date" },
  { name: "description", label: "Description", type: "textarea" },
];
