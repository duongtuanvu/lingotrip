# UX08-B05 · Beijing Capital Airport arrival concourse

Opt in with `/?airport=layered` and visit `pek-arrivals`. This is a game adaptation, not an exact PEK terminal plan. The front entrances keep the transit pathways for Airport Express to Dongzhimen and taxi to Dongcheng. The central aisle separates the check-in and information area from baggage reclaim, trolley bays, and the waiting area. The two projected conveyor belts, steel counters, seating, and glazing are in-game geometry. Their silhouettes and floor contact share the same projection as the tile grid; major fixtures have collision footprints.

The 25 existing entity IDs (including Lý Mai, Trương Ninh and Lưu Dương), labels, dialogue and mission keys, starting point and portal IDs/destinations are preserved. The two portals retain open thresholds. The added terminal fixtures are decorative only. The perspective airport still loads without `airport=layered`. No rollout, production database or dependency changes.

Browser captures from the local game: [concourse at desktop width](evidence/pek-layered-desktop-concourse.jpg), [Airport Express approach at 375px](evidence/pek-layered-mobile-express.jpg). The mobile screenshot is Chromium emulation, not a physical device.

Integrated local verification: build/typecheck, lint, 182 unit and 8 Chromium desktop/375px cases passed with Worker/D1: baggage lesson, Airport Express, Taxi, offline restore of an airport-only point, and unchanged default perspective. Physical mobile and WebKit remain unverified.
