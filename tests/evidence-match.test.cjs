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

test("flags different dates when both documents contain dates", () => {
  const result = compareEvidenceDocuments([
    { fileName: "first.txt", text: "Complaint received on 2026-03-12." },
    { fileName: "second.txt", text: "Case opened on 2026-03-15." }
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
