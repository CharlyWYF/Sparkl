const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,PadInput,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};

function free(x=608,y=0,z=0){
 r.reset(null,"free");r.life.random=()=>1;
 Object.assign(r.p,{x,y,z,yaw:0,pitch:0,ground:false});
}
free();
const life=r.life,p=r.p;
const unit=()=>({x:p.x,y:1.4,z:-.85,hp:5});
const a=unit(),b=unit();
for(const f of [0,30,60,76]){
 const d={...unit(),f};
 assert(life.aimShot(d));
 const delay=Math.max(.64,.94-f*.004);
 assert(Math.abs(d.charge.at-r.time-delay)<1e-6);
 assert(Math.abs((d.shot-r.time)*1.3-delay-1.68)<1e-6);
}
life.alarm={units:[a,b]};
const tick=()=>life.guardBodies(1/120,p.x,p.y,p.z);
tick();
assert(Math.abs(a.z-b.z)>=.939);
b.z=.85;a.z=-.85;
life.contactTime=0;
for(let i=0;i<120;i++)tick();
assert.equal(life.hp,92);
p.z=-.81;life.guardBodies(1/120,p.x,0,0);
assert.equal(p.z,0);
life.wound(a,2);tick();
assert.equal(a.charge,null);
a.charge={};r.time+=.04;life.wound(a,.5);
assert.equal(a.hitAt,r.time);assert.equal(a.charge,null);
assert.equal(a.maxHp,5);assert.equal(a.hp,2.5);assert(a.z<-.85);
life.wound(a,3);life.wound(b,5);
for(let i=0;i<120;i++)tick();
assert.equal(life.hp,92);
console.log("Guard separation, contact cap, blocking, recoil and death passed");

const team=Array.from({length:4},(_,j)=>({x:607+j,y:1.5,z:2,hp:4,f:0}));
const alarm={units:team,b:{x:608,z:0,index:2}};
p.yaw=0;p.vz=-5;
life.flank(alarm,p,1,0);
assert(team.some(d=>d.target?.z<-2.5));
assert(team.some(d=>d.target?.x<607)&&team.some(d=>d.target?.x>609));
p.yaw=Math.PI;p.vz=5;
life.flank(alarm,p,2,0);
assert(team.some(d=>d.target?.z>2.5));
console.log("Interception, flanking and direction change passed");
