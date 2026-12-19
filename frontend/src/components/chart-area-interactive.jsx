"use client"

import * as React from "react"
import { plural } from "@/lib/plural";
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
import { ChartEmpty, FilterPills } from "@/components/common/ChartParts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export const description = "An interactive area chart"

const chartConfig = {
  activity: {
    label: "Activity",
  },
  landlords: {
    label: "Landlords",
    color: "var(--chart-1)",
  },
  properties: {
    label: "Properties",
    color: "var(--chart-2)",
  },
}

const RANGES = [
  { value: "90d", label: "Last 3 months" },
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
];

const getRangeLabel = (timeRange) => RANGES.find((range) => range.value === timeRange).label;

export function ChartAreaInteractive({ data = [], isLoading = false }) {
  const isMobile = useIsMobile()
  // Phones start with the last 7 days, until the user picks a range.
  const [pickedRange, setTimeRange] = React.useState(null);
  const timeRange = pickedRange ?? (isMobile ? "7d" : "90d");

  const filteredData = React.useMemo(() => {
    if (!data?.length) return []

    const daysToSubtract =
      timeRange === "30d" ? 30 : timeRange === "7d" ? 7 : 90
    const referenceDate = new Date(data[data.length - 1].date)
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
              : `${plural(totalActivity, "event")} · ${getRangeLabel(timeRange)}`}
          </span>
          <span className="@[540px]/card:hidden">{getRangeLabel(timeRange)}</span>
        </CardDescription>
        <CardAction>
          <FilterPills
            aria-label="Period"
            value={timeRange}
            onChange={setTimeRange}
            options={RANGES}
            className="hidden @[767px]/card:flex"
          />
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
        {!isLoading && !totalActivity ? (
          <ChartEmpty
            className="h-[250px]"
            title="No activity in this period"
            description="New landlords and properties appear here."
          />
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="fillLandlords" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-landlords)" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="var(--color-landlords)" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="fillProperties" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-properties)" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="var(--color-properties)" stopOpacity={0.05} />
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
              <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
              <Area
                dataKey="properties"
                type="monotone"
                fill="url(#fillProperties)"
                stroke="var(--color-properties)"
                stackId="a" />
              <Area
                dataKey="landlords"
                type="monotone"
                fill="url(#fillLandlords)"
                stroke="var(--color-landlords)"
                stackId="a" />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
