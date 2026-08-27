import { PrismaClient, BugPriority, BugSeverity, BugStatus, ExecutionStatus, Role } from "@prisma/client";

const prisma = new PrismaClient();
const people = [
  ["maya.chen@acme.test", "Maya Chen", Role.QA_LEAD], ["jon.bell@acme.test", "Jon Bell", Role.ADMIN],
  ["aisha.khan@acme.test", "Aisha Khan", Role.QA_ENGINEER], ["leo.martin@acme.test", "Leo Martin", Role.DEVELOPER],
  ["ruth.owens@acme.test", "Ruth Owens", Role.VIEWER], ["sam.rivera@acme.test", "Sam Rivera", Role.QA_ENGINEER],
  ["nora.park@acme.test", "Nora Park", Role.DEVELOPER], ["eli.wong@acme.test", "Eli Wong", Role.QA_ENGINEER],
  ["tess.gray@acme.test", "Tess Gray", Role.VIEWER], ["omar.haddad@acme.test", "Omar Haddad", Role.DEVELOPER],
] as const;
const bugTitles = ["Checkout confirmation duplicates after refresh", "Tax estimate remains stale after address edit", "Keyboard focus skips payment method", "Order export times out for large accounts", "Search results omit archived products", "Staging webhook retries too aggressively", "Mobile cart drawer clips discount code", "Invoice PDF uses incorrect currency symbol", "SSO session expires during long test run", "Shipping promise ignores holiday calendar"]; 

async function main() {
  const users = new Map<string, { id: string; name: string; role: Role }>();
  for (const [email, name, role] of people) { const user = await prisma.user.upsert({ where: { email }, update: { name, role }, create: { email, name, role } }); users.set(email, user); }
  const projects = [];
  for (const [key, name, description] of [["NOVA", "Nova Commerce", "Checkout and fulfillment platform"], ["ORBIT", "Orbit Console", "Operations and customer support tooling"]] as const) projects.push(await prisma.project.upsert({ where: { key }, update: { name, description }, create: { key, name, description } }));
  const releases = [];
  for (const project of projects) for (const [version, status, days] of [["2025.10", "QA_TESTING", 10], ["2025.11", "DEVELOPMENT", 38]] as const) releases.push(await prisma.release.upsert({ where: { projectId_version: { projectId: project.id, version } }, update: { status }, create: { projectId: project.id, version, status, targetDate: new Date(Date.now() + days * 86400000), ownerId: users.get("maya.chen@acme.test")?.id } }));
  for (const project of projects) {
    const envs = new Map<string, { id: string }>();
    for (const name of ["Development", "QA", "Staging", "Production"]) { const env = await prisma.environment.upsert({ where: { projectId_name: { projectId: project.id, name } }, update: { version: "2025.10.0", health: name === "QA" && project.key === "ORBIT" ? "DEGRADED" : "HEALTHY", lastTestedAt: new Date() }, create: { projectId: project.id, name, version: "2025.10.0", health: name === "QA" && project.key === "ORBIT" ? "DEGRADED" : "HEALTHY", lastTestedAt: new Date() } }); envs.set(name, env); }
    const release = releases.find((item) => item.projectId === project.id && item.version === "2025.10");
    for (let r = 1; r <= 8; r++) await prisma.requirement.upsert({ where: { projectId_key: { projectId: project.id, key: `REQ-${r.toString().padStart(3, "0")}` } }, update: {}, create: { projectId: project.id, releaseId: release?.id, key: `REQ-${r.toString().padStart(3, "0")}`, title: ["Complete checkout", "Recover failed payment", "Manage fulfillment rules", "Export order history", "Audit admin changes", "Configure tax regions", "Invite workspace members", "Monitor webhook health"][r - 1] } });
    const suite = await prisma.testSuite.create({ data: { projectId: project.id, name: "Core regression" } });
    for (let t = 1; t <= 30; t++) { const test = await prisma.testCase.create({ data: { suiteId: suite.id, key: `QA-${t.toString().padStart(3, "0")}`, title: `Verify ${["happy path", "validation", "recovery", "permissions", "responsive layout"][t % 5]} scenario ${t}`, type: t % 4 === 0 ? "SMOKE" : "REGRESSION" } }); for (let run = 0; run < 2; run++) await prisma.testExecution.create({ data: { testCaseId: test.id, releaseId: release?.id, environmentId: envs.get(run ? "QA" : "Staging")?.id, status: t % 13 === 0 ? ExecutionStatus.BLOCKED : t % 7 === 0 ? ExecutionStatus.FAILED : ExecutionStatus.PASSED, executedAt: new Date(Date.now() - (t + run) * 3600000) } }); }
    const reporter = users.get("aisha.khan@acme.test")!; const assignee = users.get("leo.martin@acme.test")!;
    for (let b = 0; b < 18; b++) { const number = b + 1; const severity = b < 2 ? BugSeverity.CRITICAL : b < 6 ? BugSeverity.HIGH : b < 13 ? BugSeverity.MEDIUM : BugSeverity.LOW; const status = b % 8 === 0 ? BugStatus.NEW : b % 8 === 1 ? BugStatus.IN_PROGRESS : b % 8 === 2 ? BugStatus.QA_VERIFICATION : b % 8 === 3 ? BugStatus.VERIFIED : BugStatus.TRIAGED; await prisma.bug.upsert({ where: { key: `${project.key}-${number.toString().padStart(4, "0")}` }, update: { status, severity }, create: { key: `${project.key}-${number.toString().padStart(4, "0")}`, title: bugTitles[b % bugTitles.length], description: "Reproducible issue found during release validation.", severity, priority: severity === BugSeverity.CRITICAL ? BugPriority.URGENT : severity === BugSeverity.HIGH ? BugPriority.HIGH : BugPriority.MEDIUM, status, projectId: project.id, releaseId: release?.id, environmentId: envs.get("QA")?.id, reporterId: reporter.id, assigneeId: assignee.id } }); }
  }
  const firstProject = projects[0]; const firstRelease = releases[0]; const maya = users.get("maya.chen@acme.test")!;
  await prisma.signOff.create({ data: { releaseId: firstRelease.id, approverId: maya.id, decision: "REQUEST_CHANGES", comments: "Resolve the checkout blocker before approval." } });
  await prisma.notification.create({ data: { userId: maya.id, title: "Release needs attention", body: `${firstProject.key} ${firstRelease.version} has an open critical bug.` } });
  await prisma.activityLog.createMany({ data: [{ actorId: maya.id, action: "REVIEWED_RELEASE", entityType: "Release", entityId: firstRelease.id, metadata: { decision: "REQUEST_CHANGES" } }, { actorId: maya.id, action: "SEEDED_WORKSPACE", entityType: "Project", entityId: firstProject.id }] });
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
