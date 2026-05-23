import { performance } from "node:perf_hooks";
import type { CodingAgent, FixInput, FixResult, ReviewInput, ReviewResult } from "../types.js";
import { parseAgentReview } from "../json.js";
import { fixPrompt, reviewPrompt } from "../prompts.js";

export class CodexAgent implements CodingAgent {
  readonly name = "codex";

  async review(input: ReviewInput): Promise<ReviewResult> {
    const started = performance.now();
    const raw = await runCodex(reviewPrompt(input.targetPath, input.focus));
    const parsed = parseAgentReview(this.name, raw);

    return {
      agent: this.name,
      summary: parsed.summary,
      findings: parsed.findings,
      raw,
      durationMs: Math.round(performance.now() - started)
    };
  }

  async fix(input: FixInput): Promise<FixResult> {
    const started = performance.now();
    const raw = await runCodex(fixPrompt(input.targetPath, input.findings, input.focus));

    return {
      agent: this.name,
      summary: raw.trim(),
      raw,
      durationMs: Math.round(performance.now() - started)
    };
  }
}

async function runCodex(prompt: string): Promise<string> {
  const mod = await import("@openai/codex-sdk");
  const Codex = (mod as any).Codex;
  if (!Codex) throw new Error("@openai/codex-sdk does not export Codex.");

  const codex = new Codex();
  const thread = codex.startThread();
  const result = await thread.run(prompt);

  if (typeof result === "string") return result;
  if (typeof result?.final_response === "string") return result.final_response;
  if (typeof result?.finalResponse === "string") return result.finalResponse;
  if (typeof result?.response === "string") return result.response;

  return JSON.stringify(result, null, 2);
}
