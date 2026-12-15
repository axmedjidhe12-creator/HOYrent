import { useState } from "react";
import { confirmAction } from "@/lib/confirm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Filter, FilterField, HrPage, HrTable } from "@/features/hr/components/HrUi";
import { Pager } from "@/features/hr/components/Pager";
import { SalaryPanel } from "../components/SalaryPanel";
import { departmentOptions, label, money } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useGetSalariesQuery, useGetSalaryComponentsQuery, useSalaryActions } from "../api/salaryApi";

function Employees({ lookups }) {
  const [filters, setFilters] = useState({ search: "", department_id: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useGetSalariesQuery({ ...filters, limit: 50 });
  const [selected, setSelected] = useState(null);

  if (selected) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-h3">
            {selected.name} ({selected.code})
          </h3>
          <Button variant="outline" onClick={() => setSelected(null)}>
            Back to list
          </Button>
        </div>
        <SalaryPanel employeeId={selected.id} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <FilterField label="Search" className="w-full sm:w-56">
          <Input placeholder="Search name or code…" value={filters.search} onChange={(e) => set("search")(e.target.value)} />
        </FilterField>
        <Filter label="departments" value={filters.department_id} onChange={set("department_id")} options={departmentOptions(lookups?.departments)} />
      </div>
      <HrTable
        columns={[
          { key: "code", header: "Code" },
          { key: "name", header: "Employee" },
          { key: "department", header: "Department" },
          { key: "basic", header: "Basic salary", text: (r) => money(r.basic_salary, r.currency) },
          { key: "components", header: "Components" },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                Open
              </Button>
            ),
          },
        ]}
        rows={data?.data}
        loading={loading}
        error={error}
        searchable={false}
        pageSize={50}
        title="Salaries"
      />
      <Pager meta={data?.meta} onPage={set("page")} />
    </div>
  );
}

function Components({ manage }) {
  const { data, loading, error } = useGetSalaryComponentsQuery();
  const api = useSalaryActions();
  const navigate = useNavigate();

  const describe = (r) =>
    r.calculation === "fixed" ? money(r.default_amount) : r.calculation === "bracket" ? "Brackets" : `${Number(r.rate)}% of ${r.calculation === "percent_of_basic" ? "basic" : "gross"}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        HooyRent does not supply tax or pension rates. Enter your organisation&apos;s rules here and mark unconfirmed ones as estimates.
      </p>
      {manage ? (
        <Button className="self-end" onClick={() => navigate("/hr/salary/components/add")}>
          <PlusIcon /> Add component
        </Button>
      ) : null}
      <HrTable
        columns={[
          { key: "name", header: "Name" },
          { key: "code", header: "Code" },
          { key: "type", header: "Type", text: (r) => label(r.type) },
          { key: "category", header: "Category", text: (r) => label(r.category) },
          { key: "value", header: "Value", text: describe },
          { key: "all", header: "Applies to", text: (r) => (r.applies_to_all ? "Everyone" : "Assigned") },
          { key: "estimate", header: "Estimate", text: (r) => (r.is_estimate ? "Yes" : "No") },
          { key: "active", header: "Active", text: (r) => (r.is_active ? "Yes" : "No") },
          {
            key: "actions",
            header: "",
            render: (r) =>
              manage ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => navigate(`/hr/salary/components/${r.id}/edit`)}>
                    Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Delete ${r.name}?`, action: "Delete" })) && api.deleteComponent(r.id)}>
                    Delete
                  </Button>
                </div>
              ) : null,
          },
        ]}
        rows={data}
        loading={loading}
        error={error}
        title="Salary components"
      />
    </div>
  );
}

export default function SalaryPage() {
  const manage = useCan()("Manage Salary");
  const { data: lookups } = useGetLookupsQuery();
  const [params] = useSearchParams();
  return (
    <HrPage title="Salary & compensation" description="Basic salaries, allowances, deductions and salary history. Restricted information.">
      <Tabs defaultValue={params.get("tab") || "employees"}>
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="employees">Employee salaries</TabsTrigger>
          <TabsTrigger value="components">Components</TabsTrigger>
        </TabsList>
        <TabsContent value="employees" className="pt-2"><Employees lookups={lookups} /></TabsContent>
        <TabsContent value="components" className="pt-2"><Components manage={manage} /></TabsContent>
      </Tabs>
    </HrPage>
  );
}
