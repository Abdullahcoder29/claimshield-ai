export type CounterCheck = {
  topic: string;
  matchedPhrase: string;
  question: string;
  records: string[];
};

export type CounterReview = {
  summary: string;
  checks: CounterCheck[];
  limitation: string;
};

type Rule = {
  topic: string;
  pattern: RegExp;
  question: string;
  records: string[];
};

const rules: Rule[] = [
  {
    topic: "Dates and deadlines",
    pattern: /\b(deadline|within \d+ days|after \d+ days|too late|late notification|reported on|received on|expired)\b/i,
    question: "What exact date or deadline is being relied upon, what event starts the clock, and how was the date calculated?",
    records: ["Dated emails or support tickets", "Submission or delivery confirmation", "Applicable policy or contract wording"]
  },
  {
    topic: "Payment, refund or adjustment",
    pattern: /\b(refund|reimburs(?:e|ed|ement)|credit note|adjustment|paid|payment|invoice|amount|fee)\b/i,
    question: "What exact amount and transaction is being asserted, and can it be matched to the original payment and account records?",
    records: ["Original invoice or receipt", "Bank or card statement", "Refund or credit transaction reference"]
  },
  {
    topic: "Contract, warranty or exclusion",
    pattern: /\b(warranty|coverage|covered|not covered|policy|contract|agreement|terms|clause|exclusion)\b/i,
    question: "Which exact clause and version applies, and where is the record showing the relevant terms were provided and accepted?",
    records: ["Full agreement or policy version", "Purchase or service confirmation", "Proof the terms were supplied"]
  },
  {
    topic: "Inspection or alleged fault",
    pattern: /\b(inspection|tested|testing|no fault|no defect|misuse|damage|defective|fault|diagnostic)\b/i,
    question: "What inspection or test was performed, when, under what conditions, and does it address the reported symptoms?",
    records: ["Inspection or diagnostic report", "Test results and dated photographs", "Original report of the issue"]
  },
  {
    topic: "Responsibility or hand-off",
    pattern: /\b(manufacturer|courier|supplier|vendor|third party|not our responsibility|contact .* instead)\b/i,
    question: "Which agreement or record assigns responsibility, and who is the correct party to resolve the issue?",
    records: ["Order or service agreement", "Seller and third-party correspondence", "Dispatch or tracking records"]
  },
  {
    topic: "Decision or remedy",
    pattern: /\b(rejected|declined|denied|closed|repair|replacement|replaced|resolved|completed)\b/i,
    question: "Is the decision or remedy only proposed, or was it completed? What reasons, dates and review route are documented?",
    records: ["Written decision or case update", "Repair or replacement job record", "Delivery or completion confirmation"]
  },
  {
    topic: "Evidence relied upon",
    pattern: /\b(no evidence|no proof|cannot verify|unable to locate|records show|according to our records|our system shows)\b/i,
    question: "Which specific fact is supported or unverified, what records were searched, and what alternative evidence can be considered?",
    records: ["Original receipt or order confirmation", "Dated correspondence", "Account history or case notes"]
  }
];

/**
 * Deterministic issue-spotting for a pasted response. It does not compare
 * against source documents and cannot establish a contradiction or legal outcome.
 */
export function reviewCounterArgument(input: string): CounterReview {
  const text = input.replace(/\s+/g, " ").trim().slice(0, 30_000);
  if (!text) {
    return {
      summary: "Paste the other party's response to identify specific points to verify.",
      checks: [],
      limitation: "This is a text-based checklist, not a factual or legal determination."
    };
  }

  const checks = rules.flatMap((rule) => {
    const match = text.match(rule.pattern);
    return match ? [{
      topic: rule.topic,
      matchedPhrase: match[0],
      question: rule.question,
      records: rule.records
    }] : [];
  });

  return {
    summary: checks.length
      ? `Found ${checks.length} topic(s) that may need verification in the response.`
      : "No predefined claim topic was detected. Manually identify the exact assertion, date, amount or clause in the response.",
    checks,
    limitation: "A keyword match is only a review lead. This tool does not compare the response with your original documents, prove a contradiction, determine who is right, or provide legal advice."
  };
}
