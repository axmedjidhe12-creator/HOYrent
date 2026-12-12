import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TrendingUpIcon, TrendingDownIcon } from "lucide-react"

function formatCount(value) {
  if (value == null || Number.isNaN(Number(value))) return "—"
  return Number(value).toLocaleString()
}

function buildOperationalCards(metrics) {
  const landlordsPending = metrics?.landlords?.pending ?? 0
  const landlordsVerified = metrics?.landlords?.verified ?? 0
  const propertiesPending = metrics?.properties?.pending ?? 0
  const propertiesActive = metrics?.properties?.active ?? 0
  const propertiesRented = metrics?.properties?.rented ?? 0
  const queueActive = metrics?.queue?.active ?? 0
  const usersTotal = metrics?.users?.total ?? 0

  return [
    {
      description: "Pending Landlords",
      valueLabel: formatCount(landlordsPending),
      badge: `${landlordsVerified} verified`,
      trendUp: landlordsPending === 0,
      footerTitle:
        landlordsPending > 0
          ? "Verification queue needs attention"
          : "Landlord queue is clear",
      footerHint: `${formatCount(landlordsVerified)} landlords already verified`,
    },
    {
      description: "Pending Properties",
      valueLabel: formatCount(propertiesPending),
      badge: `${propertiesActive} active`,
      trendUp: propertiesPending === 0,
      footerTitle:
        propertiesPending > 0
          ? "Listings awaiting review"
          : "Property queue is clear",
      footerHint: `${formatCount(propertiesActive)} active verified listings`,
    },
    {
      description: "Active Queue",
      valueLabel: formatCount(queueActive),
      badge: `${propertiesRented} rented`,
      trendUp: queueActive > 0,
      footerTitle:
        queueActive > 0
          ? "Requests currently in progress"
          : "No active rental requests",
      footerHint: `${formatCount(propertiesRented)} properties marked rented`,
    },
    {
      description: "Total Users",
      valueLabel: formatCount(usersTotal),
      badge: "platform",
      trendUp: true,
      footerTitle: "Accounts on this workspace",
      footerHint: "Landlords, tenants, and staff",
    },
  ]
}

export function SectionCards({
  metrics,
  cards: cardsProp,
  isLoading = false,
  title,
}) {
  const cards = cardsProp?.length ? cardsProp : buildOperationalCards(metrics)

  return (
    <div className="flex flex-col gap-3">
      {title ? (
        <h2 className="px-4 text-sm font-semibold text-muted-foreground lg:px-6">
          {title}
        </h2>
      ) : null}
      <div
        className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
        {cards.map((card) => {
          const TrendIcon = card.trendUp ? TrendingUpIcon : TrendingDownIcon
          const display =
            card.valueLabel ??
            (card.value != null ? formatCount(card.value) : "—")
          return (
            <Card key={card.description} className="@container/card">
              <CardHeader>
                <CardDescription>{card.description}</CardDescription>
                <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                  {isLoading ? "…" : display}
                </CardTitle>
                <CardAction>
                  <Badge variant="outline">
                    <TrendIcon />
                    {card.badge}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardFooter className="flex-col items-start gap-1.5 text-sm">
                <div className="line-clamp-1 flex gap-2 font-medium">
                  {card.footerTitle}{" "}
                  <TrendIcon className="size-4" />
                </div>
                <div className="text-muted-foreground">{card.footerHint}</div>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
