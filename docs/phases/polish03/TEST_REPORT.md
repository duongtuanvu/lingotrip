# POLISH03-B01 · First produce display

The real opt-in map loads the alpha WebP and uses the same collision ID and navigation footprint as before. The new silhouette is checked in front of and behind the traveler via Phaser draw depth. A deliberate asset 404 leaves old stall art, and the 15 × 12 preview does not select the new texture. No Worker/D1 changes. No iPhone hardware verification and no claim that the rest of the market meets visual acceptance.

Browser screen captures (actual game): [desktop](evidence/desktop-stall.jpg) · [375px](evidence/375-stall.jpg). The new material and weight are an improvement; the nearby legacy crate and distant blank streetscape still visibly mismatch the new asset. This is an asset-by-asset integration, not a completed market.

Local PASS: build, lint, formatting and 149 Node cases. The focused browser run passed 27 of 28 initially; the 404 injection was masked by the installed offline cache on reload. Disable the service worker only in the targeted network-mock fixture (do not disable the application service worker). All four corrected new Playwright cases passed on replay. The 24 related cases for the layout and previous market passed unchanged.
