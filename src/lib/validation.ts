import { z } from "zod";
export const bugSchema = z.object({ title: z.string().min(5), description: z.string().min(10), severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]), priority: z.enum(["URGENT", "HIGH", "MEDIUM", "LOW"]), environment: z.string().min(1), projectId: z.string().min(1), releaseId: z.string().optional(), assigneeId: z.string().optional() });
export const statusSchema = z.object({ status: z.enum(["NEW", "TRIAGED", "ASSIGNED", "IN_PROGRESS", "FIXED", "QA_VERIFICATION", "VERIFIED", "CLOSED", "REJECTED", "REOPENED"]) });
