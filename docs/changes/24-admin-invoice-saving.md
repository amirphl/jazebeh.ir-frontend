# 24 — Connect invoice saving and preserve transaction drafts

- Connect desktop and mobile transaction actions to invoice creation and saved associations.
- Retain drafts and manual overrides by transaction UUID across closing and pagination; clear competing drafts only after successful file attachment.
- Use the list invoice reference instead of eager per-row requests. Deduplicate detail lookups, limit concurrency to four, protect mutations, and preserve blocked drafts on association conflicts.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`, `src/pages/adminPayments/utils/invoiceLifecycle.test.ts`. Graphify refreshed.
