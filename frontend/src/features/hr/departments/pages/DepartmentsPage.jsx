import { useState } from "react";
import { plural } from "@/lib/plural";
import { confirmAction } from "@/lib/confirm";
import { useNavigate } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/features/hr/components/HrForm";
import { HrPage, HrTable } from "@/features/hr/components/HrUi";
import { employeeOptions, personName } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetLookupsQuery } from "@/features/hr/api/lookupsApi";
import { useDepartmentActions, useGetDepartmentsQuery } from "../api/departmentsApi";

export default function DepartmentsPage() {
  const manage = useCan()("Manage Departments");
  const { data, loading, error } = useGetDepartmentsQuery();
  const { data: lookups } = useGetLookupsQuery();
  const navigate = useNavigate();
  const [assigning, setAssigning] = useState(null);
  const api = useDepartmentActions();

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
            <Button variant="outline" size="sm" onClick={() => navigate(`/hr/departments/${r.id}/edit`)}>
              Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAssigning(r)}>
              Assign
            </Button>
            <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Delete ${r.name}?`, action: "Delete" })) && api.deleteDepartment(r.id)}>
              Delete
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <HrPage
      title="Departments"
      description={data?.unassigned ? `${plural(data.unassigned, "employee")} without a department.` : "Organisation structure and department heads."}
      actions={
        manage ? (
          <Button onClick={() => navigate("/hr/departments/add")}>
            <PlusIcon /> Add department
          </Button>
        ) : null
      }
    >
      <HrTable columns={columns} rows={data?.data} loading={loading} error={error} title="Departments" />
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
        onSubmit={(values) => api.assignManager(assigning.id, values)}
      />
    </HrPage>
  );
}
