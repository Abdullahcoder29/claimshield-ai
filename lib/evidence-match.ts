export type EvidenceDocument = { fileName: string; text: string };
export type EvidenceDifference = {
  type: "date" | "amount" | "reference";
  values: Array<{ fileName: string; value: string; context: string }>;
  note: string;
};
export type EvidenceMatchResult = {
  documentsReviewed: number;
  sharedAnchors: number;
  differences: EvidenceDifference[];
  limitations: string[];
};

type Anchor = {
  type: EvidenceDifference["type"];
  value: string;
  context: string;
  comparisonKey: string;
};

const patterns: Array<{ type: Anchor["type"]; regex: RegExp }> = [
  { type: "date", regex: /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})\b/gi },
  { type: "amount", regex: /\b(?:PKR|Rs\.?|USD|EUR|GBP|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?\b|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:PKR|rupees|USD|EUR|GBP)\b/gi },
  { type: "reference", regex: /\b(?:order|claim|case|ticket|invoice|transaction|reference|ref)(?:\s*(?:no\.?|number|#|id))?\s*[:#-]?\s*[A-Z0-9][A-Z0-9-]{3,}\b/gi }
];

function dateComparisonKey(context: string): string {
  const text = context.toLowerCase();
  if (/purchase date|date of purchase|invoice date/.test(text)) return "purchase-date";
  if (/issue first reported|first reported|reported date|complaint date/.test(text)) return "issue-reported-date";
  if (/inspection date|inspected on/.test(text)) return "inspection-date";
  if (/delivery date|delivered on/.test(text)) return "delivery-date";
  if (/warranty (?:start|started|expiry|expiration)|coverage ends/.test(text)) return "warranty-date";
  return "general-date";
}

function referenceComparisonKey(context: string): string {
  const text = context.toLowerCase();
  if (/claim\s+reference|claim\s+(?:no\.?|number|#|id)/.test(text)) return "claim-reference";
  if (/order\s+(?:no\.?|number|#|id)/.test(text)) return "order-reference";
  if (/invoice\s+(?:no\.?|number|#|id)/.test(text)) return "invoice-reference";
  if (/payment\s+reference|payment\s+(?:no\.?|number|#|id)/.test(text)) return "payment-reference";
  if (/transaction\s+(?:no\.?|number|#|id)|transaction reference/.test(text)) return "transaction-reference";
  if (/ticket\s+(?:no\.?|number|#|id)/.test(text)) return "ticket-reference";
  return "general-reference";
}

function collect(text: string): Anchor[] {
  const clean = text.replace(/\s+/g, " ").slice(0, 200_000);
  const found: Anchor[] = [];
  for (const { type, regex } of patterns) {
    regex.lastIndex = 0;
    for (const match of clean.matchAll(regex)) {
      const value = match[0].trim();
      const index = match.index ?? 0;
      const context = clean.slice(Math.max(0, index - 90), Math.min(clean.length, index + value.length + 65));
      const comparisonKey =
        type === "date" ? dateComparisonKey(context) :
        type === "reference" ? referenceComparisonKey(context) :
        "all-amounts";
      found.push({ type, value, context, comparisonKey });
      if (found.length >= 500) return found;
    }
  }
  return found;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\s,]/g, "").replace(/^(rs\.?|pkr|usd|eur|gbp)/, "");
}

/**
 * Compares extracted anchors while preserving their nearby labels.
 * Dates are compared only when their event labels match; reference numbers
 * are compared by reference kind. Amounts remain cross-document review leads.
 */
export function compareEvidenceDocuments(documents: EvidenceDocument[]): EvidenceMatchResult {
  const safeDocs = documents.slice(0, 5).map((doc) => ({
    fileName: doc.fileName.slice(0, 120),
    anchors: collect(doc.text)
  }));
  const grouped = new Map<string, Array<{ fileName: string; value: string; context: string }>>();
  const sharedTypes = new Set<EvidenceDifference["type"]>();

  for (const doc of safeDocs) {
    const seen = new Set<string>();
    for (const anchor of doc.anchors) {
      const groupKey = anchor.type + ":" + anchor.comparisonKey;
      const signature = groupKey + ":" + normalize(anchor.value);
      if (seen.has(signature)) continue;
      seen.add(signature);
      const current = grouped.get(groupKey) ?? [];
      current.push({ fileName: doc.fileName, value: anchor.value, context: anchor.context });
      grouped.set(groupKey, current);
    }
  }

  const differences: EvidenceDifference[] = [];
  for (const [groupKey, entries] of grouped) {
    const docsWithType = new Set(entries.map((entry) => entry.fileName));
    if (docsWithType.size < 2) continue;

    const type = groupKey.split(":")[0] as EvidenceDifference["type"];
    sharedTypes.add(type);
    const distinct = new Set(entries.map((entry) => normalize(entry.value)));
    if (distinct.size > 1) {
      differences.push({
        type,
        values: entries,
        note: type === "date"
          ? "Different dates appear for the same labelled event. Verify the event label and original records."
          : type === "reference"
            ? "Different identifiers appear for the same reference type. Check whether they refer to the same case or transaction."
            : "Different amounts appear across the uploaded documents. Check currency, transaction scope and whether the records refer to the same payment."
      });
    }
  }

  return {
    documentsReviewed: safeDocs.length,
    sharedAnchors: sharedTypes.size,
    differences,
    limitations: [
      "Dates are compared by nearby event labels; wording or extraction errors can still affect grouping.",
      "Amounts are compared across documents as review leads and may describe different financial events.",
      "Reference numbers are compared by detected reference type; ambiguous labels may be grouped as general references.",
      "A difference is not proof of fraud, error, breach or contradiction. Verify every result against the original page.",
      "Scanned PDFs, tables and handwriting may not extract correctly."
    ]
  };
}
