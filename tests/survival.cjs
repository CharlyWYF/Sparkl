const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};

function free(x=608,y=0,z=0){
 r.reset(null,"free");r.life.random=()=>1;
 Object.assign(r.p,{x,y,z,yaw:0,ground:false});
}
for(const [height,duck,hp] of [[10,false,100],[10.1,false,0],[10.1,true,50],[40,true,50],[40.1,true,0]]){
 free(608,height);if(duck)r.press("KeyC");step(3);
 assert.equal(r.life.hp,hp,"fall "+height);assert.equal(r.end==="dead",!hp);
}
free(608,160);w.pits.push({x:608,y:0,z:0});step(5);assert.equal(r.life.hp,100);w.pits.pop();
free();r.press("KeyW");step(.28);r.press("KeyC");step(.04);assert(r.p.slide>0);
r.press("Space");step(.1);assert(r.p.y>.5&&!r.p.slide);
const tower=w.at(0,0);
free(0,8,0);
const room=r.life.floor(tower,2);
room.secure=true;room.loot.push({name:"急救包",med:true,x:0,z:0});
r.time=(Math.PI-2)/1.55;step(.02);assert.equal(r.life.packs,1);
assert.equal(r.life.alarm.units.length,2);
Object.assign(r.p,{x:5,y:12,z:.5});step(1.8);assert.equal(r.life.hp,86);
r.press("KeyH");assert.equal(r.life.hp,100);
r.life.gear={reach:3,power:3};r.press("KeyF");step(.02);
assert.equal(r.life.alarm.units[1].hp,0);
free(-4.4,9,-4.7);r.p.ground=true;r.life.random=()=>0;
step(.1);assert(r.life.failed.size===1&&r.life.debris.length===5);
const ramp=[...r.life.failed.keys()][0];assert(ramp.broken);
step(5.2);assert(!ramp.broken&&!r.life.debris.length);
const shaft=w.ladders.find(a=>a.kind==="shaft");
free(shaft.x,shaft.base,shaft.z);r.life.random=()=>0;
r.press("KeyE");step(.5);assert(shaft.broken&&!r.mode);
step(5);assert(!shaft.broken);r.keys.KeyE=false;r.press("KeyE");step(2.2);
assert(Math.abs(r.p.y-shaft.y)<.02);
free();
for(const b of w.buildings)assert(!portCheck(b),"water building "+b.index);
function portCheck(b){return Math.abs(b.x)<92&&b.z>139}
console.log("Survival, fall thresholds, melee, slide jump, fault recovery passed");
