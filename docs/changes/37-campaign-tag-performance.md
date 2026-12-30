# 37 — Campaign-specific Smart Targeting tag performance

The shared report details table in customer Reports and Admin Campaigns now calls the dedicated campaign tag performance endpoints using the customer's campaign UUID or the numeric admin campaign ID and corresponding bearer token. It displays historical tag metadata, assigned audience, sent recipients, and campaign-specific CTR and ATR groups in English and Persian. Selected-count sorting and calculation timestamps are omitted. Null measurements display an em dash while measured zero remains visible.

Search, capacity and persona-fit filtering, campaign CTR and ATR percentage filters, server-side sorting, infinite scroll, refresh and retry use the new response. The persona-fit controls depend on `evaluation_available`. The selection summary represents all saved tags and retains its latest successful value during filtering. Existing bundle tag selection and recommendation requests remain available.

Deploy after backend migrations 0196 and 0197, the updated API and worker, and the addition of `evaluation_available` to the performance response. Verify test and execution reports for campaigns sharing a bundle and tag, including null and zero rates, scheduler refreshes, and admin permissions.
