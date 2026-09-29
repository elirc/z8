import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  JOB_RUNNER_SECRET: z.string().min(1).default("development-job-secret"),
  SESSION_COOKIE_NAME: z.string().min(1).default("event_ops_session"),
  SESSION_SECRET: z.string().min(1).default("development-secret"),
  UPLOADS_BASE_URL: z.string().url().default("http://localhost:3000/uploads"),
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  APP_URL: process.env.APP_URL,
  JOB_RUNNER_SECRET: process.env.JOB_RUNNER_SECRET,
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME,
  SESSION_SECRET: process.env.SESSION_SECRET,
  UPLOADS_BASE_URL: process.env.UPLOADS_BASE_URL,
});
