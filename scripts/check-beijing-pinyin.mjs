import console from "node:console";
import process from "node:process";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { vocabulary } from "../packages/core/vocabulary.ts";

if (!process.argv[2]) {
  console.error(
    "Usage: node scripts/check-beijing-pinyin.mjs <CC-CEDICT.txt.gz>",
  );
  process.exit(2);
}

const dict = new Map();
const raw = gunzipSync(readFileSync(process.argv[2])).toString("utf8");
const release = raw.match(/^#! date=(.+)$/m)?.[1]?.trim() ?? "undated";

function key(value) {
  return value
    .toLowerCase()
    .replace(/u:|v/g, "ü")
    .normalize("NFD")
    .replace(/[\s'’·-]+/gu, "");
}

function numbered(syllables) {
  return key(
    syllables.toLowerCase().replace(/([a-züv:]+)([1-5])/gu, (_, s, t) => {
      s = s.replace(/u:|v/g, "ü");
      if (t === "5") return s;
      let i = s.indexOf("a");
      if (i < 0) i = s.indexOf("e");
      if (i < 0) i = s.indexOf("ou");
      if (i < 0) i = s.search(/[iouü](?!.*[iouü])/u);
      return i < 0
        ? s
        : s.slice(0, i + 1) + ["̄", "́", "̌", "̀"][Number(t) - 1] + s.slice(i + 1);
    }),
  );
}

for (const line of raw.split("\n")) {
  const m = line.match(/^\S+ (\S+) \[{1,2}([^\]]+)\]{1,2} \//u);
  if (!m || !/^[A-Za-züv:0-5 '’-]+$/u.test(m[2])) continue;
  const reading = numbered(m[2]);
  if (dict.has(m[1])) dict.get(m[1]).add(reading);
  else dict.set(m[1], new Set([reading]));
}

// Original travel phrases without a whole-phrase dictionary entry.
// Verify only the listed seams; do not guess segmentation for any new item.
const phraseParts = {
  直走: ["直", "走"],
  多少钱: ["多少", "钱"],
  开放时间: ["开放", "时间"],
};
let headword = 0;
let phrase = 0;
const unmatched = [];
for (const w of vocabulary) {
  const want = key(w.pinyin);
  if (dict.get(w.zh)?.has(want)) {
    headword++;
    continue;
  }
  const parts = phraseParts[w.zh];
  if (
    parts?.join("") === w.zh &&
    parts
      .reduce(
        (all, part) =>
          all.flatMap((prefix) =>
            [...(dict.get(part) ?? [])].map((s) => prefix + s),
          ),
        [""],
      )
      .includes(want)
  ) {
    phrase++;
    continue;
  }
  unmatched.push({ id: w.id, zh: w.zh, pinyin: w.pinyin });
}
console.log(JSON.stringify({ release, headword, phrase, unmatched }, null, 2));
if (unmatched.length) process.exitCode = 1;
