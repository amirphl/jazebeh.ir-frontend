# 33. Wallet test merge resolution

Resolved the conflict in `src/pages/WalletPage.test.tsx` while merging
`ecaaa37514de1fc08f1308039525a916e9ee30e0` into
`review/invoice-feature-commits`.

Preserved the existing regression test asserting that the wallet does not mount
a structured invoice preview dialog. Preserved the incoming tests for gateway
and deposit minimums, invalid amount syntax, and oversized numeric input.
Closed the existing test before the incoming tests so each remains a separate
test. No application behavior or dependency versions were changed as part of
the conflict resolution.

Verification:

- Full Jest suite: all 458 tests passed across 68 suites.
- `npm run type-check`: passed.
- `npm run build`: passed with the existing unused `getBundleCategoryValue`
  import warning in `ReportDetailsModal.tsx`.
- ESLint and Prettier checks for `WalletPage.test.tsx`: passed.
- Staged whitespace check: passed; no unresolved paths remain after staging.
- `graphify update .`: completed and refreshed the ignored local graph.

Checks used the existing installed dependencies. The previously identified
dependency compatibility risks and unrelated full-project lint errors remain
outside this conflict resolution; a fresh dependency installation and live
backend/browser flows were not verified.

The pending merge is completed as one merge commit, preserving its existing
staged incoming changes and both parent histories. Nothing is pushed remotely.
