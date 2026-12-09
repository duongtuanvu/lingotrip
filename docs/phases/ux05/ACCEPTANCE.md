# UX05-B01 — Layered market acceptance evidence

Base: `fe37cd1344d2b1592c711cf1fd8adc234f6ec2ce` (PR #78). The market uses `/?layered=market` in this batch; it is not the default. Physical mobile has not been verified.

| Mechanism | Evidence available on the layered build |
| --- | --- |
| Spatial navigation | Real browser: camera on both axes, stall occlusion, safe scale anchor, direct produce click and tap, Hutong portal transition. |
| Dynamic runtime | Real browser: fruit-tasting event and dynamic card; Lâm An schedule, walking, dialogue and reduced motion. |
| Lost paper bag | Real browser: initiate quest, pick up in world, reload, hand off, and issue one postcard. |
| Purchase quest | New layered browser regression covers one-item and two-item purchases, inventory, wallet debit, one reward and reload. |
| 135 generated orders | All static interaction references and projected approach paths checked in unit tests. Not 135 played browser runs. |
| Other gameplay | Legacy browser coverage exists. Layered collection, ownership, weighing, procedural completion and all event chains still need dedicated evidence. |
| Art and exits | Pilot stalls and learning props are independently rendered; some destinations still use sign-style portals and some NPCs reuse a character look. |
| Technical constraints | Browser mobile viewport verified; physical phone, long-run memory and broad map migration remain unverified. |

Do not mark UX05 complete or enable the new renderer by default until the required checks are closed. Follow up with procedural orders, weighing, remaining event chains and actual entrances.

Local verification (test/documentation-only batch): four new Chromium cases passed (desktop and 375 px simulated mobile). The previous PR #78 verified the unchanged runtime with the full 110-browser, 124-Worker and D1 suites. Those full suites are not attributed to this batch.
Typecheck, lint, format, content validation and 138 unit tests passed. Source and fixture hashes for the runtime match the verified main baseline.

## UX05-B02 — weighing and order packing

Four new cases passed on Chromium desktop and 375 px mobile emulation. Reweighing requires inspection of the scale (750 g), rejects the wrong expression, then represents 500 g and preserves it after reload. Seeded order tests run two distinct market seeds; reject wrong labels, persist the first result through reload, and award completion only after both products are matched and handed over at the packing desk. The 135 variants were previously geometry/reference checked, not all executed in browsers. This batch changes tests/docs only.

## UX05-B03 — three complete market event chains

The first six runs failed in the layered renderer. Legacy coordinates put the dropped slip and basket/parcel positions into new furniture footprints; the initial parcel also shared Lâm An's work position. Map just those authored event anchors onto adjacent reachable aisles. Event IDs, saved journals, rules and all positions in the legacy renderer stay unchanged. Replaying a journal maps the same spawn/move effects, so older saves use the same adapter.

Re-run: six Chromium cases PASS, three on desktop and three on emulated 375 px. The complete tasting/refill/invitation, label/weigh/price and dropped slip/misplaced parcel/postcard chains finish. The anchor unit check confirms the mapped points are standable, connected and do not mutate the original positions. No test assertions were removed.

## UX05-B04 — collectible vouchers and ownership

Four browser cases on the layered market passed in Chromium desktop and 375 px emulation. The player collects both vouchers from the correct counters across reload, keeps exactly one of each, and receives one reward. The ownership scenario rejects the blue-ribbon lookalike, then accepts the red-ribbon bag after inspecting both candidates and reloading. Typecheck, lint and format pass. These checks use the accessible interaction list to approach the real in-world targets; direct mouse/touch is covered separately for other layered objects and the gate remains a dedicated check. Test/documentation changes only.

## UX05-B05 — direct physical market gate

Two Chromium cases passed: click on desktop and touch on 375px emulation hit the gate roof rather than a list option or floating badge, transition to Hutong, switch back to the legacy renderer, and resume there after reload. The market's original Hutong connection is already represented by the authored gate asset. This is a direct visual interaction check, not evidence that every legacy exit elsewhere is migrated. Tests/docs only; the market remains opt-in.

## UX05-B06 — visual and gameplay audit

- Re-ran the combined layered market suite at main #83: 38/38 pass in Chromium. Separately viewed fresh live [desktop entrance and aisles](evidence/desktop-start.jpg) and [375 px interior aisle](evidence/375-other-aisle.jpg), capturing the same playthrough. Produce racks, scales, sampled food, and paths between counters are recognizable; the mobile interaction controls do not cover those routes in the captured states.
- Review found two visually identical women: Tiểu Hà and Lâm An reuse the same outfit and silhouette. Their independent roles matter to quests. The dot-only minimap also does not show blocked counters or the walkable path; defer the map redesign to its UX07 scope. Do not change the default while reviewing the remaining market gates.
- New browser coverage: successful and rejected seller dialogue branches; visiting the correct Hutong resident; transfer of apples on the receiving side including recovery from a partially persisted transfer; postponing an optional event without leaving the market.
- [Local timing sample](../../ux/PERFORMANCE_REPORT.md#ux05-layered-market-sample) is bounded and not physical-device verification. All 135 generated orders are validated by placement and game-rule tests, but only two seeded orders have been played in the layered browser suite so far.

## UX05-B07 — remove duplicate NPC appearance

Tiểu Hà now wears a cream apron and rust shirt; Lâm An remains in her navy uniform. This replaces a shared character look that made the two roles hard to identify. Art is an original generated 123 × 360 transparent WebP (~14 KB) composed for this game, loaded into Phaser only on the layered market. The asset is shared by the sprite and portrait, with the same foot anchoring, existing NPC ID, quest ownership, journal and old renderer unchanged. Runtime does not call an image service.

Actual gameplay: [desktop](evidence/desktop-cast.jpg) and [375 px emulated](evidence/375-cast.jpg). Two targeted browser cases hit Tiểu Hà's actual body rather than the interaction list or badge; the matching portrait decodes, appearance persists after reload, and the default legacy renderer stays unaffected.
- Full local verification PASS: lint, format, content validation, typechecked build, 139 unit, 140 Chromium browser, 124 Worker browser, Wrangler dry-run and local D1 integration. CI was not used (billing restriction).
