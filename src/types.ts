export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface Finding {
  title: string;
  severity: Severity;
  path?: string;
  line?: number;
  evidence?: string;
  recommendation?: string;
  sourceAgents?: string[];
}

export interface ReviewInput {
  targetPath: string;
  focus: string;
}

export interface ReviewResult {
  agent: string;
  summary: string;
  findings: Finding[];
  raw: string;
  durationMs: number;
}

export interface FixInput {
  targetPath: string;
  findings: Finding[];
  focus: string;
}

export interface FixResult {
  agent: string;
  summary: string;
  raw: string;
  durationMs: number;
}

export interface CodingAgent {
  name: string;
  review(input: ReviewInput): Promise<ReviewResult>;
  fix?(input: FixInput): Promise<FixResult>;
}

export interface OrchestratorOptions {
  targetPath: string;
  focus: string;
  outFile: string;
  fix: boolean;
  fixAgent: string;
  threshold: Severity;
  maxFixIterations: number;
}

export interface IterationReport {
  number: number;
  reviews: ReviewResult[];
  mergedFindings: Finding[];
  fix?: FixResult;
}

export interface RunReport {
  startedAt: string;
  finishedAt: string;
  targetPath: string;
  focus: string;
  threshold: Severity;
  iterations: IterationReport[];
}
