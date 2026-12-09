# UX progress

> **SUPERSEDED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

- Prior UI shell improvement [PR #69](https://github.com/duongtuanvu/lingotrip/pull/69) merged at `39faa14358fe59ecc6304806b8d812f3bd90e25c`, local 125 unit / 92 Chromium browser / 124 Worker browser + D1 passed; not a layered renderer or UX07 completion.
- RPG06-B02 [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68) is the last RPG merge, `f05c749d36f5f5505f68b046bfcf0d605719744a`. Existing B03 branch has no authored implementation to merge at transition. RPG stays paused.
- UX00: source audit and baseline measured; branch `feature/ux00-world-design-audit`. Legacy gameplay remains active.
- UX01–UX09 are not complete; see [next action](NEXT_ACTION.md).

- UX00 audit [PR #70](https://github.com/duongtuanvu/lingotrip/pull/70) merged at `4aa9d091c2380ef56b597dc947fc10044ec0228e`. The baseline and concept plan are checked in.
- UX01-B01: playable opt-in layered Phaser market preview; 2-axis camera and independent world props in the existing map. Not UX05 acceptance. See [evidence and limitations](../phases/ux01/PROGRESS.md).
- UX01-B01 [PR #71](https://github.com/duongtuanvu/lingotrip/pull/71) merged at `0212c6e5c4a28acf019f6eab978e155eeaffad63`; 127 unit / 94 browser / 124 Worker browser and D1 pass.
- UX01-B02: foreground occlusion and depth-aware body picking; actual behind/in-front evidence on both viewports. Full local regression ahead of merge.
- UX01-B02 [PR #72](https://github.com/duongtuanvu/lingotrip/pull/72) merged at `c0ce8a7024446a4ab1f79f449dc6f4c6b952e60f`, 128 unit / 96 browser / 124 Worker browser and D1 pass. Layered-renderer pilot has actual foreground occlusion evidence; market full acceptance remains blocked on geometry/assets.
- UX02-B01: authored walkable boundary, 12 real footprints, deterministic interaction anchors and safe legacy-position recovery in the opt-in market. Static paths for all 135 existing order variants validated against this geometry. Full local browser regression before merge.
- UX02-B01 [PR #73](https://github.com/duongtuanvu/lingotrip/pull/73) merged at `cf89d48753c8a081c4a23aecc132b9cd610ad37a`: 131 unit / 98 browser / 124 Worker browser and local D1 passed.
- UX03-B01: market preview uses an asset registry and distinct authored props. The visible prop takes priority over a nearby NPC's extended touch halo; an explicit NPC badge tap still works. See [results and evidence](../phases/ux03/PROGRESS.md).
- UX03-B01 [PR #74](https://github.com/duongtuanvu/lingotrip/pull/74) merged at `732aef5c4d663d4677486adc1518d707d1c183de`: 133 unit / 100 browser / 124 Worker browser and local D1 passed.
- UX04-B01: improve two-axis camera follow, resize and reduced-motion behavior in the layered market preview; see [batch notes](../phases/ux04/PROGRESS.md). Character animation remains a separate batch.
- UX04-B01 [PR #75](https://github.com/duongtuanvu/lingotrip/pull/75) merged at `0a68008b8d72b962d32667b5ee51481198771e07`: 134 unit / 102 browser / 124 Worker browser and D1 local passed.
- UX04-B02: add distance-driven chibi walk sprites and static reduced-motion poses to the opt-in layered market. See [batch notes](../phases/ux04/WALK_ANIMATION.md).
- UX04-B02 [PR #76](https://github.com/duongtuanvu/lingotrip/pull/76) merged at `5213338fdac10fad2a48f1661599b16c7cc60981`: 136 unit / 106 browser / 124 Worker browser and local D1 plus an offline movement check passed.
- UX04-B03: render Lâm An's walk cycle in the layered market without changing the existing NPC routine. See [batch notes](../phases/ux04/NPC_MOTION.md).
- UX04-B03 [PR #77](https://github.com/duongtuanvu/lingotrip/pull/77) merged at `63363f6a6e0e3267e0e408a0cb31d19145f31572`: 137 unit / 110 browser / 124 Worker browser and D1 local passed.
- UX04-B04: the attendant greets the player with a brief grounded gesture on opening the existing dialogue. See [batch notes](../phases/ux04/INTERACTION_POSE.md).
- UX04-B04 [PR #78](https://github.com/duongtuanvu/lingotrip/pull/78) merged at `fe37cd1344d2b1592c711cf1fd8adc234f6ec2ce`: 138 unit / 110 browser / 124 Worker browser and D1 local passed.
- UX05-B01: verify the live layered market's inventory and quest mechanics independently from legacy renderer coverage. See [evidence matrix](../phases/ux05/ACCEPTANCE.md). Market stays opt-in.
- UX05-B01 [PR #79](https://github.com/duongtuanvu/lingotrip/pull/79) merged at `1b478f7fa75b705a7c873f8686cf43bc56639771`: four actual layered Chromium cases passed and 138 unit tests passed. Runtime unchanged.
- UX05-B02: layered weighing and seeded order verification covers the running game, not only static anchors.
- UX05-B02 [PR #80](https://github.com/duongtuanvu/lingotrip/pull/80) merged at `530825a1fe6a41654be58c56b33047bde4b060de`: four real weighing/packing browser cases, typecheck, lint and format passed. Runtime unchanged.
- UX05-B03: verify all three existing market event chains in the layered renderer with actual player interactions.
- UX05-B02 [PR #80](https://github.com/duongtuanvu/lingotrip/pull/80) merged at `530825a1fe6a41654be58c56b33047bde4b060de`: four real browser cases covering reweighing and two seeded orders passed. Runtime unchanged.
- UX05-B03: repaired three event actor placements that overlapped furniture or the market attendant in the layered layout; all three full chains rechecked.
- UX05-B03 [PR #81](https://github.com/duongtuanvu/lingotrip/pull/81) merged at `c1eea720bc12be989b7cf96339a5944e7448a8a8`: 139 unit, 124 Chromium browser, 124 Worker browser and local D1 passed.
- UX05-B04: verify two distinct vouchers and ownership of the correct bag on the layered scene after reload.
- UX05-B04 [PR #82](https://github.com/duongtuanvu/lingotrip/pull/82) merged at `3c719e66617dcad8c2dc83c7cbc61845ada9bab8`: four browser cases on collectible vouchers and ownership passed; runtime unchanged.
- UX05-B05: direct clicks and taps on the actual gate art open Hutong and preserve the transition on reload.
- UX05-B05 [PR #83](https://github.com/duongtuanvu/lingotrip/pull/83) merged at `9b0c80065c03b5af5fe21c2b6368481af7de4a3f`. Two direct-gate browser cases passed; runtime unchanged.
- UX05-B06: consolidated browser and visual audit; expanded layered dialogue, cross-map delivery, resident search and postpone coverage.
- UX05-B06 [PR #84](https://github.com/duongtuanvu/lingotrip/pull/84) merged at `73325c5410d4f6274de3faa5909dbacebe271597`: eight browser cases plus the consolidated 38-case run on #83, and a visual audit. Runtime unchanged.
- UX05-B07: Tiểu Hà has a distinct fruit-packing outfit and matching dialogue portrait in the layered preview; Lâm An keeps her attendant outfit.
- UX05-B07 [PR #85](https://github.com/duongtuanvu/lingotrip/pull/85) merged at `17b216c7d19b01643d2552a046f3f1031515403e`: new distinct Tiểu Hà artwork; 139 unit, 140 browser, 124 Worker and D1 local passed.
- UX06-B01: pilot a traversable restaurant door and a geometric interior with both arrival points safely anchored. See [interior pilot](../phases/ux06/RESTAURANT_DOORS.md).
- UX06-B01 [PR #86](https://github.com/duongtuanvu/lingotrip/pull/86) merged at `1870eb2dbf0b246b52ed6f07a34077316d2c75ba`: 140 unit, 142 browser, 124 Worker and local D1 passed.
- UX06-B02: separate menu and pickup-counter visuals, clear sightlines, and the actual wrong-meal quest on the layered restaurant. See [service pilot](../phases/ux06/RESTAURANT_SERVICE.md).

## Phase A — 2.5D completion audit

- [PR #87](https://github.com/duongtuanvu/lingotrip/pull/87) is merged; there is no authored B03 wall implementation in the old historical branch. [PR #123](https://github.com/duongtuanvu/lingotrip/pull/123) is merged into `e9740d8`; all new market visual work remains opt-in.
- [Reconciled baseline](2D_COMPLETION_BASELINE.md): source, actual public renderer, local desktop/375px evidence, and explicit release gaps. UX06-B03 is the first eligible Phase B candidate. No art rollout, paid service or production change.

- Phase B / UX06-B03: the restaurant preview now connects the open hallway doorway to the front cutaway wall and navigation threshold, preserving exit IDs and save landings. [Implementation and evidence](../phases/ux06/RESTAURANT_CUTAWAY.md). Hotel and station are still legacy and need separate interior pilots.

- UX06-B04 candidate: opt-in hotel lobby with a modern glass tower, clearly separated lounge, check-in and service areas, wall-aligned, floor-projected furniture, one player avatar, a receptionist bell and a clear central aisle; matching indoor foot shadows and a separate modern HUD preview. See [test report and screenshots](../phases/ux06/HOTEL_LOBBY.md). Do not count as hotel rooms, UX07 completion, or global visual rollout.

- Approved wall-aligned hotel lobby revision merged in [PR #126](https://github.com/duongtuanvu/lingotrip/pull/126) at `15bf585`. UX07-B01 applies its HUD to all 14 existing areas. This changes the screen chrome, not the underlying map renderer or quest layout. See [shared HUD](../phases/ux07/SHARED_HUD.md).

- [PR #127](https://github.com/duongtuanvu/lingotrip/pull/127) merged at `b677da6`: modern HUD defaults on all 14 maps (48 Chromium cases across desktop and 375px). UX06-B05 covers the approved hotel's default route and local save recovery; see [default hotel and save compatibility](../phases/ux06/HOTEL_DEFAULT.md).

- [PR #128](https://github.com/duongtuanvu/lingotrip/pull/128) merged at `2c63fe9`: approved hotel is the default and preserves progress when changing indoor renderers. UX08-B01 applies the shared floor projection to the opt-in restaurant; see [restaurant layout](../phases/ux06/RESTAURANT_GROUNDED.md).

- [PR #129](https://github.com/duongtuanvu/lingotrip/pull/129) merged at `c284cc1` with the preview renderer, verified wrong-meal quest and PC/mobile evidence. UX08-B02 makes the restaurant default and preserves local saves; see [default restaurant](../phases/ux06/RESTAURANT_DEFAULT.md).

- [PR #130](https://github.com/duongtuanvu/lingotrip/pull/130) merged at `3076e45`: restaurant enabled by default and the full Beijing journey passed on PC and 375px. UX08-B03 pilots the [East Gate station platform](../phases/ux08/DONGZHIMEN_PLATFORM.md).

- [PR #131](https://github.com/duongtuanvu/lingotrip/pull/131) merged at `9cde3a2`: Đông Trực Môn preview renders the platform and preserved exits. UX08-B04 makes it the default after offline and travel-chain regression; see [default station](../phases/ux08/DONGZHIMEN_DEFAULT.md).

- [PR #132](https://github.com/duongtuanvu/lingotrip/pull/132) merged at `0a692d3`: Đông Trực Môn platform is default; direct station links, offline and complete Beijing travel verified. UX08-B05 has a tested [airport concourse preview](../phases/ux08/AIRPORT_ARRIVALS.md); the airport stays on the legacy layout by default pending rollout.

- [PR #133](https://github.com/duongtuanvu/lingotrip/pull/133) merged at `9a0e130`: the Beijing airport concourse preview keeps baggage, Express and Taxi links and restores local progress offline. UX08-B06 adds a verified [convenience store preview](../phases/ux08/CONVENIENCE_STORE.md).

- [PR #135](https://github.com/duongtuanvu/lingotrip/pull/135) merged at `35e8e29`: convenience store preview has its own mounted checkout and physical entry. UX08-B07 adds the [London café](../phases/ux08/LONDON_CAFE.md) as a tested preview.

- [PR #136](https://github.com/duongtuanvu/lingotrip/pull/136) merged at `a0af882`: London café preview preserves Sam and the route to the Tube. UX08-B11 adds a tested [London Tube preview](../phases/ux08/LONDON_TUBE_PLATFORM.md); both London maps retain legacy defaults pending separate verification.

- [PR #140](https://github.com/duongtuanvu/lingotrip/pull/140) merged at `6df82d3`: PEK defaults with local save recovery and authored first-day quest verification. [PR #141](https://github.com/duongtuanvu/lingotrip/pull/141) at `f4ab486`: London Tube defaults; save and two-way café journey verified. UX08-B12 adds the [Hutong preview](../phases/ux08/HUTONG_LANE.md) while retaining its legacy default.

- [PR #142](https://github.com/duongtuanvu/lingotrip/pull/142) merged at `749e210`: Hutong preview. UX08-B13 adds [Dongcheng street preview](../phases/ux08/DONGCHENG_STREET.md), preserving all six destinations.

- [PR #143](https://github.com/duongtuanvu/lingotrip/pull/143) merged at `41882c2`: Dongcheng street preview. UX08-B16 adds the [Bắc Hải preview](../phases/ux08/BEIHAI_PARK.md) with a walkable bridge and physical Palace gate.

- [PR #144](https://github.com/duongtuanvu/lingotrip/pull/144) merged at `7fb35fc`: Bắc Hải preview. UX08-B17 [enables Hutong by default](../phases/ux08/HUTONG_DEFAULT.md) with a legacy fallback.

- [PR #145](https://github.com/duongtuanvu/lingotrip/pull/145) merged at `17be07f`: Hutong defaults to the layered lane. UX08-B18 adds the [Palace preview](../phases/ux08/PALACE_COURTYARD.md).

- [PR #146](https://github.com/duongtuanvu/lingotrip/pull/146) merged at `80b896f`: Cố Cung preview with physical return to Bắc Hải. UX08-B15 enables the tested [expanded market by default](../phases/ux08/MARKET_DEFAULT.md).

- [PR #147](https://github.com/duongtuanvu/lingotrip/pull/147) merged at `f49b284`: expanded market defaults. UX08-B19 adds a [tutorial courtyard preview](../phases/ux08/TUTORIAL_COURTYARD.md); existing journey and fallback stay intact.

- [PR #148](https://github.com/duongtuanvu/lingotrip/pull/148) merged at `a7b3b10`: a layered tutorial courtyard preview. UX08-B20 adds the [tutorial station preview](../phases/ux08/TUTORIAL_STATION.md).

- [PR #149](https://github.com/duongtuanvu/lingotrip/pull/149) merged at `fc41a3c`: tutorial station preview and two-way layered tutorial transition. UX08-B21 makes [Dongcheng the default](../phases/ux08/DONGCHENG_STREET.md) while keeping the legacy toggle.

- [PR #150](https://github.com/duongtuanvu/lingotrip/pull/150) merged at `1cd025c`: Dongcheng street defaults, with authored doorway arrival. UX08-B22 enables the [layered Bắc Hải park](../phases/ux08/BEIHAI_DEFAULT.md) by default.

- [PR #151](https://github.com/duongtuanvu/lingotrip/pull/151) merged at `0e5520a`: Bắc Hải layered default and offline canvas. [PR #152](https://github.com/duongtuanvu/lingotrip/pull/152) at `91c7eec` records the reproducible Chromium market performance baseline. UX08-B23 enables the [tutorial courtyard](../phases/ux08/TUTORIAL_COURTYARD_DEFAULT.md) without changing the new-guest airport start.

- [PR #153](https://github.com/duongtuanvu/lingotrip/pull/153) merged at `502269d`: layered tutorial courtyard defaults, with fresh airport start unchanged. UX08-B24 enables the [layered Palace courtyard](../phases/ux08/PALACE_COURTYARD.md) by default.

- [PR #154](https://github.com/duongtuanvu/lingotrip/pull/154) merged at `2e1820f`: the Palace courtyard is the default. UX09-B02 fixes [keyboard focus restoration](../phases/ux09/GAMEPLAY_ACCESSIBILITY.md) and checks direct touch at 320/375px.

- [PR #155](https://github.com/duongtuanvu/lingotrip/pull/155) merged at `50b1f2f`: restored keyboard focus after dialogue. UX08-B25 makes the [Hoa Giấy tutorial station](../phases/ux08/TUTORIAL_STATION_DEFAULT.md) the default while keeping the legacy renderer and fresh airport entry.

- [PR #156](https://github.com/duongtuanvu/lingotrip/pull/156) merged at `04bf552`: all 14 maps now use their tested layered defaults. UX09-B03 adds [six offline cross-map regression cases](../phases/ux09/OFFLINE_DEFAULT_WORLDS.md), without caching API-released lessons.

- [PR #157](https://github.com/duongtuanvu/lingotrip/pull/157) merged at `c1dbce7`: six offline market/Hutong, restaurant and London regression cases. UX09-B04 [aligns Phaser preload with each active renderer](../phases/ux09/LAYERED_PRELOAD.md).

- [PR #158](https://github.com/duongtuanvu/lingotrip/pull/158) merged at `17dcbd8`: avoids legacy background requests in layered play. UX09-B05 adds [plain offline guidance](../phases/ux09/OFFLINE_LEARNING_MESSAGE.md) without storing stale published lessons.

- [PR #162](https://github.com/duongtuanvu/lingotrip/pull/162) merged at `101d880`: WebKit host dependencies documented without a Safari PASS claim. UX09-B08 fixes [mixed PWA update revisions](../phases/ux09/PWA_CACHE_UPDATE.md).

- [PR #164](https://github.com/duongtuanvu/lingotrip/pull/164) merged at `21d8085`: Tôn Mỹ choices fit on narrow touch and desktop. UX09-B06 records [the raw and targeted post-migration regression](../phases/ux09/POST_MIGRATION_REGRESSION.md) and keeps live lesson tests in the Worker suite.

- [PR #166](https://github.com/duongtuanvu/lingotrip/pull/166) merged at `dbef6d6`: repeated scene transitions keep a single canvas; heap trend needs attribution. UX09-B13 places the [primary market conversation action](../phases/ux09/MARKET_CONVERSATION_START.md) above secondary activities.

- UX09-B13 [PR #167](https://github.com/duongtuanvu/lingotrip/pull/167) merged at `2f27168`: market intro action fits 1280, 375, and 320 px; actual Worker/Chromium coverage.
- UX09-B14 [PR #168](https://github.com/duongtuanvu/lingotrip/pull/168) merged at `4d97dca`: [retention attribution](../phases/ux09/SCENE_RETENTION_ATTRIBUTION.md) measured idle, panel and travel; travel-control differential requires follow-up, not a confirmed leak.
- UX09-B16 [PR #169](https://github.com/duongtuanvu/lingotrip/pull/169) merged at `d7f5582`: [offline asset matrix](../phases/ux09/OFFLINE_ASSET_MATRIX.md) passes 14 default/legacy pairs on a fresh build.
- UX09-B17 [PR #170](https://github.com/duongtuanvu/lingotrip/pull/170) merged at `c72ff3b`: [startup budget](../phases/ux09/STARTUP_ASSET_BUDGET.md) records shell and scene separately; 224 units and typecheck pass. Byte count is not real-network speed.
- UX09-B15 [PR #171](https://github.com/duongtuanvu/lingotrip/pull/171) merged at `44606b2`: [mobile rotation](../phases/ux09/MOBILE_ORIENTATION.md) fixes the obscured action strip and conversation start at 812×375; 4 mobile and 2 desktop Worker-backed Chromium cases pass. Physical device and Safari remain unverified.
- UX09-B18 [PR #172](https://github.com/duongtuanvu/lingotrip/pull/172) merged at `4a48115`: [cold and repeat startup](../phases/ux09/COLD_LOAD_BASELINE.md) observed 12 local Chromium visits at desktop and emulated 375 px. This test does not measure production or real-device performance.
- UX09-B19 [PR #173](https://github.com/duongtuanvu/lingotrip/pull/173) merged at `e2a3b4b`: [airport atlas preload](../phases/ux09/AIRPORT_ATLAS_PRELOAD.md) defers two non-airport atlases; build, offline asset matrix and 34 Chromium cases pass. No change to precache.
- UX09-B21 [PR #174](https://github.com/duongtuanvu/lingotrip/pull/174) merged at `36ec12e`: [airport offline regression](../phases/ux09/AIRPORT_OFFLINE_REGRESSION.md) verifies four warm offline itineraries and two first-use controls on Chromium desktop/375px.
- UX09-B22 [PR #175](https://github.com/duongtuanvu/lingotrip/pull/175) merged at `5b447cf`: [WebKit smoke entry point](../phases/ux09/WEBKIT_GAMEPLAY_SMOKE.md) discovers four cases; WebKit gameplay remains unverified.
- UX09-B20 [PR #176](https://github.com/duongtuanvu/lingotrip/pull/176) merged at `9b16d93`: [long desktop memory repeat](../phases/ux09/SCENE_RETENTION_REPEAT.md) completed 39 checkpoints; no confirmed leak and no leak-free claim.
- UX09-B23 [PR #177](https://github.com/duongtuanvu/lingotrip/pull/177) merged at `684e597`: [storage fallback](../phases/ux09/STORAGE_FAILURE_RECOVERY.md) handles blocked/slow IndexedDB, with 25 Node and 12 Chromium checks.
- UX09-B24 [PR #178](https://github.com/duongtuanvu/lingotrip/pull/178) merged at `a3fe276`: [contrast](../phases/ux09/HUD_CONTRAST_REGRESSION.md) fixes off-track color, four local Chromium cases pass.
- UX09-B25 [PR #179](https://github.com/duongtuanvu/lingotrip/pull/179) merged at `e801552`: [measured PWA startup traffic](../phases/ux09/PWA_STARTUP_TRAFFIC.md) across six fresh/controlled pairs; no runtime or cache change.
- UX09-B26 [PR #180](https://github.com/duongtuanvu/lingotrip/pull/180) merged at `da9228e`: [station atlas preload](../phases/ux09/STATION_ATLAS_PRELOAD.md) defers two unused atlases in the layered station, retains legacy and offline behavior.
- UX09-B27: [offline support status](../phases/ux09/OFFLINE_READY_STATUS.md) derives the indicator from the active controller, not a blanket cache guarantee. Ten local Chromium cases pass.
- UX09-B27 [PR #181](https://github.com/duongtuanvu/lingotrip/pull/181) merged at `8669e2b`. UX09-B28 [PR #182](https://github.com/duongtuanvu/lingotrip/pull/182) recorded the [PWA artwork audit](../phases/ux09/PWA_ARTWORK_COMPRESSION.md); no assets or app runtime changed.
- UX09-B29: [full regression on main `8669e2b`](../phases/ux09/FULL_MAIN_REGRESSION.md) passed 233 Node tests and 592 Chromium cases, with six intentional skips. All three D1 migrations applied locally. Safari/WebKit and real-device checks remain unverified.
- UX09-B31: [local Playwright evidence summary](../phases/ux09/PLAYWRIGHT_REGRESSION_SUMMARY.md) verifies both final browser reports without counting discovered cases as passed. Tooling only; not part of the tested B29 runtime.
- UX09-B30 [PR #184](https://github.com/duongtuanvu/lingotrip/pull/184) merged at `3bde37f`: [24 PWA timing experiment arms](../phases/ux09/PWA_REGISTRATION_SCHEDULE_EXPERIMENT.md) completed. Keep current runtime registration because the alternative delayed offline readiness on the 375px profile.
- UX09-B33 [PR #185](https://github.com/duongtuanvu/lingotrip/pull/185) merged at `44e38e6`: a clean install rebuilt the B29 artifact byte-for-byte; the provenance of the original Chromium run is unchanged.
- UX09-B32: [Nearby search and descriptions](../phases/ux09/NEARBY_ACCESSIBLE_RESULTS.md) preserve visible gameplay controls while providing accessible action/role/destination and search result feedback. 245 Node and 14 focused Chromium cases passed, with two existing touch-only desktop exclusions. This is separate from B29's full Chromium run.
- UX09-B32 [PR #186](https://github.com/duongtuanvu/lingotrip/pull/186) merged at `fba3580`. UX09-B34 repeated the static checks on that exact SHA (245 Node passed; typecheck, lint, format, validate, build, offline package and Worker/D1 local passed). The duplicate full Chromium replay was stopped; client output is incomplete and browser Worker did not run. No full browser totals for this SHA.
- UX09-B36 adds a [physical device test card](../phases/ux09/PHYSICAL_DEVICE_ACCEPTANCE.md). Reviewed against the current source; device, VoiceOver and hardware performance results are still unverified.
- UX06-B06: [playable hotel guest room](../phases/ux06/HOTEL_GUEST_ROOM.md) adds a physical lobby door, interactive furniture, Mandarin targets, local save and warm offline return. Local: 33 Node, four new client Chromium, four unchanged lobby Chromium, and two Worker-backed Chromium cases pass. No change to existing journey IDs or release policy. Continue the station boarding gameplay gap without restarting RPG or repeating the full main suite.
- UX06-B07: [real train boarding at Đông Trực Môn](../phases/ux06/DONGZHIMEN_BOARDING.md) adds a stationary vestibule with physical doors, local signage, warm offline reload and return to the correct platform. Tracks remain blocked; airport/street and ticket flows unchanged. 30 Node and six scoped Chromium cases passed. Stays in UX06, not RPG expansion.
- UX07-B02: [spatial minimaps for four interiors](../phases/ux07/SPATIAL_INTERIOR_MINIMAP.md) use the same floor, collision, portal and player geometry as gameplay; original market and legacy fallbacks preserved. Local: 10 Node and eight Chromium cases passed (desktop and 375px emulated touch).
- UX06-B08: [hotel floor chooser](../phases/ux06/HOTEL_FLOOR_CHOOSER.md) connects the real lift directory to the existing walk-to-room path. Local: 12 scoped Node and four Chromium cases passed; legacy directory unchanged.
- UX07-B03: [small in-world dialogues](../phases/ux07/COMPACT_SCENE_DIALOGUE.md) keep the game visible for straightforward hotel and station interactions. Exercises, multi-step conversations and the floor picker retain their original layouts. Local: 11 Node and six Chromium cases passed.
- UX06-B09: [interactive hotel-room bathroom fixtures](../phases/ux06/HOTEL_BATHROOM_FIXTURES.md) are connected to the existing safe walk/door route; 19 Node and two Chromium desktop/375 cases passed. Scoped Vietnamese local clues only; no new published-word totals.
- UX07-B04: [Spatial minimaps for Beijing arrival and indoor routes](../phases/ux07/BEIJING_ARRIVAL_MINIMAPS.md); 10 scoped Node and 6 Chromium cases passed.
- UX07-B05: [Spatial minimaps for Beijing outdoor routes](../phases/ux07/BEIJING_OUTDOOR_MINIMAPS.md); 10 scoped Node and 8 Chromium cases passed.
- UX07-B06: [Spatial minimaps for London and tutorial routes](../phases/ux07/LONDON_TUTORIAL_MINIMAPS.md); 9 scoped Node and 8 Chromium cases passed.
- UX07-B07: [short dialogue on layered maps](../phases/ux07/COMPACT_GEOGRAPHY_DIALOGUE.md) follows the selected renderer rather than a fixed map list. Three Node, eight geography Chromium and six train/HUD Chromium cases passed.
- UX09-B39: [tablet coverage for both orientations](../phases/ux09/TABLET_WORLD.md) verified the actual room entrance, movement, spatial HUD and rotation. Two local Chromium touch cases passed; no physical tablet claim.
- UX09-B40: [WebKit origin-down service-worker checks](../phases/ux09/WEBKIT_OFFLINE_RECOVERY.md) and the existing Chromium offline checks pass (2 + 2). No shipped runtime changes; real iPhone Safari and installed PWA are unverified.
- UX09-B41: [Airport travel smoke](../phases/ux09/WEBKIT_GAMEPLAY_SMOKE.md) passes the physical Airport Express and taxi/reload routes in four WebKit and four paired Chromium cases. Only WebKit test waits changed; actual-device acceptance remains open.
