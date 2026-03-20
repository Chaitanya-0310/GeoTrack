"use client";

import { motion } from "framer-motion";
import type { KPI } from "@/lib/types";

const colorMap = {
  cyan: { glow: "#00F5FF", text: "text-cyan-400", border: "border-cyan-500/20" },
  green: { glow: "#39FF14", text: "text-green-400", border: "border-green-500/20" },
  amber: { glow: "#FFB800", text: "text-amber-400", border: "border-amber-500/20" },
  white: { glow: "#E2E8F0", text: "text-slate-200", border: "border-slate-500/20" },
};

interface KPICardProps {
  kpi: KPI;
  index?: number;
}

export function KPICard({ kpi, index = 0 }: KPICardProps) {
  const colors = colorMap[kpi.color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 * index, duration: 0.4 }}
      className={`glass-card p-4 ${colors.border}`}
    >
      <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">
        {kpi.label}
      </div>
      <div
        className={`text-2xl font-black tabular-nums ${colors.text}`}
        style={{
          textShadow: `0 0 20px ${colors.glow}80`,
        }}
      >
        {typeof kpi.value === "number" ? kpi.value.toLocaleString() : kpi.value}
        {kpi.unit && (
          <span className="text-sm font-normal text-slate-500 ml-1">{kpi.unit}</span>
        )}
      </div>
      {kpi.trend !== undefined && (
        <div
          className={`text-xs mt-1 ${kpi.trend >= 0 ? "text-green-400" : "text-red-400"}`}
        >
          {kpi.trend >= 0 ? "↑" : "↓"} {Math.abs(kpi.trend)}% vs last hour
        </div>
      )}
    </motion.div>
  );
}
