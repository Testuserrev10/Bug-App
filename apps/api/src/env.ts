import { z } from "zod";

export const env = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32),
  WEB_ORIGIN: z.string().url().default("http://localhost:4173"),
  API_PORT: z.coerce.number().int().min(4173).max(4273).default(4174),
}).parse(process.env);
