import { strict as assert } from "node:assert";
import { test } from "node:test";
import { stationTrainCartoonAssets } from "../apps/web/src/station-train-cartoon-assets.ts";
import {
  stationTrainFurniture,
  stationTrainIds,
  usesTrainVestibuleCartoon,
} from "../apps/web/src/station-train-vestibule.ts";

test("train art stays inside the vestibule and original remains an override", () => {
  const room = stationTrainIds.room;
  assert(usesTrainVestibuleCartoon(room, ""));
  assert(!usesTrainVestibuleCartoon(room, "?visual-style=classic"));
  assert(usesTrainVestibuleCartoon(room, "?visual-style=cartoon"));
  assert(usesTrainVestibuleCartoon(room, "?trainArt=cartoon"));
  assert(
    !usesTrainVestibuleCartoon(room, "?visual-style=cartoon&trainArt=original"),
  );
  assert(
    !usesTrainVestibuleCartoon(
      stationTrainIds.platform,
      "?visual-style=cartoon",
    ),
  );
});

test("cab seat, gate, frame and transfer sign keep the original footprint", () => {
  for (const [id, art] of Object.entries(stationTrainCartoonAssets)) {
    assert.deepEqual(stationTrainFurniture.size(id), {
      halfX: art.w / 2,
      halfY: art.d / 2,
    });
    assert(art.parts.some(({ z }) => z === 0));
  }
});
