"use client";

import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";

type Usage = {
  analysis: { used: number; limit: number };
  comparison: { used: number; limit: number };
  reset_at: string;
};

function validUsage(value: unknown): value is Usage {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const analysis = item.analysis as Record<string, unknown> | undefined;
  const comparison = item.comparison as Record<string, unknown> | undefined;
  return !!analysis && !!comparison &&
    typeof analysis.used === "number" && typeof analysis.limit === "number" &&
    typeof comparison.used === "number" && typeof comparison.limit === "number" &&
    typeof item.reset_at === "string";
}

export default function PlanUsage() {
  const [usage, setUsage] = useState<Usage | null>(null);
  const [message, setMessage] = useState("Loading your monthly allowance…");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const refresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setMessage("");
    try {
      const response = await fetch("/api/usage", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          payload && typeof payload === "object" && "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Usage is temporarily unavailable.";
        throw new Error(errorMessage);
      }
      const nextUsage =
        payload && typeof payload === "object" && "usage" in payload
          ? payload.usage
          : null;
      if (!validUsage(nextUsage)) throw new Error("Usage data could not be read.");
      setUsage(nextUsage);
      setLastUpdated(new Date().toLocaleTimeString("en-PK", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Karachi",
      }));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Usage is temporarily unavailable.");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => { void refresh(); }, []);

  const Meter = ({ label, item }: { label: string; item: { used: number; limit: number } }) => {
    const remaining = Math.max(0, item.limit - item.used);
    const percent = Math.min(100, (item.used / Math.max(1, item.limit)) * 100);
    return <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <strong className="text-slate-900">{remaining} left</strong>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-teal-600" style={{ width: percent + "%" }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">{item.used} of {item.limit} used this month</p>
    </div>;
  };

  return <section aria-label="Plan and monthly usage" className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Activity size={18} className="text-teal-700"/><div><h2 className="font-semibold text-slate-900">Free Pilot · Plans & Usage</h2><p className="text-xs text-slate-500">Monthly allowance for your signed-in account</p></div></div>
      <button
        type="button"
        onClick={() => void refresh()}
        disabled={isRefreshing}
        aria-label={isRefreshing ? "Refreshing monthly usage" : "Refresh monthly usage"}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-wait disabled:opacity-60"
      >
        <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""}/>
        {isRefreshing ? "Refreshing…" : "Refresh"}
      </button>
    </div>
    {usage ? <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Meter label="Document reviews" item={usage.analysis}/>
        <Meter label="Evidence comparisons" item={usage.comparison}/>
      </div>
      <p className="mt-3 text-xs text-slate-500">Allowance resets: {new Date(usage.reset_at).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" })}. Invalid uploads do not use a review or comparison.</p>
      {lastUpdated && <p className="mt-1 text-xs text-slate-500" role="status" aria-live="polite">Usage refreshed at {lastUpdated} (Pakistan time).</p>}
    </> : <p role="status" aria-live="polite" className="text-sm text-slate-600">{isRefreshing ? "Refreshing your monthly allowance…" : message}</p>}
    {usage && message && <p role="alert" className="mt-2 text-sm text-red-600">{message}</p>}
  </section>;
}
