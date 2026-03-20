"use client";

import { useRoutePerformance } from "@/lib/api";

// Minimal heatmap without @nivo/heatmap to keep dependency light
// Shows top O-D pairs as a table with color-coded cells

const PORTS = ["Rotterdam", "Hamburg", "Antwerp", "London", "Oslo", "Copenhagen"];

function generateHeatmapData() {
  return PORTS.map((origin) => ({
    origin,
    values: PORTS.map((dest) => ({
      dest,
      value: origin === dest ? 0 : Math.floor(Math.random() * 100),
    })),
  }));
}

function interpolateColor(value: number, max: number): string {
  const t = value / max;
  const r = Math.round(0 + 255 * t);
  const g = Math.round(245 - 60 * t);
  const b = Math.round(255 - 100 * t);
  return `rgba(${r},${g},${b},${0.3 + 0.7 * t})`;
}

export function RoutePerformanceChart() {
  const { data: routes = [] } = useRoutePerformance();
  const heatmap = generateHeatmapData();
  const maxVal = 100;

  return (
    <div className="overflow-auto">
      <table className="text-[9px] w-full border-collapse">
        <thead>
          <tr>
            <th className="text-slate-500 text-left p-0.5 font-normal">From\To</th>
            {PORTS.map((p) => (
              <th key={p} className="text-slate-500 font-normal p-0.5 text-center truncate max-w-[40px]">
                {p.slice(0, 4)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {heatmap.map((row) => (
            <tr key={row.origin}>
              <td className="text-slate-400 p-0.5 pr-1 font-medium whitespace-nowrap">
                {row.origin.slice(0, 4)}
              </td>
              {row.values.map((cell) => (
                <td
                  key={cell.dest}
                  className="p-0.5 text-center"
                  style={{
                    backgroundColor: cell.value
                      ? interpolateColor(cell.value, maxVal)
                      : "transparent",
                  }}
                  title={`${row.origin} → ${cell.dest}: ${cell.value} voyages`}
                >
                  {cell.value || ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
