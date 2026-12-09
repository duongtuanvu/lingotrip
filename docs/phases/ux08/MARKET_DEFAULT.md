# UX08-B15 · Beijing market default expanded floor

The approved 22 × 17 spatial market is the proposed default for Chợ khu phố. The prior perspective remains selectable with `?market=legacy` (even when mixed with a preview flag). Established URLs remain usable: `?layered=market` keeps the smaller layered layout, and `?layered=market&marketLayout=polish` opens the expanded floor. The separate aisle-light and side-walk/turn experiments do not become defaults.

The rollout does not change quest definitions, vocabulary, player inventory, rewards, or saved data. The larger floor keeps its versioned browser-local position record separate from old market coordinates. A guest with no expanded checkpoint enters by the established Hutong gate; an existing expanded checkpoint remains compatible. Switching renderers does not replace the old profile coordinates. The physical Hutong gate remains the same authored map link; the migration does not add a different exit.

The existing unit gate measures reachability across all 135 procedural order routes (seller, products and packing station). This is not 135 completed game playthroughs; browser evidence targets the existing two seeded packing journeys and separate real scenes involving purchases, ownership, weighing, events and inventory.

Real gameplay: [default gate on desktop](evidence/desktop-market-default-gate.jpg) and [default service area at 375px emulation](evidence/375-market-default-service.jpg). These are unchanged assets from the approved preview, captured with no preview flags.

Verification available: build/typecheck, lint, 187 unit tests; all order variants are connected and the longest measured route is 40.63 model units. A serial Chromium replay of eight targeted cases passed (desktop and 375px, local Worker/D1): default gate and fallback flags, lost-bag reward plus reload, actual apple delivery across Hutong with interrupted journal recovery, and a bag acquired on the legacy map crossing into the expanded floor, earning only one postcard and retaining it after an offline reload. The original parallel browser run hit host startup/reload timeouts before disconnecting; the two failed cases passed unchanged in the serial replay. No physical-device, WebKit, or performance claim.

## Integrated rollout checks

The approved layer passed 44 distinct Chromium cases across two host-recovery runs and a focused replay. Two initial Cloud Computer renderer-initialization timeouts passed unchanged in serial reruns. With Hutong also default, Chromium + local Worker/D1 passed six cases (whole ten-map Beijing journey, gate/fallback, legacy bag migration and offline reward) and four separate cross-map cases (apple handoff to the right recipient and decoding the Hutong meeting note, both at desktop and 375 px). The original 135 route count is connectivity verification, not manually played variants.

At latest main `80b896f`: build/typecheck, lint, 198 unit tests and four Chromium market/Palace cross-renderer smoke cases passed.
