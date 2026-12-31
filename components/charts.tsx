"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS = { stroke: "#5c6577", fontSize: 11 };
const TOOLTIP_STYLE = {
  background: "rgba(9,13,25,0.94)",
  border: "1px solid rgba(137,147,168,0.25)",
  borderRadius: 12,
  fontSize: 12,
  color: "#f3f5fa",
};

export function AreaTrend({
  data,
  xKey,
  yKey,
  accent = "#4285FF",
  height = 220,
  unit = "",
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  accent?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={`area-${yKey}-${accent}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity={0.5} />
              <stop offset="100%" stopColor={accent} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(137,147,168,0.1)" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}${unit}`, yKey]} />
          <Area type="monotone" dataKey={yKey} stroke={accent} strokeWidth={2} fill={`url(#area-${yKey}-${accent})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarSeries({
  data,
  xKey,
  yKey,
  accent = "#26D9FF",
  height = 220,
  unit = "",
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  accent?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(137,147,168,0.1)" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}${unit}`, yKey]} cursor={{ fill: "rgba(66,133,255,0.08)" }} />
          <Bar dataKey={yKey} radius={[6, 6, 0, 0]} fill={accent} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MultiLine({
  data,
  xKey,
  series,
  height = 240,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: { key: string; label: string; accent: string }[];
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(137,147,168,0.1)" vertical={false} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8993a8" }} />
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.accent} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const DONUT_COLORS = ["#4285FF", "#8657FF", "#26D9FF", "#C05BFF", "#7FE6FF", "#5B8CFF", "#A78BFA", "#22D3EE"];

export function DonutSplit({
  data,
  nameKey,
  valueKey,
  height = 240,
  unit = "min",
}: {
  data: { [key: string]: string | number }[];
  nameKey: string;
  valueKey: string;
  height?: number;
  unit?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            innerRadius="56%"
            outerRadius="82%"
            paddingAngle={3}
            stroke="rgba(5,6,11,0.7)"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value, name) => [`${value} ${unit}`, String(name)]} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8993a8" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RadarSubjects({
  data,
  height = 300,
  accent = "#8657FF",
}: {
  data: { subject: string; percent: number }[];
  height?: number;
  accent?: string;
}) {
  const short = data.map((d) => ({ ...d, subject: d.subject.length > 16 ? `${d.subject.slice(0, 15)}…` : d.subject }));
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <RadarChart data={short} outerRadius="72%">
          <PolarGrid stroke="rgba(137,147,168,0.18)" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: "#8993a8", fontSize: 10 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: "#5c6577", fontSize: 9 }} axisLine={false} />
          <Radar dataKey="percent" stroke={accent} fill={accent} fillOpacity={0.32} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}%`, "Completion"]} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
