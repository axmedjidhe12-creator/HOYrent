"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

export const description = "An interactive area chart"

const chartConfig = {
  activity: {
    label: "Activity",
  },
  landlords: {
    label: "Landlords",
    color: "var(--primary)",
  },
  properties: {
    label: "Properties",
    color: "var(--primary)",
  },
}

function getRangeLabel(timeRange) {
  if (timeRange === "30d") return "Last 30 days"
  if (timeRange === "7d") return "Last 7 days"
  return "Last 3 months"
}

export function ChartAreaInteractive({ data = [], isLoading = false }) {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("90d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  const filteredData = React.useMemo(() => {
    if (!data?.length) return []

    const daysToSubtract =
      timeRange === "30d" ? 30 : timeRange === "7d" ? 7 : 90
    const referenceDate = new Date(data[data.length - 1]?.date || Date.now())
    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - (daysToSubtract - 1))
    startDate.setHours(0, 0, 0, 0)

    return data.filter((item) => new Date(item.date) >= startDate)
  }, [data, timeRange])

  const totalActivity = filteredData.reduce(
    (sum, item) => sum + (item.landlords || 0) + (item.properties || 0),
    0
  )

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Verification Activity</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            {isLoading
              ? "Loading activity…"
              : `${totalActivity.toLocaleString()} events · ${getRangeLabel(timeRange)}`}
          </span>
          <span className="@[540px]/card:hidden">{getRangeLabel(timeRange)}</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            multiple={false}
            value={timeRange ? [timeRange] : []}
            onValueChange={(value) => {
              setTimeRange(value[0] ?? "90d")
            }}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex">
            <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
            <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
            <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
          </ToggleGroup>
          <Select
            value={timeRange}
            onValueChange={(value) => {
              if (value !== null) {
                setTimeRange(value)
              }
            }}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value">
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillLandlords" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-landlords)" stopOpacity={1.0} />
                <stop offset="95%" stopColor="var(--color-landlords)" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="fillProperties" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-properties)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-properties)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(value)
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                });
              }} />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => {
                    return new Date(value).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    });
                  }}
                  indicator="dot" />
              } />
            <Area
              dataKey="properties"
              type="natural"
              fill="url(#fillProperties)"
              stroke="var(--color-properties)"
              stackId="a" />
            <Area
              dataKey="landlords"
              type="natural"
              fill="url(#fillLandlords)"
              stroke="var(--color-landlords)"
              stackId="a" />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
