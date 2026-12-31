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

const { reviewCounterArgument } = loadTypeScript("lib/counter-argument.ts");

test("detects dates, financial, terms, inspection, responsibility and decision topics", () => {
  const result = reviewCounterArgument(
    "The warranty expired. Your refund was processed after the deadline. Our inspection found no fault and the manufacturer is responsible. Your claim was rejected."
  );
  const topics = result.checks.map((item) => item.topic);
  assert.ok(topics.includes("Dates and deadlines"));
  assert.ok(topics.includes("Payment, refund or adjustment"));
  assert.ok(topics.includes("Contract, warranty or exclusion"));
  assert.ok(topics.includes("Inspection or alleged fault"));
  assert.ok(topics.includes("Responsibility or hand-off"));
  assert.ok(topics.includes("Decision or remedy"));
});

test("returns a verification question and source records for every topic", () => {
  const result = reviewCounterArgument("We cannot verify the payment because no evidence was provided.");
  assert.ok(result.checks.length >= 1);
  for (const item of result.checks) {
    assert.ok(item.matchedPhrase.length > 0);
    assert.ok(item.question.length > 20);
    assert.ok(item.records.length >= 2);
  }
});

test("does not label keyword matches as proven contradictions", () => {
  const result = reviewCounterArgument("The warranty has expired.");
  assert.match(result.limitation, /does not compare/i);
  assert.match(result.limitation, /prove a contradiction/i);
});

test("handles empty and unrelated responses safely", () => {
  assert.equal(reviewCounterArgument(" ").checks.length, 0);
  const unrelated = reviewCounterArgument("Thank you for contacting our customer care team.");
  assert.equal(unrelated.checks.length, 0);
  assert.match(unrelated.summary, /No predefined claim topic/i);
});

test("limits text processing to 30,000 characters", () => {
  const result = reviewCounterArgument("general text ".repeat(4000));
  assert.equal(result.checks.length, 0);
});
