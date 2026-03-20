import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET() {
  const [fleet, positions, ports] = await Promise.all([
    supabase.from("mart_fleet_summary").select("*"),
    supabase.from("mart_vessel_positions").select("mmsi", { count: "exact", head: true }),
    supabase.from("world_ports").select("port_id", { count: "exact", head: true }),
  ]);

  // Treat missing tables as empty data
  const fleetData = fleet.error ? [] : (fleet.data ?? []);
  const totalVessels = positions.error ? 0 : (positions.count ?? 0);
  const totalPorts = ports.error ? 0 : (ports.count ?? 0);
  const avgSpeed = fleetData.length > 0
    ? fleetData.reduce((sum: number, f: any) => sum + (f.avg_speed ?? 0), 0) / fleetData.length
    : 0;

  return NextResponse.json({
    totalVessels,
    totalPorts,
    avgSpeed: avgSpeed.toFixed(1),
    fleetSummary: fleetData,
  }, {
    headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=120" },
  });
}
