import { performance } from "node:perf_hooks";
import type { CodingAgent, FixInput, FixResult, ReviewInput, ReviewResult } from "../types.js";
import { parseAgentReview } from "../json.js";
import { fixPrompt, reviewPrompt } from "../prompts.js";

export class ClaudeAgent implements CodingAgent {
  readonly name = "claude";

  async review(input: ReviewInput): Promise<ReviewResult> {
    const started = performance.now();
    const raw = await runClaude(reviewPrompt(input.targetPath, input.focus), ["Read", "Glob", "Grep"]);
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
    const raw = await runClaude(fixPrompt(input.targetPath, input.findings, input.focus), ["Read", "Glob", "Grep", "Bash", "Edit", "Write"]);

    return {
      agent: this.name,
      summary: raw.trim(),
      raw,
      durationMs: Math.round(performance.now() - started)
    };
  }
}

async function runClaude(prompt: string, allowedTools: string[]): Promise<string> {
  const mod = await import("@anthropic-ai/claude-agent-sdk");
  const query = (mod as any).query;
  if (!query) throw new Error("@anthropic-ai/claude-agent-sdk does not export query.");

  let result = "";
  for await (const message of query({
    prompt,
    options: {
      allowedTools,
      permissionMode: allowedTools.includes("Edit") || allowedTools.includes("Write") ? "acceptEdits" : "default"
    }
  })) {
    if (typeof message?.result === "string") result = message.result;
    if (message?.type === "assistant" && Array.isArray(message.message?.content)) {
      const text = message.message.content
        .filter((item: any) => item?.type === "text" && typeof item.text === "string")
        .map((item: any) => item.text)
        .join("\n");
      if (text.trim()) result = text;
    }
  }

  return result;
}
