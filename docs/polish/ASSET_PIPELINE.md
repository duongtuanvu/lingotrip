# Asset pipeline · authoring contract

Keep original authoring material independent of runtime. Separate ground, walls, roof/eaves, interactable props and figures into reusable, consistently projected assets. Include a transparent sprite verification preview at nominal 1× and minimum mobile zoom before packing. Convert to WebP, preserve alpha and use an edge-extruded atlas when clustering assets; measure size before and after. Do not introduce a runtime request to any generation API.

For each candidate, save original authorship/license, projection class, source size, target draw size, pivot, y-depth anchor, local collision footprint, interaction area, orientation, variant and offline bundle membership. A concept board does not enter the runtime asset registry.
