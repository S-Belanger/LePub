// In-context bot. Loaded after game.js via vm.runInContext; reads game internals directly.
// Analysis code for the 2026-12-26 design audit. Nothing in the game loads it.
const BOT = (function () {
  const DOE_FP = footprintFor('doe');
  const cfg = { evade: 'none', useCigs: false, serve: 'all', servesHunter: true, fleeR: 48, think: 0, waitAt: null, cellarDodge: true };
  const m = {}; // metrics
  function resetMetrics() {
    Object.assign(m, { t: 0, hunterTime: {}, dangerTime: 0, jamesons: 0, jamesonTime: 0, smokeBreaks: 0, cellarTrips: 0, cellarTime: 0,
      bathTrips: 0, bathTime: 0, wet: 0, falls: 0, hunterPints: 0, martineShots: 0, martineWrath: 0, shifts: [], deathBy: null, tipsBySource: {},
      ordersPlaced: 0, pickups: 0, noThreatTime: 0, carryFull: 0 });
  }
  resetMetrics();
  function blocked(x, y) { return pointBlocked(x, y, null, DOE_FP, player); }
  function ring(rect, margin, step) {
    const pts = [];
    const x0 = rect.x - margin, x1 = rect.x + rect.w + margin, y0 = rect.y - margin, y1 = rect.y + rect.h + margin;
    for (let x = x0; x <= x1 + 0.01; x += step) { pts.push({ x, y: y0 }); pts.push({ x, y: y1 }); }
    for (let y = y0 + step; y < y1; y += step) { pts.push({ x: x0, y }); pts.push({ x: x1, y }); }
    return pts.filter(p => p.x > 9 && p.x < WORLD_W - 9 && p.y > 20 && p.y < WORLD_H - 10 && !blocked(p.x, p.y));
  }
  function segAt(p) {
    let best = null, bd = Infinity;
    for (const b of BAR_SEGMENTS) {
      if (!nearRect(p.x, p.y, b.collider, INTERACT_RANGE - 2)) continue;
      const r = b.collider;
      const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w)), dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  const stationPts = {};
  for (const b of BAR_SEGMENTS) {
    stationPts[b.station] = ring(b.collider, 9, 5).filter(p => segAt(p) === b && !nearRect(p.x, p.y, CELLAR_HATCH, CELLAR_HATCH_RANGE + 2)
      && Math.hypot(p.x - BATHROOM.x, p.y - BATHROOM.y) > BLADDER_REACH_RADIUS + 6);
  }
  const tablePts = new Map();
  for (const t of [...TABLES, ...BENCHES]) tablePts.set(t, ring(t.collider, 8, 5).filter(p => Math.hypot(p.x - BATHROOM.x, p.y - BATHROOM.y) > BLADDER_REACH_RADIUS + 6 && !nearRect(p.x, p.y, CELLAR_HATCH, CELLAR_HATCH_RANGE + 2)));
  function plen(from, path) { let d = 0, c = from; for (const p of path) { d += Math.hypot(p.x - c.x, p.y - c.y); c = p; } return d; }
  function bestOf(pts) {
    const sorted = pts.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)).slice(0, 4);
    let best = null, bl = Infinity, bp = null;
    for (const p of sorted) {
      if (Math.hypot(p.x - player.x, p.y - player.y) < 2) return { p, path: [p], len: 0 };
      const path = computeCustomerPath(player, p, null, DOE_FP, player);
      if (!path.length) continue;
      const l = plen(player, path);
      if (l < bl) { bl = l; best = p; bp = path; }
    }
    return best ? { p: best, path: bp, len: bl } : null;
  }
  let goal = null, path = null, pidx = 0, replan = 0, lastGoalKey = '';
  function pendingOrders() {
    const out = [];
    for (const c of customers) if (c.state === 'sitting' && c.orderType && !c.served && !c.beingCarried) out.push(c);
    for (const r of regulars) if (r.orderType && !r.served && !r.beingCarried) out.push(r);
    if (cfg.servesHunter && hunter.orderType && !hunter.served && !hunter.beingCarried && hunterState !== 'arriving') out.push(hunter);
    if (martine && martine.orderType && !martine.served && !martine.beingCarried) out.push(martine);
    return cfg.serve === 'regulars' ? out.filter(o => o.isRegular || o === hunter || o === martine) : out;
  }
  function hunterDangerous() {
    return !cellar && !hunterOnSmokeBreak() && hunterState !== 'arriving' && hunterState !== 'drinking' && hunterState !== 'following' && !jamesonActive();
  }
  function setMove(dx, dy) {
    const d = Math.hypot(dx, dy);
    if (d < 0.001) { touchMove.x = 0; touchMove.y = 0; return; }
    touchMove.x = dx / d; touchMove.y = dy / d;
  }
  // keyboard-equivalent idle: touchMove zero => keys used; keys empty.
  function follow(dt) {
    if (!path || pidx >= path.length) { setMove(0, 0); return; }
    let wp = path[pidx];
    while (Math.hypot(wp.x - player.x, wp.y - player.y) < 2.2 && pidx < path.length - 1) { pidx++; wp = path[pidx]; }
    if (Math.hypot(wp.x - player.x, wp.y - player.y) < 1.2) { setMove(0, 0); return; }
    setMove(wp.x - player.x, wp.y - player.y);
  }
  function planTo(key, pts) {
    if (key === lastGoalKey && replan > 0 && path && path.length) return;
    const b = bestOf(pts);
    lastGoalKey = key; replan = 0.5;
    if (b) { goal = b.p; path = b.path; pidx = 0; } else { path = null; }
  }
  function flee() {
    // local sampling: pick the direction whose 14px/28px lookahead is free and farthest from the hunter.
    let best = null, bs = -Infinity;
    const gx = path && path[pidx] ? path[pidx].x - player.x : 0, gy = path && path[pidx] ? path[pidx].y - player.y : 0;
    const gd = Math.hypot(gx, gy) || 1;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a);
      const p1 = { x: player.x + ux * 12, y: player.y + uy * 12 }, p2 = { x: player.x + ux * 30, y: player.y + uy * 30 };
      if (blocked(p1.x, p1.y) || p1.x < 9 || p1.x > WORLD_W - 9 || p1.y < 20 || p1.y > WORLD_H - 8) continue;
      const far = blocked(p2.x, p2.y) || p2.x < 9 || p2.x > WORLD_W - 9 || p2.y < 20 || p2.y > WORLD_H - 8 ? p1 : p2;
      const s = Math.hypot(far.x - hunter.x, far.y - hunter.y) + (far === p2 ? 6 : 0) + 4 * (ux * gx + uy * gy) / gd;
      if (s > bs) { bs = s; best = { ux, uy }; }
    }
    if (best) setMove(best.ux, best.uy); else setMove(player.x - hunter.x, player.y - hunter.y);
  }
  let heatHold = false;
  function cellarBot() {
    const c = cellar, d = c.doe;
    const b = c.bottles.find(bt => bt.state !== 'sealed');
    keys.delete('e');
    if (!b || !shelfRoomLeft(c)) {
      // head for the stairs
      const tx = CELLAR_STAIRS.x + CELLAR_STAIRS.w / 2, ty = CELLAR_STAIRS.y + 6;
      if (nearRect(d.x, d.y, CELLAR_STAIRS, 2)) { setMove(0, 0); cellarInteract(); return; }
      setMove(tx - d.x, ty - d.y); return;
    }
    const ty = CELLAR_BENCH.y + CELLAR_BENCH.h + 10;
    const g = c.ghost;
    if (cfg.cellarDodge && g && (g.state === 'windup' || g.state === 'lunge') && d.y <= CELLAR_BENCH.y + CELLAR_BENCH.h + CELLAR_WORK_DY) {
      // strafe inside the work zone, away from the lunge line, and keep the gun on
      const ax = g.state === 'windup' ? g.aim.x - g.x : g.lunge.x, ay = g.state === 'windup' ? g.aim.y - g.y : g.lunge.y;
      const al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al;
      let best = null, bs = -1;
      for (const cx of [b.x - 10, b.x, b.x + 10]) for (const cy of [CELLAR_BENCH.y + CELLAR_BENCH.h + 3, CELLAR_BENCH.y + CELLAR_BENCH.h + 15]) {
        const rx = cx - g.x, ry = cy - g.y; const t = Math.max(0, Math.min(42, rx * ux + ry * uy));
        const dist = Math.hypot(rx - ux * t, ry - uy * t) - 0.15 * Math.hypot(cx - d.x, cy - d.y);
        if (dist > bs) { bs = dist; best = { x: cx, y: cy }; }
      }
      if (Math.hypot(best.x - d.x, best.y - d.y) > 1.5) setMove(best.x - d.x, best.y - d.y); else setMove(0, 0);
      if (b.state === 'bare') { if (Math.abs(d.x - b.x) < CELLAR_WORK_DX - 1) cellarInteract(); } else keys.add('e');
      return;
    }
    if (Math.abs(d.x - b.x) > 9 || d.y > ty + 5) { setMove(b.x - d.x, ty - d.y); return; }
    setMove(0, 0);
    if (b.state === 'bare') cellarInteract(); else keys.add('e');
  }
  function shelfRoomLeft(c) { return c.bottles.some(bt => bt.state !== 'sealed') && (shelfStock < SHELF_STOCK_MAX || c.hits === 0); }
  function bathBot() {
    const c = cellar, d = c.doe;
    if (c.relieve || c.task) { setMove(0, 0); return; }
    if (!c.relieved && bathroomNeed()) {
      const idx = ianInLoo() ? 0 : 2; // avoid Ian's middle urinal, and stand away from him when he is in
      const tx = 26, ty = BATH_URINAL_YS[ianInLoo() ? 2 : 2];
      if (d.x < 31 && Math.abs(d.y - ty) <= 4) { setMove(0, 0); bathroomInteract(); return; }
      setMove(tx - d.x, ty - d.y); return;
    }
    if (nearRect(d.x, d.y, BATH_DOOR, 2)) { setMove(0, 0); bathroomInteract(); return; }
    setMove(BATH_DOOR.x + 10 - d.x, BATH_DOOR.y + 6 - d.y);
  }
  let prev = {};
  function track(dt) {
    m.t += dt;
    const hs = hunterOnSmokeBreak() ? 'smoke' : (jamesonActive() && hunterState !== 'arriving' ? 'jameson' : hunterState);
    m.hunterTime[hs] = (m.hunterTime[hs] || 0) + dt;
    if (!hunterDangerous()) m.noThreatTime += dt;
    if (hunterDangerous() && hunterState === 'chase' && Math.hypot(player.x - hunter.x, player.y - hunter.y) < 40) m.dangerTime += dt;
    if (cellar) { if (cellar.kind === 'cellar') m.cellarTime += dt; else m.bathTime += dt; }
    if (player.tray.length >= TRAY_MAX) m.carryFull += dt;
    if (!cellar && !hunterOnSmokeBreak() && hunterState === 'chase' && !jamesonActive() && hunterPath && !hunterPath.length) m.frozenChase = (m.frozenChase || 0) + dt;
    if (hunterState === 'chase' && !hunterOnSmokeBreak()) m.chaseTotal = (m.chaseTotal || 0) + dt;
    if (isLastCall() && !prev.lc) m.lastCalls = (m.lastCalls || 0) + 1; prev.lc = isLastCall();
    if (Math.floor(m.t / 30) !== Math.floor((m.t - dt) / 30)) (m.series = m.series || []).push([Math.round(m.t), shift, shiftTips, score, customers.length]);
    const jam = jamesonTimer > (prev.jam || 0) + 1; if (jam) m.jamesons++; prev.jam = jamesonTimer;
    const sm = hunterSmokeState === 'leaving' && prev.smoke !== 'leaving'; if (sm) m.smokeBreaks++; prev.smoke = hunterSmokeState;
    const ck = cellar ? cellar.kind : null;
    if (ck && ck !== prev.cellar) { if (ck === 'cellar') m.cellarTrips++; else m.bathTrips++; } prev.cellar = ck;
    if (wetPantsPuddles.length > (prev.puddles || 0)) m.wet++; prev.puddles = wetPantsPuddles.length;
    if (fallTimer > 0 && !(prev.fall > 0)) m.falls++; prev.fall = fallTimer;
  }
  function step(dt) {
    if (caught) return;
    if (shiftTally) {
      m.shifts.push({ shift: shiftTally.shift, tips: shiftTally.tips, target: shiftTally.target, made: shiftTally.madeTarget, clock: +shiftClock.toFixed(1), total: score, stats: Object.assign({}, shiftTally.stats) });
      startNextShift(); return;
    }
    track(dt);
    replan -= dt;
    if (cfg.serve === 'idle') { setMove(0, 0); return; }
    if (cellar) { if (cellar.kind === 'cellar') cellarBot(); else bathBot(); return; }
    keys.delete('e');
    if (fallTimer > 0) return;
    // deliver anything deliverable right now
    for (const item of player.tray) {
      if (canDeliverTo(item.customer)) {
        const who = item.customer;
        const before = score;
        handleInteract();
        const src = who === hunter ? 'hunter' : who === martine ? 'martine' : who.isRegular ? who.id : 'walkin';
        m.tipsBySource[src] = (m.tipsBySource[src] || 0) + (score - before);
        if (who === hunter) m.hunterPints++; if (who === martine) m.martineShots++;
        decideIn = 0; think = cfg.think; return;
      }
    }
    const hd = Math.hypot(player.x - hunter.x, player.y - hunter.y);
    const threatened = hunterDangerous() && (hunterState === 'chase' ? hd < cfg.fleeR : hd < cfg.fleeR * 0.6);
    if (cfg.useCigs && cigaretteReserve > 0 && hunterDangerous() && hunterState === 'chase' && hd < 34 && !cigarettePacks.length) dropCigarette();
    if (think > 0) { think -= dt; setMove(0, 0); if (cfg.evade !== 'none' && threatened) flee(); return; }
    const stationOf = o => stationForType(o.orderType);
    // cheap per-tick actions: pick up when standing at a counter that has something we want
    if (player.tray.length < TRAY_MAX && (gameTime - lastTry) > 0.12) {
      const seg = nearestBarSegment();
      if (seg && wantStation === seg.station) {
        const p = findOldestPendingOrder(BAR_STATIONS[seg.station].types);
        const ok = p && (cfg.serve !== 'regulars' || p.isRegular || p === hunter || p === martine) && (cfg.servesHunter || p !== hunter) && !(seg.station === 'shelf' && p.orderType !== 'shot' && shelfStock <= 0);
        if (ok) { lastTry = gameTime; handleInteract(); m.pickups++; decideIn = 0; think = cfg.think; return; }
      }
    }
    if (wantStation === 'cellar' && nearCellarHatch() && shelfHasRoom()) { handleInteract(); return; }
    if (wantStation === 'bath' && !cellar && bathroomArmed && Math.hypot(player.x - BATHROOM.x, player.y - BATHROOM.y) < BLADDER_REACH_RADIUS + 1) { handleInteract(); return; }
    decideIn -= dt;
    if (decideIn <= 0) {
      decideIn = 0.35;
      const pend = pendingOrders();
      const trayTargets = player.tray.map(i => i.customer);
      const wantBath = (bladderUrgentTimer > 0 && (bladderUrgentTimer < 40 || !player.tray.length)) || (bladderLevel >= 2 && !player.tray.length && !pend.length);
      const shelfDry = shelfStock <= 0 && pend.some(o => stationOf(o) === 'shelf' && o.orderType !== 'shot');
      const pickable = pend.filter(o => !(stationOf(o) === 'shelf' && o.orderType !== 'shot' && shelfStock <= 0));
      let pts = null; wantStation = null;
      if (wantBath && bathroomArmed) { wantStation = 'bath'; pts = [{ x: BATHROOM.x, y: BATHROOM.y }]; }
      else if (player.tray.length >= TRAY_MAX || (player.tray.length && !pickable.length)) { pts = deliverPts(trayTargets); }
      else if (player.tray.length === 1) {
        // second pickup only when a wanted counter is close by
        let bestS = null, bl = 45;
        for (const st of new Set(pickable.map(stationOf))) { const b = bestOf(stationPts[st]); if (b && b.len < bl) { bl = b.len; bestS = st; } }
        if (bestS) { wantStation = bestS; pts = stationPts[bestS]; } else pts = deliverPts(trayTargets);
      } else if (pickable.length) {
        const o = pickable.slice().sort((a, b) => a.sitTimer - b.sitTimer)[0];
        wantStation = stationOf(o); pts = stationPts[wantStation];
      } else if (shelfDry || (shelfStock <= SHELF_LOW && shelfHasRoom() && !pend.length)) {
        wantStation = 'cellar';
        pts = [{ x: CELLAR_HATCH.x + CELLAR_HATCH.w / 2, y: CELLAR_HATCH.y + CELLAR_HATCH.h + 5 }, { x: CELLAR_HATCH.x - 5, y: CELLAR_HATCH.y + 5 }, { x: CELLAR_HATCH.x + CELLAR_HATCH.w + 5, y: CELLAR_HATCH.y + 5 }];
      } else { pts = [cfg.waitAt || { x: 150, y: 150 }]; }
      const b = pts && pts.length ? bestOf(pts) : null;
      if (b) { path = b.path; pidx = 0; } else path = null;
    }
    if (cfg.evade !== 'none' && threatened) flee(); else follow(dt);
  }
  let think = 0, decideIn = 0, wantStation = null, lastTry = -1;
  function deliverPts(targets) {
    let pts = [];
    for (const t of targets) {
      if (t === hunter || t === martine) pts.push({ x: t.x, y: t.y });
      else if (t.seat) pts = pts.concat(tablePts.get(t.seat.table) || []);
    }
    return pts;
  }
  return { cfg, m, step, resetMetrics, stationPts, tablePts };
})();
