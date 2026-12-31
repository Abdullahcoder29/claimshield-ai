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

type Anchor = { type: EvidenceDifference["type"]; value: string; context: string };

const patterns: Array<{ type: Anchor["type"]; regex: RegExp }> = [
  { type: "date", regex: /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})\b/gi },
  { type: "amount", regex: /\b(?:PKR|Rs\.?|USD|EUR|GBP|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?\b|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:PKR|rupees|USD|EUR|GBP)\b/gi },
  { type: "reference", regex: /\b(?:order|claim|case|ticket|invoice|transaction|reference|ref)(?:\s*(?:no\.?|number|#|id))?\s*[:#-]?\s*[A-Z0-9][A-Z0-9-]{3,}\b/gi }
];

function collect(text: string): Anchor[] {
  const clean = text.replace(/\s+/g, " ").slice(0, 200_000);
  const found: Anchor[] = [];
  for (const { type, regex } of patterns) {
    regex.lastIndex = 0;
    for (const match of clean.matchAll(regex)) {
      const value = match[0].trim();
      const index = match.index ?? 0;
      const context = clean.slice(Math.max(0, index - 65), Math.min(clean.length, index + value.length + 65));
      found.push({ type, value, context });
      if (found.length >= 500) return found;
    }
  }
  return found;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\s,]/g, "").replace(/^(rs\.?|pkr|usd|eur|gbp)/, "");
}

/**
 * Cross-document anchor comparison. Differences are review leads only:
 * distinct dates/amounts/references may be legitimate in different contexts.
 */
export function compareEvidenceDocuments(documents: EvidenceDocument[]): EvidenceMatchResult {
  const safeDocs = documents.slice(0, 5).map((doc) => ({
    fileName: doc.fileName.slice(0, 120),
    anchors: collect(doc.text)
  }));
  const grouped = new Map<string, Array<{ fileName: string; value: string; context: string }>>();
  for (const doc of safeDocs) {
    const seen = new Set<string>();
    for (const anchor of doc.anchors) {
      const key = anchor.type;
      const signature = key + ":" + normalize(anchor.value);
      if (seen.has(signature)) continue;
      seen.add(signature);
      const current = grouped.get(key) ?? [];
      current.push({ fileName: doc.fileName, value: anchor.value, context: anchor.context });
      grouped.set(key, current);
    }
  }

  const differences: EvidenceDifference[] = [];
  let sharedAnchors = 0;
  for (const [type, entries] of grouped) {
    const docsWithType = new Set(entries.map((entry) => entry.fileName));
    if (docsWithType.size < 2) continue;
    sharedAnchors += 1;
    const distinct = new Set(entries.map((entry) => normalize(entry.value)));
    if (distinct.size > 1) {
      differences.push({
        type: type as Anchor["type"],
        values: entries,
        note: "Different values appear across the uploaded documents. Check context, chronology, currency and whether the records refer to the same transaction."
      });
    }
  }

  return {
    documentsReviewed: safeDocs.length,
    sharedAnchors,
    differences,
    limitations: [
      "This compares extracted dates, amounts and reference-like text only; it does not understand the full meaning of each document.",
      "A difference is not proof of fraud, error, breach or contradiction. Different values may be valid for different events.",
      "Scanned PDFs, tables and handwriting may not extract correctly. Verify every result against the original page."
    ]
  };
}
