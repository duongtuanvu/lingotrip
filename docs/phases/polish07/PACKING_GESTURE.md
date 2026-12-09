# POLISH07-B03 · Paper-bag preparation

Lâm An now visibly opens a paper bag when working beside the packing station in the expanded market. The existing deterministic work-window clock selects four original poses and holds the last until it is time to walk. The scene draws a new frame only when the pose changes. The greeting, walking, tasting, pause and dialogue paths remain higher-priority or separate activities. No reward, inventory, save revision or gameplay dependency is introduced.

Reduced-motion mode and failed art loading retain the prior still pose during work. Other maps and the default renderer do not load the work atlas in their scene. The original asset is prepackaged; no AI runtime calls.

Actual browser evidence: [375px](evidence/375-market-packing.jpg) · [desktop](evidence/desktop-market-packing.jpg). Physical-device performance remains unverified.

Local PASS: build, lint, format, 163 Node tests and 12 Chromium market cases. Browser evidence covers two emulated form factors, packing frame progression, unchanged map coordinates while working, walking afterwards, reduced motion, and an HTTP 404.
