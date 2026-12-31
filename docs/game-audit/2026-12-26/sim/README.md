# Bot harness for the 2026-12-26 design audit

Analysis code only. Nothing in the game loads these files, and they change no game state on disk.

`runtime.js` boots the real game in a Node `vm` context with a seeded `Math.random`. It reuses the
runtime setup at the top of `tests/smoke.js`, so it follows the script list there. If that file's
layout changes, `runtime.js` throws with a clear message.

## Files

| File | What it does |
| --- | --- |
| `runtime.js` | `boot(seed)` returns `{ context, debug, run(code) }` for one game instance. |
| `bot.js` | In-context player. Steers with the same stick input and interact call a person uses. Config: `evade` (`none` or `local`), `useCigs`, `serve`, `think` (pause after each action, seconds), `fleeR`. Metrics land in `BOT.m`. |
| `run.js` | Batch runner. One JSON line per seed. |
| `run2.js` | Same, with spill attribution (Nazim or Alex), Nazim's time at the last stage, and a score sample every 30 s. |
| `summ.js`, `agg.js` | Summaries of `run.js` and `run2.js` output. |
| `scan3.js` | Floor scan. A motionless Doe on a grid, the hunter forced to chase from the two farthest valid starts. Shardable. |
| `nooks.js` | Flood fill of every spot the Doe can physically stand in (2 px lattice, real collision), then a list of spots where the hunter has no chase route, then a dynamic check. |
| `walls.js` | Both side walls at 2 px steps: spots where the hunter's chase route is empty. This is the scan that lists the four nooks. |
| `focus.js` | Long repeated trials around one candidate spot. |
| `jam.js`, `jam2.js` | Trace and count the hunter's jam in the lane east of the bar stem. |
| `results/` | Raw output of the runs the report quotes. |

## Running it

From this folder, with Node 18 or later:

```
node run.js  '{"serve":"all","evade":"none","think":0.5}' 8 1500                      # fast, blind: seeds 1 to 8, 1500 s cap
node run.js  '{"serve":"all","evade":"local","think":0.5,"useCigs":true}' 5 1500     # fast, dodging
node run.js  '{"serve":"all","evade":"local","think":1.5}' 5 1500                    # casual, dodging
node run2.js '{"serve":"all","evade":"local","think":1.5,"useCigs":false}' 21,22,23 1500   # instrumented: seed list
node summ.js results/bots-A.jsonl results/bots-B.jsonl results/bots-C.jsonl
node scan3.js 4 1 25 0 4      # step, shift, seconds per trial, shard, shard count
node nooks.js 1 15            # shift, seconds per dynamic trial
node jam2.js 1                # shift
```

A 25 minute game takes about one minute of CPU.

`nooks.js` was stopped after 20 minutes without finishing during the audit, so no result from it is
in `results/` and the report does not rely on it. The four wall nooks in the report come from
`walls.js` plus dynamic confirmation with `jam.js`. An interior pass at 2 px that does not depend on
the route planner is therefore still open; the 4 px scan (`scan3.js`) found no interior nook.

## Limits

- The bot clicks perfectly and plans badly. It overstates reaction-based survival and understates
  route planning. Use it to compare a rule before and after a change, not to predict a person's score.
- The bot can wedge itself against the east wall (E1 seed 12). That game is excluded from scores in
  the report.
- `serve: "regulars"` does not work as a strategy, because the bar hands over the oldest order.
- `bot.js` gained cellar-ghost dodging partway through the audit. Runs A, B and C were produced
  before that change and E1 to E3 after it, so a rerun will not reproduce A, B and C exactly.
