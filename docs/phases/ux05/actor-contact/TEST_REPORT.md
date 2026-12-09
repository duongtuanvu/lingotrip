# Grounding the market characters

Keep the existing modern chibi designs, clothing, walking atlases and gameplay. Fix the visual contact, not the navigation: derive the low opaque shoe bands of the current frame, set its vertical pivot at the lowest sole and draw a short reusable shadow at each supporting shoe. A lifted shoe outside the floor band does not get a contact shadow. Mirrored frames mirror the shadow coordinates. The softer body shadow remains, with reduced prominence.

The player (male and female), fruit seller, Tiểu Hà and Lâm An use the contact pass in the market lighting preview. For unreadable frames or other maps, retain the existing ambient shadow and pose. Frame analysis is cached; the two shoe shadow sprites are reused. There are no new image assets or requests, and no changes to NPC schedules, hit target IDs, quests, saves or routes.

- Updated preview: `/?layered=market&marketLayout=polish&marketLight=aisle`
- Add `&marketActor=previous` for the same lighting/props with the original character treatment.
- Add `&walkLab=side` in both modes when comparing directional poses.

Local verification covers both avatars on desktop and 375px emulated mobile, rest and movement after click/tap, earlier market shadow tracking and the lost-bag quest with a reload and one reward. Test fixtures are local, not actual iPhone or WebKit evidence. Keep the preview opt-in.

Commands used: `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm exec -- playwright test tests/e2e/market-actor-contact.spec.ts tests/e2e/polish08-market-contact.spec.ts tests/e2e/polish10-market-acceptance.spec.ts`. No new frame-time claims for the character pass.
