import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bugSchema } from "@/lib/validation";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const status = req.nextUrl.searchParams.get("status");
  const bugs = await prisma.bug.findMany({ where: { ...(status ? { status: status as never } : {}), ...(q ? { OR: [{ key: { contains: q } }, { title: { contains: q } }] } : {}) }, include: { assignee: { select: { id: true, name: true, role: true } }, reporter: { select: { id: true, name: true, role: true } }, release: true, project: true }, orderBy: { updatedAt: "desc" }, take: 100 });
  return NextResponse.json({ data: bugs, pagination: { count: bugs.length, limit: 100 } });
}
export async function POST(req: NextRequest) {
  const parsed = bugSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid bug" } }, { status: 400 });
  const body = parsed.data; const reporter = await prisma.user.findFirst(); if (!reporter) return NextResponse.json({ error: { code: "NO_USER", message: "No authenticated user" } }, { status: 401 });
  const project = await prisma.project.findUnique({ where: { id: body.projectId } }) ?? await prisma.project.findFirst(); if (!project) return NextResponse.json({ error: { code: "NO_PROJECT", message: "Project not found" } }, { status: 404 });
  const count = await prisma.bug.count(); const bug = await prisma.bug.create({ data: { ...body, projectId: project.id, key: `BUG-${1024 + count + 1}`, reporterId: reporter.id }, include: { assignee: true, release: true, project: true } });
  await prisma.$transaction([prisma.bugHistory.create({ data: { action: "Bug created", toValue: "NEW", bugId: bug.id, userId: reporter.id } }), prisma.activityLog.create({ data: { action: "Bug created", entityType: "Bug", entityId: bug.id, userId: reporter.id } })]);
  return NextResponse.json({ data: bug }, { status: 201 });
}
