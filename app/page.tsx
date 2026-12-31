"use client";

import { useMemo, useRef, useState } from "react";
import { ShieldCheck, FileText, UploadCloud, ScanSearch, Scale, Copy, Download, AlertTriangle, CheckCircle2, ChevronRight, MessageSquareText, Sparkles, X } from "lucide-react";

type Analysis = { fileName:string; extractedCharacters:number; score:number; status:string; summary:string; findings:{title:string;detail:string;severity:"high"|"medium"|"low"}[]; evidence:string[]; missing:string[]; nextSteps:string[]; disclaimer:string };
const stages = ["Review","Notice","Escalation"];
const stageLetters: Record<string,string> = {
  Review: "Subject: Request for clarification and supporting records\\n\\nDear [Recipient],\\n\\nI am writing regarding [matter/reference]. Please clarify the relevant obligation, current status, and provide copies of the records relied upon.\\n\\nPlease confirm the relevant dates, amounts and supporting documents. I would appreciate a written response by [reasonable date].\\n\\nThis message is intended to clarify the record and does not waive any rights or remedies.\\n\\nRegards,\\n[Your name]",
  Notice: "Subject: Formal notice requesting resolution — [matter/reference]\\n\\nDear [Recipient],\\n\\nI am writing to formally set out the unresolved matter concerning [brief factual description]. Based on the records currently available to me, the relevant events are: [dated facts and document references].\\n\\nPlease review the attached supporting records and provide your written position, including any documents or contractual terms on which you rely, by [reasonable date].\\n\\nI remain open to resolving this matter constructively. This draft should be checked against the agreement, applicable deadlines and local requirements before sending.\\n\\nRegards,\\n[Your name]",
  Escalation: "Subject: Request for review and escalation — [matter/reference]\\n\\nDear [Escalation contact],\\n\\nI am requesting a review of the unresolved matter concerning [brief description]. I previously contacted [person/team] on [dates]. The issue remains unresolved for the following documented reasons: [concise facts and evidence references].\\n\\nPlease confirm the appropriate review process, provide a case/reference number, and advise what further information is required. I would appreciate a written response by [reasonable date].\\n\\nI have included a chronology and copies of relevant records for review.\\n\\nRegards,\\n[Your name]"
};
const sample: Analysis = {fileName:"sample-contract.txt",extractedCharacters:1260,score:68,status:"Mixed document signals",summary:"The sample includes payment and delivery references. Compare them with signed terms and primary records before drawing conclusions.",findings:[{title:"Payment obligation referenced",detail:"A payment or invoice obligation appears. Confirm amount, due date and invoice.",severity:"medium"},{title:"Performance or delivery referenced",detail:"Match delivery statements with acceptance records or receipts.",severity:"medium"}],evidence:["Payment or invoice reference","Performance or delivery reference"],missing:["Signed agreement or applicable terms","Dated proof of delivery or performance","Invoice and payment ledger"],nextSteps:["Confirm the parties, dates and applicable contract terms.","Match each alleged obligation with primary evidence.","Create a dated chronology and reconcile amounts.","Ask a qualified legal professional to review formal correspondence."],disclaimer:"Demo screening only. Not legal advice or a prediction of case outcome."};

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [analysis,setAnalysis] = useState<Analysis|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [stage,setStage] = useState("Review");
  const [reply,setReply] = useState("");
  const [counter,setCounter] = useState("");
  const [drag,setDrag] = useState(false);
  const [letter,setLetter] = useState("Subject: Request for clarification and supporting records\n\nDear [Recipient],\n\nI am writing regarding [matter/reference]. Please provide clarification of the relevant contractual obligation, the current status, and copies of any records relied upon.\n\nFor accuracy, please confirm the dates, amounts and supporting documents. I would appreciate a written response by [reasonable date].\n\nThis message is intended to clarify the record and does not waive any rights or remedies.\n\nRegards,\n[Your name]");
  const score = analysis?.score ?? 0;
  const circumference = 2*Math.PI*42;
  const scan = async (file?:File) => {
    if(!file) return;
    setError(""); setBusy(true); setAnalysis(null);
    const data = new FormData(); data.append("file",file);
    try {
      const res = await fetch("/api/analyze",{method:"POST",body:data});
      const json = await res.json();
      if(!res.ok) throw new Error(json.error || "Analysis failed");
      setAnalysis(json.analysis);
    } catch(e) { setError(e instanceof Error ? e.message : "Could not analyze file."); }
    finally { setBusy(false); }
  };
  const copy = async (value:string) => { try { await navigator.clipboard.writeText(value); } catch { setError("Clipboard access was blocked. Select and copy the text manually."); } };
  const counterResult = useMemo(() => {
    if(!counter.trim()) return "";
    const s=counter.toLowerCase();
    const checks=[["Request for proof",/prove|evidence|record|document/.test(s)],["Dates or timeline",/date|deadline|when|time|period/.test(s)],["Payment or amount",/payment|amount|invoice|refund|cost/.test(s)],["Contractual basis",/contract|agreement|term|clause/.test(s)]].filter(x=>x[1]).map(x=>x[0]);
    return checks.length ? "Review points detected: "+checks.join(", ")+". Ask for the exact supporting record and verify it against the agreement." : "No clear evidence category was detected. Ask the other party to identify the specific clause, event and record supporting their position.";
  },[counter]);
  const exportText = () => {
    if(!analysis) return;
    const content = [`CLAIMSHIELD AI — DOCUMENT REVIEW`,`File: ${analysis.fileName}`,`Screening signal score: ${analysis.score}/100`,analysis.summary,"", "FINDINGS",...analysis.findings.map(f=>`- ${f.title}: ${f.detail}`),"","POSSIBLE EVIDENCE",...analysis.evidence.map(x=>"- "+x),"","EVIDENCE GAPS",...analysis.missing.map(x=>"- "+x),"","NEXT STEPS",...analysis.nextSteps.map((x,i)=>`${i+1}. ${x}`),"",analysis.disclaimer].join("\n");
    const blob=new Blob([content],{type:"text/plain"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="claimshield-review.txt"; a.click(); URL.revokeObjectURL(url);
  };
  return <main className="min-h-screen">
    <aside className="sidebar"><div className="brand"><span className="brand-mark"><ShieldCheck size={22}/></span><span>ClaimShield<span className="brand-ai"> AI</span></span></div><div className="nav-label">WORKSPACE</div><a className="nav active"><Scale size={17}/> Claim overview</a><a className="nav" href="#documents"><FileText size={17}/> Document review</a><a className="nav" href="#escalation"><MessageSquareText size={17}/> Response builder</a><div className="side-bottom"><div className="secure"><ShieldCheck size={17}/><div><b>Private workspace</b><small>Files processed for review</small></div></div><small>CLAIM INTELLIGENCE · MVP</small></div></aside>
    <section className="main-area"><header className="topbar"><div><span className="crumb">Workspace</span><ChevronRight size={14}/><b>Claim overview</b></div><span className="demo-pill"><span/> DEMO WORKSPACE</span></header>
    <div className="content"><div className="hero"><div><div className="eyebrow"><Sparkles size={14}/> DOCUMENT INTELLIGENCE</div><h1>Make every claim<br/><em>evidence-led.</em></h1><p>Review documents, surface evidence gaps and prepare a clearer next step — all in one workspace.</p></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-shield"><ShieldCheck size={54}/></div><span className="float-tag tag-a"><CheckCircle2 size={14}/> Evidence mapped</span><span className="float-tag tag-b"><ScanSearch size={14}/> Review ready</span></div></div>
    <div className="section-head" id="documents"><div><span className="eyebrow">01 / DOCUMENT REVIEW</span><h2>Start with your evidence</h2><p>Upload one PDF, DOCX or TXT document (max 8 MB).</p></div><button className="text-button" onClick={()=>{setAnalysis(sample);setError("");}}>Load sample review <ChevronRight size={15}/></button></div>
    <div className={"upload panel "+(drag?"dragging":"")} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void scan(e.dataTransfer.files[0]);}}>
      <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,application/pdf" hidden onChange={e=>void scan(e.target.files?.[0])}/>
      <div className="upload-icon"><UploadCloud size={25}/></div><h3>{busy?"Reviewing document…":"Drop your document here"}</h3><p>{busy?"Extracting text and checking for review signals":"or choose a file from your device"}</p><button className="primary" disabled={busy} onClick={()=>inputRef.current?.click()}>{busy?"Processing…":"Choose document"} <ChevronRight size={16}/></button><small>PDF · DOCX · TXT &nbsp; / &nbsp; 8 MB MAX</small>
      {busy&&<div className="progress"><span/></div>}
    </div>
    {error&&<div className="error"><AlertTriangle size={17}/>{error}<button onClick={()=>setError("")}><X size={15}/></button></div>}
    {analysis&&<><div className="result-head"><div><span className="eyebrow">02 / SCREENING RESULT</span><h2>Document signals</h2><p>{analysis.fileName} · {analysis.extractedCharacters.toLocaleString()} characters extracted</p></div><button className="outline" onClick={exportText}><Download size={16}/> Export review</button></div>
      <div className="grid-results"><div className="panel score-card"><div className="card-title">CASE SIGNAL INDICATOR <span className="info">i</span></div><div className="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#edf1f5" strokeWidth="8"/><circle cx="50" cy="50" r="42" fill="none" stroke="#10a995" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference* (1-score/100)} transform="rotate(-90 50 50)"/></svg><div><strong>{score}</strong><small>/100</small></div></div><h3>{analysis.status}</h3><p>{analysis.disclaimer}</p><div className="score-note"><AlertTriangle size={15}/> Screening signal only — not a legal strength rating.</div></div>
      <div className="panel findings-card"><div className="card-title">REVIEW SIGNALS <span className="count">{analysis.findings.length}</span></div>{analysis.findings.length?analysis.findings.map((f,i)=><div className="finding" key={i}><span className={"severity "+f.severity}/><div><b>{f.title}</b><p>{f.detail}</p></div></div>):<p className="empty">No matching review signals were detected in the extracted text.</p>}<div className="summary-box">{analysis.summary}</div></div></div>
      <div className="grid-results lower-grid"><div className="panel list-card"><div className="card-title">POSSIBLE EVIDENCE</div>{analysis.evidence.length?analysis.evidence.map(x=><div className="list-line" key={x}><CheckCircle2 size={16}/>{x}</div>):<p className="empty">No obvious evidence references detected.</p>}</div><div className="panel list-card"><div className="card-title">EVIDENCE GAPS TO CHECK</div>{analysis.missing.map(x=><div className="list-line gap-line" key={x}><AlertTriangle size={15}/>{x}</div>)}</div></div>
      <div className="panel next-card"><div className="card-title">SUGGESTED NEXT STEPS</div><div className="steps">{analysis.nextSteps.map((x,i)=><div key={i}><span>{String(i+1).padStart(2,"0")}</span>{x}</div>)}</div></div>
    </>}
    <div className="section-head" id="escalation"><div><span className="eyebrow">03 / RESPONSE WORKSPACE</span><h2>Prepare your next move</h2><p>Build a measured response from facts you can verify.</p></div></div>
    <div className="panel response-panel"><div className="tabs">{stages.map(s=><button key={s} className={stage===s?"selected":""} onClick={()=>{setStage(s);setLetter(stageLetters[s]);}}>{s}</button>)}</div><div className="response-body"><div><h3>{stage==="Review"?"Clarify the record":stage==="Notice"?"Prepare a formal notice":"Plan an escalation"}</h3><p>{stage==="Review"?"Start with a neutral request for documents and clarification.":stage==="Notice"?"Use only verified facts and check the agreement and applicable deadlines first.":"Before escalating, organize the chronology and seek appropriate professional review."}</p><label>Draft workspace</label><textarea value={letter} onChange={e=>setLetter(e.target.value)} rows={10}/><div className="actions"><button className="primary" onClick={()=>void copy(letter)}><Copy size={15}/> Copy draft</button><span>Review all placeholders before use.</span></div></div><div className="tips"><div className="tip-icon"><ShieldCheck size={19}/></div><b>Keep it evidence-led</b><p>State dates, amounts and events only when you can support them with records.</p><hr/><b>Before sending</b><ul><li>Check the signed agreement.</li><li>Verify names, dates and amounts.</li><li>Check relevant deadlines.</li><li>Get qualified legal review.</li></ul></div></div></div>
    <div className="panel simulator"><div className="sim-head"><div className="tip-icon"><MessageSquareText size={19}/></div><div><h3>Counter-argument simulator</h3><p>Paste the other party’s response to identify what needs verification.</p></div></div><textarea value={counter} onChange={e=>setCounter(e.target.value)} rows={3} placeholder="Paste a response or objection here…"/><button className="outline" onClick={()=>setReply(counter.trim()?counterResult:"Paste a response first.")}>Check response points <ChevronRight size={15}/></button>{reply&&<div className="sim-result">{reply}</div>}</div>
    <footer><span>© 2026 ClaimShield AI</span><span>Educational document screening · Not a law firm or legal advice</span></footer></div></section>
  </main>;
}