import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { employeeFields } from "../components/employeeFields";
import { day, departmentOptions, label, options, personName } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

export default function EmployeesPage() {
  const navigate = useNavigate();
  const can = useCan();
  const [filters, setFilters] = useState({ search: "", department_id: "", status: "", employee_type: "", archived: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const [params] = useSearchParams();
  const [adding, setAdding] = useState(params.get("new") === "1");
  const [run] = useHrAction();
  const { data, loading, error } = useHrQuery("/employees", { ...filters, limit: 50 });
  const { data: lookups } = useHrQuery("/lookups");
  const { data: users } = useHrQuery("/lookups/linkable-users", undefined, { skip: !adding });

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
          <Button onClick={() => setAdding(true)}>
            <PlusIcon /> Add employee
          </Button>
        ) : null
      }
    >
      <div className="flex flex-wrap gap-2">
        <Input className="w-full sm:w-56" placeholder="Search name, code, phone…" value={filters.search} onChange={(e) => set("search")(e.target.value)} />
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
        <Filter label="statuses" value={filters.status} onChange={set("status")} options={options(lookups?.enums?.employmentStatuses)} />
        <Filter label="types" value={filters.employee_type} onChange={set("employee_type")} options={options(lookups?.enums?.employmentTypes)} />
        <Filter label="records" all="Current" value={filters.archived} onChange={set("archived")} options={[{ value: "only", label: "Archived" }, { value: "all", label: "All records" }]} />
      </div>
      <HrTable columns={columns} rows={data?.data} loading={loading} error={error} searchable={false} pageSize={50} empty="No employees match these filters." title="Employees" />
      <Pager meta={data?.meta} onPage={set("page")} />
      <FormDialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add employee"
        size="sm:max-w-3xl"
        fields={employeeFields({ lookups, users, canSalary: can("Manage Salary") })}
        onSubmit={async (values) => {
          const result = await run("/employees", values);
          if (result) navigate(`/hr/employees/${result.employee.id}`);
          return result;
        }}
      />
    </HrPage>
  );
}
