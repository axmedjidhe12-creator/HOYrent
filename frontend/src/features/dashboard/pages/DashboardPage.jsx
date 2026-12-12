import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { selectCurrentUser } from "@/features/auth/store/authSlice";
import {
  useGetPendingVerificationsQuery,
  useGetRentalAdminDashboardQuery,
} from "@/features/rental-admin/api/rentalAdminApiSlice";
import { useGetDashboardOverviewQuery } from "@/features/dashboard/api/dashboardApiSlice";
import {
  FinancialOverview,
  buildFinanceCards,
} from "@/features/dashboard/components/FinancialOverview";
import { RevenueChart } from "@/features/dashboard/components/RevenueChart";
import { mapPendingToTableRows } from "@/features/dashboard/utils/mapDashboardTableData";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { SectionCards } from "@/components/section-cards";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable } from "@/components/data-table";
import { ErrorAlert } from "@/components/error-alert";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";

export default function DashboardPage() {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { canAccess } = usePermissions();

  const canViewAdmin = canAccess([
    "View Admin Dashboard",
    "Manage Verifications",
    "Manage Clients",
  ]);
  const canVerify = canAccess([
    "Manage Verifications",
    "Verify Landlords",
    "Verify Properties",
    "View Admin Dashboard",
  ]);

  const {
    data: metrics,
    isLoading: metricsLoading,
    isError: metricsError,
  } = useGetRentalAdminDashboardQuery(undefined, { skip: !canViewAdmin });

  const {
    data: overview,
    isLoading: overviewLoading,
    isError: overviewError,
  } = useGetDashboardOverviewQuery();

  const {
    data: pending,
    isLoading: pendingLoading,
    isError: pendingError,
  } = useGetPendingVerificationsQuery(undefined, { skip: !canVerify });

  const scope = overview?.scope || (canViewAdmin ? "admin" : "user");
  const finance = canViewAdmin
    ? metrics?.finance || overview?.finance
    : overview?.finance;

  const financeCards = buildFinanceCards({ scope, finance, metrics });
  const tableData = mapPendingToTableRows(pending);
  const isLoading =
    overviewLoading || (canViewAdmin && metricsLoading);

  function handleReview(row) {
    if (!row?.entityType || !row?.entityId) return;
    if (row.entityType === "landlord") {
      dispatch(setEditId({ feature: "landlord", id: row.entityId }));
      navigate("/landlords/detail");
      return;
    }
    dispatch(setEditId({ feature: "property", id: row.entityId }));
    navigate("/properties/detail");
  }

  if (canViewAdmin && metricsError && overviewError) {
    return (
      <ErrorAlert
        title="Failed to load dashboard"
        description="We could not fetch rental administration metrics."
      />
    );
  }

  const subtitle =
    scope === "admin"
      ? "Platform operations and financial overview"
      : scope === "landlord"
        ? "Your subscription, portfolio, and rental income"
        : scope === "tenant"
          ? "Your rental requests and lease summary"
          : "Welcome to your workspace";

  return (
    <PageContainer variant="full">
      <div className="hooy-rise relative overflow-hidden rounded-2xl bg-[#1E3A5F] px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -top-16 -left-10 size-56 rounded-full bg-[#F07C22]/20 blur-3xl" />
        <svg
          className="pointer-events-none absolute -right-6 -bottom-4 hidden opacity-10 sm:block"
          width="260"
          height="120"
          viewBox="0 0 320 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M235 72V34H260V90" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="relative">
          <p className="text-xs font-semibold tracking-wider text-[#F07C22] uppercase">
            Dashboard
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {user?.first_name || user?.username || "there"}
          </h1>
          <p className="mt-1 max-w-2xl text-white/75">{subtitle}.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <div className="@container/main -mx-4 flex flex-1 flex-col gap-4 md:-mx-6 md:gap-6">
          {financeCards?.length ? (
            <SectionCards
              title="Financial overview"
              cards={financeCards}
              isLoading={isLoading}
            />
          ) : null}

          {canViewAdmin ? (
            <SectionCards
              title="Operations"
              metrics={metrics}
              isLoading={metricsLoading}
            />
          ) : null}

          <FinancialOverview
            scope={scope}
            finance={finance}
            isLoading={overviewLoading && !finance}
          />

          {scope === "admin" && finance?.billing?.revenue_series?.length ? (
            <div className="px-4 lg:px-6">
              <RevenueChart
                series={finance.billing.revenue_series}
                isLoading={metricsLoading}
              />
            </div>
          ) : null}

          {canViewAdmin ? (
            <div className="px-4 lg:px-6">
              <ChartAreaInteractive
                data={metrics?.activity || []}
                isLoading={metricsLoading}
              />
            </div>
          ) : null}

          {canVerify ? (
            pendingError ? (
              <div className="px-4 lg:px-6">
                <ErrorAlert
                  title="Failed to load pending verifications"
                  description="The verification queue could not be loaded."
                />
              </div>
            ) : pendingLoading ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : (
              <DataTable data={tableData} onReview={handleReview} />
            )
          ) : null}
        </div>
      )}
    </PageContainer>
  );
}
