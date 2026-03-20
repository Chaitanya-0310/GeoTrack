"use client";

import { useGeoTrackStore } from "@/lib/store";
import { motion } from "framer-motion";

const LAYER_CONFIG = [
  { key: "hexDensity" as const, label: "Hex Density", color: "#39FF14" },
  { key: "vesselTrips" as const, label: "Vessels", color: "#00F5FF" },
  { key: "voyageArcs" as const, label: "Voyage Arcs", color: "#FFB800" },
  { key: "portMarkers" as const, label: "Ports", color: "#FFB800" },
];

export function LayerControls() {
  const { layers, toggleLayer, is3D, toggle3D } = useGeoTrackStore();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="glass-card p-3 space-y-2 min-w-[160px]"
    >
      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
        Layers
      </div>

      {LAYER_CONFIG.map((layer) => (
        <button
          key={layer.key}
          onClick={() => toggleLayer(layer.key)}
          className="flex items-center gap-2 w-full group"
        >
          <div
            className="w-3 h-3 rounded-sm border transition-all"
            style={{
              backgroundColor: layers[layer.key] ? layer.color : "transparent",
              borderColor: layer.color,
              boxShadow: layers[layer.key] ? `0 0 6px ${layer.color}` : "none",
            }}
          />
          <span
            className="text-xs transition-colors"
            style={{ color: layers[layer.key] ? "#E2E8F0" : "#64748B" }}
          >
            {layer.label}
          </span>
        </button>
      ))}

      <div className="border-t border-white/10 pt-2 mt-2">
        <button
          onClick={toggle3D}
          className="flex items-center gap-2 w-full"
        >
          <div
            className="w-3 h-3 rounded-sm border border-purple-400 transition-all"
            style={{
              backgroundColor: is3D ? "#a855f7" : "transparent",
              boxShadow: is3D ? "0 0 6px #a855f7" : "none",
            }}
          />
          <span className="text-xs" style={{ color: is3D ? "#E2E8F0" : "#64748B" }}>
            3D View
          </span>
        </button>
      </div>
    </motion.div>
  );
}
