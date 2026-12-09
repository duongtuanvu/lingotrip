# POLISH progress

- POLISH00 · Branch `feature/polish00-gameplay-audit`: source/production audit, local animation baseline, two browser stills, six new browser scenarios, roadmap checkpoints. No production runtime files changed. [Baseline findings](BASELINE_AUDIT.md) · [Tests](../phases/polish00/TEST_REPORT.md).
- POLISH01–10: not implemented by this batch. Follow [next action](NEXT_ACTION.md).
- POLISH00 verified merged: [PR #88](https://github.com/duongtuanvu/lingotrip/pull/88), main `37e10eb52acac09c0f5ef71eea8ed7ea04de7296`.
- POLISH01 · Branch `feature/polish01-market-art-direction`: visual specification and original [aisle reference](../phases/polish01/evidence/market-aisle-concept.webp). No rendering, navigation, or art in the running game was replaced in this batch.
- POLISH01 verified merged: [PR #89](https://github.com/duongtuanvu/lingotrip/pull/89), main `09dfa2c25b9ff49973244a6ccbd215f68acb2ca8`.
- POLISH02-B01 · Branch `feature/polish02-b01-market-floor-plan`: a 22 × 17 candidate with two aisles and cross-links, working/service zones, 15 stable legacy entity IDs, and actual path tests for all 135 existing order variants. Geometry isn't selected by the running scene yet.
- POLISH02-B01 verified merged: [PR #90](https://github.com/duongtuanvu/lingotrip/pull/90), main `267328c8a8515952643f45f34d99f1db099ac32f`.
- POLISH02-B02 · Branch `feature/polish02-b02-layout-compatibility`: versioned position adapter for the larger opt-in world. The original profile and progress stay independent. The new renderer preview is not switched on by this adapter.
- POLISH02-B02 verified merged: [PR #91](https://github.com/duongtuanvu/lingotrip/pull/91), main `681097e762104243e1269abdb7eef13ee7ce4682`.
- POLISH02-B03 · Branch `feature/polish02-b03-layered-layout-preview`: Phaser preview under both `layered=market` and `marketLayout=polish`. Preserve default and previous preview. Coordinates, camera, visible aisles, portable event saves, and actor waypoints backed by B01 data. Browser run validates actual navigation, reload, bag delivery, Hutong exit and one dynamic slip reward. Art and minimap are not yet at the production visual standard.
- POLISH02-B03 verified merged: [PR #92](https://github.com/duongtuanvu/lingotrip/pull/92), main `f63fdc0f403fa061c15d07c7b847f7b98bda89fc`. Build, 148 Node, 156 Chromium, real Worker/D1, and 124 real-Worker browser cases passed.
- POLISH03-B01 · Branch `feature/polish03-b01-market-stall-asset`: original textured fruit/greens display in the expanded playable preview; existing footprint and default art unchanged. A 404 uses the original texture instead of an empty sprite.
- POLISH03-B01 verified merged: [PR #93](https://github.com/duongtuanvu/lingotrip/pull/93), main `9d77bd2b8af4dea030b0b5180d627a326ba5cbc1`.
- POLISH03-B02 · `feature/polish03-b02-produce-learning-art`: two different original learning-crate sprites in the opt-in preview, with the existing vocab and collision IDs. Desktop and mobile tests use the actual opaque sprite body.
- POLISH03-B02 verified merged: [PR #94](https://github.com/duongtuanvu/lingotrip/pull/94), main `217237a857ee9737db24a4d9d22283e95ce526e3`.
- POLISH03-B03 · `feature/polish03-b03-market-greens-dry-spices`: three separately rendered and tappable market shelves (greens, pantry staples, aromatics), alpha corrected before integration. Existing gameplay remains on the same IDs and defaults.
- POLISH03-B03 verified merged: [PR #95](https://github.com/duongtuanvu/lingotrip/pull/95), main `6af9e936b9cbef5de46eecff5c2d41b7c7894a47`.
- POLISH03-B04 · `feature/polish03-b04-seasonal-service-assets`: the sixth learning display plus physical scales and packing at their existing handoff points. All six original order groups now have original preview sprites.
