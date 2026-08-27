import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readinessScore, readinessStatus } from "@/lib/readiness";
export async function GET() {
  try {
    const project = await prisma.project.findFirst({ include: { releases: { orderBy: { targetDate: "asc" }, take: 1 }, environments: true } });
    if (!project) return NextResponse.json({ error: { code: "NOT_FOUND", message: "No project found" } }, { status: 404 });
    const release = project.releases[0];
    const [bugs, executions, activity, notifications] = await Promise.all([
      prisma.bug.findMany({ where: { projectId: project.id }, include: { assignee: true, release: true }, orderBy: { updatedAt: "desc" } }),
      prisma.testExecution.findMany({ where: { testCase: { projectId: project.id } } }),
      prisma.activityLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 8 }),
      prisma.notification.findMany({ where: { user: { email: "maya.chen@acme.test" } }, orderBy: { createdAt: "desc" }, take: 5 }),
    ]);
    const total = executions.length || 1; const passed = executions.filter(x => x.status === "PASSED").length;
    const input = { testCompletion: Math.round(executions.filter(x => x.status !== "NOT_RUN").length / total * 100), testPassRate: Math.round(passed / total * 100), criticalBugs: bugs.filter(x => x.severity === "CRITICAL" && x.status !== "CLOSED").length, highBugs: bugs.filter(x => x.severity === "HIGH" && x.status !== "CLOSED").length, regression: Math.round(passed / total * 100), environmentHealth: Math.round(project.environments.reduce((a, e) => a + e.health, 0) / (project.environments.length || 1)) };
    return NextResponse.json({ project, release, bugs, executions, activity, notifications, metrics: { ...input, readiness: readinessScore(input), readinessStatus: readinessStatus(input), openBugs: bugs.filter(b => b.status !== "CLOSED").length, blockedTests: executions.filter(x => x.status === "BLOCKED").length, passRate: input.testPassRate } });
  } catch { return NextResponse.json({ error: { code: "SERVER_ERROR", message: "Unable to load dashboard" } }, { status: 500 }); }
}
