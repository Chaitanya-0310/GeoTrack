import { createClient } from "@supabase/supabase-js";
import type { RealtimePosition } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Subscribe to realtime vessel position updates
export function subscribeToVesselPositions(
  onUpdate: (position: RealtimePosition) => void
) {
  const channel = supabase
    .channel("vessel-positions")
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "realtime_positions",
      },
      (payload) => {
        onUpdate(payload.new as RealtimePosition);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// Return empty array for missing table errors (PGRST205)
function handleQueryResult<T>(result: { data: T[] | null; error: any }): T[] {
  if (result.error) {
    if (result.error.code === "PGRST205") return [];
    throw result.error;
  }
  return result.data ?? [];
}

// Fetch vessel positions with optional filters
export async function fetchVesselPositions(limit = 2000) {
  return handleQueryResult(
    await supabase.from("mart_vessel_positions").select("*").limit(limit)
  );
}

// Fetch port activity
export async function fetchPortActivity(country?: string) {
  let query = supabase.from("mart_port_activity").select("*");
  if (country) query = query.eq("country", country);
  return handleQueryResult(await query);
}

// Fetch voyage arcs
export async function fetchVoyageArcs(limit = 500) {
  return handleQueryResult(
    await supabase.from("mart_voyage_arcs").select("*").limit(limit)
  );
}

// Fetch fleet summary
export async function fetchFleetSummary() {
  return handleQueryResult(
    await supabase.from("mart_fleet_summary").select("*")
  );
}

// Fetch ports
export async function fetchPorts(country?: string) {
  let query = supabase.from("world_ports").select("*");
  if (country) query = query.eq("country", country);
  return handleQueryResult(await query);
}

// Fetch route performance
export async function fetchRoutePerformance() {
  return handleQueryResult(
    await supabase
      .from("mart_route_performance")
      .select("*")
      .order("voyage_count", { ascending: false })
      .limit(100)
  );
}
