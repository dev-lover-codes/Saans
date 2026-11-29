import "server-only";
import { API_ERROR } from "@/lib/schemas/apiError";
import { AppError } from "@/lib/shared/errors";

/** Thrown when a streamed request body exceeds the configured byte limit. */
export class BodyLimitError extends AppError<
  typeof API_ERROR.PAYLOAD_TOO_LARGE
> {
  constructor(maxBytes: number) {
    super(
      API_ERROR.PAYLOAD_TOO_LARGE,
      `Request body exceeded ${maxBytes} bytes.`
    );
  }
}

/** Thrown when a request body cannot be decoded or parsed as JSON. */
export class InvalidJsonError extends AppError<typeof API_ERROR.INVALID_JSON> {
  constructor() {
    super(API_ERROR.INVALID_JSON, "Request body is not valid JSON.");
  }
}

function combineChunks(chunks: readonly Uint8Array[], total: number): string {
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(combined);
}

async function readStreamText(
  body: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<string> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new BodyLimitError(maxBytes);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return combineChunks(chunks, total);
}

/**
 * Safely reads and parses a JSON request body while enforcing a hard byte cap
 * even when `Content-Length` is omitted (`Transfer-Encoding: chunked`).
 */
export async function readJsonWithLimit(
  request: Request,
  maxBytes: number
): Promise<unknown> {
  let rawText: string;

  if (request.body) {
    rawText = await readStreamText(request.body, maxBytes);
  } else {
    rawText = await request.text();
    const byteLength = new TextEncoder().encode(rawText).byteLength;
    if (byteLength > maxBytes) {
      throw new BodyLimitError(maxBytes);
    }
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    return parsed;
  } catch {
    throw new InvalidJsonError();
  }
}
