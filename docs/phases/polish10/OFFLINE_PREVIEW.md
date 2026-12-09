# POLISH10-B03 · Actual offline boundary

A Chromium browser opens the real published fruit vocabulary from the local Worker, warms the PWA cache, reloads with an active service worker, then loses the network and reloads again. The polished market, original fruit-stall art, live minimap and local lost-bag dialogue still work from the cache. The released word is deliberately not served from a stale response, even after it was read earlier. The shelf now tells the learner that a connection is required for the word card instead of implying there is no learning content there.

The change is UI wording in that preview scenario only. It does not change the release endpoint, revocation behavior, offline cache, saves or other maps. [Desktop evidence](evidence/desktop-market-offline.jpg) · [375px evidence](evidence/375-market-offline.jpg). Mobile is emulated.

The complete Worker-browser sweep on the earlier acceptance baseline passed 126/126, and all 166 Node tests pass. This does not turn the earlier 250-case frontend baseline (244 pass, five failures rechecked after the fixes, and one intentional skip) into a full clean rerun of the latest candidate.

Final candidate PASS: production build, lint, format, 166 Node and four real-local-Worker Chromium cases covering online vocabulary and the offline reload boundary on desktop and 375px. WebKit remains unverified: the expected browser is not installed, and the available older binary failed to start due to missing system libraries. Physical iPhone is not emulated by those Chromium results.
