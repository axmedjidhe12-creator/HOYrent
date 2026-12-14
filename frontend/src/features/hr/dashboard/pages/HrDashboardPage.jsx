import { Link } from "react-router-dom";
import { CalendarCheckIcon, CalendarPlusIcon, ClipboardCheckIcon, UserPlusIcon, WalletIcon } from "lucide-react";
import { ContentPanel } from "@/components/common/ContentPanel";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CategoryChart, MonthlyChart } from "@/features/hr/dashboard/components/HrCharts";
import { HrPage, Stat } from "@/features/hr/components/HrUi";
import { day, label, money } from "@/features/hr/lib/format";
import { useCan } from "@/features/hr/lib/useHr";
import { useGetHrDashboardQuery } from "../api/dashboardApi";

const QUICK_ACTIONS = [
  { title: "Add employee", to: "/hr/employees/add", icon: UserPlusIcon, permissions: ["Add Employees"] },
  { title: "Register attendance", to: "/hr/attendance/add", icon: CalendarCheckIcon, permissions: ["Manage Attendance"] },
  { title: "Create leave request", to: "/hr/leave/add", icon: CalendarPlusIcon, permissions: ["Approve Leave"] },
  { title: "Create payroll", to: "/hr/payroll/add", icon: WalletIcon, permissions: ["Create Payroll"] },
  { title: "Pending approvals", to: "/hr/leave?status=pending", icon: ClipboardCheckIcon, permissions: ["Approve Leave"] },
];

// The dashboard only returns the figures this user is permitted to see.
export default function HrDashboardPage() {
  const can = useCan();
  const { data, loading, error } = useGetHrDashboardQuery();

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorAlert description={error || "Could not load the dashboard"} />;

  const actions = QUICK_ACTIONS.filter((a) => can(...a.permissions));
  const today = data.attendanceToday;
  const has = (value) => value !== undefined && value !== null;

  return (
    <HrPage
      title="HR Dashboard"
      description={data.scope === "team" ? "Figures for your department." : "Figures for your organisation."}
      actions={actions.map(({ title, to, icon: Icon }) => (
        <Button key={title} variant="outline" nativeButton={false} render={<Link to={to} />}>
          <Icon /> {title}
        </Button>
      ))}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat title="Total employees" value={data.employees.total} />
        <Stat title="Active" value={data.employees.active} />
        <Stat title="Inactive" value={data.employees.inactive} />
        <Stat title="New" value={data.employees.new_employees} hint="Hired in the last 30 days" />
        {has(data.employees.on_leave) ? <Stat title="On leave today" value={data.employees.on_leave} /> : null}
        {has(data.pendingLeave) ? <Stat title="Pending leave requests" value={data.pendingLeave} /> : null}
        {has(data.absences) ? <Stat title="Absences" value={data.absences} hint="This month" /> : null}
        {has(data.lateArrivals) ? <Stat title="Late arrivals" value={data.lateArrivals} hint="This month" /> : null}
        {data.monthlySalary?.map((s) => (
          <Stat key={s.currency} title={`Monthly basic salaries (${s.currency})`} value={money(s.total)} />
        ))}
        {data.payroll ? (
          <>
            <Stat title="Pending payroll runs" value={data.payroll.pending} />
            <Stat title="Completed payroll runs" value={data.payroll.completed} />
            <Stat
              title="Payment status"
              value={data.payroll.paymentStatus.awaiting + data.payroll.paymentStatus.partially_paid}
              hint={`Unpaid ${data.payroll.paymentStatus.awaiting} · partial ${data.payroll.paymentStatus.partially_paid} · paid ${data.payroll.paymentStatus.paid}`}
            />
          </>
        ) : null}
      </div>

      {today ? (
        <ContentPanel title="Attendance today">
          {Object.keys(today).length ? (
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              {Object.entries(today).map(([status, count]) => (
                <p key={status} className="text-sm">
                  <span className="text-lg font-semibold tabular-nums">{count}</span>{" "}
                  <span className="text-muted-foreground">{label(status)}</span>
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No attendance recorded today.</p>
          )}
        </ContentPanel>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <CategoryChart title="Employees by department" data={data.byDepartment} categoryLabel="Department" />
        <CategoryChart title="Employees by employment type" data={data.byType} categoryLabel="Type" />
        {data.attendanceTrend ? (
          <MonthlyChart
            title="Monthly attendance"
            description="Recorded days, last six months"
            data={data.attendanceTrend}
            stacked
            series={[
              { key: "present", label: "Present" },
              { key: "late", label: "Late" },
              { key: "absent", label: "Absent" },
              { key: "on_leave", label: "On leave" },
            ]}
          />
        ) : null}
        {data.attendanceBreakdown ? (
          <CategoryChart title="Attendance status this month" data={data.attendanceBreakdown} valueLabel="Days" categoryLabel="Status" />
        ) : null}
        {data.payrollTrend ? (
          data.payrollCurrencies.length ? (
            // One chart per currency: amounts in different currencies never share an axis.
            data.payrollCurrencies.map((currency) => (
              <MonthlyChart
                key={currency}
                title={`Payroll expenditure (${currency})`}
                description="Net pay of finalised payroll"
                data={data.payrollTrend}
                series={[{ key: currency, label: currency }]}
              />
            ))
          ) : (
            <MonthlyChart title="Payroll expenditure" description="Net pay of finalised payroll" data={[]} series={[]} />
          )
        ) : null}
        {data.recruitmentTrend ? (
          <MonthlyChart
            title="Recruitment"
            description="Last six months"
            data={data.recruitmentTrend}
            series={[
              { key: "applications", label: "Applications" },
              { key: "hires", label: "Hires" },
            ]}
          />
        ) : null}
        {data.leaveStats ? (
          <CategoryChart title="Approved leave this year" data={data.leaveStats} valueLabel="Days" categoryLabel="Leave type" />
        ) : null}
        {data.expiringContracts ? (
          <ContentPanel title="Expiring contracts" description={`Ending within ${data.contractAlertDays} days`}>
            {data.expiringContracts.length ? (
              <ul className="flex max-h-64 flex-col divide-y overflow-auto text-sm">
                {data.expiringContracts.map((c) => (
                  <li key={c.id} className="flex justify-between gap-3 py-2">
                    <Link className="hover:underline" to={`/hr/employees/${c.id}`}>
                      {c.name} ({c.code})
                    </Link>
                    <span className="text-muted-foreground tabular-nums">{day(c.contract_end_date)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No contracts are about to expire.</p>
            )}
          </ContentPanel>
        ) : null}
      </div>
    </HrPage>
  );
}
