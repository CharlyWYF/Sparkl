// Inspect an entire seeded city and exercise high-storey defenses.
const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,catalog,randomSequence}=new Function(["blocks","identity","plans","city","expedition","runner"].map(f=>fs.readFileSync(f+".js","utf8")).join("\n")+";return {city,Run,catalog,randomSequence}")();
const w=city(),r=new Run(w),b=w.ranking[0],l=r.life;
l.random=randomSequence(927);
const tiers=Array.from({length:6},()=>[0,0]);
let rooms=0,boxes=0,stores=0,live=0;
for(const block of w.buildings)for(let f=0;f<block.floors;f++){
 const room=l.floor(block,f);
 if(room.loot.length)rooms++;
 boxes+=room.loot.length;
 assert(room.loot.length<=3);
 if(room.shop){
   assert(f===29||f===49);
   assert.equal(room.shop.stock.length,f===29?3:7);stores++;
 }
 tiers[room.tier][0]++;
 if(room.secure)tiers[room.tier][1]++;
 if(room.live)live++;
 for(const a of room.loot)assert(!a.reward?.paid&&(!a.reward?.effect||["med","shield"].includes(a.reward.effect)));
}
console.log({rooms,boxes,stores,live,tiers});
assert(rooms>520&&rooms<730);assert(stores===w.buildings.reduce((n,b)=>n+(b.floors>=30)+(b.floors>=50),0));
function setup(extra){
 r.reset(b);r.life.random=()=>1;
 const q=r.life.floor(b,41);Object.assign(q,{secure:true},extra);
 Object.assign(r.p,{x:b.x-7.8,z:b.z-3.8,y:q.y,ground:true});
 r.step(1/120);
 return r.life;
}
let e=setup({live:true,lock:true});
assert(e.hp<100&&e.alarm.locked);const hp=e.hp;e.take(catalog("insulated"));r.time+=2;e.tick(.01);assert.equal(e.hp,hp);
for(const d of e.alarm.units){assert(Number.isFinite(d.x));e.wound(d,10)}
e.tick(.01);assert(!e.alarm&&e.room.cleared);
e=setup({trial:true});assert(e.trial&&e.hunter);r.time+=41;e.tick(.01);assert.equal(r.end,"dead");
e=setup({trial:true});r.p.y+=8;e.tick(.01);assert(!e.trial);
for(const p of e.hunter.core.points){e.room=e.floor(b,p.f);e.operate({type:"node",a:p})}
assert(!e.hunter&&!e.alarm);
e=setup({});const s=e.shop(b,49);const tool=s.stock.find(a=>a.effect==="repair");
assert(e.buy(s,tool));const shaft=w.ladders.find(a=>a.kind==="shaft"&&a.backups.length===(a.y-a.base)/4);
Object.assign(r.p,{x:shaft.x,y:shaft.base,z:shaft.z});e.random=()=>0;
e.collapse(shaft,shaft.x,shaft.base,shaft.z);assert(shaft.broken);
assert(e.useRepair(tool)&&!shaft.broken&&!e.equipment.includes(tool));assert(!e.useRepair(tool));
console.log("Store floors, chest contents, isolation, insulation, exterior pursuit, timed trial and repair passed");
