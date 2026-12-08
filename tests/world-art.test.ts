import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { worldArtUrl } from "../apps/web/src/world-art.ts";
import { worlds } from "../packages/core/content.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";

test("every active map has its own small local illustration", async () => {
  const paths = new Set<string>();
  for (const world of worlds) {
    const url = worldArtUrl(world.id);
    assert.ok(url, world.id);
    paths.add(url);
    const art = await readFile(
      new URL("../apps/web/public" + url, import.meta.url),
    );
    assert.equal(art.toString("ascii", 8, 12), "WEBP", url);
    assert.ok(art.byteLength < 250 * 1024, url);
  }
  assert.equal(paths.size, 12);
});

test("new travelers start as chibi; existing wardrobe IDs retain their choice", () => {
  assert.equal(fresh().avatar, "traveler-female");
  for (const avatar of ["player", "player-moss", "player-dusk"] as const)
    assert.equal(readProfile({ ...fresh(), avatar })?.avatar, avatar);
});
