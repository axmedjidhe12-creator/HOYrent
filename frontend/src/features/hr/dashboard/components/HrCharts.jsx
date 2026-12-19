import { translate } from "@/i18n/translate";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { ChartEmpty } from "@/components/common/ChartParts";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { label } from "@/features/hr/lib/format";

/** Fixed series order; see --chart-* in tokens.css. */
const SERIES_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

const seriesConfig = (series) =>
  Object.fromEntries(series.map((s, i) => [s.key, { label: s.label, color: SERIES_COLORS[i % SERIES_COLORS.length] }]));

const monthLabel = (value) =>
  translate(
    new Date(`${value}-01T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "2-digit" })
  );

const compact = (value) => Number(value).toLocaleString("en-US", { notation: "compact" });

/** Chart panel with a table view, so the numbers never depend on colour or hover. */
function ChartPanel({ title, description, rows, columns, empty, children }) {
  const [table, setTable] = useState(false);
  return (
    <ContentPanel title={title} description={description}>
      {empty ? (
        <ChartEmpty />
      ) : (
        <>
          {table ? (
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    {columns.map((c, index) => (
                      <th key={c.key} className={cn("py-1.5 pr-3 text-[13px] font-semibold", index && "text-right")}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row[columns[0].key]} className="border-b last:border-0">
                      {columns.map((c, index) => (
                        <td key={c.key} className={cn("py-1.5 pr-3 tabular-nums", index && "text-right")}>
                          {c.format ? c.format(row[c.key]) : Number(row[c.key] || 0).toLocaleString("en-US")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            children
          )}
          <div className="mt-2 flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => setTable((t) => !t)}>
              {table ? "Show chart" : "Show table"}
            </Button>
          </div>
        </>
      )}
    </ContentPanel>
  );
}

/** One measure across named categories: horizontal bars with the value at the tip. */
export function CategoryChart({ title, description, data = [], valueLabel = "Employees", categoryLabel = "Name" }) {
  const rows = data.map((d) => ({ name: translate(label(d.name)), value: d.value }));
  return (
    <ChartPanel
      title={title}
      description={description}
      rows={rows}
      empty={!rows.length}
      columns={[
        { key: "name", label: categoryLabel, format: (v) => v },
        { key: "value", label: valueLabel },
      ]}
    >
      <ChartContainer
        config={{ value: { label: valueLabel, color: SERIES_COLORS[0] } }}
        className="aspect-auto w-full"
        style={{ height: Math.max(140, rows.length * 34 + 24) }}
      >
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 40 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar isAnimationActive={false} dataKey="value" fill="var(--color-value)" radius={[0, 4, 4, 0]} barSize={18}>
            <LabelList dataKey="value" position="right" className="fill-foreground" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartPanel>
  );
}

/** Monthly series; `stacked` for parts of a whole, otherwise side by side. */
export function MonthlyChart({ title, description, data = [], series, stacked = false }) {
  const empty = !series.length || !data.some((row) => series.some((s) => Number(row[s.key]) > 0));
  return (
    <ChartPanel
      title={title}
      description={description}
      rows={data}
      empty={empty}
      columns={[{ key: "month", label: "Month", format: monthLabel }, ...series]}
    >
      <ChartContainer config={seriesConfig(series)} className="aspect-auto h-64 w-full">
        <BarChart data={data} barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
          <YAxis width={44} tickFormatter={compact} tickLine={false} axisLine={false} allowDecimals={false} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => monthLabel(payload?.[0]?.payload?.month)} />} />
          {series.length > 1 ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
          {series.map((s, index) => (
            <Bar
              key={s.key}
              isAnimationActive={false}
              dataKey={s.key}
              fill={`var(--color-${s.key})`}
              stackId={stacked ? "total" : undefined}
              stroke={stacked ? "var(--card)" : undefined}
              strokeWidth={stacked ? 1.5 : 0}
              radius={!stacked || index === series.length - 1 ? [4, 4, 0, 0] : 0}
              maxBarSize={32}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </ChartPanel>
  );
}
