"use client"

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { pluralize } from "@/lib/format"
import type { WeeklyActivityPoint } from "@/types/analytics"

interface ActivityTooltipEntry {
  value?: number | string
  payload?: WeeklyActivityPoint
}

function ActivityTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly ActivityTooltipEntry[]
}) {
  if (!active || !payload?.length) return null

  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      <p className="text-[11px] font-medium text-muted-foreground">
        Week of {point.label}
      </p>
      <p className="mt-0.5 text-sm font-semibold">
        {pluralize(Number(payload[0]?.value ?? 0), "application")}
      </p>
    </div>
  )
}

export function ActivityChart({ data }: { data: WeeklyActivityPoint[] }) {
  return (
    <div className="h-[248px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 4, left: -22, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            <linearGradient id="trackora-activity-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={10}
            minTickGap={18}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            width={38}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
            content={<ActivityTooltip />}
          />
          <Area
            type="monotone"
            dataKey="applications"
            name="Applications"
            stroke="var(--chart-1)"
            strokeWidth={2.4}
            fill="url(#trackora-activity-fill)"
            dot={false}
            isAnimationActive={false}
            activeDot={{
              r: 4.5,
              fill: "var(--chart-1)",
              stroke: "var(--card)",
              strokeWidth: 3,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
