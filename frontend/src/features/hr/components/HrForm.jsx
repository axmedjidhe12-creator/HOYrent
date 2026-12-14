import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import { ContentPanel } from "@/components/common/ContentPanel";
import { PageContainer } from "@/components/common/PageContainer";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const initialValue = (field, initial) => {
  const value = initial?.[field.name] ?? field.default;
  if (field.type === "checkbox") return Boolean(value);
  if (field.type === "checks") return value ?? [];
  if (field.type === "file") return null;
  return value ?? "";
};

function Field({ field, value, onChange }) {
  const id = `hr-${field.name}`;
  if (field.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" checked={value} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }
  let control;
  if (field.type === "select") {
    control = (
      <NativeSelect id={id} className="w-full" value={value} required={field.required} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">{field.placeholder || "Select…"}</NativeSelectOption>
        {(field.options || []).map((o) => (
          <NativeSelectOption key={o.value} value={o.value}>
            {o.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  } else if (field.type === "textarea") {
    control = <Textarea id={id} value={value} required={field.required} onChange={(e) => onChange(e.target.value)} />;
  } else if (field.type === "checks") {
    const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    control = (
      <div className="flex max-h-44 flex-wrap gap-x-4 gap-y-2 overflow-y-auto rounded-lg border p-3">
        {(field.options || []).map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={value.includes(o.value)} onChange={() => toggle(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    );
  } else if (field.type === "file") {
    control = <Input id={id} type="file" accept={field.accept} required={field.required} onChange={(e) => onChange(e.target.files?.[0] || null)} />;
  } else {
    control = (
      <Input
        id={id}
        type={field.type || "text"}
        step={field.type === "number" ? field.step || "any" : undefined}
        value={value}
        required={field.required}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {field.label}
        {field.required ? <span className="text-destructive">*</span> : null}
      </Label>
      {control}
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
    </div>
  );
}

function FormBody({ fields, initial, onSubmit, onClose, onSaved = onClose, submitLabel, asPage = false }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.filter((f) => f.name).map((f) => [f.name, initialValue(f, initial)])));
  const [busy, setBusy] = useState(false);
  const visible = fields.filter((f) => !f.show || f.show(values));

  const submit = async (event) => {
    event.preventDefault();
    const entries = visible.filter((f) => f.name).map((f) => [f.name, values[f.name] ?? initialValue(f, initial)]);
    let payload = Object.fromEntries(entries);
    // Files need multipart; everything else is sent as JSON.
    if (entries.some(([, v]) => v instanceof File)) {
      payload = new FormData();
      entries.forEach(([k, v]) => v !== null && v !== "" && payload.append(k, v));
    } else {
      fields.filter((f) => f.type === "file").forEach((f) => delete payload[f.name]);
    }
    setBusy(true);
    const ok = await onSubmit(payload, values);
    setBusy(false);
    if (ok) onSaved(ok);
  };

  const buttons = (
    <>
      <Button type="button" variant="outline" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" disabled={busy}>
        {busy ? <Spinner /> : null}
        {submitLabel}
      </Button>
    </>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className={cn("grid grid-cols-1 gap-3 px-0.5 sm:grid-cols-2", !asPage && "max-h-[60vh] overflow-y-auto")}>
        {visible.map((field) =>
          field.heading ? (
            <h4 key={field.heading} className="border-b pb-1 text-sm font-semibold sm:col-span-2">
              {field.heading}
            </h4>
          ) : (
            <div key={field.name} className={cn((field.full || ["textarea", "checks"].includes(field.type)) && "sm:col-span-2")}>
              <Field field={field} value={values[field.name] ?? initialValue(field, initial)} onChange={(v) => setValues((s) => ({ ...s, [field.name]: v }))} />
            </div>
          )
        )}
      </div>
      {asPage ? <div className="flex justify-end gap-2 border-t pt-4">{buttons}</div> : <DialogFooter>{buttons}</DialogFooter>}
    </form>
  );
}

/** Schema-driven dialog form. `onSubmit` resolves truthy to close the dialog. */
export function FormDialog({ open, onClose, title, description, fields, initial, onSubmit, submitLabel = "Save", size = "sm:max-w-xl" }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={size}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {open ? <FormBody fields={fields} initial={initial} onSubmit={onSubmit} onClose={onClose} submitLabel={submitLabel} /> : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Page shell for an HR add or edit page: title, description and a Back button.
 * The form itself is the page's child, as in the users pages.
 */
export function HrFormPage({ title, description, back, backLabel = "Back", children }) {
  const navigate = useNavigate();
  return (
    <PageContainer variant="narrow" className="max-w-4xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
        </div>
        <Button variant="outline" onClick={() => navigate(back)}>
          <ArrowLeftIcon />
          {backLabel}
        </Button>
      </div>
      {children}
    </PageContainer>
  );
}

/**
 * Schema-driven form card used inside an HR add or edit page.
 * `onSubmit` resolves to the server response (null on failure); `onSuccess(result)` runs after a save.
 * Edit forms pass `loading` and `error` while the record loads; the form opens once it is ready.
 */
export function HrFormCard({ fields, initial, onSubmit, onSuccess, onCancel, submitLabel = "Save", loading = false, error = null }) {
  return (
    <ContentPanel title="Details">
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : error ? (
        <ErrorAlert description={error} />
      ) : (
        <FormBody asPage fields={fields} initial={initial} onSubmit={onSubmit} onClose={onCancel} onSaved={onSuccess} submitLabel={submitLabel} />
      )}
    </ContentPanel>
  );
}
