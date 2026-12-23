import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { beihaiPark } from "../../apps/web/src/beihai-park.ts";
import { hutongLane } from "../../apps/web/src/hutong-lane.ts";
import { tutorialCourtyard } from "../../apps/web/src/tutorial-courtyard.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { chibiWalkAtlas } from "../../apps/web/src/chibi-walk.ts";
import {
  marketNpcWalkAtlas,
  marketGreetingAtlas,
} from "../../apps/web/src/npc-walk-art.ts";
import { marketCastAssets } from "../../apps/web/src/market-cast.ts";
import { worldSurface } from "../../apps/web/src/world-perspective.ts";

test.use({ serviceWorkers: "block" });

const suites = [
  ["hutong", "/?hutong=legacy", hutongLane, "chen"],
  ["beihai", "/?beihai=legacy", beihaiPark, "marta"],
  ["courtyard", "/?tutorial=legacy", tutorialCourtyard, "lan"],
] as const;

function observeRequests(page: Page) {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  return requests;
}
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
async function seed(page: Page, world: string, x: number, y: number) {
  const p = fresh(world);
  await page.addInitScript(
    (profile) =>
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(profile)),
    {
      ...p,
      position: { x, y },
      settings: { ...p.settings, reducedMotion: true },
    },
  );
}

for (const [id, legacyUrl, design, npcId] of suites) {
  const base = worldById.get(id)!;
  const world = design(base);
  const npc = world.entities.find((e) => e.id === npcId)!;
  const prompt = world.navigation!.approaches[npcId];
  const old = worldSurface(id)!.url;

  test(
    id + ": layered mode skips its old backdrop and opens the visible NPC",
    async ({ page, isMobile }, info) => {
      const requests = observeRequests(page);
      await seed(page, id, prompt.x, prompt.y);
      await page.goto("/?mode=travel&view=classic");
      const canvas = stage(page).locator("canvas");
      await expect(canvas).toHaveAttribute("data-renderer", "layered");
      await expect(canvas).toHaveAttribute("data-scene", id);
      const rect = (await canvas.boundingBox())!;
      const cam = async (name: string) =>
        Number(await canvas.getAttribute("data-camera-" + name));
      const p = layerProject(npc),
        zoom = await cam("zoom");
      const x = rect.x + rect.width / 2 + (p.x - (await cam("x"))) * zoom;
      const y = rect.y + rect.height / 2 + (p.y - 37 - (await cam("y"))) * zoom;
      expect(x).toBeGreaterThan(rect.x);
      expect(x).toBeLessThan(rect.x + rect.width);
      expect(y).toBeGreaterThan(rect.y);
      expect(y).toBeLessThan(rect.y + rect.height);
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(
        page.getByRole("dialog", { name: npc.label!, exact: true }),
      ).toBeVisible();
      expect(requests.filter((url) => url === old)).toHaveLength(0);
      expect(requests.filter((url) => url === chibiWalkAtlas.url)).toHaveLength(
        1,
      );
      for (const { url } of [
        marketNpcWalkAtlas,
        marketGreetingAtlas,
        ...marketCastAssets,
      ])
        expect(requests).not.toContain(url);
      await info.attach("layered scene asset requests", {
        body: requests.filter((url) => url.startsWith("/art/")).join("\n"),
        contentType: "text/plain",
      });
    },
  );

  test(
    id + ": explicit legacy mode fetches exactly one old backdrop",
    async ({ page }, info) => {
      const requests = observeRequests(page);
      await seed(page, id, base.spawn.x, base.spawn.y);
      const body = page.waitForResponse(
        (r) => new URL(r.url()).pathname === old && r.status() === 200,
      );
      await page.goto(legacyUrl + "&mode=travel&view=classic");
      const canvas = stage(page).locator("canvas");
      await expect(canvas).toHaveAttribute("data-renderer", "perspective");
      await expect(canvas).toHaveAttribute("data-scene", id);
      expect(requests.filter((url) => url === old)).toHaveLength(1);
      expect(requests).not.toContain(chibiWalkAtlas.url);
      const bytes = (await (await body).body()).byteLength;
      expect(bytes).toBe(
        readFileSync(new URL("../../apps/web/public" + old, import.meta.url))
          .byteLength,
      );
      await info.attach("legacy scene asset bytes", {
        body: JSON.stringify({ url: old, encodedAssetBytes: bytes }),
        contentType: "application/json",
      });
    },
  );
}

test("market keeps its walk, greeting and character art", async ({ page }) => {
  const requests = observeRequests(page);
  const world = worldById.get("market")!;
  await seed(page, world.id, world.spawn.x, world.spawn.y);
  await page.goto("/?mode=travel&view=classic");
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  for (const { url } of [
    chibiWalkAtlas,
    marketNpcWalkAtlas,
    marketGreetingAtlas,
    ...marketCastAssets,
  ])
    expect(requests.filter((asset) => asset === url)).toHaveLength(1);
});
