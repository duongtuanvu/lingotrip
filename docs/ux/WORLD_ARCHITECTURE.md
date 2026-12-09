# World Architecture
Keep world X/Y in existing logical units; a prop is defined by a ground contact/footprint, not pixel position. Preserve the `World` and `Entity` IDs and refer to art by a registry key. Maintain authoritative entity/quest/inventory/event state in existing domain layers. Renderer inputs are world data plus a view of live entities; rendering never awards quest steps.

Phase-in:
1. A renderer selection boundary picks legacy or layered. Project/unproject use the same basis and invertible transform independent of camera. Project a local foot point and sort depth by it; separate floor, shared subject/occluder depth, foreground, atmosphere, and world UI. Browser scene owns render objects and tears them down on exit.
2. Geometry describes ground, blocked footprints and interaction approaches separately. A prop occupies the same physical region visually and in collision. Use existing grid routing where valid, then enhance footprint/path checks. Portal approach is a real entrance anchor. Runtime obstacles join existing registry, not another save.
3. Camera follows both axes with interpolation and viewport-aware clamp; reduced motion removes easing. Explicit test that looking behind a stall does not move it or change logical collisions.
