import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import {
  marketContactPatch,
  marketGroundProfile,
  marketGroundProfiles,
} from "../apps/web/src/market-ground-contact.ts";
import { marketArtForEntity } from "../apps/web/src/world-art-registry.ts";

test("authored floor contacts stay matched to the cutout asset, not its fallback", () => {
  for (const [id, profile] of Object.entries(marketGroundProfiles)) {
    equal(marketArtForEntity(id, true)?.texture, profile.texture);
    equal(marketGroundProfile(id, profile.texture), profile);
    equal(marketGroundProfile(id, "missing"), undefined);
    ok(profile.feet.length > 0);
    ok(profile.feet.every(([x, y]) => x > 0 && x < 1 && y > 0.5 && y < 1));
  }
  equal(marketGroundProfile("__proto__", "missing"), undefined);
});

test("contact points scale exactly with the sprite at a fixed world pivot", () => {
  const art = marketGroundProfiles["produce-sign"];
  const at = { x: 120, y: 360 };
  const size = { width: 70, height: 65 };
  const bone = marketContactPatch(at, size.width, size.height, art);
  equal(bone.points.length, 1);
  deepEqual(bone.points[0], {
    x: at.x,
    y: at.y + (0.936 - 0.94) * size.height,
  });
  const crate = marketContactPatch(
    at,
    40,
    48,
    marketGroundProfiles["fruit-crate"],
  );
  const enlarged = marketContactPatch(
    at,
    80,
    96,
    marketGroundProfiles["fruit-crate"],
  );
  for (const [i, p] of crate.points.entries()) {
    ok(Math.abs(enlarged.points[i].x - at.x - 2 * (p.x - at.x)) < 1e-9);
    ok(Math.abs(enlarged.points[i].y - at.y - 2 * (p.y - at.y)) < 1e-9);
  }
});
