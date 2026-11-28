/**
 * Builds the Content-Security-Policy header value for HTML responses.
 *
 * Production uses nonce-gated `style-src` alongside `style-src-attr 'unsafe-inline'`
 * so injected `<style>` elements without a nonce are blocked while React inline style
 * attributes (chart bars, scroll progress, CSS custom property bindings) continue working.
 */
export function buildCspHeader(nonce: string, isDev = false): string {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    isDev ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    isDev
      ? "style-src 'self' 'unsafe-inline'"
      : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    isDev
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
      : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join("; ");
}
