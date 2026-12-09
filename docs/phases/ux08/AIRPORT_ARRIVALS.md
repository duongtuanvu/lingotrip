# UX08-B05 · Beijing Capital Airport arrival concourse

Opt in with `/?airport=layered` and visit `pek-arrivals`. This is a game adaptation, not an exact PEK terminal plan. The front entrances keep the transit pathways for Airport Express to Dongzhimen and taxi to Dongcheng. The central aisle separates the check-in and information area from baggage reclaim, trolley bays, and the waiting area. The two projected conveyor belts, steel counters, seating, and glazing are in-game geometry. Their silhouettes and floor contact share the same projection as the tile grid; major fixtures have collision footprints.

The 25 existing entity IDs (including Lý Mai, Trương Ninh and Lưu Dương), labels, dialogue and mission keys, starting point and portal IDs/destinations are preserved. The two portals retain open thresholds. The added terminal fixtures are decorative only. The perspective airport still loads without `airport=layered`. No rollout, production database or dependency changes.

Browser captures from the local game: [concourse at desktop width](evidence/pek-layered-desktop-concourse.jpg), [Airport Express approach at 375px](evidence/pek-layered-mobile-express.jpg). The mobile screenshot is Chromium emulation, not a physical device.

Integrated local verification: build/typecheck, lint, 182 unit and 8 Chromium desktop/375px cases passed with Worker/D1: baggage lesson, Airport Express, Taxi, offline restore of an airport-only point, and unchanged default perspective. Physical mobile and WebKit remain unverified.

## UX08-B08 · make the concourse the default

The layered PEK concourse now opens without a query flag. The original `?airport=layered` preview link remains valid. Add `?airport=legacy` to open the prior airport presentation for comparison. No quest, worker, remote profile, or database schema changes.

Browser-local recovery checks the default geometry for this airport. A position in the former check-in footprint that is now empty floor is retained, including after an offline reload. An old save behind a newly placed counter recovers to a nearby walkable position; name, wallet, travel kit and encountered learning points do not change. Explicit legacy mode validates against its original layout instead.

Fresh default-mode gameplay evidence: [desktop concourse](evidence/pek-default-desktop-concourse.jpg) and [375px Airport Express entrance](evidence/pek-default-mobile-express.jpg).

Default-rollout evidence: build/typecheck, lint, content validation, 186 unit, 26 Chromium cases on PC/375px, and four Worker-backed authored airport dialogue/first-day quest cases passed in the rollout worktree. Latest-main integration then passed six Chromium cases across PC/375px for the full ten-area route with default convenience, old airport saves, and offline saves. No real phone or production deployment tested.
