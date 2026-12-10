import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import {
  createLifeRefreshmentRules,
  isLifeRefreshmentWindowOpen,
  type LifeRefreshmentBill,
  type LifeRefreshmentSettlement,
  type LifeRefreshmentTerms,
  type LifeRefreshmentVisit,
  type LifeRefreshmentVisitAction,
} from "./life-refreshment-rules.ts";

export const lifeBistroScope = {
  mode: "life",
  destination: "china",
  world: lifeBistro.world,
} as const;
export const lifeBistroVisitStorageKey = "lingotrip:life:bistro-visit:v1:china";
export const lifeBistroHours = { opensAt: 1080, closesAt: 1320 } as const;

export const lifeBistroMenu = {
  hotBlackTea: {
    vi: "Một ly hồng trà nóng",
    orderZh: "请给我一杯热红茶。",
    orderPinyin: "Qǐng gěi wǒ yì bēi rè hóngchá.",
    orderVi: "Vui lòng cho tôi một ly hồng trà nóng.",
    amountFen: 800,
  },
  warmSoyMilk: {
    vi: "Một ly sữa đậu nành ấm",
    orderZh: "请给我一杯温的豆浆。",
    orderPinyin: "Qǐng gěi wǒ yì bēi wēn de dòujiāng.",
    orderVi: "Vui lòng cho tôi một ly sữa đậu nành ấm.",
    amountFen: 1000,
  },
} as const;

const rules = createLifeRefreshmentRules("bistro", lifeBistroMenu);
export type LifeBistroDrinkId = keyof typeof lifeBistroMenu;
export type LifeBistroVisit = LifeRefreshmentVisit<LifeBistroDrinkId>;
export type LifeBistroVisitAction =
  LifeRefreshmentVisitAction<LifeBistroDrinkId>;
export type LifeBistroBill = LifeRefreshmentBill;
export type LifeBistroTerms = LifeRefreshmentTerms;
export type LifeBistroSettlement = LifeRefreshmentSettlement<LifeBistroDrinkId>;

export const createLifeBistroVisit = rules.createVisit;
export const readLifeBistroVisit = rules.readVisit;
export const advanceLifeBistroVisit = rules.advanceVisit;
export const lifeBistroBill = rules.readBill;
export const inspectLifeBistroSettlement = rules.inspectSettlement;

export function isLifeBistroOpen(clock: unknown): boolean {
  return isLifeRefreshmentWindowOpen(lifeBistroHours, clock);
}

/** Called by the writer for a new order under the authoritative clock lock. */
export function canOrderLifeBistroDrink(
  id: unknown,
  preview: unknown,
  clock: unknown,
): boolean {
  return rules.knowsDrink(id) && preview === true && isLifeBistroOpen(clock);
}
