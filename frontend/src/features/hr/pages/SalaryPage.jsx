import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormDialog } from "../components/HrForm";
import { Filter, HrPage, HrTable } from "../components/HrUi";
import { Pager } from "../components/Pager";
import { SalaryPanel } from "../components/SalaryPanel";
import { departmentOptions, label, money, options } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

function Employees({ lookups }) {
  const [filters, setFilters] = useState({ search: "", department_id: "", page: 1 });
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value, page: key === "page" ? value : 1 }));
  const { data, loading, error } = useHrQuery("/salary/employees", { ...filters, limit: 50 });
  const [selected, setSelected] = useState(null);

  if (selected) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">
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
        <Input className="w-full sm:w-56" placeholder="Search name or code…" value={filters.search} onChange={(e) => set("search")(e.target.value)} />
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

const bracketsToText = (value) => {
  try {
    return JSON.parse(value || "[]")
      .map((b) => `${b.from}, ${b.to ?? ""}, ${b.rate}`)
      .join("\n");
  } catch {
    return "";
  }
};

const textToBrackets = (text) =>
  String(text || "")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const [from, to, rate] = line.split(",").map((part) => part.trim());
      return { from: from || 0, to: to || null, rate };
    });

function Components({ lookups, manage }) {
  const { data, loading, error } = useHrQuery("/salary/components");
  const [editing, setEditing] = useState(null);
  const [run] = useHrAction();
  const enums = lookups?.enums || {};
  const allCategories = [...(enums.componentCategories?.earning || []), ...(enums.componentCategories?.deduction || [])].filter(
    (c) => !(enums.systemCategories || []).includes(c)
  );

  const describe = (r) =>
    r.calculation === "fixed" ? money(r.default_amount) : r.calculation === "bracket" ? "Brackets" : `${Number(r.rate)}% of ${r.calculation === "percent_of_basic" ? "basic" : "gross"}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        HooyRent does not supply tax or pension rates. Enter your organisation&apos;s rules here and mark unconfirmed ones as estimates.
      </p>
      {manage ? (
        <Button className="self-end" onClick={() => setEditing({ type: "earning", calculation: "fixed", is_active: true, is_taxable: true })}>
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
                  <Button variant="outline" size="sm" onClick={() => setEditing({ ...r, bracket_lines: bracketsToText(r.brackets) })}>
                    Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => window.confirm(`Delete ${r.name}?`) && run(`/salary/components/${r.id}`, undefined, "DELETE")}>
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
      <FormDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit component" : "Add component"}
        initial={editing}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "code", label: "Code", required: true },
          { name: "type", label: "Type", type: "select", required: true, options: options(["earning", "deduction"]) },
          { name: "category", label: "Category", type: "select", required: true, options: options(allCategories) },
          { name: "calculation", label: "Calculation", type: "select", required: true, options: options(enums.componentCalculations) },
          { name: "default_amount", label: "Default amount", type: "number", show: (v) => v.calculation === "fixed" },
          { name: "rate", label: "Rate (%)", type: "number", show: (v) => v.calculation?.startsWith("percent") },
          {
            name: "bracket_lines",
            label: "Brackets — one per line: from, to, rate%",
            type: "textarea",
            hint: "Leave “to” empty for the last bracket. Example: 0, 600, 0",
            show: (v) => v.calculation === "bracket",
          },
          { name: "applies_to_all", label: "Apply to every employee", type: "checkbox" },
          { name: "is_taxable", label: "Taxable earning", type: "checkbox" },
          { name: "is_estimate", label: "Estimate (not an approved statutory rate)", type: "checkbox" },
          { name: "is_active", label: "Active", type: "checkbox" },
        ]}
        onSubmit={(values) => {
          const { bracket_lines, ...body } = values;
          if (body.calculation === "bracket") body.brackets = textToBrackets(bracket_lines);
          return editing.id ? run(`/salary/components/${editing.id}`, body, "PUT") : run("/salary/components", body);
        }}
      />
    </div>
  );
}

export default function SalaryPage() {
  const manage = useCan()("Manage Salary");
  const { data: lookups } = useHrQuery("/lookups");
  return (
    <HrPage title="Salary & compensation" description="Basic salaries, allowances, deductions and salary history. Restricted information.">
      <Tabs defaultValue="employees">
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="employees">Employee salaries</TabsTrigger>
          <TabsTrigger value="components">Components</TabsTrigger>
        </TabsList>
        <TabsContent value="employees" className="pt-2"><Employees lookups={lookups} /></TabsContent>
        <TabsContent value="components" className="pt-2"><Components lookups={lookups} manage={manage} /></TabsContent>
      </Tabs>
    </HrPage>
  );
}
