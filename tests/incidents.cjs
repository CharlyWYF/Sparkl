const fs=require('fs'),assert=require('node:assert/strict');
const {city,Run,seaAt,Breakage}=new Function(['vendor/cannon-es','blocks','identity','plans','city','expedition','runner','breakage']
 .map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+';return {city,Run,seaAt,Breakage}')();
const w=city(),tower=w.ranking[0],r=new Run(w),step=t=>{for(let n=0;n<Math.round(t*120);n++)r.step(1/120)};
for(const duration of [60,61,123,600,1440]){
 const level=s=>seaAt(s/duration,w.target,duration);
 assert(level(59.99)<0&&Math.abs(level(60))<1e-9);
 if(duration===60)continue;
 let last=0;
 for(let i=1;i<=5;i++){
   const y=level(60+(duration-60)*i/5);
   assert(Math.abs(y-last-(w.target-1.2)*(i+9)/60)<1e-6);
   last=y;
 }
 assert.equal(last,w.target-1.2);
}
function place(b,f,x=0,z=0){
 r.reset(b);r.life.random=()=>1;
 Object.assign(r.p,{x:b.x+x,y:f*4,z:b.z+z,ground:true});
}
const security=w.buildings.flatMap(b=>[...b.security].map(([f,k])=>({b,f,k})));
const service=w.buildings.flatMap(b=>[...b.service.values()]);
console.log("Lock / trial / live",security.filter(a=>a.k==="lock").length,security.filter(a=>a.k==="trial").length,service.length);
for(const k of ["lock","trial"]){
 const {b,f}=security.find(o=>o.b===tower&&o.k===k);
 place(b,f);step(.05);
 if(k==="lock"){
   assert(r.life.alarm?.locked);r.time+=80;step(.03);assert(r.life.alarm.locked);
   for(const d of r.life.alarm.units)r.life.wound(d,10);
   step(.04);assert(!r.life.alarm&&r.life.room.cleared);
 }else{
   assert(r.life.trial);assert(Math.abs(r.life.trial.until-r.time-28)<.2);r.time+=28.1;step(.02);assert.equal(r.end,"dead");
   place(b,f);step(.05);r.p.y+=8;step(.01);assert(!r.life.trial&&!r.end);
 }
}
for(const a of service){
 const b=a.b,f=a.base/4;
 place(b,f,a.x-b.x,a.z-b.z);
 const room=r.life.floor(b,f);
 assert(room.live&&room.ladder===a&&!b.stairs[f]&&!b.shaft[f]);
 room.secure=room.trial=false;
 const mats=r.life.mats(room);assert(mats.length<=8);
 const q=mats[1];
 assert(r.life.insulated(room,{x:q.x+q.w*.549,z:q.z}));
 assert(!r.life.insulated(room,{x:q.x+q.w*.551,z:q.z}));
 r.press("KeyE");r.keys.KeyS=true;step(1.02);delete r.keys.KeyS;step(.2);
 assert(Math.abs(r.p.y-a.y)<.01&&!a.hatch.open,"hatch "+b.index+"/"+f);
}
// Pulling the analog stick back must not descend. Exit from below
// the halfway point must continue up to the next floor, never round down.
const shaft=w.ladders.find(q=>q.kind==="shaft"&&q.y-q.base>=8);
place(shaft.b,shaft.base/4,shaft.x-shaft.b.x,shaft.z-shaft.b.z);
r.mode={type:"ladder",a:shaft,startX:shaft.x,startZ:shaft.z,align:0};
r.pad={active:true,x:0,y:.7,buttons:[]};
for(let i=0;i<132;i++){
 const h=r.p.y;
 if(i===26)r.use=true;
 r.special(1/120);r.use=false;
 assert(r.p.y>=h&&r.p.y-h<.051);
 if(!r.mode)break;
}
assert.equal(r.p.y,shaft.base+4);
r.pad.active=false;
{
 const {b,f}=security.find(q=>q.k==="lock"&&q.b.stairs[q.f]);
 place(b,f,-7.5,-4.7);step(.04);assert(r.life.alarm?.locked);
 r.life.invincible=true;
 const walk=(yaw,t)=>{r.p.yaw=yaw;r.keys.KeyW=true;step(t);delete r.keys.KeyW;step(.17)};
 walk(Math.PI/2,1.3);walk(Math.PI,.43);walk(-Math.PI/2,1);
 console.log("Locked landing",r.p.x-b.x,r.p.y-f*4,r.p.z-b.z);
 assert(r.p.y>f*4+3.45&&r.p.y<f*4+4);
 walk(Math.PI/2,1);assert(Math.abs(r.p.y-f*4-2)<.08);
 for(const d of r.life.alarm.units)r.life.wound(d,30);
 step(.05);walk(-Math.PI/2,1.16);assert(Math.abs(r.p.y-f*4-4)<.05);
}
const a=service.find(a=>a.b===tower);
place(tower,a.base/4);const e=r.life,room=e.floor(tower,a.base/4);room.secure=room.trial=false;
const pad=e.mats(room)[3];Object.assign(r.p,{x:pad.x,z:pad.z});
step(.06);assert(e.insulated(room,r.p)&&e.hp===100);
const d={x:r.p.x+3.5,y:r.p.y+1.45,z:r.p.z,hp:4,f:room.f};
assert(e.aimShot(d));r.time+=1;e.fireShot(d);assert.equal(e.hp,86);
assert(e.chaseScale(30)>e.chaseScale(28)&&e.chaseScale(50)>e.chaseScale(30));
console.log("Mat blocks shock, direct laser hits for 14");
// Free edges must be climbable. A continuation of the slab or a ceiling blocks the same action.
for(const type of ["storey","slab"]){
 const z=type==="storey"?18:37;
 w.solid(610,1.86,z-2,5,.28,4,type);
 place(tower,0,610,z+.6);r.press("KeyE");step(.25);assert.equal(r.mode?.type,"hang");
 r.press("KeyW");step(.65);assert.equal(r.p.y,2);
 w.solid(610,1.86,z+1,5,.28,2,type);
 place(tower,0,610,z+.6);assert(!r.grab());
}
const phys=new Breakage(w);
for(const kind of ["partition","chair","screen","table","books","vase"]){
 const b=w.buildings.find(t=>t.parts.some(o=>o.frag===kind));
 const o=b.parts.find(o=>o.frag===kind);
 place(b,0);r.p.x=o.x-2;r.p.y=Math.floor(o.y/4)*4;r.p.z=o.z;
 r.smash(o);phys.smash(o,r.p);
 assert(phys.pieces.length>1&&o.broken&&!w.around(o.x,o.z).includes(o));
 let contact=false;
 for(let i=0;i<204;i++){
   phys.step(1/60,r.p);
   if(phys.world.contacts.length)contact=true;
   if(i===190)assert(phys.pieces[0].alpha<1&&phys.pieces[0].alpha>0);
 }
 assert(contact,"missing contacts "+kind);
 phys.step(.04,r.p);assert.equal(phys.pieces.length,0);
 r.reset();assert(!o.broken);
}
console.log("Tide, landing, alarm, laser, service ladders and six debris families passed");
