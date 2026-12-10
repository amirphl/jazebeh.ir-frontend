# 23 — Add validated admin invoice editing

- Implement the editable invoice document with seller/customer defaults, multiple service rows, calculated quantities, gross/final values, discounts, subtotal, 10% default tax, charges, and manual overrides.
- Normalize Persian and Arabic digits, validate decimal quantities and safe integer bounds, and retain incomplete values while editing.
- Edit monetary values in rials, require whole-toman precision, convert requests to tomans, serialize blanks as null, and omit calculated line totals.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/utils/invoicePayload.test.ts`. Graphify refreshed.
