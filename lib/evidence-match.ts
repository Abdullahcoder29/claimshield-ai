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

type FieldType = EvidenceDifference["type"];
type FieldValue = { fileName: string; value: string; context: string };
type ComparedFieldValue = FieldValue & { documentIndex: number };
type ExtractedField = { type: FieldType; key: string; value: string; context: string };
type DocumentFields = { documentIndex: number; fileName: string; fields: ExtractedField[] };

const dateValue = String.raw`(\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})`;
const moneyValue = String.raw`(?:PKR|Rs\.?|USD|EUR|GBP|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:PKR|rupees|USD|EUR|GBP)`;

const fieldPatterns: Array<{ type: FieldType; key: string; regex: RegExp }> = [
  // Purchase and invoice dates describe the same transaction-date concept.
  { type: "date", key: "transaction_date", regex: new RegExp(String.raw`\b(?:purchase date|invoice date)\s*[:=-]\s*${dateValue}`, "gi") },
  { type: "date", key: "reported_date", regex: new RegExp(String.raw`\b(?:issue first reported|reported date|claim reported date)\s*[:=-]\s*${dateValue}`, "gi") },
  { type: "date", key: "inspection_date", regex: new RegExp(String.raw`\b(?:inspection date| inspected on)\s*[:=-]\s*${dateValue}`, "gi") },
  { type: "amount", key: "claim_amount", regex: new RegExp(String.raw`\b(?:amount paid|total received|amount recorded(?: by [a-z ]+)?|refund amount|claim amount)\s*[:=-]\s*(${moneyValue})`, "gi") },
  { type: "reference", key: "claim_reference", regex: /\bclaim reference\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/gi },
  { type: "reference", key: "order_number", regex: /\border number\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/gi },
  { type: "reference", key: "invoice_number", regex: /\binvoice number\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/gi },
  { type: "reference", key: "payment_reference", regex: /\bpayment reference\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/gi },
  { type: "reference", key: "case_reference", regex: /\b(?:case number|ticket number|transaction reference)\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{3,})/gi }
];

function normalize(value: string, type: FieldType): string {
  const clean = value.toLowerCase().replace(/[\s,]/g, "");
  if (type !== "amount") return clean;
  const prefix = clean.match(/^(pkr|rs\.?|usd|eur|gbp|\$|€|£)/)?.[0] ?? "";
  const suffix = clean.match(/(pkr|rupees|usd|eur|gbp)$/)?.[0] ?? "";
  const currency = prefix || suffix || "unspecified";
  const canonicalCurrency = currency.startsWith("rs") || currency === "rupees" ? "pkr" : currency;
  const numeric = clean.replace(/^(pkr|rs\.?|usd|eur|gbp|\$|€|£)/, "").replace(/(pkr|rupees|usd|eur|gbp)$/, "");
  return canonicalCurrency + ":" + numeric;
}

function collectFields(fileName: string, text: string): ExtractedField[] {
  const clean = text.replace(/\s+/g, " ").slice(0, 200_000);
  const found: ExtractedField[] = [];
  for (const pattern of fieldPatterns) {
    pattern.regex.lastIndex = 0;
    for (const match of clean.matchAll(pattern.regex)) {
      const full = match[0];
      const captured = match[1] ?? full.slice(full.indexOf(":") + 1).trim();
      const value = captured.trim();
      const index = match.index ?? 0;
      found.push({
        type: pattern.type,
        key: pattern.key,
        value,
        context: clean.slice(Math.max(0, index - 55), Math.min(clean.length, index + full.length + 55))
      });
      if (found.length >= 500) return found;
    }
  }
  return found;
}

/**
 * Compare only explicitly labelled, semantically equivalent fields.
 * Distinct event dates and different identifier types are not contradictions.
 * Results remain review leads, never findings of fraud or breach.
 */
export function compareEvidenceDocuments(documents: EvidenceDocument[]): EvidenceMatchResult {
  const safeDocs: DocumentFields[] = documents.slice(0, 5).map((doc, documentIndex) => ({
    documentIndex,
    fileName: doc.fileName.slice(0, 120),
    fields: collectFields(doc.fileName, doc.text)
  }));

  const grouped = new Map<string, ComparedFieldValue[]>();
  for (const doc of safeDocs) {
    const seen = new Set<string>();
    for (const field of doc.fields) {
      const signature = field.key + ":" + normalize(field.value, field.type);
      if (seen.has(signature)) continue;
      seen.add(signature);
      const groupKey = field.type + ":" + field.key;
      const entries = grouped.get(groupKey) ?? [];
      entries.push({ documentIndex: doc.documentIndex, fileName: doc.fileName, value: field.value, context: field.context });
      grouped.set(groupKey, entries);
    }
  }

  const differences: EvidenceDifference[] = [];
  const sharedKeys = new Set<string>();
  for (const [groupKey, entries] of grouped) {
    const docsWithField = new Set(entries.map((entry) => entry.documentIndex));
    if (docsWithField.size < 2) continue;
    sharedKeys.add(groupKey);
    const distinct = new Set(entries.map((entry) => normalize(entry.value, entries[0] ? (groupKey.split(":")[0] as FieldType) : "reference")));
    if (distinct.size > 1) {
      const type = groupKey.split(":")[0] as FieldType;
      const note = type === "amount"
        ? "The same labelled amount field has different values across records. Verify whether an adjustment, partial payment, deduction or recording error explains the difference."
        : type === "date"
          ? "The same event-date field has different values across records. Verify the source record and event chronology."
          : "The same identifier field has different values across records. Verify the reference against the original record.";
      differences.push({ type, values: entries.map(({ fileName, value, context }) => ({ fileName, value, context })), note });
    }
  }

  return {
    documentsReviewed: safeDocs.length,
    sharedAnchors: sharedKeys.size,
    differences,
    limitations: [
      "Only explicitly labelled fields are compared. Unlabelled or unusually formatted values may be missed.",
      "A detected difference is a review lead, not proof of fraud, error, breach or contradiction.",
      "Different event dates and different identifier types are intentionally kept separate.",
      "Scanned PDFs, tables and handwriting may not extract correctly. Verify every result against the original page."
    ]
  };
}
