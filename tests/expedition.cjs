const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,randomSequence,catalog}=new Function(["blocks","identity","plans","city","expedition","runner"].map(f=>fs.readFileSync(f+".js","utf8")).join("\n")+";return {city,Run,randomSequence,catalog}")();
const w=city(),r=new Run(w),tower=w.ranking[0],random=randomSequence(3407);
const step=t=>{for(let i=0;i<Math.round(t*120);i++)r.step(1/120)};
const reset=(b=tower)=>{r.reset(b);r.life.random=()=>1};
const key=k=>{r.press(k);step(.025);r.keys[k]=false;step(.025)};
for(const n of [.399999,.4]){
 reset();
 const a=w.districts3d.museum.works[0];
 Object.assign(r.p,{x:a.x,y:8,z:a.z+3.25,yaw:0,ground:true});
 step(.1);assert.equal(r.glass?.frag,"sculpture");
 r.life.random=()=>n;
 const before=r.life.money;
 key("KeyF");assert(a.owner.broken);
 r.smash(a.owner);
 assert.equal(r.life.money,before+(n<.4?100:0));
}
reset();
r.life.random=randomSequence(123);
let boxes=0;
for(const b of w.buildings)for(let f=0;f<b.floors;f++){
 const loot=r.life.floor(b,f).loot;
 assert(loot.length<=1);
 if(loot.length){boxes++;assert(["med","weapon","armor","shield"].includes(loot[0].reward.kind))}
}
console.log(boxes,"item-only chests");
assert(boxes>0);
const wide=w.buildings.filter(b=>[[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>{
  const n=w.at(b.i+x,b.j+z);
  return n&&Math.abs(x?b.x-n.x:b.z-n.z)>34;
}));
assert(wide.length>=102&&wide.length<=123);
console.log(wide.length,"towers with a wide side street");
for(const coins of [0,799,800,1599,1600,2399,2400,9999]){
 reset();r.life.developerKit();r.life.money=coins;
 const expected=Math.min(3,Math.floor(coins/800));
 assert.equal(r.rescueTier,expected);
 Object.assign(r.p,{x:tower.x+12,y:w.target,z:tower.z,ground:true});
 step(.03);const a=r.rescue;
 Object.assign(r.p,{x:a.x,y:a.y+.01,z:a.z,ground:false,vy:-3});
 step(.02);assert(r.extraction);
 r.life.money=0;assert.equal(r.rescueTier,expected);assert.equal(a.boardingCoins,coins);
 step(5.3);assert.equal(r.end,"win");
}
console.log("Boarding coin thresholds and snapshots passed");
for(const b of w.ranking.slice(0,3)){
 reset(b);
 Object.assign(r.p,{x:b.x,y:w.target,z:b.z,ground:true,yaw:Math.PI/2});
 step(.03);assert(r.rescue&&!r.end);
 r.press("KeyW");r.press("ShiftLeft");step(1.46);
 console.log("exit",b.index,r.p.x-b.x,r.p.y);
 assert(r.p.x>b.x+11&&r.p.x<b.x+14);
 key("Space");step(1);assert(r.extraction&&!r.end);step(5.3);assert.equal(r.end,"win");
 assert(r.continueEscape());assert.equal(r.p.x,b.x+12.4);
}
reset();
for(const effect of ["spring","speed"]){
 reset();r.life.take(catalog(effect));Object.assign(r.p,{x:12,y:w.target,z:0,yaw:Math.PI/2,ground:true});
 r.press("KeyW");r.press("ShiftLeft");step(.18);key("Space");step(1.2);assert(r.extraction,effect);
}
reset();
const c=w.cars.find(c=>c.rise===7);assert(c);
c.ready=true;Object.assign(r.p,{x:c.x,y:c.base,z:c.z});key("KeyE");step(1.2);key("Space");assert(!r.mode);
Object.assign(r.p,{x:c.x+1.45,y:c.base,z:c.z-2.32,vy:0,ground:true});key("KeyE");step(2);assert.equal(c.y,c.base);
reset();const l=r.life;l.random=random;l.money=9000;
const s=l.shop(tower,49);
assert(l.buy(s,s.stock.find(a=>a.effect==="repair")));
for(const fee of [40,70,100,150,200,200,200]){
 assert.equal(l.fee(s),fee);l.restock(s);
 assert(s.stock.some(a=>a.effect==="insulated"));assert(!s.stock.some(a=>a.effect==="repair"));
}
const boots=s.stock.find(a=>a.effect==="insulated");
assert(l.buy(s,boots));assert.equal(l.boots,boots);const money=l.money;
assert(l.sell(boots));assert.equal(l.money,money+208);assert(!l.sell(boots));
const med=catalog("med"),before=l.money,used=l.used;
assert(!l.sell(med));assert(l.take(med)&&l.take(med));
for(const n of [1,2]){
 assert(l.sell(med));
 assert.deepEqual([l.money,l.packs,l.used],[before+n*50,2-n,used+2-n]);
}
assert(!l.sell(med)&&!l.sell(catalog("shield")));assert.equal(l.money,before+100);
const core=l.floor(tower,15).core;
for(const a of core.points){
 l.room=l.floor(tower,a.f);l.operate({type:"node",a});
}
for(let f=15;f<=19;f++)assert(l.floor(tower,f).core.off);
while(l.used<24)assert(l.take(catalog("med")));assert(!l.take(catalog("med")));
let cash=0,won=0,jackpots=0,coins=0,equip=0;
// Exhaust all cash tickets independently of the Monte Carlo sample.
const payouts=[];
for(let i=0;i<108;i++){
 const game=new (r.life.constructor)(r);
 let calls=0;
 game.random=()=>calls++<2?0:(i+.5)/108;
 const result=game.spin();payouts.push(result.coins);
 assert.equal(game.money,390-50+result.coins);
}
assert.equal(payouts.filter(c=>c===500).length,4);
assert.equal(payouts.reduce((a,b)=>a+b)*72,60*108*100);
const N=1000000;
for(let i=0;i<N;i++){
 l.money=50;l.shield=false;l.packs=l.kits=0;
 const result=l.spin();assert(result);
 if(result.symbol>=0)won++;
 if(result.coins){cash++;coins+=result.coins}
 if(result.coins===500)jackpots++;
 if(result.symbol>4)equip++;
}
console.log({won,cash,jackpots,equip,coinReturn:coins/N});
assert(Math.abs(coins/N-60)<.4);
assert(Math.abs(won/N-.9)<.005&&Math.abs(cash/won-.8)<.01&&Math.abs(jackpots/cash-1/27)<.003);
const funds=[];
for(let i=0;i<2000;i++){
 const l=new (r.life.constructor)(r);l.random=random;
 for(let f=0;f<49;f++){
   for(const a of l.floor(tower,f).loot)l.take(a.reward);
 }
 for(let g=0;g<16;g++)l.wound({hp:1},3);
 funds.push(l.money+Math.floor(([...l.weapons,...l.equipment].reduce((n,o)=>n+l.sellPrice(o),0)+l.packs*l.sellPrice(med))/2));
}
funds.sort((a,b)=>a-b);console.log("50F cash plus half salvage",funds[500],funds[1000],funds[1500]);
reset();Object.assign(r.p,{x:608,y:0,z:0,ground:true,vz:-9.6});
for(let i=0;i<10;i++){
 r.press("KeyC");r.press("Space");r.keys.KeyC=r.keys.Space=false;
 assert(Math.hypot(r.p.vx,r.p.vz)<12.68);step(.87);
}
reset();Object.assign(r.p,{x:-1.55,y:2,z:-4.7,yaw:Math.PI/2,ground:true});
r.press("KeyW");r.press("Space");step(.8);assert(r.p.y<3.9);
reset();Object.assign(r.p,{x:11.6,z:8,y:1.25,vy:5,vz:-6,ground:false});
r.press("KeyW");step(.04);assert(r.p.wall&&r.p.y<=1.25);
r.p.yaw=Math.PI;step(.24);assert(!r.p.wall&&r.p.wallEnded);
console.log("Boarding, recall, security, purchases, odds and movement passed");
