import assert from "node:assert/strict";
import test from "node:test";
import {
  marketContactLight,
  marketPropContact,
} from "../apps/web/src/market-lighting.ts";

test("market contact shadows share a warm texture and stay close to their ground anchors", () => {
  assert.equal(marketContactLight.texture, "market-warm-contact-shadow");
  assert.equal(marketContactLight.player.dx, marketContactLight.npc.dx);
  assert.equal(marketContactLight.player.dy, marketContactLight.npc.dy);
  assert.equal(marketPropContact(200, 40).width, 40);
  assert.equal(marketPropContact(100, 200).width, 92);
  assert.equal(marketPropContact(200, 200).height, 27);
  assert.equal(marketPropContact(28, 12).height, 10);
});
