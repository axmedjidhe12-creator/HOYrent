import { useState } from "react";
import { confirmAction } from "@/lib/confirm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "@/features/hr/components/HrForm";
import { Filter, FilterField, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { Pager } from "@/features/hr/components/Pager";
import { day, departmentOptions, employeeOptions, label, options, personName, todayStr } from "@/features/hr/lib/format";
import { DAYS, parseDays } from "@/features/hr/attendance/components/attendanceFields";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useAttendanceActions, useGetAttendanceQuery, useGetAttendanceSummaryQuery, useGetCorrectionsQuery, useGetHolidaysQuery, useGetSchedulesQuery } from "../api/attendanceApi";

const statusColumn = { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> };

function Records({ lookups, manage }) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ date_from: "", date_to: "", department_id: "", employee_id: "", status: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useGetAttendanceQuery({ ...filters, limit: 100 });
  const api = useAttendanceActions();
  const employees = employeeOptions(lookups?.employees);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <FilterField label="From">
          <Input type="date" className="w-40" value={filters.date_from} onChange={(e) => set("date_from")(e.target.value)} />
        </FilterField>
        <FilterField label="To">
          <Input type="date" className="w-40" value={filters.date_to} onChange={(e) => set("date_to")(e.target.value)} />
        </FilterField>
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        <Filter label="employees" value={filters.employee_id} onChange={set("employee_id")} options={employees} />
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(lookups?.enums?.attendanceStatuses)} />
        {manage ? (
          <div className="ml-auto flex gap-2">
            <Button onClick={() => navigate("/hr/attendance/add")}>
              <PlusIcon /> Record
            </Button>
            <Button variant="outline" onClick={() => navigate("/hr/attendance/bulk")}>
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
                  <Button variant="outline" size="sm" onClick={() => navigate(`/hr/attendance/${r.id}/edit`, { state: { record: r } })}>
                    Correct
                  </Button>
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: "Delete this attendance record?", action: "Delete" })) && api.deleteRecord(r.id)}>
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

    </div>
  );
}

function Summary({ lookups }) {
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [department, setDepartment] = useState("");
  const { data, loading, error } = useGetAttendanceSummaryQuery({ month, department_id: department });
  const column = (key, header) => ({ key, header });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <FilterField label="Month">
          <Input type="month" className="w-44" value={month} onChange={(e) => setMonth(e.target.value)} />
        </FilterField>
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
  const { data, loading, error } = useGetCorrectionsQuery({ status });
  const [review, setReview] = useState(null);
  const api = useAttendanceActions();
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
        onSubmit={(values) => api.reviewCorrection(review.id, values)}
      />
    </div>
  );
}

function Calendars({ canEdit }) {
  const { data: schedules, loading, error } = useGetSchedulesQuery();
  const holidays = useGetHolidaysQuery();
  const api = useAttendanceActions();
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-h3">Work schedules</h3>
          {canEdit ? <Button onClick={() => navigate("/hr/attendance/schedules/add")}>Add schedule</Button> : null}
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
                  <Button variant="outline" size="sm" onClick={() => navigate(`/hr/attendance/schedules/${r.id}/edit`)}>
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
          <h3 className="text-h3">Holidays</h3>
          {canEdit ? <Button onClick={() => navigate("/hr/attendance/holidays/add")}>Add holiday</Button> : null}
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
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Delete ${r.name}?`, action: "Delete" })) && api.deleteHoliday(r.id)}>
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
    </div>
  );
}

export default function AttendancePage() {
  const can = useCan();
  const manage = can("Manage Attendance");
  const review = can("Manage Attendance", "Manage Team");
  const { data: lookups } = useGetLookupsQuery();
  const [params] = useSearchParams();
  return (
    <HrPage title="Attendance" description="Daily records, monthly summaries, correction requests and working calendars.">
      <Tabs defaultValue={params.get("tab") || "records"}>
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
