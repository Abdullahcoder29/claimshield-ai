import { createClient } from "@/lib/supabase/server";

export type MonthlyUsageResult =
  | { allowed: true; used: number; limit: number; resetAt: string }
  | { allowed: false; used: number; limit: number; resetAt: string }
  | { allowed: false; unavailable: true };

export async function consumeMonthlyUsage(route: "analyze" | "compare"): Promise<MonthlyUsageResult> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("claimshield_consume_monthly_usage", { p_route: route });
    if (error || !data || typeof data !== "object") return { allowed: false, unavailable: true };
    const result = data as { allowed?: unknown; used?: unknown; limit?: unknown; reset_at?: unknown };
    if (typeof result.allowed !== "boolean" ||
        typeof result.used !== "number" ||
        typeof result.limit !== "number" ||
        typeof result.reset_at !== "string") {
      return { allowed: false, unavailable: true };
    }
    if (result.allowed) {
      return { allowed: true, used: result.used, limit: result.limit, resetAt: result.reset_at };
    }
    return { allowed: false, used: result.used, limit: result.limit, resetAt: result.reset_at };
  } catch {
    return { allowed: false, unavailable: true };
  }
}

export function monthlyUsageResponse(result: MonthlyUsageResult) {
  if (result.allowed) return null;
  if ("unavailable" in result) {
    return {
      error: "Monthly usage protection is temporarily unavailable. Please try again shortly.",
      status: 503
    };
  }
  return {
    error: `Free plan limit reached (${result.used}/${result.limit}). Your monthly allowance resets on ${new Date(result.resetAt).toLocaleDateString()}.`,
    status: 429
  };
}
