import {
  lifeCafe,
  lifeCafeWorld,
} from "../../../packages/core/life-cafe-world.ts";
import { lifeCafeInterior } from "./life-cafe-interior.ts";
import {
  advanceLifeCafeVisit,
  canOrderLifeCafeDrink,
  createLifeCafeVisit,
  inspectLifeCafeSettlement,
  isLifeCafeEveningDrink,
  lifeCafeBill,
  lifeCafeScope,
  lifeCafeVisitStorageKey,
  readLifeCafeVisit,
  type LifeCafeDrinkId,
} from "./life-cafe-visit.ts";
import {
  createLifeRefreshmentStorage,
  type LifeRefreshmentIntent,
  type LifeRefreshmentPresence,
} from "./life-refreshment-storage.ts";
import { writeLifeCafeDebit } from "./life-wallet-storage.ts";

export type LifeCafeTarget =
  | typeof lifeCafe.barista
  | typeof lifeCafe.pickup
  | typeof lifeCafe.table;
export type LifeCafePresence = LifeRefreshmentPresence<LifeCafeTarget>;
type Flags = Readonly<{ eveningPreview?: boolean }>;
export type LifeCafeIntent = LifeRefreshmentIntent<LifeCafeDrinkId> & Flags;

const storage = createLifeRefreshmentStorage<
  LifeCafeDrinkId,
  LifeCafeTarget,
  Flags
>({
  scope: lifeCafeScope,
  storageKey: lifeCafeVisitStorageKey,
  room: lifeCafeInterior(lifeCafeWorld),
  staff: lifeCafe.barista,
  pickup: lifeCafe.pickup,
  table: lifeCafe.table,
  readVisit: readLifeCafeVisit,
  createVisit: createLifeCafeVisit,
  advanceVisit: advanceLifeCafeVisit,
  readBill: lifeCafeBill,
  inspectSettlement: inspectLifeCafeSettlement,
  isTimedOrder: isLifeCafeEveningDrink,
  canOrder: (id, flags, clock) =>
    canOrderLifeCafeDrink(id, flags.eveningPreview, clock),
  writeDebit: writeLifeCafeDebit,
});
export const loadLifeCafeVisit = storage.load;
export const writeLifeCafeVisit = storage.write;
