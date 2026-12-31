// Side-wall pass: every spot in the three columns nearest each side wall where the Doe can stand
// (2 px steps) and the hunter's chase route comes back empty from both starts.
const { boot } = require('./runtime.js');
const rt = boot(1);
console.log(rt.run(`(function(){
  resetGame(); const out = {};
  for (const x of [8, 9, 10, 190, 191, 192]) { const ys = [];
    for (let y = 9; y <= 351; y += 2) { if (collidesAt(player, x, y)) continue; let empty = 0;
      for (const [hx, hy] of [[124, 150], [128, 300]]) { if (Math.hypot(hx - x, hy - y) < 40) continue;
        player.x = x; player.y = y; hunter.x = hx; hunter.y = hy; hunterRouteTo(player, true);
        if (!hunterPath || !hunterPath.length) empty++; else empty = -9; }
      if (empty > 0) ys.push(y); }
    out[x] = ys; }
  return JSON.stringify(out);
})()`));
