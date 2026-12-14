import { departmentOptions, employeeOptions, options, todayStr } from "@/features/hr/lib/format";

/** Fields of the employee create/edit form. Salary and bank inputs appear only with "Manage Salary". */
export function employeeFields({ lookups, canSalary, isEdit, employeeId, users = [] }) {
  const enums = lookups?.enums || {};
  const fields = [
    { heading: "Personal information" },
    { name: "first_name", label: "First name", required: true },
    { name: "middle_name", label: "Middle name" },
    { name: "last_name", label: "Last name", required: true },
    { name: "gender", label: "Gender", type: "select", options: options(["Male", "Female"]) },
    { name: "date_of_birth", label: "Date of birth", type: "date" },
    { name: "marital_status", label: "Marital status", type: "select", options: options(["single", "married", "divorced", "widowed"]) },
    { name: "national_id", label: "National ID" },
    { name: "passport_number", label: "Passport number" },
    { heading: "Contact information" },
    { name: "phone", label: "Primary phone" },
    { name: "alt_phone", label: "Alternative phone" },
    { name: "email", label: "Email", type: "email" },
    { name: "city", label: "City" },
    { name: "address", label: "Address", type: "textarea" },
    { name: "emergency_contact_name", label: "Emergency contact name" },
    { name: "emergency_contact_relationship", label: "Relationship" },
    { name: "emergency_contact_phone", label: "Emergency contact phone" },
    { heading: "Employment" },
    { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
    { name: "position_id", label: "Position", type: "select", options: (lookups?.positions || []).map((p) => ({ value: p.id, label: p.title })) },
    { name: "manager_id", label: "Reporting manager", type: "select", options: employeeOptions((lookups?.employees || []).filter((e) => e.id !== employeeId)) },
    { name: "schedule_id", label: "Working schedule", type: "select", placeholder: "Company default", options: (lookups?.schedules || []).map((s) => ({ value: s.id, label: s.name })) },
    { name: "employee_type", label: "Employment type", type: "select", required: true, default: "full_time", options: options(enums.employmentTypes) },
    { name: "join_date", label: "Hire date", type: "date", required: true, default: todayStr() },
    { name: "probation_end_date", label: "Probation ends", type: "date" },
    { name: "contract_start_date", label: "Contract start", type: "date" },
    { name: "contract_end_date", label: "Contract end", type: "date" },
    { name: "work_location", label: "Work location" },
    { name: "skills", label: "Skills", type: "textarea" },
  ];
  if (isEdit) {
    fields.push(
      { name: "effective_date", label: "Changes effective from", type: "date", default: todayStr() },
      { name: "change_notes", label: "Reason for change" }
    );
  } else {
    fields.push({
      name: "user_id",
      label: "Link to login account",
      type: "select",
      placeholder: "No account",
      options: users.map((u) => ({ value: u.id, label: `${u.first_name || ""} ${u.last_name || ""} (${u.username})` })),
    });
  }
  if (canSalary) {
    fields.push({ heading: "Salary and payment (restricted)" });
    if (!isEdit) {
      fields.push(
        { name: "basic_salary", label: "Basic monthly salary", type: "number" },
        { name: "salary_currency", label: "Currency", type: "select", default: "ETB", options: options(enums.currencies) }
      );
    }
    fields.push(
      { name: "payment_method", label: "Payment method", type: "select", options: options(enums.paymentMethods) },
      { name: "bank", label: "Bank" },
      { name: "account_holder_name", label: "Account holder" },
      { name: "account_number", label: "Account number" },
      { name: "wallet_number", label: "Mobile money number" }
    );
  }
  return fields;
}
