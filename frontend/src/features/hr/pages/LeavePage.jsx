import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { day, departmentOptions, employeeOptions, label, options, personName } from "../lib/format";
import { useCan, useHrAction, useHrDownload, useHrQuery } from "../lib/useHr";

function Requests({ lookups, approve }) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ status: params.get("status") || "", leave_type_id: "", department_id: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useHrQuery("/leave/requests", { ...filters, limit: 100 });
  const [dialog, setDialog] = useState(params.get("new") === "1" ? { type: "add" } : null);
  const [run] = useHrAction();
  const download = useHrDownload();
  const types = (lookups?.leaveTypes || []).map((t) => ({ value: t.id, label: t.name }));
  const current = dialog?.request;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(lookups?.enums?.leaveStatuses)} />
        <Filter label="leave types" value={filters.leave_type_id} onChange={set("leave_type_id")} options={types} />
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        {approve ? (
          <Button className="ml-auto" onClick={() => setDialog({ type: "add" })}>
            <PlusIcon /> Register leave
          </Button>
        ) : null}
      </div>
      <HrTable
        columns={[
          { key: "employee", header: "Employee", text: (r) => personName(r.Employee) },
          { key: "type", header: "Type", text: (r) => r.LeaveType?.name },
          { key: "start", header: "From", text: (r) => day(r.start_date) },
          { key: "end", header: "To", text: (r) => day(r.end_date) },
          { key: "days", header: "Days", text: (r) => Number(r.days) },
          { key: "reason", header: "Reason" },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          { key: "reviewer", header: "Reviewed by", text: (r) => (r.Reviewer ? personName(r.Reviewer) : "—") },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                {r.document_id ? (
                  <Button variant="outline" size="sm" onClick={() => download(`/leave/requests/${r.id}/document`)}>
                    Document
                  </Button>
                ) : null}
                {approve && ["pending", "info_requested"].includes(r.status) ? (
                  <Button size="sm" onClick={() => setDialog({ type: "decide", request: r })}>
                    Review
                  </Button>
                ) : null}
                {approve && r.status === "approved" ? (
                  <Button variant="outline" size="sm" onClick={() => window.confirm("Cancel this approved leave? The balance will be restored.") && run(`/leave/requests/${r.id}/cancel`)}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        pageSize={50}
        empty="No leave requests."
        title="Leave requests"
      />
      <Pager meta={data?.meta} onPage={set("page")} />
      <FormDialog
        open={dialog?.type === "decide"}
        onClose={() => setDialog(null)}
        title="Review leave request"
        description={current ? `${personName(current.Employee)} · ${current.LeaveType?.name} · ${day(current.start_date)} to ${day(current.end_date)} (${Number(current.days)} days)` : ""}
        fields={[
          { name: "decision", label: "Decision", type: "select", required: true, full: true, options: options(["approve", "reject", "request_info"]) },
          { name: "comments", label: "Comments (required to reject or request information)", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/leave/requests/${current.id}/decision`, values)}
      />
      <FormDialog
        open={dialog?.type === "add"}
        onClose={() => setDialog(null)}
        title="Register leave for an employee"
        fields={[
          { name: "employee_id", label: "Employee", type: "select", required: true, options: employeeOptions(lookups?.employees) },
          { name: "leave_type_id", label: "Leave type", type: "select", required: true, options: types },
          { name: "start_date", label: "Start date", type: "date", required: true },
          { name: "end_date", label: "End date", type: "date", required: true },
          { name: "reason", label: "Reason", type: "textarea" },
          { name: "document", label: "Supporting document", type: "file", full: true },
        ]}
        onSubmit={(values) => run("/leave/requests", values)}
      />
    </div>
  );
}

function Balances({ lookups, configure }) {
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error } = useHrQuery("/leave/balances", { department_id: department, page });
  const [adjust, setAdjust] = useState(null);
  const [history, setHistory] = useState(null);
  const transactions = useHrQuery(`/leave/balances/${history?.id}/transactions`, undefined, { skip: !history });
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Filter label="departments" value={department} onChange={(v) => { setDepartment(v); setPage(1); }} options={departmentOptions(lookups?.departments)} />
        {data?.year ? <span className="self-center text-sm text-muted-foreground">Leave year {data.year}</span> : null}
      </div>
      <HrTable
        columns={[
          { key: "employee_name", header: "Employee" },
          { key: "leave_type", header: "Type" },
          { key: "entitled", header: "Entitled" },
          { key: "accrued", header: "Accrued" },
          { key: "carried_forward", header: "Carried forward" },
          { key: "adjusted", header: "Adjusted" },
          { key: "used", header: "Used" },
          { key: "pending", header: "Pending" },
          { key: "remaining", header: "Remaining" },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setHistory(r)}>
                  History
                </Button>
                {configure ? (
                  <Button variant="outline" size="sm" onClick={() => setAdjust(r)}>
                    Adjust
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        pageSize={50}
        title="Leave balances"
      />
      <Pager meta={data?.meta} onPage={setPage} />
      {history ? (
        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {history.employee_name} · {history.leave_type}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setHistory(null)}>
              Close
            </Button>
          </div>
          <HrTable
            columns={[
              { key: "createdAt", header: "Date", text: (r) => day(r.createdAt) },
              { key: "type", header: "Entry", text: (r) => label(r.type) },
              { key: "days", header: "Days", text: (r) => Number(r.days) },
              { key: "reason", header: "Reason" },
            ]}
            rows={transactions.data}
            loading={transactions.loading}
            error={transactions.error}
            searchable={false}
          />
        </div>
      ) : null}
      <FormDialog
        open={Boolean(adjust)}
        onClose={() => setAdjust(null)}
        title="Adjust balance"
        description={adjust ? `${adjust.employee_name} · ${adjust.leave_type}. Use a negative number to reduce.` : ""}
        fields={[
          { name: "days", label: "Days", type: "number", required: true },
          { name: "reason", label: "Reason", type: "textarea", required: true },
        ]}
        onSubmit={(values) => run("/leave/balances/adjust", { ...values, employee_id: adjust.employee_id, leave_type_id: adjust.leave_type_id, year: adjust.year })}
      />
    </div>
  );
}

function Types({ configure }) {
  const { data, loading, error } = useHrQuery("/leave/types");
  const [editing, setEditing] = useState(null);
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-3">
      {configure ? (
        <Button className="self-end" onClick={() => setEditing({ is_paid: true, tracks_balance: true, is_active: true })}>
          <PlusIcon /> Add leave type
        </Button>
      ) : null}
      <HrTable
        columns={[
          { key: "name", header: "Name" },
          { key: "code", header: "Code" },
          { key: "days", header: "Days per year", text: (r) => Number(r.annual_entitlement_days) },
          { key: "accrual", header: "Accrual", text: (r) => (r.accrual_method === "monthly" ? "Monthly" : "Up front") },
          { key: "paid", header: "Paid", text: (r) => (r.is_paid ? "Yes" : "No") },
          { key: "carry", header: "Carry forward", text: (r) => (r.allow_carry_forward ? `Up to ${Number(r.max_carry_forward_days ?? 0) || "any"}` : "No") },
          { key: "document", header: "Needs document", text: (r) => (r.requires_document ? "Yes" : "No") },
          { key: "active", header: "Active", text: (r) => (r.is_active ? "Yes" : "No") },
          {
            key: "actions",
            header: "",
            render: (r) =>
              configure ? (
                <Button variant="outline" size="sm" onClick={() => setEditing(r)}>
                  Edit
                </Button>
              ) : null,
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        title="Leave types"
      />
      <FormDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit leave type" : "Add leave type"}
        initial={editing}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "code", label: "Code", required: true },
          { name: "annual_entitlement_days", label: "Days per year", type: "number", required: true },
          { name: "accrual_method", label: "Accrual", type: "select", default: "annual", options: [{ value: "annual", label: "All days at the start of the year" }, { value: "monthly", label: "One twelfth each month" }] },
          { name: "max_carry_forward_days", label: "Maximum carry forward", type: "number" },
          { name: "is_paid", label: "Paid leave", type: "checkbox" },
          { name: "tracks_balance", label: "Track balance", type: "checkbox" },
          { name: "allow_carry_forward", label: "Allow carry forward", type: "checkbox" },
          { name: "requires_document", label: "Requires a document", type: "checkbox" },
          { name: "is_active", label: "Active", type: "checkbox" },
          { name: "description", label: "Description", type: "textarea" },
        ]}
        onSubmit={(values) => (editing.id ? run(`/leave/types/${editing.id}`, values, "PUT") : run("/leave/types", values))}
      />
    </div>
  );
}

export default function LeavePage() {
  const can = useCan();
  const approve = can("Approve Leave");
  const configure = can("Manage HR Settings", "Approve Leave");
  const { data: lookups } = useHrQuery("/lookups");
  return (
    <HrPage title="Leave management" description="Requests, balances and leave types.">
      <Tabs defaultValue="requests">
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="requests">Requests</TabsTrigger>
          <TabsTrigger value="balances">Balances</TabsTrigger>
          <TabsTrigger value="types">Leave types</TabsTrigger>
        </TabsList>
        <TabsContent value="requests" className="pt-2"><Requests lookups={lookups} approve={approve} /></TabsContent>
        <TabsContent value="balances" className="pt-2"><Balances lookups={lookups} configure={configure} /></TabsContent>
        <TabsContent value="types" className="pt-2"><Types configure={configure} /></TabsContent>
      </Tabs>
    </HrPage>
  );
}
