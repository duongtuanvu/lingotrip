import { lifeRainCard } from "../../../packages/core/life-rain-route-card.ts";
import { RuntimeEntities } from "../../../packages/core/runtime-entities.ts";
import type { World } from "../../../packages/core/world.ts";

const cardAsset = "tasting-card";
export function createLifeRainCardRuntime(world: World) {
  if (world.id !== lifeRainCard.world || !world.navigation) return;
  const registry = new RuntimeEntities(lifeRainCard.session, world, [
    cardAsset,
  ]);
  return {
    show() {
      if (registry.get(lifeRainCard.objectId)) return true;
      return registry.spawn({
        id: lifeRainCard.objectId,
        kind: "object",
        asset: cardAsset,
        label: "Thẻ chỉ đường bị rơi",
        ...lifeRainCard.card,
        visible: true,
        solid: false,
        interactive: true,
      });
    },
    hide() {
      return (
        !registry.get(lifeRainCard.objectId) ||
        registry.despawn(lifeRainCard.objectId)
      );
    },
    item: () => registry.get(lifeRainCard.objectId),
    target: () => registry.interactionTargets()[0],
  };
}
