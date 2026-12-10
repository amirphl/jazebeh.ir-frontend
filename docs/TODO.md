# TODO

1. **Replace the assumed transaction tax with an authoritative API value.** The admin payments transaction list assumes a 10% tax, which is very fragile: historical rates, exemptions, rate changes, and rounding rules can differ. The transaction list payload exposes `amount` and `agency_share_with_tax`, but no transaction-level tax-inclusive total or tax rate; the agency share is not the transaction total. Have the backend return the authoritative tax-inclusive transaction amount and display it instead of the assumption. See [change 31](changes/31-admin-tax-inclusive-amounts.md).
