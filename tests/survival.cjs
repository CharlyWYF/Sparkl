const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};

function free(x=608,y=0,z=0){
 r.reset(null,"free");r.life.random=()=>1;
 Object.assign(r.p,{x,y,z,yaw:0,pitch:0,ground:false});
}
for(const [height,duck,hp] of [[15,false,100],[15.1,false,99],[32.5,false,55],[32.5,true,75],[50,false,10],[50,true,50],[50.1,true,0],[80,false,0]]){
 free(608,height);if(duck)r.press("KeyC");step(3.5);
 assert.equal(r.life.hp,hp,"fall "+height);assert.equal(r.end==="dead",!hp);
}
free(608,160);w.pits.push({x:608,y:0,z:0});step(5);assert.equal(r.life.hp,100);w.pits.pop();
free();r.press("KeyW");step(.28);r.press("KeyC");step(.04);assert(r.p.slide>0);
r.press("Space");step(.1);assert(r.p.y>.5&&!r.p.slide);
const tower=w.at(0,0);
free(0,8,0);
const room=r.life.floor(tower,2);
// Complete the HUD pickup animation in the headless simulation.
r.event=(type,data)=>{if(type==="loot")data.land?.()};
room.secure=true;room.loot=["med","shield","shield"].map((kind,i)=>({x:0,z:0,y:8,reward:{kind,name:kind}}));
r.time=(Math.PI-2)/1.55;step(.02);assert.equal(r.life.packs,0);
function interact(){r.press("KeyE");step(.02);r.keys.KeyE=false}
interact();interact();interact();assert.equal(r.life.packs,1);
assert.equal(r.life.alarm.units.length,4);assert.equal(r.life.shield,20);assert(room.loot.at(-1).taken);assert.equal(r.life.alarm.units[0].hp,4.5);
r.life.laser();assert.equal(r.life.shield,6);assert.equal(r.life.hp,100);
r.life.laser();assert.equal(r.life.hp,92);
r.press("KeyH");assert.equal(r.life.hp,100);
r.life.take({kind:"shield"});r.life.damage(4,"地面漏电");assert.equal(r.life.shield,16);
r.life.limit=r.life.used;assert(r.life.canClaim({kind:"shield"}));
r.life.take({kind:"shield"});assert.equal(r.life.shield,20);r.life.limit=24;
const team=r.life.alarm.units;
step(6);
assert(team.some(d=>d.f===2),"pursuit via service core");
r.life.gear={reach:3,power:5};r.press("KeyF");step(.02);
assert(team.some(d=>!d.hp));
free();
const life=r.life;
const shaft=w.ladders.find(a=>a.kind==="shaft"&&a.backups.length===(a.y-a.base)/4);
assert(shaft);
const ramp=shaft.backups[0];
life.random=()=>0;
life.collapse(ramp,608,.1,0);assert(ramp.broken&&life.debris.length===5);
life.collapse(shaft,608,.1,0);
step(8);assert(!shaft.broken&&ramp.broken&&!life.debris.length);
free(shaft.x,shaft.base,shaft.z);assert(!ramp.broken);r.life.random=()=>0;
r.press("KeyE");step(.5);assert(shaft.broken&&!r.mode);
step(6);assert(shaft.broken);
r.life.collapse(ramp,0,0,0);assert(!ramp.broken);
free();assert(!shaft.broken);
for(const order of [0,1]){
  free();r.life.random=()=>0;
  const stairs=w.buildings.flatMap(b=>b.ramps.filter(o=>o.stair));
  for(const a of order?[...stairs,...w.ladders]:[...w.ladders,...stairs])r.life.collapse(a,0,0,0);
  for(const s of stairs)if(s.broken)assert(s.backup&&!s.backup.broken);
  for(const a of w.ladders)if(a.kind==="shaft"&&a.broken)
    assert(a.backups.length===(a.y-a.base)/4&&a.backups.every(o=>!o.broken));
}
free();
const items=[0,1,2,3].map(i=>({name:"Item"+i}));
r.life.weapons=items;r.life.gear=items[1];
assert(!r.life.craft([items[0],items[0],items[1]]));
assert(r.life.craft([items[0],items[2],items[3]]));assert.equal(r.life.gear,items[1]);
assert.equal(r.life.weapons.length,1);
const panel=w.solid(608,5,-81,9,10,.2,"wall");panel.structure=true;
r.press("KeyG");assert(!r.mode&&r.life.ropes===1);
r.keys.KeyG=false;r.p.z=-.9;
r.press("KeyG");assert.equal(r.mode?.type,"rope");assert.equal(r.life.ropes,0);
step(1);assert.equal(r.mode.type,"rope");assert(r.p.z>panel.s+10);
r.press("Space");step(.01);assert(!r.mode&&r.p.vy>0);
const ledge=w.solid(608,9,0,4,2,4,"slab");
free(608,10,0);r.p.ground=true;r.p.vz=-9;
r.press("KeyW");r.press("KeyC");step(.28);
assert(!r.p.ground&&!r.p.slide);
const speed=-r.p.vz;step(.34);assert(speed>8&&Math.abs(r.p.vz+speed)<.001);
const side=w.solid(603,4,25,.2,8,20);
free(603.85,2,25);Object.assign(r.p,{yaw:-Math.PI*.28,vx:-3,vz:-3});
r.press("KeyW");step(.04);assert(r.p.wall);
r.keys.KeyW=false;step(.08);r.press("Space");step(.02);assert(r.p.vx>4&&r.p.vy>6);
console.log("Damage, shield, pursuit, permanent breaks, crafting, 80 m grapple, slide and wall jump passed");
