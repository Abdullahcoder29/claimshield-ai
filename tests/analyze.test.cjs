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
  const loaded = { exports: {} };
  new Function("module", "exports", compiled)(loaded, loaded.exports);
  return loaded.exports;
}

const { analyzeText } = loadTypeScript("lib/analyze.ts");

test("reports reference categories without implying legal outcome", () => {
  const result = analyzeText("Warranty policy. Email from support. Receipt and refund transaction. Delivery completed.", "case.txt");
  assert.equal(result.coverage, 100);
  assert.equal(result.evidence.length, 4);
  assert.match(result.disclaimer, /not a legal-strength score/i);
});

test("handles very short text without inventing findings", () => {
  const result = analyzeText("hello", "short.txt");
  assert.equal(result.coverage, 0);
  assert.equal(result.findings.length, 0);
  assert.match(result.summary, /very short/i);
});

test("flags deadline wording with a verification reminder", () => {
  const result = analyzeText("Please respond within 14 days.", "notice.txt");
  assert.ok(result.findings.some((item) => item.title === "Time limit referenced"));
});

test("caps analyzed text at 200,000 characters", () => {
  const result = analyzeText("x".repeat(250000), "large.txt");
  assert.equal(result.extractedCharacters, 200000);
});
