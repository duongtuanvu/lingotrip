# POLISH07-B02 · Lâm An's packing and storage route

The expanded market now puts Lâm An's work stop next to the packing bench and her rest stop next to storage. She moves between them using the existing deterministic NPC routine; the walk animation, interaction hitbox, pause during a conversation, and tasting reaction are reused. The text describes the corresponding work or location without changing quest logic. No new NPC engine or dynamic AI is used.

Her dialog, NPC ID and legacy route are retained. Older preview routine snapshots do not match the new path signature and restart the attendant at the new work stop; this does not change player, inventory or quest progress. Valid snapshots created on the new route restore with their current activity. The API and default renderer are unchanged.

Actual browser evidence: [375px](evidence/375-service-attendant.jpg) · [desktop](evidence/desktop-service-attendant.jpg). Physical mobile hardware and a new packing animation are outside this batch.

Local PASS: build, lint, format, 162 Node tests and 6 focused Chromium cases. Node coverage checks the full path, non-solid actor, event priority and snapshot restoration.
