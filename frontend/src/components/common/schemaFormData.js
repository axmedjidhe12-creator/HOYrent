/**
 * Build the initial `{ [field]: { value, error } }` state from a schema.
 * `overrides` lets callers seed values (e.g. when editing an existing record).
 */
export function buildInitialFormData(schema, overrides = {}) {
  const state = {};
  Object.entries(schema).forEach(([name, field]) => {
    if (field.type === "custom" || field.type === "submit") return;
    const fallback =
      field.defaultValue !== undefined
        ? field.defaultValue
        : field.type === "checkbox" || field.type === "switch"
          ? false
          : "";
    state[name] = {
      value: overrides[name] !== undefined ? overrides[name] : fallback,
      error: "",
    };
  });
  return state;
}
