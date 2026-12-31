const fs=require('fs');
const all=[];
for(const f of ['E1.out','E2.out','E3.out']){ for(const l of fs.readFileSync(f,'utf8').trim().split('\n')){ if(!l)continue; const o=JSON.parse(l); o.f=f; all.push(o);} }
let tot={shifts:0,del:0,forg:0,clutch:0,dbl:0,rounds:0,hits:0};
for(const o of all){ const m=o.m; const s=m.shifts; const a={del:0,forg:0,clutch:0,dbl:0,rounds:0,hits:0};
 for(const x of s){ for(const [k,kk] of [['del','deliveries'],['forg','forgotten'],['clutch','clutch'],['dbl','doubles'],['rounds','rounds'],['hits','hits']]){a[k]+=x.stats[kk]; tot[k]+=x.stats[kk];} tot.shifts++; }
 const src=m.tipsBySource; const st=Object.values(src).reduce((p,q)=>p+q,0);
 console.log(o.f,o.seed,'t',o.time,'score',o.score,'shift',o.shift,'caught',o.caught,'| completed shifts',s.length,JSON.stringify(a),'| bath',m.bathTrips,(m.bathTime/Math.max(1,m.bathTrips)).toFixed(1)+'s/trip','cellar',m.cellarTrips,(m.cellarTime/Math.max(1,m.cellarTrips)).toFixed(1)+'s/trip','| jam',m.jamesons,'jam%',(100*(m.hunterTime.jameson||0)/m.t).toFixed(0),'follow%',(100*(m.hunterTime.following||0)/m.t).toFixed(0),'smoke%',(100*(m.hunterTime.smoke||0)/m.t).toFixed(0),'chase%',(100*(m.hunterTime.chase||0)/m.t).toFixed(0),'noThreat%',(100*m.noThreatTime/m.t).toFixed(0),'| frozen',(m.frozenChase||0).toFixed(0),'/',(m.chaseTotal||0).toFixed(0),'| gross',st,'walkin%',(100*src.walkin/st).toFixed(0),'nazim%',(100*(src.nazim||0)/st).toFixed(0),'hunterPints',m.hunterPints,'martine',m.martineShots,'wrath',m.martineWrath,'lastCalls',m.lastCalls||0,'spill',JSON.stringify(o.spillBy),'gone',o.goneTime,'wet',m.wet,'falls',m.falls,'death',JSON.stringify(m.deathBy));
}
console.log('TOTAL',JSON.stringify(tot));
