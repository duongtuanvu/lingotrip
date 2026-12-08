import { buildRelease, releaseInput } from "../packages/language/release.ts";
const release = await buildRelease(releaseInput, new Date().toISOString());
console.log(
  `Language build gate: manifest ${release.version}, ${release.records.size} published revisions`,
);
