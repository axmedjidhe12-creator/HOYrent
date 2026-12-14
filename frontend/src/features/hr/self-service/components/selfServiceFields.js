import { options, todayStr } from "@/features/hr/lib/format";

export const contactFields = [
  { name: "phone", label: "Primary phone" },
  { name: "alt_phone", label: "Alternative phone" },
  { name: "email", label: "Email", type: "email" },
  { name: "city", label: "City" },
  { name: "address", label: "Address", type: "textarea" },
  { name: "emergency_contact_name", label: "Emergency contact name" },
  { name: "emergency_contact_relationship", label: "Relationship" },
  { name: "emergency_contact_phone", label: "Emergency contact phone" },
];

export const correctionFields = [
  { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
  { name: "status", label: "Correct status", type: "select", options: options(["present", "late", "half_day", "off_day"]) },
  { name: "check_in", label: "Correct check-in", type: "time" },
  { name: "check_out", label: "Correct check-out", type: "time" },
  { name: "reason", label: "Reason", type: "textarea", required: true },
];

export const documentField = { name: "document", label: "Supporting document", type: "file", accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx" };

export const myLeaveFields = (types) => [
  { name: "leave_type_id", label: "Leave type", type: "select", required: true, full: true, options: (types || []).map((t) => ({ value: t.id, label: t.name })) },
  { name: "start_date", label: "From", type: "date", required: true },
  { name: "end_date", label: "To", type: "date", required: true },
  { name: "reason", label: "Reason", type: "textarea" },
  documentField,
];
