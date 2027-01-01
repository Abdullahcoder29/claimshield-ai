const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "..", "lib/request-security.ts"), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText;
const module = { exports: {} };
new Function("module", "exports", compiled)(module, module.exports);
const { isAllowedMutationOrigin } = module.exports;

test("allows same-origin browser mutations", () => {
  assert.equal(isAllowedMutationOrigin("https://claimshield.example", "same-origin", "https://claimshield.example"), true);
});
test("rejects a different Origin", () => {
  assert.equal(isAllowedMutationOrigin("https://attacker.example", "cross-site", "https://claimshield.example"), false);
});
test("rejects cross-site fetch metadata even if Origin is absent", () => {
  assert.equal(isAllowedMutationOrigin(null, "cross-site", "https://claimshield.example"), false);
});
test("rejects malformed Origin values", () => {
  assert.equal(isAllowedMutationOrigin("not-a-url", "same-origin", "https://claimshield.example"), false);
});
test("allows non-browser requests without Origin metadata", () => {
  assert.equal(isAllowedMutationOrigin(null, null, "https://claimshield.example"), true);
});
