"use client"

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { formatAnalyticsPercentage } from "@/lib/analytics"
import type {
  FunnelStage,
  StatusDistributionPoint,
  TimeSeriesPoint,
} from "@/types/analytics"
import type { ApplicationStatus } from "@/types/domain"

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: "var(--status-applied)",
  screening: "var(--status-screening)",
  interview: "var(--status-interview)",
  "technical-test": "var(--status-technical)",
  offer: "var(--status-offer)",
  rejected: "var(--status-rejected)",
}

interface TimeSeriesTooltipEntry {
  value?: number | string
  payload?: TimeSeriesPoint
}

function TimeSeriesTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly TimeSeriesTooltipEntry[]
}) {
  if (!active || !payload?.length) return null

  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      <p className="text-[11px] font-medium text-muted-foreground">
        {point.label}
      </p>
      <p className="mt-1 text-xs">
        <span className="font-semibold">{point.applications}</span>{" "}
        {point.applications === 1 ? "application" : "applications"}
      </p>
      <p className="text-xs">
        <span className="font-semibold">{point.interviews}</span>{" "}
        {point.interviews === 1 ? "interview" : "interviews"}
      </p>
    </div>
  )
}

export function ApplicationsOverTimeChart({
  data,
}: {
  data: TimeSeriesPoint[]
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={18}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            width={38}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <Tooltip
            content={<TimeSeriesTooltip />}
            cursor={{ stroke: "var(--border)" }}
          />
          <Area
            type="monotone"
            dataKey="applications"
            name="Applications"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="var(--chart-1)"
            fillOpacity={0.16}
            dot={data.length === 1 ? { r: 3 } : false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="interviews"
            name="Interviews"
            stroke="var(--chart-3)"
            strokeWidth={2}
            dot={data.length === 1 ? { r: 3 } : false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

interface FunnelTooltipEntry {
  value?: number | string
  payload?: FunnelStage
}

function FunnelTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly FunnelTooltipEntry[]
}) {
  if (!active || !payload?.length) return null

  const stage = payload[0]?.payload
  if (!stage) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      <p className="text-[11px] font-medium text-muted-foreground">
        {stage.label}
      </p>
      <p className="mt-1 text-sm font-semibold">
        {stage.count} {stage.count === 1 ? "application" : "applications"}
      </p>
      <p className="text-[11px] text-muted-foreground">
        {formatAnalyticsPercentage(stage.conversionFromPrevious)}% from
        previous stage
      </p>
    </div>
  )
}

export function FunnelChart({ data }: { data: FunnelStage[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 32, left: 4, bottom: 4 }}
          accessibilityLayer
        >
          <XAxis type="number" hide />
          <YAxis
            dataKey="label"
            type="category"
            width={82}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <Tooltip
            content={<FunnelTooltip />}
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          />
          <Bar
            dataKey="count"
            name="Applications"
            barSize={20}
            radius={[0, 6, 6, 0]}
            isAnimationActive={false}
          >
            {data.map((stage) => (
              <Cell key={stage.status} fill={STATUS_COLORS[stage.status]} />
            ))}
            <LabelList
              dataKey="count"
              position="right"
              fill="var(--foreground)"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

interface StatusTooltipEntry {
  value?: number | string
  payload?: StatusDistributionPoint
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly StatusTooltipEntry[]
}) {
  if (!active || !payload?.length) return null

  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      <p className="text-[11px] font-medium text-muted-foreground">
        {point.label}
      </p>
      <p className="mt-1 text-sm font-semibold">
        {point.count} {point.count === 1 ? "application" : "applications"}
      </p>
      <p className="text-[11px] text-muted-foreground">
        {formatAnalyticsPercentage(point.percentage)}% of applications
      </p>
    </div>
  )
}

export function StatusDistributionChart({
  data,
}: {
  data: StatusDistributionPoint[]
}) {
  const visible = data.filter((point) => point.count > 0)

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart accessibilityLayer>
          <Pie
            data={visible}
            dataKey="count"
            nameKey="label"
            innerRadius="55%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {visible.map((point) => (
              <Cell
                key={point.status}
                fill={STATUS_COLORS[point.status]}
              />
            ))}
          </Pie>
          <Tooltip content={<StatusTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
