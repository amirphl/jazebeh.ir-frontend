# 29 — Download customer invoice PDFs through the API

- Add the customer transaction invoice reference and fetch backend PDFs by encoded transaction UUID with bearer authentication, no-store caching, and cancellation.
- Validate the PDF content type and file signature, normalize authorization/backend errors, and use safe attachment filenames with a sanitized UUID fallback.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/services/api.test.ts`. Graphify refreshed.
