import { assertLearnerSentences } from "../packages/language/learner-sentences.ts";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
assertLearnerSentences(releaseInput.records);
const release = await buildRelease(releaseInput, new Date().toISOString());
console.log(
  `Language build gate: manifest ${release.version}, ${release.records.size} published revisions`,
);
