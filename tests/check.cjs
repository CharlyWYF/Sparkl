const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};
// Isolate route geometry from random incidents. Faults are covered in survival.cjs.
const reset=r.reset.bind(r);
r.reset=(...args)=>{reset(...args);r.life.random=()=>1;
 const room=r.life.floor.bind(r.life);
 r.life.floor=(b,f)=>{const q=room(b,f);if(q)q.live=q.secure=q.lock=q.trial=false;return q};
};
landscape(noop,noop,noop,noop,w);
for(const b of w.buildings)ornaments(b,noop,noop,w);
console.log(w.buildings.length,w.buildings.reduce((s,b)=>s+b.h,0)/225,w.panes.length,w.links.length,...["deck","pads","line","drop","ramp"].map(k=>w.links.filter(a=>a[k]).length));
const step=(time)=>{for(let i=0;i<Math.round(time*120);i++)r.step(1/120)};
const m=w.districts3d.museum;
r.reset(null,"free");
const use=()=>{r.press("KeyE");step(.04);r.keys.KeyE=false;step(.05)};
function selectWork(id){
 const a=m.works.find(o=>o.id===id);
 Object.assign(r.p,{x:a.x,z:a.z+3.25,y:8,yaw:0});
 use();
}
Object.assign(r.p,{...m.lift});use();assert.equal(r.mode,null);
selectWork(1);assert.equal(m.progress,1);
selectWork(0);assert.equal(m.progress,0);
for(const id of [1,3,5])selectWork(id);
assert.equal(m.progress,3);
Object.assign(r.p,{...m.lift});use();step(2.58);assert.equal(r.p.y,16);
r.press("KeyA");step(.91);r.keys.KeyA=false;step(.25);
assert.equal(r.p.y,16);assert(r.p.x< -110.4);
step(3);assert.equal(m.lift.y,8.12);
r.reset();assert.equal(m.progress,0);
console.log("West gallery sequence, lift landing and reset passed");
if(!process.argv.includes("--halls")){
for(let i=0;i<=512;i++){
 const u=i/16;
 for(const radius of [10,13,19.25,22.6,23.9]){
   const [x,z]=arena.pose(u,radius);
   assert(Math.abs(arena.coords(x,z)[1]-radius)<1e-6);
   assert(Number.isFinite(arena.floor(x,z)));
   if(radius>22)assert(Math.abs(arena.floor(x,z)-12)<1e-6);
   if(radius>=13)assert(Math.abs(arena.canopy(x,z)-arena.roof(u,radius))<1e-6);
 }
}
r.reset(null,"free");
Object.assign(r.p,{x:101,y:.18,z:40,yaw:Math.PI});
r.press("KeyW");step(1.92);
assert(Math.abs(r.p.y-12)<.02&&r.p.z>49,"stand aisle "+JSON.stringify(r.p));
r.reset(null,"free");
Object.assign(r.p,{x:73,y:0,z:0,yaw:Math.PI/2});
r.press("KeyW");step(3.3);
assert(r.p.x>90&&r.p.y===.18,"tunnel "+JSON.stringify(r.p));
console.log("amenities",w.sites.map(b=>[b.index,b.x,b.z,b.h]));
assert.equal(new Set(w.buildings.map(b=>JSON.stringify(b.profile))).size,225);
for(const b of w.sites){
 r.reset(b,"free");
 Object.assign(r.p,{x:b.x-9.62,z:b.z+2.62,y:b.h,yaw:Math.PI/2});
 r.press("KeyW");step(3.29);
 assert(Math.abs(r.p.y-b.place.y)<.02,"ramp "+b.index+" "+JSON.stringify(r.p));
}
const rot=w.sites[2];
r.reset(rot,"free");Object.assign(r.p,{x:rot.x+10,z:rot.z,y:rot.place.y});
step(2);assert(r.p.z<rot.z-.9&&r.p.y===rot.place.y);
console.log("ducts",w.districts3d.ducts.length);
for(const d of w.districts3d.ducts){
 r.reset(null,"free");
 Object.assign(r.p,{x:d.x-d.len/2-.53,z:d.z,y:d.base,yaw:Math.PI/2});
 r.press("KeyC");r.press("KeyW");step((d.len+1.32)/3);
 assert(r.p.x>d.x+d.len/2&&Math.abs(r.p.y-d.base-4)<.1,"duct "+JSON.stringify([d.x,d.z,r.p]));
}
let nDoors=0;
for(let use=0;use<5;use++){
 const b=w.buildings.find(a=>a.use===use&&!a.buildingSite&&a.floors>5);
 for(let f=1;f<=3;f++){
   const o=b.doors.find(d=>Math.floor(d.y/4)===f);if(!o&&b.atria.some(a=>a.f<=f&&a.f+2>=f))continue;
   assert(o);nDoors++;
   r.reset(b,"free");
   Object.assign(r.p,{x:o.x,z:o.z-.92,y:4*f,yaw:Math.PI});
   r.press("KeyW");step(.2);assert(r.p.z<o.z);
   r.press("KeyE");step(.03);assert(o.open,o.name);r.keys.KeyE=false;
   step(.22);assert(r.p.z>o.z,o.name);r.keys.KeyW=false;
   r.p.yaw=0;r.press("KeyE");step(.035);assert(!o.open);
 }
}
console.log("Continuous rings, aisle, tunnel and",nDoors,"interactive doors passed");

for(const b of w.buildings){
 assert(b.links.length||b.seal<0,"no way out");
 r.reset(b);
 const walk=(key,t)=>{r.press(key);step(t);r.keys[key]=false;step(.19)};
 walk("KeyW",2.76);walk("KeyD",.85);walk("KeyW",.655);walk("KeyD",.43);
 assert(Math.abs(r.p.z-b.z+3.8)<.5,JSON.stringify(r.p));
 assert.equal(!!r.near, b.shaft[0]);
 if(r.near){r.press("KeyE");step(2);assert(r.p.y>0&&r.p.y<b.h)}
 assert(b.stairs.every((v,i)=>i===b.seal?!v&&!b.shaft[i]:v||b.shaft[i]||b.service.has(i)||b.atria.some(a=>i===a.f||i===a.f+1)));
 for(const l of b.links)if(l.deck)assert(Math.abs(b.seal-(l.level-(b===l.a?0:1)))>1);

}
let flood=0;while(seaAt(flood/TIME,w.target)<0)flood+=1/120;r.reset();step(flood+9.97);assert(!r.end);step(.05);assert.equal(r.end,"drowned");
r.reset();r.time=TIME-.001;step(.025);assert.equal(r.end,"timeout");
r.reset();Object.assign(r.p,{x:8,z:4,y:GOAL});step(.01);assert(!r.end&&r.rescue);
r.reset();r.water=0;r.time=60;step(1);assert(r.wet>.9);r.p.y=4;step(.01);assert.equal(r.wet,0);
const glazed=w.buildings.find(b=>b.curtain);r.reset();Object.assign(r.p,{x:glazed.x+4.3,y:0,z:glazed.z+12});r.press("KeyF");step(.02);assert.equal(r.broken.length,1);
r.reset();Object.assign(r.p,{x:-7.4,y:8,z:-4.7,yaw:Math.PI/2});r.press("KeyW");step(1.1);assert.equal(r.p.y,10);
r.p.yaw=Math.PI;step(.39);r.p.yaw=-Math.PI/2;step(1.07);assert.equal(r.p.y,12,JSON.stringify(r.p));
for(const a of w.ladders.filter(l=>l.kind)){
 r.reset(a.b,"free");Object.assign(r.p,{x:a.x,y:a.base||0,z:a.z});
 r.press("KeyE");step((a.y-r.p.y)/6+.75);assert(Math.abs(r.p.y-a.y)<.0001,JSON.stringify(r.p));
}
for(const l of w.links){
  const {a,b,dx,dz}=l;
  if(l.line||l.pads||l.drop){
    const options=l.line?[l.line.a,l.line.b]:l.pads||[l.drop];
    for(const p of options){
      if(p.y>=w.target)continue; // The central rooftop ends the run on contact.
      r.reset(null,"free");Object.assign(r.p,{x:p.x,y:p.y,z:p.z});
      r.press("KeyE");step(l.line?l.line.length/15+.62:23);
      const target=p===options[0]&&!l.drop?b:l.drop?l.drop.target:a;
      const expected=l.drop?target.y:target.h;
      assert(Math.abs(r.p.y-expected)<.1&&Math.hypot(r.p.x-target.x,r.p.z-target.z)<10,'route '+a.index+" "+b.index);
    }
  }
  if(l.deck){
    r.reset();Object.assign(r.p,{x:a.x+dx*8,y:l.level*4,z:a.z+dz*8,yaw:Math.atan2(dx,-dz)});
    r.press("KeyW");r.press("ShiftLeft");step(1.61);
    assert(Math.abs(r.p.y-(l.level-1)*4)<.08&&Math.hypot(r.p.x-b.x,r.p.z-b.z)<10.6,'gap '+a.index+' '+b.index+' '+JSON.stringify(r.p));
  }
  for(const dir of [-1,1]){
    const from=dir>0?a:b,to=dir>0?b:a;
    for(const type of ['ramp'])if(l[type]){
      const roof=type==="ramp";
      if(roof&&from.h>=w.target)continue;
      r.reset(null,"free");Object.assign(r.p,{x:from.x+dir*dx*9,y:roof?from.h:l.level*4,z:from.z+dir*dz*9,yaw:Math.atan2(dir*dx,-dir*dz)});
      r.press("KeyW");step(2.5);
      assert(Math.abs(r.p.y-(roof?to.h:l.level*4))<.05&&Math.hypot(r.p.x-to.x,r.p.z-to.z)<10.6,'walk '+type+" "+from.index+" "+to.index+' '+JSON.stringify(r.p));
    }
  }
}
r.reset(null,"free");r.time=TIME+10;step(.5);assert(!r.end&&r.water<0);
r.reset(null,"relay");console.log('gates',r.gates.map(a=>a.index));assert(r.gates.length>=11);
for(const b of r.gates){
  Object.assign(r.p,{x:b.x,z:b.z,y:b.h,ground:true});step(.05);
}
assert.equal(r.end,"win");
r.reset(w.at(0,0));Object.assign(r.p,{x:0,y:0,z:18,yaw:0});r.press("KeyW");r.press("ShiftLeft");step(.5);r.press("KeyC");step(.1);assert(r.p.slide>0);
r.reset();Object.assign(r.p,{x:13,z:-2.4,yaw:0});r.press("KeyW");r.press("Space");step(.45);assert(r.p.y>=1);
r.reset();Object.assign(r.p,{x:11.6,z:8,yaw:0});r.press("KeyW");r.press("ShiftLeft");step(.2);r.press("Space");step(.12);assert(Math.abs(r.p.wall)>.2);r.keys.Space=false;r.press("Space");step(.02);assert(r.p.vx>4);

}
const walkTo=(axis,t)=>{
 const p=r.p;
 if(r.end)return;
 const d=t-p[axis];
 if(Math.abs(d)<.04)return;
 const key=axis==='x'?(d>0?"KeyD":"KeyA"):(d>0?"KeyS":"KeyW");
 p.yaw=0;r.press(key);step(Math.abs(d)/5.8);r.keys[key]=false;step(.22);
 assert(r.end||Math.abs(p[axis]-t)<.31,'unable to reach '+axis+' '+t+' '+JSON.stringify(p));
};
function ascend(b,floor){
 const p=r.p;
 while(!r.end&&p.y<floor*4-.1){
   const f=Math.round(p.y/4);
   walkTo('z',b.z);
   const atrium=b.atria.find(a=>a.f===f);
   if(atrium){
     const {dir,z,exitZ}=atrium;
     const X=x=>walkTo("x",b.x+dir*x),Z=z=>walkTo("z",b.z+z);
     const climb=(yaw)=>{
       p.yaw=yaw;r.press("KeyE");step(.25);r.keys.KeyE=false;
       assert.equal(r.mode?.type,"hang","missed grip "+b.index+" "+f+" "+JSON.stringify(p));
       r.press("KeyW");step(.12);r.keys.KeyW=false;step(.45);
     };
     const right=dir*Math.PI*.5;
     if(atrium.garden){
       const k=atrium.route;
       X(k===14?0:-8);Z(3.38);X(8);Z(9.42);
       if(k===14){
         X(1.6);climb(-right);X(0);
       }else if(k===13){
         X(4);const key=dir===1?"KeyA":"KeyD";
         r.press(key);step(.29);r.press("Space");step(.78);
         r.keys.Space=r.keys[key]=false;step(.25);X(-4);
       }else X(-8);
     }else if(atrium.car){
       const c=atrium.car;
       const tap=()=>{r.press("KeyE");step(.05);r.keys.KeyE=false;step(.05)};
       for(const id of (c.route===9?c.order:c.route===10?[0,2]:[0,1,2])){
         Z(6.1);X((id-1)*5*dir);Z(7.5);tap();
       }
       if(c.phase)for(const id of c.order){Z(6.1);X((id-1)*5*dir);Z(7.5);tap()}
       assert(c.ready,"power "+c.route);
       Z(5);X(0);Z(4.08);tap();step(Math.max(2.6,c.rise)+.1);
     }else if(atrium.path){
       let x=atrium.path[0][0],z=.48;
       X(x);
       for(const [u,v] of atrium.path){
         const dx=Math.sign(u-x),dz=Math.sign(v-z);
         if(dx)X(u-dx*2.34);else Z(v-dz*2.34);
         climb(Math.atan2(dx*dir,-dz));
         X(u);Z(v);x=u;z=v;
       }
     }else if(atrium.route===0){
       X(-7.5);Z(z-2.31);climb(Math.PI);
       Z(z);X(-6.06);climb(right);
       X(-3.17);Z((z+exitZ)/2);X(-2.32);climb(right);
       X(.3);Z(exitZ);X(1.45);climb(right);X(5.32);
     }else if(atrium.route===1){
       X(-6.75);Z(3.27);climb(Math.PI);
       Z(6.41);climb(Math.PI);
       Z(8.4);X(-.65);Z(7.57);climb(0);
       Z(5.62);X(.63);climb(right);X(4.12);
     }else if(atrium.route===2){
       X(-7.45);Z(3.49);climb(Math.PI);Z(6.65);
       p.yaw=Math.PI;r.press("KeyE");step(.26);r.keys.KeyE=false;
       assert(r.mode?.covered,"start under frieze");
       const side=dir===1?"KeyA":"KeyD";
       r.press(side);step(2.58);r.keys[side]=false;assert(!r.mode.covered);
       r.press("KeyW");step(.12);r.keys.KeyW=false;step(.46);
       Z(8.14);X(1.95);climb(right);X(4.61);Z(6.74);climb(0);
     }else if(atrium.route===3){
       X(-6.94);Z(4.23);climb(Math.PI);
       Z(6.5);X(-5.57);climb(right);
       p.yaw=right;r.press("KeyC");r.press("KeyW");step(2.76);
       r.keys.KeyW=r.keys.KeyC=false;step(.24);
       X(4.46);climb(right);X(7.12);Z(5.55);climb(0);
     }else{
       X(-7.96);Z(4.04);climb(Math.PI);Z(6.5);X(-6.95);climb(right);X(-2.19);
       p.yaw=right;r.press("KeyE");step(.25);r.keys.KeyE=false;
       assert.equal(r.mode?.type,"swing");r.press("Space");step(1.08);r.keys.Space=false;
       assert(Math.abs(p.y-b.h)<.01||Math.abs(p.y-f*4-4.52)<.08,"swing landing "+JSON.stringify(p));
       X(5.85);climb(right);X(8);Z(5.42);climb(0);
     }
     Z(0);assert(Math.abs(p.y-f*4-4*(atrium.rise||2))<.05,"atrium exit "+b.index);
   }else if(b.service.has(f)){
     const a=b.service.get(f);walkTo('x',a.x);walkTo('z',a.z);
     r.press("KeyE");step(1.25);r.keys.KeyE=false;
   }else if(b.shaft[f]){
     walkTo('x',b.x+6.15);walkTo('z',b.z-3.8);walkTo('x',b.x+7.2);
     r.press('KeyE');step(2.1);r.keys.KeyE=false;
   }else{
     walkTo('x',b.x-8);walkTo('z',b.z-4.7);walkTo('x',b.x-1.53);
     walkTo('z',b.z-2.9);walkTo('x',b.x-8);
   }
   assert(p.y>=f*4+3.9, 'stalled '+b.index+' '+r.time+' '+r.end+' '+JSON.stringify(p));
 }
}
if(process.argv.includes("--halls")){
 for(const route of [12,13,14,5,6,7,8,9,10,11,1,2,3,4,0])for(const dir of [-1,1]){
   const b=w.buildings.find(b=>b.atria.some(a=>a.route===route&&a.dir===dir));
   const a=b.atria.find(a=>a.route===route&&a.dir===dir);
   r.reset(b,"free");Object.assign(r.p,{x:b.x,y:4*a.f,z:b.z});
   console.log("route",route,dir,b.index);ascend(b,a.f+2);
 }
 process.exit(0);
}
console.log("halls",w.buildings.flatMap(b=>b.atria).length);
for(const b of w.buildings){
 r.reset(b,"free");ascend(b,b.seal>=0?b.seal:b.floors);
}
for(const l of w.at(0,0).links){
 r.reset();
 Object.assign(r.p,{x:l.a.x+l.dx*8,y:l.level*4,z:l.a.z+l.dz*8,yaw:Math.atan2(l.dx,-l.dz)});
 r.press('ShiftLeft');r.press('KeyW');step(1.61);r.keys={};step(.4);
 if(l.dz){walkTo('x',-4.75);walkTo('z',-6.35);walkTo('x',-8)}
 ascend(l.b,w.target/4);assert(r.rescue&&!r.end);
 // Continue the separate geometry check above the extraction deck without a round deadline.
 r.rule="free";ascend(l.b,l.b.floors);assert.equal(r.p.y,l.b.h);
}
console.log('full ascent and transfer tests ok. Sealed towers:',w.buildings.filter(a=>a.seal>=0).length);


const roofs=new Set(w.buildings.filter(b=>b.seal<0));
for(let i=0;i<225;i++)for(const l of w.links){
 if(l.line||l.pads||l.ramp){
  if(roofs.has(l.a)||roofs.has(l.b)){roofs.add(l.a);roofs.add(l.b)}
 }else if(l.drop){
  const top=l.drop.y===l.a.h?l.a:l.b;
  if(roofs.has(top))roofs.add(top===l.a?l.b:l.a);
 }else if(l.ledges){
   if(roofs.has(l.a)&&l.arrival>l.b.seal)roofs.add(l.b);
   if(roofs.has(l.b)&&l.level>l.a.seal)roofs.add(l.a);
 }else if(l.deck&&roofs.has(l.a)&&l.level-1>l.b.seal)roofs.add(l.b);
}
assert.equal(roofs.size,225,'unreachable roofs '+w.buildings.filter(b=>!roofs.has(b)).map(a=>a.index));

const mean=arr=>arr.reduce((n,b)=>n+b.h,0)/arr.length;
const cbd=w.buildings.filter(b=>b.hub);
const meanH=mean(w.buildings);
assert(Math.abs(mean(cbd)/meanH-3)<.01);
assert(Math.abs(w.ranking[0].h/meanH-5)<.01);
assert.equal(w.target,w.ranking[2].h);
assert.equal(seaAt(1,w.target),w.target-1.2);
assert(w.buildings.filter(b=>b.curtain).length<25);
console.log('CBD mean',mean(cbd),'top',w.ranking.slice(0,5).map(a=>a.h),'glass buildings',w.buildings.filter(b=>b.curtain).length,'podiums',w.districts3d.campuses.length,'grips',w.districts3d.grips.length);
r.reset();Object.assign(r.p,{x:197,z:186,y:w.target-.1,vy:0});step(.01);assert(!r.end);
r.p.y=w.target+.01;step(.01);assert(!r.end);
Object.assign(r.p,{x:12,y:w.target,z:0,yaw:Math.PI/2,ground:true,vy:0});step(.03);assert(r.rescue);
r.press("KeyW");r.press("ShiftLeft");step(.18);r.press("Space");step(1.1);
assert(!r.end&&r.extraction);step(5.3);assert.equal(r.end,"win");
const wonAt=r.time;
assert(r.continueEscape());r.time=TIME-.1;step(.2);
assert(!r.end&&r.finishTime===wonAt&&r.water>w.target-1.2);
for(const a of w.ladders.slice(0,30)){
 r.reset(a.b,'free');
 Object.assign(r.p,{x:a.x-.74,y:a.base||0,z:a.z,yaw:.37,pitch:-.63});
 r.press("KeyE");step(.05);assert.equal(r.p.yaw,.37);assert.equal(r.p.pitch,-.63);
 assert(Math.abs(r.p.x-a.x)>.3);
}
for(const kind of ["tube","bar","light"]){
 const g=w.districts3d.grips.find(a=>a.kind===kind);
 r.reset(null,"free");
 Object.assign(r.p,{x:g.x-(g.axis?0:1.4),z:g.z-(g.axis?1.4:0),y:g.y-2.7,yaw:g.axis?Math.PI:Math.PI/2});
 r.press("KeyE");step(.08);assert.equal(r.mode?.type,"swing");r.press('KeyW');step(.26);r.press('Space');step(.01);
 assert(!r.mode&&r.p.vy>0&&Math.hypot(r.p.vx,r.p.vz)>3);
}
console.log('mouse pose, height goal, swings passed');

