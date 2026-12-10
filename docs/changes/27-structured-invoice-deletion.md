# 27 — Delete saved structured invoices

- Confirm and delete structured invoices by transaction UUID, prevent concurrent mutations, and update the local invoice reference only after server success.
- Refresh association data before re-enabling replacement formats, and preserve saved associations on failures.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`. Graphify refreshed.
