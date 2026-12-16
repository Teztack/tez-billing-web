import { z } from "zod";

/*
  File: config/env.ts — the ONLY place that reads process.env (lint enforces it).

  Two halves:
  - publicEnv: NEXT_PUBLIC_* values, safe in the browser. Next.js inlines them at
    build time only when written out literally, hence the explicit object below.
  - serverEnv(): secrets and server-only settings; throws if called in the browser.
  Never put a secret in a NEXT_PUBLIC_* variable: it ships to every visitor.
*/

const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3046"),
  NEXT_PUBLIC_PLATFORM_DOMAIN: z.string().default(""),
  NEXT_PUBLIC_SENTRY_DSN: z.string().optional(),
});

const serverSchema = z.object({
  API_URL: z.url().default("http://localhost:4046"),
  DEFAULT_TENANT_SLUG: z.string().optional(),
});

function parse<T extends z.ZodType>(schema: T, source: Record<string, string | undefined>, label: string): z.infer<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  throw new Error(
    `Invalid ${label} environment (see .env.example):\n  - ${result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n  - ")}`,
  );
}

export const publicEnv = parse(
  publicSchema,
  {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_PLATFORM_DOMAIN: process.env.NEXT_PUBLIC_PLATFORM_DOMAIN,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  },
  "public",
);

export function serverEnv(): z.infer<typeof serverSchema> {
  if (typeof window !== "undefined") throw new Error("serverEnv() is server-only");
  return parse(serverSchema, process.env, "server");
}

export const isProduction = process.env.NODE_ENV === "production";
