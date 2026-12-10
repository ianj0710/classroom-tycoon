# Classroom Tycoon — multiplayer classroom pilot

St John's College edition. Cloudflare Workers + SQLite-backed Durable Objects. No Firebase, account sign-in, external database or environment secrets are required. This is a first multiplayer pilot, not yet deployed or classroom-load-tested.

## Deploy via GitHub (recommended)

1. Extract the ZIP. Create a **private** GitHub repository named `classroom-tycoon` and upload the contents of the extracted folder (not the ZIP or an enclosing folder). Keep `public`, `src`, `test`, `package.json` and `wrangler.jsonc` in the repository root.
2. In Cloudflare dashboard > Workers & Pages > Create application, choose to connect a Git repository and select this repository. Create a **Worker**, not a Pages project. The Worker name must be `classroom-tycoon` to match `wrangler.jsonc`.
3. Production branch `main`; root directory repository root; build command blank (there is no front-end build); deployment command `npx wrangler deploy`. Cloudflare installs dependencies from package.json. If prompted to enable builds, follow the dashboard flow. Deploy.
4. Test using the generated workers.dev address first. Then open Worker > Settings > Domains & Routes > Add > Custom Domain and enter `tycoon.sjclearn.com`. Remove conflicting DNS records only if you know they belong to this unused hostname.
5. The `ROOMS` binding and initial SQLite Durable Object migration are declared in `wrangler.jsonc`, so no manual namespace, database or Firebase setup is needed. Do not upload only the public folder to Pages; that omits the multiplayer service.

Alternatively with Node.js 22+ installed locally, run `npm install`, `npm test`, `npx wrangler login`, `npm run deploy` from the extracted project root. For local runtime testing use `npm run dev`.

Official references: https://developers.cloudflare.com/workers/ci-cd/builds/ ; https://developers.cloudflare.com/durable-objects/ ; https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ .

## First test

Open the site in one teacher browser tab. Host a game, choose the subject/topics, and generate a code. Join in multiple private browser contexts/devices with unique initials. Start. For 5 pupils the game assigns 3+2 pupils and fills to 4 per board. The pilot supports 1–40 pupils in a room. Teachers can remove a pupil in the lobby, pause/resume, finish all games and close the room. Game participants can refresh their original tab with the temporary session token. Closing a player's tab can lose the token; use the original tab for reconnection. There are no accounts.

## Rules

- Approved 32-square board; school houses, DT Workshop, Sports Hall and school photo.
- Four seats per board, computer seats fill gaps. Dice and all scoring are calculated on the server.
- Buy classrooms/facilities after one correct answer; school houses after two. Correct rent challenge halves rent. Complete a colour set to upgrade; costs depend on the group. Two correct answers per upgrade, three for Centre of Excellence. Optional upgrade/end-turn window lasts 20 seconds.
- Headmaster's Office: three correct answers within a shared 60-second window. The per-question timer is also capped by the remaining challenge time. If unsuccessful, try on the next turn.
- Correct feedback ~1.2s; incorrect feedback ~2.2s. Auto-advance when no upgrades are available. Inactivity deadlines prevent blocking the board: 45s for roll, 20s for property decision/upgrade, configured timer for questions. An inactive pupil's dice roll is automatic. Cash can go negative, but further purchases require funds.
- Both requested penalty cards included. Finishing the game awards wealth/knowledge/property titles on each board, and live/final class standings are available only during the session.
- 72 revised starter questions for OCR GCSE Computer Science, Eduqas GCSE Business and Edexcel GCSE Business. Options shuffled; 21 correct options uniquely shortest, 22 uniquely longest, 29 middle or tied. Subject/topic filtering and shuffled question decks per board. `src/data.js` is server-only, and no full answer bank is served to browsers. A correct answer is revealed after a pupil submits or times out.

## Privacy / limits

Only initials and opaque temporary tokens are needed. Tokens are held in sessionStorage in the active browser tab. No analytics integration, reporting exports, student records or historical game archive. The game service stores current session state in a Durable Object to enable synchronisation and recovery. Closing a room deletes active state; an alarm clears abandoned rooms after two hours from creation. Finish game shows live results until close/expiry. Provider-level operational logs, metadata or backups may remain according to Cloudflare's terms; application deletion is not a guarantee of immediate physical deletion. No names or email addresses required; ask pupils to use initials only. The source includes the original school assets.

This pilot uses short HTTPS polling (2.5 seconds during play, 4 seconds in waiting/paused/finished states), not WebSockets. Review Cloudflare usage limits before multiple simultaneous full classes; static assets and API calls are billed differently. Consider WebSocket hibernation and rate limiting before broad release. The service has a 40-pupil room cap, unpredictable room codes, server-validated turn actions and private host/player tokens. It has no login, so anyone who visits the site can create a room. Consider school-network restriction or an additional host access control if needed. Do not use real pupil names or share the host token. Optional Learning Rewards for non-active players, property trading/auctions, teacher question editor and full CodeFleet question bank import are not included in this pilot. No cross-session records or reporting are planned.

## Verification

`npm test` passes eight tests (including 1–40 allocation, exact board ordering, purchase/feedback, upgrade, office challenge, simulation and mock Durable Object routing/session lifecycle). Node syntax checks pass. The room test mocks the Cloudflare runtime; this does not prove live deployment or multiple-device performance. Test at the workers.dev address before class use. Actual deployment, Cloudflare runtime integration, browser playtest and load testing remain to be performed.

## Current release V2.7
See UPDATE_V2.7.txt for current rules and deployment instructions; it supersedes older pilot descriptions above.

## V2.8 update
- Default human-only balanced boards (2–4 players); one pupil receives one CPU for testing. Optional four-seat fill mode. Demo retains three CPUs.
- CPUs roll after 2–5 seconds and answer after 5–12 seconds (up to a challenge deadline); 65% correct-answer probability.
- Same-browser automatic recovery uses a temporary browser token; teacher can view private one-use recovery codes, which rotate the pupil token. Connection labels reflect the last heartbeat, not guaranteed physical connectivity. No bot takes over a disconnected seat.
- Close existing sessions before deployment. Recovery codes should be shared privately; browser storage may be cleared in private browsing or by school policy. Live browser tests still required.
