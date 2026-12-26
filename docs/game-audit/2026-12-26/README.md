# Design audit, 2026-12-26

A review of the whole game's dynamics and point system at `main` commit `23f31f0`. Findings and
recommendations only. No game code, asset or test was changed.

The full report with every table was delivered to Nazim as a Claude Doc titled "Le Pub design
audit". This file is the condensed copy that travels with the repository. The bot harness and the
raw results are in [`sim/`](sim/README.md).

## How it was tested

- Read all gameplay logic in `game.js` (8,610 lines) and `src/regulars.js`.
- Ran the unmodified game headless in Node with a seeded random generator and played 36 bot games
  (about 10.7 hours of simulated play) with three profiles: fast and blind to the hunter, fast and
  dodging, casual and dodging.
- Scanned 2,121 standing spots with a motionless Doe and a forced chase, then both side walls at
  2 px steps.
- Direct tests of single rules (3,000 forced Nazim orders, 180 forced chases through the bar lane).
- All 11 Node suites pass at this commit (9 runs, 0 failures).
- Not done: no human playtest, no real browser, no phone. Feel, readability, audio and art were not
  judged.

## The five findings that matter most

1. **A run has no ending and the shift target has no stakes.** A shift closes the instant the
   target is reached. Fast bots cleared shift 1 in 22 to 29 s. Missing a target costs nothing. A
   careful player never dies, and a score is only saved on death.
2. **The hunter is not a threat.** A bot that only steps away when he is within 48 px survived 16 of
   16 games of 20 to 25 minutes, up to shift 12. He is slower than the Doe at every level (40 rising
   to 60 against 62) and could not hurt the player for 45 to 82% of game time. Seven rules switch
   him off: arrival delay, Jameson, cigarette packs, Martine on the floor, his own pint, the cellar
   and the bathroom.
3. **The late game turns into penalties the player cannot prevent.** The room grows to 14 customers
   for one Doe with a two-item tray. From shift 7 the bots forgot 28 to 47% of orders at 15 tips
   each. Three of five casual games were still inside the untimed shift 6 after 25 minutes.
4. **Several scoring rules reward the wrong thing.**
   - Clutch bonus: tips by patience left are 20 at 100%, 13 at 25%, 12 at 21%, then 17 at 19% and
     15 at 2%. Serving late pays more than serving on time.
   - The bar hands over the oldest order, so the player cannot triage. The round completed 5 times
     in 69 shifts.
   - Nazim: water is forced at the last stage and removes 2 drinks (5 to 3), which is still the
     drunk stage. Double tips never switch off. 1,748 of 1,751 alcohol deliveries paid double in a
     forced test.
   - In the strip x 21 to 85, y 60 to 72 the Doe is in range of the taps and the booth at once.
5. **Bugs in the chase and around it.**
   - Four wall strips where the hunter has no route and stands still: east wall x 190 to 192 at
     y 185 to 193, y 233 to 251 and y 293 to 301; west wall x 8 to 10 at y 279 to 299. Cause: the
     hunter's route target is clamped 10.5 px from the wall (the Doe may stand at 8), the clamped
     point lands inside a collider, the route is empty, and the approach fallback in
     `hunterRouteTo` only runs when the Doe's own point is blocked.
   - Lane jam east of the bar stem (x about 124, y 109 to 206): 8 of 180 forced chases toward a Doe
     standing inside the bar's L ended with him stuck for 40 s. Cause probable, not traced to a line.
   - Nazim's spill needs an alcohol delivery at the last stage, which the forced water makes
     impossible. 0 spills in 3,000 forced orders and in ten full games.
   - Martine's missed shot calls `takeLifeHit()` directly. It can take the last life segment and it
     ignores the invulnerability window. The smell and Ian's glance cannot. Her ticket is not shown
     on the cellar plate.
   - `alexLastVisitShift` is written and never read by the scheduler. The once-per-shift limit is
     not enforced.
   - `tryCallRound` does not check whether the Doe is in the cellar or the bathroom.
   - On the caught screen E does not restart but the touch action does. Escape in the name field
     discards the score. Touch-capable laptops never get the name field.
   - Shift tips and total score clamp at zero separately, so the total can drain while the shift
     counter sits at zero.

## Also worth knowing

- Content gated on the shift clock (Martine's shot at 90 s, her guaranteed visit at 100 s, singing
  at 150 s, last call at 165 s) is skipped by anyone who plays well. Last call never happened in a
  fast game.
- The start panel explains the keys and the stations and none of the scoring, life, Jameson,
  hunter's pint, round or Martine rules. It says wine comes from the SHELF; cocktails and shots do
  too. The README goal ("survive until last call") does not match the game.
- Dialogue: 178 lines, 27 exchanges, 40 categories, none missing. 21 categories have three variants
  or fewer. `ordered` has no Nazim line. Two lines (one of Ian's, one of Martine's) should be a
  deliberate decision if the game is shared publicly.
- Martine and Ian have no tests. `CLAUDE.md` is stale: script count, `game.js` size, four missing
  modules, Martine, Ian, Nick, the bathroom and several numbers.

## Recommended changes in priority order

Priority 0, give the run a shape:

1. Run every shift for its full clock and make the target a pass or fail, with a strike for a miss
   and the run ending at three strikes or on capture. Cheaper alternative: a clock-out choice on the
   tally board that files the score, and a strike for a missed target.
2. Stop the forgotten-order spiral: cap the room near 9 or 10, or charge 5 for a walk-in, or take
   penalties from shift tips only.
3. Save the score at the end of a run instead of only at death. Confirm before Escape discards it.

Priority 1, make the chase a chase:

4. Fix the wall nooks and the lane jam. Fall back to the approach path whenever the route is empty.
   Add the floor scan as a test.
5. Cut the hunter's time off duty roughly in half: Jameson chance near 20%, one pack per eight
   deliveries and one held, Martine slows him instead of stopping him, and he waits at the hatch
   and the bathroom door.
6. Make hits cost something: slower refill or a tip cost per hit.
7. Start him near 46 and reach 60 by shift 5 so a full tray is a real trade from shift 3.

Priority 1, make the score reward the right things:

8. Remove the clutch inversion.
9. Hand over the most urgent order at a station instead of the oldest, with Martine's shot, a
   called round and the hunter's pint ahead of the queue.
10. Let Nazim keep ordering alcohol at the last stage, let water be the player's choice, and make
    water remove 3 drinks.

Priority 2, bugs and consistency: Martine's shot non-lethal and visible from the cellar; Alex's
limit enforced or removed; no round while the Doe is downstairs; E restarts on the caught screen;
one zero floor; decide on the zero-walk booth strip.

Priority 3, content and upkeep: a "how the night works" page in the start panel; the two lines;
more dialogue variants; tests for Martine, Ian and the bathroom; refresh `CLAUDE.md`.

## What to leave alone

Three stations, a tray of two, patience as the tip meter, the hunter as a customer, Nazim's state
read from his sprite, and the cellar as a second scene. None of the findings come from those ideas.
