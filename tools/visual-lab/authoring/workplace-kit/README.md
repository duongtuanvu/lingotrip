# D03 · Commercial café + workplace asset kit

Independent original alpha sprites in the Premium Modern Chibi B material
family. No copied brand marks, illegible labels, external asset generation,
gameplay changes or runtime callbacks. These assets are input for a future
Store & Café or Workplace room; pictures do not prove those rooms exist.

| Piece | Reference model ground footprint (m) | Height (m) | Placement |
| --- | --- | --- | --- |
| Service counter | 2.09 × 0.839 | 1.044 | Oak slats, distinct stone top, toe kick and the employee side; separate queue and staff path. |
| Espresso machine | 0.674 × 0.457 | 0.620 | Dual metal group heads, cups, steam wand and grooved drip tray. Lift whole sprite to counter-top Z. |
| Round bistro table | 0.804 × 0.804 | 0.739 | Standalone top, post and weighted foot. |
| Bistro chair | 0.503 × 0.491 | 0.830 | Standalone upholstered chair; front faces local −Y, rotate/rerender for alternate orientations. |
| Two-seat sample | 1.91 × 0.850 | 0.830 | Fixed table with two inward-facing chairs for comparison only. Use independent objects for multiple approaches and occlusion. |
| Standing desk | 1.58 × 0.767 | 1.118 | Separate raised desktop with leveling/telescoping legs, frame and keypad. |
| Laptop | 0.447 × 0.370 | 0.326 | Hinged screen, keyboard and touchpad. Place as separate object on desk-top Z. |
| Warehouse rack | 1.145 × 0.560 | 1.836 | Four independent steel-backed shelves; no false wall behind it. Keep aisle and stock collision separate. |
| Parcel + coffee stock | 0.720 × 0.357 | 0.456 | Cardboard inventory and coffee pouch with unlettered labels. Stamp/picking interaction is not built into the image. |

Unlike the earlier artistic 39°/28° samples, this kit matches the **Lab ground**
at 30° elevation, 45° azimuth. A unit model-X edge has a measured screen slope
+0.5 and model −Y edge faces down-left, corresponding to Lab footprint axes.
The geometric ground origin is projected and verified per sprite; every
canvas is 304×352, but orthographic framing scales differ. If a model metre is
a Lab world unit, the scale at the unzoomed Phaser reference projection is
`(32 × sqrt(2) × camOrthoScale)/352`, preserving relative dimensions.
Convert metres to the scene's actual unit scale if necessary. To lift a
tabletop object, move its projected ground anchor upward by the projected
height at that scene scale; its transparent atlas does not encode host prop
height, shadows or collision.

The source is original Blender 4.3.2 procedural art, CPU Cycles 40 samples,
fixed orthographic camera per asset and matching B lights. Pillow validates
dimensions, byte-exact packed alpha, uncropped assets and measures actual
WebP bytes. Use the metadata and contact sheet as pipeline QA only, not
browser FPS, user approval or gameplay verification.

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-workplace-kit.py
python pack-workplace-kit.py
```
