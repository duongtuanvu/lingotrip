# UX08-B20 · Nhà ga Hoa Giấy (layered preview)

- Open the existing tutorial station with `?tutorialStation=layered`; URLs without the explicit flag retain the perspective renderer. Dongzhimen's separate selector is unchanged.
- Distinct service zone, waiting-room entrance and benches, track edge, and clear passenger aisle between the courtyard exit and Beijing departure. All furniture surfaces, floor shadows, footprints and door parts use the same world projection. The timetable and train information are signs because that is their authored learning subject; the ticket window and waiting-room entrance are physical assets.
- All original station entity IDs and linked content are preserved, including Anh Minh, every learning point and both exits. Old decorative IDs are reused for the platform, boundary rail, lamp and planter. New benches do not change profiles. The courtyard entrance lands inside the public concourse, not against a collider. Out-of-bounds saves still fail validation; a blocked finite in-bounds position is recovered to the connected floor. No API, sync, save-schema or PWA change.
- Model checks: original entities unaffected, all interaction positions reachable, fixture collision, opt-in isolation, old/local save recovery and safe entrance.
- Evidence: [desktop](evidence/desktop-tutorial-station.jpg) and [375px Chromium emulation](evidence/375-tutorial-station.jpg), from gameplay at the real counter aisle. Physical mobile hardware, production and performance are not verified.

Verified at `a7b3b10`: build/typecheck, lint and 202 units passed. Eight integrated Chromium cases passed on desktop and 375px, including a direct physical round trip when both layered tutorial previews are enabled. Physical-device and production testing remain unverified.

Both separate Chromium Worker/D1 learning cases also passed: 火车 maintains its recorded audio control; 售票处 keeps the existing browser TTS fallback. Test validates controls and content, not audio audibility.
