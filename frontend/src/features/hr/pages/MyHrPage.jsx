import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { ContentPanel } from "@/components/common/ContentPanel";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmployeePhoto } from "../components/EmployeePhoto";
import { FormDialog } from "../components/HrForm";
import { Details, HrPage, HrTable } from "../components/HrUi";
import { loanFields } from "../components/loanFields";
import { day, label, money, options, personName, todayStr } from "../lib/format";
import { useHrAction, useHrDownload, useHrQuery } from "../lib/useHr";

const statusColumn = { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> };

function Profile({ data }) {
  const { employee } = data;
  const [editing, setEditing] = useState(false);
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-3">
      <EmployeePhoto url="/me/photo" hasPhoto={employee.has_photo} version={employee.updatedAt} name={personName(employee)} />
      <ContentPanel title="My profile">
        <Details
          items={[
            ["Employee code", employee.code],
            ["Name", personName(employee)],
            ["Status", label(employee.status)],
            ["Department", employee.Department?.name],
            ["Position", employee.Position?.title],
            ["Reporting manager", employee.Manager ? personName(employee.Manager) : null],
            ["Hire date", day(employee.join_date)],
            ["Phone", employee.phone],
            ["Alternative phone", employee.alt_phone],
            ["Email", employee.email],
            ["City", employee.city],
            ["Address", employee.address],
            ["Emergency contact", employee.emergency_contact_name],
            ["Relationship", employee.emergency_contact_relationship],
            ["Emergency phone", employee.emergency_contact_phone],
            ...(data.settings.canViewSalary ? [["Basic salary", money(employee.basic_salary, employee.salary_currency)]] : []),
          ]}
        />
      </ContentPanel>
      <Button className="self-end" onClick={() => setEditing(true)}>
        Update my contact details
      </Button>
      <FormDialog
        open={editing}
        onClose={() => setEditing(false)}
        title="Update contact details"
        description="Employment and salary information is maintained by HR."
        initial={employee}
        fields={[
          { name: "phone", label: "Primary phone" },
          { name: "alt_phone", label: "Alternative phone" },
          { name: "email", label: "Email", type: "email" },
          { name: "city", label: "City" },
          { name: "address", label: "Address", type: "textarea" },
          { name: "emergency_contact_name", label: "Emergency contact name" },
          { name: "emergency_contact_relationship", label: "Relationship" },
          { name: "emergency_contact_phone", label: "Emergency contact phone" },
        ]}
        onSubmit={(values) => run("/me", values, "PUT")}
      />
    </div>
  );
}

function Attendance({ data: me }) {
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const { data, loading, error } = useHrQuery("/me/attendance", { month });
  const [correcting, setCorrecting] = useState(false);
  const [run, busy] = useHrAction();
  const today = me.today;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="month" aria-label="Month" className="w-44" value={month} onChange={(e) => setMonth(e.target.value)} />
        <span className="text-sm text-muted-foreground">
          Today: {today?.check_in ? `in ${today.check_in}` : "not checked in"}
          {today?.check_out ? `, out ${today.check_out}` : ""}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {me.settings.canCheckIn ? (
            <>
              <Button disabled={busy || Boolean(today?.check_in)} onClick={() => run("/me/check-in")}>
                Check in
              </Button>
              <Button variant="outline" disabled={busy || !today?.check_in || Boolean(today?.check_out)} onClick={() => run("/me/check-out")}>
                Check out
              </Button>
            </>
          ) : null}
          <Button variant="outline" onClick={() => setCorrecting(true)}>
            Request a correction
          </Button>
        </div>
      </div>
      <HrTable
        columns={[
          { key: "date", header: "Date", text: (r) => day(r.date) },
          { key: "check_in", header: "In" },
          { key: "check_out", header: "Out" },
          { key: "hours", header: "Hours", text: (r) => (r.worked_minutes ? (r.worked_minutes / 60).toFixed(2) : "—") },
          statusColumn,
        ]}
        rows={data?.records}
        loading={loading}
        error={error}
        empty="No attendance for this month."
        title="My attendance"
      />
      {data?.corrections?.length ? (
        <HrTable
          columns={[
            { key: "date", header: "Correction for", text: (r) => day(r.date) },
            { key: "requested", header: "Requested", text: (r) => [r.requested_check_in, r.requested_check_out, r.requested_status && label(r.requested_status)].filter(Boolean).join(" · ") },
            { key: "reason", header: "Reason" },
            statusColumn,
            { key: "review_notes", header: "Reviewer notes" },
            {
              key: "actions",
              header: "",
              render: (r) =>
                r.status === "pending" ? (
                  <Button variant="destructive" size="sm" onClick={() => run(`/me/corrections/${r.id}/cancel`)}>
                    Cancel
                  </Button>
                ) : null,
            },
          ]}
          rows={data.corrections}
          title="My correction requests"
        />
      ) : null}
      <FormDialog
        open={correcting}
        onClose={() => setCorrecting(false)}
        title="Attendance correction"
        fields={[
          { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
          { name: "status", label: "Correct status", type: "select", options: options(["present", "late", "half_day", "off_day"]) },
          { name: "check_in", label: "Correct check-in", type: "time" },
          { name: "check_out", label: "Correct check-out", type: "time" },
          { name: "reason", label: "Reason", type: "textarea", required: true },
        ]}
        onSubmit={(values) => run("/me/corrections", values)}
      />
    </div>
  );
}

function Leave() {
  const { data, loading, error } = useHrQuery("/me/leave");
  const [dialog, setDialog] = useState(null);
  const [run] = useHrAction();
  const documentField = { name: "document", label: "Supporting document", type: "file", accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx" };

  return (
    <div className="flex flex-col gap-3">
      <Button className="self-end" onClick={() => setDialog({ type: "add" })}>
        <PlusIcon /> Request leave
      </Button>
      <HrTable
        columns={[
          { key: "leave_type", header: "Leave type" },
          { key: "entitled", header: "Entitled" },
          { key: "accrued", header: "Accrued" },
          { key: "carried_forward", header: "Carried" },
          { key: "used", header: "Used" },
          { key: "pending", header: "Pending" },
          { key: "remaining", header: "Remaining" },
        ]}
        rows={data?.balances}
        loading={loading}
        error={error}
        searchable={false}
        empty="No leave balances."
        title="My leave balances"
      />
      <HrTable
        columns={[
          { key: "type", header: "Type", text: (r) => r.LeaveType?.name },
          { key: "start", header: "From", text: (r) => day(r.start_date) },
          { key: "end", header: "To", text: (r) => day(r.end_date) },
          { key: "days", header: "Days", text: (r) => Number(r.days) },
          statusColumn,
          { key: "decision_notes", header: "Notes" },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                {r.status === "info_requested" ? (
                  <Button size="sm" onClick={() => setDialog({ type: "respond", request: r })}>
                    Respond
                  </Button>
                ) : null}
                {["pending", "info_requested", "approved"].includes(r.status) ? (
                  <Button variant="destructive" size="sm" onClick={() => window.confirm("Cancel this leave request?") && run(`/me/leave/${r.id}/cancel`)}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={data?.requests}
        loading={loading}
        error={error}
        empty="No leave requests yet."
        title="My leave requests"
      />
      <FormDialog
        open={dialog?.type === "add"}
        onClose={() => setDialog(null)}
        title="Request leave"
        submitLabel="Submit"
        fields={[
          { name: "leave_type_id", label: "Leave type", type: "select", required: true, full: true, options: (data?.types || []).map((t) => ({ value: t.id, label: t.name })) },
          { name: "start_date", label: "From", type: "date", required: true },
          { name: "end_date", label: "To", type: "date", required: true },
          { name: "reason", label: "Reason", type: "textarea" },
          documentField,
        ]}
        onSubmit={(values) => run("/me/leave", values)}
      />
      <FormDialog
        open={dialog?.type === "respond"}
        onClose={() => setDialog(null)}
        title="More information requested"
        description={dialog?.request?.decision_notes}
        submitLabel="Send"
        fields={[{ name: "response", label: "Your response", type: "textarea", required: true }, documentField]}
        onSubmit={(values) => run(`/me/leave/${dialog.request.id}/respond`, values)}
      />
    </div>
  );
}

function Payslips() {
  const { data, loading, error } = useHrQuery("/me/payslips");
  const download = useHrDownload();
  return (
    <HrTable
      columns={[
        { key: "payslip_number", header: "Payslip" },
        { key: "period", header: "Period", text: (r) => `${day(r.Run?.start_date)} – ${day(r.Run?.end_date)}` },
        { key: "net", header: "Net salary", text: (r) => money(r.net_salary, r.currency) },
        { key: "payment_status", header: "Payment", text: (r) => label(r.payment_status), render: (r) => <StatusBadge status={r.payment_status} /> },
        {
          key: "actions",
          header: "",
          render: (r) => (
            <Button variant="outline" size="sm" onClick={() => download(`/payslips/${r.id}/pdf`)}>
              Download PDF
            </Button>
          ),
        },
      ]}
      rows={data}
      loading={loading}
      error={error}
      empty="No payslips yet."
      title="My payslips"
    />
  );
}

function Loans() {
  const { data, loading, error } = useHrQuery("/me/loans");
  const [adding, setAdding] = useState(false);
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-3">
      <Button className="self-end" onClick={() => setAdding(true)}>
        <PlusIcon /> Apply for a loan or advance
      </Button>
      <HrTable
        columns={[
          { key: "type", header: "Type", text: (r) => label(r.type) },
          { key: "amount", header: "Amount", text: (r) => money(r.amount, r.currency) },
          { key: "installment", header: "Installment", text: (r) => money(r.installment_amount) },
          { key: "outstanding", header: "Outstanding", text: (r) => money(r.outstanding_balance) },
          { key: "repaid", header: "Repayments", text: (r) => r.Repayments?.length || 0 },
          statusColumn,
          {
            key: "actions",
            header: "",
            render: (r) =>
              r.status === "pending" ? (
                <Button variant="destructive" size="sm" onClick={() => window.confirm("Cancel this application?") && run(`/me/loans/${r.id}/cancel`)}>
                  Cancel
                </Button>
              ) : null,
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No applications yet."
        title="My loans"
      />
      <FormDialog open={adding} onClose={() => setAdding(false)} title="Apply for a loan or advance" submitLabel="Submit" fields={loanFields} onSubmit={(values) => run("/me/loans", values)} />
    </div>
  );
}

function Documents() {
  const { data, loading, error } = useHrQuery("/me/documents");
  const download = useHrDownload();
  return (
    <HrTable
      columns={[
        { key: "title", header: "Document" },
        { key: "document_type", header: "Type", text: (r) => label(r.document_type) },
        { key: "issue_date", header: "Issued", text: (r) => day(r.issue_date) },
        { key: "expiry_date", header: "Expires", text: (r) => day(r.expiry_date) },
        {
          key: "actions",
          header: "",
          render: (r) => (
            <Button variant="outline" size="sm" onClick={() => download(`/me/documents/${r.id}/download`, r.original_name)}>
              Download
            </Button>
          ),
        },
      ]}
      rows={data}
      loading={loading}
      error={error}
      empty="No documents shared with you."
      title="My documents"
    />
  );
}

function Onboarding() {
  const { data, loading, error } = useHrQuery("/me/onboarding");
  return (
    <HrTable
      columns={[
        { key: "title", header: "Task" },
        { key: "due_date", header: "Due", text: (r) => day(r.due_date) },
        statusColumn,
      ]}
      rows={data}
      loading={loading}
      error={error}
      empty="No onboarding tasks."
      title="My onboarding"
    />
  );
}

const TABS = [
  ["profile", "Profile", Profile],
  ["attendance", "Attendance", Attendance],
  ["leave", "Leave", Leave],
  ["payslips", "Payslips", Payslips],
  ["loans", "Loans", Loans],
  ["documents", "Documents", Documents],
  ["onboarding", "Onboarding", Onboarding],
];

export default function MyHrPage() {
  const [params, setParams] = useSearchParams();
  const { data, loading, error } = useHrQuery("/me");
  const tab = TABS.some(([key]) => key === params.get("tab")) ? params.get("tab") : "profile";

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorAlert title="My HR" description={error || "Could not load your record"} />;

  return (
    <HrPage title="My HR" description="Your own employee record, attendance, leave and payslips.">
      <Tabs value={tab} onValueChange={(next) => setParams({ tab: next }, { replace: true })}>
        <TabsList className="max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto">
          {TABS.map(([key, title]) => (
            <TabsTrigger key={key} value={key}>
              {title}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(([key, , Section]) => (
          <TabsContent key={key} value={key} className="pt-2">
            {tab === key ? <Section data={data} /> : null}
          </TabsContent>
        ))}
      </Tabs>
    </HrPage>
  );
}
