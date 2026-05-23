import assert from "node:assert/strict";
import test from "node:test";
import { atOrAboveThreshold, mergeFindings } from "../src/supervisor.js";
import type { ReviewResult } from "../src/types.js";

test("mergeFindings deduplicates findings and keeps source agents", () => {
  const reviews: ReviewResult[] = [
    {
      agent: "codex",
      summary: "one",
      durationMs: 1,
      raw: "",
      findings: [{ title: "Missing test", severity: "medium", path: "src/a.ts", sourceAgents: ["codex"] }]
    },
    {
      agent: "claude",
      summary: "two",
      durationMs: 1,
      raw: "",
      findings: [{ title: "Missing test", severity: "high", path: "src/a.ts", sourceAgents: ["claude"] }]
    }
  ];

  const merged = mergeFindings(reviews);

  assert.equal(merged.length, 1);
  assert.equal(merged[0]?.severity, "high");
  assert.deepEqual(merged[0]?.sourceAgents?.sort(), ["claude", "codex"]);
});

test("atOrAboveThreshold compares severity ranks", () => {
  assert.equal(atOrAboveThreshold({ title: "A", severity: "high" }, "medium"), true);
  assert.equal(atOrAboveThreshold({ title: "A", severity: "low" }, "high"), false);
});
