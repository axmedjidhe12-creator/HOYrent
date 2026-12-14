import { employeeOptions, options, todayStr } from "@/features/hr/lib/format";

export const RECORD_STATUSES = ["present", "absent", "late", "half_day", "holiday", "weekend", "off_day"];

/** Times and status of one attendance record (used to add and to correct). */
export const recordFields = [
  { name: "check_in", label: "Check-in", type: "time" },
  { name: "check_out", label: "Check-out", type: "time" },
  { name: "break_minutes", label: "Break (minutes)", type: "number", step: "1" },
  { name: "status", label: "Status", type: "select", placeholder: "Automatic from times", options: options(RECORD_STATUSES) },
  { name: "notes", label: "Notes", type: "textarea" },
];

export const addRecordFields = (lookups) => [
  { name: "employee_id", label: "Employee", type: "select", required: true, options: employeeOptions(lookups?.employees) },
  { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
  ...recordFields,
];

export const correctRecordFields = [...recordFields, { name: "reason", label: "Correction reason", type: "textarea", required: true }];

export const bulkFields = (lookups) => [
  { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
  { name: "status", label: "Status", type: "select", default: "present", options: options(RECORD_STATUSES) },
  { name: "check_in", label: "Check-in", type: "time" },
  { name: "check_out", label: "Check-out", type: "time" },
  { name: "employee_ids", label: "Employees", type: "checks", options: employeeOptions(lookups?.employees) },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, i) => ({ value: i + 1, label: name }));

export const parseDays = (value) => {
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return [1, 2, 3, 4, 5];
  }
};

export const NEW_SCHEDULE = { work_days: [1, 2, 3, 4, 5], start_time: "08:30", end_time: "17:30", break_minutes: 60, grace_minutes: 15, is_active: true };

export const scheduleFields = [
  { name: "name", label: "Name", required: true, full: true },
  { name: "work_days", label: "Working days", type: "checks", options: DAYS },
  { name: "start_time", label: "Start", type: "time", required: true },
  { name: "end_time", label: "End", type: "time", required: true },
  { name: "break_minutes", label: "Break (minutes)", type: "number", step: "1" },
  { name: "grace_minutes", label: "Grace period (minutes)", type: "number", step: "1" },
  { name: "is_default", label: "Company default", type: "checkbox" },
  { name: "is_active", label: "Active", type: "checkbox" },
];

export const holidayFields = [
  { name: "name", label: "Name", required: true },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "is_recurring", label: "Repeats every year", type: "checkbox" },
];
