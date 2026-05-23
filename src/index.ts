#!/usr/bin/env node
import { resolve } from "node:path";
import { CodexAgent } from "./agents/codexAgent.js";
import { ClaudeAgent } from "./agents/claudeAgent.js";
import { MockAgent } from "./agents/mockAgent.js";
import { runOrchestration } from "./orchestrator.js";
import { isSeverity } from "./supervisor.js";
import type { CodingAgent, Finding, OrchestratorOptions, Severity } from "./types.js";

const defaultFocus = "review correctness, security, test coverage, and maintainability";

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    printHelp();
    return;
  }

  const options: OrchestratorOptions = {
    targetPath: resolve(parsed.targetPath ?? process.env.AGENT_REVIEW_TARGET ?? "."),
    focus: parsed.focus ?? defaultFocus,
    outFile: resolve(parsed.outFile ?? process.env.AGENT_REVIEW_OUT ?? "reports/review.md"),
    fix: parsed.fix,
    fixAgent: parsed.fixAgent,
    threshold: parsed.threshold,
    maxFixIterations: parsed.maxFixIterations
  };

  const agents = parsed.mock ? createMockAgents() : [new CodexAgent(), new ClaudeAgent()];
  const report = await runOrchestration(agents, options);
  const finalFindings = report.iterations.at(-1)?.mergedFindings.length ?? 0;

  console.log(`Report written to ${options.outFile}`);
  console.log(`Completed ${report.iterations.length} iteration(s), final merged findings: ${finalFindings}`);
}

interface ParsedArgs {
  targetPath?: string;
  outFile?: string;
  focus?: string;
  fix: boolean;
  fixAgent: string;
  threshold: Severity;
  maxFixIterations: number;
  mock: boolean;
  help: boolean;
}

function parseArgs(args: string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    fix: false,
    fixAgent: "codex",
    threshold: "high",
    maxFixIterations: 1,
    mock: false,
    help: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const next = () => {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for ${arg}`);
      index += 1;
      return value;
    };

    if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (arg === "--target") parsed.targetPath = next();
    else if (arg === "--out") parsed.outFile = next();
    else if (arg === "--focus") parsed.focus = next();
    else if (arg === "--fix") parsed.fix = true;
    else if (arg === "--fix-agent") parsed.fixAgent = next();
    else if (arg === "--max-fix-iterations") parsed.maxFixIterations = Number.parseInt(next(), 10);
    else if (arg === "--threshold") {
      const threshold = next();
      if (!isSeverity(threshold)) throw new Error(`Invalid threshold '${threshold}'.`);
      parsed.threshold = threshold;
    } else if (arg === "--mock") parsed.mock = true;
    else throw new Error(`Unknown argument '${arg}'.`);
  }

  if (!Number.isInteger(parsed.maxFixIterations) || parsed.maxFixIterations < 0) {
    throw new Error("--max-fix-iterations must be a non-negative integer.");
  }

  return parsed;
}

function createMockAgents(): CodingAgent[] {
  const sharedFinding: Finding = {
    title: "CI command is not documented",
    severity: "medium",
    path: "README.md",
    recommendation: "Document the build and test command used by contributors."
  };

  return [
    new MockAgent("codex", [
      sharedFinding,
      {
        title: "High severity dependency workflow missing",
        severity: "high",
        path: "package.json",
        recommendation: "Add automated dependency and test verification before releases."
      }
    ], "Codex mock found release-process risk."),
    new MockAgent("claude", [sharedFinding], "Claude mock found documentation gap.")
  ];
}

function printHelp(): void {
  console.log(`agent-review-supervisor

Usage:
  npm run dev -- -- --target <repo> [options]

Options:
  --target <path>              Repository to review (default: current directory)
  --out <file>                 Markdown report path (default: reports/review.md)
  --focus <text>               Review focus
  --fix                        Enable conditional fix loop
  --fix-agent <codex|claude>   Agent used for fixes (default: codex)
  --threshold <severity>       critical, high, medium, low, info (default: high)
  --max-fix-iterations <n>     Maximum fix attempts (default: 1)
  --mock                       Run without external SDK calls
  --help                       Show this help
`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
