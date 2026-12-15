import { Link, useNavigate } from "react-router-dom";
import { ContentPanel } from "@/components/common/ContentPanel";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Details, HrPage } from "@/features/hr/components/HrUi";
import { MONTHS } from "../components/settingsFields";
import { useGetHrSettingsQuery } from "../api/settingsApi";

const yesNo = (value) => (value ? "Yes" : "No");

export default function HrSettingsPage() {
  const { data, loading, error } = useGetHrSettingsQuery();
  const navigate = useNavigate();

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorAlert description={error || "Could not load the settings"} />;

  return (
    <HrPage title="HR settings" description="Rules applied to your organisation." actions={<Button onClick={() => navigate("/hr/settings/edit")}>Edit settings</Button>}>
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
            <Link className="inline-block py-1 underline" to="/hr/leave">Leave types and entitlements</Link>
          </li>
          <li>
            <Link className="inline-block py-1 underline" to="/hr/attendance">Working schedules and holidays</Link>
          </li>
          <li>
            <Link className="inline-block py-1 underline" to="/hr/salary">Salary components, tax and pension rules</Link>
          </li>
        </ul>
      </ContentPanel>
    </HrPage>
  );
}
