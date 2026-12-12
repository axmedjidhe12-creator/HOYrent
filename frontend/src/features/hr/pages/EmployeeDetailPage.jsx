import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ContentPanel } from "@/components/common/ContentPanel";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "../components/HrForm";
import { Details, HrPage, HrTable } from "../components/HrUi";
import { SalaryPanel } from "../components/SalaryPanel";
import { EmployeePhoto } from "../components/EmployeePhoto";
import { employeeFields } from "../components/employeeFields";
import { day, label, money, options, personName, todayStr } from "../lib/format";
import { useCan, useHrAction, useHrDownload, useHrQuery } from "../lib/useHr";

function AttendanceTab({ id }) {
  const { data, loading, error } = useHrQuery("/attendance", { employee_id: id, limit: 200 });
  return (
    <HrTable
      columns={[
        { key: "date", header: "Date", text: (r) => day(r.date) },
        { key: "check_in", header: "In" },
        { key: "check_out", header: "Out" },
        { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
        { key: "notes", header: "Notes" },
      ]}
      rows={data?.data}
      loading={loading}
      error={error}
      title="Attendance history"
    />
  );
}

function LeaveTab({ id }) {
  const { data, loading, error } = useHrQuery("/leave/requests", { employee_id: id, limit: 200 });
  return (
    <HrTable
      columns={[
        { key: "type", header: "Type", text: (r) => r.LeaveType?.name },
        { key: "start", header: "From", text: (r) => day(r.start_date) },
        { key: "end", header: "To", text: (r) => day(r.end_date) },
        { key: "days", header: "Days", text: (r) => Number(r.days) },
        { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
      ]}
      rows={data?.data}
      loading={loading}
      error={error}
      title="Leave history"
    />
  );
}

function PayrollTab({ id }) {
  const { data, loading, error } = useHrQuery("/payslips", { employee_id: id, limit: 200 });
  const download = useHrDownload();
  return (
    <HrTable
      columns={[
        { key: "number", header: "Payslip", text: (r) => r.payslip_number },
        { key: "period", header: "Period", text: (r) => `${day(r.Run?.start_date)} – ${day(r.Run?.end_date)}` },
        { key: "net", header: "Net salary", text: (r) => money(r.net_salary, r.currency) },
        { key: "payment_status", header: "Payment", text: (r) => label(r.payment_status), render: (r) => <StatusBadge status={r.payment_status} /> },
        { key: "actions", header: "", render: (r) => <Button variant="outline" size="sm" onClick={() => download(`/payslips/${r.id}/pdf`)}>PDF</Button> },
      ]}
      rows={data?.data}
      loading={loading}
      error={error}
      title="Payroll history"
    />
  );
}

function DocumentsTab({ id, types }) {
  const { data, loading, error } = useHrQuery(`/employees/${id}/documents`);
  const [adding, setAdding] = useState(false);
  const [run] = useHrAction();
  const download = useHrDownload();
  return (
    <div className="flex flex-col gap-3">
      <Button className="self-end" onClick={() => setAdding(true)}>
        Upload document
      </Button>
      <HrTable
        columns={[
          { key: "title", header: "Title" },
          { key: "type", header: "Type", text: (r) => label(r.document_type) },
          { key: "issue", header: "Issued", text: (r) => day(r.issue_date) },
          { key: "expiry", header: "Expires", text: (r) => day(r.expiry_date) },
          { key: "uploaded", header: "Uploaded", text: (r) => day(r.createdAt) },
          { key: "visible", header: "Employee can see", text: (r) => (r.visible_to_employee ? "Yes" : "No") },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => download(`/employees/documents/${r.id}/download`)}>
                  Download
                </Button>
                <Button variant="destructive" size="sm" onClick={() => window.confirm(`Remove “${r.title}”?`) && run(`/employees/documents/${r.id}`, undefined, "DELETE")}>
                  Remove
                </Button>
              </div>
            ),
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No documents uploaded."
        title="Documents"
      />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Upload document"
        fields={[
          { name: "document_type", label: "Document type", type: "select", required: true, options: options(types) },
          { name: "title", label: "Title", required: true },
          { name: "issue_date", label: "Issue date", type: "date" },
          { name: "expiry_date", label: "Expiry date", type: "date" },
          { name: "file", label: "File (PDF, image or Word, max 10 MB)", type: "file", required: true, full: true, accept: ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" },
          { name: "visible_to_employee", label: "Visible to the employee", type: "checkbox", default: true },
        ]}
        onSubmit={(values) => run(`/employees/${id}/documents`, values)}
      />
    </div>
  );
}

function HistoryTab({ id }) {
  const { data, loading, error } = useHrQuery(`/employees/${id}/history`);
  return (
    <div className="flex flex-col gap-4">
      <ContentPanel title="Employment history">
        <HrTable
          columns={[
            { key: "date", header: "Effective", text: (r) => day(r.effective_date || r.createdAt) },
            { key: "change", header: "Change", text: (r) => label(r.change_type) },
            { key: "from", header: "From", text: (r) => label(r.from_value) },
            { key: "to", header: "To", text: (r) => label(r.to_value) },
            { key: "notes", header: "Notes" },
            { key: "by", header: "By", text: (r) => personName(r.Actor) },
          ]}
          rows={data?.history}
          loading={loading}
          error={error}
          title="Employment history"
        />
      </ContentPanel>
      {data?.audit?.length ? (
        <ContentPanel title="Audit trail">
          <HrTable
            columns={[
              { key: "when", header: "When", text: (r) => new Date(r.createdAt).toLocaleString() },
              { key: "entity", header: "Area", text: (r) => label(r.entity) },
              { key: "action", header: "Action", text: (r) => label(r.action) },
              { key: "summary", header: "Summary" },
              { key: "by", header: "By", text: (r) => personName(r.Actor) },
            ]}
            rows={data.audit}
            title="Audit trail"
          />
        </ContentPanel>
      ) : null}
    </div>
  );
}

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const can = useCan();
  const { data: employee, loading, error } = useHrQuery(`/employees/${id}`);
  const { data: lookups } = useHrQuery("/lookups");
  const [dialog, setDialog] = useState(null);
  const { data: users } = useHrQuery("/lookups/linkable-users", undefined, { skip: dialog !== "link" });
  const [run] = useHrAction();
  const close = () => setDialog(null);

  if (loading) return <Spinner />;
  if (error || !employee) return <ErrorAlert description={error || "Employee not found"} />;
  const rights = employee.permissions || {};
  const emergency = [employee.emergency_contact_name, employee.emergency_contact_relationship, employee.emergency_contact_phone].filter(Boolean).join(" · ");

  const tabs = [
    ["profile", "Profile", true],
    ["attendance", "Attendance", can("View Attendance", "Manage Attendance", "Manage Team")],
    ["leave", "Leave", can("View Leave", "Approve Leave", "Manage Team")],
    ["salary", "Salary", rights.canViewSalary],
    ["payroll", "Payroll", rights.canViewPayroll],
    ["documents", "Documents", rights.canManageDocuments],
    ["history", "History", true],
  ].filter((t) => t[2]);

  return (
    <HrPage
      title={personName(employee)}
      description={`${employee.code} · ${employee.Position?.title || "No position"} · ${employee.Department?.name || "No department"}`}
      actions={
        <>
          <StatusBadge status={employee.isRecordArchived ? "archived" : employee.status} />
          <Button variant="outline" onClick={() => navigate("/hr/employees")}>
            Back
          </Button>
          {rights.canEdit && !employee.isRecordArchived ? (
            <>
              <Button onClick={() => setDialog("edit")}>Edit</Button>
              <Button variant="outline" onClick={() => setDialog("status")}>
                Change status
              </Button>
              <Button variant="outline" onClick={() => setDialog("link")}>
                Login account
              </Button>
            </>
          ) : null}
          {rights.canArchive ? (
            employee.isRecordArchived ? (
              <Button variant="outline" onClick={() => run(`/employees/${id}/restore`)}>
                Restore
              </Button>
            ) : (
              <Button variant="destructive" onClick={() => setDialog("archive")}>
                Archive
              </Button>
            )
          ) : null}
        </>
      }
    >
      <Tabs defaultValue="profile">
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          {tabs.map(([value, name]) => (
            <TabsTrigger key={value} value={value}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="profile" className="flex flex-col gap-4 pt-2">
          <div className="flex items-center gap-4">
            <EmployeePhoto url={`/employees/${id}/photo`} hasPhoto={employee.has_photo} version={employee.updatedAt} name={personName(employee)} />
            {rights.canEdit && !employee.isRecordArchived ? (
              <Button variant="outline" size="sm" onClick={() => setDialog("photo")}>
                {employee.has_photo ? "Change photograph" : "Add photograph"}
              </Button>
            ) : null}
          </div>
          <ContentPanel title="Employment">
            <Details
              items={[
                ["Employment type", label(employee.employee_type)],
                ["Hire date", day(employee.join_date)],
                ["Reporting manager", employee.Manager ? personName(employee.Manager) : null],
                ["Work location", employee.work_location],
                ["Schedule", employee.Schedule?.name || "Company default"],
                ["Contract", employee.contract_end_date ? `${day(employee.contract_start_date)} – ${day(employee.contract_end_date)}` : null],
                ["Probation ends", employee.probation_end_date],
                ["Separation date", employee.separation_date],
                ["Direct reports", employee.direct_reports],
                ["Login account", employee.linked_user ? `${employee.linked_user.username} (${employee.linked_user.role || "no role"})` : "Not linked"],
              ]}
            />
          </ContentPanel>
          <ContentPanel title="Personal and contact">
            <Details
              items={[
                ["Gender", employee.gender],
                ["Date of birth", employee.date_of_birth],
                ["Marital status", employee.marital_status ? label(employee.marital_status) : null],
                ["National ID", employee.national_id],
                ["Passport", employee.passport_number],
                ["Phone", employee.phone],
                ["Alternative phone", employee.alt_phone],
                ["Email", employee.email],
                ["Address", [employee.address, employee.city].filter(Boolean).join(", ")],
                ["Emergency contact", emergency],
                ["Skills", employee.skills],
              ]}
            />
          </ContentPanel>
          {!employee.salary_restricted ? (
            <ContentPanel title="Financial and payment (restricted)">
              <Details
                items={[
                  ["Basic salary", money(employee.basic_salary, employee.salary_currency)],
                  ["Payment method", employee.payment_method ? label(employee.payment_method) : null],
                  ["Bank", employee.bank],
                  ["Account holder", employee.account_holder_name],
                  ["Account number", employee.account_number],
                  ["Mobile money", employee.wallet_number],
                ]}
              />
            </ContentPanel>
          ) : null}
        </TabsContent>
        <TabsContent value="attendance" className="pt-2"><AttendanceTab id={id} /></TabsContent>
        <TabsContent value="leave" className="pt-2"><LeaveTab id={id} /></TabsContent>
        <TabsContent value="salary" className="pt-2"><SalaryPanel employeeId={id} /></TabsContent>
        <TabsContent value="payroll" className="pt-2"><PayrollTab id={id} /></TabsContent>
        <TabsContent value="documents" className="pt-2"><DocumentsTab id={id} types={lookups?.enums?.documentTypes} /></TabsContent>
        <TabsContent value="history" className="pt-2"><HistoryTab id={id} /></TabsContent>
      </Tabs>

      <FormDialog
        open={dialog === "photo"}
        onClose={close}
        title="Profile photograph"
        submitLabel="Upload"
        fields={[{ name: "photo", label: "Image (JPG, PNG or WEBP)", type: "file", accept: ".jpg,.jpeg,.png,.webp", required: true, full: true }]}
        onSubmit={(values) => run(`/employees/${id}/photo`, values)}
      />
      <FormDialog
        open={dialog === "edit"}
        onClose={close}
        title="Edit employee"
        size="sm:max-w-3xl"
        initial={{ ...employee, effective_date: todayStr() }}
        fields={employeeFields({ lookups, isEdit: true, employeeId: employee.id, canSalary: rights.canManageSalary })}
        onSubmit={(values) => run(`/employees/${id}`, values, "PUT")}
      />
      <FormDialog
        open={dialog === "status"}
        onClose={close}
        title="Change employment status"
        initial={{ status: employee.status }}
        fields={[
          { name: "status", label: "Status", type: "select", required: true, options: options(lookups?.enums?.employmentStatuses) },
          { name: "effective_date", label: "Effective date", type: "date", default: todayStr() },
          { name: "reason", label: "Reason", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/employees/${id}/status`, values)}
      />
      <FormDialog
        open={dialog === "link"}
        onClose={close}
        title="Login account"
        description={employee.linked_user ? `Currently linked to ${employee.linked_user.username}. Choose another account, or save empty to unlink.` : "Link an existing user account so the employee can use self-service."}
        fields={[
          { name: "user_id", label: "User account", type: "select", full: true, placeholder: "No account", options: (users || []).map((u) => ({ value: u.id, label: `${u.first_name || ""} ${u.last_name || ""} (${u.username})` })) },
        ]}
        onSubmit={(values) => run(`/employees/${id}/link-user`, values)}
      />
      <FormDialog
        open={dialog === "archive"}
        onClose={close}
        title="Archive employee"
        description="The record and all history are kept; the employee is excluded from current lists and payroll."
        submitLabel="Archive"
        fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
        onSubmit={(values) => run(`/employees/${id}/archive`, values)}
      />
    </HrPage>
  );
}
