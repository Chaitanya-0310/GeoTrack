"use client";

import { useEffect, useState, useMemo } from "react";
import Map, { NavigationControl } from "react-map-gl/maplibre";
import DeckGL from "@deck.gl/react";
import { H3HexagonLayer } from "@deck.gl/geo-layers";
import { ArcLayer, ScatterplotLayer, IconLayer, LineLayer } from "@deck.gl/layers";
import "maplibre-gl/dist/maplibre-gl.css";
import { useGeoTrackStore } from "@/lib/store";
import { useVessels, usePorts, useVoyageArcs, usePortActivity } from "@/lib/api";
import { hexColorScale, vesselTypeColor, arcDurationColor } from "@/lib/h3utils";
import { MapTooltip } from "./MapTooltip";
import { subscribeToVesselPositions } from "@/lib/supabase";

const MAP_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// Icon mapping for vessel types → SVG files in /public/icons/
const VESSEL_ICON_MAP: Record<string, string> = {
  Cargo: "/icons/cargo.svg",
  Tanker: "/icons/tanker.svg",
  Passenger: "/icons/passenger.svg",
  Fishing: "/icons/fishing.svg",
  Tug: "/icons/tug.svg",
  "Bulk Carrier": "/icons/bulk-carrier.svg",
  Container: "/icons/container.svg",
};
const DEFAULT_ICON = "/icons/default.svg";

function getVesselIcon(type: string): string {
  return VESSEL_ICON_MAP[type] || DEFAULT_ICON;
}

// Build icon mapping for Deck.gl IconLayer
function buildIconMapping() {
  const allTypes = [...Object.keys(VESSEL_ICON_MAP), "default"];
  const mapping: Record<string, { url: string; width: 64; height: 64; anchorY: 64 }> = {};
  for (const type of Object.keys(VESSEL_ICON_MAP)) {
    mapping[type] = { url: VESSEL_ICON_MAP[type], width: 64, height: 64, anchorY: 64 };
  }
  mapping["default"] = { url: DEFAULT_ICON, width: 64, height: 64, anchorY: 64 };
  return mapping;
}

// Aggregate vessel positions into H3 hex buckets
function buildHexData(vessels: any[]) {
  const counts: Record<string, { h3Index: string; count: number }> = {};
  for (const v of vessels) {
    if (!v.h3_index_res8) continue;
    if (!counts[v.h3_index_res8]) {
      counts[v.h3_index_res8] = { h3Index: v.h3_index_res8, count: 0 };
    }
    counts[v.h3_index_res8].count++;
  }
  return Object.values(counts);
}

// Build route lines: origin → vessel → destination using voyage arc data
function buildVesselRoutes(vessels: any[], arcs: any[]) {
  // Map MMSI to the most recent arc
  const arcByMmsi: Record<string, any> = {};
  for (const arc of arcs) {
    if (!arcByMmsi[arc.mmsi] || arc.departure_time > arcByMmsi[arc.mmsi].departure_time) {
      arcByMmsi[arc.mmsi] = arc;
    }
  }

  const routes: any[] = [];
  for (const v of vessels) {
    const arc = arcByMmsi[v.mmsi];
    if (!arc) continue;
    // Origin → vessel current position
    routes.push({
      sourcePosition: [arc.origin_lon, arc.origin_lat],
      targetPosition: [v.latest_lon, v.latest_lat],
      vessel_name: v.vessel_name,
      vessel_type: v.vessel_type,
      origin_port: arc.origin_port_name,
      dest_port: arc.dest_port_name,
      segment: "traveled",
    });
    // Vessel current position → destination
    routes.push({
      sourcePosition: [v.latest_lon, v.latest_lat],
      targetPosition: [arc.dest_lon, arc.dest_lat],
      vessel_name: v.vessel_name,
      vessel_type: v.vessel_type,
      origin_port: arc.origin_port_name,
      dest_port: arc.dest_port_name,
      segment: "remaining",
    });
  }
  return routes;
}

export function DeckGLMap() {
  const { viewState, setViewState, layers, updateRealtimePosition } = useGeoTrackStore();
  const [tooltip, setTooltip] = useState<{ x: number; y: number; content: React.ReactNode } | null>(null);

  const { data: vessels = [] } = useVessels();
  const { data: ports = [] } = usePorts();
  const { data: arcs = [] } = useVoyageArcs();
  const { data: portActivity = [] } = usePortActivity();

  // Subscribe to realtime updates
  useEffect(() => {
    const unsubscribe = subscribeToVesselPositions(updateRealtimePosition);
    return unsubscribe;
  }, [updateRealtimePosition]);

  const hexData = buildHexData(vessels);
  const maxHexCount = Math.max(...hexData.map((d) => d.count), 1);

  const vesselRoutes = useMemo(() => buildVesselRoutes(vessels, arcs), [vessels, arcs]);

  const deckLayers = [
    // H3 Hexagon density layer
    layers.hexDensity &&
      new H3HexagonLayer({
        id: "hex-density",
        data: hexData,
        getHexagon: (d: any) => d.h3Index,
        getFillColor: (d: any) => hexColorScale(d.count, maxHexCount),
        getElevation: (d: any) => d.count * 200,
        elevationScale: 1,
        extruded: false,
        pickable: true,
        opacity: 0.7,
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-cyan-400">Hex Density</div>
                      <div>{object.count} vessels</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),

    // Vessel route lines (origin → vessel → destination)
    layers.voyageArcs &&
      new LineLayer({
        id: "vessel-routes-traveled",
        data: vesselRoutes.filter((r: any) => r.segment === "traveled"),
        getSourcePosition: (d: any) => d.sourcePosition,
        getTargetPosition: (d: any) => d.targetPosition,
        getColor: (d: any) => [...vesselTypeColor(d.vessel_type), 160],
        getWidth: 2,
        pickable: true,
        opacity: 0.8,
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-cyan-400">{object.vessel_name}</div>
                      <div className="text-xs text-gray-300">Traveled route</div>
                      <div>{object.origin_port} → {object.dest_port}</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),

    layers.voyageArcs &&
      new LineLayer({
        id: "vessel-routes-remaining",
        data: vesselRoutes.filter((r: any) => r.segment === "remaining"),
        getSourcePosition: (d: any) => d.sourcePosition,
        getTargetPosition: (d: any) => d.targetPosition,
        getColor: (d: any) => [...vesselTypeColor(d.vessel_type), 70],
        getWidth: 1.5,
        pickable: true,
        opacity: 0.5,
        // @ts-ignore - deck.gl dash extension
        extensions: [],
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-cyan-400">{object.vessel_name}</div>
                      <div className="text-xs text-gray-300">Remaining route</div>
                      <div>{object.origin_port} → {object.dest_port}</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),

    // Voyage arcs layer (overview arcs between ports)
    layers.voyageArcs &&
      new ArcLayer({
        id: "voyage-arcs",
        data: arcs,
        getSourcePosition: (d: any) => [d.origin_lon, d.origin_lat],
        getTargetPosition: (d: any) => [d.dest_lon, d.dest_lat],
        getSourceColor: (d: any) => arcDurationColor(d.duration_h),
        getTargetColor: (d: any) => [0, 245, 255, 100],
        getWidth: 1.5,
        pickable: true,
        opacity: 0.4,
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-cyan-400">Voyage Route</div>
                      <div>{object.origin_port_name} → {object.dest_port_name}</div>
                      <div>Duration: {object.duration_h?.toFixed(1)}h</div>
                      <div>Distance: {object.distance_nm?.toFixed(0)} nm</div>
                      <div>Vessel: {object.vessel_name}</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),

    // Vessel icons layer (replaces ScatterplotLayer)
    layers.vesselTrips &&
      new IconLayer({
        id: "vessels",
        data: vessels,
        getPosition: (d: any) => [d.latest_lon, d.latest_lat],
        getIcon: (d: any) => ({
          url: getVesselIcon(d.vessel_type),
          width: 64,
          height: 64,
          anchorY: 32,
        }),
        getSize: (d: any) => {
          const speed = d.speed_kn ?? 5;
          return Math.max(28, Math.min(48, 24 + speed));
        },
        getAngle: (d: any) => -(d.course_deg ?? 0),
        sizeScale: 1,
        sizeUnits: "pixels",
        pickable: true,
        alphaCutoff: 0.05,
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-cyan-400">{object.vessel_name || "Unknown"}</div>
                      <div>MMSI: {object.mmsi}</div>
                      <div>Type: {object.vessel_type}</div>
                      <div>Speed: {object.speed_kn?.toFixed(1)} kn</div>
                      <div>Course: {object.course_deg?.toFixed(0)}°</div>
                      <div>Flag: {object.flag_country}</div>
                      <div>Status: {object.movement_state}</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),

    // Port markers layer
    layers.portMarkers &&
      new ScatterplotLayer({
        id: "ports",
        data: ports,
        getPosition: (d: any) => [d.lon, d.lat],
        getFillColor: [255, 184, 0, 220],
        getRadius: 4000,
        radiusUnits: "meters",
        pickable: true,
        stroked: true,
        lineWidthMinPixels: 2,
        getLineColor: [255, 255, 255, 100],
        onHover: ({ object, x, y }: any) => {
          setTooltip(
            object
              ? {
                  x,
                  y,
                  content: (
                    <div>
                      <div className="font-semibold text-amber-400">{object.port_name}</div>
                      <div>Country: {object.country}</div>
                      <div>Type: {object.port_type}</div>
                    </div>
                  ),
                }
              : null
          );
        },
      }),
  ].filter(Boolean);

  return (
    <div className="relative w-full h-full">
      <DeckGL
        viewState={viewState}
        onViewStateChange={({ viewState: vs }: any) => setViewState(vs)}
        controller={true}
        layers={deckLayers as any}
        onHover={({ object }: any) => {
          if (!object) setTooltip(null);
        }}
      >
        <Map
          mapStyle={MAP_STYLE}
          attributionControl={false}
        >
          <NavigationControl position="top-right" showCompass showZoom />
        </Map>
      </DeckGL>

      {tooltip && (
        <MapTooltip x={tooltip.x} y={tooltip.y}>
          {tooltip.content}
        </MapTooltip>
      )}
    </div>
  );
}
