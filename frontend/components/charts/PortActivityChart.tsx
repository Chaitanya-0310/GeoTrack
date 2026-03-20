"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { usePortActivity } from "@/lib/api";

// Generate mock hourly data if real data unavailable
function mockHourlyData() {
  return Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, "0")}:00`,
    vessel_count: Math.floor(20 + Math.random() * 60 + Math.sin((h / 24) * Math.PI * 2) * 20),
  }));
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-2 text-xs">
      <div className="text-slate-400">{label}</div>
      <div className="text-cyan-400 font-semibold">{payload[0]?.value} vessels</div>
    </div>
  );
}

export function PortActivityChart() {
  const { data: activity = [] } = usePortActivity();

  // Aggregate by hour if real data, else mock
  const chartData =
    activity.length > 0
      ? activity.slice(0, 24).map((a: any) => ({
          hour: new Date(a.hour).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          vessel_count: a.vessel_count,
        }))
      : mockHourlyData();

  const max = Math.max(...chartData.map((d) => d.vessel_count), 1);

  return (
    <ResponsiveContainer width="100%" height={120}>
      <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
        <XAxis
          dataKey="hour"
          tick={{ fill: "#64748B", fontSize: 9 }}
          tickLine={false}
          axisLine={false}
          interval={5}
        />
        <YAxis tick={{ fill: "#64748B", fontSize: 9 }} tickLine={false} axisLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,245,255,0.05)" }} />
        <Bar dataKey="vessel_count" radius={[2, 2, 0, 0]}>
          {chartData.map((d, i) => (
            <Cell
              key={i}
              fill={`rgba(0, ${Math.round(150 + 105 * (d.vessel_count / max))}, ${Math.round(200 + 55 * (d.vessel_count / max))}, 0.8)`}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
