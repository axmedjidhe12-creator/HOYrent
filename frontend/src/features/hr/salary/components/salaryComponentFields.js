import { options } from "@/features/hr/lib/format";

export const bracketsToText = (value) => {
  try {
    return JSON.parse(value || "[]")
      .map((b) => `${b.from}, ${b.to ?? ""}, ${b.rate}`)
      .join("\n");
  } catch {
    return "";
  }
};

export const textToBrackets = (text) =>
  String(text || "")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const [from, to, rate] = line.split(",").map((part) => part.trim());
      return { from: from || 0, to: to || null, rate };
    });

/** Form values → request body (brackets are entered one per line). */
export const componentBody = ({ bracket_lines, ...body }) => {
  if (body.calculation === "bracket") body.brackets = textToBrackets(bracket_lines);
  return body;
};

export const NEW_COMPONENT = { type: "earning", calculation: "fixed", is_active: true, is_taxable: true };

export const componentFields = (lookups) => {
  const enums = lookups?.enums || {};
  const categories = [...(enums.componentCategories?.earning || []), ...(enums.componentCategories?.deduction || [])].filter(
    (c) => !(enums.systemCategories || []).includes(c)
  );
  return [
    { name: "name", label: "Name", required: true },
    { name: "code", label: "Code", required: true },
    { name: "type", label: "Type", type: "select", required: true, options: options(["earning", "deduction"]) },
    { name: "category", label: "Category", type: "select", required: true, options: options(categories) },
    { name: "calculation", label: "Calculation", type: "select", required: true, options: options(enums.componentCalculations) },
    { name: "default_amount", label: "Default amount", type: "number", show: (v) => v.calculation === "fixed" },
    { name: "rate", label: "Rate (%)", type: "number", show: (v) => v.calculation?.startsWith("percent") },
    {
      name: "bracket_lines",
      label: "Brackets — one per line: from, to, rate%",
      type: "textarea",
      hint: "Leave “to” empty for the last bracket. Example: 0, 600, 0",
      show: (v) => v.calculation === "bracket",
    },
    { name: "applies_to_all", label: "Apply to every employee", type: "checkbox" },
    { name: "is_taxable", label: "Taxable earning", type: "checkbox" },
    { name: "is_estimate", label: "Estimate (not an approved statutory rate)", type: "checkbox" },
    { name: "is_active", label: "Active", type: "checkbox" },
  ];
};
