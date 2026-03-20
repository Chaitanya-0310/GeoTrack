"use client";

import { motion } from "framer-motion";
import type { PipelineModel } from "@/lib/types";

const PIPELINE_MODELS: PipelineModel[] = [
  { name: "stg_ais_raw", status: "success", rows: 4_821_332, duration_s: 12.4 },
  { name: "stg_world_ports", status: "success", rows: 3_763, duration_s: 0.8 },
  { name: "int_vessel_movements", status: "success", rows: 4_612_401, duration_s: 38.2 },
  { name: "int_port_arrivals", status: "success", rows: 87_234, duration_s: 24.6 },
  { name: "int_voyage_legs", status: "success", rows: 43_118, duration_s: 18.9 },
  { name: "mart_port_activity", status: "success", rows: 12_456, duration_s: 5.2 },
  { name: "mart_vessel_positions", status: "success", rows: 1_247, duration_s: 2.1 },
  { name: "mart_voyage_arcs", status: "success", rows: 43_118, duration_s: 3.4 },
];

const STATUS_STYLES = {
  success: { color: "#39FF14", label: "✓", bg: "bg-green-500/10 border-green-500/30" },
  error: { color: "#FF4444", label: "✗", bg: "bg-red-500/10 border-red-500/30" },
  running: { color: "#00F5FF", label: "↻", bg: "bg-cyan-500/10 border-cyan-500/30" },
  skipped: { color: "#64748B", label: "–", bg: "bg-slate-500/10 border-slate-500/30" },
};

export function PipelineStatus() {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
        dbt Pipeline
      </div>
      {PIPELINE_MODELS.map((model, i) => {
        const style = STATUS_STYLES[model.status];
        return (
          <motion.div
            key={model.name}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i }}
            className={`flex items-center justify-between px-2 py-1 rounded border text-xs ${style.bg}`}
          >
            <div className="flex items-center gap-1.5">
              <span style={{ color: style.color }}>{style.label}</span>
              <span className="text-slate-400 font-mono text-[10px]">{model.name}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <span>{(model.rows / 1000).toFixed(0)}K</span>
              <span>{model.duration_s}s</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
