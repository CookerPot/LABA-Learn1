import assert from "node:assert/strict";
import test from "node:test";
import { parseAgentReview } from "../src/json.js";

test("parseAgentReview extracts fenced JSON", () => {
  const parsed = parseAgentReview("codex", "```json\n{\"summary\":\"ok\",\"findings\":[{\"title\":\"Bug\",\"severity\":\"high\",\"path\":\"src/a.ts\"}]}\n```");

  assert.equal(parsed.summary, "ok");
  assert.equal(parsed.findings.length, 1);
  assert.equal(parsed.findings[0]?.severity, "high");
  assert.deepEqual(parsed.findings[0]?.sourceAgents, ["codex"]);
});

test("parseAgentReview falls back to empty findings on non-json", () => {
  const parsed = parseAgentReview("claude", "No issues found.");

  assert.equal(parsed.summary, "No issues found.");
  assert.deepEqual(parsed.findings, []);
});
