// Vessel position data from mart_vessel_positions
export interface VesselPosition {
  mmsi: string;
  vessel_name: string;
  latest_lat: number;
  latest_lon: number;
  speed_kn: number;
  course_deg: number;
  vessel_type: string;
  flag_country: string;
  h3_index_res8: string;
  updated_at: string;
}

// Port data from world_ports + mart_port_activity
export interface Port {
  port_id: string;
  port_name: string;
  country: string;
  lat: number;
  lon: number;
  port_type: string;
  vessel_count?: number;
  avg_dwell_hours?: number;
  tonnage_in?: number;
}

// Port activity hourly aggregation
export interface PortActivity {
  port_id: string;
  port_name: string;
  hour: string;
  vessel_count: number;
  avg_dwell_hours: number;
  tonnage_in: number;
}

// Voyage arc for ArcLayer
export interface VoyageArc {
  mmsi: string;
  origin_lat: number;
  origin_lon: number;
  dest_lat: number;
  dest_lon: number;
  duration_h: number;
  distance_nm: number;
  vessel_type: string;
}

// Fleet summary KPI
export interface FleetSummary {
  vessel_type: string;
  count: number;
  avg_speed: number;
  countries_visited: number;
}

// Route performance O-D matrix
export interface RoutePerformance {
  origin_port: string;
  dest_port: string;
  vessel_type: string;
  avg_duration_h: number;
  voyage_count: number;
}

// KPI card data
export interface KPI {
  label: string;
  value: string | number;
  unit?: string;
  trend?: number;
  color: "cyan" | "green" | "amber" | "white";
}

// Layer visibility state
export interface LayerState {
  hexDensity: boolean;
  vesselTrips: boolean;
  voyageArcs: boolean;
  portMarkers: boolean;
}

// Filter state
export interface FilterState {
  vesselTypes: string[];
  countries: string[];
  dateRange: [string, string];
  speedRange: [number, number];
}

// dbt pipeline status
export interface PipelineModel {
  name: string;
  status: "success" | "error" | "running" | "skipped";
  rows: number;
  duration_s: number;
}

// Realtime vessel position update
export interface RealtimePosition {
  mmsi: string;
  lat: number;
  lon: number;
  speed_kn: number;
  course_deg: number;
  timestamp: string;
}
