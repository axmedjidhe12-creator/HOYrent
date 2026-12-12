import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { day, departmentOptions, employeeOptions, label, options, personName, todayStr } from "../lib/format";
import { useCan, useHrAction, useHrDownload, useHrQuery } from "../lib/useHr";

const VACANCY_STATUSES = ["draft", "open", "closed", "filled"];

const vacancyFields = (lookups) => [
  { name: "title", label: "Job title", required: true, full: true },
  { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
  { name: "position_id", label: "Position", type: "select", options: (lookups?.positions || []).map((p) => ({ value: p.id, label: p.title })) },
  { name: "employment_type", label: "Employment type", type: "select", options: options(lookups?.enums?.employmentTypes) },
  { name: "openings", label: "Openings", type: "number", step: "1", default: 1 },
  { name: "deadline", label: "Application deadline", type: "date" },
  { name: "status", label: "Status", type: "select", required: true, default: "open", options: options(VACANCY_STATUSES) },
  { name: "description", label: "Description", type: "textarea" },
  { name: "requirements", label: "Requirements", type: "textarea" },
];

function Candidates({ vacancy, lookups, onBack }) {
  const can = useCan();
  const navigate = useNavigate();
  const { data, loading, error } = useHrQuery(`/recruitment/vacancies/${vacancy.id}/applications`);
  const [dialog, setDialog] = useState(null);
  const [run] = useHrAction();
  const download = useHrDownload();
  const candidate = dialog?.candidate;
  const name = candidate ? `${candidate.first_name} ${candidate.last_name}` : "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{vacancy.title}: candidates</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onBack}>
            Back to vacancies
          </Button>
          {vacancy.status === "open" ? (
            <Button onClick={() => setDialog({ type: "add" })}>
              <PlusIcon /> Add candidate
            </Button>
          ) : null}
        </div>
      </div>
      <HrTable
        columns={[
          { key: "name", header: "Candidate", text: (r) => `${r.first_name} ${r.last_name}` },
          { key: "email", header: "Email" },
          { key: "phone", header: "Phone" },
          { key: "interview_at", header: "Interview", text: (r) => (r.interview_at ? new Date(r.interview_at).toLocaleString() : "—") },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                {r.status !== "hired" ? (
                  <Button variant="outline" size="sm" onClick={() => setDialog({ type: "update", candidate: r })}>
                    Update
                  </Button>
                ) : null}
                {r.has_cv ? (
                  <Button variant="outline" size="sm" onClick={() => download(`/recruitment/applications/${r.id}/cv`)}>
                    CV
                  </Button>
                ) : null}
                {!["hired", "rejected", "withdrawn"].includes(r.status) && can("Add Employees") ? (
                  <Button size="sm" onClick={() => setDialog({ type: "hire", candidate: r })}>
                    Hire
                  </Button>
                ) : null}
                {r.status === "hired" && r.employee_id ? (
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/hr/employees/${r.employee_id}`)}>
                    Employee
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No candidates yet."
        title={`Candidates – ${vacancy.title}`}
      />

      <FormDialog
        open={dialog?.type === "add"}
        onClose={() => setDialog(null)}
        title="Add candidate"
        fields={[
          { name: "first_name", label: "First name", required: true },
          { name: "last_name", label: "Last name", required: true },
          { name: "email", label: "Email", type: "email" },
          { name: "phone", label: "Phone" },
          { name: "source", label: "Source" },
          { name: "cv", label: "CV (PDF, image or Word)", type: "file", accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx" },
          { name: "cover_note", label: "Cover note", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/recruitment/vacancies/${vacancy.id}/applications`, values)}
      />
      <FormDialog
        open={dialog?.type === "update"}
        onClose={() => setDialog(null)}
        title={`Update ${name}`}
        initial={candidate ? { ...candidate, interview_at: toLocalInput(candidate.interview_at) } : undefined}
        fields={[
          { name: "status", label: "Status", type: "select", required: true, options: options((lookups?.enums?.applicationStatuses || []).filter((s) => s !== "hired")) },
          { name: "interview_at", label: "Interview date and time", type: "datetime-local" },
          { name: "interview_notes", label: "Interview notes", type: "textarea" },
          { name: "decision_notes", label: "Decision notes", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/recruitment/applications/${candidate.id}`, values, "PUT")}
      />
      <FormDialog
        open={dialog?.type === "hire"}
        onClose={() => setDialog(null)}
        title={`Hire ${name}`}
        description="Creates the employee record and the onboarding tasks."
        submitLabel="Hire"
        initial={{
          join_date: todayStr(),
          department_id: vacancy.department_id,
          position_id: vacancy.position_id,
          employee_type: vacancy.employment_type || "full_time",
          salary_currency: "ETB",
        }}
        fields={[
          { name: "join_date", label: "Start date", type: "date", required: true },
          { name: "probation_end_date", label: "Probation ends", type: "date" },
          { name: "employee_type", label: "Employment type", type: "select", options: options(lookups?.enums?.employmentTypes) },
          { name: "contract_end_date", label: "Contract ends", type: "date" },
          { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
          { name: "position_id", label: "Position", type: "select", options: (lookups?.positions || []).map((p) => ({ value: p.id, label: p.title })) },
          { name: "manager_id", label: "Reporting manager", type: "select", options: employeeOptions(lookups?.employees) },
          { name: "basic_salary", label: "Basic salary", type: "number", show: () => can("Manage Salary") },
          {
            name: "salary_currency",
            label: "Currency",
            type: "select",
            options: (lookups?.enums?.currencies || []).map((c) => ({ value: c, label: c })),
            show: () => can("Manage Salary"),
          },
        ]}
        onSubmit={async (values) => {
          const result = await run(`/recruitment/applications/${candidate.id}/hire`, values);
          if (result) navigate(`/hr/employees/${result.employee_id}`);
          return result;
        }}
      />
    </div>
  );
}

/** ISO timestamp → the value a datetime-local input expects (local time). */
function toLocalInput(value) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Vacancies({ lookups }) {
  const { data, loading, error } = useHrQuery("/recruitment/vacancies");
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [run] = useHrAction();
  const opened = data?.find((v) => v.id === openId);

  if (opened) return <Candidates vacancy={opened} lookups={lookups} onBack={() => setOpenId(null)} />;
  return (
    <div className="flex flex-col gap-3">
      <Button className="self-end" onClick={() => setEditing({})}>
        <PlusIcon /> Add vacancy
      </Button>
      <HrTable
        columns={[
          { key: "title", header: "Vacancy" },
          { key: "department", header: "Department", text: (r) => r.Department?.name },
          { key: "openings", header: "Openings" },
          { key: "applications", header: "Candidates" },
          { key: "hired", header: "Hired" },
          { key: "deadline", header: "Deadline", text: (r) => day(r.deadline) },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setOpenId(r.id)}>
                  Candidates
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEditing(r)}>
                  Edit
                </Button>
                {!r.applications ? (
                  <Button variant="destructive" size="sm" onClick={() => window.confirm(`Delete ${r.title}?`) && run(`/recruitment/vacancies/${r.id}`, undefined, "DELETE")}>
                    Delete
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No vacancies yet."
        title="Vacancies"
      />
      <FormDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit vacancy" : "Add vacancy"}
        initial={editing}
        fields={vacancyFields(lookups)}
        onSubmit={(values) => (editing.id ? run(`/recruitment/vacancies/${editing.id}`, values, "PUT") : run("/recruitment/vacancies", values))}
      />
    </div>
  );
}

function Onboarding({ lookups }) {
  const [status, setStatus] = useState("pending");
  const { data, loading, error } = useHrQuery("/recruitment/onboarding", { status });
  const [adding, setAdding] = useState(false);
  const [run] = useHrAction();
  const setTask = (id, value) => run(`/recruitment/onboarding/${id}`, { status: value }, "PUT");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap justify-between gap-2">
        <Filter label="tasks" value={status} onChange={setStatus} options={options(["pending", "done", "skipped"])} />
        <Button onClick={() => setAdding(true)}>
          <PlusIcon /> Add task
        </Button>
      </div>
      <HrTable
        columns={[
          { key: "employee", header: "Employee", text: (r) => personName(r.Employee) },
          { key: "title", header: "Task" },
          { key: "due_date", header: "Due", text: (r) => day(r.due_date) },
          { key: "probation", header: "Probation ends", text: (r) => day(r.Employee?.probation_end_date) },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            header: "",
            render: (r) =>
              r.status === "pending" ? (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setTask(r.id, "done")}>
                    Done
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setTask(r.id, "skipped")}>
                    Skip
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setTask(r.id, "pending")}>
                  Reopen
                </Button>
              ),
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No onboarding tasks."
        title="Onboarding"
      />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add onboarding task"
        fields={[
          { name: "employee_id", label: "Employee", type: "select", required: true, full: true, options: employeeOptions(lookups?.employees) },
          { name: "title", label: "Task", required: true },
          { name: "due_date", label: "Due date", type: "date" },
          { name: "description", label: "Description", type: "textarea" },
        ]}
        onSubmit={(values) => run("/recruitment/onboarding", values)}
      />
    </div>
  );
}

export default function RecruitmentPage() {
  const { data: lookups } = useHrQuery("/lookups");
  return (
    <HrPage title="Recruitment & onboarding" description="Vacancies, candidates, interviews and new-hire tasks.">
      <Tabs defaultValue="vacancies">
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="vacancies">Vacancies</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
        </TabsList>
        <TabsContent value="vacancies" className="pt-2">
          <Vacancies lookups={lookups} />
        </TabsContent>
        <TabsContent value="onboarding" className="pt-2">
          <Onboarding lookups={lookups} />
        </TabsContent>
      </Tabs>
    </HrPage>
  );
}
