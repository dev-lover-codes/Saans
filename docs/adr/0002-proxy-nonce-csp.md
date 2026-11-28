# ADR 0002: Per-Request Nonce CSP via Next.js Proxy Middleware

- **Status:** Accepted
- **Context:** Static CSP headers either weaken `script-src`/`style-src` with `'unsafe-inline'` or break Next.js hydration and React style bindings.
- **Decision:** `proxy.ts` generates a fresh base64 nonce per HTML request (`crypto.randomUUID()`), forwards `x-nonce`, and sets `script-src 'self' 'nonce-<nonce>' 'strict-dynamic'` alongside production `style-src 'self' 'nonce-<nonce>'` and `style-src-attr 'unsafe-inline'` (`lib/security/csp.ts`). Static response headers (`COOP`, `COEP: require-corp`, `CORP: same-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, HSTS, `nosniff`) are attached in `next.config.ts`, while JSON routes in `app/api/*` enforce `default-src 'none'; frame-ancestors 'none'` via `lib/server/http.ts`.
- **Consequences:** Strong XSS and style-tag injection protection while dynamic chart bars and scroll-progress width attributes remain functional without `'unsafe-inline'` in `script-src` or production `style-src`.
