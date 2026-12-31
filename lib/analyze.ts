export type Finding = { title: string; detail: string; severity: "high" | "medium" | "low" };
export type Analysis = {
  fileName: string;
  extractedCharacters: number;
  coverage: number;
  status: string;
  summary: string;
  findings: Finding[];
  evidence: string[];
  missing: string[];
  nextSteps: string[];
  disclaimer: string;
};

const signals = [
  { key: "contract", label: "Contract or policy terms", re: /\b(contract|agreement|terms and conditions|warranty|policy|clause)\b/i },
  { key: "communication", label: "Written communication", re: /\b(email|letter|notice|message|correspondence|ticket|case reference)\b/i },
  { key: "financial", label: "Payment or transaction records", re: /\b(invoice|payment|amount due|outstanding|refund|receipt|transaction|credit note)\b/i },
  { key: "performance", label: "Delivery or performance records", re: /\b(deliver(?:y|ed)|dispatch|completed|performed|acceptance|service report|work order)\b/i }
] as const;

const patterns: Array<{ re: RegExp; title: string; detail: string; severity: Finding["severity"] }> = [
  { re: /\b(without prejudice|subject to contract)\b/i, title: "Conditional wording found", detail: "The document contains wording that may qualify a statement. Review the full clause and its context.", severity: "medium" },
  { re: /\b(deadline|within \d+ days|no later than|response period)\b/i, title: "Time limit referenced", detail: "A time limit may apply. Verify the triggering event, calendar rules and governing terms.", severity: "high" },
  { re: /\b(breach|failed to|non[- ]?compliance|default)\b/i, title: "Dispute-related wording found", detail: "This wording is an allegation or assertion, not proof. Compare it with independent records.", severity: "medium" },
  { re: /\b(refund|credit note|reimbursement)\b/i, title: "Adjustment or refund referenced", detail: "Reconcile the stated adjustment with transaction records and account statements.", severity: "low" }
];

export function analyzeText(text: string, fileName: string): Analysis {
  const clean = text.replace(/\s+/g, " ").trim().slice(0, 200_000);
  const findings = patterns.filter(p => p.re.test(clean)).map(p => ({ title: p.title, detail: p.detail, severity: p.severity }));
  const present = signals.filter(signal => signal.re.test(clean));
  const evidence = present.map(signal => signal.label);
  const missing = signals.filter(signal => !signal.re.test(clean)).map(signal => signal.label);
  const coverage = Math.round((present.length / signals.length) * 100);
  const status = coverage === 100 ? "All reference categories detected" : coverage >= 50 ? "Some reference categories detected" : "More supporting references to check";
  const summary = clean.length < 80
    ? "The extracted text is very short. Add the relevant agreement, correspondence or transaction records before relying on this screening."
    : `The text contains references in ${present.length} of ${signals.length} review categories and ${findings.length} additional wording signal(s). A reference does not prove that the underlying event occurred.`;
  return {
    fileName, extractedCharacters: clean.length, coverage, status, summary, findings, evidence, missing,
    nextSteps: [
      "Confirm the parties, dates and applicable contract, warranty or policy terms.",
      "Match each important statement with an original, dated record.",
      "Create a chronology and reconcile any amounts against receipts or account records.",
      "Have a qualified professional review formal correspondence and applicable deadlines."
    ],
    disclaimer: "Reference coverage is a text-matching aid only. It is not a legal-strength score, probability of success, legal advice or a finding that a claim is valid."
  };
}