const fs=require("fs"),assert=require("node:assert/strict");
const {city,streetPlan,quay,ridge}=new Function(["blocks","identity","plans","city","streets"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,streetPlan,quay,ridge}")();
const w=city(),s=streetPlan(w),lines=s.roads;
const issues=new Set(),graph=lines.map(()=>new Set());
const cells=new Map();
function mark(x,z,i){
 const key=Math.round(x*1.5)+","+Math.round(z*1.5),o=cells.get(key);
 if(o!=null){graph[i].add(o);graph[o].add(i)}
 cells.set(key,i);
}
// Sample every 25 cm. The tower lots include a 2.5 m sidewalk around the shell.
const lots=s.lots;
assert.equal(s.pierPaths.length,w.marina.boats.length);
assert.equal(s.parks.length,6);
for(const {x,z,h} of s.trees)w.solid(x,h*.23,z,.2,h*.46,.2);
for(const [i,{width,points}] of lines.entries()){
 for(let k=1;k<points.length;k++){
   const [x,z]=points[k-1],[u,v]=points[k],n=Math.ceil(Math.hypot(x-u,z-v)*4);
   for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
     mark(a,b,i);
     if(j%4===0)for(const o of w.around(a,b,.42))if(o.lo<1.7&&o.hi>.3&&o.type!=="slope")issues.add("blocked "+i+" "+[o.x,o.z,o.type]);
     if(b+width/2>quay(a)||b-width/2<ridge(a))issues.add("water/hill "+i+" "+Math.floor(a));
     for(const [tx,tz,dx,dz] of lots){
       if(Math.abs(a-tx)<dx+width/2-2.5&&Math.abs(b-tz)<dz+width/2-2.5)issues.add("lot "+tx+","+tz+" road "+i+" "+points[0]+".."+points.at(-1));
     }
   }
 }
}
for(let i=0;i<lines.length;i++){
 const {points}=lines[i];
 for(const [x,z] of [points[0],points.at(-1)]){
   if(!lines.some((l,j)=>j!==i&&l.points.some(([a,b],k)=>{
     if(!k)return false;
     const [u,v]=l.points[k-1],t=Math.max(0,Math.min(1,((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2)));
     return Math.hypot(u+(a-u)*t-x,v+(b-v)*t-z)<.65;
   })))issues.add("dead end "+i+" "+[x,z]);
 }
}
for(const [i,{points:[[x,z],[u,v]]}] of s.pierPaths.entries()){
 assert.equal(w.marina.boats[i].x,u);
 assert(Math.abs(v-quay(u))<=5);
 assert(cells.has(Math.round(x*1.5)+","+Math.round(z*1.5)),"no street for pier "+i);
}
const reached=new Set([0]);
for(const i of reached)for(const j of graph[i])reached.add(j);
console.log("Connected",reached.size,"/",lines.length,"trees",s.trees.length,"parks",s.parks.length);
console.log([...issues].join("\n"));
assert.equal(reached.size,lines.length);
assert.equal(issues.size,0);
