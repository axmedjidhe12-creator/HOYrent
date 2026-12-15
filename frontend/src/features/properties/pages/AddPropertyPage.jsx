import { Link, useNavigate } from "react-router-dom";
import { plural } from "@/lib/plural";
import { ArrowLeftIcon } from "lucide-react";
import AddProperty from "../components/AddProperty";
import { useGetMySubscriptionQuery } from "@/features/subscriptions/api/subscriptionsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Spinner } from "@/components/ui/spinner";

export default function AddPropertyPage() {
  const navigate = useNavigate();
  const { canAccess, isSuperAdmin } = usePermissions();
  const canViewSubscription = canAccess([
    "View Subscription",
    "Manage Own Subscription",
    "Manage Subscriptions",
  ]);

  const { data: me, isLoading } = useGetMySubscriptionQuery(undefined, {
    skip: !canViewSubscription || isSuperAdmin,
  });

  const usage = me?.usage;
  const hasActivePlan = ["active", "trialing"].includes(
    me?.subscription?.status
  );
  const slotsFull =
    usage?.limit != null && Number(usage.current) >= Number(usage.limit);
  const atLimit =
    !isLoading &&
    !isSuperAdmin &&
    canViewSubscription &&
    (!hasActivePlan || slotsFull);

  return (
    <PageContainer variant="narrow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-h1">Add Property</h1>
          <p className="text-muted-foreground">
            Submit a new listing with photos for inspection and verification.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/properties")}>
          <ArrowLeftIcon />
          Back to properties
        </Button>
      </div>

      {canViewSubscription && !isSuperAdmin ? (
        isLoading ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : (
          <ContentPanel
            title="Subscription usage"
            description={
              atLimit
                ? "Upgrade or activate a plan before adding more properties."
                : "Slots remaining on your current plan."
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                {usage?.current ?? 0}
                {usage?.limit == null
                  ? " / Unlimited properties"
                  : ` / ${plural(usage.limit, "property", "properties")}`}
                {me?.plan?.name ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · {me.plan.name}
                  </span>
                ) : null}
              </p>
              {atLimit ? (
                <Button nativeButton={false} render={<Link to="/subscription" />}>
                  Manage subscription
                </Button>
              ) : null}
            </div>
          </ContentPanel>
        )
      ) : null}

      {atLimit && !isLoading ? (
        <p className="text-sm text-muted-foreground">
          Property creation is disabled until you have an active plan with
          available slots.{" "}
          <Link to="/subscription" className="underline underline-offset-4">
            View subscription plans
          </Link>
          .
        </p>
      ) : (
        <AddProperty
          onSuccess={() => navigate("/properties")}
          disabled={atLimit}
        />
      )}
    </PageContainer>
  );
}
