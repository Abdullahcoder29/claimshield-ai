export type ExcuseCheck = {
  category: string;
  signal: string;
  verify: string;
  records: string[];
};

const rules: Array<{ category: string; pattern: RegExp; signal: string; verify: string; records: string[] }> = [
  { category: "Insufficient evidence", pattern: /\b(no proof|no evidence|cannot verify|not documented|no record)\b/i, signal: "The response questions whether the event is documented.", verify: "Identify the exact fact being disputed and whether the response explains what evidence would be accepted.", records: ["Original receipt or invoice", "Dated emails or support tickets", "Delivery or service records"] },
  { category: "Outside coverage period", pattern: /\b(out of warranty|warranty (has )?expired|outside (the )?(coverage|warranty) period|expired warranty)\b/i, signal: "The response refers to an expired or inapplicable coverage period.", verify: "Check the start date, duration, exclusions, extensions and the date the issue was first reported.", records: ["Warranty certificate or policy", "Purchase receipt", "First complaint or fault report"] },
  { category: "Misuse or customer damage", pattern: /\b(misuse|user damage|customer damage|improper use|physical damage)\b/i, signal: "The response attributes the issue to use or damage.", verify: "Ask for the inspection findings, photographs, testing method and the clause relied upon. Do not assume the allegation is correct.", records: ["Inspection report", "Dated photographs", "Relevant product or service terms"] },
  { category: "Delay or missed deadline", pattern: /\b(late|too late|missed deadline|time.?barred|limitation period|reported after)\b/i, signal: "The response relies on timing or a deadline.", verify: "Confirm the exact deadline, how it was calculated, when it began and whether the communication record changes the timeline.", records: ["Chronology of events", "Submission confirmation", "Emails, tickets or delivery receipts"] },
  { category: "Refund or adjustment already issued", pattern: /\b(refund (has been|was|is) (already )?(issued|processed)|already refunded|credit (has been|was) issued|reimbursement sent)\b/i, signal: "The response says an adjustment or refund has already been made.", verify: "Match the amount, date, destination and transaction reference against the account statement.", records: ["Bank or card statement", "Refund transaction reference", "Credit note or settlement confirmation"] },
  { category: "Third-party responsibility", pattern: /\b(third party|manufacturer|courier|supplier|vendor) (is|was|are) responsible|not our responsibility|contact the manufacturer\b/i, signal: "The response redirects responsibility to another organization.", verify: "Check the agreement and communications to identify each party's stated role and the correct complaint route.", records: ["Order or service agreement", "Seller and manufacturer communications", "Courier or supplier tracking records"] },
  { category: "Terms or exclusion relied upon", pattern: /\b(excluded|exclusion|not covered|terms do not|policy does not cover|clause \d+)\b/i, signal: "The response appears to rely on a term or exclusion.", verify: "Request the exact version and wording of the term, and check whether it was supplied and applicable to this transaction.", records: ["Full terms or policy version", "Proof the terms were supplied", "Relevant order or service confirmation"] }
];

export function reviewExcuses(input: string): ExcuseCheck[] {
  const text = input.replace(/\s+/g, " ").trim().slice(0, 30_000);
  if (!text) return [];
  return rules.filter((rule) => rule.pattern.test(text)).map(({ category, signal, verify, records }) => ({
    category, signal, verify, records
  }));
}
