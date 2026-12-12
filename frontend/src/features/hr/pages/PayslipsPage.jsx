import { useState } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { day, label, money } from "../lib/format";
import { useHrDownload, useHrQuery } from "../lib/useHr";

export default function PayslipsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error } = useHrQuery("/payslips", { search, page, limit: 50 });
  const download = useHrDownload();
  return (
    <HrPage title="Payslips" description="Published when a payroll is finalised.">
      <Input className="w-full sm:w-64" placeholder="Search employee or payslip number…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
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
              <Button variant="outline" size="sm" onClick={() => download(`/payslips/${r.id}/pdf`)}>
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
