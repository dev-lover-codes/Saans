import "server-only";
import { z } from "zod";

function nonEmpty(val: string | undefined): string | undefined {
  const trimmed = val?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

const ServerEnvSchema = z.object({
  AI_MODE: z.enum(["mock", "live"]).default("mock"),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash"),
  OPENAQ_API_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_SITE_URL: z.string().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  VERCEL_URL: z.string().optional(),
});

/** Validated server-side environment configuration type. */
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

/**
 * Validates and returns server-side environment variables via Zod.
 * Defaults `AI_MODE` to `"mock"` and `GEMINI_MODEL` to `"gemini-2.5-flash"`.
 */
export function getServerEnv(): ServerEnv {
  const parsed = ServerEnvSchema.safeParse({
    AI_MODE: nonEmpty(process.env.AI_MODE),
    GEMINI_API_KEY: nonEmpty(process.env.GEMINI_API_KEY),
    GEMINI_MODEL: nonEmpty(process.env.GEMINI_MODEL),
    OPENAQ_API_KEY: nonEmpty(process.env.OPENAQ_API_KEY),
    NEXT_PUBLIC_SITE_URL: nonEmpty(process.env.NEXT_PUBLIC_SITE_URL),
    VERCEL_PROJECT_PRODUCTION_URL: nonEmpty(
      process.env.VERCEL_PROJECT_PRODUCTION_URL
    ),
    VERCEL_URL: nonEmpty(process.env.VERCEL_URL),
  });

  if (!parsed.success) {
    throw new Error(`Invalid server environment: ${parsed.error.message}`);
  }
  return parsed.data;
}
