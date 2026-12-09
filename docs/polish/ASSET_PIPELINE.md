# Asset pipeline · authoring contract

Keep original authoring material independent of runtime. Separate ground, walls, roof/eaves, interactable props and figures into reusable, consistently projected assets. Include a transparent sprite verification preview at nominal 1× and minimum mobile zoom before packing. Convert to WebP, preserve alpha and use an edge-extruded atlas when clustering assets; measure size before and after. Do not introduce a runtime request to any generation API.

For each candidate, save original authorship/license, projection class, source size, target draw size, pivot, y-depth anchor, local collision footprint, interaction area, orientation, variant and offline bundle membership. A concept board does not enter the runtime asset registry.

## First production-path pilot

Blender 4.3.2 exists on the Cloud Computer; Workbench successfully rendered a 128 × 128 transparent orthographic smoke frame from a 45° yaw and about 45° elevation. This verifies the offline tooling only, not a finished Blender rig or environment. For this asset pilot we chose an original development-generated cutout because a real detailed reference already exists. The offline conversion preserves alpha and compresses the square to 256 px. Runtime is a static Phaser WebP; no external graphics/API dependency. Mesh-based render templates remain useful later for consistency across angles and materials.
