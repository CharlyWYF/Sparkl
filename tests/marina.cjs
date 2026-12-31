const fs=require("fs"),assert=require("node:assert/strict");
const {quay,city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {quay,city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};


let previous;
for(let j=0;j<30;j++){
 const cycle=new Set();
 for(let i=0;i<w.marina.cabins.length;i++){
   r.reset();r.beginWatch();
   assert.notEqual(previous,r.watch.b);previous=r.watch.b;cycle.add(previous);
 }
 assert.equal(cycle.size,w.marina.cabins.length);
}
console.log("30 complete shuffled cycles passed");
for(const a of w.marina.boats){
 const {x,z,dir,S}=a;
 const walk=(axis,q)=>{
   const p=r.p,delta=q-p[axis];
   if(Math.abs(delta)<.04)return;
   const key=axis==="x"?delta>0?"KeyD":"KeyA":delta>0?"KeyS":"KeyW";
   r.press(key);step(Math.abs(delta)/5.8);r.keys[key]=false;step(.25);
   assert(Math.abs(q-p[axis])<.38,"blocked "+x+" "+axis+" "+q+" "+JSON.stringify(p));
 };
 const cabin=w.marina.cabins.find(c=>c.z===z-6.5);
 if(cabin){
   r.reset(null,"escape");Object.assign(r.p,{x:cabin.x+5,z:cabin.z+7.8,y:cabin.y,yaw:0});
   r.press("ShiftLeft");r.press("KeyA");
   while(r.time<1.2&&r.p.x>a.exit+.44)r.step(1/120);
   r.keys.KeyA=false;r.press("KeyW");
   while(r.time<4&&(r.p.z>quay(r.p.x)-1||!r.p.ground))r.step(1/120);
   console.log("Ashore",x,r.time,r.p.x-a.exit,r.p.y,r.p.z-quay(r.p.x));
   assert(r.p.y>=0&&r.p.ground&&r.p.z<=quay(r.p.x)-1&&r.time<=4&&!r.end);
 }
 r.reset(null,"free");Object.assign(r.p,{x,y:.1,z:z-16,yaw:0});
 walk("x",x-dir*39*S);
 walk("z",z-4.12*S);
 walk("x",x-dir*33.2*S);
 walk("z",z+2.24*S);
 walk("x",x);
 assert(Math.abs(r.p.y-S*(a.variant===1?13.08:16))<.1);
}
console.log("All eight gangways, transom stairs and upper decks passed");
