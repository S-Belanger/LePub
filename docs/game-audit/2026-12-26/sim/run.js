const { boot } = require('./runtime.js');
const fs = require('fs');
const botSrc = fs.readFileSync(__dirname + '/bot.js', 'utf8');
function play(seed, cfg, maxSeconds = 1800, hz = 30) {
  const rt = boot(seed);
  rt.run(botSrc);
  rt.run('paused=false; Object.assign(BOT.cfg,' + JSON.stringify(cfg) + ')');
  const dt = 1 / hz;
  const stepFn = rt.run('(function(dt){ BOT.step(dt); update(dt); })');
  const done = rt.run('(function(){ return caught; })');
  let t = 0;
  while (t < maxSeconds && !done()) { stepFn(dt); t += dt; }
  return JSON.parse(rt.run('JSON.stringify({score, shift, shiftClock, shiftTips, gameTime, caught, life, m: BOT.m, nazim: regularById.get("nazim").drinks, stats: shiftStats, shelfStock})'));
}
module.exports = { play };
if (require.main === module) {
  const cfg = JSON.parse(process.argv[2] || '{}');
  const seeds = +(process.argv[3] || 3), max = +(process.argv[4] || 1800);
  for (let s = 1; s <= seeds; s++) {
    const t0 = Date.now();
    const r = play(s, cfg, max);
    console.log(JSON.stringify({ seed: s, score: r.score, shift: r.shift, time: +r.gameTime.toFixed(0), caught: r.caught, ms: Date.now() - t0,
      shifts: r.m.shifts.map(x => [x.shift, x.tips, x.clock, x.made ? 'Y' : 'n', x.stats.deliveries, x.stats.forgotten, x.stats.hits]), src: r.m.tipsBySource,
      hunter: Object.fromEntries(Object.entries(r.m.hunterTime).map(([k, v]) => [k, +(v / r.m.t * 100).toFixed(0)])), noThreat: +(r.m.noThreatTime / r.m.t * 100).toFixed(0),
      jam: r.m.jamesons, smoke: r.m.smokeBreaks, cellar: [r.m.cellarTrips, +r.m.cellarTime.toFixed(0)], bath: [r.m.bathTrips, +r.m.bathTime.toFixed(0)], wet: r.m.wet, falls: r.m.falls, hp: r.m.hunterPints, ms_: r.m.martineShots, nazim: r.nazim }));
  }
}
