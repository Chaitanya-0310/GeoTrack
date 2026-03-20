"use client";

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { FleetSummary } from "@/lib/types";

const COLORS: Record<string, string> = {
  Cargo: "#00F5FF",
  Tanker: "#FFB800",
  Passenger: "#39FF14",
  Fishing: "#FF6432",
  Tug: "#a855f7",
  Other: "#64748B",
};

const FALLBACK_DATA: FleetSummary[] = [
  { vessel_type: "Cargo", count: 612, avg_speed: 12.4, countries_visited: 34 },
  { vessel_type: "Tanker", count: 287, avg_speed: 11.2, countries_visited: 28 },
  { vessel_type: "Passenger", count: 143, avg_speed: 18.6, countries_visited: 19 },
  { vessel_type: "Fishing", count: 98, avg_speed: 6.8, countries_visited: 12 },
  { vessel_type: "Tug", count: 76, avg_speed: 8.1, countries_visited: 8 },
  { vessel_type: "Other", count: 31, avg_speed: 9.3, countries_visited: 5 },
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="glass-card p-2 text-xs">
      <div className="font-semibold" style={{ color: COLORS[d.vessel_type] ?? "#E2E8F0" }}>
        {d.vessel_type}
      </div>
      <div className="text-slate-400">{d.count} vessels</div>
      <div className="text-slate-400">Avg {d.avg_speed?.toFixed(1)} kn</div>
    </div>
  );
}

interface FleetTypeDonutProps {
  data?: FleetSummary[];
}

export function FleetTypeDonut({ data }: FleetTypeDonutProps) {
  const chartData = data && data.length > 0 ? data : FALLBACK_DATA;

  return (
    <ResponsiveContainer width="100%" height={160}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={40}
          outerRadius={65}
          paddingAngle={2}
          dataKey="count"
          nameKey="vessel_type"
        >
          {chartData.map((entry, i) => (
            <Cell
              key={entry.vessel_type}
              fill={COLORS[entry.vessel_type] ?? "#64748B"}
              stroke="transparent"
              style={{
                filter: `drop-shadow(0 0 4px ${COLORS[entry.vessel_type] ?? "#64748B"}80)`,
              }}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          iconType="circle"
          iconSize={6}
          formatter={(value) => (
            <span style={{ color: "#94A3B8", fontSize: 10 }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
