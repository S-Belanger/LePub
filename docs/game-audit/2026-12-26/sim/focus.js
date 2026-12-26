// Focused re-test of candidate hunter-proof spots: every start, long trials, a 2 px neighbourhood.
const { boot } = require('./runtime.js');
const rt = boot(+process.argv[6] || 3);
const [CX, CY, R, SHIFT, SECS] = process.argv.slice(2, 7).map(Number);
rt.run(`
  const DOE_FP2 = footprintFor('doe');
  function quiet() { martineDelay = 1e9; alexDelay = 1e9; nickDelay = 1e9; ianDelay = 1e9; waiterDelay = 1e9; customerSpawnTimer = 1e9; roundTimer = 1e9; ghostSpawnTimer = 1e9; hunterOrderTimer = 1e9; for (const r of regulars) r.orderCooldown = 1e9; }
  function trial(px, py, hx, hy, secs) {
    resetGame(); paused = false; quiet(); shift = ${SHIFT};
    player.x = px; player.y = py; hunter.x = hx; hunter.y = hy; setHunterState('chase'); hunterLastSeenTimer = 0;
    const dt = 1 / 30; let minD = 1e9;
    for (let i = 0; i < secs * 30; i++) {
      if (hunterState !== 'chase') setHunterState('chase'); hunterLastSeenTimer = 0; quiet(); update(dt);
      minD = Math.min(minD, Math.hypot(player.x - hunter.x, player.y - hunter.y));
      if (life < 0.99) return { hit: +(i * dt).toFixed(1) };
    }
    return { hit: null, d: +Math.hypot(player.x - hunter.x, player.y - hunter.y).toFixed(1), minD: +minD.toFixed(1), h: [+hunter.x.toFixed(1), +hunter.y.toFixed(1)], pl: hunterPath ? hunterPath.length : -1 };
  }
  function ok(x, y) { if (collidesAt(player, x, y)) return false; const p = computeCustomerPath({ x: 130, y: 150, kind: 'doe', w: 16, h: 18 }, { x, y }, null, DOE_FP2, player); return p.length > 0; }
`);
const STARTS = [[124, 150], [128, 300], [100, 64], [150, 240], [30, 240]].filter(([x, y]) => !rt.run(`collidesAt(hunter,${x},${y})`));
const rows = [];
for (let y = CY - R; y <= CY + R; y += 2) for (let x = CX - R; x <= CX + R; x += 2) {
  if (x < 8 || x > 192 || y < 9 || y > 351) continue;
  if (!rt.run(`ok(${x},${y})`)) continue;
  let safeN = 0, worst = null, hitsT = [];
  for (const [hx, hy] of STARTS) { if (Math.hypot(hx - x, hy - y) < 40) continue; const r = JSON.parse(rt.run(`JSON.stringify(trial(${x},${y},${hx},${hy},${SECS}))`)); if (r.hit === null) { safeN++; worst = r; } else hitsT.push(r.hit); }
  rows.push({ x, y, safeN, of: safeN + hitsT.length, ex: worst, hitsT });
}
const always = rows.filter(r => r.safeN === r.of), some = rows.filter(r => r.safeN > 0 && r.safeN < r.of);
console.log(JSON.stringify({ c: [CX, CY], shift: SHIFT, secs: SECS, tested: rows.length, alwaysSafe: always.map(r => [r.x, r.y, r.ex.d, r.ex.h]), sometimesSafe: some.map(r => [r.x, r.y, r.safeN + '/' + r.of, r.ex.d, r.ex.h, r.ex.pl]) }));
