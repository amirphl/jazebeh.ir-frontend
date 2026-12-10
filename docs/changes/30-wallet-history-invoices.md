# 30 — Connect invoice downloads to wallet history

- Download uploaded invoice files first, structured PDF invoices second, and offer issuance only when neither invoice exists; restrict actions to eligible wallet charge rows.
- Add PDF loading feedback, duplicate prevention, request cancellation on authentication changes/unmount, and forbidden/unavailable feedback.
- Refresh stale history after missing invoices or issuance conflicts, retain cooldown feedback, and queue a current-page refresh if a fetch is already active.

Verification: TypeScript check and whitespace check passed. Focused tests passed: `src/pages/wallet/components/HistoryTable.test.tsx`, `src/pages/wallet/hooks/useWalletHistory.test.tsx`, `src/pages/WalletPage.test.tsx`. Graphify refreshed.
