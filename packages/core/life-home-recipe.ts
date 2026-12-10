import type { ItemId } from "./inventory.ts";
import { lifeHome } from "./life-worlds.ts";

type Words = readonly [hanzi: string, pinyin: string, vietnamese: string];
const words = (...line: Words): Words => Object.freeze(line);
type Stage = "ready" | "prepped" | "cooked" | "served" | "eaten" | "cleaned";
type Action = "prep" | "cook" | "serve" | "eat" | "clean";
type Station = typeof lifeHome.kitchen | typeof lifeHome.table;
type Step = Readonly<{
  from: Stage;
  to: Stage;
  action: Action;
  station: Station;
  sentence: Words;
}>;

const steps = Object.freeze([
  Object.freeze({
    from: "ready",
    to: "prepped",
    action: "prep",
    station: lifeHome.kitchen,
    sentence: words(
      "请把西红柿切成小块，再把鸡蛋打在碗里搅匀。",
      "Qǐng bǎ xīhóngshì qiē chéng xiǎokuài, zài bǎ jīdàn dǎ zài wǎn lǐ jiǎoyún.",
      "Bạn hãy cắt cà chua thành miếng nhỏ rồi đập trứng vào bát và đánh đều.",
    ),
  }),
  Object.freeze({
    from: "prepped",
    to: "cooked",
    action: "cook",
    station: lifeHome.kitchen,
    sentence: words(
      "先炒鸡蛋，再炒西红柿，最后把两样食材一起炒。",
      "Xiān chǎo jīdàn, zài chǎo xīhóngshì, zuìhòu bǎ liǎng yàng shícái yīqǐ chǎo.",
      "Bạn hãy xào trứng trước, xào cà chua sau, rồi đảo đều hai nguyên liệu cùng nhau.",
    ),
  }),
  Object.freeze({
    from: "cooked",
    to: "served",
    action: "serve",
    station: lifeHome.table,
    sentence: words(
      "请把这盘菜端到桌上。",
      "Qǐng bǎ zhè pán cài duān dào zhuō shàng.",
      "Bạn hãy mang đĩa thức ăn này ra bàn.",
    ),
  }),
  Object.freeze({
    from: "served",
    to: "eaten",
    action: "eat",
    station: lifeHome.table,
    sentence: words(
      "这道菜做好了，可以吃饭了。",
      "Zhè dào cài zuòhǎo le, kěyǐ chīfàn le.",
      "Món ăn đã làm xong. Bạn có thể dùng bữa.",
    ),
  }),
  Object.freeze({
    from: "eaten",
    to: "cleaned",
    action: "clean",
    station: lifeHome.kitchen,
    sentence: words(
      "吃完以后，请把盘子拿到水槽边。",
      "Chī wán yǐhòu, qǐng bǎ pánzi ná dào shuǐcáo biān.",
      "Sau khi ăn xong, bạn hãy mang đĩa đến bồn rửa.",
    ),
  }),
] as const satisfies readonly Step[]);

export const tomatoEggSupper = Object.freeze({
  id: "tomato-egg-supper",
  version: 1,
  title: words("西红柿炒鸡蛋", "Xīhóngshì chǎo jīdàn", "Trứng xào cà chua"),
  quantities: words(
    "这道菜需要两个西红柿和两个鸡蛋。",
    "Zhè dào cài xūyào liǎng ge xīhóngshì hé liǎng ge jīdàn.",
    "Món này cần hai quả cà chua và hai quả trứng gà.",
  ),
  ingredients: Object.freeze([
    Object.freeze({ item: "tomato", quantity: 2, unit: "quả" }),
    Object.freeze({ item: "egg", quantity: 2, unit: "quả" }),
  ] as const satisfies readonly Readonly<{
    item: ItemId;
    quantity: number;
    unit: string;
  }>[]),
  steps,
});

/** Content and order only. Presence, lease, and inventory are verified by the caller. */
export function lifeHomeRecipeStep(
  context: { mode: unknown; destination: unknown; world: unknown },
  stage: unknown,
  action: unknown,
  target: unknown,
) {
  if (
    context.mode !== "life" ||
    context.destination !== "china" ||
    context.world !== lifeHome.world
  )
    return;
  return steps.find(
    (step) =>
      step.from === stage && step.action === action && step.station === target,
  );
}
