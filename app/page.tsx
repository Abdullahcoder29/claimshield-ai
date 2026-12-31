"use client";

import { useMemo, useRef, useState } from "react";
import { reviewExcuses } from "@/lib/excuse-buster";
import { ShieldCheck, FileText, UploadCloud, ScanSearch, Scale, Copy, Download, AlertTriangle, CheckCircle2, ChevronRight, MessageSquareText, Sparkles, X, Printer } from "lucide-react";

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stage, setStage] = useState<Stage>("Review");
  const [reply, setReply] = useState("");
  const [counter, setCounter] = useState("");
  const [drag, setDrag] = useState(false);
  const [letter, setLetter] = useState(stageLetters.Review);
  const coverage = analysis?.coverage ?? 0;
  const circumference = 2 * Math.PI * 42;

  const scan = async (file?: File) => {
    if (!file) return;
    setError("");
    setBusy(true);
    setAnalysis(null);
    const data = new FormData();
    data.append("file", file);
    try {
      const res = await fetch("/api/analyze", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setAnalysis(json.analysis as Analysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not analyze file.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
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

  const counterResult = useMemo(() => {
    if (!counter.trim()) return "";
    const s = counter.toLowerCase();
    const checks = [
      ["Request for proof", /prove|evidence|record|document/.test(s)],
      ["Dates or timeline", /date|deadline|when|time|period/.test(s)],
      ["Payment or amount", /payment|amount|invoice|refund|cost/.test(s)],
      ["Contractual basis", /contract|agreement|term|clause/.test(s)]
    ].filter((item) => item[1]).map((item) => item[0]);
    return checks.length
      ? "Topics mentioned in the response: " + checks.join(", ") + ". Verify each point against the original documents; keyword matches do not establish whether the argument is correct."
      : "No review topic was detected by the basic keyword check. Manually identify the specific clause, event, date and record supporting the other party's position.";
  }, [counter]);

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
    <aside className="sidebar"><div className="brand"><span className="brand-mark"><ShieldCheck size={22}/></span><span>ClaimShield<span className="brand-ai"> AI</span></span></div><div className="nav-label">WORKSPACE</div><a className="nav active" href="#overview"><Scale size={17}/> Claim overview</a><a className="nav" href="#documents"><FileText size={17}/> Document review</a><a className="nav" href="#escalation"><MessageSquareText size={17}/> Response builder</a><div className="side-bottom"><div className="secure"><ShieldCheck size={17}/><div><b>Private workspace</b><small>Files processed for review</small></div></div><small>CLAIM INTELLIGENCE · MVP</small></div></aside>
    <section className="main-area"><header className="topbar"><div><span className="crumb">Workspace</span><ChevronRight size={14}/><b>Claim overview</b></div><span className="demo-pill"><span/> DEMO WORKSPACE</span></header>
    <div className="content" id="overview"><div className="hero"><div><div className="eyebrow"><Sparkles size={14}/> DOCUMENT INTELLIGENCE</div><h1>Make every claim<br/><em>evidence-led.</em></h1><p>Review documents, surface evidence gaps and prepare a clearer next step — all in one workspace.</p></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-shield"><ShieldCheck size={54}/></div><span className="float-tag tag-a"><CheckCircle2 size={14}/> Evidence mapped</span><span className="float-tag tag-b"><ScanSearch size={14}/> Review ready</span></div></div>
    <div className="section-head" id="documents"><div><span className="eyebrow">01 / DOCUMENT REVIEW</span><h2>Start with your evidence</h2><p>Upload one PDF, DOCX or TXT document (max 8 MB).</p></div><button className="text-button" onClick={() => { setAnalysis(sample); setError(""); }}>Load sample review <ChevronRight size={15}/></button></div>
    <div className={"upload panel " + (drag ? "dragging" : "")} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void scan(e.dataTransfer.files[0]); }}>
      <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,application/pdf" hidden onChange={(e) => void scan(e.target.files?.[0])}/>
      <div className="upload-icon"><UploadCloud size={25}/></div><h3>{busy ? "Reviewing document…" : "Drop your document here"}</h3><p>{busy ? "Extracting text and checking for review signals" : "or choose a file from your device"}</p><button className="primary" disabled={busy} onClick={() => inputRef.current?.click()}>{busy ? "Processing…" : "Choose document"} <ChevronRight size={16}/></button><small>PDF · DOCX · TXT &nbsp; / &nbsp; 8 MB MAX</small>
      {busy && <div className="progress"><span/></div>}
    </div>
    {error && <div className="error" role="alert"><AlertTriangle size={17}/>{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    {analysis && <><div className="result-head"><div><span className="eyebrow">02 / SCREENING RESULT</span><h2>Document signals</h2><p>{analysis.fileName} · {analysis.extractedCharacters.toLocaleString()} characters extracted</p></div><div className="result-actions"><button className="outline" onClick={exportText}><Download size={16}/> Export TXT</button><button className="outline" onClick={() => window.print()}><Printer size={16}/> Print / Save PDF</button></div></div>
      <div className="grid-results"><div className="panel score-card"><div className="card-title">REFERENCE COVERAGE <span className="info">i</span></div><div className="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#edf1f5" strokeWidth="8"/><circle cx="50" cy="50" r="42" fill="none" stroke="#10a995" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - coverage / 100)} transform="rotate(-90 50 50)"/></svg><div><strong>{coverage}</strong><small>%</small></div></div><h3>{analysis.status}</h3><p>{analysis.disclaimer}</p><div className="score-note"><AlertTriangle size={15}/> Text references only — not legal strength or proof.</div></div>
      <div className="panel findings-card"><div className="card-title">REVIEW SIGNALS <span className="count">{analysis.findings.length}</span></div>{analysis.findings.length ? analysis.findings.map((f, i) => <div className="finding" key={i}><span className={"severity " + f.severity}/><div><b>{f.title}</b><p>{f.detail}</p></div></div>) : <p className="empty">No matching review signals were detected in the extracted text.</p>}<div className="summary-box">{analysis.summary}</div></div></div>
      <div className="grid-results lower-grid"><div className="panel list-card"><div className="card-title">POSSIBLE EVIDENCE REFERENCES</div>{analysis.evidence.length ? analysis.evidence.map((x) => <div className="list-line" key={x}><CheckCircle2 size={16}/>{x}</div>) : <p className="empty">No obvious evidence references detected.</p>}</div><div className="panel list-card"><div className="card-title">REFERENCE CATEGORIES NOT DETECTED</div>{analysis.missing.map((x) => <div className="list-line gap-line" key={x}><AlertTriangle size={15}/>{x}</div>)}</div></div>
      <div className="panel next-card"><div className="card-title">SUGGESTED NEXT STEPS</div><div className="steps">{analysis.nextSteps.map((x, i) => <div key={i}><span>{String(i + 1).padStart(2, "0")}</span>{x}</div>)}</div></div>
    </>}
    <div className="section-head" id="escalation"><div><span className="eyebrow">03 / RESPONSE WORKSPACE</span><h2>Prepare your next move</h2><p>Build a measured response from facts you can verify.</p></div></div>
    <div className="panel response-panel"><div className="tabs">{stages.map((s) => <button key={s} className={stage === s ? "selected" : ""} onClick={() => { setStage(s); setLetter(stageLetters[s]); }}>{s}</button>)}</div><div className="response-body"><div><h3>{stage === "Review" ? "Clarify the record" : stage === "Notice" ? "Prepare a formal notice" : "Plan an escalation"}</h3><p>{stage === "Review" ? "Start with a neutral request for documents and clarification." : stage === "Notice" ? "Use only verified facts and check the agreement and applicable deadlines first." : "Before escalating, organize the chronology and seek appropriate professional review."}</p><label htmlFor="letter-draft">Draft workspace</label><textarea id="letter-draft" value={letter} onChange={(e) => setLetter(e.target.value)} rows={10}/><div className="actions"><button className="primary" onClick={() => void copy(letter)}><Copy size={15}/> Copy draft</button><span>Review all placeholders before use.</span></div></div><div className="tips"><div className="tip-icon"><ShieldCheck size={19}/></div><b>Keep it evidence-led</b><p>State dates, amounts and events only when you can support them with records.</p><hr/><b>Before sending</b><ul><li>Check the signed agreement.</li><li>Verify names, dates and amounts.</li><li>Check relevant deadlines.</li><li>Get qualified legal review.</li></ul></div></div></div>
    <div className="panel simulator"><div className="sim-head"><div className="tip-icon"><MessageSquareText size={19}/></div><div><h3>Excuse Buster · response review</h3><p>Paste the other party’s explanation. The tool flags common response themes and gives you neutral questions and records to verify. A match is not proof that the explanation is wrong.</p></div></div><textarea value={counter} onChange={(e) => { setCounter(e.target.value); setReply(""); }} rows={4} maxLength={30000} placeholder="Paste the response, for example: “The warranty has expired and the issue was reported too late…”"/><div className="actions"><button className="outline" onClick={() => setReply(counter.trim() ? counterResult : "Paste a response first.")}>Review response <ChevronRight size={15}/></button><span>{counter.length.toLocaleString()} / 30,000 characters</span></div>{reply && <div className="sim-result" role="status">{reply}</div>}{counter.trim() && <div className="excuse-results"><div className="card-title">POTENTIAL THEMES TO VERIFY · {excuseChecks.length}</div>{excuseChecks.length ? excuseChecks.map((item) => <article className="excuse-item" key={item.category}><b>{item.category}</b><p>{item.signal}</p><p><strong>Question to ask:</strong> {item.verify}</p><p><strong>Records to check:</strong> {item.records.join(" · ")}</p></article>) : <p className="empty">No listed theme was detected. Read the response manually and identify its exact factual and contractual basis.</p>}</div>}</div>
    <footer><span>© 2026 ClaimShield AI</span><span>Educational document screening · Not a law firm or legal advice</span></footer></div></section>
  </main>;
}