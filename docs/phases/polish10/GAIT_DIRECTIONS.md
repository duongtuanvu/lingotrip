# POLISH10-B02 · Eight-direction movement evidence

Four real Chromium browser cases, covering both travelers at desktop and 375px, complete 32 movement legs. Each uses mouse or emulated touch at the projected world position, observes the actual matching frame family during travel, verifies arrival within 0.12 world units and checks that the player returns to idle. Horizontal and dedicated diagonal legs observed seven or eight distinct frames; the straight front and rear rows observed four. The same scene remains active throughout each tour.

Raw [frame-family log](evidence/gait-directions.jsonl). Run with `LINGOTRIP_GAIT_EVIDENCE=1 npm run test:e2e -- tests/e2e/polish10-market-gait.spec.ts`. The regular local build, lint, formatter and 166 Node tests pass. This evidence verifies direction, frame changes, reachability and stop behavior, not anatomical sole contact, visual polish as a whole, or performance on a physical phone. No gameplay code changes in this batch.
