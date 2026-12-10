import { hospitalityMapActions } from "./map-actions-hospitality.ts";
import { publicMapActions } from "./map-actions-public.ts";
import { streetMapActions } from "./map-actions-street.ts";
import { transitMapActions } from "./map-actions-transit.ts";

export type MapAction = Readonly<{
  world: string;
  entity: string;
  object: string;
  label: string;
  steps: readonly Readonly<{ label: string; result: string }>[];
}>;

export const mapActions: readonly MapAction[] = [
  ...hospitalityMapActions,
  ...publicMapActions,
  ...streetMapActions,
  ...transitMapActions,
];

export function previewActionAt(world: string, entity: string, search: string) {
  const params = new URLSearchParams(search);
  if (
    params.get("map-actions") !== "preview" ||
    params.get("visual-style") !== "cartoon"
  )
    return undefined;
  return mapActions.find(
    (action) => action.world === world && action.entity === entity,
  );
}
