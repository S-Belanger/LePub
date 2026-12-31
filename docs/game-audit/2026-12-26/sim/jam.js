const { boot } = require('./runtime.js');
const rt = boot(+process.argv[2] || 3);
const [PX, PY, HX, HY, SHIFT, SECS] = process.argv.slice(3).map(Number);
console.log(rt.run(`(function(){
  function quiet() { martineDelay = 1e9; alexDelay = 1e9; nickDelay = 1e9; ianDelay = 1e9; waiterDelay = 1e9; customerSpawnTimer = 1e9; roundTimer = 1e9; ghostSpawnTimer = 1e9; hunterOrderTimer = 1e9; for (const r of regulars) r.orderCooldown = 1e9; }
  resetGame(); paused = false; quiet(); shift = ${SHIFT};
  player.x = ${PX}; player.y = ${PY}; hunter.x = ${HX}; hunter.y = ${HY}; setHunterState('chase'); hunterLastSeenTimer = 0;
  const dt = 1/30; const log = [];
  for (let i = 0; i < ${SECS} * 30; i++) {
    if (hunterState !== 'chase') setHunterState('chase'); hunterLastSeenTimer = 0; quiet(); update(dt);
    if (life < 0.99) { log.push('HIT at ' + (i*dt).toFixed(1)); break; }
    if (i % 60 === 0) log.push((i*dt).toFixed(0) + 's h=(' + hunter.x.toFixed(1) + ',' + hunter.y.toFixed(1) + ') path=' + (hunterPath ? hunterPath.length : -1) + ' idx=' + hunterPathIndex + ' next=' + (hunterPath && hunterPath[hunterPathIndex] ? hunterPath[hunterPathIndex].x.toFixed(0) + ',' + hunterPath[hunterPathIndex].y.toFixed(0) : '-') + ' slide=' + JSON.stringify(typeof hunterSlide !== 'undefined' ? hunterSlide : null) + ' rs=' + JSON.stringify(hunterRouteState && {st: hunterRouteState.stuck, f: hunterRouteState.failed, k: Object.keys(hunterRouteState)}));
  }
  return log.join('\\n');
})()`));
