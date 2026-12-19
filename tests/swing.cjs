const assert=require('node:assert/strict'),fs=require("fs");
const {city,Run,Breakage}=new Function(["vendor/cannon-es","blocks","identity","plans","city","expedition","runner","breakage"].map(f=>fs.readFileSync(f+".js","utf8")).join("\n")+";return {city,Run,Breakage}")();
const w=city(),r=new Run(w),p=r.p;
const grips=w.districts3d.grips.filter(a=>a.kind!=="light"),bad=[];
for(const a of grips){
 const b=w.nearest(a.x,a.z),sign=Math.sign(a.x-b.x);
 for(const [x,y,z] of [[a.x,a.y-2.01,a.z],[b.x+sign*8.52,a.y+.27,a.z]]){
   const v={x,y,z};
   if(!r.clearClimb(v,v,null,1.78,.319))bad.push([b.index,y,w.around(x,z,.32).filter(o=>!o.open&&o.lo<y+1.78&&o.hi>y+.001).map(o=>[o.type,o.lo,o.hi])]);
 }
}
console.log("bar/exit obstructions",grips.length,bad.length,JSON.stringify(bad.slice(0,6)));
const a={x:610,y:62.01,z:300,axis:0};
function pump(yaw){
 Object.assign(p,{x:a.x,y:60,z:a.z,yaw,ground:false});
 r.mode={type:"swing",start:{...p},a,attach:1,direction:1,angle:0,omega:0};
 r.keys={KeyW:true};
 for(let i=0;i<30;i++)r.special(1/120);
 return p.x-a.x;
}
assert(pump(Math.PI/2)>0&&pump(-Math.PI/2)<0);
w.solid(a.x+.72,61,a.z,.2,4,5);
pump(Math.PI/2);
for(let i=0;i<300;i++){r.special(1/120);assert(p.x-a.x<=.301)}
const b=w.buildings.find(t=>t.parts.some(o=>o.shelf&&o.visual.length===10));
const row=b.parts.find(o=>o.shelf&&o.visual.length===10);
r.reset(b,"free");
Object.assign(r.p,{x:row.x,y:row.origin[1],z:row.z-1.45,yaw:Math.PI,pitch:-.61,ground:true});
r.scan();assert.equal(r.glass?.shelf,true);
const phys=new Breakage(w),books=r.glass;
r.smash(books);phys.smash(books,r.p);
assert.equal(phys.pieces.length,10);
for(let i=0;i<90;i++)phys.step(1/60,r.p);
assert(phys.pieces.some(o=>Math.abs(o.body.position.z-books.z)>.5));
r.life.developerKit();assert.equal(r.life.weapons.length,31);assert.equal(r.life.equipment.length,11);
r.life.invincible=true;r.life.damage(10,"test");r.life.laser();assert(r.life.shield&&r.life.hp===100);
r.life.invincible=false;r.life.damage(10,"test");assert.equal(r.life.hp,90);
const dev=r.life;
dev.money=4000;
for(let i=0;i<150;i++)assert(dev.claim({reward:{kind:"med",name:"急救包"}}));
assert(dev.used>96&&dev.limit===Infinity);
const store=dev.shop(b,49);
assert(dev.buy(store,store.stock[0]));
dev.random=()=>.1;assert(dev.spin());
console.log("Swing direction, obstacle, scattered books and developer equipment passed");
assert.equal(bad.length,0);
