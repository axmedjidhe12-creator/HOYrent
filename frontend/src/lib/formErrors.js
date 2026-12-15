/**
 * The messages of a form's own rules (required, type="email", ...) by field id, for
 * showing them under the fields instead of in the browser's popup. Moves the focus to
 * the first field with a mistake.
 */
export function getFieldErrors(form) {
  const invalid = [...form.elements].filter((el) => el.id && el.willValidate && !el.validity.valid);
  invalid[0]?.focus();

  return Object.fromEntries(
    invalid.map((el) => {
      if (el.validity.valueMissing) return [el.id, "This field is required."];
      if (el.validity.typeMismatch && el.type === "email") return [el.id, "Enter a valid email address."];
      return [el.id, el.validationMessage];
    })
  );
}
