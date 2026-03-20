"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useVessels, usePorts } from "@/lib/api";
import { FilterPanel } from "./FilterPanel";

export function TopBar() {
  const [time, setTime] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const { data: vessels = [] } = useVessels();
  const { data: ports = [] } = usePorts();

  useEffect(() => {
    const tick = () => setTime(new Date().toUTCString().slice(17, 25) + " UTC");
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="h-12 flex items-center justify-between px-4 glass-card rounded-none border-x-0 border-t-0 border-b border-cyan-500/20 z-20 shrink-0">
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-3"
      >
        <div className="text-lg font-black tracking-widest glow-cyan">
          GEO<span className="text-white">TRACK</span>
        </div>
        <div className="h-4 w-px bg-cyan-500/30" />
        <span className="text-xs text-slate-500 hidden sm:block">
          Global Logistics Intelligence
        </span>
      </motion.div>

      {/* Center stats */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex items-center gap-6"
      >
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full bg-green-400 status-live"
            aria-label="Live"
          />
          <span className="text-xs font-semibold text-green-400">LIVE</span>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span>
            <span className="text-cyan-400 font-semibold">
              {vessels.length.toLocaleString()}
            </span>{" "}
            vessels
          </span>
          <span>
            <span className="text-amber-400 font-semibold">
              {ports.length.toLocaleString()}
            </span>{" "}
            ports
          </span>
        </div>
      </motion.div>

      {/* Right: time + filters */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-4"
      >
        <span className="text-xs text-slate-500 font-mono hidden md:block">{time}</span>
        <div className="relative">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="text-xs px-3 py-1.5 rounded border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 transition-colors"
          >
            Filters ▼
          </button>
          {showFilters && (
            <div className="absolute right-0 top-full mt-2 z-50">
              <FilterPanel onClose={() => setShowFilters(false)} />
            </div>
          )}
        </div>
      </motion.div>
    </header>
  );
}
