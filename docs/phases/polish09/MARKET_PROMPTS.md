# POLISH09-B03 · Short narrow-market labels

In the expanded market only, a narrow canvas shows a compact name over a nearby NPC rather than their full speech. The extra space makes it easier to see and tap neighboring characters and objects. The desktop world label, full spoken line inside dialogue, direct touch and the accessible nearby list stay available. Resizing reevaluates the prompt immediately.

Actual gameplay: [375px](evidence/375-market-prompt.jpg) · [desktop](evidence/desktop-market-prompt.jpg). Local PASS: build, lint, format, 166 Node and 12 Chromium cases. Tests change width in both directions, wait for the camera to settle, then tap the rendered character and verify the complete quest sentence. The first emulated touch run sampled the camera during its resize transition; the stabilized repeat passed. No physical-device claims.
