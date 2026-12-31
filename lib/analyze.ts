export type Finding = { title: string; detail: string; severity: "high" | "medium" | "low" };
export type Analysis = {
  fileName: string; extractedCharacters: number; score: number; status: string;
  summary: string; findings: Finding[]; evidence: string[]; missing: string[];
  nextSteps: string[]; disclaimer: string;
};

const patterns: Array<{ re: RegExp; title: string; detail: string; severity: Finding["severity"] }> = [
  { re: /without prejudice|subject to contract/i, title: "Conditional wording found", detail: "The document contains wording that may qualify or limit the statement. Review the surrounding clause and context.", severity: "medium" },
  { re: /payment due|invoice|amount due|outstanding balance/i, title: "Payment obligation referenced", detail: "A payment or invoice obligation appears in the text. Confirm the amount, due date and supporting invoice.", severity: "medium" },
  { re: /deadline|within \d+ days|no later than|by \d{1,2}[\/.-]\d{1,2}/i, title: "Time limit referenced", detail: "A deadline or response period may apply. Verify the triggering date and the governing agreement.", severity: "high" },
  { re: /delivered|delivery|completed|performed the work/i, title: "Performance or delivery referenced", detail: "The document refers to work or delivery. Match this statement with acceptance records, receipts or correspondence.", severity: "medium" },
  { re: /breach|failed to|non[- ]?compliance|default/i, title: "Potential dispute language", detail: "Dispute-related wording appears. Treat it as an allegation until corroborated by independent evidence.", severity: "high" },
  { re: /refund|credit note|reimbursement/i, title: "Adjustment or refund referenced", detail: "A financial adjustment is mentioned. Reconcile it against account statements and transaction records.", severity: "low" }
];

export function analyzeText(text: string, fileName: string): Analysis {
  const clean = text.replace(/\s+/g, " ").trim();
  const findings = patterns.filter(p => p.re.test(clean)).map(p => ({ title: p.title, detail: p.detail, severity: p.severity }));
  const evidence = [
    ...(/invoice|payment|amount due|outstanding/i.test(clean) ? ["Payment or invoice reference"] : []),
    ...(/email|letter|notice|correspondence/i.test(clean) ? ["Written communication reference"] : []),
    ...(/deliver|completed|performed|acceptance/i.test(clean) ? ["Performance or delivery reference"] : [])
  ];
  const missing = ["Signed agreement or applicable terms", "Dated proof of delivery or performance", "Invoice and payment ledger", "Relevant email or message thread"].filter(x => !clean.toLowerCase().includes(x.split(" ")[0].toLowerCase()));
  const score = Math.max(8, Math.min(94, 24 + findings.length * 11 + evidence.length * 8 - (clean.length < 500 ? 10 : 0)));
  return {
    fileName, extractedCharacters: clean.length, score,
    status: score >= 70 ? "Stronger document signals" : score >= 45 ? "Mixed document signals" : "More evidence needed",
    summary: clean.length < 80 ? "The extracted text is too short for a meaningful review. Add the relevant agreement, notice or correspondence." : `The document contains ${findings.length} review signal(s) and ${evidence.length} possible evidence reference(s). This is a text-based screening result, not a legal conclusion.`,
    findings, evidence, missing,
    nextSteps: ["Confirm the parties, dates and applicable contract terms.", "Match every alleged obligation with primary evidence.", "Create a dated chronology and reconcile any amounts.", "Have a qualified legal professional review before sending a formal demand."],
    disclaimer: "Automated document screening only. This score is not a probability of winning, legal advice, or a finding that a claim is valid."
  };
}