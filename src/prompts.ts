import type { Finding } from "./types.js";

export function reviewPrompt(targetPath: string, focus: string): string {
  return `You are one member of a multi-agent code review workflow.

Target repository: ${targetPath}
Focus: ${focus}

Inspect the repository and report practical issues that a maintainer should act on. Do not edit files during review. Prefer concrete bugs, security risks, broken tests, fragile automation, or maintainability problems with clear evidence.

Return only valid JSON with this schema:
{
  "summary": "short summary",
  "findings": [
    {
      "title": "concise finding title",
      "severity": "critical|high|medium|low|info",
      "path": "relative/file/path",
      "line": 123,
      "evidence": "why this is a real issue",
      "recommendation": "specific next action"
    }
  ]
}`;
}

export function fixPrompt(targetPath: string, findings: Finding[], focus: string): string {
  const compactFindings = findings.map((finding, index) => ({
    number: index + 1,
    title: finding.title,
    severity: finding.severity,
    path: finding.path,
    line: finding.line,
    recommendation: finding.recommendation
  }));

  return `You are the fixer in a supervised multi-agent code workflow.

Target repository: ${targetPath}
Focus: ${focus}

Fix the actionable findings below with the smallest safe changes. Run relevant tests or checks if they are available. Do not rewrite unrelated code.

Findings:
${JSON.stringify(compactFindings, null, 2)}

Return a concise summary of changed files, verification performed, and any remaining risk.`;
}
