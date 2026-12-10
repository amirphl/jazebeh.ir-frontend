# 31 — Show tax-inclusive admin transaction amounts

- Display transaction amounts plus an assumed rounded 10% tax in desktop/mobile transaction lists and customer details. Invoice inputs continue to use the original transaction amount.
- Track the need for an authoritative API total in docs/TODO.md. Historical rates, exemptions, and rounding can differ; agency_share_with_tax is not the transaction total.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/adminPayments/components/AdminTransactionsSection.test.tsx`. Graphify refreshed.
