import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Filter, FilterField, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { Pager } from "@/features/hr/components/Pager";
import { day, departmentOptions, label, options, personName } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetEmployeesQuery } from "../api/employeesApi";

export default function EmployeesPage() {
  const navigate = useNavigate();
  const can = useCan();
  const [filters, setFilters] = useState({ search: "", department_id: "", status: "", employee_type: "", archived: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useGetEmployeesQuery({ ...filters, limit: 50 });
  const { data: lookups } = useGetLookupsQuery();

  const columns = [
    { key: "code", header: "Code" },
    { key: "name", header: "Name", text: personName },
    { key: "department", header: "Department", text: (r) => r.Department?.name },
    { key: "position", header: "Position", text: (r) => r.Position?.title },
    { key: "employee_type", header: "Type", text: (r) => label(r.employee_type) },
    { key: "join_date", header: "Hired", text: (r) => day(r.join_date) },
    { key: "status", header: "Status", text: (r) => label(r.status), render: (r) => <StatusBadge status={r.isRecordArchived ? "archived" : r.status} /> },
    {
      key: "actions",
      header: "",
      render: (r) => (
        <Button variant="outline" size="sm" onClick={() => navigate(`/hr/employees/${r.id}`)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <HrPage
      title="Employees"
      description="Employee records, assignments and employment status."
      actions={
        can("Add Employees") ? (
          <Button onClick={() => navigate("/hr/employees/add")}>
            <PlusIcon /> Add employee
          </Button>
        ) : null
      }
    >
      <div className="flex flex-wrap gap-2">
        <FilterField label="Search" className="w-full sm:w-56">
          <Input placeholder="Search name, code, phone…" value={filters.search} onChange={(e) => set("search")(e.target.value)} />
        </FilterField>
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(lookups?.enums?.employmentStatuses)} />
        <Filter label="types" value={filters.employee_type} onChange={set("employee_type")} options={options(lookups?.enums?.employmentTypes)} />
        <Filter label="records" all="Current" value={filters.archived} onChange={set("archived")} options={[{ value: "only", label: "Archived" }, { value: "all", label: "All records" }]} />
      </div>
      <HrTable columns={columns} rows={data?.data} loading={loading} error={error} searchable={false} pageSize={50} empty="No employees match these filters." title="Employees" />
      <Pager meta={data?.meta} onPage={set("page")} />
    </HrPage>
  );
}
