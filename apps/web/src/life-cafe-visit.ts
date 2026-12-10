import {
  createLifeRefreshmentRules,
  isLifeRefreshmentWindowOpen,
  type LifeRefreshmentBill,
  type LifeRefreshmentSettlement,
  type LifeRefreshmentTerms,
  type LifeRefreshmentVisit,
  type LifeRefreshmentVisitAction,
} from "./life-refreshment-rules.ts";

export const lifeCafeScope = {
  mode: "life",
  destination: "china",
  world: "beijing-life-cafe",
} as const;
export const lifeCafeVisitStorageKey = "lingotrip:life:cafe-visit:v1:china";

export const lifeCafeEveningWindow = { opensAt: 1080, closesAt: 1260 } as const;

export const lifeCafeMenu = {
  unsweetenedCoffee: {
    vi: "Một ly cà phê không đường",
    orderZh: "我想要一杯不加糖的咖啡。",
    orderPinyin: "Wǒ xiǎng yào yì bēi bù jiā táng de kāfēi.",
    orderVi: "Tôi muốn một ly cà phê không thêm đường.",
    amountFen: 1200,
  },
  fruitJuice: {
    vi: "Một ly nước ép trái cây",
    orderZh: "请给我一杯果汁。",
    orderPinyin: "Qǐng gěi wǒ yì bēi guǒzhī.",
    orderVi: "Vui lòng cho tôi một ly nước ép trái cây.",
    amountFen: 900,
  },
  hotTea: {
    vi: "Một ly trà nóng",
    orderZh: "请给我一杯热茶。",
    orderPinyin: "Qǐng gěi wǒ yì bēi rè chá.",
    orderVi: "Vui lòng cho tôi một ly trà nóng.",
    amountFen: 800,
  },
  lemonade: {
    vi: "Một ly nước chanh",
    orderZh: "请给我一杯柠檬水。",
    orderPinyin: "Qǐng gěi wǒ yì bēi níngméng shuǐ.",
    orderVi: "Vui lòng cho tôi một ly nước chanh.",
    amountFen: 1000,
  },
} as const;

const rules = createLifeRefreshmentRules("cafe", lifeCafeMenu);
export type LifeCafeDrinkId = keyof typeof lifeCafeMenu;
export type LifeCafeVisit = LifeRefreshmentVisit<LifeCafeDrinkId>;
export type LifeCafeVisitAction = LifeRefreshmentVisitAction<LifeCafeDrinkId>;
export type LifeCafeBill = LifeRefreshmentBill;
export type LifeCafeTerms = LifeRefreshmentTerms;
export type LifeCafeSettlement = LifeRefreshmentSettlement<LifeCafeDrinkId>;

export const createLifeCafeVisit = rules.createVisit;
export const readLifeCafeVisit = rules.readVisit;
export const advanceLifeCafeVisit = rules.advanceVisit;
export const lifeCafeBill = rules.readBill;
export const inspectLifeCafeSettlement = rules.inspectSettlement;

export function isLifeCafeEveningDrink(
  id: unknown,
): id is "hotTea" | "lemonade" {
  return id === "hotTea" || id === "lemonade";
}

export function isLifeCafeEveningOpen(clock: unknown): boolean {
  return isLifeRefreshmentWindowOpen(lifeCafeEveningWindow, clock);
}

/** Only authorize a new order; never reapply this rule to an in-flight drink or receipt. */
export function canOrderLifeCafeDrink(
  id: unknown,
  eveningPreview: unknown,
  clock: unknown,
): boolean {
  return (
    rules.knowsDrink(id) &&
    (!isLifeCafeEveningDrink(id) ||
      (eveningPreview === true && isLifeCafeEveningOpen(clock)))
  );
}
