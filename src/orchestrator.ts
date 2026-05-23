import type { CodingAgent, IterationReport, OrchestratorOptions, RunReport } from "./types.js";
import { writeMarkdownReport } from "./report.js";
import { atOrAboveThreshold, mergeFindings } from "./supervisor.js";

export async function runOrchestration(agents: CodingAgent[], options: OrchestratorOptions): Promise<RunReport> {
  const startedAt = new Date().toISOString();
  const iterations: IterationReport[] = [];
  const fixer = agents.find((agent) => agent.name === options.fixAgent && agent.fix);

  for (let iterationNumber = 1; iterationNumber <= Math.max(1, options.maxFixIterations + 1); iterationNumber += 1) {
    const reviews = await Promise.all(agents.map((agent) => agent.review({ targetPath: options.targetPath, focus: options.focus })));
    const mergedFindings = mergeFindings(reviews);
    const iteration: IterationReport = { number: iterationNumber, reviews, mergedFindings };
    iterations.push(iteration);

    const actionableFindings = mergedFindings.filter((finding) => atOrAboveThreshold(finding, options.threshold));
    const shouldFix = options.fix && actionableFindings.length > 0 && iterationNumber <= options.maxFixIterations;
    if (!shouldFix) break;
    if (!fixer?.fix) throw new Error(`Fix agent '${options.fixAgent}' is not available or cannot fix.`);

    iteration.fix = await fixer.fix({
      targetPath: options.targetPath,
      focus: options.focus,
      findings: actionableFindings
    });
  }

  const report: RunReport = {
    startedAt,
    finishedAt: new Date().toISOString(),
    targetPath: options.targetPath,
    focus: options.focus,
    threshold: options.threshold,
    iterations
  };

  await writeMarkdownReport(report, options.outFile);
  return report;
}
