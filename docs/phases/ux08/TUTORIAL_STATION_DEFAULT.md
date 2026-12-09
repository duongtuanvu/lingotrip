# UX08-B25 · Default tutorial station

Nhà ga Hoa Giấy now opens in its existing layered renderer, without a feature flag. Old `?tutorialStation=layered` links still work. Add `?tutorialStation=legacy` to restore the previous perspective station. New guests still begin at the Beijing airport.

The [tutorial concourse](TUTORIAL_STATION.md), all authored identities and lessons, station departure gate and courtyard doorway are unchanged. An old walkable coordinate remains valid. A local coordinate only valid in the layered map falls back to the original station spawn when explicitly using the old renderer. The courtyard uses its own renderer setting and existing landing, including the mixed-mode links. Leaving through the authored Beijing gate restores the original PEK arrival position.

Once the shell and art have been cached, an offline reload renders the station and restores the saved world position. The ticket-counter Worker test requests existing Mandarin content from the off-anchor physical interaction and checks that the recorded asset loads and the Mandarin utterance is sent to a test local SpeechSynthesis voice; real OS voice audibility is not verified. No new text, grading logic, providers, database or production settings are introduced.

## Evidence

- [Desktop concourse](evidence/desktop-tutorial-station-default.jpg) · [375 px concourse](evidence/375-tutorial-station-default.jpg)
- [Desktop offline restore](evidence/desktop-tutorial-station-default-offline.jpg) · [375 px offline restore](evidence/375-tutorial-station-default-offline.jpg)
- Safari, real mobile hardware, and production are not verified.

## Verification

The station branch passed build/typecheck, lint, 203 units, Wrangler dry-run and local Worker health; all 20 distinct Chromium cases were covered by a broad run with 19 initially passed and the focused 2/2 offline rerun. The original mobile tap landed at 5.49,5.01 rather than the nominal projected 5.50,5.00. The final test verifies arrival near the selected floor tile, then compares the exact stored position before and after offline reload with the same canvas renderer. No app logic changed.

Latest local integration with the accessibility fix at `50b1f2f`: build/typecheck, lint, 203 unit tests, and 8/8 Chromium on desktop/375 px with real Worker/D1. Coverage includes the physical tutorial round trip, offline station canvas, actual Mandarin content and audio controls, and focus after closing an airport dialogue.
