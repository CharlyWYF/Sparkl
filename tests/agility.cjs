const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run}=new Function(["blocks","identity","plans","city","expedition","runner"].map(f=>fs.readFileSync(f+".js","utf8")).join("\n")+";return {city,Run}")();
const w=city(),b=w.ranking[0],r=new Run(w);
const tick=()=>r.step(1/120);
function floor(f){
 r.reset(b);r.life.random=()=>1;
 const room=r.life.floor(b,f);room.live=true;
 Object.assign(r.p,{x:b.x,z:b.z,y:room.y,ground:true});
 return room;
}
const confined=floor(51);
for(const type of ["ladder","hang","pull","vault"]){
 r.mode={type};r.life.shield=true;r.life.laser();assert(r.life.shield);
 r.life.shield=false;r.life.laser();assert.equal(r.life.hp,100);
}
r.mode=null;r.p.track={};r.p.ground=false;r.life.laser();assert.equal(r.life.hp,100);
r.p.track=null;r.life.laser();assert.equal(r.life.hp,86);
// Late-game lockdown, bare hands only. React to the telegraph, counter as we land.
Object.assign(confined,{secure:true,lock:true,trial:false});
r.p.ground=true;r.life.hp=100;
r.time=(Math.ceil(51/Math.PI)*Math.PI-51)/1.55;
tick();assert(r.life.alarm?.locked);
for(let i=0;i<120*38&&r.life.alarm&&!r.end;i++){
 const attack=r.life.alarm.units.some(d=>d.hp&&d.charge&&d.charge.at-r.time<.4);
 if(r.p.ground&&attack)r.press("Space");
 if(i%40===0)r.press("KeyF");
 tick();r.keys.KeyF=false;r.keys.Space=false;
}
console.log("Unarmed lockdown",r.life.hp,r.time,r.life.alarm?.units.map(d=>d.hp));
assert(!r.end&&confined.cleared&&!r.life.gear&&!r.life.boots);
// Test both directions using movement inputs, not a teleport between mats.
for(const f of [40,41])for(const reverse of [false,true]){
 const room=floor(f),mats=r.life.mats(room).slice(0,7);
 if(reverse)mats.reverse();
 const p=r.p;
 Object.assign(p,{x:mats[0].x,z:mats[0].z});tick();
 for(const next of mats.slice(1)){
   p.yaw=Math.atan2(next.x-p.x,p.z-next.z);
   const stride=Math.hypot(next.x-p.x,next.z-p.z);
   r.pad={active:true,buttons:new Set(),x:0,y:-stride/(9.6*.86)};
   for(let j=0;j<10;j++)tick();
   r.press("Space");
   for(let j=0;j<130;j++){
     tick();r.keys.Space=false;
     if(p.ground){
       r.pad={};for(let k=0;k<22;k++)tick();
       break;
     }
   }
   assert(Math.hypot(p.x-next.x,p.z-next.z)<.82&&p.ground&&r.life.hp===100,"missed "+JSON.stringify(next)+" at "+JSON.stringify([p.x,p.y,p.z,r.life.hp]));
 }
}
console.log("Climb protection and both no-damage crossings passed");
