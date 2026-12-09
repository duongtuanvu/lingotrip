# UX08-B02 · Default restaurant and save compatibility

The migrated restaurant and its Hutong door are default. Use `?restaurant=legacy` to temporarily recover the prior renderer. The old `?interior=restaurant` link also remains usable. The Hutong portal is the only authored entry to this restaurant, and the return still uses `leave-food`.

Local in-bounds positions that were blocked by the previous layout can be reused where they are valid in the new room. An old position blocked by a new cabinet recovers to a walkable position without clearing the profile or history. The legacy fallback preserves the account and history even if it needs to use the old restaurant spawn. No server, API, sync or database changes.

Local verification: build/typecheck and lint passed, along with 178 unit tests and 12 Chromium cases on PC and 375px. The cases include the entire ten-area Beijing route, default hotel and restaurant entry/exit, the restaurant wrong-meal reward, offline save/reopen and both legacy fallbacks. See [PC/mobile game evidence](RESTAURANT_GROUNDED.md) from the same unchanged layout.
