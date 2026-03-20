"use client";

// VesselTripsLayer — animates historical AIS positions using deck.gl TripsLayer
// Used by DeckGLMap when historical trip data is available from mart_vessel_positions

import { TripsLayer } from "@deck.gl/geo-layers";
import type { VesselPosition } from "@/lib/types";

export interface TripPoint {
  coordinates: [number, number];
  timestamp: number;
}

export interface VesselTrip {
  mmsi: string;
  waypoints: TripPoint[];
  vessel_type: string;
}

// Build TripsLayer from vessel trip data
export function buildTripsLayer(trips: VesselTrip[], currentTime: number) {
  return new TripsLayer({
    id: "vessel-trips",
    data: trips,
    getPath: (d: VesselTrip) => d.waypoints.map((w) => w.coordinates),
    getTimestamps: (d: VesselTrip) => d.waypoints.map((w) => w.timestamp),
    getColor: (d: VesselTrip) => {
      // Color by vessel type
      const colors: Record<string, [number, number, number]> = {
        Cargo: [0, 245, 255],
        Tanker: [255, 184, 0],
        Passenger: [57, 255, 20],
        Fishing: [255, 100, 50],
      };
      return colors[d.vessel_type] ?? [148, 163, 184];
    },
    opacity: 0.8,
    widthMinPixels: 2,
    rounded: true,
    trailLength: 3600,       // 1 hour trail
    currentTime,
    shadowEnabled: false,
  });
}

// Convert mart_vessel_positions to trip waypoints
export function positionsToTrips(positions: VesselPosition[]): VesselTrip[] {
  const byMmsi: Record<string, VesselPosition[]> = {};
  for (const pos of positions) {
    if (!byMmsi[pos.mmsi]) byMmsi[pos.mmsi] = [];
    byMmsi[pos.mmsi].push(pos);
  }

  return Object.entries(byMmsi).map(([mmsi, pts]) => ({
    mmsi,
    vessel_type: pts[0].vessel_type,
    waypoints: pts.map((p) => ({
      coordinates: [p.latest_lon, p.latest_lat],
      timestamp: new Date(p.updated_at).getTime() / 1000,
    })),
  }));
}
