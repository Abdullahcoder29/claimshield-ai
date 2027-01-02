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

  const refresh = async () => {
    try {
      const response = await fetch("/api/usage", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Usage is temporarily unavailable.");
      if (!validUsage(payload.usage)) throw new Error("Usage data could not be read.");
      setUsage(payload.usage);
      setMessage("");
    } catch (error) {
      setUsage(null);
      setMessage(error instanceof Error ? error.message : "Usage is temporarily unavailable.");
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
      <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"><RefreshCw size={13}/> Refresh</button>
    </div>
    {usage ? <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Meter label="Document reviews" item={usage.analysis}/>
        <Meter label="Evidence comparisons" item={usage.comparison}/>
      </div>
      <p className="mt-3 text-xs text-slate-500">Allowance resets: {new Date(usage.reset_at).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" })}. Invalid uploads do not use a review or comparison.</p>
    </> : <p role="status" className="text-sm text-slate-600">{message}</p>}
  </section>;
}
