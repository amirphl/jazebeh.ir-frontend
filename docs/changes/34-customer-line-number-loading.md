# 34 Customer line-number loading

The campaign line-number hook now fetches assigned active lines on each mount instead of keeping a session-long cache, and preserves the order returned by the backend. Concurrent requests remain deduplicated.

The customer error handling and administration panel requested for customer-scoped line numbers remain to be implemented.

The sender selector now retains unavailable draft values, shows an explanation and allows replacement. It also displays localized loading and empty states.

Campaign flow errors now explain the two customer line-access error codes in English and Persian. Unrelated permission errors are not classified as line errors.

Added a separate admin assignment page with customer, line and active-status filters, pagination, batch assign/deassign, per-item results, and confirmed customer-wide clearing. The page uses assignment endpoints independently of inventory permissions. Focused tests cover filtering, pagination, mixed outcomes and zero-count clearing.

Customer line lists now refresh after either backend line-access error, and the campaign wizard blocks progression when its selected SMS line is unavailable. Added request tests for POST and DELETE batch bodies and tests for clear failures and permission denial. Further customer flow and authorization scenarios still need coverage.


Moved the assignment interfaces below the imports to resolve the admin API module's import-order lint errors.

Redesigned assignment management around searchable customer and line selectors, explicit staged changes, assignment filters, and individual or batch removal. Existing assignments are loaded across pages; inventory lookup failures offer ID entry.
