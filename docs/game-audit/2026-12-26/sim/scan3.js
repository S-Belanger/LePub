// Full dynamic safe-spot scan, shardable. Doe idle at each standable, reachable grid point; hunter forced into chase
// from the two farthest valid starts. A point is "safe" when no hit lands in SECS from either start.
const { boot } = require('./runtime.js');
const rt = boot(7);
const [STEP, SHIFT, SECS, SHARD, NSHARD, X0, X1, Y0, Y1] = process.argv.slice(2).map(Number);
rt.run(`
  const DOE_FP2 = footprintFor('doe');
  function quiet() { martineDelay = 1e9; alexDelay = 1e9; nickDelay = 1e9; ianDelay = 1e9; waiterDelay = 1e9; customerSpawnTimer = 1e9; roundTimer = 1e9; ghostSpawnTimer = 1e9; hunterOrderTimer = 1e9; for (const r of regulars) r.orderCooldown = 1e9; }
  function trial(px, py, hx, hy, secs) {
    resetGame(); paused = false; quiet(); shift = ${SHIFT};
    player.x = px; player.y = py; hunter.x = hx; hunter.y = hy; setHunterState('chase'); hunterLastSeenTimer = 0;
    const dt = 1 / 30; let moved = 0, lx = hx, ly = hy;
    for (let i = 0; i < secs * 30; i++) {
      if (hunterState !== 'chase') setHunterState('chase'); hunterLastSeenTimer = 0; quiet(); update(dt);
      moved += Math.hypot(hunter.x - lx, hunter.y - ly); lx = hunter.x; ly = hunter.y;
      if (life < 0.99) return { hit: +(i * dt).toFixed(1) };
    }
    return { hit: null, d: +Math.hypot(player.x - hunter.x, player.y - hunter.y).toFixed(1), h: [+hunter.x.toFixed(1), +hunter.y.toFixed(1)], pl: hunterPath ? hunterPath.length : -1, moved: +moved.toFixed(0) };
  }
  function ok(x, y) { if (collidesAt(player, x, y)) return false; const p = computeCustomerPath({ x: 130, y: 150, kind: 'doe', w: 16, h: 18 }, { x, y }, null, DOE_FP2, player); return p.length > 0; }
`);
const STARTS = [[124, 150], [128, 300], [100, 64], [150, 240], [30, 240]].filter(([x, y]) => !rt.run(`collidesAt(hunter,${x},${y})`));
const safe = []; let n = 0, idx = 0; const hits = [];
for (let y = Y0 || 9; y <= (Y1 || 351); y += STEP) for (let x = X0 || 8; x <= (X1 || 192); x += STEP) {
  if ((idx++ % NSHARD) !== SHARD) continue;
  if (!rt.run(`ok(${x},${y})`)) continue; n++;
  const starts = STARTS.slice().sort((a, b) => Math.hypot(b[0] - x, b[1] - y) - Math.hypot(a[0] - x, a[1] - y)).slice(0, 2);
  let res; for (const [hx, hy] of starts) { res = JSON.parse(rt.run(`JSON.stringify(trial(${x},${y},${hx},${hy},${SECS}))`)); if (res.hit !== null) break; }
  if (res.hit === null) safe.push({ x, y, ...res }); else hits.push(res.hit);
}
hits.sort((a, b) => a - b);
console.log(JSON.stringify({ step: STEP, shift: SHIFT, secs: SECS, shard: SHARD, tested: n, safeCount: safe.length, medianHit: hits[hits.length >> 1], maxHit: hits[hits.length - 1], safe }));
