const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");
const migration = read("supabase/migrations/202701020001_claimshield_api_rate_limits.sql");
const helper = read("lib/rate-limit.ts");
const analyze = read("app/api/analyze/route.ts");
const compare = read("app/api/compare/route.ts");

test("rate-limit storage is private and not directly accessible to client roles", () => {
  assert.match(migration, /create schema if not exists private/i);
  assert.match(migration, /create table if not exists private\.claimshield_api_rate_limits/i);
  assert.match(migration, /revoke all on table private\.claimshield_api_rate_limits from public, anon, authenticated/i);
});

test("rate-limit function requires an authenticated user and allows only known routes", () => {
  assert.match(migration, /v_user_id uuid := auth\.uid\(\)/i);
  assert.match(migration, /if v_user_id is null then[\s\S]*?Authentication required/i);
  assert.match(migration, /when 'analyze' then v_limit := 10/i);
  assert.match(migration, /when 'compare' then v_limit := 5/i);
  assert.match(migration, /v_window_seconds integer := 60/i);
});

test("rate-limit function is executable by authenticated users, not anon or public", () => {
  assert.match(migration, /revoke all on function public\.claimshield_consume_rate_limit\(text\) from public, anon/i);
  assert.match(migration, /grant execute on function public\.claimshield_consume_rate_limit\(text\) to authenticated/i);
});

test("both analysis APIs enforce rate limits before processing uploads", () => {
  assert.match(analyze, /checkApiRateLimit\("analyze"\)/);
  assert.match(compare, /checkApiRateLimit\("compare"\)/);
  assert.ok(analyze.indexOf('checkApiRateLimit("analyze")') < analyze.indexOf("request.formData()"));
  assert.ok(compare.indexOf('checkApiRateLimit("compare")') < compare.indexOf("request.formData()"));
});

test("rate-limit responses fail closed and return retry guidance when limited", () => {
  assert.match(helper, /if \(error \|\| typeof data !== "boolean"\) return \{ allowed: false, reason: "unavailable" \}/);
  for (const route of [analyze, compare]) {
    assert.match(route, /rateLimit\.reason === "limited" \? 429 : 503/);
    assert.match(route, /"Retry-After": "60"/);
  }
});
