import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/explain/route";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import {
  BodyLimitError,
  InvalidJsonError,
  readJsonWithLimit,
} from "@/lib/server/body";
import { explainRateLimiter } from "@/lib/server/limiters";

function streamRequest(
  chunks: string[],
  headers: Record<string, string> = {}
): Request {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) {
        controller.enqueue(encoder.encode(c));
      }
      controller.close();
    },
  });
  const init = Object.assign(
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "x-vercel-forwarded-for": "198.51.100.3",
        ...headers,
      },
      body: stream,
    },
    { duplex: "half" }
  );
  return new Request("http://localhost:3000/api/explain", init);
}

describe("readJsonWithLimit", () => {
  it("parses chunked JSON within the limit and throws BodyLimitError when oversized without Content-Length", async () => {
    const okReq = streamRequest(['{"hello":', '"world"}']);
    expect(await readJsonWithLimit(okReq, 64)).toEqual({ hello: "world" });

    const bigReq = streamRequest(["x".repeat(40), "y".repeat(40)]);
    await expect(readJsonWithLimit(bigReq, 50)).rejects.toThrow(BodyLimitError);

    const badJsonReq = streamRequest(["{not-json"]);
    await expect(readJsonWithLimit(badJsonReq, 64)).rejects.toThrow(
      InvalidJsonError
    );

    const emptyBodyReq = new Request("http://localhost:3000/api/explain", {
      method: "POST",
    });
    await expect(readJsonWithLimit(emptyBodyReq, 64)).rejects.toThrow(
      InvalidJsonError
    );
  });

  it("enforces streamed body cap in POST /api/explain even without Content-Length", async () => {
    explainRateLimiter.reset();
    const oversizedChunked = streamRequest([
      JSON.stringify({
        place: "Delhi",
        household: "default",
        pm24: [...SAMPLE_PM24],
        padding: "x".repeat(5000),
      }),
    ]);

    const res = await POST(oversizedChunked);
    expect(res.status).toBe(413);
  });
});
