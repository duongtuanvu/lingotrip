# Dongzhimen: ticket, scan, and physical boarding preview

In `?map-actions=preview&visual-style=cartoon` at Dongzhimen, select and collect one illustrated return ticket from the existing machine, scan it at the existing gate, then board through the existing platform door. Gate validation is required only for this preview's boarding portal. The gate remains a solid fixture; nearby pathways and the train-to-platform exit are unchanged. Non-preview, original and legacy views retain their previous behavior.

The ticket is transient practice state. It is consumed on boarding. It does not debit money, enter inventory, advance quests, alter save schema, or come back across reloads. A reload while aboard must always allow returning to the platform. The machine and gate reject actions without being at their reachable navigation anchors.

## Local verification

- Two Node tests passed: state ordering/cancellation, no duplicate print or scan, single consumption, and explicit preview-only scope.
- TypeScript, scoped ESLint and Prettier passed. Production build including service-worker generation passed.
- Chromium desktop and emulated 375px mobile verified the complete sequence: deny early boarding, select or cancel, collect a ticket, deny boarding before scan, validate, board, reload while in the cabin and return to the platform. Also verified that ordinary Cartoon mode still permits direct boarding without a ticket. On some earlier mobile invocations the page crashed or an object dialog did not open; the full path passed on a separate clean release run. No real-device claim. The local Worker was not running; the app exercised local language fallback.
