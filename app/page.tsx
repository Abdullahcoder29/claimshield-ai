"use client";

import Link from "next/link";

import { useMemo, useRef, useState } from "react";
import { reviewExcuses } from "@/lib/excuse-buster";
import { reviewCounterArgument } from "@/lib/counter-argument";
import type { EvidenceMatchResult } from "@/lib/evidence-match";
import { ShieldCheck, FileText, UploadCloud, ScanSearch, Scale, Copy, Download, AlertTriangle, CheckCircle2, ChevronRight, MessageSquareText, Sparkles, X, Printer } from "lucide-react";
import AuthControls from "@/components/auth-controls";
import PlanUsage from "@/components/plan-usage";

type Analysis = {
  fileName: string;
  extractedCharacters: number;
  coverage: number;
  status: string;
  summary: string;
  findings: { title: string; detail: string; severity: "high" | "medium" | "low" }[];
  evidence: string[];
  missing: string[];
  nextSteps: string[];
  disclaimer: string;
};


const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

async function readApiResponse(response: Response): Promise<Record<string, unknown>> {
  const raw = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = raw ? JSON.parse(raw) as Record<string, unknown> : {};
  } catch {
    // Hosting platforms may return plain-text errors before the API route runs.
  }

  if (!response.ok) {
    const apiMessage = typeof payload.error === "string" ? payload.error : "";
    const fallback = response.status === 413
      ? "Upload too large. This deployment accepts a maximum request of 4 MB. Choose a smaller file or fewer documents."
      : raw.trim().slice(0, 180) || `Request failed (HTTP ${response.status}).`;
    throw new Error(apiMessage || fallback);
  }

  if (!raw || Object.keys(payload).length === 0) {
    throw new Error("The server returned an unreadable response. Please try again.");
  }
  return payload;
}

const stages = ["Review", "Notice", "Escalation"] as const;
type Stage = typeof stages[number];
const stageLetters: Record<Stage, string> = {
  Review: `Subject: Request for clarification and supporting records

Dear [Recipient],

I am writing regarding [matter/reference]. Please clarify the relevant obligation and current status, and provide copies of the records relied upon.

Please confirm the relevant dates, amounts and supporting documents. I would appreciate a written response by [reasonable date].

This message is intended to clarify the record and does not waive any rights or remedies.

Regards,
[Your name]`,
  Notice: `Subject: Formal notice requesting resolution — [matter/reference]

Dear [Recipient],

I am writing to set out the unresolved matter concerning [brief factual description]. Based on the records currently available, the relevant events are: [dated facts and document references].

Please review the supporting records and provide your written position, including the documents or terms on which you rely, by [reasonable date].

I remain open to resolving this matter constructively. Check this draft against the agreement, applicable deadlines and local requirements before sending.

Regards,
[Your name]`,
  Escalation: `Subject: Request for review and escalation — [matter/reference]

Dear [Escalation contact],

I am requesting a review of the unresolved matter concerning [brief description]. I previously contacted [person/team] on [dates]. The issue remains unresolved for these documented reasons: [concise facts and evidence references].

Please confirm the appropriate review process, provide a case/reference number, and advise what further information is required. I would appreciate a written response by [reasonable date].

I have included a chronology and copies of relevant records for review.

Regards,
[Your name]`
};

const sample: Analysis = {
  fileName: "sample-contract.txt", extractedCharacters: 1260, coverage: 50,
  status: "Some reference categories detected",
  summary: "The sample includes payment and delivery references. Compare them with signed terms and primary records before drawing conclusions.",
  findings: [
    { title: "Payment obligation referenced", detail: "A payment or invoice obligation appears. Confirm amount, due date and invoice.", severity: "medium" },
    { title: "Performance or delivery referenced", detail: "Match delivery statements with acceptance records or receipts.", severity: "medium" }
  ],
  evidence: ["Payment or transaction record references", "Delivery or performance references"],
  missing: ["Contract or policy terms", "Written communication"],
  nextSteps: [
    "Confirm the parties, dates and applicable contract terms.",
    "Match each alleged obligation with primary evidence.",
    "Create a dated chronology and reconcile amounts.",
    "Ask a qualified legal professional to review formal correspondence."
  ],
  disclaimer: "Demo screening only. Not legal advice or a prediction of case outcome."
};

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [historySaving, setHistorySaving] = useState(false);
  const [historyMessage, setHistoryMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stage, setStage] = useState<Stage>("Review");
  const [reply, setReply] = useState("");
  const [counter, setCounter] = useState("");
  const [drag, setDrag] = useState(false);
  const [compareFiles, setCompareFiles] = useState<File[]>([]);
  const [compareResult, setCompareResult] = useState<EvidenceMatchResult | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [compareError, setCompareError] = useState("");
  const [letter, setLetter] = useState(stageLetters.Review);
  const coverage = analysis?.coverage ?? 0;
  const circumference = 2 * Math.PI * 42;

  const scan = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("This deployment accepts files up to 4 MB. Choose a smaller PDF, DOCX or TXT file.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setError("");
    setBusy(true);
    setAnalysis(null);
    const data = new FormData();
    data.append("file", file);
    try {
      const res = await fetch("/api/analyze", { method: "POST", body: data });
      const json = await readApiResponse(res);
      setAnalysis(json.analysis as Analysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not analyze file.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const compareDocuments = async () => {
    if (compareFiles.length < 2) {
      setCompareError("Choose at least two documents to compare.");
      return;
    }
    const combinedBytes = compareFiles.reduce((total, file) => total + file.size, 0);
    if (combinedBytes > MAX_UPLOAD_BYTES) {
      setCompareError("The combined files must total no more than 4 MB on this deployment. Remove a file or choose smaller documents.");
      return;
    }
    setCompareBusy(true);
    setCompareError("");
    setCompareResult(null);
    const form = new FormData();
    compareFiles.forEach((file) => form.append("files", file));
    try {
      const response = await fetch("/api/compare", { method: "POST", body: form });
      const json = await readApiResponse(response);
      setCompareResult(json.result as EvidenceMatchResult);
    } catch (error) {
      setCompareError(error instanceof Error ? error.message : "Could not compare documents.");
    } finally {
      setCompareBusy(false);
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Clipboard access was blocked. Select and copy the text manually.");
    }
  };

  const excuseChecks = useMemo(() => reviewExcuses(counter), [counter]);

  const counterReview = useMemo(() => reviewCounterArgument(counter), [counter]);

  const exportText = () => {
    if (!analysis) return;
    const content = [
      "CLAIMSHIELD AI — DOCUMENT REVIEW",
      `File: ${analysis.fileName}`,
      `Reference coverage: ${analysis.coverage}%`,
      analysis.summary, "", "FINDINGS",
      ...analysis.findings.map((f) => `- ${f.title}: ${f.detail}`),
      "", "POSSIBLE EVIDENCE", ...analysis.evidence.map((x) => "- " + x),
      "", "EVIDENCE GAPS", ...analysis.missing.map((x) => "- " + x),
      "", "NEXT STEPS", ...analysis.nextSteps.map((x, i) => `${i + 1}. ${x}`),
      "", analysis.disclaimer
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "claimshield-review.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return <main className="min-h-screen">
    <aside className="sidebar"><div className="brand"><span className="brand-mark"><ShieldCheck size={22}/></span><span>ClaimShield<span className="brand-ai"> AI</span></span></div><div className="nav-label">WORKSPACE</div><a className="nav active" href="#overview"><Scale size={17}/> Claim overview</a><a className="nav" href="#documents"><FileText size={17}/> Document review</a><a className="nav" href="#escalation"><MessageSquareText size={17}/> Response builder</a><Link className="nav" href="/history"><FileText size={17}/> Saved review history</Link><div className="side-bottom"><div className="secure"><ShieldCheck size={17}/><div><b>Private workspace</b><small>Files processed for review</small></div></div><small>CLAIM INTELLIGENCE · MVP</small></div></aside>
    <section className="main-area"><header className="topbar"><div><span className="crumb">Workspace</span><ChevronRight size={14}/><b>Claim overview</b></div><div className="flex items-center gap-3"><span className="demo-pill"><span/> PRIVATE WORKSPACE</span><AuthControls /></div></header>
    <div className="content" id="overview"><PlanUsage /><div className="hero"><div><div className="eyebrow"><Sparkles size={14}/> DOCUMENT INTELLIGENCE</div><h1>Make every claim<br/><em>evidence-led.</em></h1><p>Review documents, surface evidence gaps and prepare a clearer next step — all in one workspace.</p></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-shield"><ShieldCheck size={54}/></div><span className="float-tag tag-a"><CheckCircle2 size={14}/> Evidence mapped</span><span className="float-tag tag-b"><ScanSearch size={14}/> Review ready</span></div></div>
    <div className="section-head" id="documents"><div><span className="eyebrow">01 / DOCUMENT REVIEW</span><h2>Start with your evidence</h2><p>Upload one PDF, DOCX or TXT document (max 4 MB).</p></div><button className="text-button" onClick={() => { setAnalysis(sample); setError(""); }}>Load sample review <ChevronRight size={15}/></button></div>
    <div className={"upload panel " + (drag ? "dragging" : "")} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void scan(e.dataTransfer.files[0]); }}>
      <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,application/pdf" hidden onChange={(e) => void scan(e.target.files?.[0])}/>
      <div className="upload-icon"><UploadCloud size={25}/></div><h3>{busy ? "Reviewing document…" : "Drop your document here"}</h3><p>{busy ? "Extracting text and checking for review signals" : "or choose a file from your device"}</p><button className="primary" disabled={busy} onClick={() => inputRef.current?.click()}>{busy ? "Processing…" : "Choose document"} <ChevronRight size={16}/></button><small>PDF · DOCX · TXT &nbsp; / &nbsp; 4 MB MAX</small>
      {busy && <div className="progress"><span/></div>}
    </div>
    {error && <div className="error" role="alert"><AlertTriangle size={17}/>{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    {analysis && <div className="mb-4 flex flex-wrap items-center gap-3"><button className="outline" disabled={historySaving} onClick={async () => { setHistorySaving(true); setHistoryMessage(""); try { const response = await fetch("/api/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: analysis.fileName, coverage: analysis.coverage, status: analysis.status, extractedCharacters: analysis.extractedCharacters, findingCount: analysis.findings.length }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not save review."); setHistoryMessage("Review metadata saved to your private history."); } catch (e) { setHistoryMessage(e instanceof Error ? e.message : "Could not save review."); } finally { setHistorySaving(false); } }}>{historySaving ? "Saving…" : "Save to history"}</button>{historyMessage && <span role="status" className="text-sm">{historyMessage}</span>}<Link href="/history" className="text-sm underline">View saved history</Link></div>}
    {analysis && <><div className="result-head"><div><span className="eyebrow">02 / SCREENING RESULT</span><h2>Document signals</h2><p>{analysis.fileName} · {analysis.extractedCharacters.toLocaleString()} characters extracted</p></div><div className="result-actions"><button className="outline" onClick={exportText}><Download size={16}/> Export TXT</button><button className="outline" onClick={() => window.print()}><Printer size={16}/> Print / Save PDF</button></div></div>
      <div className="grid-results"><div className="panel score-card"><div className="card-title">REFERENCE COVERAGE <span className="info">i</span></div><div className="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#edf1f5" strokeWidth="8"/><circle cx="50" cy="50" r="42" fill="none" stroke="#10a995" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - coverage / 100)} transform="rotate(-90 50 50)"/></svg><div><strong>{coverage}</strong><small>%</small></div></div><h3>{analysis.status}</h3><p>{analysis.disclaimer}</p><div className="score-note"><AlertTriangle size={15}/> Text references only — not legal strength or proof.</div></div>
      <div className="panel findings-card"><div className="card-title">REVIEW SIGNALS <span className="count">{analysis.findings.length}</span></div>{analysis.findings.length ? analysis.findings.map((f, i) => <div className="finding" key={i}><span className={"severity " + f.severity}/><div><b>{f.title}</b><p>{f.detail}</p></div></div>) : <p className="empty">No matching review signals were detected in the extracted text.</p>}<div className="summary-box">{analysis.summary}</div></div></div>
      <div className="grid-results lower-grid"><div className="panel list-card"><div className="card-title">POSSIBLE EVIDENCE REFERENCES</div>{analysis.evidence.length ? analysis.evidence.map((x) => <div className="list-line" key={x}><CheckCircle2 size={16}/>{x}</div>) : <p className="empty">No obvious evidence references detected.</p>}</div><div className="panel list-card"><div className="card-title">REFERENCE CATEGORIES NOT DETECTED</div>{analysis.missing.map((x) => <div className="list-line gap-line" key={x}><AlertTriangle size={15}/>{x}</div>)}</div></div>
      <div className="panel next-card"><div className="card-title">SUGGESTED NEXT STEPS</div><div className="steps">{analysis.nextSteps.map((x, i) => <div key={i}><span>{String(i + 1).padStart(2, "0")}</span>{x}</div>)}</div></div>
    </>}
    <div className="section-head" id="escalation"><div><span className="eyebrow">03 / RESPONSE WORKSPACE</span><h2>Prepare your next move</h2><p>Build a measured response from facts you can verify.</p></div></div>
    <div className="panel response-panel"><div className="tabs">{stages.map((s) => <button key={s} className={stage === s ? "selected" : ""} onClick={() => { setStage(s); setLetter(stageLetters[s]); }}>{s}</button>)}</div><div className="response-body"><div><h3>{stage === "Review" ? "Clarify the record" : stage === "Notice" ? "Prepare a formal notice" : "Plan an escalation"}</h3><p>{stage === "Review" ? "Start with a neutral request for documents and clarification." : stage === "Notice" ? "Use only verified facts and check the agreement and applicable deadlines first." : "Before escalating, organize the chronology and seek appropriate professional review."}</p><label htmlFor="letter-draft">Draft workspace</label><textarea id="letter-draft" value={letter} onChange={(e) => setLetter(e.target.value)} rows={10}/><div className="actions"><button className="primary" onClick={() => void copy(letter)}><Copy size={15}/> Copy draft</button><span>Review all placeholders before use.</span></div></div><div className="tips"><div className="tip-icon"><ShieldCheck size={19}/></div><b>Keep it evidence-led</b><p>State dates, amounts and events only when you can support them with records.</p><hr/><b>Before sending</b><ul><li>Check the signed agreement.</li><li>Verify names, dates and amounts.</li><li>Check relevant deadlines.</li><li>Get qualified legal review.</li></ul></div></div></div>
    <div className="panel simulator"><div className="sim-head"><div className="tip-icon"><MessageSquareText size={19}/></div><div><h3>Excuse Buster · response review</h3><p>Paste the other party’s explanation. The tool flags common response themes and gives you neutral questions and records to verify. A match is not proof that the explanation is wrong.</p></div></div><textarea value={counter} onChange={(e) => { setCounter(e.target.value); setReply(""); }} rows={4} maxLength={30000} placeholder="Paste the response, for example: “The warranty has expired and the issue was reported too late…”"/><div className="actions"><button className="outline" onClick={() => setReply(counter.trim() ? counterReview.summary : "Paste a response first.")}>Review response <ChevronRight size={15}/></button><span>{counter.length.toLocaleString()} / 30,000 characters</span></div>{reply && <div className="sim-result" role="status">{reply}</div>}{counter.trim() && <><div className="excuse-results"><div className="card-title">COUNTER-ARGUMENT REVIEW · {counterReview.checks.length} TOPICS</div><p>{counterReview.summary}</p>{counterReview.checks.map((item) => <article className="excuse-item" key={item.topic}><b>{item.topic}</b><p>Matched wording: “{item.matchedPhrase}”</p><p><strong>Question to verify:</strong> {item.question}</p><p><strong>Records to check:</strong> {item.records.join(" · ")}</p></article>)}<p className="empty">{counterReview.limitation}</p></div><div className="excuse-results"><div className="card-title">EXCUSE BUSTER THEMES · {excuseChecks.length}</div>{excuseChecks.length ? excuseChecks.map((item) => <article className="excuse-item" key={item.category}><b>{item.category}</b><p>{item.signal}</p><p><strong>Question to ask:</strong> {item.verify}</p><p><strong>Records to check:</strong> {item.records.join(" · ")}</p></article>) : <p className="empty">No listed theme was detected. Read the response manually and identify its exact factual and contractual basis.</p>}</div></>}</div>
    <div className="panel simulator">
      <div className="sim-head"><div className="tip-icon"><ScanSearch size={19}/></div><div><h3>Evidence-to-Claim Matching</h3><p>Compare dates, amounts and reference numbers across 2–5 records. Differences are review leads, not proof of an error.</p></div></div>
      <input type="file" multiple accept=".pdf,.docx,.txt,application/pdf" onChange={(event) => {
        const files = Array.from(event.target.files ?? []).slice(0, 5);
        setCompareFiles(files);
        setCompareResult(null);
        const total = files.reduce((sum, file) => sum + file.size, 0);
        setCompareError(total > MAX_UPLOAD_BYTES ? "Selected files total more than 4 MB. Choose fewer or smaller documents." : "");
      }} />
      <div className="actions"><span>{compareFiles.length} / 5 documents selected · PDF, DOCX, TXT · 4 MB total per comparison</span><button className="primary" disabled={compareBusy || compareFiles.length < 2} onClick={() => void compareDocuments()}>{compareBusy ? "Comparing…" : "Compare documents"} <ChevronRight size={15}/></button></div>
      {compareError && <div className="error" role="alert">{compareError}</div>}
      {compareResult && <div className="excuse-results"><div className="card-title">COMPARISON RESULT · {compareResult.documentsReviewed} DOCUMENTS · {compareResult.differences.length} DIFFERENCES</div><p>{compareResult.sharedAnchors} shared labelled fields detected.</p>{compareResult.differences.length ? compareResult.differences.map((item, index) => <article className="excuse-item" key={item.type + index}><b>{item.type.toUpperCase()} DIFFERENCE</b><p>{item.note}</p>{item.values.map((value, valueIndex) => <p key={value.fileName + valueIndex}><strong>{value.fileName}:</strong> {value.value} — {value.context}</p>)}</article>) : <p className="empty">No cross-document differences were detected by the supported text patterns.</p>}<div className="summary-box">{compareResult.limitations.map((item) => <p key={item}>{item}</p>)}</div></div>}
    </div>
    <footer><span>© 2026 ClaimShield AI</span><span>Educational document screening · Not a law firm or legal advice</span><Link href="/privacy" className="underline underline-offset-4">Privacy & data handling</Link></footer></div></section>
  </main>;
}