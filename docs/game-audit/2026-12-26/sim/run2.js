const { boot } = require('./runtime.js');
const fs = require('fs');
const botSrc = fs.readFileSync(__dirname + '/bot.js', 'utf8');
const cfg = JSON.parse(process.argv[2] || '{}');
const seeds = (process.argv[3] || '1,2,3').split(',').map(Number), max = +(process.argv[4] || 1200);
for (const seed of seeds) {
  const rt = boot(seed);
  rt.run(botSrc);
  rt.run('paused=false; Object.assign(BOT.cfg,' + JSON.stringify(cfg) + '); var __spillBy = {nazim:0, alex:0}; var __nazimGoneTime = 0; var __deaths = null; const __addSpill = addSpill; addSpill = function(x,y){ const st = new Error().stack; if (st.indexOf("completeDelivery")>=0) __spillBy.nazim++; else __spillBy.alex++; return __addSpill(x,y); };');
  const stepFn = rt.run('(function(dt){ BOT.step(dt); update(dt); if (regularById.get("nazim").stage.id==="gone") __nazimGoneTime += dt; })');
  const done = rt.run('(function(){ return caught; })');
  let t = 0; const dt = 1 / 30;
  while (t < max && !done()) { stepFn(dt); t += dt; }
  const r = JSON.parse(rt.run('JSON.stringify({seed:' + seed + ', score, shift, shiftClock:+shiftClock.toFixed(0), shiftTips, time:+gameTime.toFixed(0), caught, m: BOT.m, spillBy: __spillBy, goneTime:+__nazimGoneTime.toFixed(0), nazimDrinks: regularById.get("nazim").drinks})'));
  console.log(JSON.stringify(r));
}
