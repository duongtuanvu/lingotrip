# Isolated D04 handset preview from #235

Open the Visual Lab with `?phone-study=1`, choose **Premium** and **Văn phòng logistics**, then use **Quanh đây → Mở điện thoại mẫu**. Once reading, the same menu exposes **Đóng điện thoại mẫu**. Other styles and rooms retain the old controls and do not fetch phone images. It is an animation-only Lab experiment: no phone OS access, data, API, messages, actual device communications, or persistence.

The scene draws separate actor, slate handset and near grip/fingers layers with the same original world reference. Actor and virtual feet remain planted and phone floats only as held by the hand. The app pauses ordinary movement, desk and parcel commands while reading; it accepts none of those steps mid-action. Closing restores the original actor at the identical world point. Under reduced motion the user sees a static reading pose and returns to idle without a sequence. Scene shutdown disposes the layers/UI, which the browser tests exercise through room re-entry. Query/lazy pack adds 35,008 bytes only in the intended preview and leaves all existing packs unchanged.

## Exact selected file list
- `main.ts` adapter
- `phone-preview.ts`, `phone-study.ts`
- `packs/phone-study/{manifest.json,validated.json,textures/{study-phone-actor.webp,study-phone-prop.webp,study-phone-grip.webp}}`
- `authoring/phone/phone-action-metadata.json` (runtime timing), `phone-study.unit.test.ts`, `phone-study.spec.ts`, `playwright.phone.config.ts`
- Optional documents/proof from `authoring/phone/`: this report, `README.md`, `browser-phone-comparison.jpg`, `phone-action-contact.jpg`, browser logs. Don't import the full isolated checkout.

## Verified
- TypeScript, Vite build, scoped node coverage and exact pack validation: Node 9/9 (authored pose timing, floor anchor, local asset pack checks).
- Four focused Playwright Chromium 1024 desktop + actual automation taps under mobile 375 emulation pass (21.0s). Ordered visual poses, unchanged coordinate, no simultaneous desk/parcel, successful desk action after close, static reduced motion, room re-entry cleanup, 3 lazy local images and zero storage.
- `browser-phone-comparison.jpg`: both displayed renders from actual browser screenshots. Mobile panel removes empty canvas whitespace for composition; raw mobile/desktop available under `test-results/phone-study`. The handset reads as a small slate shape at full viewport, not a readable interface; this is intentional and does not assert any more detailed on-device graphics test.
- Physical mobile, non-Chromium browser, arbitrary positions near environmental foreground occluders, continuous limb movement and real-device accessibility unverified. No Gate approval, no shared checkout, GitHub or production writes.

Preservation: original `playwright.config.ts` at :4294, filter `(desk-action|parcel-study|npc-dock)\.spec\.ts`: 12/12 pass across desktop and 375, keeping original NPC training, full desk/reduced motion, parcel carry/return, and style-switch collision guard. Raw log `phone-preservation.log`. Frozen adapter without GitHub writes.
