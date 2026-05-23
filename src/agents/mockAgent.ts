import { performance } from "node:perf_hooks";
import type { CodingAgent, Finding, FixInput, FixResult, ReviewInput, ReviewResult } from "../types.js";

export class MockAgent implements CodingAgent {
  constructor(
    readonly name: string,
    private readonly findings: Finding[],
    private readonly summary = "Mock review completed."
  ) {}

  async review(_input: ReviewInput): Promise<ReviewResult> {
    const started = performance.now();
    await new Promise((resolve) => setTimeout(resolve, 5));

    return {
      agent: this.name,
      summary: this.summary,
      findings: this.findings.map((finding) => ({ ...finding, sourceAgents: [this.name] })),
      raw: JSON.stringify({ summary: this.summary, findings: this.findings }),
      durationMs: Math.round(performance.now() - started)
    };
  }

  async fix(input: FixInput): Promise<FixResult> {
    const started = performance.now();
    await new Promise((resolve) => setTimeout(resolve, 5));

    return {
      agent: this.name,
      summary: `Mock fix processed ${input.findings.length} finding(s).`,
      raw: `Mock fix processed ${input.findings.length} finding(s).`,
      durationMs: Math.round(performance.now() - started)
    };
  }
}
