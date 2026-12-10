# 20 — Add standalone invoice printing support

- Open a read-only standalone copy of a rendered invoice with a print / save PDF action and blocked-popup feedback.
- Copy current input values as text; keep customer data out of URLs. Preserve document language and direction and format standalone currency values.
- Provide shared document and admin invoice print styles without forcing a paper size or clipping long documents.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/utils/invoiceDocument/openInvoiceDocument.test.ts`. Graphify refreshed.
