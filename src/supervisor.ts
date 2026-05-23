import type { Finding, ReviewResult, Severity } from "./types.js";

const severityRank: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1
};

export function mergeFindings(reviews: ReviewResult[]): Finding[] {
  const byKey = new Map<string, Finding>();

  for (const review of reviews) {
    for (const finding of review.findings) {
      const key = findingKey(finding);
      const existing = byKey.get(key);

      if (!existing) {
        byKey.set(key, { ...finding, sourceAgents: finding.sourceAgents ?? [review.agent] });
        continue;
      }

      existing.sourceAgents = Array.from(new Set([...(existing.sourceAgents ?? []), review.agent, ...(finding.sourceAgents ?? [])]));
      if (severityRank[finding.severity] > severityRank[existing.severity]) existing.severity = finding.severity;
      if (!existing.evidence && finding.evidence) existing.evidence = finding.evidence;
      if (!existing.recommendation && finding.recommendation) existing.recommendation = finding.recommendation;
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const severityDiff = severityRank[b.severity] - severityRank[a.severity];
    if (severityDiff !== 0) return severityDiff;
    return (a.path ?? "").localeCompare(b.path ?? "") || a.title.localeCompare(b.title);
  });
}

export function atOrAboveThreshold(finding: Finding, threshold: Severity): boolean {
  return severityRank[finding.severity] >= severityRank[threshold];
}

export function findingKey(finding: Finding): string {
  const path = (finding.path ?? "repo").toLowerCase();
  const line = finding.line ? String(finding.line) : "";
  const title = finding.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `${path}:${line}:${title}`;
}

export function isSeverity(value: string): value is Severity {
  return value in severityRank;
}
