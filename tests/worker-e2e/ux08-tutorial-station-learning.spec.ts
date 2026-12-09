import { expect, test, type Page } from "@playwright/test";
import { tutorialStation } from "../../apps/web/src/tutorial-station.ts";
import { layerProject } from "../../apps/web/src/layered-market.ts";
import { worldById } from "../../packages/core/content.ts";
import { fresh } from "../../packages/core/profile.ts";
import { type Point } from "../../packages/core/world.ts";

const station = tutorialStation(worldById.get("station")!);
const byId = (id: string) => station.entities.find((e) => e.id === id)!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const canvas = (page: Page) => stage(page).locator("canvas");
async function input(page: Page, mobile: boolean, p: Point, lift = 0) {
  const c = canvas(page),
    r = (await c.boundingBox())!,
    a = layerProject(p);
  const read = async (n: string) =>
    Number(await c.getAttribute("data-camera-" + n));
  const z = await read("zoom");
  const x = r.x + r.width / 2 + (a.x - (await read("x"))) * z;
  const y = r.y + r.height / 2 + (a.y - lift - (await read("y"))) * z;
  expect(x).toBeGreaterThan(r.x);
  expect(x).toBeLessThan(r.x + r.width);
  expect(y).toBeGreaterThan(r.y);
  expect(y).toBeLessThan(r.y + r.height);
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
async function seed(page: Page, map: string, position?: Point) {
  const profile = fresh(map);
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("lingotrip:profile:v1"))
        localStorage.setItem("lingotrip:profile:v1", JSON.stringify(p));
    },
    {
      ...profile,
      position: position ?? profile.position,
      settings: { ...profile.settings, reducedMotion: true },
    },
  );
}
const ready = async (page: Page, id: string, renderer: string) => {
  await expect(stage(page)).toHaveAttribute("data-world", id);
  await expect(canvas(page)).toHaveAttribute("data-renderer", renderer);
  await expect(
    stage(page).getByRole("button", { name: "Tương tác quanh đây" }),
  ).toBeEnabled();
  await expect(canvas(page)).toHaveAttribute("data-camera-zoom", /\d/);
};

test("ticket counter loads its existing Mandarin content from the Worker on the layered map", async ({
  page,
  isMobile,
}) => {
  await seed(page, "station", { x: 3.7, y: 4.5 });
  await page.goto("/?tutorialStation=layered");
  await ready(page, "station", "layered");
  const data = page.waitForResponse(
    (r) =>
      r.ok() &&
      r
        .url()
        .includes(
          "/api/v1/language/zh-Hans-CN/station?point=rail-ticket-window",
        ),
  );
  await input(page, isMobile, byId("rail-ticket-window"), 19);
  await data;
  const dialog = page.getByRole("dialog", { name: "Quầy vé tàu hỏa" });
  await expect(dialog).toBeVisible();
  const card = dialog.getByRole("region", { name: "Thẻ từ đã xuất bản" });
  await expect(card.getByText("火车", { exact: true })).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Phát Bản đọc chuẩn" }),
  ).toBeEnabled();
  await dialog
    .getByRole("combobox", { name: /Từ tại điểm này/ })
    .selectOption("public-ticket-office");
  await expect(card.getByText("售票处", { exact: true })).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Nghe từ", exact: true }),
  ).toBeEnabled();
});
