import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { day, label, money, options } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

const lastMonth = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return { period_type: "monthly", start_date: iso(start), end_date: iso(end), payment_date: iso(end), currency: "ETB" };
};

export default function PayrollPage() {
  const navigate = useNavigate();
  const can = useCan();
  const [filters, setFilters] = useState({ status: "", currency: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useHrQuery("/payroll", { ...filters, limit: 50 });
  const { data: lookups } = useHrQuery("/lookups");
  const [params] = useSearchParams();
  const [creating, setCreating] = useState(params.get("new") === "1");
  const [run] = useHrAction();
  const enums = lookups?.enums || {};

  return (
    <HrPage
      title="Payroll"
      description="Draft → Calculated → Under review → Approved → Finalised → Paid."
      actions={
        can("Create Payroll") ? (
          <Button onClick={() => setCreating(true)}>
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
      <FormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Create payroll"
        description="All eligible employees in the chosen currency are included. You can remove individuals afterwards."
        initial={lastMonth()}
        fields={[
          { name: "name", label: "Name", full: true },
          { name: "period_type", label: "Period type", type: "select", required: true, options: options(enums.payrollPeriodTypes) },
          { name: "currency", label: "Currency", type: "select", required: true, options: (enums.currencies || []).map((c) => ({ value: c, label: c })) },
          { name: "start_date", label: "Start date", type: "date", required: true },
          { name: "end_date", label: "End date", type: "date", required: true },
          { name: "payment_date", label: "Payment date", type: "date" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        onSubmit={async (values) => {
          const result = await run("/payroll", values);
          if (result) navigate(`/hr/payroll/${result.id}`);
          return result;
        }}
      />
    </HrPage>
  );
}
