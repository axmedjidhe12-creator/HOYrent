import { useNavigate } from "react-router-dom";
import { confirmAction } from "@/lib/confirm";
import { PlusIcon } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { HrPage, HrTable } from "@/features/hr/components/HrUi";
import { label, money } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetPositionsQuery, usePositionActions } from "../api/positionsApi";

export default function PositionsPage() {
  const manage = useCan()("Manage Positions");
  const { data, loading, error } = useGetPositionsQuery();
  const navigate = useNavigate();
  const api = usePositionActions();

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
            <Button variant="outline" size="sm" onClick={() => navigate(`/hr/positions/${r.id}/edit`)}>
              Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={async () => (await confirmAction({ title: `Delete ${r.title}?`, action: "Delete" })) && api.deletePosition(r.id)}>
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
          <Button onClick={() => navigate("/hr/positions/add")}>
            <PlusIcon /> Add position
          </Button>
        ) : null
      }
    >
      <HrTable columns={columns} rows={data} loading={loading} error={error} title="Positions" />
    </HrPage>
  );
}
