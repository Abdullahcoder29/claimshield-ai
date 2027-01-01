import { createClient } from "@/lib/supabase/server";

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; reason: "limited" | "unavailable" };

export async function checkApiRateLimit(route: "analyze" | "compare"): Promise<RateLimitResult> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("claimshield_consume_rate_limit", {
      p_route: route
    });
    if (error || typeof data !== "boolean") return { allowed: false, reason: "unavailable" };
    return data ? { allowed: true } : { allowed: false, reason: "limited" };
  } catch {
    return { allowed: false, reason: "unavailable" };
  }
}
