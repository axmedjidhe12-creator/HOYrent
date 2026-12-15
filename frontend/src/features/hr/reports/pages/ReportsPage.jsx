import { useState } from "react";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Filter, FilterField, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { departmentOptions, employeeOptions, label, options } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetPayrollsQuery } from "@/features/hr/payroll/api/payrollApi";
import { useGetReportQuery, useGetReportsQuery, useReportActions } from "../api/reportsApi";

// Which filters each report actually uses on the server.
const FILTERS = {
  directory: ["department", "employee", "status:employmentStatuses"],
  distribution: ["department"],
  status: ["department", "employee", "status:employmentStatuses"],
  turnover: ["dates", "department"],
  attendance: ["dates", "department", "employee", "status:attendanceStatuses"],
  absence: ["dates", "department", "employee"],
  leave_utilisation: ["dates", "department", "employee", "status:leaveStatuses"],
  leave_balance: ["department", "employee"],
  salary: ["department", "employee", "currency"],
  payroll_summary: ["dates", "run", "currency"],
  payroll_payment: ["dates", "run", "employee", "currency", "status:paymentStatuses"],
  loans: ["department", "employee", "currency", "status:loanStatuses"],
  contract_expiry: ["department", "employee"],
};

const CODE_KEYS = ["status", "employee_type", "type", "payment_status"];

const cell = (key, value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (CODE_KEYS.includes(key)) return label(value);
  return /^\d{4}-\d{2}-\d{2}T/.test(String(value)) ? String(value).slice(0, 10) : String(value);
};

const EMPTY = { date_from: "", date_to: "", department_id: "", employee_id: "", status: "", currency: "", run_id: "" };

export default function ReportsPage() {
  const can = useCan();
  const { exportReport } = useReportActions();
  const [type, setType] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const { data: reports, loading: listLoading, error: listError } = useGetReportsQuery();
  const { data: lookups } = useGetLookupsQuery();
  const active = type || reports?.[0]?.key || "";
  const used = FILTERS[active] || [];
  const uses = (name) => used.includes(name);
  const statusList = used.find((f) => f.startsWith("status:"))?.split(":")[1];
  const statuses = statusList === "paymentStatuses" ? ["unpaid", "partially_paid", "paid"] : lookups?.enums?.[statusList];
  const { data: runs } = useGetPayrollsQuery({ limit: 100 }, { skip: !uses("run") || !can("View Payroll") });
  const { data: report, loading, error } = useGetReportQuery(active, filters);
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));

  const exportAs = (format) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== ""));
    query.set("format", format);
    exportReport(active, query, `hr-${active}.${format}`);
  };

  if (listLoading) return <Spinner />;

  return (
    <HrPage
      title="HR reports"
      description="Filter, review and export to Excel, CSV or PDF."
      actions={
        <>
          <Button variant="outline" disabled={!active} onClick={() => exportAs("xlsx")}>
            <DownloadIcon /> Excel
          </Button>
          <Button variant="outline" disabled={!active} onClick={() => exportAs("csv")}>
            <DownloadIcon /> CSV
          </Button>
          <Button variant="outline" disabled={!active} onClick={() => exportAs("pdf")}>
            <DownloadIcon /> PDF
          </Button>
        </>
      }
    >
      {listError ? <p className="text-sm text-destructive">{listError}</p> : null}
      <div className="flex flex-wrap items-end gap-2">
        <FilterField label="Report">
          <NativeSelect
            value={active}
            onChange={(e) => {
              setType(e.target.value);
              setFilters(EMPTY);
            }}
          >
            {(reports || []).map((r) => (
              <NativeSelectOption key={r.key} value={r.key}>
                {r.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FilterField>
        {uses("dates") ? (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-from">From</Label>
              <Input id="report-from" type="date" value={filters.date_from} onChange={(e) => set("date_from")(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-to">To</Label>
              <Input id="report-to" type="date" value={filters.date_to} onChange={(e) => set("date_to")(e.target.value)} />
            </div>
          </>
        ) : null}
        {uses("department") ? (
          <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        ) : null}
        {uses("employee") ? (
          <Filter label="employees" value={filters.employee_id} onChange={set("employee_id")} options={employeeOptions(lookups?.employees)} />
        ) : null}
        {uses("run") && runs?.data ? (
          <Filter label="payroll runs" value={filters.run_id} onChange={set("run_id")} options={runs.data.map((r) => ({ value: r.id, label: `${r.reference} · ${r.name}` }))} />
        ) : null}
        {uses("currency") ? (
          <Filter label="currencies" value={filters.currency} onChange={set("currency")} options={(lookups?.enums?.currencies || []).map((c) => ({ value: c, label: c }))} />
        ) : null}
        {statusList ? <Filter label="statuses" all="Default" value={filters.status} onChange={set("status")} options={options(statuses)} /> : null}
      </div>
      <HrTable
        key={active}
        columns={(report?.columns || []).map((c) => ({ key: c.key, header: c.label, text: (row) => cell(c.key, row[c.key]) }))}
        rows={report?.rows}
        loading={loading}
        error={error}
        pageSize={50}
        empty="No records for these filters."
        title={report?.title || "HR report"}
      />
    </HrPage>
  );
}
