import type { Finding, Severity } from "./types.js";

const severities = new Set<Severity>(["critical", "high", "medium", "low", "info"]);

export function parseAgentReview(agent: string, raw: string): { summary: string; findings: Finding[] } {
  const jsonText = extractJson(raw);
  if (!jsonText) {
    return { summary: raw.trim() || `Agent ${agent} returned no text.`, findings: [] };
  }

  try {
    const parsed = JSON.parse(jsonText) as unknown;
    if (!isRecord(parsed)) {
      return { summary: raw.trim(), findings: [] };
    }

    const summary = typeof parsed.summary === "string" ? parsed.summary : raw.trim();
    const findings = Array.isArray(parsed.findings)
      ? parsed.findings.map((finding) => normalizeFinding(agent, finding)).filter((finding): finding is Finding => finding !== null)
      : [];

    return { summary, findings };
  } catch {
    return { summary: raw.trim(), findings: [] };
  }
}

function extractJson(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();

  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  return raw.slice(start, end + 1).trim();
}

function normalizeFinding(agent: string, value: unknown): Finding | null {
  if (!isRecord(value) || typeof value.title !== "string") return null;

  const severity = typeof value.severity === "string" && severities.has(value.severity as Severity)
    ? (value.severity as Severity)
    : "info";

  return {
    title: value.title,
    severity,
    path: typeof value.path === "string" ? value.path : undefined,
    line: typeof value.line === "number" ? value.line : undefined,
    evidence: typeof value.evidence === "string" ? value.evidence : undefined,
    recommendation: typeof value.recommendation === "string" ? value.recommendation : undefined,
    sourceAgents: [agent]
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
