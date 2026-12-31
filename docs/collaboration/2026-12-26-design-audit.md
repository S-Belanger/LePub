# 2026-12-26: Whole-game design audit (report only)

## Contributors and starting state

- User/contributor names actually known: Nazim (requester, GitHub `maisoncastro`).
- Assistant/tool identities actually known: Claude Code in a cloud session, model Claude Fable 5.2
  (`claude-fable-5-2`), effort set to high after the user's second message. Three subagents
  (same harness, general-purpose) were used for the mechanical checks listed below.
- Date/time/timezone: 2026-12-26. Times below are UTC from the container clock. The user's local
  timezone was not recorded in this file.
- Branch / starting HEAD / upstream: cloned `main` at `23f31f01e0f830436275128119b4e452ebd1a102`,
  equal to `origin/main` at clone time. Work branch `claude/project-thread-agcudw` created from it.
- Existing local work to preserve: none. The clone was clean.
- Authorization and task scope: a review that reports findings and recommendations. No game code,
  asset, test or tool in the shipped game was changed. Only files under
  `docs/game-audit/2026-12-26/`, this record, `CHANGELOG.md` and `HANDOFF.md` were added or edited.

## Conversation and prompt journal

### Time not recorded: Nazim: request (exact quotation)

- Exact text: "Do a complete sweep via Fable 5.2 (via opening a thread) of the whole game, regarding
  dynamics, point system, and everything (think of anything I might've missed)"
- Action taken and why: read the request as a design and balance audit of the whole game.

### Time not recorded: project coordinator (another Claude session): note (exact quotation)

- Exact text: "The game is in the S-Belanger/LePub repository. I read this ask as a review that
  reports findings and recommendations, not as a request to change the code. You are already running
  on Fable 5.2, as Nazim asked."
- Action taken and why: adopted that reading. No code changes.

### Time not recorded: Nazim: instruction (exact quotation)

- Exact text: "Use subagents just for the easy parts, the more complex utilize Fable on High"
- Action taken and why: set effort to high. Delegated three mechanical checks to subagents and kept
  the balance and design analysis in the main session.

### About 17:30 to 18:30 UTC: assistant: progress, decisions, results (summary, not verbatim)

- Read all gameplay logic in `game.js` (8,610 lines), `src/regulars.js`, `src/collision-routing.js`,
  `src/input.js`, `tests/smoke.js`, `HANDOFF.md` and the 2026-10-10 audit.
- Subagent 1 (summary of brief): run every Node suite at HEAD, several times, and list what the
  suites do not cover. Result: 11 of 11 suites pass, 9 runs, 0 failures. Martine and Ian have no
  tests. The bathroom is covered only by the smoke test.
- Subagent 2 (summary of brief): compare the in-game help, README and CLAUDE.md against the code.
  Result: the help omits most rules; CLAUDE.md is stale (script count, line count, missing modules
  and characters, several numbers). 34 spot-checked constants match.
- Subagent 3 (summary of brief): check dialogue and sound coverage. Result: 178 lines, 27 exchanges,
  40 categories, none missing or unused; 21 categories have three variants or fewer; all 31 sound
  cues defined and used; two lines flagged for the owner to decide on.
- The exact subagent prompts were not kept. The summaries above are faithful to their scope.
- Built a headless harness (now `docs/game-audit/2026-12-26/sim/`) and ran 36 bot games.
- Decision: publish the report as a Claude Doc for the user and a condensed copy in the repository.
- Decision: push the branch and not open a pull request, because the user asked for a report.
- The push was refused (see Publication). Fallback files were handed to the user instead.

### 2026-12-26 18:45 UTC: Nazim: screenshot, no text

- Summary: a screenshot of the GitHub connector page showing the account connected and the Claude
  GitHub App installed on his personal account only.
- Action taken and why: retried the push (refused again, HTTP 403) and explained that the app must
  be installed on the account that owns the repository. Offered three routes: owner installs the
  app, push to a fork, or apply the patch by hand.

### 2026-12-31 18:50 UTC: Nazim: update (exact quotation)

- Exact text: "He said it's done"
- Action taken and why: read as the repository owner having installed the app. Pushed the branch.
- Result: push accepted as a new branch. Remote verified at
  c7acc1f321128376954fd08b9b08fd091ba71999 by `git fetch origin claude/project-thread-agcudw`,
  equal to local HEAD. `origin/main` unchanged at 23f31f0. No pull request opened.

## Implementation and evidence

- Files changed and purpose:
  - `docs/game-audit/2026-12-26/README.md`: condensed report.
  - `docs/game-audit/2026-12-26/sim/*.js`, `sim/README.md`: bot harness and scan scripts.
  - `docs/game-audit/2026-12-26/sim/results/*`: raw output quoted by the report.
  - `docs/collaboration/2026-12-26-design-audit.md`: this record.
  - `CHANGELOG.md`, `HANDOFF.md`: index entry and checkpoint.
- Method and material decisions: the real game scripts run in a Node `vm` context with a seeded
  `Math.random`; a bot steers through `touchMove` and `handleInteract()`; 30 ticks per second.
  Three bot profiles: fast blind, fast dodging (with cigarette packs), casual dodging.
- Failed/rejected attempts and correction:
  - First bot run timed out because route planning ran every tick. Fixed by deciding every 0.35 s.
  - A suspected hunter soft-lock was the shift tally board waiting for a key press. Not a bug.
  - The first floor scan started the hunter inside a stool collider, so every result was invalid.
    Starts are now filtered with `collidesAt`.
  - Run D (serve only the regulars) is not a valid strategy because the bar hands over the oldest
    order. Kept as a record of an idle player's night, labelled as such.
  - The first cellar bot stood still and was stuck for minutes at shift 10. A dodge was added.
  - E1 seed 12: the bot wedged itself against the east wall and stopped serving. Excluded from
    scores. It led to finding a third hunter-proof nook.
  - The 4 px floor scan filtered spots by the route planner, which hides nooks the Doe can only
    slide into. `nooks.js` replaces that filter with a physical flood fill, but it was stopped
    after 20 minutes without finishing. The wall nooks were listed with `walls.js` instead.
- Source/provenance/prompt records: no image tools used. No external prompts beyond the subagent
  briefs summarised above.
- Evidence captures/reports: `docs/game-audit/2026-12-26/sim/results/`.

## Checks

| Timestamp | Command/check | Environment | Actual outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-26, time not recorded | All 11 `node tests/*.js` suites, 9 runs | Cloud container, Node 22, HEAD 23f31f0 | PASS, 0 failures (run by subagent) | Subagent report, not stored |
| 2026-12-26 17:50 to 18:03 UTC | 36 bot games (`run.js`, `run2.js`) | Same | Completed | `sim/results/bots-*.jsonl` |
| 2026-12-26 18:02 to 18:10 UTC | Floor scan, 2,121 spots (`scan3.js`) | Same | Completed | `sim/results/floor-scan-*.json` |
| 2026-12-26 about 18:12 UTC | Lane jam count (`jam2.js`), shifts 1, 5, 9 | Same | 8 jams in 180 trials | `sim/results/lane-jam-*.json` |
| 2026-12-26 about 18:00 UTC | 3,000 forced Nazim orders (inline script) | Same | 0 spills, 0 alcohol served at the last stage | Quoted in the report |
| Not run | Any real browser, any phone, any human playtest | | Not run | |

## Publication and handoff

- Current local status / untracked files: see Git history for this commit.
- Implementation commit: see Git history after committing this record.
- Push command and actual outcome: `git push -u origin claude/project-thread-agcudw` at
  2026-12-26 18:27 UTC. REFUSED, HTTP 403: "Claude doesn't have GitHub access to S-Belanger/LePub
  for your organization." Nothing was published to GitHub.
- Independent remote verification command / SHA / time: `git fetch origin
  claude/project-thread-agcudw` returned "couldn't find remote ref". The branch does not exist on
  the remote.
- Fallback: a zip of `docs/game-audit/2026-12-26/` and a `git format-patch` file of the commit were
  saved to the project's shared files for the user.
- Remote CI: not checked.
- Deployment/live asset verification: not performed. Nothing deployable changed.
- Limits, unfinished work and next step: no human playtest; bots overstate reaction-based survival.
  Next step is the owner's decision on the recommendations in the report.
- Final user-facing outcome and handoff checkpoint: report delivered as a Claude Doc titled
  "Le Pub design audit"; condensed copy at `docs/game-audit/2026-12-26/README.md`.
