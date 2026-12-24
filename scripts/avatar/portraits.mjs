// Renders the career portraits from the same model the game draws.
// Start `npm run dev` first, then: node scripts/avatar/portraits.mjs [base URL]
import { Buffer } from "node:buffer";
import { writeFile } from "node:fs/promises";
import process from "node:process";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:5173";
const roles = [
  "student",
  "logistics",
  "hospitality",
  "retail",
  "restaurant",
  "office",
  "factory",
];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
});
const page = await browser.newPage();
await page.goto(base + "/manifest.webmanifest");
// The office version is the second wardrobe palette, with short hair.
for (const role of roles)
  for (const look of ["female", "male"])
    for (const [suffix, hair, outfit] of [
      ["", "loose", "casual"],
      ["-office", "cropped", "office"],
    ]) {
      const bytes = await page.evaluate(
        async ([role, look, hair, outfit]) => {
          const { loadActor } = await import("/src/avatar/actor.js");
          const draw = await loadActor();
          const canvas = globalThis.document.createElement("canvas");
          canvas.width = 224;
          canvas.height = 266;
          draw(
            canvas.getContext("2d"),
            "traveler-" + look,
            role,
            hair,
            outfit,
            0.26,
            -1,
            "portrait",
          );
          const blob = await new Promise((done) =>
            canvas.toBlob(done, "image/webp", 0.88),
          );
          return [...new Uint8Array(await blob.arrayBuffer())];
        },
        [role, look, hair, outfit],
      );
      await writeFile(
        `apps/web/public/art/career/${role}-${look}${suffix}.webp`,
        Buffer.from(bytes),
      );
    }
await browser.close();
