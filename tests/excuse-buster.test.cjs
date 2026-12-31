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

const { reviewExcuses } = loadTypeScript("lib/excuse-buster.ts");

test("flags warranty expiry and suggests relevant records", () => {
  const result = reviewExcuses("The warranty has expired.");
  assert.equal(result.length, 1);
  assert.equal(result[0].category, "Outside coverage period");
  assert.ok(result[0].records.some((item) => item.includes("Warranty")));
});

test("flags multiple distinct response themes", () => {
  const result = reviewExcuses("No evidence was provided. The refund was already processed.");
  assert.deepEqual(result.map((item) => item.category), [
    "Insufficient evidence",
    "Refund or adjustment already issued"
  ]);
});

test("detects all supported response categories", () => {
  const examples = [
    ["Insufficient evidence", "We cannot verify the order."],
    ["Outside coverage period", "This is outside the warranty period."],
    ["Misuse or customer damage", "The report indicates accidental damage."],
    ["Delay or missed deadline", "Your notification was received too late."],
    ["Refund or adjustment already issued", "Your refund has already been issued."],
    ["Third-party responsibility", "The manufacturer is responsible for this matter."],
    ["Terms or exclusion relied upon", "This item is not covered under the policy."],
    ["No fault found", "No fault was found during inspection."],
    ["Repair or replacement offered", "A replacement will be sent."],
    ["Claim rejected or closed", "Your claim has been rejected."]
  ];

  for (const [expectedCategory, text] of examples) {
    const result = reviewExcuses(text);
    assert.ok(
      result.some((item) => item.category === expectedCategory),
      `Expected category "${expectedCategory}" for: ${text}`
    );
  }
});

test("each detected theme includes a verification question and records", () => {
  const result = reviewExcuses(
    "No evidence was provided. The claim has been rejected and no fault was found."
  );
  assert.ok(result.length >= 3);
  for (const item of result) {
    assert.ok(item.verify.length > 20);
    assert.ok(Array.isArray(item.records) && item.records.length >= 2);
    assert.ok(item.signal.length > 10);
  }
});

test("does not treat unrelated text as a detected excuse", () => {
  assert.deepEqual(
    reviewExcuses("Thank you for contacting our team. We will respond shortly."),
    []
  );
});

test("returns no flags for empty input", () => {
  assert.deepEqual(reviewExcuses("   "), []);
});

test("limits input and does not mutate the supplied string", () => {
  const input = "ordinary text ".repeat(4000);
  assert.deepEqual(reviewExcuses(input), []);
  assert.equal(input.length, 56000);
});
