import { z } from "zod";

const GEMINI_TIMEOUT_MS = 8000;
const MAX_RESPONSE_CHARS = 16_000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

const GeminiApiEnvelopeSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z
            .array(
              z.object({
                text: z.string().max(4000),
              })
            )
            .max(10),
        }),
      })
    )
    .min(1)
    .max(5),
});

const GeminiPayloadSchema = z.strictObject({
  text: z.string().min(20).max(2000),
});

/**
 * Calls the Google Gemini REST API on the server with an 8s timeout and no retries.
 * Expects strict JSON `{ "text": string }` validated via Zod.
 */
export async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_KEY");
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
          maxOutputTokens: 320,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`GEMINI_HTTP_${res.status}`);
    }

    const rawText = await res.text();
    if (rawText.length > MAX_RESPONSE_CHARS) {
      throw new Error("GEMINI_RESPONSE_TOO_LARGE");
    }

    const envelope = GeminiApiEnvelopeSchema.safeParse(JSON.parse(rawText));
    if (!envelope.success) {
      throw new Error("GEMINI_ENVELOPE_INVALID");
    }

    const innerRaw = envelope.data.candidates[0]?.content.parts[0]?.text ?? "";
    const payload = GeminiPayloadSchema.safeParse(JSON.parse(innerRaw));
    if (!payload.success) {
      throw new Error("GEMINI_PAYLOAD_INVALID");
    }

    return payload.data.text;
  } finally {
    clearTimeout(timer);
  }
}
