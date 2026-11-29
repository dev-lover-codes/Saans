/** Runs an async operation with an `AbortController` timeout and cleanup. */
export async function withAbortTimeout<T>(
  timeoutMs: number,
  run: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/** Executes `fetch` with a bounded `AbortController` timeout in milliseconds. */
export function fetchWithTimeout(
  url: string | URL,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  return withAbortTimeout(timeoutMs, (signal) =>
    fetch(url, { ...init, signal })
  );
}
