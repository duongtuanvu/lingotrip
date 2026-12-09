# POLISH09-B01 · Compact vendor conversation

Tôn Mỹ's expanded-market conversation now sits at the bottom of the screen. The world remains visible through an unblurred backdrop. Her portrait and close control remain visible while choices scroll, and successive active turns receive focus below the sticky header. The mobile dock leaves room for the safe area. The native dialog still pauses gameplay and restores focus; the nearby-interaction list and standard legacy dialogs remain available.

Actual gameplay: [375px](evidence/375-vendor-dock.jpg) · [desktop](evidence/desktop-vendor-dock.jpg). Local PASS: build, lint, format, 166 Node and 10 Chromium cases. The browser test completes the original two-apple conversation, verifies the visible close control after scrolling, restores focus on close, and checks the older layout is unchanged. Mobile is emulated, not a claimed physical-device test.
