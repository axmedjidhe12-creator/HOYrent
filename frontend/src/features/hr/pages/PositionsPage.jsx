import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "../components/HrForm";
import { HrPage, HrTable } from "../components/HrUi";
import { departmentOptions, label, money, options } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

export default function PositionsPage() {
  const manage = useCan()("Manage Positions");
  const { data, loading, error } = useHrQuery("/positions");
  const { data: lookups } = useHrQuery("/lookups");
  const [editing, setEditing] = useState(null);
  const [run] = useHrAction();

  const columns = [
    { key: "title", header: "Position" },
    { key: "department", header: "Department", text: (r) => r.Department?.name },
    { key: "level", header: "Level", text: (r) => label(r.level) },
    {
      key: "range",
      header: "Salary range",
      text: (r) => (r.salary_min || r.salary_max ? `${money(r.salary_min, r.currency)} – ${money(r.salary_max)}` : "—"),
    },
    { key: "employee_count", header: "Employees" },
    { key: "status", header: "Status", text: (r) => (r.is_active ? "Active" : "Inactive"), render: (r) => <StatusBadge status={r.is_active ? "active" : "inactive"} /> },
    {
      key: "actions",
      header: "",
      render: (r) =>
        manage ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(r)}>
              Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={() => window.confirm(`Delete ${r.title}?`) && run(`/positions/${r.id}`, undefined, "DELETE")}>
              Delete
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <HrPage
      title="Positions"
      description="Job positions, responsibilities and salary ranges."
      actions={
        manage ? (
          <Button onClick={() => setEditing({ is_active: true, currency: "ETB" })}>
            <PlusIcon /> Add position
          </Button>
        ) : null
      }
    >
      <HrTable columns={columns} rows={data} loading={loading} error={error} title="Positions" />
      <FormDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit position" : "Add position"}
        size="sm:max-w-2xl"
        initial={editing}
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "department_id", label: "Department", type: "select", options: departmentOptions(lookups?.departments) },
          { name: "level", label: "Level", type: "select", options: options(lookups?.enums?.positionLevels) },
          { name: "currency", label: "Currency", type: "select", options: options(lookups?.enums?.currencies) },
          { name: "salary_min", label: "Minimum salary", type: "number" },
          { name: "salary_max", label: "Maximum salary", type: "number" },
          { name: "description", label: "Description", type: "textarea" },
          { name: "responsibilities", label: "Responsibilities", type: "textarea" },
          { name: "qualifications", label: "Required qualifications", type: "textarea" },
          { name: "is_active", label: "Active", type: "checkbox" },
        ]}
        onSubmit={(values) => (editing.id ? run(`/positions/${editing.id}`, values, "PUT") : run("/positions", values))}
      />
    </HrPage>
  );
}
