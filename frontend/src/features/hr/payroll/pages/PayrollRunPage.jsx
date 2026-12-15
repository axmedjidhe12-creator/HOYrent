import { useState } from "react";
import { confirmAction } from "@/lib/confirm";
import { useNavigate, useParams } from "react-router-dom";
import { ContentPanel } from "@/components/common/ContentPanel";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormDialog } from "@/features/hr/components/HrForm";
import { HrPage, HrTable, Stat } from "@/features/hr/components/HrUi";
import { day, label, money, options, personName, todayStr } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetPayrollItemQuery, useGetPayrollQuery, usePayrollActions } from "../api/payrollApi";

const EDITABLE = ["draft", "calculated", "under_review"];
const EARNING_CATEGORIES = ["overtime", "bonus", "commission", "housing", "transport", "meal", "communication", "other_allowance"];
const DEDUCTION_CATEGORIES = ["tax", "pension", "other_deduction"];

function ItemPanel({ run, itemId, onClose }) {
  const can = useCan();
  const { data: item, loading, error } = useGetPayrollItemQuery(run.id, itemId);
  const [adding, setAdding] = useState(false);
  const api = usePayrollActions();
  const adjustable = EDITABLE.includes(run.status) && can("Calculate Payroll");

  if (loading) return <Spinner />;
  if (error || !item) return <ErrorAlert description={error} />;
  return (
    <ContentPanel title={`${item.employee_name} (${item.employee_code})`} description={`Basic ${money(item.basic_salary, item.currency)} · ${Number(item.employed_working_days)} of ${Number(item.period_working_days)} working days`}>
      <div className="flex flex-col gap-3">
        <HrTable
          columns={[
            { key: "name", header: "Line", text: (r) => `${r.name}${r.is_estimate ? " (estimate)" : ""}` },
            { key: "type", header: "Type", text: (r) => label(r.type) },
            { key: "source", header: "Source", text: (r) => label(r.source) },
            { key: "amount", header: "Amount", text: (r) => money(r.amount) },
            { key: "notes", header: "Notes" },
            {
              key: "actions",
              header: "",
              render: (r) =>
                adjustable && r.source === "adjustment" ? (
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Remove “${r.name}”?`, action: "Remove" })) && api.deleteAdjustment(run.id, r.id)}>
                    Remove
                  </Button>
                ) : null,
            },
          ]}
          rows={item.lines}
          searchable={false}
          enableViewToggle={false}
          empty="Not calculated yet."
          title={`Payroll – ${item.employee_name}`}
          pageSize={30}
          density="compact"
        />
        <p className="text-right text-sm font-semibold">
          Earnings {money(item.total_earnings)} − deductions {money(item.total_deductions)} = net {money(item.net_salary, item.currency)}
        </p>
        {item.notes ? <p className="text-sm text-destructive">{item.notes}</p> : null}
        <div className="flex justify-end gap-2">
          {adjustable ? (
            <Button variant="outline" onClick={() => setAdding(true)}>
              Add adjustment
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Manual adjustment"
        description="Recorded in the audit trail. The payroll must be recalculated afterwards."
        fields={[
          { name: "type", label: "Type", type: "select", required: true, options: options(["earning", "deduction"]) },
          { name: "category", label: "Category", type: "select", required: true, options: options([...EARNING_CATEGORIES, ...DEDUCTION_CATEGORIES]) },
          { name: "name", label: "Description", required: true },
          { name: "amount", label: "Amount", type: "number", required: true },
          { name: "notes", label: "Reason", type: "textarea", required: true },
        ]}
        onSubmit={(values) => api.addAdjustment(run.id, itemId, values)}
      />
    </ContentPanel>
  );
}

export default function PayrollRunPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const can = useCan();
  const { data: run, loading, error } = useGetPayrollQuery(id);
  const api = usePayrollActions();
  const busy = api.busy;
  const [itemId, setItemId] = useState(null);
  const [dialog, setDialog] = useState(null);

  if (loading) return <Spinner />;
  if (error || !run) return <ErrorAlert description={error || "Payroll not found"} />;

  const editable = EDITABLE.includes(run.status);
  const act = (path, question) => async () =>
    (!question || (await confirmAction({ destructive: false, ...question }))) && api.runStep(id, path);
  const unpaid = run.items.filter((i) => i.payment_status !== "paid" && Number(i.net_salary) > 0);
  const action = (show, name, onClick, variant) =>
    show ? (
      <Button variant={variant} disabled={busy} onClick={onClick}>
        {name}
      </Button>
    ) : null;

  return (
    <HrPage
      title={`${run.reference} · ${run.name}`}
      description={`${day(run.start_date)} to ${day(run.end_date)} · payment ${day(run.payment_date)} · ${label(run.period_type)}`}
      actions={
        <>
          <StatusBadge status={run.status} />
          {action(true, "Back", () => navigate("/hr/payroll"), "outline")}
          {action(editable && can("Calculate Payroll"), run.status === "draft" ? "Calculate" : "Recalculate", act("calculate"))}
          {action(run.status === "calculated" && can("Calculate Payroll"), "Submit for review", act("submit"))}
          {action(run.status === "under_review" && can("Approve Payroll"), "Approve", act("approve", { title: `Approve ${run.reference}?`, action: "Approve" }))}
          {action(["under_review", "approved"].includes(run.status) && can("Approve Payroll"), "Return", () => setDialog("return"), "outline")}
          {action(run.status === "approved" && can("Finalize Payroll"), "Finalise", act("finalize", { title: `Finalise ${run.reference}?`, description: "This publishes the payslips and cannot be undone.", action: "Finalise" }))}
          {action(["finalized", "partially_paid"].includes(run.status) && can("Record Payroll Payments"), "Record payment", () => setDialog("pay"))}
          {action(editable && can("Create Payroll"), "Add employees", act("employees"), "outline")}
          {action([...EDITABLE, "approved"].includes(run.status) && can("Create Payroll", "Approve Payroll"), "Cancel payroll", () => setDialog("cancel"), "destructive")}
          {action(true, "Excel", () => api.exportPayroll(id, "xlsx"), "outline")}
          {action(true, "CSV", () => api.exportPayroll(id, "csv"), "outline")}
          {action(true, "PDF", () => api.exportPayroll(id, "pdf"), "outline")}
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-5">
        <Stat title="Employees" value={run.employee_count} />
        <Stat title={`Earnings (${run.currency})`} value={money(run.total_earnings)} />
        <Stat title="Deductions" value={money(run.total_deductions)} />
        <Stat title="Net" value={money(run.total_net)} />
        <Stat title="Paid" value={money(run.total_paid)} />
      </div>
      <p className="text-sm text-muted-foreground">
        Prepared by {personName(run.PreparedBy)}
        {run.ReviewedBy ? ` · reviewed by ${personName(run.ReviewedBy)}` : ""}
        {run.ApprovedBy ? ` · approved by ${personName(run.ApprovedBy)}` : ""}
        {run.FinalizedBy ? ` · finalised by ${personName(run.FinalizedBy)}` : ""}
        {run.contains_estimates ? " · contains estimated figures" : ""}
        {run.cancel_reason ? ` · cancelled: ${run.cancel_reason}` : ""}
      </p>
      <HrTable
        columns={[
          { key: "employee_code", header: "Code" },
          { key: "employee_name", header: "Employee" },
          { key: "department_name", header: "Department" },
          { key: "earnings", header: "Earnings", text: (r) => money(r.total_earnings) },
          { key: "deductions", header: "Deductions", text: (r) => money(r.total_deductions) },
          { key: "net", header: "Net", text: (r) => money(r.net_salary) },
          { key: "paid", header: "Paid", text: (r) => money(r.paid_amount) },
          { key: "payment_status", header: "Payment", text: (r) => label(r.payment_status), render: (r) => <StatusBadge status={r.payment_status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setItemId(r.id)}>
                  Review
                </Button>
                {editable && can("Create Payroll") ? (
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Remove ${r.employee_name}?`, action: "Remove" })) && api.removeItem(id, r.id)}>
                    Remove
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={run.items}
        pageSize={30}
        title={`Payroll ${run.reference}`}
      />
      {itemId && run.items.some((i) => i.id === itemId) ? <ItemPanel run={run} itemId={itemId} onClose={() => setItemId(null)} /> : null}

      <FormDialog
        open={dialog === "return" || dialog === "cancel"}
        onClose={() => setDialog(null)}
        title={dialog === "cancel" ? "Cancel payroll" : "Return for changes"}
        submitLabel="Confirm"
        fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
        onSubmit={(values) => api.runStep(id, dialog, values)}
      />
      <FormDialog
        open={dialog === "pay"}
        onClose={() => setDialog(null)}
        title="Record salary payment"
        description="Records payments already made by bank, mobile money or cash. No money is transferred by this action."
        initial={{ item_ids: unpaid.map((i) => i.id) }}
        fields={[
          { name: "reference", label: "Payment reference", required: true },
          { name: "paid_at", label: "Payment date", type: "date", default: todayStr() },
          { name: "item_ids", label: "Employees (remaining net pay)", type: "checks", options: unpaid.map((i) => ({ value: i.id, label: `${i.employee_name} – ${money(i.net_salary - i.paid_amount)}` })) },
        ]}
        onSubmit={(values) => api.recordPayment(id, values)}
      />
    </HrPage>
  );
}
