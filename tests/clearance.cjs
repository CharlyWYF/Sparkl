const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,TIME,GOAL,seaAt,ornaments,landscape,arena,cableAt}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,TIME,GOAL,seaAt,ornaments,landscape,arena,cableAt};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};
landscape(noop,noop,noop,noop,w);
for(const b of w.buildings)ornaments(b,noop,noop,w);
console.log(w.buildings.length,w.buildings.reduce((s,b)=>s+b.h,0)/w.buildings.length,w.panes.length,w.links.length,...["deck","pads","line","drop","ramp"].map(k=>w.links.filter(a=>a[k]).length));
const step=(time)=>{for(let i=0;i<Math.round(time*120);i++)r.step(1/120)};
const failures=[];
for(const l of w.links){
 if(!l.line)continue;
 const {path,length}=l.line;
 for(let t=0;t<=length;t+=.17){
   const p=cableAt(path,t);
   const o=w.around(p.x,p.z,.22).find(o=>{
     if(o.surface){const h=o.surface(p.x,p.z);return h>p.y+.14&&h<p.y+3.24}
     return o.lo<p.y+3.24&&o.hi>p.y+.15;
   });
   if(o){
     failures.push([l.a.index,l.b.index,o.type,o.x,o.z,o.y,t.toFixed(2),p.y.toFixed(2)]);break;
   }
 }
}
assert.deepEqual(failures,[]);console.log("cable clearance issues",failures.length,JSON.stringify(failures.slice(0,14)));
r.reset(null,"free");
Object.assign(r.p,{x:128,z:184,y:0,yaw:0});r.press("KeyW");step(5.07);r.keys.KeyW=false;step(.2);
assert.equal(r.p.y,12);console.log("street ramp",r.p.y,r.p.z);
r.reset(null,"free");Object.assign(r.p,{x:128.3,z:121.5,y:12,yaw:Math.PI});r.press("KeyW");step(4.5);r.keys.KeyW=false;step(.2);
assert.equal(r.p.y,23.35);console.log("upper ramp",r.p.y,r.p.z);
r.reset(null,"free");Object.assign(r.p,{x:124.58,z:141,y:24.1,yaw:Math.PI/2});r.press("KeyW");step(3.17);
assert.equal(r.p.y,28);assert(r.p.x>141);console.log("canopy transfer",r.p.x,r.p.y,r.p.z);
