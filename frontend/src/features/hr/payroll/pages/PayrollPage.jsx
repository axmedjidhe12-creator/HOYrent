import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Filter, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { Pager } from "@/features/hr/components/Pager";
import { day, label, money, options } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetPayrollsQuery } from "../api/payrollApi";

;

export default function PayrollPage() {
  const navigate = useNavigate();
  const can = useCan();
  const [filters, setFilters] = useState({ status: "", currency: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useGetPayrollsQuery({ ...filters, limit: 50 });
  const { data: lookups } = useGetLookupsQuery();
  const enums = lookups?.enums || {};

  return (
    <HrPage
      title="Payroll"
      description="Draft → Calculated → Under review → Approved → Finalised → Paid."
      actions={
        can("Create Payroll") ? (
          <Button onClick={() => navigate("/hr/payroll/add")}>
            <PlusIcon /> Create payroll
          </Button>
        ) : null
      }
    >
      <div className="flex flex-wrap gap-2">
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(enums.payrollStatuses)} />
        <Filter label="currencies" value={filters.currency} onChange={set("currency")} options={(enums.currencies || []).map((c) => ({ value: c, label: c }))} />
      </div>
      <HrTable
        columns={[
          { key: "reference", header: "Reference" },
          { key: "name", header: "Name" },
          { key: "period", header: "Period", text: (r) => `${day(r.start_date)} – ${day(r.end_date)}` },
          { key: "employee_count", header: "Employees" },
          { key: "net", header: "Net total", text: (r) => money(r.total_net, r.currency) },
          { key: "paid", header: "Paid", text: (r) => money(r.total_paid) },
          { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => navigate(`/hr/payroll/${r.id}`)}>
                Open
              </Button>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        pageSize={50}
        empty="No payroll runs yet."
        title="Payroll runs"
      />
      <Pager meta={data?.meta} onPage={set("page")} />
    </HrPage>
  );
}
