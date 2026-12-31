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
 assert(room.loot.length<=1);
 if(room.shop){
   assert(f===29||f===49);
   assert.equal(room.shop.stock.length,f===29?3:7);stores++;
 }
 tiers[room.tier][0]++;
 if(room.secure)tiers[room.tier][1]++;
 if(room.live)live++;
 for(const {reward} of room.loot){
   assert(reward&&["med","shield","weapon","armor"].includes(reward.kind));
   assert(!reward.paid&&(!reward.effect||["med","shield"].includes(reward.effect)));
 }
}
const groups=[...l.sectors.values()].filter(c=>c.first>=10);
for(const c of groups)for(const a of c.points){
 const near=w.nearest(a.x,a.z);
 assert(Math.abs(near.x-a.x)>=6.7&&Math.abs(near.z-a.z)>=6.7);
}
console.log("corner terminals per zone",[0,1,2,3].map(n=>groups.filter(c=>c.points.length===n).length));
console.log({rooms,boxes,stores,live,tiers});
l.random=()=>0;
assert.equal(l.prize(0).kind,"med");
r.event=(type,a)=>{if(type==="loot")a.land?.()};
const chest={type:"chest",a:{reward:catalog("med")}};
l.packs=l.limit;
l.operate(chest);assert(!chest.a.taken);
l.packs=0;
l.operate(chest);l.operate(chest);
assert(chest.a.taken&&l.packs===1);
assert(rooms>620&&rooms<850);assert(stores===w.buildings.reduce((n,b)=>n+(b.floors>=30)+(b.floors>=50),0));
function setup(extra){
 r.reset(b);r.life.random=()=>1;
 const q=r.life.floor(b,41);Object.assign(q,{secure:true},extra);
 Object.assign(r.p,{x:b.x-7.8,z:b.z-3.8,y:q.y,ground:true});
 r.step(1/120);
 return r.life;
}
let e=setup({live:true,lock:true});
assert.equal(e.hp,100);assert(e.alarm.locked);
r.p.z=b.z-1.82;e.tick(.01);assert(e.hp<100);
const hp=e.hp;e.take(catalog("insulated"));r.time+=2;e.tick(.01);assert.equal(e.hp,hp);
for(const d of e.alarm.units){assert(Number.isFinite(d.x));e.wound(d,10)}
e.tick(.01);assert(!e.alarm&&e.room.cleared);
e=setup({trial:true});assert(e.trial&&e.hunter);r.time+=41;e.tick(.01);assert.equal(r.end,"dead");
e=setup({trial:true});r.p.y+=8;e.tick(.01);assert(!e.trial);
const before=e.money,patrol=e.hunter,group=patrol.core;
e.hp=54;e.shield=20;
const slots=e.used;
for(const p of group.points){
  r.time+=2;
  e.room=e.floor(b,p.f);e.operate({type:"node",a:p});e.operate({type:"node",a:p});
}
assert.equal(e.hunter,patrol);assert.equal(e.money,before);
assert.equal(e.totalShield,46);assert.equal(e.hp,54);assert.equal(e.used,slots);
e.damage(7,"test");assert.equal(e.totalShield,39);
r.time+=8;assert.equal(e.totalShield,31);
r.time+=9;assert.equal(e.totalShield,22);
r.time+=2;assert.equal(e.totalShield,20);assert.equal(e.hp,54);
e.buffEnd=r.time+10;e.damage(32,"test");
assert.equal(e.totalShield,0);assert.equal(e.hp,52);
e=setup({});const s=e.shop(b,49);const tool=s.stock.find(a=>a.effect==="repair");
assert(e.buy(s,tool));const shaft=w.ladders.find(a=>a.kind==="shaft"&&a.backups.length===(a.y-a.base)/4);
Object.assign(r.p,{x:shaft.x,y:shaft.base,z:shaft.z});e.random=()=>0;
e.collapse(shaft,shaft.x,shaft.base,shaft.z);assert(shaft.broken);
assert(e.useRepair(tool)&&!shaft.broken&&!e.equipment.includes(tool));assert(!e.useRepair(tool));
// A single confirmation must not consume a second item or a second reward.
r.reset(b);e=r.life;
const blade=catalog("frost"),armor=catalog("plate"),prize={reward:catalog("speed")};
e.take(blade);e.take(armor);e.packs=22;
assert(!e.claim(prize)&&!prize.taken&&e.gear===blade);
assert(e.claim(prize,blade)&&e.used===24&&!e.gear&&e.boots===prize.reward);
assert(!e.claim(prize,armor)&&e.armor===armor);
const store=e.shop(b,49),cost=e.money,goods=store.stock.find(a=>a.effect==="insulated");
assert(!e.buy(store,goods)&&e.money===cost);
assert(e.buy(store,goods,armor)&&!e.armor&&e.money===cost-260&&e.used===24);
const rolls=[.4,.92,.25];e.random=()=>rolls.shift();
assert(e.spin(store)&&store.pending);assert(!e.spin(store));
assert(e.claim(store.pending,e.boots)&&!e.boots&&e.packs===23);
assert(e.discard(catalog("med"))&&e.packs===22);
console.log("Store floors, chest contents, swaps, isolation, insulation, exterior pursuit, timed trial and repair passed");
