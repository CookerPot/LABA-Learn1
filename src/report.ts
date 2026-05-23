import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Finding, RunReport } from "./types.js";
import { atOrAboveThreshold } from "./supervisor.js";

export async function writeMarkdownReport(report: RunReport, outFile: string): Promise<void> {
  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, renderMarkdownReport(report), "utf8");
}

export function renderMarkdownReport(report: RunReport): string {
  const finalIteration = report.iterations.at(-1);
  const finalFindings = finalIteration?.mergedFindings ?? [];
  const actionable = finalFindings.filter((finding) => atOrAboveThreshold(finding, report.threshold));

  const lines = [
    "# Agent Review Report",
    "",
    `Target: \`${report.targetPath}\``,
    `Focus: ${report.focus}`,
    `Started: ${report.startedAt}`,
    `Finished: ${report.finishedAt}`,
    `Workflow: parallel Codex + Claude review -> supervisor merge -> conditional fix loop`,
    "",
    "## Summary",
    "",
    `- Iterations: ${report.iterations.length}`,
    `- Final findings: ${finalFindings.length}`,
    `- Findings at or above \`${report.threshold}\`: ${actionable.length}`,
    ""
  ];

  for (const iteration of report.iterations) {
    lines.push(`## Iteration ${iteration.number}`, "");
    lines.push("### Agent Runs", "");
    lines.push("| Agent | Findings | Duration | Summary |", "| --- | ---: | ---: | --- |");

    for (const review of iteration.reviews) {
      lines.push(`| ${review.agent} | ${review.findings.length} | ${review.durationMs}ms | ${escapeCell(review.summary)} |`);
    }

    lines.push("", "### Merged Findings", "");
    lines.push(renderFindings(iteration.mergedFindings));
    lines.push("");

    if (iteration.fix) {
      lines.push("### Fix Step", "");
      lines.push(`Agent: \`${iteration.fix.agent}\``);
      lines.push("");
      lines.push(iteration.fix.summary || "No fix summary returned.");
      lines.push("");
    }
  }

  return `${lines.join("\n").trim()}\n`;
}

function renderFindings(findings: Finding[]): string {
  if (findings.length === 0) return "No findings.";

  const lines = ["| Severity | Location | Title | Agents | Recommendation |", "| --- | --- | --- | --- | --- |"];
  for (const finding of findings) {
    const location = finding.path ? `${finding.path}${finding.line ? `:${finding.line}` : ""}` : "repo";
    lines.push(`| ${finding.severity} | ${escapeCell(location)} | ${escapeCell(finding.title)} | ${escapeCell((finding.sourceAgents ?? []).join(", "))} | ${escapeCell(finding.recommendation ?? "")} |`);
  }

  return lines.join("\n");
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}
