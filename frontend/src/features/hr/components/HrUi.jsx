import { DataTable } from "@/components/common/DataTable";
import { PageContainer } from "@/components/common/PageContainer";
import { ErrorAlert } from "@/components/error-alert";
import { cn } from "@/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function HrPage({ title, description, actions, children }) {
  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-h1">{title}</h1>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </PageContainer>
  );
}

/**
 * Columns: { key, header, render?(row), text?(row) }. `text` is used for
 * searching and printing when the cell renders something richer.
 */
export function HrTable({ columns, rows, loading, error, empty = "No records found.", title = "HR report", ...props }) {
  if (error) return <ErrorAlert description={error} />;
  const defs = columns.map((c) => {
    const text = c.text || ((row) => row[c.key]);
    const isAction = c.key === "actions";
    return {
      id: c.key,
      accessorFn: (row) => (isAction ? "" : String(text(row) ?? "")),
      header: c.header,
      cell: ({ row }) => (c.render ? c.render(row.original) : (text(row.original) ?? "—")),
      enableSorting: false,
      enableHiding: !isAction,
      meta: { printValue: (row) => String(text(row) ?? "—"), gridRole: isAction ? "actions" : undefined },
    };
  });
  return <DataTable columns={defs} data={rows || []} loading={loading} emptyMessage={empty} printTitle={title} {...props} />;
}

/** A visible label above a filter control. */
export function FilterField({ label, className, children }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm leading-none", className)}>
      <span className="font-medium first-letter:uppercase">{label}</span>
      {children}
    </label>
  );
}

export function Filter({ label, value, onChange, options, all = "All" }) {
  return (
    <FilterField label={label}>
      <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">{`${all} ${label}`}</NativeSelectOption>
        {options.map((o) => (
          <NativeSelectOption key={o.value} value={o.value}>
            {o.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </FilterField>
  );
}

export function Stat({ title, value, hint }) {
  return (
    <div className="surface-card @container p-4">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <p className="mt-1 text-h2 tabular-nums @min-[11.5rem]:text-stat">{value ?? "—"}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Details({ items }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([name, value]) => (
        <div key={name} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="text-sm wrap-break-word">{value === null || value === undefined || value === "" ? "—" : value}</dd>
        </div>
      ))}
    </dl>
  );
}
