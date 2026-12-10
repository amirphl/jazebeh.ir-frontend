# 28 — Load admin invoice images privately

- Fetch logo and stamp PNGs through the authenticated admin asset endpoint with no-store caching, cancellation, and response validation.
- Display image loading/errors while keeping the editor usable and saved documents printable without images when asset retrieval fails.
- Use blob URLs and retain them while any standalone print window needs them. Wait for print images to load, track multiple windows independently, and release resources on popup blocking or window closure.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`, `src/pages/adminPayments/components/AdminSavedInvoicePreview.test.tsx`, `src/pages/adminPayments/components/AdminSavedInvoiceDocument.test.tsx`, `src/pages/adminPayments/hooks/useAdminInvoiceAssets.test.tsx`, `src/services/adminApi.transactionInvoice.test.ts`, `src/utils/invoiceDocument/openInvoiceDocument.test.ts`. Graphify refreshed.
