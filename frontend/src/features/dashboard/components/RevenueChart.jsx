"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import { useIsMobile } from "@/hooks/use-mobile";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChartEmpty, FilterPills } from "@/components/common/ChartParts";
import { primaryCurrency } from "@/features/dashboard/utils/formatMoney";

const chartConfig = {
  revenue: { label: "Revenue" },
  amount: { label: "Paid", color: "var(--chart-1)" },
};

const RANGES = [
  { value: "90d", label: "Last 3 months" },
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
];

const getRangeLabel = (timeRange) => RANGES.find((range) => range.value === timeRange).label;

export function RevenueChart({ series = [], isLoading = false }) {
  const isMobile = useIsMobile();
  // Phones start with the last 7 days, until the user picks a range.
  const [pickedRange, setTimeRange] = React.useState(null);
  const timeRange = pickedRange ?? (isMobile ? "7d" : "90d");

  const currency = React.useMemo(() => {
    const totals = { ETB: 0, USD: 0, EUR: 0, SOS: 0 };
    for (const row of series) {
      for (const key of Object.keys(totals)) {
        totals[key] += Number(row[key] || 0);
      }
    }
    return primaryCurrency(totals);
  }, [series]);

  const filteredData = React.useMemo(() => {
    if (!series?.length) return [];
    const daysToSubtract =
      timeRange === "30d" ? 30 : timeRange === "7d" ? 7 : 90;
    const referenceDate = new Date(series[series.length - 1].date);
    const startDate = new Date(referenceDate);
    startDate.setDate(startDate.getDate() - (daysToSubtract - 1));
    startDate.setHours(0, 0, 0, 0);

    return series
      .filter((item) => new Date(item.date) >= startDate)
      .map((item) => ({
        date: item.date,
        amount: Number(item[currency] || 0),
      }));
  }, [series, timeRange, currency]);

  const total = filteredData.reduce((sum, row) => sum + row.amount, 0);

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Subscription revenue</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            {isLoading
              ? "Loading revenue…"
              : `${total.toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })} ${currency} paid · ${getRangeLabel(timeRange)}`}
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
              if (value != null) setTimeRange(value);
            }}
          >
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select range"
            >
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
        {!isLoading && !total ? (
          <ChartEmpty
            className="h-[250px]"
            title="No revenue in this period"
            description="Confirmed subscription payments appear here."
          />
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-amount)" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="var(--color-amount)" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) =>
                  new Date(value).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) =>
                      new Date(value).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="amount"
                type="monotone"
                fill="url(#fillRevenue)"
                stroke="var(--color-amount)"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
