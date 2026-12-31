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

test("flags different values for the same explicitly labelled amount field", () => {
  const result = compareEvidenceDocuments([
    { fileName: "invoice.txt", text: "Amount paid: PKR 12,500. Order number: ABC-1234." },
    { fileName: "statement.txt", text: "Amount paid: PKR 10,500. Order number: ABC-1234." }
  ]);
  assert.ok(result.differences.some((item) => item.type === "amount"));
  assert.ok(result.sharedAnchors >= 1);
});

test("flags different values for the same reported-date field", () => {
  const result = compareEvidenceDocuments([
    { fileName: "first.txt", text: "Reported date: 2026-03-12." },
    { fileName: "second.txt", text: "Reported date: 2026-03-15." }
  ]);
  assert.ok(result.differences.some((item) => item.type === "date"));
});

test("normalizes PKR and Rs labels for the same amount", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Amount paid: PKR 5,000." },
    { fileName: "b.txt", text: "Amount paid: Rs. 5,000." }
  ]);
  assert.equal(result.differences.some((item) => item.type === "amount"), false);
});

test("does not compare distinct event-date fields", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Reported date: 2026-03-12." },
    { fileName: "b.txt", text: "Inspection date: 2026-03-15." }
  ]);
  assert.equal(result.differences.some((item) => item.type === "date"), false);
});

test("does not compare different identifier types", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Order number: ORD-1234." },
    { fileName: "b.txt", text: "Invoice number: INV-5678." }
  ]);
  assert.equal(result.differences.some((item) => item.type === "reference"), false);
});

test("does not flag a labelled field that occurs in only one document", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Amount paid: PKR 5,000." },
    { fileName: "b.txt", text: "No amount mentioned." }
  ]);
  assert.equal(result.differences.length, 0);
});

test("limits comparison to five documents and explains limitations", () => {
  const docs = Array.from({ length: 7 }, (_, i) => ({
    fileName: `doc-${i}.txt`,
    text: `Amount paid: PKR ${1000 + i}.`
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

test("does not treat different currencies as equal amounts", () => {
  const result = compareEvidenceDocuments([
    { fileName: "a.txt", text: "Amount paid: USD 5,000." },
    { fileName: "b.txt", text: "Amount paid: PKR 5,000." }
  ]);
  assert.ok(result.differences.some((item) => item.type === "amount"));
});

test("compares separate documents even when their filenames are identical", () => {
  const result = compareEvidenceDocuments([
    { fileName: "scan.txt", text: "Amount paid: PKR 5,000." },
    { fileName: "scan.txt", text: "Amount paid: PKR 4,000." }
  ]);
  assert.equal(result.documentsReviewed, 2);
  assert.ok(result.differences.some((item) => item.type === "amount"));
});
