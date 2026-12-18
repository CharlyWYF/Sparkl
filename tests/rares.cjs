const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,randomSequence,catalog}=new Function(["blocks","identity","plans","city","expedition","runner"].map(f=>fs.readFileSync(f+".js","utf8")).join("\n")+";return {city,Run,randomSequence,catalog}")();
const w=city(),r=new Run(w),l=r.life;
l.random=randomSequence(57);
let eagle=0,gradient=0,ordinary=0;
const paints=new Set();
for(let i=0;i<200000;i++){
 const a=l.chestWeapon(i%8);
 if(a.eagle){eagle++;assert(!a.gradient&&a.bonus===500)}
 else if(a.gradient){gradient++;assert.equal(a.bonus,300);assert.equal(a.colors.length,3)}
 else{ordinary++;paints.add(a.colors[0])}
}
console.log({eagle,gradient,ordinary,paints:paints.size});
assert(Math.abs(eagle/200000-.05)<.002&&Math.abs(gradient/(200000-eagle)-.1)<.003&&paints.size===12);
l.random=()=>0;
const special=l.chestWeapon(0),rare=l.normal("weapon",1),money=l.money;
const chest={reward:special};
l.packs=24;
assert(!l.claim(chest)&&l.money===money);
assert(l.claim(chest,catalog("med")));assert(l.gear.eagle&&l.money===money+500);
assert(!l.claim(chest)&&!l.take(special)&&l.money===money+500);
assert(!l.sell(special)&&!l.discard(special)&&!l.take(rare,special));
assert(l.claim({reward:rare},catalog("med")));assert.equal(l.money,money+800);
const extra=catalog("arc");l.take(extra,catalog("med"));
assert(!l.craft([special,rare,extra])&&l.ropes===0);
assert(l.claim({reward:l.chestWeapon(0)}));assert.equal(l.weapons.filter(a=>a.eagle).length,1);
assert.equal(l.money,money+1300);
Object.assign(r.p,{x:608,y:5,z:-18,yaw:0,pitch:0});
const target={x:608,y:6.61,z:-28,hp:50};l.alarm={units:[target]};
function fire(){l.attack=0;r.punch=true;l.shoot();assert(!r.punch)}
target.z=-28.1;fire();assert.equal(target.hp,50);
target.z=-28;fire();assert.equal(target.hp,40);
const wall=w.solid(608,6,-23,4,4,.08,"glass");
fire();assert(wall.broken&&target.hp===40);
for(let i=0;i<4;i++)fire();
assert.equal(target.hp,0);assert.equal(l.gear,special);
console.log("Claim, binding, exact 10 m range, occlusion and repeated fire passed");
