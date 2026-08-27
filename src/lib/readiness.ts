export type ReadinessInput = { testCompletion: number; testPassRate: number; criticalBugs: number; highBugs: number; regression: number; environmentHealth: number };
export function readinessScore(input: ReadinessInput) {
  const critical = input.criticalBugs === 0 ? 20 : Math.max(0, 20 - input.criticalBugs * 10);
  const high = Math.max(0, 15 - Math.max(0, input.highBugs - 1) * 4);
  return Math.round((input.testCompletion * .25 + input.testPassRate * .25 + critical + high + input.regression * .1 + input.environmentHealth * .05) * 10) / 10;
}
export function readinessStatus(input: ReadinessInput) {
  if (input.criticalBugs > 0 || input.highBugs > 3 || input.regression < 90 || input.environmentHealth < 80) return "BLOCKED";
  if (input.highBugs > 0 || input.regression < 95 || input.testCompletion < 95) return "AT_RISK";
  return "READY";
}
