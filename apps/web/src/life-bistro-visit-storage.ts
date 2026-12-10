import {
  lifeBistro,
  lifeBistroWorld,
} from "../../../packages/core/life-bistro-world.ts";
import { lifeBistroInterior } from "./life-bistro-interior.ts";
import {
  advanceLifeBistroVisit,
  canOrderLifeBistroDrink,
  createLifeBistroVisit,
  inspectLifeBistroSettlement,
  lifeBistroBill,
  lifeBistroScope,
  lifeBistroVisitStorageKey,
  readLifeBistroVisit,
  type LifeBistroDrinkId,
} from "./life-bistro-visit.ts";
import {
  createLifeRefreshmentStorage,
  type LifeRefreshmentIntent,
  type LifeRefreshmentPresence,
} from "./life-refreshment-storage.ts";
import { writeLifeBistroDebit } from "./life-wallet-storage.ts";

export type LifeBistroTarget =
  | typeof lifeBistro.host
  | typeof lifeBistro.tray
  | typeof lifeBistro.table;
export type LifeBistroPresence = LifeRefreshmentPresence<LifeBistroTarget>;
type Flags = Readonly<{ bistroPreview?: boolean }>;
export type LifeBistroIntent = LifeRefreshmentIntent<LifeBistroDrinkId> & Flags;

const storage = createLifeRefreshmentStorage<
  LifeBistroDrinkId,
  LifeBistroTarget,
  Flags
>({
  scope: lifeBistroScope,
  storageKey: lifeBistroVisitStorageKey,
  room: lifeBistroInterior(lifeBistroWorld),
  staff: lifeBistro.host,
  pickup: lifeBistro.tray,
  table: lifeBistro.table,
  readVisit: readLifeBistroVisit,
  createVisit: createLifeBistroVisit,
  advanceVisit: advanceLifeBistroVisit,
  readBill: lifeBistroBill,
  inspectSettlement: inspectLifeBistroSettlement,
  isTimedOrder: () => true,
  canOrder: (id, flags, clock) =>
    canOrderLifeBistroDrink(id, flags.bistroPreview, clock),
  writeDebit: writeLifeBistroDebit,
});
export const loadLifeBistroVisit = storage.load;
export const writeLifeBistroVisit = storage.write;
