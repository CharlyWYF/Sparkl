const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,airLanes,flightPoint,busesAt,streetPlan}=new Function(["blocks","identity","plans","city","expedition","runner","streets","motion"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+";return {city,Run,airLanes,flightPoint,busesAt,streetPlan}")();
const w=city(),a=w.airTraffic=airLanes(w);
for(const lane of [...a.lanes,...a.busRoutes]){
 const r=a.busRoutes.includes(lane)?7:3.5;
 const obs=a.solids.filter(s=>s.h>=lane.h-2.5);
 for(let d=0;d<lane.length;d+=.5){
   const p=flightPoint(lane,d);
   assert.equal(p.y,lane.h);
   assert(!obs.some(b=>Math.abs(p.x-b.x)<b.rx+r&&Math.abs(p.z-b.z)<b.rz+r),"collision "+JSON.stringify(p));
 }
}
console.log(a.busRoutes.map(q=>[q.h,q.length.toFixed(1)]));


assert.equal(busesAt(w,59.99,600,new Set()).length,0);
assert.equal(busesAt(w,600,600,new Set()).length,0);
const r=new Run(w);r.time=60;r.buses=busesAt(w,60,600,r.usedBuses);
assert.equal(r.buses.length,12);
const b=r.buses[0];
Object.assign(r.p,{x:b.x,y:b.y-27,z:b.z,yaw:0,pitch:Math.PI/2,ground:false});
r.life.ropes=2;r.launch();assert.equal(r.mode?.a.bus,0);
const tick=()=>{r.time+=1/120;r.buses=busesAt(w,r.time,600,r.usedBuses);r.reel(1/120)};
for(let i=0;i<240;i++)tick();
assert(r.mode.hold&&r.usedBuses.has(0));
r.keys.KeyZ=true;
for(let i=0;i<90;i++)tick();
assert(Math.abs(r.mode.length-6.25)<.01);
r.keys={KeyW:true,KeyX:true};
for(let i=0;i<430;i++){
 tick();assert(r.mode?.length<=10);
 const q=r.mode.a,angle=Math.atan2(Math.hypot(q.x-r.p.x,q.z-r.p.z),q.y-r.p.y-r.p.eye);
 assert(angle<=66.01*Math.PI/180);
}
r.releaseRope();assert(!r.mode&&r.life.ropes===1);
Object.assign(r.p,{x:r.buses[0].x,z:r.buses[0].z,pitch:Math.PI/2});
assert.notEqual(r.anchor()?.bus,0);
const plan=streetPlan(w);
for(const t of [...plan.parking,...plan.trees]){
 assert(plan.offRoad(t.x,t.z,1.15));
 if(Math.abs(t.z)<=82)assert(Math.abs(t.x-(135.23-25.5*Math.abs(t.z/82)**3.15))>4.35);
}
const test=new Run(w);test.reset(null,"free");test.life.ropes=1;
Object.assign(test.p,{x:0,y:0,z:16,yaw:0,pitch:.44,ground:true});
test.launch();for(let i=0;i<45;i++)test.step(1/120);
assert(test.mode?.hold,"ground should support a low tether");
test.releaseRope();test.life.developerKit();test.life.infinite=true;
test.life.hp=25;const stock=test.life.packs;
test.life.heal();assert.equal(test.life.packs,stock);
const weapon=test.life.weapons[0];test.life.discard(weapon);
assert(test.life.weapons.includes(weapon));
console.log("Curb spaces / street trees",plan.parking.length,plan.trees.filter(q=>q.street).length);
console.log("Transit, one-use hook, reel and swing cone passed");
