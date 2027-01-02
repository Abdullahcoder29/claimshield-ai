import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { data, error } = await supabase
    .from("claimshield_review_history")
    .select("id,file_name,coverage,status,extracted_characters,finding_count,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return NextResponse.json({ error: "Review history is temporarily unavailable." }, { status: 503 });
  return NextResponse.json({ items: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  try {
    const body = await request.json();
    const fileName = typeof body.fileName === "string" ? body.fileName.trim().slice(0, 120) : "";
    const status = typeof body.status === "string" ? body.status.trim().slice(0, 120) : "";
    const coverage = body.coverage;
    const extractedCharacters = body.extractedCharacters;
    const findingCount = body.findingCount;
    if (!fileName || !status ||
      !Number.isInteger(coverage) || coverage < 0 || coverage > 100 ||
      !Number.isInteger(extractedCharacters) || extractedCharacters < 0 || extractedCharacters > 200000 ||
      !Number.isInteger(findingCount) || findingCount < 0 || findingCount > 100) {
      return NextResponse.json({ error: "Review metadata is invalid." }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("claimshield_review_history")
      .insert({ user_id: user.id, file_name: fileName, status, coverage, extracted_characters: extractedCharacters, finding_count: findingCount })
      .select("id,file_name,coverage,status,extracted_characters,finding_count,created_at")
      .single();
    if (error) return NextResponse.json({ error: "Could not save this review. Apply the history database migration first." }, { status: 503 });
    return NextResponse.json({ item: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "A valid review ID is required." }, { status: 400 });
  }
  const { error } = await supabase.from("claimshield_review_history").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete this review." }, { status: 503 });
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
}
