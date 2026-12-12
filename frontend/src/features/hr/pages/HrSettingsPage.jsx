import { useState } from "react";
import { Link } from "react-router-dom";
import { ContentPanel } from "@/components/common/ContentPanel";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormDialog } from "../components/HrForm";
import { Details, HrPage } from "../components/HrUi";
import { useHrAction, useHrQuery } from "../lib/useHr";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
}));

const yesNo = (value) => (value ? "Yes" : "No");

export default function HrSettingsPage() {
  const { data, loading, error } = useHrQuery("/settings");
  const { data: lookups } = useHrQuery("/lookups");
  const [editing, setEditing] = useState(false);
  const [run] = useHrAction();

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorAlert description={error || "Could not load the settings"} />;

  return (
    <HrPage title="HR settings" description="Rules applied to your organisation." actions={<Button onClick={() => setEditing(true)}>Edit settings</Button>}>
      <ContentPanel title="Payroll and leave">
        <Details
          items={[
            ["Default currency", data.default_currency],
            ["Leave year starts", MONTHS[data.leave_year_start_month - 1]?.label],
            ["Deduct unpaid absences from pay", yesNo(data.deduct_absences)],
            ["Payroll approver must differ from preparer", yesNo(data.require_payroll_dual_control)],
            ["Maximum loan installment (% of basic)", `${Number(data.max_installment_percent)}%`],
            ["Payslip footer", data.payslip_footer],
          ]}
        />
      </ContentPanel>
      <ContentPanel title="Employees">
        <Details
          items={[
            ["Employees can see their salary", yesNo(data.employees_can_view_salary)],
            ["Employees can check in and out", yesNo(data.employees_can_check_in)],
            ["Contract expiry alert (days before)", data.contract_alert_days],
          ]}
        />
      </ContentPanel>
      <ContentPanel title="Other configuration">
        <ul className="list-inside list-disc text-sm">
          <li>
            <Link className="underline" to="/hr/leave">Leave types and entitlements</Link>
          </li>
          <li>
            <Link className="underline" to="/hr/attendance">Working schedules and holidays</Link>
          </li>
          <li>
            <Link className="underline" to="/hr/salary">Salary components, tax and pension rules</Link>
          </li>
        </ul>
      </ContentPanel>
      <FormDialog
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit HR settings"
        initial={data}
        fields={[
          { name: "default_currency", label: "Default currency", type: "select", required: true, options: (lookups?.enums?.currencies || [data.default_currency]).map((c) => ({ value: c, label: c })) },
          { name: "leave_year_start_month", label: "Leave year starts", type: "select", required: true, options: MONTHS },
          { name: "contract_alert_days", label: "Contract alert (days before)", type: "number", step: "1", required: true },
          { name: "max_installment_percent", label: "Max loan installment (% of basic)", type: "number" },
          { name: "deduct_absences", label: "Deduct unpaid absences from pay", type: "checkbox" },
          { name: "require_payroll_dual_control", label: "Approver must differ from preparer", type: "checkbox" },
          { name: "employees_can_view_salary", label: "Employees can see their salary", type: "checkbox" },
          { name: "employees_can_check_in", label: "Employees can check in and out", type: "checkbox" },
          { name: "payslip_footer", label: "Payslip footer", type: "textarea" },
        ]}
        onSubmit={(values) => run("/settings", values, "PUT")}
      />
    </HrPage>
  );
}
