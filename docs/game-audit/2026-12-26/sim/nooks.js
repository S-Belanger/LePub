// Physical reachability flood fill for the Doe (2 px lattice, real collidesAt), then:
// stage 1: which reachable points leave the hunter with an empty chase route (static, several starts);
// stage 2: dynamic confirmation on the 4 px sub-lattice of flagged points (idle Doe, forced chase, SECS seconds, two starts).
const { boot } = require('./runtime.js');
const rt = boot(7);
const SHIFT = +(process.argv[2] || 1), SECS = +(process.argv[3] || 15);
const res = JSON.parse(rt.run(`(function(){
  resetGame(); paused = false;
  function quiet() { martineDelay = 1e9; alexDelay = 1e9; nickDelay = 1e9; ianDelay = 1e9; waiterDelay = 1e9; customerSpawnTimer = 1e9; roundTimer = 1e9; ghostSpawnTimer = 1e9; hunterOrderTimer = 1e9; for (const r of regulars) r.orderCooldown = 1e9; }
  const lo = reachablePoint(player, {x:-99,y:-99}), hi = reachablePoint(player, {x:999,y:999});
  const key = (x,y) => x + ',' + y; const seen = new Set(); const q = [[130,150]]; seen.add(key(130,150)); const pts = [];
  while (q.length) { const [x,y] = q.pop(); pts.push([x,y]);
    for (const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]) { const nx = x+dx, ny = y+dy; if (nx < lo.x || nx > hi.x || ny < lo.y || ny > hi.y) continue; const k = key(nx,ny); if (seen.has(k)) continue; seen.add(k); if (collidesAt(player, nx, ny)) continue; q.push([nx,ny]); } }
  const STARTS = [[124,150],[128,300],[100,64],[150,240],[30,240]].filter(s => !collidesAt(hunter, s[0], s[1]));
  const flagged = [];
  for (const [x,y] of pts) { let tested = 0, empty = 0;
    for (const [hx,hy] of STARTS) { if (Math.hypot(hx-x, hy-y) < 40) continue; tested++; player.x = x; player.y = y; hunter.x = hx; hunter.y = hy; hunterRouteTo(player, true); if (!hunterPath || !hunterPath.length) empty++; }
    if (empty === tested) flagged.push([x,y]); }
  function trial(px, py, hx, hy, secs) { resetGame(); paused = false; quiet(); shift = ${SHIFT};
    player.x = px; player.y = py; hunter.x = hx; hunter.y = hy; setHunterState('chase'); hunterLastSeenTimer = 0; const dt = 1/30;
    for (let i = 0; i < secs*30; i++) { if (hunterState !== 'chase') setHunterState('chase'); hunterLastSeenTimer = 0; quiet(); update(dt); if (life < 0.99) return false; }
    return true; }
  const safe = [], notSafe = [];
  for (const [x,y] of flagged) { if (x % 4 || y % 4) continue;
    const st = STARTS.slice().sort((a,b) => Math.hypot(b[0]-x,b[1]-y) - Math.hypot(a[0]-x,a[1]-y));
    if (trial(x,y,st[0][0],st[0][1],${SECS}) && trial(x,y,st[1][0],st[1][1],${SECS})) safe.push([x,y]); else notSafe.push([x,y]); }
  return JSON.stringify({ bounds: [lo, hi], reachable: pts.length, flagged, safe, notSafe });
})()`));
// cluster flagged points (8-neighbour on the 2 px lattice)
const set = new Set(res.flagged.map(p => p.join(','))); const clusters = []; const seen = new Set();
for (const p of res.flagged) { const k = p.join(','); if (seen.has(k)) continue; const c = []; const st = [p]; seen.add(k);
  while (st.length) { const [x, y] = st.pop(); c.push([x, y]); for (let dx = -2; dx <= 2; dx += 2) for (let dy = -2; dy <= 2; dy += 2) { const kk = (x + dx) + ',' + (y + dy); if (set.has(kk) && !seen.has(kk)) { seen.add(kk); st.push([x + dx, y + dy]); } } }
  const xs = c.map(q => q[0]), ys = c.map(q => q[1]); clusters.push({ n: c.length, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)], areaPx2: c.length * 4 }); }
console.log(JSON.stringify({ shift: SHIFT, secs: SECS, reachable: res.reachable, flagged: res.flagged.length, clusters, dynSafe: res.safe.length, dynNotSafe: res.notSafe, safe: res.safe }));
