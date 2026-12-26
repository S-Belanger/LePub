const { boot } = require('./runtime.js');
const SHIFT = +process.argv[2];
const does = [[32, 141], [40, 120], [60, 150], [20, 165]], starts = [[128, 300], [128, 260], [140, 330], [100, 300]];
let n = 0, jam = 0; const detail = {};
for (let seed = 1; seed <= 5; seed++) {
  const rt = boot(seed);
  rt.run(`function quiet() { martineDelay = 1e9; alexDelay = 1e9; nickDelay = 1e9; ianDelay = 1e9; waiterDelay = 1e9; customerSpawnTimer = 1e9; roundTimer = 1e9; ghostSpawnTimer = 1e9; hunterOrderTimer = 1e9; for (const r of regulars) r.orderCooldown = 1e9; }
  function trial(px, py, hx, hy, secs) { resetGame(); paused = false; quiet(); shift = ${SHIFT}; if (collidesAt(player, px, py) || collidesAt(hunter, hx, hy)) return 'skip';
    player.x = px; player.y = py; hunter.x = hx; hunter.y = hy; setHunterState('chase'); hunterLastSeenTimer = 0; const dt = 1 / 30;
    for (let i = 0; i < secs * 30; i++) { if (hunterState !== 'chase') setHunterState('chase'); hunterLastSeenTimer = 0; quiet(); update(dt); if (life < 0.99) return 'hit'; }
    return 'jam@' + hunter.x.toFixed(0) + ',' + hunter.y.toFixed(0); }`);
  for (const [px, py] of does) for (const [hx, hy] of starts) { const r = rt.run(`trial(${px},${py},${hx},${hy},40)`); if (r === 'skip') continue; n++; if (r !== 'hit') { jam++; const k = px + ',' + py; detail[k] = (detail[k] || 0) + 1; detail[r] = (detail[r] || 0) + 1; } }
}
console.log(JSON.stringify({ shift: SHIFT, trials: n, jams: jam, detail }));
