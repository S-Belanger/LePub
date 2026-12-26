const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const rows = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
  console.log('==', f, 'games', rows.length);
  for (const r of rows) console.log(` seed ${r.seed}: score ${r.score} shift ${r.shift} t=${r.time}s caught=${r.caught} jam%=${r.hunter.jameson || 0} chase%=${r.hunter.chase || 0} follow%=${r.hunter.following || 0} smoke%=${r.hunter.smoke || 0} noThreat%=${r.noThreat} jam=${r.jam} smoke=${r.smoke} cellar=${r.cellar} bath=${r.bath} wet=${r.wet} falls=${r.falls} hunterPints=${r.hp} shots=${r.ms_}`);
  // per-shift averages
  const by = {};
  for (const r of rows) for (const s of r.shifts) { (by[s[0]] = by[s[0]] || []).push(s); }
  for (const k of Object.keys(by)) { const a = by[k]; const avg = i => (a.reduce((x, s) => x + s[i], 0) / a.length).toFixed(1);
    console.log(`   shift ${k} n=${a.length} tips ${avg(1)} secs ${avg(2)} made ${a.filter(s => s[3] === 'Y').length}/${a.length} deliveries ${avg(4)} forgotten ${avg(5)} hits ${avg(6)}`); }
  const src = {}; for (const r of rows) for (const k in r.src) src[k] = (src[k] || 0) + r.src[k];
  const tot = Object.values(src).reduce((a, b) => a + b, 0); console.log('   tip sources %:', Object.fromEntries(Object.entries(src).map(([k, v]) => [k, +(v / tot * 100).toFixed(0)])));
  const time = rows.reduce((a, r) => a + r.time, 0), score = rows.reduce((a, r) => a + r.score, 0);
  console.log(`   mean score ${(score / rows.length).toFixed(0)}, mean time ${(time / rows.length).toFixed(0)}s, tips/min ${(score / time * 60).toFixed(0)}, deaths ${rows.filter(r => r.caught).length}/${rows.length}, median shift ${rows.map(r => r.shift).sort((a, b) => a - b)[rows.length >> 1]}`);
}
