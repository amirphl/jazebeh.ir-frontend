# 19 — Add admin structured invoice API support

- Define typed structured invoices, ordered line items, and create/delete contracts. Requests omit backend-calculated line totals.
- Expose authenticated admin create, retrieve, and structured-delete operations through the payments API; preserve missing-invoice and conflict error codes.
- This series starts from dev at fd46404 and reconstructs the final application changes from invoiceAddingArshia at 2732006. Each commit contains one numbered subject note. Superseded milestone, planning, and verification notes from that branch are consolidated into these notes rather than replayed.

Verification: TypeScript check and focused admin invoice API tests passed (1 suite, 3 tests). Graphify refreshed.
