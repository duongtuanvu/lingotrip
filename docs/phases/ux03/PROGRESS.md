# UX03-B01 — Market asset registry and props

- Base: `cf89d48753c8a081c4a23aecc132b9cd610ad37a`; branch: `feature/ux03-world-assets`.
- Scope: opt-in market only (`/?layered=market`). Keeps existing entity IDs, quest references, and authoritative geometry.
- Four original SVG assets: market entrance, packing table, seasonal crate, and aromatics stand. Registry differentiates product displays, equipment, signs, and decorative art; records source, render height, foot-point/contact and interaction role. Existing artwork remains for non-replaced assets. No third-party art was added.
- Actual mobile regression: a tap on a visible produce crate previously opened a nearby NPC because its enlarged tap halo overlapped the crate. Fixed in the layered renderer; the actual NPC badge remains selectable. Added unit and browser tests.
- Playwright Chromium actual gameplay: [desktop entrance/aisles](evidence/desktop-start.jpg), [375px emulated at the other aisle](evidence/375-other-aisle.jpg). Neither image is a mockup. Physical mobile and production are not verified.
- Remaining: richer NPC clothing and additional location-specific assets; no UX05 acceptance or general map conversion.
- Local verification: typecheck, lint, format, content validation, production build, 133 unit tests, 4 focused browser checks, 100 full browser tests, 124 Worker browser tests, and integration with local D1 all passed. GitHub Actions was not used because of the known billing limit. No production deployment was triggered manually.
