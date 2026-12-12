import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { loanFields } from "../components/loanFields";
import { day, employeeOptions, label, money, options, personName, todayStr } from "../lib/format";
import { useHrAction, useHrQuery } from "../lib/useHr";

export default function LoansPage() {
  const [filters, setFilters] = useState({ status: "", page: 1 });
  const { data, loading, error } = useHrQuery("/loans", { ...filters, limit: 50 });
  const { data: lookups } = useHrQuery("/lookups");
  const [dialog, setDialog] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const history = useHrQuery(`/loans/${historyId}`, undefined, { skip: !historyId });
  const [run] = useHrAction();
  const loan = dialog?.loan;
  const action = (type, row, name, variant = "outline") => (
    <Button variant={variant} size="sm" onClick={() => setDialog({ type, loan: row })}>
      {name}
    </Button>
  );

  return (
    <HrPage
      title="Loans & advances"
      description="Installments of disbursed loans are deducted automatically by payroll."
      actions={
        <Button onClick={() => setDialog({ type: "add" })}>
          <PlusIcon /> Record application
        </Button>
      }
    >
      <div>
        <Filter label="statuses" value={filters.status} onChange={(status) => setFilters({ status, page: 1 })} options={options(lookups?.enums?.loanStatuses)} />
      </div>
      <HrTable
        columns={[
          { key: "employee", header: "Employee", text: (r) => personName(r.Employee) },
          { key: "type", header: "Type", text: (r) => label(r.type) },
          { key: "amount", header: "Amount", text: (r) => money(r.amount, r.currency) },
          { key: "installment", header: "Installment", text: (r) => money(r.installment_amount) },
          { key: "outstanding", header: "Outstanding", text: (r) => money(r.outstanding_balance) },
          { key: "request_date", header: "Requested", text: (r) => day(r.request_date) },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                {r.status === "pending" ? action("decide", r, "Review", "default") : null}
                {r.status === "approved" ? action("disburse", r, "Disburse", "default") : null}
                {r.status === "disbursed" ? action("repay", r, "Repayment") : null}
                {["pending", "approved"].includes(r.status) ? (
                  <Button variant="destructive" size="sm" onClick={() => window.confirm("Cancel this application?") && run(`/loans/${r.id}/cancel`)}>
                    Cancel
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" onClick={() => setHistoryId(r.id)}>
                  History
                </Button>
              </div>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        pageSize={50}
        empty="No loan or advance applications."
        title="Loans"
      />
      <Pager meta={data?.meta} onPage={(page) => setFilters((f) => ({ ...f, page }))} />
      {historyId ? (
        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Repayment history · {personName(history.data?.Employee)} · {history.data?.reason}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setHistoryId(null)}>
              Close
            </Button>
          </div>
          <HrTable
            columns={[
              { key: "date", header: "Date", text: (r) => day(r.date) },
              { key: "amount", header: "Amount", text: (r) => money(r.amount) },
              { key: "source", header: "Source", text: (r) => label(r.source) },
              { key: "reference", header: "Reference" },
            ]}
            rows={history.data?.repayments}
            loading={history.loading}
            error={history.error}
            searchable={false}
            empty="No repayments yet."
          />
        </div>
      ) : null}

      <FormDialog
        open={dialog?.type === "add"}
        onClose={() => setDialog(null)}
        title="Record application"
        fields={[{ name: "employee_id", label: "Employee", type: "select", required: true, full: true, options: employeeOptions(lookups?.employees) }, ...loanFields]}
        onSubmit={(values) => run("/loans", values)}
      />
      <FormDialog
        open={dialog?.type === "decide"}
        onClose={() => setDialog(null)}
        title="Review application"
        description={loan ? `${personName(loan.Employee)} · ${money(loan.amount, loan.currency)} over ${loan.repayment_months} month(s): ${loan.reason}` : ""}
        fields={[
          { name: "decision", label: "Decision", type: "select", required: true, options: options(["approve", "reject"]) },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/loans/${loan.id}/decision`, values)}
      />
      <FormDialog
        open={dialog?.type === "disburse"}
        onClose={() => setDialog(null)}
        title="Record disbursement"
        fields={[
          { name: "method", label: "Method", type: "select", required: true, options: options(lookups?.enums?.paymentMethods) },
          { name: "reference", label: "Reference", required: true },
          { name: "repayment_start_date", label: "Start deductions from", type: "date" },
        ]}
        onSubmit={(values) => run(`/loans/${loan.id}/disburse`, values)}
      />
      <FormDialog
        open={dialog?.type === "repay"}
        onClose={() => setDialog(null)}
        title="Record repayment outside payroll"
        description={loan ? `Outstanding: ${money(loan.outstanding_balance, loan.currency)}` : ""}
        fields={[
          { name: "amount", label: "Amount", type: "number", required: true },
          { name: "date", label: "Date", type: "date", default: todayStr() },
          { name: "reference", label: "Reference", required: true },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/loans/${loan.id}/repayments`, values)}
      />
    </HrPage>
  );
}
