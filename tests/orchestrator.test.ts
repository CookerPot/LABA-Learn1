import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { MockAgent } from "../src/agents/mockAgent.js";
import { runOrchestration } from "../src/orchestrator.js";

test("runOrchestration writes a report from parallel agents", async () => {
  const dir = await mkdtemp(join(tmpdir(), "agent-review-"));
  const outFile = join(dir, "review.md");

  try {
    const report = await runOrchestration(
      [
        new MockAgent("codex", [{ title: "Risk", severity: "high", path: "package.json" }]),
        new MockAgent("claude", [{ title: "Docs", severity: "low", path: "README.md" }])
      ],
      {
        targetPath: dir,
        focus: "test",
        outFile,
        fix: false,
        fixAgent: "codex",
        threshold: "high",
        maxFixIterations: 0
      }
    );

    const markdown = await readFile(outFile, "utf8");
    assert.equal(report.iterations.length, 1);
    assert.match(markdown, /Agent Review Report/);
    assert.match(markdown, /Risk/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
