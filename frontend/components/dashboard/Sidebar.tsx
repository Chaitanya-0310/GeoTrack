"use client";

import { motion } from "framer-motion";
import { KPICard } from "./KPICard";
import { PipelineStatus } from "./PipelineStatus";
import { PortActivityChart } from "@/components/charts/PortActivityChart";
import { FleetTypeDonut } from "@/components/charts/FleetTypeDonut";
import { useVessels, usePorts, useFleetSummary } from "@/lib/api";

export function Sidebar() {
  const { data: vessels = [] } = useVessels();
  const { data: ports = [] } = usePorts();
  const { data: fleet = [] } = useFleetSummary();

  const avgSpeed =
    vessels.length > 0
      ? (vessels.reduce((s: number, v: any) => s + (v.speed_kn ?? 0), 0) / vessels.length).toFixed(1)
      : "—";

  const kpis = [
    { label: "Active Vessels", value: vessels.length, color: "cyan" as const },
    { label: "Monitored Ports", value: ports.length, color: "amber" as const },
    { label: "Avg Speed", value: avgSpeed, unit: "kn", color: "green" as const },
    {
      label: "Total Tonnage",
      value: "42.3M",
      unit: "DWT",
      color: "white" as const,
    },
  ];

  return (
    <motion.aside
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-80 flex flex-col gap-4 p-4 overflow-y-auto shrink-0 border-l border-cyan-500/10"
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2">
        {kpis.map((kpi, i) => (
          <KPICard key={kpi.label} kpi={kpi} index={i} />
        ))}
      </div>

      {/* Port Activity Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card p-4"
      >
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Port Activity (24h)
        </div>
        <PortActivityChart />
      </motion.div>

      {/* Fleet Type Donut */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-card p-4"
      >
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Fleet Composition
        </div>
        <FleetTypeDonut data={fleet} />
      </motion.div>

      {/* Pipeline Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-4"
      >
        <PipelineStatus />
      </motion.div>
    </motion.aside>
  );
}
