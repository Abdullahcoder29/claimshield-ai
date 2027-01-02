"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2, History, ShieldCheck } from "lucide-react";

type Item = { id: string; file_name: string; coverage: number; status: string; extracted_characters: number; finding_count: number; created_at: string };

export default function ReviewHistoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState("");
  useEffect(() => {
    fetch("/api/history", { cache: "no-store" })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Could not load history."); setItems(d.items || []); })
      .catch(e => setError(e instanceof Error ? e.message : "Could not load history."))
      .finally(() => setBusy(false));
  }, []);
  async function remove(id: string) {
    if (!window.confirm("Delete this saved review? This action cannot be undone.")) return;
    setDeleting(id); setError("");
    try {
      const r = await fetch("/api/history?id=" + encodeURIComponent(id), { method: "DELETE" });
      if (!r.ok) { const d = await r.json(); throw new Error(d.error || "Could not delete review."); }
      setItems(current => current.filter(item => item.id !== id));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete review."); }
    finally { setDeleting(""); }
  }
  return <main className="min-h-screen p-6 md:p-10">
    <div className="mx-auto max-w-4xl">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm underline"><ArrowLeft size={16}/> Back to workspace</Link>
      <div className="mb-8 flex items-center gap-3"><History size={28}/><div><p className="text-xs tracking-widest">CLAIMSHIELD AI</p><h1 className="text-3xl font-semibold">Saved review history</h1></div></div>
      <div className="mb-6 rounded-xl border p-4 text-sm"><div className="mb-1 flex items-center gap-2 font-semibold"><ShieldCheck size={17}/> Metadata only</div>Only the file name and review summary numbers are saved. Original documents, extracted text and draft letters are not stored in history.</div>
      {error && <p role="alert" className="mb-4 rounded-lg border p-3 text-sm">{error}</p>}
      {busy ? <p>Loading saved reviews…</p> : items.length === 0 ? <div className="rounded-xl border p-8 text-center"><p className="font-medium">No saved reviews yet</p><p className="mt-2 text-sm opacity-70">After reviewing a document, choose “Save to history”.</p></div> :
        <div className="space-y-3">{items.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
          <div><h2 className="font-semibold">{item.file_name}</h2><p className="mt-1 text-sm opacity-70">{item.status} · {item.coverage}% reference coverage · {item.finding_count} signals</p><p className="mt-1 text-xs opacity-60">{new Date(item.created_at).toLocaleString()} · {item.extracted_characters.toLocaleString()} characters scanned</p></div>
          <button className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" disabled={deleting === item.id} onClick={() => void remove(item.id)}><Trash2 size={15}/>{deleting === item.id ? "Deleting…" : "Delete"}</button>
        </article>)}</div>}
    </div>
  </main>;
}
