# 21 — Show wallet pro formas in a printable dialog

- Replace generated HTML with a React dialog and scoped CSS, with no inline style or event-handler attributes.
- Include seller and bank defaults, service quantity/pricing/discounts, buyer details, a Tehran Persian-calendar date, rial display, and standalone printing.
- Cache fetched previews by amount and language and allow reopening. Keep the invoice font; customer pro formas contain no logo or stamp and no public image assets are introduced.
- The unchanged security/check-csp.mjs still expects the removed inline style template. Its failure is a known inherited integration limitation; Nginx and CSP settings remain identical to dev.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/wallet/components/ProformaPreview.test.tsx`, `src/pages/wallet/components/DepositReceiptSection.test.tsx`. Graphify refreshed.
