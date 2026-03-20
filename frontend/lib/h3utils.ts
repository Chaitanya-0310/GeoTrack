import { cellToLatLng } from "h3-js";

// Color scale: green → cyan → white (by vessel count)
export function hexColorScale(value: number, max: number): [number, number, number, number] {
  const t = Math.min(value / max, 1);

  if (t < 0.5) {
    // Green (#39FF14) → Cyan (#00F5FF)
    const u = t * 2;
    return [
      Math.round(57 * (1 - u) + 0 * u),
      Math.round(255 * (1 - u) + 245 * u),
      Math.round(20 * (1 - u) + 255 * u),
      Math.round(180 + 60 * u),
    ];
  } else {
    // Cyan (#00F5FF) → White (#FFFFFF)
    const u = (t - 0.5) * 2;
    return [
      Math.round(0 + 255 * u),
      Math.round(245 + 10 * u),
      Math.round(255),
      Math.round(200 + 55 * u),
    ];
  }
}

// Get color for vessel type
export function vesselTypeColor(type: string): [number, number, number] {
  const colors: Record<string, [number, number, number]> = {
    Cargo: [0, 245, 255],      // cyan
    Tanker: [255, 184, 0],     // amber
    Passenger: [57, 255, 20],  // green
    Fishing: [255, 100, 50],   // orange
    Tug: [200, 100, 255],      // purple
    Other: [148, 163, 184],    // slate
  };
  return colors[type] ?? colors.Other;
}

// Get arc source/target color based on duration
export function arcDurationColor(durationH: number): [number, number, number, number] {
  if (durationH < 24) return [0, 245, 255, 200];   // short → cyan
  if (durationH < 72) return [255, 184, 0, 180];    // medium → amber
  return [255, 80, 80, 160];                         // long → red
}

// Convert H3 index to lat/lng
export function h3ToLatLng(h3Index: string): [number, number] {
  const [lat, lng] = cellToLatLng(h3Index);
  return [lng, lat]; // deck.gl uses [lng, lat]
}
