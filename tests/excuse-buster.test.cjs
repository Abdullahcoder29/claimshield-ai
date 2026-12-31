const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTypeScript(relativePath) {
  const filename = path.join(__dirname, "..", relativePath);
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports, RegExp, Object, String, Array });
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

test("returns no flags for empty input", () => {
  assert.deepEqual(reviewExcuses("   "), []);
});

test("limits input and does not mutate the supplied string", () => {
  const input = "ordinary text ".repeat(4000);
  assert.deepEqual(reviewExcuses(input), []);
  assert.equal(input.length, 56000);
});
