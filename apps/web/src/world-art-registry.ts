/**
 * Display metadata, not navigation authority. Properties are attached to existing
 * entity IDs; collision and approach points still come from that entity's world.
 */
type Art = Readonly<{
  texture: string;
  category: "stall" | "produce" | "equipment" | "sign" | "entrance" | "npc";
  height: number;
  origin: readonly [number, number];
  contact: "footprint" | "approach";
  interaction: "body-and-badge" | "none";
  source:
    | "existing-project-asset"
    | "original-ux-vector"
    | "original-polish-raster"
    | "original-polish-sign";
}>;

function asset(
  texture: string,
  category: Art["category"],
  height: number,
  contact: Art["contact"],
  source: Art["source"],
  interaction: Art["interaction"] = "body-and-badge",
): Art {
  return Object.freeze({
    texture,
    category,
    height,
    origin: [0.5, 0.94] as const,
    contact,
    interaction,
    source,
  });
}

export const marketArts = Object.freeze({
  stall: asset(
    "marketstall",
    "stall",
    131,
    "footprint",
    "existing-project-asset",
    "none",
  ),
  fruit: asset(
    "market-fruit-crate",
    "produce",
    57,
    "footprint",
    "original-ux-vector",
  ),
  seasonal: asset(
    "market-seasonal-crate",
    "produce",
    61,
    "footprint",
    "original-ux-vector",
  ),
  vegetables: asset(
    "market-vegetable-crate",
    "produce",
    61,
    "footprint",
    "original-ux-vector",
  ),
  roots: asset(
    "market-aromatics-stand",
    "produce",
    55,
    "footprint",
    "original-ux-vector",
  ),
  dry: asset(
    "market-dry-sacks",
    "produce",
    67,
    "footprint",
    "original-ux-vector",
  ),
  lowStorage: asset(
    "market-dry-sacks",
    "equipment",
    42,
    "footprint",
    "original-ux-vector",
    "none",
  ),
  scale: asset(
    "market-scale-prop",
    "equipment",
    56,
    "footprint",
    "original-ux-vector",
  ),
  sample: asset(
    "market-fruit-crate",
    "equipment",
    46,
    "footprint",
    "original-ux-vector",
  ),
  packing: asset(
    "market-packing-table",
    "equipment",
    66,
    "footprint",
    "original-ux-vector",
  ),
  sign: asset(
    "city-wayfinding",
    "sign",
    61,
    "approach",
    "existing-project-asset",
  ),
  entrance: asset(
    "market-entrance",
    "entrance",
    113,
    "approach",
    "original-ux-vector",
  ),
});

export const marketPlacements = Object.freeze({
  produce1: "stall",
  produce2: "stall",
  "fruit-crate": "fruit",
  "seasonal-fruit": "seasonal",
  "vegetable-crate": "vegetables",
  "greens-shelf": "vegetables",
  "dry-goods": "dry",
  aromatics: "roots",
  "flour-and-corn": "dry",
  "market-scale": "scale",
  "fruit-sample": "sample",
  "packing-station": "packing",
  "produce-sign": "sign",
  "back-hutong": "entrance",
} as const satisfies Record<string, keyof typeof marketArts>);

export const marketProduceDisplay = Object.freeze({
  texture: "market-produce-display-v1",
  url: "/art/market/produce-display-v1.webp",
  category: "stall",
  height: 88,
  origin: [0.52, 0.8],
  contact: "footprint",
  interaction: "none",
  source: "original-polish-raster",
} as const satisfies Art & { url: string });

const marketFruitCrate = Object.freeze({
  texture: "market-fruit-crate-raster-v1",
  url: "/art/market/fruit-crate-v1.webp",
  category: "produce",
  height: 48,
  origin: [0.52, 0.86],
  contact: "footprint",
  interaction: "body-and-badge",
  source: "original-polish-raster",
} as const satisfies Art & { url: string });
const marketVegetableCrate = Object.freeze({
  ...marketFruitCrate,
  texture: "market-vegetable-crate-raster-v1",
  url: "/art/market/vegetable-crate-v1.webp",
  origin: [0.51, 0.86],
} as const satisfies Art & { url: string });

const marketShelfCutout = (
  id: string,
  height: number,
  category: Art["category"] = "produce",
) =>
  Object.freeze({
    ...marketFruitCrate,
    texture: "market-" + id + "-raster-v1",
    url: "/art/market/" + id + "-v1.webp",
    height,
    category,
  } as const satisfies Art & { url: string });

const marketCanopy = Object.freeze({
  ...marketShelfCutout("produce-canopy", 108, "stall"),
  origin: [0.5, 0.85],
  interaction: "none",
} as const satisfies Art & { url: string });

const marketStorage = Object.freeze({
  ...marketShelfCutout("storage-pallet", 46, "equipment"),
  origin: [0.5, 0.88],
  interaction: "none",
} as const satisfies Art & { url: string });

const marketStreetFront = Object.freeze({
  ...marketShelfCutout("hutong-front", 147, "stall"),
  origin: [0.53, 0.87],
  interaction: "none",
} as const satisfies Art & { url: string });

const marketBrickEdge = Object.freeze({
  ...marketShelfCutout("brick-edge", 61, "equipment"),
  origin: [0.5, 0.81],
  interaction: "none",
} as const satisfies Art & { url: string });

const marketHutongArch = Object.freeze({
  ...marketShelfCutout("market-arch", 117, "entrance"),
  origin: [0.5, 0.86],
  contact: "approach",
} as const satisfies Art & { url: string });

const streetPlanter = Object.freeze({
  ...marketShelfCutout("street-planter", 53, "equipment"),
  origin: [0.5, 0.84],
  interaction: "none",
} as const satisfies Art & { url: string });
const streetBike = Object.freeze({
  ...marketShelfCutout("utility-bike", 71, "equipment"),
  origin: [0.5, 0.9],
  interaction: "none",
} as const satisfies Art & { url: string });
const deliveryCart = Object.freeze({
  ...marketShelfCutout("delivery-cart", 58, "equipment"),
  origin: [0.5, 0.86],
  interaction: "none",
} as const satisfies Art & { url: string });
const produceWoodSign = Object.freeze({
  ...marketShelfCutout("produce-sign", 69, "sign"),
  texture: "market-produce-wood-sign-v1",
  url: "/art/market/produce-sign-v1.svg",
  contact: "approach",
  origin: [0.5, 0.94],
  source: "original-polish-sign",
} as const satisfies Art & { url: string });

const marketFruitVendor = Object.freeze({
  ...asset(
    "market-fruit-vendor-v1",
    "npc",
    86,
    "approach",
    "original-polish-raster",
  ),
  origin: [0.5, 0.988],
  url: "/art/chibi/market-fruit-vendor-v1.webp",
} as const satisfies Art & { url: string });

// Give each seller a distinct silhouette; no changes to nav or interaction anchors.
const marketAttendant = (
  key: string,
  height: number,
  source: Art["source"] = "existing-project-asset",
) => ({
  ...asset(key, "npc", height, "approach", source),
  origin: [0.5, 0.985] as const,
  url: `/art/chibi/${key}.webp`,
});
export const marketFloorRaster = Object.freeze({
  "market-vegetable-attendant": marketAttendant("life-cafe-barista-v1", 86),
  "market-dry-goods-attendant": marketAttendant("life-bistro-host-v1", 83),
  "market-seasonal-attendant": marketAttendant(
    "market-seasonal-shopkeeper-v2",
    80,
    "original-polish-raster",
  ),
  "market-greens-attendant": marketAttendant("market-greens-vendor-inward", 79),
  "market-aromatics-attendant": marketAttendant(
    "market-spice-shopkeeper-v2",
    82,
    "original-polish-raster",
  ),
  "flour-and-corn": marketShelfCutout("dry-goods", 51),
  sun: marketFruitVendor,
  produce1: marketProduceDisplay,
  "produce-sign": produceWoodSign,
  "market-west-planter-north": streetPlanter,
  "market-east-planter": streetPlanter,
  "market-street-bike": streetBike,
  "market-delivery-cart": deliveryCart,
  "back-hutong": marketHutongArch,
  "market-north-front-west": marketStreetFront,
  "market-north-front-east": marketStreetFront,
  "market-north-wall-1": marketBrickEdge,
  "market-north-wall-2": marketBrickEdge,
  "market-north-wall-3": marketBrickEdge,
  "market-north-wall-4": marketBrickEdge,
  "market-north-wall-5": marketBrickEdge,
  "market-north-wall-6": marketBrickEdge,
  "market-north-wall-7": marketBrickEdge,
  "market-north-wall-8": marketBrickEdge,
  produce2: marketCanopy,
  "market-storage-west": marketStorage,
  "market-storage-east": marketStorage,
  "fruit-sample": marketShelfCutout("fruit-sample", 49, "equipment"),
  "fruit-crate": marketFruitCrate,
  "vegetable-crate": marketVegetableCrate,
  "greens-shelf": marketShelfCutout("greens-shelf", 49),
  "dry-goods": marketShelfCutout("dry-goods", 51),
  aromatics: marketShelfCutout("aromatics", 45),
  "seasonal-fruit": marketShelfCutout("seasonal-fruit", 48),
  "market-scale": marketShelfCutout("market-scale", 55, "equipment"),
  "packing-station": marketShelfCutout("packing-station", 62, "equipment"),
});

export const marketFloorPlacements = Object.freeze({
  "market-storage-west": "lowStorage",
  "market-storage-east": "lowStorage",
} as const satisfies Record<string, keyof typeof marketArts>);

export function marketArtForEntity(
  id: string,
  polished = false,
  raster = true,
): Art | undefined {
  if (polished && raster && Object.hasOwn(marketFloorRaster, id))
    return marketFloorRaster[id as keyof typeof marketFloorRaster];
  if (polished && Object.hasOwn(marketFloorPlacements, id))
    return marketArts[
      marketFloorPlacements[id as keyof typeof marketFloorPlacements]
    ];
  if (!Object.hasOwn(marketPlacements, id)) return;
  return marketArts[marketPlacements[id as keyof typeof marketPlacements]];
}

export function marketTextureNames() {
  return [...new Set(Object.values(marketArts).map((art) => art.texture))];
}
