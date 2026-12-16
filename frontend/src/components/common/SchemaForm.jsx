import * as React from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CountrySelect } from "@/components/common/CountrySelect";
import { PhoneNumberField } from "@/components/common/PhoneNumberField";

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

function validateForm(schema, formData) {
  let valid = true;
  const next = { ...formData };
  Object.entries(schema).forEach(([name, field]) => {
    if (field.type === "custom" || field.type === "submit") return;
    if (field.disabled) return;
    const current = formData[name]?.value;
    if (field.required && (current === "" || current == null || current === false && field.type !== "checkbox" && field.type !== "switch")) {
      next[name] = { ...current, value: current, error: `${field.label || name} is required` };
      valid = false;
    } else if (field.type === "confirm_password") {
      const reference = formData[field.referName]?.value;
      if (current !== reference) {
        next[name] = { value: current, error: "Passwords do not match" };
        valid = false;
      }
    }
  });
  return { valid, next };
}

function FieldControl({ name, field, formData, setFormData }) {
  const entry = formData[name] || { value: "", error: "" };
  const value = entry.value;

  const setValue = (newValue) =>
    setFormData((prev) => ({
      ...prev,
      [name]: { ...prev[name], value: newValue, error: "" },
    }));

  switch (field.type) {
    case "textarea":
      return (
        <Textarea
          id={name}
          value={value ?? ""}
          placeholder={field.placeholder}
          disabled={field.disabled}
          rows={field.rows || 4}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={Boolean(entry.error)}
        />
      );

    case "select": {
      const selectedOption = (field.options || []).find(
        (o) => String(o.value) === String(value ?? "")
      );
      return (
        <Select
          value={value === "" || value == null ? null : String(value)}
          onValueChange={(newValue) => setValue(newValue)}
          disabled={field.disabled}
        >
          <SelectTrigger id={name} className="w-full">
            <SelectValue placeholder={field.placeholder || "Select..."}>
              {selectedOption ? selectedOption.label : undefined}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(field.options || []).map((option) => (
              <SelectItem
                key={String(option.value)}
                value={String(option.value)}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    case "radio":
      return (
        <RadioGroup
          value={String(value ?? "")}
          onValueChange={(newValue) => setValue(newValue)}
          className={cn(field.row && "flex flex-wrap gap-4")}
        >
          {(field.options || []).map((option) => (
            <Label
              key={option.value}
              className="flex items-center gap-2 font-normal"
            >
              <RadioGroupItem
                value={String(option.value)}
                disabled={field.disabled}
              />
              {option.label}
            </Label>
          ))}
        </RadioGroup>
      );

    case "checkbox":
      return (
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox
            checked={Boolean(value)}
            disabled={field.disabled}
            onCheckedChange={(checked) => setValue(Boolean(checked))}
          />
          {field.checkboxLabel || field.label}
        </Label>
      );

    case "switch":
      return (
        <Label className="flex items-center gap-2 font-normal">
          <Switch
            checked={Boolean(value)}
            disabled={field.disabled}
            onCheckedChange={(checked) => setValue(Boolean(checked))}
          />
          {field.checkboxLabel || field.label}
        </Label>
      );

    case "file":
      return (
        <Input
          id={name}
          type="file"
          accept={field.accept}
          disabled={field.disabled}
          onChange={(event) => setValue(event.target.files?.[0] ?? null)}
        />
      );

    case "country":
      return (
        <CountrySelect
          id={name}
          value={value ?? ""}
          onChange={setValue}
          disabled={field.disabled}
          placeholder={field.placeholder}
        />
      );

    case "phone":
      return (
        <PhoneNumberField
          id={name}
          value={value ?? ""}
          onChange={setValue}
          disabled={field.disabled}
          placeholder={field.placeholder}
        />
      );

    default:
      return (
        <Input
          id={name}
          type={field.type === "confirm_password" ? "password" : field.type}
          value={value ?? ""}
          placeholder={field.placeholder}
          disabled={field.disabled}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={Boolean(entry.error)}
        />
      );
  }
}

/**
 * Schema-driven form. Fields are grouped into sections defined by `groups`.
 * Each schema entry supports: type, label, placeholder, group, required,
 * options, disabled, rows, fullWidth, and (for type "custom") render().
 */
export function SchemaForm({
  schema,
  groups = [{ id: "default", name: "" }],
  formData,
  setFormData,
  onSubmit,
  submitLabel = "Save",
  loading = false,
  className,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    const { valid, next } = validateForm(schema, formData);
    if (!valid) {
      setFormData(next);
      return;
    }
    onSubmit?.();
  };

  const fieldEntries = Object.entries(schema).filter(
    ([, field]) => field.type !== "submit"
  );

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex flex-col gap-4", className)}
    >
      {groups.map((group) => {
        const groupFields = fieldEntries.filter(
          ([, field]) => (field.group ?? "default") === group.id
        );
        if (!groupFields.length) return null;

        return (
          <ContentPanel
            key={group.id}
            title={group.name || undefined}
            description={group.description}
            bodyClassName="p-0"
          >
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              {groupFields.map(([name, field]) => {
                const isFullWidth =
                  field.fullWidth ||
                  field.type === "textarea" ||
                  field.type === "custom" ||
                  field.type === "radio";
                const entry = formData[name] || {};

                if (field.type === "custom") {
                  return (
                    <div key={name} className="sm:col-span-2">
                      {field.render?.(formData, setFormData)}
                    </div>
                  );
                }

                const isToggle =
                  field.type === "checkbox" || field.type === "switch";

                return (
                  <div
                    key={name}
                    className={cn(
                      "flex flex-col gap-2",
                      isFullWidth && "sm:col-span-2"
                    )}
                  >
                    {!isToggle && (
                      <Label htmlFor={name}>
                        {field.label}
                        {field.required ? (
                          <span className="text-destructive">*</span>
                        ) : null}
                      </Label>
                    )}
                    <FieldControl
                      name={name}
                      field={field}
                      formData={formData}
                      setFormData={setFormData}
                    />
                    {entry.error ? (
                      <p className="text-xs text-destructive">{entry.error}</p>
                    ) : field.helperText ? (
                      <p className="text-xs text-muted-foreground">
                        {field.helperText}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </ContentPanel>
        );
      })}

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? <Spinner /> : null}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
