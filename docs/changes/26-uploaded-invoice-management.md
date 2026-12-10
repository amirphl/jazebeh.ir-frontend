# 26 — Preview and remove uploaded invoice attachments

- Preview attached images, open attached PDFs with a download fallback, and download other file types.
- Detach uploaded invoices using the transaction-scoped DELETE endpoint with no body. Confirm removal and accept both removed and already-empty success responses.
- Refresh association data after failures/conflicts and suppress removal or replacement for conflicting references or malformed stored file identifiers.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`, `src/services/adminApi.transactionInvoice.test.ts`. Graphify refreshed.
