/** "full_time" → "Full time" */
export const label = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const money = (value, currency) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency ? `${currency} ${amount}` : amount;
};

export const day = (value) => (value ? String(value).slice(0, 10) : "—");

export const personName = (p) =>
  p ? [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ") || p.username || "—" : "—";

export const options = (values = []) => values.map((value) => ({ value, label: label(value) }));

export const employeeOptions = (employees = []) =>
  employees.map((e) => ({ value: e.id, label: `${personName(e)} (${e.code})` }));

export const departmentOptions = (departments = []) => departments.map((d) => ({ value: d.id, label: d.name }));

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
