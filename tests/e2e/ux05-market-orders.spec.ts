import { expect, test, type Page } from "@playwright/test";
import { beijingQuestCatalog } from "../../apps/web/src/market-quest.ts";
import { chooseProceduralQuest } from "../../packages/core/procedural-quests.ts";
import { marketOrderLabels } from "../../packages/language/market-order-catalog.ts";
import { fresh } from "../../packages/core/profile.ts";
import { worldById } from "../../packages/core/content.ts";

const world = worldById.get("market")!;
const stage = (page: Page) =>
  page.getByRole("region", { name: "Thế giới trò chơi" });
const nearby = (page: Page) =>
  page.getByRole("button", { name: "Tương tác quanh đây" });
const close = (page: Page) =>
  page.getByRole("button", { name: "Đóng", exact: true }).click();
async function boot(page: Page) {
  const p = fresh("market");
  p.settings.reducedMotion = true;
  await page.addInitScript((data) => {
    if (!localStorage.getItem("lingotrip:profile:v1"))
      localStorage.setItem("lingotrip:profile:v1", JSON.stringify(data));
  }, p);
  const polished = process.env.LINGOTRIP_MARKET_POLISH === "1";
  await page.goto(
    polished ? "/?layered=market&marketLayout=polish" : "/?layered=market",
  );
  if (polished)
    await expect(stage(page).locator("canvas")).toHaveAttribute(
      "data-market-layout",
      "polish",
    );
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
}
test("layered market reweighs an apple order to 500 grams and verifies it on the market scale", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await boot(page);
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const weight = page.getByRole("region", { name: "Cân lại túi táo" });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await quests.click();
  await page.getByRole("button", { name: "Nhận nhiệm vụ cân lại táo" }).click();
  await close(page);
  await openPoint("Tôn Mỹ");
  await expect(weight).toHaveCount(0);
  await close(page);
  await openPoint("Cân ở quầy tính tiền");
  await expect(weight).toContainText("750 gam");
  await close(page);
  await openPoint("Tôn Mỹ");
  await weight.getByRole("button", { name: /250 gam táo/ }).click();
  await expect(weight).toContainText("半斤 là 250 gam");
  await weight.getByRole("button", { name: /nửa ki-lô-gam táo/ }).click();
  await expect(weight).toContainText("Tôn Mỹ đã cân lại");
  await close(page);
  await page.reload();
  await expect(stage(page).locator("canvas")).toHaveAttribute(
    "data-renderer",
    "layered",
  );
  await openPoint("Cân ở quầy tính tiền");
  await expect(weight).toContainText("500 gam");
  await close(page);
  await quests.click();
  await expect(
    page.getByRole("region", { name: "Nhiệm vụ quanh đây" }),
  ).toContainText("nhận một bưu thiếp khu phố");
});

test("layered market packs a seeded market order only after identifying both product labels", async ({
  page,
  isMobile,
}) => {
  const nonce = isMobile ? 81 : 0;
  if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((nonce) => {
    const key = "lingotrip:rpg:market-route:beijing:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          nonce,
          issued: [],
          quest: null,
          run: null,
        }),
      );
  }, nonce);
  await boot(page);
  const generated = beijingQuestCatalog.filter(
    (row) => row.kind === "pack-order",
  );
  const quest = chooseProceduralQuest(generated, "market-route-" + nonce, {
    experience: "beijing",
    world: "market",
  })!;
  const terms = quest.objectives.flatMap((step) =>
    step.kind === "answer" ? [marketOrderLabels.get(step.exerciseId)!] : [],
  );
  expect(terms).toHaveLength(2);
  const quests = page.getByRole("button", { name: "Nhiệm vụ", exact: true });
  const local = page.getByRole("region", { name: "Nhiệm vụ quanh đây" });
  const labels = page.getByRole("region", {
    name: "Đối chiếu nhãn trên phiếu",
  });
  async function openPoint(name: string) {
    await nearby(page).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
  }
  await quests.click();
  await page.getByRole("button", { name: "Nhận phiếu chuẩn bị hàng" }).click();
  await expect(local.getByRole("list", { name: "Phiếu hàng" })).toContainText(
    terms[0].vi,
  );
  await expect(local.getByRole("list", { name: "Phiếu hàng" })).toContainText(
    terms[1].vi,
  );
  await close(page);
  await openPoint("Tôn Mỹ");
  await close(page);
  await openPoint("Bàn đóng gói");
  await expect(labels).toHaveCount(0);
  await close(page);
  for (const [index, term] of terms.entries()) {
    await openPoint(
      world.entities.find((entity) => entity.id === term.point)!.label!,
    );
    await expect(labels).toContainText(term.vi);
    const wrong = term.choices.find((item) => item.id !== term.id)!;
    await labels.getByRole("button", { name: wrong.zh, exact: true }).click();
    await expect(labels).toContainText("không khớp với món trên phiếu");
    await labels.getByRole("button", { name: term.zh, exact: true }).click();
    await expect(labels).toContainText("Bạn đã đối chiếu đúng món");
    await close(page);
    if (index === 0) {
      await page.reload();
      await expect(stage(page).locator("canvas")).toHaveAttribute(
        "data-renderer",
        "layered",
      );
    }
  }
  await quests.click();
  await expect(
    local.getByText("Bạn đã đối chiếu đủ hai món và bàn giao phiếu."),
  ).toHaveCount(0);
  await close(page);
  await openPoint("Bàn đóng gói");
  await close(page);
  await quests.click();
  await expect(
    local.getByText("Bạn đã đối chiếu đủ hai món và bàn giao phiếu."),
  ).toBeVisible();
});
