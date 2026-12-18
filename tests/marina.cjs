const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};


for(const a of w.marina.boats){
 const {x,z,dir,S}=a;
 const walk=(axis,q)=>{
   const p=r.p,delta=q-p[axis];
   if(Math.abs(delta)<.04)return;
   const key=axis==="x"?delta>0?"KeyD":"KeyA":delta>0?"KeyS":"KeyW";
   r.press(key);step(Math.abs(delta)/5.8);r.keys[key]=false;step(.25);
   assert(Math.abs(q-p[axis])<.38,"blocked "+x+" "+axis+" "+q+" "+JSON.stringify(p));
 };
 r.reset(null,"free");Object.assign(r.p,{x,y:.1,z:z-11,yaw:0});
 walk("x",x-dir*39*S);
 walk("z",z-4.12*S);
 walk("x",x-dir*33.2*S);
 walk("z",z+2.24*S);
 walk("x",x);
 assert(Math.abs(r.p.y-S*(a.variant===1?13.08:16))<.1);
}
console.log("All eight gangways, transom stairs and upper decks passed");
