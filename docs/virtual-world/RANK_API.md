# Virtual World Rank — Worker contract

Local-only feature. The ledger is independent of wallets, flashcards, movement and offline saves. Connected to the existing in-game conversation choices and the Life office meeting shift. No changes to save schemas or production configuration. Apply account migration 0004 before rank migrations 0005 and 0006 (office shift). When optional account authentication is disabled, rank returns 404 before touching D1. No scheduled reset is required.

## API under /api/v1/rank

Every write requires a live account session, the application's Origin, and the documented JSON keys (at most 2 KiB). No endpoint accepts an account ID, points, completion timestamp, offline profile or generic event. Clients submit a choice; the Worker decides whether the turn, dialogue or quest completed. It does not prove that the client physically rendered an NPC, or that a human, rather than software, submitted answers.

| Method / path | Input | Result |
| --- | --- | --- |
| POST /world/dialogues | world, npc | Open/resume a 15-minute ranked challenge for a canonical world/NPC pair. Returns run id, node, NPC line, choices with identifiers and step. |
| GET /world/dialogues/:id | none | Resume own unexpired run. Other accounts cannot read it. |
| POST /world/dialogues/:id/answers | step, choice | Worker grades one offered choice at the current step. Returns state (active/retry/complete), server-awarded XP for this turn and feedback. On 409 refetch the run; reopen after expiry, or retry after a retry outcome. Reopening does not clear first attempts. |
| POST /world/quests | quest | Enroll or resume one authored itinerary; returns the outstanding stop. Only dialogue completions _after enrollment_, in the itinerary's order, advance it. Replaying a dialogue may advance a quest, but cannot earn dialogue XP twice. |
| POST /world/office-shift | at: life-office-coworker | Enroll/resume the canonical Beijing office meeting challenge for this account session; returns stage, one-time nonce and one-hour cutoff. Opening alone awards nothing. |
| GET /world/office-shift | none | Own current checkpoint on this signed-in session, or null. No data is restored from the client save. |
| POST /world/office-shift/actions | nonce + action containing the actual selected target and option | Server applies the same office stage rules as the released game. Only a matching final report after receipt → board → valid booking earns 40 XP once per account for this career activity. Every processed choice rotates the nonce. |
| GET /leaderboard | period=week or all; limit=1–100 (default 25) | Returns rank, earned XP and a generated public alias. Includes the signed-in player’s own standing even outside the first page, or null without a score. No user IDs, emails or account names. Ties share rank. Week is Monday 00:00, Asia/Ho_Chi_Minh; server time only. |

The 10 authored NPC dialogues each currently have two choice nodes. The first correct response at a distinct node earns 5 XP once per account/scenario/node. An incorrect first valid response permanently forfeits that node's bonus; picking an unknown choice does not consume an attempt. A dialogue earns 10 XP at its first server-confirmed successful ending. Finish an enrolled real-world language quest across all its canonical stops for 20 XP once. Current quests: arrival-v1, food-shopping-v1 and city-culture-v1. A D1 compare-and-swap and all dependent ledger writes run together; retransmitted steps cannot mint duplicate XP. The first-answer ledger must not be reset weekly.

## Not awarded from local state

- **40 XP, completed work shift:** the released Beijing office meeting reschedule is the first eligible shift (canonical key `beijing-office-room-reschedule-v1`). Receive the assignment from Lý Mai, check the board, book a genuinely free room at the requested time, and report the matching time/room in Chinese. The Worker owns enrollment, current stage, session binding, expiration, and nonce rotation. Its transaction records the last transition and grants at most one 40 XP across all sessions for this identity/activity, not per in-game day or wallet claim. A new local profile, a stale browser tab, offline progress or a new session cannot reset the lifetime grant. Other jobs remain unranked as shifts. Players with an old local completed shift can actively practice the steps online without mutating that save, wherever the initial shift panel remains available. Coordinate positions, the locally selected career and physical human presence are not attested: the server certifies the ordered answers to its authored office scenario, not mere movement or a claim of employment.
- **100 XP, hard chain:** reserved only. The registry does not designate a released hard chain with server-verifiable ordered prerequisites. A future catalog entry must define its canonical identity, explicit hard designation and exact prerequisite completions; the Worker must consume its own recorded proofs in order and award once. Do not relabel the existing three itineraries or accept a list supplied by the client.
- Guest/offline sessions can keep playing; their local acts cannot be replayed later for ranked credit. The existing NPC dialog opens a Worker challenge during authenticated play; only the offered choice clicked at its live node is sent. Local hotel role-play still requires all choices when revisiting an unfinished ranked run. A selected Travel quest enrolls on live dialogue entry; only subsequent ordered completions can earn its reward. Life Menu → Bảng xếp hạng displays weekly/all-time and your standing. With guest/offline mode there are no ranked writes or queues. An interrupted answer is never reported as earned without a server acknowledgment. Merely syncing a save must never call an award method.

## Verify locally

After integrating the account Worker, install the repository's locked dependencies, then run:

```sh
./node_modules/.bin/esbuild apps/worker/src/index.ts --bundle --format=esm --target=es2022 --platform=browser --external:node:* --outfile=/tmp/lingotrip-rank-test-worker.mjs
node scripts/test-virtual-rank.mjs /tmp/lingotrip-rank-test-worker.mjs
```

To test the actual browser game against local D1, run `npm run build`, then `CHROMIUM_BIN=/path/to/chromium npx playwright test -c playwright.rank.config.ts`. The runner uses an isolated loopback port (override `RANK_BROWSER_PORT`), ephemeral accounts, the bundled Worker, and the production web build.

The backend runner creates a disposable local Miniflare/D1 database, applies migrations 0004/0005/0006, creates two test accounts and logs in through the real account routes. It covers duplicate and concurrent requests, disallowed inputs, cross-account sessions, expiration, ordering and eligibility, exact award totals, logout, privacy, the office shift’s stale/cross-session nonce, wrong booking, wrong report, concurrent and repeated finish, range validation and the local Monday boundary. No remote data, network account or Cloudflare deployment is required.
