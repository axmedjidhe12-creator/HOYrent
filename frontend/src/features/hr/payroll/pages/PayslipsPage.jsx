import { useState } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilterField, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { Pager } from "@/features/hr/components/Pager";
import { day, label, money } from "@/features/hr/lib/format";
import { useGetPayslipsQuery, usePayrollActions } from "../api/payrollApi";

export default function PayslipsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error } = useGetPayslipsQuery({ search, page, limit: 50 });
  const { downloadPayslip } = usePayrollActions();
  return (
    <HrPage title="Payslips" description="Published when a payroll is finalised.">
      <FilterField label="Search" className="w-full sm:w-64">
        <Input placeholder="Search employee or payslip number…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </FilterField>
      <HrTable
        columns={[
          { key: "payslip_number", header: "Payslip" },
          { key: "employee_name", header: "Employee" },
          { key: "period", header: "Period", text: (r) => `${day(r.Run?.start_date)} – ${day(r.Run?.end_date)}` },
          { key: "net", header: "Net salary", text: (r) => money(r.net_salary, r.currency) },
          { key: "payment_status", header: "Payment", text: (r) => label(r.payment_status), render: (r) => <StatusBadge status={r.payment_status} /> },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => downloadPayslip(r.id)}>
                Download PDF
              </Button>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        searchable={false}
        pageSize={50}
        empty="No payslips yet."
        title="Payslips"
      />
      <Pager meta={data?.meta} onPage={setPage} />
    </HrPage>
  );
}
