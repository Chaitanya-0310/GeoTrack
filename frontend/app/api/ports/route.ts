import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const country = searchParams.get("country");

  // Get ports with latest activity stats
  let query = supabase
    .from("world_ports")
    .select(`
      port_id, port_name, country, lat, lon, port_type,
      mart_port_activity (
        vessel_count, avg_dwell_hours, tonnage_in
      )
    `)
    .limit(500);

  if (country) query = query.eq("country", country);

  const { data, error } = await query;
  if (error) {
    if (error.code === "PGRST205") {
      return NextResponse.json([], {
        headers: { "Cache-Control": "s-maxage=10" },
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" },
  });
}
