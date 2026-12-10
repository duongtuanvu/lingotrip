# E3 · Beijing guest room Cartoon

Only the **hotel guest room** changes, with `?visual-style=cartoon`. No query keeps the existing layered guest room unchanged. Access the room using the existing west lobby door; the same URL follows back to the lobby. This batch does not import lobby art.

The amber limestone, sage wall and soft window light create a quiet bedroom without replacing the world with scenery. The fluted wardrobe has distinct brass pulls, the low modern bed has separate pillows and a paprika runner, and a freestanding linen-shade floor lamp reads at mobile scale. These are three original Blender WebP cutouts (54808 bytes total), with camera projection and ground pivots measured before cropping. The Phaser scene retains its original camera, positions, foot shadows, hit surfaces, learner prompts, and wall layers. Collision footprints, learning IDs, door transitions, stock and profile storage are unchanged. Missing textures fall back individually.

## Rebuild

```sh
blender -b -t 3 -P tools/visual-lab/authoring/guest-room-cartoon/render.py -- \
  --base tools/visual-lab/authoring/render-trial.py --out /tmp/guest-room-renders
python tools/visual-lab/authoring/guest-room-cartoon/pack.py --renders /tmp/guest-room-renders
```

The packer generates `guest-room-cartoon-atlas.ts`. Original models use the project's fixed 31 × 22 basis. No runtime external dependency or LLM.

## Local verification

Vite build (including TypeScript, language schema and offline package generation), Prettier, scoped ESLint, and two Node tests passed. Chromium desktop and 375px touch each passed the existing lobby door, room entry, local bed learning interaction, reload with stable save position, original mode with zero Cartoon requests, and exit with the same learner name, wallet and visited learning target. Browser used local language fallback; Worker/D1 and physical devices were not tested.
