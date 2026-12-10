import { strict as assert } from "node:assert";
import { test } from "node:test";
import { tutorialStationCartoonAssets } from "../apps/web/src/tutorial-station-cartoon-assets.ts";
import {
  tutorialStationFurniture,
  usesTutorialStationCartoon,
} from "../apps/web/src/tutorial-station.ts";

test("Cartoon tutorial station is local and preserves old modes", () => {
  assert(usesTutorialStationCartoon("station", "?visual-style=cartoon"));
  assert(usesTutorialStationCartoon("station", "?tutorialStationArt=cartoon"));
  assert(usesTutorialStationCartoon("station", ""));
  assert(!usesTutorialStationCartoon("station", "?visual-style=classic"));
  assert(
    !usesTutorialStationCartoon(
      "station",
      "?visual-style=cartoon&tutorialStationArt=original",
    ),
  );
  assert(
    !usesTutorialStationCartoon(
      "station",
      "?visual-style=cartoon&tutorialStation=legacy",
    ),
  );
  assert(!usesTutorialStationCartoon("dongzhimen", "?visual-style=cartoon"));
});
test("fixture shapes preserve the original footprints and contact floor", () => {
  for (const [id, art] of Object.entries(tutorialStationCartoonAssets)) {
    assert.deepEqual(tutorialStationFurniture.size(id), {
      halfX: art.w / 2,
      halfY: art.d / 2,
    });
    assert(art.parts.some(({ z }) => z === 0));
  }
  assert.notDeepEqual(
    tutorialStationCartoonAssets["map-board"].parts,
    tutorialStationCartoonAssets["departure-clock"].parts,
  );
});
