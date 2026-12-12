import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "../components/HrForm";
import { HrPage, HrTable } from "../components/HrUi";
import { employeeOptions, personName } from "../lib/format";
import { useCan, useHrAction, useHrQuery } from "../lib/useHr";

export default function DepartmentsPage() {
  const manage = useCan()("Manage Departments");
  const { data, loading, error } = useHrQuery("/departments");
  const { data: lookups } = useHrQuery("/lookups");
  const [editing, setEditing] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [run] = useHrAction();

  const columns = [
    { key: "name", header: "Department" },
    { key: "code", header: "Code" },
    { key: "head", header: "Head", text: (r) => (r.Head ? personName(r.Head) : "—") },
    { key: "total", header: "Employees", text: (r) => r.stats?.total },
    { key: "active", header: "Active", text: (r) => r.stats?.active },
    { key: "leave", header: "On leave today", text: (r) => r.stats?.on_leave_today },
    { key: "positions", header: "Positions", text: (r) => r.stats?.positions },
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
            <Button variant="outline" size="sm" onClick={() => setAssigning(r)}>
              Assign
            </Button>
            <Button variant="destructive" size="sm" onClick={() => window.confirm(`Delete ${r.name}?`) && run(`/departments/${r.id}`, undefined, "DELETE")}>
              Delete
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <HrPage
      title="Departments"
      description={data?.unassigned ? `${data.unassigned} employee(s) have no department.` : "Organisation structure and department heads."}
      actions={
        manage ? (
          <Button onClick={() => setEditing({ is_active: true })}>
            <PlusIcon /> Add department
          </Button>
        ) : null
      }
    >
      <HrTable columns={columns} rows={data?.data} loading={loading} error={error} title="Departments" />
      <FormDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit department" : "Add department"}
        initial={editing}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "code", label: "Code" },
          { name: "head_employee_id", label: "Department head", type: "select", full: true, options: employeeOptions(lookups?.employees) },
          { name: "description", label: "Description", type: "textarea" },
          { name: "is_active", label: "Active", type: "checkbox" },
        ]}
        onSubmit={(values) => (editing.id ? run(`/departments/${editing.id}`, values, "PUT") : run("/departments", values))}
      />
      <FormDialog
        open={Boolean(assigning)}
        onClose={() => setAssigning(null)}
        title={`Assign employees to ${assigning?.name || ""}`}
        fields={[
          {
            name: "employee_ids",
            label: "Employees",
            type: "checks",
            options: employeeOptions((lookups?.employees || []).filter((e) => e.department_id !== assigning?.id)),
          },
        ]}
        onSubmit={(values) => run(`/departments/${assigning.id}/assign`, values)}
      />
    </HrPage>
  );
}
