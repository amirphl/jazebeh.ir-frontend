# 25 — Preview saved admin invoices

- Render saved invoice values in a dedicated read-only dialog and document, with saved dates/numbers, ordered items, sparse fields, and exact rial conversion.
- Show item gross amounts from final amounts plus discounts and retain zero values. Add loading, retry, unavailable, and forbidden states plus standalone printing.
- Keep these components under admin payments. Customer structured invoices download as backend PDFs later in this series; no temporary customer HTML preview is introduced.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`, `src/pages/adminPayments/components/AdminSavedInvoiceDocument.test.tsx`, `src/pages/adminPayments/components/AdminSavedInvoicePreview.test.tsx`. Graphify refreshed.
