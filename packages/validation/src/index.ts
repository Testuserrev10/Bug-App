import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().trim().max(120).optional(),
});

export const bugCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(1).max(10000),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]),
  priority: z.enum(["URGENT", "HIGH", "MEDIUM", "LOW"]),
  projectId: z.string().uuid(),
  releaseId: z.string().uuid().optional(),
  environmentId: z.string().uuid().optional(),
});

export const bugStatusSchema = z.object({ status: z.enum(["NEW", "TRIAGED", "ASSIGNED", "IN_PROGRESS", "FIXED", "QA_VERIFICATION", "VERIFIED", "CLOSED", "REOPENED", "REJECTED"]) });
