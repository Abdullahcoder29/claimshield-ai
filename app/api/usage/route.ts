import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view plan usage." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });

    const { data, error } = await supabase.rpc("claimshield_get_monthly_usage");
    if (error || !data || typeof data !== "object") {
      return NextResponse.json({ error: "Monthly usage is temporarily unavailable. Apply the monthly usage migration first." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({ usage: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Monthly usage is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
