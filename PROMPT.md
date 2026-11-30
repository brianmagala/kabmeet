# PROMPT.md: Kabmeet shared work file

The communication link between the **Master** (Claude: planner, reviewer, approver), any **Executor** model Brian brings in, and **Brian** (project owner, the gate).

## 0. Executor quick start (read this first)

1. Read this whole file. Then read section 5 (status) and section 6 (known issues), because they save you from rediscovering things.
2. Take the first task in the priority order of section 7 that is `OPEN`. One task per round.
3. Work on a branch named `task-<number>-<short-name>`. **Never push to `main`.** The Master merges.
4. Install with `bun install`. Check with `npx tsc --noEmit && npx vite build && npm test`.
5. Write your report in section 10 using the template there. Change only the status word of your own task.
6. If something here is unclear, wrong, or conflicts with the code, **say so in your report and stop**. Do not guess on security, roles or data.

---

## 1. How this file works

1. **Master** writes tasks (section 7) and keeps status (section 5) current.
2. **Executor** does the task and reports (section 10). Executors do not edit sections 0 to 9.
3. **Master** re-runs the checks itself (never trusts the report alone), then marks the task `VERIFIED`, `REWORK` (with reasons) or `REJECTED`, merges, and adds follow-ups.
4. **Brian** starts every round by telling a model: *"Read PROMPT.md, analyze it as well as you can, and do the next open task."* Nothing runs unless Brian says so.

Status words: `OPEN` > `IN PROGRESS` > `READY FOR REVIEW` > `VERIFIED` (or `REWORK`). A task that needs Brian's decision first is `NEEDS DECISION` and must not be started.

**Every task below has the same four lines**, so reports can be checked quickly: *Goal*, *How to run and test*, *Not in scope*, *Verify with*. If you finish something outside the task (for example a bug you had to fix), name it in your report heading.

---

## 2. The project

**Kabmeet** is the live-session platform of the Kabale AI Club / IndabaX site (`ai.kab.ac.ug/indabax`), hosted on the university's own servers.

**Problem:** students, lecturers and clubs run their sessions on Google Meet or Zoom, so people leave our site and juggle links and logins.
**Solution:** one site, one login, where people can:
- find live sessions (YouTube Live style: live list, watch page, top chat, stickers, polls, Q&A),
- join interactive rooms (Google Meet style: camera, mic, screen share, raise hand, host controls, waiting room),
- run communities that host sessions,
- hold private virtual classes with attendance,
- work together in a shared workspace (notes, tasks, code).

**Standing rule from Brian:** never mention or compare with any existing university e-learning platform, in code, comments, UI text or docs. Treat them as if they never existed.

**Quality bar:** it must look and feel human-made, not generated. No filler copy, no lorem ipsum, no generic template look. Real Kabale content, real labels. Aim for the best result, then check it.

---

## 3. Design rules (do not break)

- **Colors:** CSS tokens only, never raw hex inside components. Indaba Deep Green `#065A4B`, Signal Green `#00E676`, KAB Blue `#0072BB`, Sun Yellow `#F5EC1E`, Amber Gold `#F6A623`, Live Red `#E5484D` (LIVE badge only), Night Forest `#0A1F1A`, Mist `#F2F7F5`, Line `#D5E3DE`. These hex values were read by eye from screenshots; verify against the live pages in DevTools and fix the tokens if they differ.
- **Fonts:** Oswald for headings, Poppins for body, JetBrains Mono for numbers and code.
- **Shape:** pill buttons, 12px cards, 8px spacing grid. Icons: `lucide-react`, one stroke width.
- **Emoji policy (replaces the old "no emojis" rule):** emojis are welcome as *content and personality*: reactions, stickers, greetings, empty states, achievement badges, chat. They are **not** used as icons in navigation, buttons, form labels, headings, tables, errors or anything about security. At most one emoji per message or label, and always paired with words. Every emoji that carries meaning has an `aria-label` and a tooltip.
- **Motion policy:** motion must help (show state, give feedback, guide the eye), never decorate for its own sake. Use only `transform` and `opacity`. Fast: 120 to 220 ms for feedback, up to 400 ms for entrances. Hover effects live inside `@media (hover: hover)`; touch devices get a press state instead. Respect `prefers-reduced-motion` (replace movement with a fade or nothing). Data Saver turns decorative motion off.
- **Never rely on color alone.** Pair status colors with a word or an icon.
- **Both light and dark theme** must work.
- **Phone first:** works at 360px width. Many users are on phones and weak networks.

## 4. Engineering rules (do not break)

- Every role and private-class check is enforced **on the server** (`server.ts`, `server/ws.ts`, `server/video.ts`). The client only hides buttons.
- No secrets in git. `.env` stays out of the repo.
- Validate every input with `zod` on the server. Cap sizes.
- Small commits, one purpose each. Message format: `Task N: what changed`.
- Add a test for every rule you add (`tests/`, run by `npm test`, also run by CI).
- Before you report: `npx tsc --noEmit`, `npx vite build` and `npm test` pass, and you ran the feature yourself in a browser when it has a screen. State what you ran and what you could **not** run.
- Do not claim something works if you did not run it. Half-done is fine; write it down honestly.

---

## 5. Status (kept by the Master)

**Last updated:** 2026-11-26 (Master).

**On `main` now**
- Security hardening: first-admin setup code, rate limits, security headers, safer tokens.
- Cleanup: Kabmeet `.env.example`, package name, unused SDK removed.
- Tests: `npm test` (33 tests, all pass) and a root CI workflow (`.github/workflows/ci.yml`; check the Actions tab on GitHub to confirm it runs green).
- **Loading kit (Task 4, verified):** six moment loaders and staged waits (0.4 s, 3 s, 8 s, 20 s) on the real pages.
- **Engagement (Task 14, verified):** badges, weekly streaks, opt-in leaderboard, host session numbers.
- **Real video (Task 1, verified):** camera, microphone and screen share between people, through self-hosted LiveKit behind an adapter. Without LiveKit settings the Room still works for chat, hands and the workspace.

**Verified working by the Master's own browser runs** (Playwright, fake cameras, real LiveKit 1.9.4 server): first-admin setup; sign-in; every page loads without script errors; no sideways scrolling on the Discover page at 360px; chat and websocket; waiting room; a student who is not approved publishes nothing; the student sees the admin's camera (640x360) and hears live audio; the admin's screen share reaches the student (1280x720); after the host approves a student as speaker *while connected*, the student's camera reaches the admin.

**Known not tested:** two real machines, phones, campus firewalls and TURN, more than two people, reconnect after a network drop, a real `wss://` reverse proxy, a real slow network, attendance by a real student, Admin page actions, PWA offline mode.

**Biggest remaining problems**
1. Refresh signs you out and the address never changes (Task 7).
2. Data is stored in a JSON file (Task 2).
3. Two codebases in one repo; README claims more than is built (Task 3).
4. The site still needs more emojis as content and hover feedback (Tasks 9, 10). Loaders are done (Task 4).

## 6. Known cross-cutting issues (so nobody rediscovers them)

- Moderation uses the **global** role: a MODERATOR of one session counts as staff in all sessions.
- A private-class allowlist is matched on **email text only**; there is no check that the person owns that email.
- A speaker approval is lost when the person's websocket reconnects (the seat is rebuilt as non-speaker). The server updates LiveKit rights only on the next approve.
- When a websocket closes, the person's video connection is not closed from the server side (only host removal and "end for all" do that).
- The websocket token is in the URL query (Task 8).
- Class, session, audit and message IDs still use `Date.now()` in places (Task 8).
- `npm install` fails on a peer-dependency conflict (esbuild vs Vite 8). Use `bun install`.
- The browser LiveKit client (2.x) tries a newer signalling path first; against LiveKit server 1.9.4 it logs one harmless 404 and one WebSocket warning, then connects. Not a bug; use a current server in production and pin the version in `infra/livekit/docker-compose.yml` (now `v1.9.4`).
- Google Fonts are loaded from the internet (Task 8).

---

## 7. Task queue and priority order (kept by the Master)

**Order of work:** 4b > 10 > 15 > 6 > 11 > 12 > 2 > 3 (3 needs Brian). Task 17 is first because it is small, documentation only, and unblocks video (camera, microphone and screen share cannot work until IT sets up LiveKit). Reason: fix what hurts every user first (refresh, fonts), then polish video, then the feel of the site, then trustworthy data.

| Task | Name | Status |
|---|---|---|
| 1 | Real video behind an adapter | `VERIFIED` |
| 1b | Video polish and safety follow-ups | `OPEN` |
| 2 | Replace the JSON file store | `OPEN` |
| 3 | One codebase, honest README | `NEEDS DECISION` |
| 4 | Loading kit and slow-network stages | `VERIFIED` (follow-ups 4b below) |
| 5 | Tests for the rules that matter | `VERIFIED` (extend with every task) |
| 6 | Attendance you can trust | `OPEN` |
| 7 | Real URLs and staying signed in | `VERIFIED` (merged with Tasks 14 and 16; follow-ups 7b) |
| 8 | Small fixes from the debug run | `VERIFIED` (built and tested by the Master) |
| 9 | Campus emoji pack, stickers and microcopy | `VERIFIED` (built and tested by the Master; follow-ups 9b) |
| 10 | A site that feels alive: hover and motion polish | `OPEN` |
| 11 | Recordings and replays (LiveKit Egress) | `OPEN` |
| 12 | Live captions and accessibility | `OPEN` |
| 13 | Notifications: bell, "going live" push and reminders | `VERIFIED` (built and tested by the Master; follow-ups 13b) |
| 14 | Engagement: badges, streaks, leaderboard, session analytics | `VERIFIED` (follow-ups 14b items 1 to 6 done 2026-11-28) |
| 15 | Offline-first: queue chat sends, cached lists | `OPEN` |
| 16 | Hackathon and IndabaX mode: schedule, teams, judges, certificates | `VERIFIED` (follow-ups 16b) |
| 17 | One-page IT checklist for the video server, plus a self-check command | `READY FOR REVIEW` |

---

### Task 1: Real video behind an adapter (`VERIFIED`)
Done by an Executor, verified by the Master on 2026-11-25. See the report in section 10 and the Master's review in section 9.

### Task 1b: Video polish and safety follow-ups (`VERIFIED`)
Built by the Master on 2026-11-30 (branch `task-1b-video-polish`). Typecheck, build and 146 tests pass. **Done:** items 1 to 7. Browser-checked with 14 people in a room (12 tiles and "+2 more", no sideways scroll at 390 px) and with no LiveKit (camera shows own preview, one notice). **Not checked by eye:** the pinned screen-share layout (needs a real share) and a real LiveKit server; do both on the real machine. **Notes:** `apiFetch` errors now carry `status` and `code`. 403 with `WAITING` or `NOT_IN_ROOM` and network errors still retry; any other 403 and 409 stop with a message. Seat memory is in memory only, so a server restart forgets it. A remembered person skips the waiting room; removing them wipes it. Data Saver sender limits apply when the camera starts (changing the switch while the camera is on takes effect on the next start). Small leftover: in the smallest tiles the "Audio speaker" label touches the name tag.
(original brief below)
**Goal:** close the gaps the review found in Task 1.
1. **Stop the retry loop.** In `src/video/useRoomVideo.ts`, when the token route answers 403 (not in room, removed) or 409 (session ended), stop retrying and show a clear message ("You were removed from this room" / "This session has ended"). Today it retries every 3 to 5 seconds forever.
2. **Closing the page or websocket closes video.** In `server/ws.ts` on websocket close, if that person has no other seat in the room, call `removeParticipant`.
3. **Keep speaker approval across a websocket reconnect:** remember `isSpeaker` and `mutedByHost` per user per session (in memory is fine) and restore them on `room:join`; call `syncVideoRights`.
4. **Layout:** cap visible tiles at 12 (active speakers first, "+N more" tile), and when someone shares their screen, pin it large with the camera tiles in a strip. Keep the phone layout one column.
5. **No LiveKit configured:** the Cam button should still show the person's own preview and say once "Video is not set up, so others cannot see you." (today it shows an error and refuses).
6. **Hook hygiene:** `useRoomVideo` returns a new object each render, so `useCallback` lists containing `video` re-create every render. Memoize the returned object.
7. **Data Saver, sender side:** when on, publish camera at most 360p and 15 fps.
**How to run and test:** `bun install`; run LiveKit (`infra/livekit/docker-compose.yml`, or `livekit-server --dev`); start the app with `LIVEKIT_URL=ws://127.0.0.1:7880 LIVEKIT_API_KEY=devkey LIVEKIT_API_SECRET=secret npx tsx server.ts`; use two Chromium windows with `--use-fake-device-for-media-stream`.
**Not in scope:** HLS broadcast mode, recording, captions.
**Verify with:** `npm test`; `npx tsc --noEmit && npx vite build`; screenshots of 1, 5 and 14 participants and of a pinned screen share.

### Task 2: Replace the JSON file store (`OPEN`)
**Goal:** safe, real storage.
1. **SQLite via Prisma** first (no extra server), written so switching the provider to PostgreSQL is one line.
2. Move users, tokens, sessions, communities, attendance, reports and the audit log. Chat and polls may stay in memory with periodic flush, but attendance and audit must be durable.
3. One-time import from the existing `data/` JSON so nothing is lost.
4. Keep the same API shapes so the client does not change.
**How to run and test:** copy a sample `data/` folder, run the import, restart the server, confirm the data is still there; register two people at once.
**Not in scope:** moving chat history to the database, search.
**Verify with:** `npm test` (add a restart-keeps-data test); migration steps written in `docs/DEPLOYMENT.md`.

### Task 3: One codebase, honest README (`NEEDS DECISION`)
Recommended to Brian: keep the root app as the product, delete the unused `kabmeet/` skeleton, move any still-true docs into the root `docs/`, and rewrite the README so every claim matches what runs. If Brian prefers the monorepo, the Master writes a migration plan first. **Do not start until the Master sets `OPEN`.**

### Task 4: Loading kit and slow-network stages (`VERIFIED`)
Done by the Master on 2026-11-25 from the Kabmeet Loading Kit artifact. Six moment loaders added and every `KabmeetLoadingCard` now follows the stages. Code: `src/hooks/useLoadingStage.ts`, `src/components/KabmeetMoments.tsx`, CSS under "Kabmeet moment loaders" in `src/index.css`.

**Stages (`useLoadingStage`, `[400, 3000, 8000, 20000]` ms):** under 0.4 s nothing; 0.4 s loader; 3 s "Your connection is slow. Still trying."; 8 s the AppShell banner's Data saver button is the offer (not repeated in the page); 20 s "Try again" with the content kept.

**Where each loader lives (one moment each, never two main loaders):**
| Loader | Component | Where |
|---|---|---|
| Card shimmer | `ShimmerGrid` | Discover list, Communities list |
| Pill pulse | `PillPulseButton` | Sign in / sign up, Create session, Save profile |
| Thread | `KabmeetLoadingCard variant="thread"` | Room and Watch while the session loads |
| Signal bars + word | `SignalBars` | Room and Watch headers (Synced, Weak signal, Reconnecting) |
| Lens | `LensLoader` | Own tile while the camera starts |
| Hop dots | `HopDots` | Above the chat box while chat reconnects |
| Signal Prism (kept) | `KabmeetSignalPrism` | The single page loader |
| Top thread | `TopNetworkBar` (existing) | Route/network activity; Beacon not adopted |

**Rules kept:** tokens only, transform/opacity animation, `prefers-reduced-motion` stops them, every loader has `role="status"` or `aria-label`, state is never colour alone.

**Follow-ups (Task 4b, small, do after Task 7):**
1. Use `PillPulseButton` on the other async buttons (join class, approve, end session, post in community).
2. Shimmer shapes for Watch list, Host dashboard and Admin tables (new `RowShimmer`).
3. Use `LensLoader` for screen share too (`mediaStarting === 'screen'` is already typed).
4. Show `HopDots` while a sticker or poll vote is sending.
5. Offline: show the banner and queue chat sends (still missing).
6. If a UI test setup is added, test `useLoadingStage` with fake timers.

### Task 11: Recordings and replays (`OPEN`)
**Goal:** a session that ended can still be watched, on a slow link too.
1. Use LiveKit Egress (record a room to MP4 or HLS; audio-only recording is cheaper and good for Data saver). Add it behind the `VideoProvider` adapter (`startRecording`, `stopRecording`), not directly in routes.
2. Host toggle "Record this session"; a visible recording indicator for everyone; store files on the server disk or S3-compatible storage, path from an env var.
3. Replay page with chapters (when polls, slides and Q&A happened). Only members allowed to watch live may watch the replay.
**Not in scope:** editing, public sharing.
**Verify with:** record 1 minute with two browsers; replay plays; non-members get 403; tests for the permission rule.

### Task 12: Live captions and accessibility (`OPEN`)
**Goal:** every student can follow, in any noise level.
1. Captions toggle in Room and Watch (start with browser speech recognition for the speaker's own mic; a server transcription service is a later option).
2. Text size and high-contrast switch saved per user; keyboard-only path through Room and Watch; skip links; focus rings.
3. Run an accessibility pass (WCAG 2.1 AA): contrast, touch targets, screen reader labels.
**Verify with:** keyboard-only walkthrough screenshots; contrast report.

### Task 13: Notifications (`VERIFIED`)
Built by the Master on 2026-11-28. Typecheck, build and 17 new tests pass (107 total); checked in a real browser (bell, dropdown, settings, opt-in card, 390 px header).

**What exists**
- **Rules (shared):** `src/shared/notifications.ts`: the four kinds (`badge`, `session-live`, `class-soon`, `hand-approved`), default switches, `inQuietHours` (Kabale time, wraps past midnight).
- **Server:** `server/notifications.ts`. `notify(userId, {kind,title,body,href})` writes the bell entry (max 50 per person), tells open websocket connections (`notification:new`), and sends push if allowed. Data is in `store.state.notifications`, `notificationPrefs`, `pushSubscriptions`, `notifiedKeys` (all optional).
- **Triggers:** badge and streak awards (first entry type, through `setAwardNotifier`), a public session going live (`notifySessionLive`, called when a session is created live or its status becomes LIVE; once per session), a 60 s sweep for sessions starting within 10 minutes (`runClassSoonSweep`; people who set a reminder, plus enrolled students of a private class), and a host approving a raised hand (`room:approve_speaker` in `server/ws.ts`).
- **API (all need sign-in):** `GET /api/notifications`, `POST /api/notifications/read {id|'all'}`, `GET|PATCH /api/notifications/settings`, `POST /api/notifications/push/subscribe`, `POST /api/notifications/push/unsubscribe`.
- **Browser:** `NotificationBell` in the header (unread count, list, mark read, tap to open; polls every 30 s while the tab is visible and refreshes at once on a socket event), `NotificationSettings` on Profile (per-type switches, quiet hours, this-device switch), `PushOptIn` (our own card, shown once after the first follow; the browser box appears only after "Turn on"), `public/push-sw.js` (loaded by the generated service worker through `importScripts`; it stays silent when Kabmeet is already visible), `src/lib/push.ts`.

**Rules decided (keep them)**
1. The bell always works. Push is an extra copy and only exists when the server has `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (see `.env.example`, `docs/DEPLOYMENT.md` section 5). Without keys the settings page says so and nothing breaks.
2. A switched-off kind produces nothing at all (bell and push). Quiet hours silence push only.
3. Private classes never announce "going live" to followers. Only enrolled people get the 10 minute reminder.
4. Never ask for permission on first load. Ask after the first follow, with our own card first.
5. A browser belongs to one person: subscribing it for someone else removes it from the previous person. A 404 or 410 from the push service removes the subscription.
6. No email, no other person's id and no chat text ever goes into a notification.

**Follow-ups (Task 13b, small)**
1. The hand-approved trigger is covered by a unit test of `notifyHandApproved` but not by a websocket test.
2. Real delivery to a phone was not tested (the sandbox cannot reach a push service). Test once on the real domain with real VAPID keys, in its own tab and in the iframe.
3. Add "Remind me" on Discover for events and hackathon demo slots as a trigger.
4. The bell polls. A site-wide socket would make it instant on every page.

### Task 14: Engagement: badges, streaks, leaderboard, analytics (`VERIFIED`)
Built by the Master on 2026-11-26. Typecheck, build and 33 of 33 tests pass; checked in a browser (badge toast, Profile, Leaderboard, Host Panel).

**What exists**
- **Rules (shared by server and browser):** `src/shared/engagement.ts`: badge list, points table, Kabale-time ISO weeks (UTC+3), `computeStreak`, API shapes. Change a badge or a point value there only.
- **Server:** `server/engagement.ts` keeps the numbers (`store.state.engagement`, `store.state.sessionStats`, both optional so old data files load). Hooks in `server/ws.ts`: connect/close (presence), `auth:refresh`, chat, Q&A question, poll vote, reaction.
- **API (all need sign-in):** `GET /api/engagement/me`, `PATCH /api/engagement/me` `{leaderboardOptIn}`, `GET /api/leaderboard?period=week|all`, `GET /api/sessions/:id/stats` (session host, LECTURER or ADMIN only).
- **UI:** `EngagementPanel` on Profile (streak, 8 week dots, 8 badges with progress, opt-in switch), `LeaderboardPage` (route `leaderboard`, nav link for signed-in members), `SessionStatsCard` at the top of the Host Panel (9 numbers, viewers-over-time line, refreshes every 15 s while live). A badge or streak award shows as a toast through the existing realtime hook (`engagement:award`).

**Rules decided (keep them)**
1. Only signed-in people in PUBLIC sessions earn anything. **Private classes earn nothing** and never reach a leaderboard (test covers it).
2. Attendance counts after 60 s in the room (`KABMEET_ATTEND_SECONDS` overrides it, tests use 1). A quick bounce earns nothing.
3. Points: attend 10, chat 1 (max 10 per session), question 5 (max 3), poll vote 2 (max 5 polls), +5 when a new week extends a streak of 2 or more. Changing a poll vote never earns twice.
4. Watch time counts a person once, even with two tabs. Visitors who are not signed in count only toward peak viewers.
5. The Host Panel joins with `?monitor=1` (`useSessionRealtime(id, { monitor: true })`). A monitor connection is not a viewer and earns nothing. Any new moderation-only screen must do the same.
6. Leaderboard is opt-in (off by default). It shows display name, points, streak and badge count only: never email, id, classes or chat. Weekly board resets every Monday (Kabale time); a streak survives all of the next week.
7. Badge faces are emoji as content (allowed by section 3). No emoji as icons.

**Task 14b: items 1 to 6 DONE on 2026-11-28 (what changed is in brackets)**
1. DONE. Open connections are lost if the server restarts mid-session. [`checkpointPresence` saves watch seconds every 30 s, so a restart loses at most 30 s; test in `tests/notifications.test.ts`]
2. DONE. The `host` badge. [`recordHostStarted` runs when a public session is created live or set to LIVE]
3. DONE. Seeded demo sessions have no timeline. [Kept honest: no fake data; the card now says "No viewer history yet"]
4. DONE. `peakViewers` counted monitor connections. [`server/ws.ts` now uses `getLiveViewerCount` everywhere]
5. DONE. 390 px header overflow. [Sign-out button is hidden below 640 px in the header and sits at the bottom of Profile instead; verified scrollWidth = 390 at 390 px]
6. DONE. Badge and streak awards now also appear in the bell (Task 13).

### Task 15: Offline-first (`OPEN`)
**Goal:** the site stays usable when the network drops (follow-up 5 of Task 4b).
1. Show an offline banner; queue chat messages and hand raises and send them in order on reconnect, with "Sending..." then "Sent" or "Not sent, tap to retry".
2. Cache the last Discover and Communities lists in the service worker so they open instantly and refresh quietly (stale-while-revalidate).
**Verify with:** DevTools Offline; send 3 messages; go online; they arrive once and in order (no duplicates).

### Task 16: Hackathon and IndabaX mode (`VERIFIED`; follow-ups 16b at the end of this section)
**Goal:** run a whole event on Kabmeet, not just a stream. Think: the IndabaX day at Kabale University with 4 sessions, a hackathon with teams, judges and a certificate at the end. Make it the feature people show to visitors.

**Branch protocol (as always):** work on `task-16-events`, never push to `main`, small commits, write your report in section 10 when done. The Master verifies and merges.

**Read first:** section 3 (design rules, emoji and motion policy), section 4 (engineering rules), Task 14 above (rules you must reuse: attendance, private classes, `?monitor=1`), `server/store.ts` (how data is saved; new keys must be optional and read with `?? {}` so old data files still load), `server/auth.ts` (roles and allowed routes), `src/components/KabmeetMoments.tsx` (loaders to reuse), `tests/engagement.test.ts` (how to write a server test with real websockets).

**Build, in this order (stop after any step if time runs out, each step must work alone):**

1. **Events and the event page.**
   - New data: `Event { id, slug, title, description, startsAt, endsAt, venue, coverUrl?, sessionIds[], speakers[{name, role, bio}], createdBy, status: 'DRAFT'|'PUBLISHED' }`. Only ADMIN and HOST can create or edit; everyone can read PUBLISHED.
   - API: `GET /api/events`, `GET /api/events/:slug`, `POST /api/events`, `PATCH /api/events/:id`. Validate with zod like the other routes.
   - UI: route `events` (list) and `event` (page): cover, countdown to start (hours, minutes; use `tabular-nums`; stop at zero and say "Live now"), schedule grouped by day with each session as a card that opens the Room or Watch page, speakers row, and **"Add to calendar"** that downloads an `.ics` file (build it in the browser, with correct UTC times and a reminder 15 minutes before).
   - Add "Events" to the nav for everyone, and a small "Happening soon" card on Discover when an event is within 7 days.
2. **Hackathon tools** (an event can switch on `hackathon: true`).
   - Teams: any signed-in member creates a team (name, project idea, 1 to 5 members) and gets a 6-character join code; others join with the code. One team per person per event. The creator can remove a member or rename the team.
   - Submission: team sets a repo or demo link (https only, validated) and a 2 sentence summary; a demo slot (host assigns a time) shows on the event page.
   - Judging: ADMIN or HOST adds judges (existing users). A judge scores each team 1 to 5 on Idea, Build, Demo, Impact (4 criteria), with an optional comment. A judge cannot score their own team. Scores are private until the host presses **Reveal results**; then show ranking with the average per criterion.
   - Keep judge scores and comments out of every API response except for judges and the host before the reveal (write a test for this).
3. **Certificates.**
   - After an event ends, a signed-in member who attended at least 50 percent of its public sessions (use `attendedSessionIds` from `server/engagement.ts`; Task 6 is not done yet, so do not wait for it) can download a **PDF certificate**: name, event title, date, a short unique code like `KAB-2026-7F3Q`, and the line "Verify at /verify/<code>".
   - Winners get a "Winner" or "Runner-up" certificate with the team name.
   - `GET /api/events/:id/certificate` returns the PDF (use `pdf-lib` or `pdfkit`; add it to dependencies with `bun add`). Server stores issued codes, and `GET /api/verify/:code` returns the name, event and date only (no email).
   - Design: Kabmeet greens, the club name, plenty of white space, one decorative line. It must look human-made, not like a template.

**Rules for this task**
- No emoji as icons (use lucide icons). Emoji only as content (for example 🏆 on a winner card, 🎓 on a certificate title is fine).
- Use `useLoadingStage`, `ShimmerGrid`/`kab-shimmer` placeholders and `PillPulseButton` for every wait and every save. Respect reduced motion.
- Every new screen must work at 390 px wide with no sideways scroll, and in light and dark mode.
- Private classes never appear in an event, a certificate or a leaderboard.
- Do not mention or compare with any existing university e-learning platform anywhere.
- New server code goes in `server/events.ts` (not in `server.ts`), types shared with the browser in `src/shared/events.ts`.

**Tests (required, add `tests/events.test.ts` to the `npm test` script):** member cannot create an event (403); draft events are hidden from members; team join code works once per person; a person cannot join two teams in one event; judge cannot score own team; scores are hidden before reveal and visible after; certificate refused under 50 percent attendance and issued above it; `/api/verify/:code` shows no email. Run `npx tsc --noEmit && npx vite build && npm test` before you report.

**Report (in section 10, under a heading "Task 16 report"):** what you built, what you could not finish, every decision you made that the Master should check, screenshots you took (describe them), anything in this brief that was wrong or unclear, and your suggestion for the next task.

**Master verdict on Task 16 (2026-11-26):** verified. Typecheck, build and 65 of 65 tests pass on the branch. In a real browser the Master ran: Events list, event page with countdown, "Add to calendar" (.ics downloads), "Event soon" card on Discover, start-a-team form, ended-event certificate (PDF downloads and looks good), public `/verify/<code>` page and a bad code. Two Master fixes were added on top: (1) the verify page showed the date as just "Wed" (a regex cut the text); it now shows "Wed 25 Nov 2026"; (2) certificate codes are now 6 random characters (`KAB-2026-XXXXXX`) instead of 4, because 4 can be guessed; old 4-character codes still verify. Decisions the executor asked about: all accepted as written (host edits own events, winners need no attendance, judge comments never shown, reveal is final, judges added by email, certificate name fixed at issue).

**Task 16b (small follow-ups):**
1. Names outside Latin-1 print as "?" in the PDF. Embed a Unicode font (for example Noto Sans) with `@pdf-lib/fontkit`.
2. After downloading a certificate the card shows only the code, centred; keep the Download button visible and left-align the code.
3. Merge with Task 7 (real URLs) and move `events`, `event` and `/verify/<code>` to real routes. Branch `task-7-urls-session` exists and has not been reviewed yet.
4. Click-through of the judge scoring and reveal screens in a browser (the API side is tested, the screens were only type-checked).
5. The mobile header is about 399 px wide on a 390 px phone, so the right-hand icon is cut off and the page scrolls sideways (also listed under Task 14b).

### Task 5: Tests for the rules that matter (`VERIFIED`)
`tests/api.test.ts` and `tests/video.test.ts` run with `npm test` (18 tests) and in CI. Every task adds tests for its own rules. Still missing: websocket role checks, class attendance rules (Task 6).

### Task 6: Attendance you can trust (`OPEN`)
**Goal:** attendance numbers a lecturer can defend.
1. Check how join, leave and active minutes are measured (`/api/classes/:id/attendance/ping`). Fix double counting from several tabs and from reconnects.
2. CSV export includes join time, leave time, minutes and the student's university ID.
3. Show the lecturer a plain per-student summary (present, late, left early) with the thresholds written in the UI.
**How to run and test:** two browsers as two students in a private class; leave one tab open and one closed; compare minutes.
**Not in scope:** emailing attendance.
**Verify with:** a test that two tabs of one student count once; `npm test`.

### Task 7: Real URLs and staying signed in (`VERIFIED`; follow-ups 7b at the end of this section)
**Goal:** refresh, Back and shared links work.
1. URL routing: `/`, `/communities`, `/watch/:id`, `/room/:id`, `/classes`, `/host`, `/profile`, `/admin`, `/auth`. The Express fallback to `index.html` already exists.
2. Stay signed in across refresh with an `httpOnly`, `SameSite=Lax`, `Secure` cookie session read by `resolveAuthUser`, with CSRF protection on state-changing routes. Do not put the token in `localStorage`.
3. A private-class link opened signed out sends you to sign in, then back to the link.
**How to run and test:** sign in, open a room, refresh: still signed in on the same page; Back works; sign out clears the cookie.
**Not in scope:** social login, password reset email.
**Verify with:** tests for cookie flags, CSRF refusal and sign-out; browser run; `npm test`.

**Master verdict on Task 7 (2026-11-27):** verified and merged. The executor's branch was built before Tasks 14 and 16, so the Master merged it by hand: added `/leaderboard`, `/events`, `/events/:slug` to `src/lib/routes.ts` (leaderboard needs sign-in, events are public), kept `activeEventSlug` in the context, switched the certificate download from the old bearer token to the cookie, and kept `/verify/<code>` from being rewritten to `/`. One hardening change: the same-origin check now also accepts `X-Forwarded-Host`, because nginx without `proxy_set_header Host $host` would otherwise make every sign-in fail with a CSRF error. 87 of 87 tests pass. Browser run on the merged app: signed-out `/leaderboard` goes to `/auth` and back after sign-in; refresh keeps the user; certificate PDF downloads with the cookie; Back/Forward walk `/events` and `/events/next-day`; the cookie is invisible to JavaScript.

**Task 7b (follow-ups):**
1. **Embedding (done by the Master, 2026-11-27, because Brian confirmed the site goes inside ai.kab.ac.ug/indabax):** the server used to send `X-Frame-Options: SAMEORIGIN`, which would have made the browser refuse to show Kabmeet in the club page at all. It now sends `Content-Security-Policy: frame-ancestors 'self' <EMBED_ORIGINS>` (default `https://ai.kab.ac.ug`). `COOKIE_SAMESITE=none` exists for a Kabmeet address outside `kab.ac.ug`. The club page's iframe needs `allow="camera; microphone; display-capture; fullscreen"`. Steps and the iframe snippet: `docs/DEPLOYMENT.md` section 4. Tests: `tests/embed.test.ts`. **Still to do:** test inside a real iframe on the real domain, and inside the iframe check that `Add to calendar`, certificate download and screen share work (downloads and `getDisplayMedia` have extra iframe rules).
2. `document.title` per screen, and a "return to this link" when a signed-out person clicks a gated button.
3. The register limiter (10 per hour per address) makes big test runs fail with 429. Add `KABMEET_TEST=1` to relax it.
4. In the 360 px room the reaction bar covers the first tile and the Mic/Cam buttons. Put it in Task 10.

### Task 17: One-page IT checklist for the video server (`VERIFIED`)
**Why:** camera, microphone and screen share do not work until a LiveKit video server is running and Kabmeet is pointed at it. Brian will hand this page to the university IT team as it is, so IT (system administrators, not developers) must be able to do the job from the page alone. Brian's decisions (do not argue with them): everything stays on the Kabmeet site, **no Google Meet or any other third-party meeting page**, students keep using their Google (@kab.ac.ug) accounts for the portal and that is a separate topic (not in this task).

**Goal:** a checklist IT can read in five minutes, follow without asking us, and tick off, plus a command that tells them in plain words whether it worked.

**Deliverables**
1. **`docs/IT-CHECKLIST.md`**, written to fit on **one printed A4 page** (small headings, tables, no long paragraphs). Plain language; explain every technical word once in a few words. Sections, in this order:
   1. *What this is* (two sentences: a free video server called LiveKit that runs in the background; students never leave Kabmeet; without it camera, microphone and screen share cannot work).
   2. *What we need from IT* (a tick-box list): a machine (Linux, Docker and Docker Compose, public IP, always on, about 2 CPU cores and 2 GB RAM for club-sized sessions, 4 cores for about 50 viewers); two DNS names (`video.<domain>` and `turn.<domain>`, may point at the same machine); a TLS certificate for both; the firewall ports below; who to contact.
   3. *Ports to open* (table: port, protocol, use). Copy them from `docs/DEPLOYMENT.md` and `infra/livekit/livekit.yaml`; they must agree exactly.
   4. *Install steps* (numbered, exact commands, copy-paste ready): generate keys (`docker run --rm livekit/livekit-server generate-keys`), edit `infra/livekit/livekit.yaml`, `docker compose -f infra/livekit/docker-compose.yml up -d`, put https in front of port 7880 (give a **Caddy** example of 5 lines and an **Nginx** example including the websocket upgrade headers).
   5. *Three values to send back to Brian* (table with the exact `.env` names `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, an example of each, and "keep the secret private: send it in person or by a password manager, not in a group chat").
   6. *How to test* (tick boxes with expected result): run the self-check command; open a session as host and turn the camera on; join from a phone on mobile data (not campus Wi-Fi); join from campus Wi-Fi.
   7. *If it fails* (4 to 6 rows: symptom, likely cause, fix), reusing the table in the README section "Live Video: The Video Server You Need (LiveKit)".
   8. *Sign-off* line: name, date, address used.
2. **`docs/IT-CHECKLIST.pdf`**: the same page as a PDF, exactly **one A4 page**, readable at print size (body text at least 10 pt). Generate it with the Chromium that is already in the workspace (Playwright `page.pdf`) from an HTML render of the markdown, and **open the PDF and check the page count is 1** (for example with `pdfinfo` or a PDF reader) before you report. Do not add fonts from the internet; use a clean system sans-serif.
3. **Self-check command `npm run check:video`** (`scripts/check-video.ts`, run through `tsx`). It reads `.env` (and the environment) and prints one plain-words line per check, `PASS` or `FAIL` with the fix: (a) all three `LIVEKIT_*` values are set; (b) `LIVEKIT_URL` starts with `wss://` (warn, not fail, for `ws://localhost` or `ws://127.0.0.1` in development); (c) the key is not the placeholder `REPLACE_API_KEY` and the secret is at least 32 characters; (d) the Kabmeet server can reach LiveKit (`LIVEKIT_API_URL`, or `LIVEKIT_URL` with `ws` turned into `http`) within 5 seconds; (e) a join token can be created. End with one line: `Video is ready` or `Video is NOT ready: N problem(s)`. Exit code 0 only when ready. It must never print the secret. Keep the network part in a small function so a test can use a fake.
4. **Tests** in `tests/it-checklist.test.ts`, added to the `npm test` script: every port number in `infra/livekit/livekit.yaml` and in the DEPLOYMENT.md port table appears in the checklist; every `LIVEKIT_*` name in `.env.example` that the checklist mentions exists in `.env.example`; the checklist file is under 90 lines (one page guard); the check-video logic returns FAIL for empty values, a placeholder key and a short secret, and PASS for a good set (use a fake network function).
5. **Links:** add the checklist to the README (in the Live Video section: "Hand `docs/IT-CHECKLIST.pdf` to IT") and to `docs/DEPLOYMENT.md` section 2. This task also **completes Task 1b item 8** (Nginx or Caddy with `wss://`, and the open ports); tick it off in your report and remove that item from 1b.

**How to run and test:** `bun install`; `npx tsx scripts/check-video.ts` with `.env` empty (expect FAIL lines), then with `LIVEKIT_URL=ws://127.0.0.1:7880 LIVEKIT_API_KEY=devkey LIVEKIT_API_SECRET=<32 characters>` and `livekit-server --dev` running if you can run it (expect PASS); `npm test`; `npx tsc --noEmit && npx vite build`; open `docs/IT-CHECKLIST.pdf` and confirm one page.
**Not in scope:** actually installing LiveKit on a real server, changing any video code in `src/video` or `server/video.ts`, Google Meet or any other meeting service, Google sign-in, the rest of Task 1b.
**Do not:** mention, compare or name any existing university e-learning platform; use emoji as icons; put real keys or secrets anywhere in the repository; invent port numbers or versions, copy them from the files above. If a number in the docs disagrees with the config files, fix the docs to match the config and say so in your report.
**Verify with:** the commands above, plus a screenshot of the PDF page. Report any side fix by name.

### Task 8: Small fixes from the debug run (`VERIFIED`)
Built by the Master on 2026-11-29 (branch `task-8-small-fixes`). Typecheck, build and 126 tests pass; checked in a browser with Google Fonts blocked.

**What changed**
1. **Websocket sign-in.** The token is no longer accepted in the address. A signed-in browser is recognised from its httpOnly cookie (same origin only, as before). Any other client connects, then sends `{event:'auth', payload:{token}}` as its first message and gets `auth:ok`. A **private class** socket waits up to 5 seconds for that message (`AUTH_WAIT_MS` in `server/ws.ts`), then is admitted or closed with code 1008. `auth:refresh` still works as an alias. Test helpers in `tests/*.test.ts` now use the first message; 4 new tests in `tests/reactions.test.ts`.
2. **Fonts.** Oswald (500, 600, 700), Poppins (400, 500, 600, 700) and JetBrains Mono (400, 500), latin subset, are in `public/fonts` (about 118 KB, copied from the `@fontsource` dev dependencies), declared in `src/index.css` with `font-display: swap`; the Google Fonts links are gone and the two most used files are preloaded. Fallback stacks are real (`"Arial Narrow", Impact`, `system-ui`, `ui-monospace`). With Google blocked, zero requests go to Google and headings use Oswald.
3. **IDs.** Every `Date.now()`-based id in `server.ts`, `server/ws.ts` and `server/notifications.ts` (post, session, class, attendance, report, audit, community, client, message, reaction, Q&A, poll, option, caption, task, notification) is now `prefix-<randomUUID()>`. Two items created in the same millisecond used to get the same id. A test checks the UUID form.

**Follow-ups (Task 8b)**
1. Latin subset only. If the club needs characters outside it (for example Amharic or Arabic names), add the other `@fontsource` subsets.
2. Found while testing, goes to Task 6: enrolment in a private class is matched by **university id or email typed at sign-up with no verification**. Duplicates are refused, so only an id nobody has registered yet can be claimed, but whoever registers first with an enrolled id gets into that class and its attendance. Verify ids (for example against a roster upload) before attendance counts for credit.
3. The first-message sign-in means a visitor socket exists briefly before `auth:ok`. Clients should wait for `auth:ok` before sending anything that needs sign-in (messages sent in order right after `auth` are fine).

1. Websocket: authenticate with a first message, not the URL query. Keep the old way working during the change, then remove it.
2. Self-host Oswald, Poppins and JetBrains Mono (woff2 in `public/fonts`, `font-display: swap`) and remove the Google Fonts link. Keep real fallback stacks.
3. Class, session, audit and message IDs: use `randomUUID()`.
**How to run and test:** block `fonts.googleapis.com` in DevTools and confirm headings still use Oswald; check the websocket URL has no token.
**Not in scope:** new fonts, redesign.
**Verify with:** `npm test`, a screenshot with Google blocked.

### Task 9: Campus emoji pack, stickers and microcopy (`VERIFIED`)
Built by the Master on 2026-11-29 (branch `task-9-campus-personality`). Typecheck, build and tests pass; checked in two real browsers at 1280 px and 390 px.

**What exists**
- `src/shared/reactions.ts`: one list of 25 reactions (8 quick + 17 more in three labelled groups), `isAllowedReaction`, `MAX_FLOATING = 30`, `allowBurst` (5 per second per person). The server (`server/ws.ts`) refuses unknown reactions with a message and drops anything over the limit; the client uses the same function.
- `src/shared/stickers.ts` and `public/stickers/*.svg`: 12 original drawn stickers (about 1 KB each), made by `scripts/make-stickers.mjs` (edit the script and re-run it to change them). The server accepts only these ids, sets the chat words itself, and applies the same rate limit. A sticker shows in chat as the image and floats up larger with the sender's name (not when Data Saver is on).
- Reaction popover: "+" button after the 8 quick reactions, three labelled groups, keyboard reachable (focus moves in, Esc closes and returns focus), drawn on the page (a portal) so the stage cannot clip it on phones.
- Friendly lines (`src/lib/microcopy.ts`, `src/components/Emoji.tsx`): greeting on Discover by time of day with the nickname; "Quiet on campus right now" with the next start time; "Be the first to say hello"; "Find your people"; "You are in the register" (private class, first attendance ping); "Thanks for coming" on the ended room; "Vote counted". No emoji in errors, sign-in, admin, nav or buttons.
- Tests: `tests/reactions.test.ts` (list, palette and size of stickers, limit, greeting rules, and a live websocket test that unknown reactions and stickers are refused and a flood is cut to 5).

**Differences from the spec (decided)**
1. The spec said "8 existing + 17 campus (25 total)" but listed only 16 names. Added one to make 25: 📝 Taking notes (Campus life).
2. Profile badges "first session, 5 questions, 10 sessions" are the Task 14 badges (First Session, Question Asker at 3 questions, Explorer at 5 sessions); not duplicated.
3. Old emoji stickers (`kab-heart` and so on) no longer exist; old chat messages that used them show as plain text.

**Follow-ups (Task 9b, small)**
1. Not tested: whether every reaction glyph draws (no box) on Windows, Android and iOS. Test on real devices; if any falls back to a box, remove it from `REACTIONS`.
2. Sticker lettering uses the device's own bold font (`textLength` keeps it inside the label), so it looks slightly different per device. Turn the text into drawn shapes if exact lettering matters.
3. Floating stickers always start at a random horizontal spot; there is no sticker on the Room page tray yet (Watch only).
4. Original spec text, kept for reference:
**Goal:** the site shows personality and belongs to Kabale. Today there are only 8 reaction emojis and almost none elsewhere.

**A. Reaction pack: 8 existing + 17 campus (25 total).** The quick bar shows the first 8; a "more" button (hover or tap) opens a popover with three labelled groups.
- Keep: ❤️ Like, 🔥 Fire, 👏 Clap, 🙌 Celebrate, 😂 Laugh, 😮 Wow, 🚀 Launch, 💯 Hundred.
- **Campus life:** 🎓 Graduate (celebrate a milestone), 📚 Study (this helped me), ☕ Coffee break, 🎒 First day, 🙋 I have a question, 🏆 Win, 🤝 Collab.
- **Tech and AI club:** 🧠 Big brain, 💻 Code, 🤖 AI, 💡 Idea, 🐛 Bug found, ✅ Shipped.
- **Kabale and Africa pride:** ⛰️ Hills (Kabale sits in the hills), 🦍 Gorilla (south-west Uganda), 🌍 Africa. *(Do not use the 🇺🇬 flag: Windows shows it as the letters "UG".)*
- One source of truth: create `src/shared/reactions.ts` (emoji, label, group) imported by **both** the client (`src/components/EmojiReactions.tsx`) and the server whitelist `ALLOWED_REACTIONS` in `server/ws.ts`. Today the server silently turns an unknown reaction into a ❤️ and there is **no rate limit** on reactions, so a script can flood a room. Change it: refuse unknown reactions, and limit each person to about 5 reactions per second (add tests for both).
- Each button has `aria-label` and a tooltip with the label; the popover is keyboard reachable; `Esc` closes it. Cap floating emojis on screen at 30.
- Check the whole set renders on Windows, Android and iOS; if any glyph falls back to a box, drop it from the pack.

**B. Where else emojis belong (one per message, with words):**
- Greeting on Discover by time of day: "Good morning, Brian ☀️" / "Good afternoon ☕" / "Good evening 🌙", using the person's nickname.
- Empty states: no live sessions: "Quiet on campus right now ☕ The next session starts at 16:00."; empty chat: "Be the first to say hello 👋"; no communities joined: "Find your people 🤝".
- Moments: attendance marked: "You are in the register 🎓"; session ended: "Thanks for coming 👏 Replay and notes are ready."; poll sent: "Vote counted ✅".
- Small badges on the profile (first session, 5 questions asked, 10 sessions attended) with an emoji and a plain label.
- **Never** in errors, security messages, sign-in, admin tables, nav or buttons.

**C. Stickers ("swags"), original and hand-made, not emoji.** Draw 12 SVG stickers in the brand palette in `public/stickers/` (about 3 KB each): "Great talk", "Mind blown", "Slides please", "Louder please", "Need a break", "Thank you", "Ship it", "Kabale hills", "IndabaX", "KAB AI", "Cheers", "Well done". The Watch page already has a tray of 6 stickers (`STICKERS` in `WatchPage.tsx`), but they are only emoji with captions. Replace them with the drawn set and keep the existing send flow and types in `types/kabmeet.ts`. A sticker floats up and fades like a reaction, but larger, and shows the sender's name. Sticker ids go through a server whitelist and the same rate limit.
**How to run and test:** two browsers in one session; send each reaction and a sticker from one, see it on the other; run with Data Saver on.
**Not in scope:** user-uploaded stickers, GIF search, animated emoji packs.
**Verify with:** a test that unknown reactions are refused; screenshots of the popover on desktop and phone, of three empty states, of the sticker tray; `npm test`.

### Task 10: A site that feels alive: hover and motion polish (`OPEN`)
**Goal:** the site responds to every hover, tap and wait, without getting slow or noisy. Follow the motion policy in section 3. Test at 4x CPU throttle in DevTools.
1. **Session cards:** on hover lift 4 px with a soft green-tinted shadow; thumbnail zooms to 1.04 inside its frame; a bottom row slides up showing "Watch now" and the viewer count; the same appears on keyboard focus.
2. **LIVE badge** keeps its soft pulse; viewer counts roll to the new number instead of jumping.
3. **Buttons:** press scale 0.97; primary pill gets a Signal Green glow on hover; disabled and busy states are clear (pill pulse from Task 4).
4. **Navigation:** a green underline slides to the active item; the bottom-nav icon on phones bounces once on select.
5. **Room controls:** tooltips on hover and focus with the shortcut ("Mic, M"); active mic and camera get a gentle ring; tiles scale in from 0.96 and fade when a person joins; a raised hand wiggles once; the active-speaker ring eases in and out.
6. **Communities:** hover shows a chip "Next session in 2 h" and a "Join" button sliding up; the member avatar stack fans out slightly.
7. **Lists:** first-load stagger (40 ms per item, at most 8) once per visit; skeleton shimmer while loading (Task 4).
8. **Page changes:** 150 ms fade and 8 px slide between routes. Scroll reveals on the home page only, once.
9. **Numbers:** count up once for attendance and totals.
10. **Toasts:** slide in and out, with a thin progress line showing time left.
11. **Dark mode:** hover glows use Signal Green at about 20 percent alpha; check contrast.
12. Add a single `motion` section in the CSS tokens (durations, easings) so every effect uses the same values; add a Data Saver rule that disables items 1, 4, 8, 9 and 10.
**How to run and test:** desktop (mouse), phone emulation (touch, no hover), `prefers-reduced-motion: reduce`, Data Saver on; record screenshots or a short screen capture of each.
**Not in scope:** sound effects, 3D, custom cursors, parallax, confetti.
**Verify with:** no layout shift when hovering; 60 fps on the 4x throttle for the card grid; a screenshot set for reduced motion; `npx tsc --noEmit && npx vite build && npm test`.

### Later (the Master opens these when ready)
Broadcast mode for 150+ viewers (HLS for the audience), live captions (Whisper), host analytics, notification emails, accessibility audit, load test with `k6`, recording and replay storage.

---

## 8. Review checklist (what the Master checks before `VERIFIED`)

- [ ] The Master re-ran the checks, not only read the report.
- [ ] The server enforces the rule, not just the UI.
- [ ] Input validated and capped; no secrets committed.
- [ ] Works at 360px, light and dark, reduced motion, Data Saver.
- [ ] Uses tokens and the brand fonts; looks hand-made; emoji and motion policies followed.
- [ ] `npx tsc --noEmit`, `npx vite build` and `npm test` pass; CI is green.
- [ ] The report states what was run and what was not.
- [ ] Commits are small and clearly named; no unrelated changes.
- [ ] README and docs claim only what actually works.

---

## 9. Master notes and decisions log

- 2026-11-24: Master reviewed the repo; Phases A (hardening), B (cleanup), C (tests and CI) merged to `main`.
- 2026-11-24: Master's browser debug run found the missing video, the refresh sign-out and the websocket token in the URL; these became Tasks 1, 7 and 8.
- 2026-11-25: **Task 1 review (Master).** Branch `task-1-livekit-video` accepted and merged to `main`. Re-ran: typecheck clean, `npm test` 18 of 18, build ok, and my own two-browser end-to-end against a real LiveKit 1.9.4 (camera, microphone, screen share, non-speaker blocked, approve-while-connected). All the report's claims held. Good catches by the Executor: the websocket size limit I set in Phase A (64 KB) would have dropped slide sharing; now 640 KB with a test. Open items were turned into Task 1b and section 6.
- 2026-11-25: Adopted the Executor's suggestions: every task now has *How to run and test*, *Not in scope*, *Verify with*; known cross-cutting issues moved to section 6; reports must name side fixes; a quick start at the top.
- 2026-11-25: Emoji rule changed (section 3). Brian wants more campus personality, so emojis are welcome as content, not as icons. Added Tasks 9 (emoji pack, stickers, microcopy) and 10 (hover and motion).
- 2026-11-25: **Task 4 done by the Master** (Kabmeet Loading Kit artifact). Six moment loaders plus staged waits, checked in a browser with throttled APIs; typecheck, build and 18 of 18 tests pass. Decision: Signal Prism stays the single page loader, `TopNetworkBar` is the top thread, and slow-network messaging is not duplicated (AppShell banner owns the Data saver offer). Follow-ups in Task 4b.
- 2026-11-25: **New ideas added after research** (LiveKit Egress, higher-ed streaming feature lists, PWA offline and push practice, event engagement tools): Tasks 11 to 16. Order puts offline (15) before recordings (11) because campus networks drop first.
- 2026-11-26: **Task 14 done by the Master** (badges, weekly streaks, opt-in leaderboard, host session stats). See the Task 14 section for the rules decided. Browser check caught one bug before shipping: the Host Panel's connection was counted as a viewer and earned a badge. Fixed with `?monitor=1`, covered by a test. **Next executor: Task 16** (brief is in its section). Master verifies when Brian says so.
- 2026-11-26: **Task 16 verified and merged** (events, hackathon, certificates). Executor's report was honest and complete. Two Master fixes on top (verify-page date, longer certificate codes). Note: an unreviewed branch `task-7-urls-session` (real URLs, cookie sign-in, CSRF) is on GitHub; review it next because Tasks 14 and 16 added routes it must include.
- 2026-11-27: **Task 7 verified and merged** (real URLs, cookie sign-in, CSRF). Merged by hand with Tasks 14 and 16, plus a proxy-host hardening and `/verify` fix. 87 of 87 tests. See Task 7 verdict and 7b.
- Open decision for Brian: Task 3 (one codebase at the root, recommended).

---
- 2026-11-28: **Embedding and Tasks 14b and 13 done by the Master.** Embedding in `ai.kab.ac.ug/indabax`: `X-Frame-Options` replaced by CSP `frame-ancestors` (`EMBED_ORIGINS`), checked in a real iframe. 14b items 1 to 6 fixed. Task 13 built: bell, per-type switches, quiet hours, Web Push on top (needs VAPID keys). 107 tests pass; browser-checked at 1280 px and 390 px. Real phone delivery still to test on the real domain (13b item 2). Order of work is now 8 > 1b > 4b > 9 > 10 > 15 > 6 > 11 > 12 > 2 > 3.
- 2026-11-29: Brian decided: all video stays on the Kabmeet site (no Google Meet, no page swap); students use Google accounts for the university portal, which is separate. The university must host LiveKit, so Task 17 (one-page IT checklist, PDF and `npm run check:video`) was added first in the order. README got a Live Video section.
- 2026-11-29: **Task 9 done by the Master** (reactions, stickers, friendly lines). See the Task 9 section for what differs from the spec.
- 2026-11-29: **Task 8 done by the Master** (websocket first-message sign-in, self-hosted fonts, UUID ids). Flagged for Task 6: private class enrolment trusts an unverified university id.

## 10. Executor reports (executors write below this line)

Template, newest report on top. Be honest and specific.

```
### Report: Task <n>, <date>, <model name>
Branch: task-<n>-<name>
Side fixes outside the task (name them): ...
Done:
- ...
Half-done (and exactly where I stopped):
- ...
Could not run / not verified:
- ...
Problems or things that look wrong elsewhere:
- ...
Suggestions:
- ...
Verify with: <the exact commands>
Ready for review: yes / no
```

### Report: Task 17, 2026-11-29, Claude Sonnet 5.5 (Executor)
Branch: task-17-it-checklist (cut from origin/main 06aceea; my local `main` was an old unrelated branch, so I did not use it)
Side fixes outside the task (name them): none in product code. Also in PROMPT.md: removed item 8 from Task 1b (as the brief says). `bun install` was needed once because `web-push` was missing from node_modules (typecheck failed on it before that; not a code problem).
Done:
- `docs/IT-CHECKLIST.md`: 79 lines, the eight sections in the brief's order, plain words, every technical word explained once. No emoji, no third-party meeting service named.
- `docs/IT-CHECKLIST.pdf`: built with Playwright Chromium from an HTML render of the markdown (`npx tsx scripts/build-it-checklist.ts`). Checked: `pdfinfo` says Pages: 1, A4 (594.96 x 841.92 pt); I looked at the rendered page. Body text 10 pt, tables 10 pt, code blocks 8.5 to 9 pt, Liberation Sans (system font, nothing from the internet). The build script refuses to write the PDF if it is not exactly one page, and stores a fingerprint of the markdown in the PDF so a test notices a stale PDF.
- `npm run check:video` (`scripts/check-video.ts`): five checks as in the brief, one `PASS`/`FAIL`/`WARN` line each, ends with `Video is ready` or `Video is NOT ready: N problem(s)`, exit 0 only when ready, never prints the secret. Network parts (`reach`, `makeToken`) are a small replaceable object. Failures are translated to plain words (DNS, nothing listening, 5 second timeout, certificate).
- `tests/it-checklist.test.ts` (19 tests, added to the `npm test` script): every port in `livekit.yaml` and in the DEPLOYMENT.md table is in the checklist; the image version in the checklist equals the one in `docker-compose.yml`; every `LIVEKIT_*` name exists in `.env.example`; under 90 lines; eight sections in order; PDF is one A4 page and built from the current markdown; check-video logic with a fake network (empty, placeholder key, placeholder secret, short secret, good set, ws:// rules, address choice, unreachable, token failure, secret never printed); one run of the real command with empty values (exit 1). I broke the checklist on purpose (changed 5349) and the port, DEPLOYMENT and stale-PDF tests failed, then restored it.
- Links added: README Live Video section ("Hand `docs/IT-CHECKLIST.pdf` to IT", plus a self-check step), `docs/DEPLOYMENT.md` section 2.
- Task 1b item 8 is done (Nginx and Caddy with `wss://`, and the ports); removed from 1b.
- Last run: `npx tsc --noEmit && npx vite build && npm test`: all pass, 126 tests, 0 fail.
Half-done (and exactly where I stopped):
- Nothing cut.
Could not run / not verified:
- No real LiveKit: this workspace has no Docker daemon and no `livekit-server` binary. I ran `check:video` against a small local HTTP stub (all five PASS with a `ws://127.0.0.1` URL, exit 0) and against a closed port (FAIL, exit 1). It has not been run against real LiveKit or a real `wss://` address; the token step uses the same SDK as the server, so it should hold, but not proven.
- The Caddy and Nginx examples and the install steps were not run on a real machine. Nginx and Caddy syntax was copied from the usual patterns, not tested.
- The check only tests signalling from the Kabmeet server. It cannot test the video ports (UDP) or TURN; it says so in its output and the checklist's browser tests cover that.
Problems or things that look wrong elsewhere:
- The brief says "edit `infra/livekit/livekit.yaml`", but `infra/livekit/docker-compose.yml` also hard-codes the certificate folder `/etc/letsencrypt/live/turn.example.ac.ug`. If IT only edits the yaml, the TURN certificate mount points at a folder that does not exist. The checklist step 2 tells them to change both files. Master may want to make the compose file read the name from an environment variable.
- The placeholder secret in `livekit.yaml` (`REPLACE_WITH_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS`) is longer than 32 characters, so a length check alone would pass it. `check:video` also rejects any key or secret that starts with `REPLACE`.
- Ports: README's firewall table lists 443 (proxy) and not 7880, DEPLOYMENT.md lists 7880 and not 443. Both are right for different layers, so the checklist lists both (443 for browsers, 7880 behind the proxy). I did not change the README or DEPLOYMENT tables. `docker-compose.yml` uses host networking, so 7880 is also reachable directly on the machine unless the firewall blocks it; the checklist does not say to block it. Master to decide.
- `livekit.yaml` has no `redis`, so this setup is a single LiveKit node; fine for the capacity in the brief.
- Port 7880 and image `v1.9.4` come from the config files; the CPU and RAM figures come from the brief and DEPLOYMENT.md. No number was invented.
- The PDF builder needs Playwright, which is not a project dependency (it is large). It is found through NODE_PATH on machines that have it, and the script says so in its header. The committed PDF is what IT receives; rebuild only when the markdown changes (the test tells you).
Suggestions:
- Task 1b next, then Task 8 as in the order of work.
- Before handing the PDF to IT, Brian should read it once for names: it uses `video.kab.ac.ug` as an example address and `<domain>` in the list of DNS names.
Verify with: bun install && npx tsc --noEmit && npx vite build && npm test; npx tsx scripts/check-video.ts (expect FAIL lines with an empty .env); pdfinfo docs/IT-CHECKLIST.pdf (Pages: 1)
Ready for review: yes

### Report: Task 16, 2026-11-26, Claude Sonnet 5.5 (Executor) | Master verdict: VERIFIED (2026-11-26)
Branch: task-16-events (from main 333c7e6; pushed; main untouched)
Side fixes outside the task (name them): none. Added dependency `pdf-lib` (package.json, bun.lock).
Done:
- Step 1, events: `server/events.ts` (list, detail by slug, create, edit, draft/published, private-class sessions hidden), `src/shared/events.ts`, Events nav link and mobile tab, EventsPage, EventPage (schedule by day in Kabale time, speakers, countdown, "Add to calendar" .ics with 15 min alarm), EventEditor, "Event soon" card on Discover.
- Step 2, hackathon: teams (max 5, join by code), submission link, demo slots, judges added by email, scoring on four criteria, host-only reveal, ranking with tie handling. Judges see all teams; scores and comments are private until reveal; team code is visible only to team members and the host.
- Step 3, certificates: PDF (pdf-lib, A4 landscape) for ATTENDANCE (attended at least 50% of the event's public sessions, from Task 14 engagement data), WINNER and RUNNER_UP (revealed ranking, no attendance needed). Code `KAB-YYYY-XXXX`, same code on repeat downloads, public `GET /api/verify/:code` (rate limited, returns only name, event, date, kind). Certificate card on the event page and a public `/verify/<code>` page.
- `tests/events.test.ts`: 32 tests, in the npm test script.
- Last run on the final commit: `bun install`, `npx tsc --noEmit`, `npx vite build`, `npm test` all pass (65 tests, 0 fail).
Half-done (and exactly where I stopped):
- Nothing cut. The certificate card and verify page got only a build/type check, not a browser run.
Could not run / not verified:
- Certificate UI and /verify page not clicked through in a browser. Certificate PDFs were rendered to PNG and checked by eye (attendance and winner variants).
- Names with characters outside Latin-1 print as "?" in the PDF (standard fonts only).
- Verified at 360 px for the events pages; at 390 px signed in there is a sideways scroll that comes from the existing header (about 399 px wide), not from this task.
Problems or things that look wrong elsewhere:
- Task 7 is not merged, so there are no URL routes. Events use `AppRoute` 'events' | 'event' plus `navigate(route, {eventSlug})`; `/verify/<code>` is matched in App.tsx from window.location. This will conflict with Task 7 and needs a merge pass; no deep links to events until then.
- Mobile tab bar went from 4 to 5 tabs (grid-cols-5).
- Verify code has only 4 random characters, so it can be guessed. Mitigated by 40 requests per minute per IP and by exposing only name, event, date and kind. Master to decide if it should be longer.
Decisions for the Master to check:
- Hosts edit only their own events; admins edit any.
- Winners need no attendance.
- Judge comments are never shown after reveal; reveal cannot be undone.
- Judges are added by email, so a host can learn whether an email has an account.
- Judges may also be on a team.
- Certificate name is stored at issue time and does not change if the profile changes.
Suggestions:
- Merge Task 7 first or next, then move events and verify to real URLs.
Verify with: bun install && npx tsc --noEmit && npx vite build && npm test
Ready for review: yes

### Report: Task 7, 2026-11-25, Claude Sonnet 5.5 (Executor) | Master verdict: VERIFIED (2026-11-27)
Branch: task-7-urls-session (from main b8fec26)
Side fixes outside the task (name them): the client no longer holds an `accessToken` at all (`ClassesPage` CSV export and `useSessionRealtime` used it; both now use the cookie). The context exposes `signedIn: boolean` instead of `accessToken`.
Done:
- **Cookie session** (`server/session-cookie.ts`, wired in `server.ts`): login, register and claim-admin set `kab_session` (httpOnly, SameSite=Lax, Path=/, Max-Age = token life, `Secure` whenever the request is https via `trust proxy`, or `COOKIE_SECURE=1`) and `kab_csrf` (same flags minus httpOnly). `resolveAuthUser` reads the Bearer header first, then the cookie, from the same token table, so nothing else changed. Logout clears both cookies. `/api/auth/session` clears a cookie that matches no sign-in and re-issues a lost CSRF cookie.
- **CSRF** (`csrfGuard` on `/api`): any non-GET request that has no Bearer header but has a session cookie must (1) have an `Origin` equal to `Host` if an Origin is sent and (2) send `X-CSRF-Token` equal to the `kab_csrf` cookie (timing-safe compare), else 403 `{code:'CSRF'}`. Login, register and claim-admin skip the token check (no token exists yet) but keep the origin check. Bearer clients are unchanged (browsers never add that header themselves).
- **Websocket**: accepts the session cookie on the handshake, only when `Origin` matches the host (stops cross-site websocket hijacking). The old `?token=` query still works until Task 8 removes it. The client no longer puts a token in the URL.
- **URL routing** (`src/lib/routes.ts`, `KabmeetContext.tsx`): `/`, `/communities`, `/communities/:slug`, `/watch`, `/watch/:id`, `/room/:id`, `/classes`, `/host`, `/profile`, `/admin`, `/auth`. The address bar is read at start-up, Back/Forward work (`popstate`), unknown addresses become `/`. `navigate()` now pushes history and has `replace`. Session ids are validated (`[A-Za-z0-9_-]{1,80}`).
- **Return-to link**: a signed-out visitor who opens `/room/:id`, `/classes`, `/host`, `/profile` or `/admin` is sent to `/auth` (replacing history, so Back does not bounce) and, after sign-in, to the exact link. Only our own known paths are accepted as a return target (`safeReturnPath` refuses `//host`, `https://...`, `/auth`, junk). `/watch` stays public as before.
- **Tests** (+20, `npm test` is now 38): `tests/session.test.ts` (cookie flags, Secure behind `X-Forwarded-Proto: https` and not on plain http, refresh restores the session, bad cookie cleared, CSRF missing/wrong/right header, cross-site Origin refused, login with stale cookie, Bearer unaffected, sign-out clears both cookies and invalidates the old one, sign-out without CSRF refused, websocket accepts the cookie from our own origin, ignores it from another origin, visitors cannot post) and `tests/routes.test.ts` (parse/build round trip, malformed ids, safe return paths).
- Docs: `docs/DEPLOYMENT.md` section 3 (proxy headers, `Secure`), `.env.example` `COOKIE_SECURE`.
Half-done (and exactly where I stopped):
- `document.title` is not changed per screen; `/watch` without an id keeps using the last active session id.
- Auth screen opens on the "Setup Admin" tab on a fresh server (unchanged behaviour); I had to claim the admin first when testing.
Could not run / not verified:
- Ran: `npx tsc --noEmit`, `npx vite build`, `npm test` 38/38. Browser (headless Chromium, built app, 1280 and 360 px): signed-out `/room/sess-ml-python` goes to `/auth`; sign-in returns to `/room/sess-ml-python`; refresh keeps the user and the page; `kab_session` is httpOnly + Lax and invisible to `document.cookie`; `localStorage` empty; Classes then Back then Forward move through `/classes`, `/room/...`, `/classes`; PATCH without the CSRF header is 403 and with it 200; `/nonsense` becomes `/`; sign-out clears the cookie and `/profile` then redirects to `/auth`; no page errors.
- NOT run: a real https reverse proxy (the `Secure` flag is tested only through the `X-Forwarded-Proto` header), Firefox/Safari, two devices, cookie behaviour when the site is embedded, a hard 7-day expiry.
Problems or things that look wrong elsewhere:
- In the 360 px room, the reaction bar floats over the video grid and the controls row, so the first tile and the Mic/Cam buttons are partly covered until the bar is collapsed (seen in my screenshot; it also says "0 in room" while connected). Not caused by Task 7. Suggest adding to Task 10 or 1b.
- Sign-out and sign-in always end on Discover; the old `navigate('auth')` calls in pages (Watch, Communities) do not set a return link. A follow-up could set it when a signed-out person clicks a gated action.
- The register limiter (10 per hour per address) makes test suites that register many users fail with 429; my tests share one student. Worth a `KABMEET_TEST=1` relaxation if later tasks need many users.
- `ws.ts` has no CSRF-like check for the old `?token=` path; it disappears with Task 8.
Suggestions:
- Task 8 can now delete the `?token=` query and use the cookie, or a first message, with no client change besides `useSessionRealtime`.
- Task 1b item 2/3 (ws close and approval restore) touch `server/ws.ts` near my edit to the connection handler (first ~15 lines of `wss.on('connection')`); expect a small merge conflict.
- Add one line to each task: "Does this change who can reach the route? Add a test in `tests/session.test.ts`."
Verify with: `npm test` (38 pass), `npx tsc --noEmit && npx vite build`; browser: sign out, open `/room/sess-ml-python`, sign in, refresh, Back.
Ready for review: yes

### Report: Task 1, 2026-11-24, Claude Sonnet 5.5 (Executor) | Master verdict: VERIFIED (2026-11-25)
Branch: task-1-livekit-video (from main 9a1dd14)
Side fixes outside the task: websocket `maxPayload` raised from 64 KB to 640 KB (slide sharing was dropping the connection).
Done:
- `server/video.ts`: provider-neutral `VideoProvider` interface + `LiveKitProvider` + `NoVideoProvider`. One LiveKit room per session (`kabmeet-<sessionId>`), identity = user id (two tabs replace each other), 10-minute tokens, `canPublishData:false`. Admin calls (update rights, remove, close room) are best effort with a 4 s timeout so a dead media server never blocks a host click.
- `POST /api/sessions/:id/video-token` in `server.ts` (auth, `canUserAccessSession`, rate limit 240/min). Order of checks: 404, 403 outsider, `{configured:false}` if no LiveKit, 409 session ended, 403 `WAITING` for waiting-room guests, 403 `NOT_IN_ROOM` for people who have not joined and are not auto-admitted. `canPublish` = host/moderator/lecturer/admin/SPEAKER, or a MEMBER only after `room:approve_speaker`. Host mute removes the MICROPHONE source (camera and screen stay).
- `server/ws.ts`: exported `isAutoAdmitted`, `getRoomSeat`; approve/demote/mute call `updateParticipant` live, remove_peer calls `removeParticipant`, end_for_all calls `deleteRoom`.
- Client: `src/video/useRoomVideo.ts` (connect, publish/unpublish, remote tracks per user id, active speakers, Data Saver = no video subscriptions, token retry) and `src/video/RemoteVideo.tsx`. `RoomPage.tsx` publishes the existing camera/mic/screen captures and shows remote tiles, active-speaker ring, and a status line. Waiting room, raise hand, host controls, shortcuts, slides, captions untouched. Turning the mic off now stops the mic track.
- `.env.example` (LIVEKIT_*), `infra/livekit/livekit.yaml` + `docker-compose.yml`, `docs/DEPLOYMENT.md` (ports, TURN on campus).
- `tests/video.test.ts` (11 tests): signed-out 401, unknown 404, outsider 403, enrolled student `canPublish:false`, NOT_IN_ROOM, 10-min expiry, WAITING then admit then approve then mute then demote read from the token claims, self-approve refused, 300 KB slide over ws, ended session 409, app with no LiveKit returns `{configured:false}`.
Half-done:
- Tile grid still uses the 1/2/3-column reflow; no cap at 12 tiles and no pinned screen-share layout (now Task 1b).
- Data Saver only stops video downloads, it does not lower what a speaker sends (now Task 1b).
Could not run / not verified: microphone and screen share end to end, two real machines, mobile browsers, TURN and campus firewalls, more than 2 people, reconnect after a network drop, a real `wss://` proxy. (The Master later ran microphone and screen share on one machine: both worked. The rest is still untested.)
Problems or things that look wrong elsewhere: moderation uses the global role; class allowlist matched on email text only; speaker approval lost on websocket reconnect; `package.json` esbuild conflicts with Vite 8 under npm. (All moved to section 6.)
Suggestions: add "how to run and test", "not in scope", "verify with" to each task, a known-issues section, and ask executors to name side fixes. (All adopted, see section 9.)
Verify with: `npm test` and `npx tsc --noEmit && npx vite build`.
Ready for review: yes
- 2026-11-29: **Task 17 verified and merged by the Master** (PDF is one page, `check:video` fails clearly when unset, 145 tests pass).
- 2026-11-30: **Task 1b done by the Master** (video retry stop, leave closes video, seat memory across reconnect, 12-tile cap and pinned share, camera preview without LiveKit, memoized hook, Data Saver sender).
