import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { prisma } from "@qa/database";
import { bugCreateSchema, bugStatusSchema, paginationSchema } from "@qa/validation";

const app = Fastify({ logger: true });
await app.register(cors, { origin: process.env.WEB_ORIGIN ?? "http://localhost:4173", credentials: true });
await app.register(cookie, { secret: process.env.SESSION_SECRET ?? "development-only-change-me" });

app.get("/health", async () => ({ status: "ok", service: "qa-command-center-api" }));

app.get("/api/session", async (_request, reply) => {
  const user = await prisma.user.findFirst({ orderBy: { role: "asc" } });
  if (!user) return reply.code(503).send({ error: { code: "NO_SEEDED_USER", message: "Seed data has not been loaded." } });
  return { user: { id: user.id, name: user.name, email: user.email, role: user.role } };
});

app.get("/api/dashboard", async (_request, reply) => {
  const [project, release, bugs, executions, environments, activities] = await Promise.all([
    prisma.project.findFirst({ orderBy: { createdAt: "asc" } }),
    prisma.release.findFirst({ orderBy: { targetDate: "asc" }, include: { owner: true } }),
    prisma.bug.findMany({ where: { status: { notIn: ["CLOSED", "REJECTED"] } }, orderBy: { updatedAt: "desc" }, take: 8, include: { assignee: true, release: true } }),
    prisma.testExecution.findMany({ take: 500, orderBy: { executedAt: "desc" } }),
    prisma.environment.findMany({ orderBy: { name: "asc" }, take: 8 }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: true } }),
  ]);
  if (!project || !release) return reply.code(503).send({ error: { code: "NO_SEEDED_WORKSPACE", message: "Seed data has not been loaded." } });
  const total = executions.length;
  const passed = executions.filter((item) => item.status === "PASSED").length;
  const completed = executions.filter((item) => item.status !== "NOT_RUN").length;
  const critical = bugs.filter((bug) => bug.severity === "CRITICAL").length;
  const high = bugs.filter((bug) => bug.severity === "HIGH").length;
  const testCompletion = total ? (completed / total) * 100 : 0;
  const passRate = completed ? (passed / completed) * 100 : 0;
  const blockers = critical ? [`${critical} open critical bug${critical === 1 ? "" : "s"}`] : [];
  if (high > 3) blockers.push(`${high} high-severity bugs exceed the release threshold`);
  const score = Math.max(0, Math.round(testCompletion * 0.25 + passRate * 0.25 + (critical ? 0 : 100) * 0.2 + Math.max(0, 100 - high * 20) * 0.15 + passRate * 0.1 + (environments.every((item) => item.health === "HEALTHY") ? 100 : 0) * 0.05));
  return { project, release, metrics: { openBugs: bugs.length, critical, high, testCompletion: Math.round(testCompletion), passRate: Math.round(passRate), blockedTests: executions.filter((item) => item.status === "BLOCKED").length }, readiness: { score, status: blockers.length ? "BLOCKED" : score >= 80 ? "READY" : "AT_RISK", blockers }, bugs, environments, activities };
});

app.get("/api/bugs", async (request, reply) => {
  const query = paginationSchema.safeParse(request.query);
  if (!query.success) return reply.code(400).send({ error: { code: "INVALID_QUERY", message: "Invalid pagination or search parameters.", details: query.error.flatten() } });
  const { page, pageSize, search } = query.data;
  const where = search ? { OR: [{ title: { contains: search, mode: "insensitive" as const } }, { key: { contains: search, mode: "insensitive" as const } }] } : {};
  const [items, total] = await prisma.$transaction([prisma.bug.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { project: true, release: true, assignee: true } }), prisma.bug.count({ where })]);
  return { items, pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) } };
});

app.post("/api/bugs", async (request, reply) => {
  const parsed = bugCreateSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: { code: "INVALID_BUG", message: "Bug details are invalid.", details: parsed.error.flatten() } });
  const actor = await prisma.user.findFirst({ where: { role: { in: ["ADMIN", "QA_LEAD", "QA_ENGINEER"] } } });
  if (!actor) return reply.code(503).send({ error: { code: "NO_ACTOR", message: "Seed data has not been loaded." } });
  const count = await prisma.bug.count({ where: { projectId: parsed.data.projectId } });
  const bug = await prisma.$transaction(async (tx) => {
    const created = await tx.bug.create({ data: { ...parsed.data, reporterId: actor.id, key: `NOVA-${String(count + 1).padStart(4, "0")}` } });
    await tx.bugHistory.create({ data: { bugId: created.id, actorId: actor.id, action: "CREATED", toValue: created.status } });
    await tx.activityLog.create({ data: { actorId: actor.id, action: "CREATED_BUG", entityType: "Bug", entityId: created.id, metadata: { key: created.key } } });
    return created;
  });
  return reply.code(201).send({ bug });
});

app.patch("/api/bugs/:id/status", async (request, reply) => {
  const parsed = bugStatusSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: { code: "INVALID_STATUS", message: "Unsupported bug status." } });
  const actor = await prisma.user.findFirst({ where: { role: { in: ["ADMIN", "QA_LEAD", "QA_ENGINEER"] } } });
  if (!actor) return reply.code(403).send({ error: { code: "FORBIDDEN", message: "You are not allowed to change bug status." } });
  const current = await prisma.bug.findUnique({ where: { id: (request.params as { id: string }).id } });
  if (!current) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Bug not found." } });
  const bug = await prisma.$transaction(async (tx) => {
    const updated = await tx.bug.update({ where: { id: current.id }, data: { status: parsed.data.status } });
    await tx.bugHistory.create({ data: { bugId: updated.id, actorId: actor.id, action: "STATUS_CHANGED", fromValue: current.status, toValue: updated.status } });
    await tx.activityLog.create({ data: { actorId: actor.id, action: "CHANGED_BUG_STATUS", entityType: "Bug", entityId: updated.id, metadata: { from: current.status, to: updated.status } } });
    return updated;
  });
  return { bug };
});

const port = Number(process.env.API_PORT ?? 4174);
await app.listen({ host: "0.0.0.0", port });
