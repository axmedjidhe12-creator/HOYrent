import { StatusBadge } from "@/components/common/StatusBadge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { plural } from "@/lib/plural";
import { cn } from "@/lib/utils";

function formatCount(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return Number(value).toLocaleString();
}

/** A chip for a good count: green when there is something to count, otherwise neutral. */
export function countChip(count, label) {
  return { label, tone: Number(count) > 0 ? "success" : "neutral" };
}

function buildOperationalCards(metrics) {
  const landlordsPending = metrics?.landlords?.pending ?? 0;
  const landlordsVerified = metrics?.landlords?.verified ?? 0;
  const propertiesPending = metrics?.properties?.pending ?? 0;
  const propertiesActive = metrics?.properties?.active ?? 0;
  const propertiesRented = metrics?.properties?.rented ?? 0;
  const queueActive = metrics?.queue?.active ?? 0;
  const usersTotal = metrics?.users?.total ?? 0;

  return [
    {
      description: "Pending Landlords",
      valueLabel: formatCount(landlordsPending),
      chip: countChip(landlordsVerified, `${landlordsVerified} verified`),
      footerTitle:
        landlordsPending > 0
          ? "Verification queue needs attention"
          : "Landlord queue is clear",
      footerHint: `${plural(landlordsVerified, "landlord")} already verified`,
    },
    {
      description: "Pending Properties",
      valueLabel: formatCount(propertiesPending),
      chip: countChip(propertiesActive, `${propertiesActive} active`),
      footerTitle:
        propertiesPending > 0
          ? "Listings awaiting review"
          : "Property queue is clear",
      footerHint: plural(propertiesActive, "active verified listing"),
    },
    {
      description: "Active Queue",
      valueLabel: formatCount(queueActive),
      chip: { label: `${propertiesRented} rented` },
      footerTitle:
        queueActive > 0
          ? "Requests currently in progress"
          : "No active rental requests",
      footerHint: `${plural(propertiesRented, "property", "properties")} marked rented`,
    },
    {
      description: "Total Users",
      valueLabel: formatCount(usersTotal),
      footerTitle: "Accounts on this workspace",
      footerHint: "Landlords, tenants, and staff",
    },
  ];
}

/**
 * KPI cards: the value on top, a caption band below.
 *
 * `chip` ({ label, tone } or { status }) is a plain count or status. The figures
 * have no earlier period to compare with, so no card shows a trend arrow.
 * `featured` fills the top of the card navy.
 */
export function SectionCards({ metrics, cards: cardsProp, isLoading = false, title }) {
  const cards = cardsProp?.length ? cardsProp : buildOperationalCards(metrics);

  return (
    <div className="flex flex-col gap-3">
      {title ? <h2 className="px-4 text-h3 lg:px-6">{title}</h2> : null}
      <div className="grid enter-stagger grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {cards.map((card) => (
          <Card
            key={card.description}
            className={cn("@container/card", card.featured && "gap-0 pt-0")}
          >
            <CardHeader
              className={cn(card.featured && "bg-secondary py-(--card-spacing) text-secondary-foreground")}
            >
              <CardDescription
                className={cn("flex min-h-6 items-center", card.featured && "text-secondary-foreground")}
              >
                {card.description}
              </CardDescription>
              <CardTitle className="col-span-full text-stat font-bold whitespace-nowrap tabular-nums">
                {isLoading ? "…" : (card.valueLabel ?? "—")}
              </CardTitle>
              {card.chip ? (
                <CardAction className="row-span-1">
                  <StatusBadge {...card.chip} />
                </CardAction>
              ) : null}
            </CardHeader>
            <CardFooter className="flex-1 flex-col items-start gap-1 text-sm">
              <div className="font-medium">{card.footerTitle}</div>
              <div className="text-muted-foreground">{card.footerHint}</div>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
