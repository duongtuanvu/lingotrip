import assert from "node:assert/strict";
import test from "node:test";
import { statSync } from "node:fs";
import { hotelCartoonAtlas } from "../apps/web/src/hotel-cartoon-atlas.ts";
import {
  hotelCartoonImage,
  usesHotelCartoon,
} from "../apps/web/src/hotel-cartoon.ts";
import { hotelFurnitureSize } from "../apps/web/src/hotel-furniture.ts";

test("hotel Cartoon is on by default and rendered legacy wins", () => {
  assert.equal(usesHotelCartoon(""), true);
  assert.equal(usesHotelCartoon("?visual-style=classic"), false);
  assert.equal(usesHotelCartoon("?visual-pilot=restaurant-b"), true);
  assert.equal(usesHotelCartoon("?visual-style=cartoon"), true);
  assert.equal(usesHotelCartoon("?hotel=legacy&visual-style=cartoon"), false);
  assert.equal(usesHotelCartoon("?visual-pilot=hotel-cartoon"), true);
  assert.equal(
    usesHotelCartoon("?hotel=legacy&visual-pilot=hotel-cartoon"),
    false,
  );
});

test("the five original IDs retain floor fixtures and ship small transparent textures", () => {
  let bytes = 0;
  for (const [id, [u, v, width, height]] of Object.entries(hotelCartoonAtlas)) {
    assert(hotelFurnitureSize(id));
    assert(u > 0.45 && u < 0.55 && v > 0.3 && v < 0.95, id);
    assert(width > 25 && height > 25, id);
    bytes += statSync(
      new URL(
        `../apps/web/public/art/hotel-cartoon/${id}.webp`,
        import.meta.url,
      ),
    ).size;
  }
  assert.equal(Object.keys(hotelCartoonAtlas).length, 5);
  assert(bytes >= 1000 && bytes < 100_000);
});

test("missing texture safely falls back, and known art uses the same floor and depth", () => {
  const point = { x: 10, y: 20 };
  const fake = (present: boolean) =>
    ({
      textures: { exists: () => present },
      add: {
        image: (...args: unknown[]) => {
          assert.deepEqual(args, [10, 20, "hotel-cartoon:lobby-seats"]);
          return {
            setOrigin: (...uv: number[]) => {
              assert.deepEqual(
                uv,
                hotelCartoonAtlas["lobby-seats"].slice(0, 2),
              );
              return {
                setDisplaySize: (...wh: number[]) => {
                  assert.deepEqual(
                    wh,
                    hotelCartoonAtlas["lobby-seats"].slice(2),
                  );
                  return { setDepth: (depth: number) => depth };
                },
              };
            },
          };
        },
      },
    }) as unknown as Parameters<typeof hotelCartoonImage>[0];
  assert.equal(hotelCartoonImage(fake(false), "lobby-seats", point), undefined);
  assert.equal(hotelCartoonImage(fake(true), "unknown", point), undefined);
  assert.equal(hotelCartoonImage(fake(true), "lobby-seats", point), point.y);
});
