"use client";

import { useGeoTrackStore } from "@/lib/store";
import { motion } from "framer-motion";

const VESSEL_TYPES = ["Cargo", "Tanker", "Passenger", "Fishing", "Tug", "Other"];

interface FilterPanelProps {
  onClose?: () => void;
}

export function FilterPanel({ onClose }: FilterPanelProps) {
  const { filters, setVesselTypes, setSpeedRange, resetFilters } = useGeoTrackStore();

  const toggleVesselType = (type: string) => {
    if (filters.vesselTypes.includes(type)) {
      setVesselTypes(filters.vesselTypes.filter((t) => t !== type));
    } else {
      setVesselTypes([...filters.vesselTypes, type]);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-card p-4 w-72 shadow-2xl"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-slate-300">Filters</span>
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-slate-300 text-lg leading-none"
        >
          ×
        </button>
      </div>

      {/* Vessel type filter */}
      <div className="mb-4">
        <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">
          Vessel Type
        </div>
        <div className="flex flex-wrap gap-2">
          {VESSEL_TYPES.map((type) => {
            const active =
              filters.vesselTypes.length === 0 ||
              filters.vesselTypes.includes(type);
            return (
              <button
                key={type}
                onClick={() => toggleVesselType(type)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                  active
                    ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-300"
                    : "border-slate-600 text-slate-500"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Speed range filter */}
      <div className="mb-4">
        <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">
          Speed Range (knots)
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 w-8">{filters.speedRange[0]}</span>
          <input
            type="range"
            min={0}
            max={50}
            value={filters.speedRange[1]}
            onChange={(e) => setSpeedRange([filters.speedRange[0], +e.target.value])}
            className="flex-1 accent-cyan-400"
          />
          <span className="text-xs text-slate-400 w-8 text-right">
            {filters.speedRange[1]}
          </span>
        </div>
      </div>

      {/* Reset */}
      <button
        onClick={resetFilters}
        className="w-full text-xs py-1.5 rounded border border-slate-600 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-400 transition-colors"
      >
        Reset Filters
      </button>
    </motion.div>
  );
}
