import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get("limit") ?? "2000");
  const vesselType = searchParams.get("vessel_type");
  const country = searchParams.get("country");

  let query = supabase
    .from("mart_vessel_positions")
    .select("*")
    .limit(limit);

  if (vesselType) query = query.eq("vessel_type", vesselType);
  if (country) query = query.eq("flag_country", country);

  const { data, error } = await query;
  if (error) {
    // Return empty array if table doesn't exist yet (PGRST205)
    if (error.code === "PGRST205") {
      return NextResponse.json([], {
        headers: { "Cache-Control": "s-maxage=10" },
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" },
  });
}
