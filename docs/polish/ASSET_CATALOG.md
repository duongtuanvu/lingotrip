# Market asset catalog · planned

| Collection | First components | State |
| --- | --- | --- |
| Vendors | Awning, stall frame, counter, fabric, work apron | Planned modular replacements |
| Produce | Timber crates, apples, leafy greens, price cards | Planned modular replacements |
| Equipment | Scale, paper bag holder, payment surface | Planned modular replacements |
| Neighborhood | Gray brick frontage, real door, sign, lantern, street tree, paving | Planned modular replacements |
| Characters | Existing male/female identity, recognizable merchant; rebuilt directional poses later | Existing reference; new rig not implemented |

## First sample integrated in Phaser

- `market-produce-display-v1`: original development-generated wood display with apples, leafy greens and wicker. Alpha WebP 256 × 256, 24,392 bytes. Existing entity `produce1`; drawn 88 px high, origin (0.52, 0.80), depth and target collision from its existing market footprint; no direct target on this decorative fixture. Project-owned generated artwork, no third-party stock or game assets. The neighboring interactable crates still use legacy textures and will be replaced separately to preserve their learning identities. Only the expanded opt-in preview uses this asset.
- `market-fruit-crate-raster-v1`: bananas, grapes, oranges. `market-vegetable-crate-raster-v1`: tomatoes, potatoes, carrots. Separate alpha WebP assets (192 px maximum dimension, 48 px display height) from an original two-position development sheet. Both attach to existing world geometry and use the existing learning interaction. Default map retains its old sprites.
- `market-greens-shelf-raster-v1` (aubergine, spinach, napa), `market-dry-goods-raster-v1` (rice sack, salt jar, sugar package), and `market-aromatics-raster-v1` (garlic, ginger, scallion) are distinct 192 px maximum dimension alpha WebP surfaces. The two white pantry products remain distinguishable by their existing authored lesson labels, not by color alone. The image does not contain Chinese text, and no vocabulary IDs or question content were changed.
- `market-seasonal-fruit-raster-v1`: pears, mangoes, strawberries; the sixth existing learning shelf. `market-market-scale-raster-v1`: metal pan, digital face, compact sage counter. `market-packing-station-raster-v1`: packing desk, kraft bags, open box and tape. Transparent WebP sprites are localized by the same existing UI labels and use their original entity IDs and interaction anchors.
- POLISH03-B05: `market-produce-canopy-raster-v1` is the teal awning and timber/gray-tile roof over the second produce area. `market-storage-pallet-raster-v1` is a shared low cargo pallet used by both storage bays, keeping the service aisle visible. `market-fruit-sample-raster-v1` is the recognizable tasting table with sliced fruit. These original alpha WebPs replace only preview assets; they do not create new vocabulary IDs or alter the older layout.
- POLISH04-B02: original planters, utility bicycle and delivery cart on separate non-learning entity IDs. Low fixtures follow apron dimensions; the previously valid market aisle, pantry approach and Hutong portal are preserved. The authored wooden produce sign displays `蔬果区` (khu rau quả). Its three fixed outlines use Noto Sans CJK SC Bold (Noto CJK, Google, SIL OFL 1.1; see [upstream license](https://github.com/notofonts/noto-cjk/blob/main/Sans/LICENSE)); no font is fetched at runtime. The same existing Vietnamese learning dialogue remains accessible.
- POLISH07-B01: `market-fruit-vendor-v1` is Tôn Mỹ's original production-preview WebP (111 × 344, 15,000 bytes, alpha), drawn at 86 px with foot origin (0.50, 0.988). Use only in the expanded market; her `sun` ID and previous art remain available for the old map and a missing-asset fallback.
