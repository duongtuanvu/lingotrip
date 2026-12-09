# UX08-B12 · Hutong walkable lane

Open `/?hutong=layered` and enter Ngõ Hutong to try the new lane. The old perspective scene is still the default.

The preview builds the alley from paved surfaces, a cross-lane and side courts, layered brick façades and contemporary shopfront details. Learning targets are architectural objects and small outdoor displays: a real number panel and doorbell, a courtyard sign, potted plants and scale models. Trần Tú remains the authored resident. Three original links retain their existing IDs and destinations: Đông Thành, nhà hàng, and the local market. The restaurant door is built into the same projected frontage; the legacy scene keeps its existing door asset; exits from that interior land immediately outside the new frontage. The other two portals are a real lane mouth and a market awning. No new café destination is invented; authored café discussion is unchanged.

Original world definitions, lessons, dialogue, quests, and save schemas remain unchanged. A local-only position is retained on preview reload and falls back safely if the legacy renderer cannot use it.

## Verification

- Unit test checks all 17 authored interaction targets and existing portal destinations, walkable arrival points, solid buildings and fixtures, and local save compatibility.
- Browser evidence: [desktop lane](evidence/desktop-hutong-lane.jpg) · [375 px lane](evidence/375-hutong-lane.jpg).
- Physical mobile hardware, Safari and production deployment are not verified.

Integrated with the default PEK and London Tube updates on latest main: build/typecheck, lint, 189 unit tests, and four Chromium cases passed through real local Worker/D1. The preview was tested on PC and 375px, including Trần Tú and the restaurant return threshold.
