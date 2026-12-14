import { useState } from "react";
import { ContentPanel } from "@/components/common/ContentPanel";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormDialog } from "@/features/hr/components/HrForm";
import { HrTable } from "@/features/hr/components/HrUi";
import { day, label, money, options, todayStr } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetEmployeeSalaryQuery, useGetSalaryComponentsQuery, useSalaryActions } from "../api/salaryApi";

/** Current salary, salary structure and history of one employee. */
export function SalaryPanel({ employeeId }) {
  const can = useCan();
  const manage = can("Manage Salary");
  const { data, loading, error } = useGetEmployeeSalaryQuery(employeeId);
  const { data: components } = useGetSalaryComponentsQuery();
  const [dialog, setDialog] = useState(null);
  const api = useSalaryActions();

  if (loading) return <Spinner />;
  if (error) return <ErrorAlert description={error} />;

  const assignable = (components || []).filter((c) => c.is_active);
  const byId = (id) => assignable.find((c) => String(c.id) === String(id));

  const assignmentColumns = [
    { key: "name", header: "Component", text: (r) => r.Component?.name },
    { key: "type", header: "Type", text: (r) => label(r.Component?.type) },
    {
      key: "value",
      header: "Amount / rate",
      text: (r) =>
        r.Component?.calculation === "fixed"
          ? money(r.amount ?? r.Component?.default_amount, data.currency)
          : r.Component?.calculation === "bracket"
            ? "Bracket rule"
            : `${Number(r.rate ?? r.Component?.rate)}%`,
    },
    { key: "from", header: "From", text: (r) => day(r.effective_from) },
    { key: "to", header: "To", text: (r) => day(r.effective_to) },
    {
      key: "actions",
      header: "",
      render: (r) =>
        manage ? (
          <Button variant="outline" size="sm" onClick={() => api.removeAssignment(r.id)}>
            End / remove
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ContentPanel title="Current basic salary" description="Changes are recorded in the salary history.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-2xl font-semibold tabular-nums">{money(data.basic_salary, data.currency)}</p>
          {manage ? (
            <div className="flex gap-2">
              <Button onClick={() => setDialog("change")}>Change salary</Button>
              <Button variant="outline" onClick={() => setDialog("assign")}>
                Add component
              </Button>
            </div>
          ) : null}
        </div>
      </ContentPanel>
      <ContentPanel title="Salary structure">
        <HrTable columns={assignmentColumns} rows={data.assignments} searchable={false} enableViewToggle={false} empty="No allowances or deductions assigned." />
      </ContentPanel>
      <ContentPanel title="Salary history">
        <HrTable
          columns={[
            { key: "effective_date", header: "Effective", text: (r) => day(r.effective_date) },
            { key: "change_type", header: "Change", text: (r) => label(r.change_type) },
            { key: "previous", header: "Previous", text: (r) => money(r.previous_salary) },
            { key: "new", header: "New", text: (r) => money(r.new_salary, r.currency) },
            { key: "reason", header: "Reason" },
          ]}
          rows={data.history}
          searchable={false}
          enableViewToggle={false}
          empty="No salary changes recorded."
          title="Salary history"
        />
      </ContentPanel>

      <FormDialog
        open={dialog === "change"}
        onClose={() => setDialog(null)}
        title="Change basic salary"
        initial={{ currency: data.currency }}
        fields={[
          { name: "new_salary", label: "New monthly salary", type: "number", required: true },
          { name: "currency", label: "Currency", type: "select", options: options(["ETB", "USD", "EUR", "SOS"]) },
          { name: "effective_date", label: "Effective date", type: "date", required: true, default: todayStr() },
          { name: "change_type", label: "Change type", type: "select", placeholder: "Automatic", options: options(["increase", "decrease", "adjustment", "promotion"]) },
          { name: "reason", label: "Reason", type: "textarea", required: true },
        ]}
        onSubmit={(values) => api.changeSalary(employeeId, values)}
      />
      <FormDialog
        open={dialog === "assign"}
        onClose={() => setDialog(null)}
        title="Assign salary component"
        fields={[
          { name: "component_id", label: "Component", type: "select", required: true, options: assignable.map((c) => ({ value: c.id, label: `${c.name} (${label(c.type)})` })) },
          { name: "amount", label: "Amount", type: "number", show: (v) => byId(v.component_id)?.calculation === "fixed" },
          { name: "rate", label: "Rate (%)", type: "number", show: (v) => byId(v.component_id)?.calculation?.startsWith("percent"), hint: "Leave empty to use the component's rate" },
          { name: "effective_from", label: "Effective from", type: "date", required: true, default: todayStr() },
          { name: "effective_to", label: "Effective to", type: "date" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        onSubmit={(values) => api.assignComponent(employeeId, values)}
      />
    </div>
  );
}
