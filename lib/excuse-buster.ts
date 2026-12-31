export type ExcuseCheck = {
  category: string;
  signal: string;
  verify: string;
  records: string[];
};

type Rule = {
  category: string;
  pattern: RegExp;
  signal: string;
  verify: string;
  records: string[];
};

const rules: Rule[] = [
  {
    category: "Insufficient evidence",
    pattern: /\b(no proof|no evidence|cannot verify|can't verify|not documented|no record|unable to locate (the )?(order|account|claim|record))\b/i,
    signal: "The response says the event or transaction cannot be verified from the records currently available.",
    verify: "Ask which specific fact is unverified, what search was performed, and which alternative records would be accepted.",
    records: ["Original receipt or invoice", "Dated emails or support tickets", "Order confirmation or account history"]
  },
  {
    category: "Outside coverage period",
    pattern: /\b(out of warranty|warranty (period )?(has )?expired|outside (the )?(coverage|warranty) period|expired warranty|coverage period (has )?ended)\b/i,
    signal: "The response refers to an expired or inapplicable coverage period.",
    verify: "Check the coverage start date, duration, exclusions, extensions and the date the issue was first reported.",
    records: ["Warranty certificate or policy", "Purchase receipt", "First complaint or fault report"]
  },
  {
    category: "Misuse or customer damage",
    pattern: /\b(misuse|user damage|customer damage|improper use|physical damage|accidental damage)\b/i,
    signal: "The response attributes the issue to use or damage. This is an assertion that should be checked, not treated as established fact.",
    verify: "Ask for the inspection findings, dated photographs, testing method and exact clause relied upon.",
    records: ["Inspection report", "Dated photographs", "Relevant product or service terms"]
  },
  {
    category: "Delay or missed deadline",
    pattern: /\b(late|too late|missed deadline|time.?barred|limitation period|reported after|outside the (required )?timeframe|notification period)\b/i,
    signal: "The response relies on timing, notice or a deadline.",
    verify: "Confirm the exact deadline, how it was calculated, when it began and whether earlier communications affect the timeline.",
    records: ["Chronology of events", "Submission confirmation", "Emails, tickets or delivery receipts"]
  },
  {
    category: "Refund or adjustment already issued",
    pattern: /\b(refund.{0,35}(already )?(issued|processed|sent|completed|paid)|already refunded|credit (has been|was|is) issued|credit note (has been|was|is) created|reimbursement (sent|issued|processed))\b/i,
    signal: "The response says an adjustment or refund has already been made.",
    verify: "Match the amount, date, destination and transaction reference against the original payment method or account statement.",
    records: ["Bank or card statement", "Refund transaction reference", "Credit note or settlement confirmation"]
  },
  {
    category: "Third-party responsibility",
    pattern: /\b(third party|manufacturer|courier|supplier|vendor) (is|was|are) responsible|not our responsibility|contact the manufacturer|responsibility lies with\b/i,
    signal: "The response redirects responsibility to another organization.",
    verify: "Check the agreement and communications to identify each party's stated role and the appropriate complaint route.",
    records: ["Order or service agreement", "Seller and manufacturer communications", "Courier or supplier tracking records"]
  },
  {
    category: "Terms or exclusion relied upon",
    pattern: /\b(excluded|exclusion|not covered|terms do not|policy does not cover|clause \d+|not eligible under (the )?(policy|terms))\b/i,
    signal: "The response appears to rely on a term, policy or exclusion.",
    verify: "Request the exact wording and version of the term, and check whether it was supplied and applies to this transaction.",
    records: ["Full terms or policy version", "Proof the terms were supplied", "Relevant order or service confirmation"]
  },
  {
    category: "No fault found",
    pattern: /\b(no fault (was )?found|(?:inspection|testing|test results?) (?:found|showed|identified) no fault|found no fault|unable to reproduce (the )?(fault|issue)|no defect detected|passed (our )?(inspection|testing)|working as intended)\b/i,
    signal: "The response says an inspection or test did not reproduce or identify the reported issue.",
    verify: "Ask what tests were performed, under what conditions, and whether the reported symptoms and intermittent faults were considered.",
    records: ["Inspection or diagnostic report", "Test results and dates", "Your dated description, photos or recordings of the issue"]
  },
  {
    category: "Repair or replacement offered",
    pattern: /\b(repair (has been|was|will be) (completed|offered|arranged)|replacement (has been|was|will be) (sent|offered|arranged)|offered a repair|offered a replacement)\b/i,
    signal: "The response refers to a repair or replacement as the proposed or completed resolution.",
    verify: "Confirm whether the remedy was only offered or actually completed, its date, scope, and whether it addresses the reported issue.",
    records: ["Repair job sheet", "Replacement dispatch or delivery record", "Completion or acceptance confirmation"]
  },
  {
    category: "Claim rejected or closed",
    pattern: /\b(claim (has been|was) (rejected|denied|declined|closed)|case (has been|was) closed|request (has been|was) declined)\b/i,
    signal: "The response states that the claim or case has been rejected or closed.",
    verify: "Ask for the written reasons, the evidence considered, the applicable review or appeal process and any relevant deadline.",
    records: ["Decision or rejection letter", "Documents submitted with the claim", "Appeal or review procedure"]
  }
];

/**
 * Deterministic screening only. A matched phrase is a review lead, not proof
 * that the other party's statement is false or that a claim is legally valid.
 */
export function reviewExcuses(input: string): ExcuseCheck[] {
  const text = input.replace(/\s+/g, " ").trim().slice(0, 30_000);
  if (!text) return [];

  return rules
    .filter((rule) => rule.pattern.test(text))
    .map(({ category, signal, verify, records }) => ({
      category,
      signal,
      verify,
      records
    }));
}
