const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTypeScript(relativePath) {
  const filename = path.join(__dirname, "..", relativePath);
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const module = { exports: {} };
  new Function("module", "exports", compiled)(module, module.exports);
  return module.exports;
}

const { compareEvidenceDocuments } = loadTypeScript("lib/evidence-match.ts");

test("flags different amounts found across two documents", () => {
  const result = compareEvidenceDocuments([
    { fileName: "invoice.txt", text: "Invoice total: PKR 12,500. Order ABC-1234." },
    { fileName: "statement.txt", text: "Refund amount: PKR 10,500. Order ABC-1234." }
  ]);
  assert.ok(result.differences.some((item) => item.type === "amount"));
  assert.ok(result.sharedAnchors >= 1);
});

test("flags different dates when both documents contain dates without event labels", () => {
  const result = compareEvidenceDocuments([
    { fileName: "first.txt", text: "Date: 2026-03-12." },
    { fileName: "second.txt", text: "Date: 2026-03-15." }
  ]);
  assert.ok(result.differences.some((item) => item.type === "date"));
});

test("does not flag a shared identical amount as a difference", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Total PKR 5,000." },
    { fileName: "b.txt", text: "Paid PKR 5,000." }
  ]);
  assert.equal(result.differences.some((item) => item.type === "amount"), false);
});

test("does not compare anchors that occur in only one document", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Invoice PKR 5,000." },
    { fileName: "b.txt", text: "No amount mentioned." }
  ]);
  assert.equal(result.differences.length, 0);
});

test("separates purchase, reported-issue and inspection dates and reference kinds", () => {
  const result = compareEvidenceDocuments([
    {
      fileName: "claim.txt",
      text: "Claim reference: CLM-2026-1042. Order number: ORD-2026-7781. Purchase date: 2026-11-01. Amount paid: PKR 45,000. Issue first reported: 2026-12-10."
    },
    {
      fileName: "invoice.txt",
      text: "Invoice number: INV-2026-3308. Order number: ORD-2026-7781. Invoice date: 2026-11-01. Total received: PKR 45,000. Payment reference: PAY-2026-9912."
    },
    {
      fileName: "company-response.txt",
      text: "Claim reference: CLM-2026-1042. Order number: ORD-2026-7781. Inspection date: 2026-12-15. Amount recorded by service desk: PKR 42,000."
    }
  ]);

  assert.equal(result.differences.some((item) => item.type === "date"), false);
  console.log("DEBUG_REFERENCE_DIFFERENCES", JSON.stringify(result.differences.filter((item) => item.type === "reference")));
  assert.equal(result.differences.some((item) => item.type === "reference"), false);
  assert.ok(result.differences.some((item) => item.type === "amount"));
  const amountDifference = result.differences.find((item) => item.type === "amount");
  assert.ok(amountDifference.values.some((item) => item.value.includes("45,000")));
  assert.ok(amountDifference.values.some((item) => item.value.includes("42,000")));
});

test("limits comparison to five documents and explains limitations", () => {
  const docs = Array.from({ length: 7 }, (_, i) => ({
    fileName: `doc-${i}.txt`,
    text: `Total PKR ${1000 + i}.`
  }));
  const result = compareEvidenceDocuments(docs);
  assert.equal(result.documentsReviewed, 5);
  assert.ok(result.limitations.some((item) => /not proof/i.test(item)));
});

test("handles empty input safely", () => {
  const result = compareEvidenceDocuments([]);
  assert.equal(result.documentsReviewed, 0);
  assert.deepEqual(result.differences, []);
});
