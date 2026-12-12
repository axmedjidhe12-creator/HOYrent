import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { day, departmentOptions, employeeOptions, label, options, personName, todayStr } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

const RECORD_STATUSES = ["present", "absent", "late", "half_day", "holiday", "weekend", "off_day"];
const statusColumn = { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> };

const recordFields = [
  { name: "check_in", label: "Check-in", type: "time" },
  { name: "check_out", label: "Check-out", type: "time" },
  { name: "break_minutes", label: "Break (minutes)", type: "number", step: "1" },
  { name: "status", label: "Status", type: "select", placeholder: "Automatic from times", options: options(RECORD_STATUSES) },
  { name: "notes", label: "Notes", type: "textarea" },
];

function Records({ lookups, manage }) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ date_from: "", date_to: "", department_id: "", employee_id: "", status: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useHrQuery("/attendance", { ...filters, limit: 100 });
  const [dialog, setDialog] = useState(params.get("new") === "1" ? { type: "add" } : null);
  const [run] = useHrAction();
  const employees = employeeOptions(lookups?.employees);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" aria-label="From" className="w-40" value={filters.date_from} onChange={(e) => set("date_from")(e.target.value)} />
        <Input type="date" aria-label="To" className="w-40" value={filters.date_to} onChange={(e) => set("date_to")(e.target.value)} />
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        <Filter label="employees" value={filters.employee_id} onChange={set("employee_id")} options={employees} />
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(lookups?.enums?.attendanceStatuses)} />
        {manage ? (
          <div className="ml-auto flex gap-2">
            <Button onClick={() => setDialog({ type: "add" })}>
              <PlusIcon /> Record
            </Button>
            <Button variant="outline" onClick={() => setDialog({ type: "bulk" })}>
              Bulk register
            </Button>
          </div>
        ) : null}
      </div>
      <HrTable
        columns={[
          { key: "date", header: "Date", text: (r) => day(r.date) },
          { key: "employee", header: "Employee", text: (r) => personName(r.Employee) },
          { key: "check_in", header: "In" },
          { key: "check_out", header: "Out" },
          { key: "hours", header: "Hours", text: (r) => (r.worked_minutes ? (r.worked_minutes / 60).toFixed(1) : "—") },
          { key: "late", header: "Late (min)", text: (r) => r.late_minutes || 0 },
          statusColumn,
          { key: "source", header: "Source", text: (r) => label(r.source) },
          {
            key: "actions",
            header: "",
            render: (r) =>
              manage && r.source !== "leave" ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setDialog({ type: "edit", record: r })}>
                    Correct
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => window.confirm("Delete this attendance record?") && run(`/attendance/${r.id}`, undefined, "DELETE")}>
                    Delete
                  </Button>
                </div>
              ) : null,
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        searchable={false}
        pageSize={50}
        title="Attendance"
      />
      <Pager meta={data?.meta} onPage={set("page")} />

      <FormDialog
        open={dialog?.type === "add"}
        onClose={() => setDialog(null)}
        title="Record attendance"
        fields={[
          { name: "employee_id", label: "Employee", type: "select", required: true, options: employees },
          { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
          ...recordFields,
        ]}
        onSubmit={(values) => run("/attendance", values)}
      />
      <FormDialog
        open={dialog?.type === "edit"}
        onClose={() => setDialog(null)}
        title={`Correct attendance – ${day(dialog?.record?.date)}`}
        initial={dialog?.record}
        fields={[...recordFields, { name: "reason", label: "Correction reason", type: "textarea", required: true }]}
        onSubmit={(values) => run(`/attendance/${dialog.record.id}`, values, "PUT")}
      />
      <FormDialog
        open={dialog?.type === "bulk"}
        onClose={() => setDialog(null)}
        title="Bulk attendance"
        description="The same values are applied to every selected employee. Existing records are not overwritten."
        fields={[
          { name: "date", label: "Date", type: "date", required: true, default: todayStr() },
          { name: "status", label: "Status", type: "select", default: "present", options: options(RECORD_STATUSES) },
          { name: "check_in", label: "Check-in", type: "time" },
          { name: "check_out", label: "Check-out", type: "time" },
          { name: "employee_ids", label: "Employees", type: "checks", options: employees },
        ]}
        onSubmit={({ date, employee_ids, ...row }) =>
          run("/attendance/bulk", { date, records: employee_ids.map((employee_id) => ({ employee_id, ...row })) })
        }
      />
    </div>
  );
}

function Summary({ lookups }) {
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [department, setDepartment] = useState("");
  const { data, loading, error } = useHrQuery("/attendance/summary", { month, department_id: department });
  const column = (key, header) => ({ key, header });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Input type="month" aria-label="Month" className="w-44" value={month} onChange={(e) => setMonth(e.target.value)} />
        <Filter label="departments" value={department} onChange={setDepartment} options={departmentOptions(lookups?.departments)} />
      </div>
      <HrTable
        columns={[
          column("code", "Code"),
          column("name", "Employee"),
          column("working_days", "Working days"),
          column("present", "Present"),
          column("late", "Late"),
          column("half_day", "Half days"),
          column("absent", "Absent"),
          column("on_leave", "On leave"),
          column("not_recorded", "Not recorded"),
          column("worked_hours", "Hours"),
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        title={`Attendance summary ${month}`}
      />
    </div>
  );
}

function Corrections() {
  const [status, setStatus] = useState("pending");
  const { data, loading, error } = useHrQuery("/attendance/corrections", { status });
  const [review, setReview] = useState(null);
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Filter label="statuses" value={status} onChange={setStatus} options={options(["pending", "approved", "rejected", "cancelled"])} />
      </div>
      <HrTable
        columns={[
          { key: "employee", header: "Employee", text: (r) => personName(r.Employee) },
          { key: "date", header: "Date", text: (r) => day(r.date) },
          { key: "requested", header: "Requested", text: (r) => [r.requested_check_in, r.requested_check_out].filter(Boolean).join(" – ") || label(r.requested_status) },
          { key: "reason", header: "Reason" },
          statusColumn,
          {
            key: "actions",
            header: "",
            render: (r) =>
              r.status === "pending" ? (
                <Button size="sm" onClick={() => setReview(r)}>
                  Review
                </Button>
              ) : null,
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        empty="No correction requests."
        title="Attendance corrections"
      />
      <FormDialog
        open={Boolean(review)}
        onClose={() => setReview(null)}
        title="Review correction request"
        description={review ? `${personName(review.Employee)}, ${day(review.date)}: ${review.reason}` : ""}
        fields={[
          { name: "decision", label: "Decision", type: "select", required: true, options: options(["approve", "reject"]) },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        onSubmit={(values) => run(`/attendance/corrections/${review.id}/review`, values)}
      />
    </div>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, i) => ({ value: i + 1, label: name }));
const parseDays = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return [1, 2, 3, 4, 5];
  }
};
const NEW_SCHEDULE = { work_days: [1, 2, 3, 4, 5], start_time: "08:30", end_time: "17:30", break_minutes: 60, grace_minutes: 15, is_active: true };

function Calendars({ canEdit }) {
  const { data: schedules, loading, error } = useHrQuery("/attendance/schedules");
  const holidays = useHrQuery("/attendance/holidays");
  const [schedule, setSchedule] = useState(null);
  const [holiday, setHoliday] = useState(false);
  const [run] = useHrAction();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Work schedules</h3>
          {canEdit ? <Button onClick={() => setSchedule(NEW_SCHEDULE)}>Add schedule</Button> : null}
        </div>
        <HrTable
          columns={[
            { key: "name", header: "Name" },
            { key: "days", header: "Days", text: (r) => parseDays(r.work_days).map((d) => DAYS[d - 1]?.label).join(", ") },
            { key: "hours", header: "Hours", text: (r) => `${r.start_time} – ${r.end_time}` },
            { key: "grace_minutes", header: "Grace (min)" },
            { key: "default", header: "Default", text: (r) => (r.is_default ? "Yes" : "No") },
            {
              key: "actions",
              header: "",
              render: (r) =>
                canEdit ? (
                  <Button variant="outline" size="sm" onClick={() => setSchedule({ ...r, work_days: parseDays(r.work_days) })}>
                    Edit
                  </Button>
                ) : null,
            },
          ]}
          rows={schedules}
          loading={loading}
          error={error}
          searchable={false}
          title="Work schedules"
        />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Holidays</h3>
          {canEdit ? <Button onClick={() => setHoliday(true)}>Add holiday</Button> : null}
        </div>
        <HrTable
          columns={[
            { key: "date", header: "Date", text: (r) => day(r.date) },
            { key: "name", header: "Name" },
            { key: "recurring", header: "Every year", text: (r) => (r.is_recurring ? "Yes" : "No") },
            {
              key: "actions",
              header: "",
              render: (r) =>
                canEdit ? (
                  <Button variant="destructive" size="sm" onClick={() => run(`/attendance/holidays/${r.id}`, undefined, "DELETE")}>
                    Remove
                  </Button>
                ) : null,
            },
          ]}
          rows={holidays.data}
          loading={holidays.loading}
          error={holidays.error}
          searchable={false}
          empty="No holidays added."
          title="Holidays"
        />
      </div>
      <FormDialog
        open={Boolean(schedule)}
        onClose={() => setSchedule(null)}
        title={schedule?.id ? "Edit schedule" : "Add schedule"}
        initial={schedule}
        fields={[
          { name: "name", label: "Name", required: true, full: true },
          { name: "work_days", label: "Working days", type: "checks", options: DAYS },
          { name: "start_time", label: "Start", type: "time", required: true },
          { name: "end_time", label: "End", type: "time", required: true },
          { name: "break_minutes", label: "Break (minutes)", type: "number", step: "1" },
          { name: "grace_minutes", label: "Grace period (minutes)", type: "number", step: "1" },
          { name: "is_default", label: "Company default", type: "checkbox" },
          { name: "is_active", label: "Active", type: "checkbox" },
        ]}
        onSubmit={(values) => (schedule.id ? run(`/attendance/schedules/${schedule.id}`, values, "PUT") : run("/attendance/schedules", values))}
      />
      <FormDialog
        open={holiday}
        onClose={() => setHoliday(false)}
        title="Add holiday"
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "date", label: "Date", type: "date", required: true },
          { name: "is_recurring", label: "Repeats every year", type: "checkbox" },
        ]}
        onSubmit={(values) => run("/attendance/holidays", values)}
      />
    </div>
  );
}

export default function AttendancePage() {
  const can = useCan();
  const manage = can("Manage Attendance");
  const review = can("Manage Attendance", "Manage Team");
  const { data: lookups } = useHrQuery("/lookups");
  return (
    <HrPage title="Attendance" description="Daily records, monthly summaries, correction requests and working calendars.">
      <Tabs defaultValue="records">
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="records">Records</TabsTrigger>
          <TabsTrigger value="summary">Monthly summary</TabsTrigger>
          {review ? <TabsTrigger value="corrections">Corrections</TabsTrigger> : null}
          <TabsTrigger value="calendars">Schedules & holidays</TabsTrigger>
        </TabsList>
        <TabsContent value="records" className="pt-2"><Records lookups={lookups} manage={manage} /></TabsContent>
        <TabsContent value="summary" className="pt-2"><Summary lookups={lookups} /></TabsContent>
        <TabsContent value="corrections" className="pt-2"><Corrections /></TabsContent>
        <TabsContent value="calendars" className="pt-2"><Calendars canEdit={can("Manage Attendance", "Manage HR Settings")} /></TabsContent>
      </Tabs>
    </HrPage>
  );
}
