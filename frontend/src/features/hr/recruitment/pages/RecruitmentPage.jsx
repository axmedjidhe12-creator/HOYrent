import { useState } from "react";
import { confirmAction } from "@/lib/confirm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "@/features/hr/components/HrForm";
import { Filter, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { day, departmentOptions, employeeOptions, label, options, personName, todayStr } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetApplicationsQuery, useGetOnboardingQuery, useGetVacanciesQuery, useRecruitmentActions } from "../api/recruitmentApi";

function Candidates({ vacancy, lookups, onBack }) {
  const can = useCan();
  const navigate = useNavigate();
  const { data, loading, error } = useGetApplicationsQuery(vacancy.id);
  const [dialog, setDialog] = useState(null);
  const api = useRecruitmentActions();
  const candidate = dialog?.candidate;
  const name = candidate ? `${candidate.first_name} ${candidate.last_name}` : "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-h3">{vacancy.title}: candidates</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onBack}>
            Back to vacancies
          </Button>
          {vacancy.status === "open" ? (
            <Button onClick={() => navigate(`/hr/recruitment/vacancies/${vacancy.id}/candidates/add`)}>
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
                  <Button variant="outline" size="sm" onClick={() => navigate(`/hr/recruitment/vacancies/${vacancy.id}/candidates/${r.id}/edit`)}>
                    Update
                  </Button>
                ) : null}
                {r.has_cv ? (
                  <Button variant="outline" size="sm" onClick={() => api.downloadCv(r.id)}>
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
          const result = await api.hireCandidate(candidate.id, values);
          if (result) navigate(`/hr/employees/${result.employee_id}`);
          return result;
        }}
      />
    </div>
  );
}

function Vacancies({ lookups }) {
  const { data, loading, error } = useGetVacanciesQuery();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const openId = Number(params.get("vacancy")) || null;
  const setOpenId = (id) => setParams(id ? { vacancy: String(id) } : {}, { replace: true });
  const api = useRecruitmentActions();
  const opened = data?.find((v) => v.id === openId);

  if (opened) return <Candidates vacancy={opened} lookups={lookups} onBack={() => setOpenId(null)} />;
  return (
    <div className="flex flex-col gap-3">
      <Button className="self-end" onClick={() => navigate("/hr/recruitment/vacancies/add")}>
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
                <Button variant="outline" size="sm" onClick={() => navigate(`/hr/recruitment/vacancies/${r.id}/edit`)}>
                  Edit
                </Button>
                {!r.applications ? (
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Delete ${r.title}?`, action: "Delete" })) && api.deleteVacancy(r.id)}>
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
    </div>
  );
}

function Onboarding() {
  const [status, setStatus] = useState("pending");
  const { data, loading, error } = useGetOnboardingQuery({ status });
  const navigate = useNavigate();
  const api = useRecruitmentActions();
  const setTask = (id, value) => api.setTaskStatus(id, value);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <Filter label="tasks" value={status} onChange={setStatus} options={options(["pending", "done", "skipped"])} />
        <Button onClick={() => navigate("/hr/recruitment/onboarding/add")}>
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
    </div>
  );
}

export default function RecruitmentPage() {
  const { data: lookups } = useGetLookupsQuery();
  const [params] = useSearchParams();
  return (
    <HrPage title="Recruitment & onboarding" description="Vacancies, candidates, interviews and new-hire tasks.">
      <Tabs defaultValue={params.get("tab") || "vacancies"}>
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="vacancies">Vacancies</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
        </TabsList>
        <TabsContent value="vacancies" className="pt-2">
          <Vacancies lookups={lookups} />
        </TabsContent>
        <TabsContent value="onboarding" className="pt-2">
          <Onboarding />
        </TabsContent>
      </Tabs>
    </HrPage>
  );
}
