"use strict";
// Storey data is rolled once per run. Menu time never advances the simulation.
const stockBook={
 insulated:["绝缘靴","boots",260,"阻隔带电地板"],
 speed:["竞速靴","boots",360,"冲刺和滑跳极速 +18%"],
 spring:["弹簧靴","boots",410,"提高起跳速度和跨越距离"],
 reflect:["回声甲","armor",480,"减伤 28% · 反弹 2 点激光伤害"],
 plate:["陶瓷甲","armor",290,"激光减伤 25%"],
 long:["远距牵引器","tool",300,"一次 180 m 牵引 · 优先使用"],
 repair:["修复工具","tool",200,"靠近断梯后在背包使用一次"],
 arc:["电弧棍","weapon",390,"连锁攻击 5 m 内的守卫"],
 frost:["霜刃","weapon",450,"冻结目标 3 秒"],
 drain:["虹吸镰","weapon",680,"命中修复 6 HP"],
 pulse:["震荡锤","weapon",800,"命中击晕附近守卫"],
 shield:["能量护盾","shield",120,"抵挡一次激光 · 不叠加"],
 med:["急救包","med",70,"恢复 50 HP"],
 kit:["牵引组件","kit",150,"含三件材料 · 背包合成 120 m 绳索"]
};
const weaponNames=["光刃","指虎","教尺","软鞭","冲击手套","法槌","脉冲刃","扳手","拳套","短刃","光鞭"];
function catalog(effect){
 const [name,kind,price,desc]=stockBook[effect];
 const item={effect,kind,name,price,desc,quality:2};
 if(kind==="weapon")Object.assign(item,{power:effect==="pulse"?6:4,reach:effect==="drain"?3.9:3.35});
 if(kind==="armor")item.protect=effect==="reflect"?28:25;
 return item;
}
class Expedition {
 constructor(){
   this.money=390;this.equipment=[];this.armor=this.boots=null;this.kits=0;this.limit=24;
   this.sectors=new Map();this.stores=new Map();this.nextShock=0;
 }
 get used(){return this.weapons.length+this.equipment.length+this.packs+this.ropes+this.kits+Number(this.shield)}
 get long(){return this.equipment.find(o=>o.effect==="long")}
 pick(array){return array[Math.min(array.length-1,Math.floor(this.random()*array.length))]}
 roll(a,b){return Math.min(b,a+Math.floor(this.random()*(b-a+1)))}
 normal(kind,k){
   const q=this.random(),quality=q>.92?3:q>.67?2:q>.29?1:0;
   if(kind==="weapon"){
     const name=weaponNames[k]||this.pick(weaponNames);
     const power=2+Math.floor((quality+this.random()*1.5)/1.65);
     const reach=+((name.includes("鞭")?3.5:2.28)+quality*.16+this.random()*.34).toFixed(2);
     return {kind,name,quality,power,reach,value:Math.min(200,50+quality*39+(power-2)*11+this.roll(0,16))};
   }
   const protect=9+quality*4+this.roll(0,3);
   return {kind,quality,name:["纤维护甲","复合护甲","钛片护甲","层压护甲"][quality],protect,value:Math.min(200,100+6*(protect-9)+this.roll(0,10))};
 }
 prize(k){
   const n=this.random();
   if(n<.3)return {kind:"cash",coins:this.random()<.84?this.roll(5,20):this.roll(21,50)};
   if(n<.6)return catalog("med");
   if(n<.75)return catalog("shield");
   return this.normal(n<.9?"weapon":"armor",k);
 }
 take(a,replace=null){
   if(a.coins){this.money+=a.coins;return "+"+a.coins+" 金币"}
   if(a.kind==="shield"&&this.shield)return false;
   // Check all prerequisites before removing anything. A stale choice cannot
   // discard an item if space was already freed or a transaction is invalid.
   if(this.used>=this.limit&&(!replace||!this.discard(replace)))return false;
   switch(a.kind){
     case "med":this.packs++;break;
     case "shield":this.shield=true;break;
     case "kit":this.kits++;break;
     case "weapon":this.weapons.push(a);this.gear??=a;break;
     default:this.equipment.push(a);
       if(a.kind!=="tool")this[a.kind]=a;
   }
   return a.name;
 }
 sellPrice(a){return a.kind==="med"?50:a.paid?Math.floor(a.paid*.8):a.value||0}
 discard(a){
   const counter={med:"packs",rope:"ropes",kit:"kits",shield:"shield"}[a.kind];
   if(counter){
     if(!this[counter])return false;
     if(counter==="shield")this.shield=false;else this[counter]--;
     return true;
   }
   const list=this.weapons.includes(a)?this.weapons:this.equipment;
   if(!list.includes(a))return false;
   list.splice(list.indexOf(a),1);
   for(const k of ["gear","boots","armor"])if(this[k]===a)this[k]=null;
   return true;
 }
 sell(a){
   const price=this.sellPrice(a);
   if(!price||!this.discard(a))return false;
   this.money+=price;return true;
 }
 claim(chest,replace=null){
   if(chest.taken)return false;
   const result=this.take(chest.reward,replace);
   if(result)chest.taken=true;
   return result;
 }
 useRepair(a){
   const p=this.r.p;
   const o=[...this.failed].find(s=>dist(s,p)<5.5&&p.y>=s.base-3&&p.y<=(s.stair?s.base+5:s.y+2));
   if(!o||!this.equipment.includes(a)||a.effect!=="repair")return false;
   this.repair(o);this.equipment.splice(this.equipment.indexOf(a),1);return true;
 }
 shop(b,f){
   const key=b.index*128+f;
   if(this.stores.has(key))return this.stores.get(key);
   const shop={b,f,large:f===49,count:0,bought:new Set(),x:b.x-3,z:b.z+.65,y:f*4};
   this.stores.set(key,shop);this.restock(shop,true);return shop;
 }
 fee(s){return [40,70,100,150,200][Math.min(4,s.count)]}
 restock(s,initial=false){
   if(!initial){
     if(this.money<this.fee(s))return false;
     this.money-=this.fee(s);s.count++;
   }
   const pool=s.large?["speed","spring","reflect","arc","drain","pulse","frost"]:["speed","plate","arc","insulated","long"];
   const names=s.large?["insulated","plate","long"].filter(k=>!s.bought.has(k)):["plate"];
   if(!s.bought.has("repair"))names.push("repair");
   const available=pool.filter(k=>!names.includes(k));
   while(names.length<(s.large?7:3)&&available.length)names.push(available.splice(this.roll(0,available.length-1),1)[0]);
   for(let i=names.length-1;i>0;i--){const j=this.roll(0,i);[names[i],names[j]]=[names[j],names[i]]}
   s.stock=names.map(catalog);
   return true;
 }
 buy(s,a,replace=null){
   if(!s.stock.includes(a)||this.money<a.price||!this.take(a,replace))return false;
   this.money-=a.price;a.paid=a.price;s.bought.add(a.effect);s.stock.splice(s.stock.indexOf(a),1);return true;
 }
 spin(shop=null){
   if(this.money<50||shop?.pending||(!shop&&this.used>=this.limit))return false;
   this.money-=50;
   if(this.random()>=.90)return {label:"未连线",symbol:-1};
   if(this.random()<.80){
     // Cash is 72% of all spins. 4/108 preserves the original 1/27 jackpot.
     // 0.72 * (33*50 + 50*25 + 100*17 + 200*12 + 500*4) / 108 = 60.
     const ticket=this.roll(1,108);
     const i=ticket<=50?0:ticket<=75?1:ticket<=92?2:ticket<=104?3:4;
     const coins=[33,50,100,200,500][i];this.money+=coins;
     return {symbol:i,label:"+"+coins+" 金币",coins};
   }
   const a=catalog(this.pick(this.shield?["med","kit"]:["shield","med","kit"]));
   if(!this.take(a))shop.pending={reward:a};
   return {symbol:{shield:5,med:6,kit:7}[a.kind],label:a.name};
 }
 // The same insulating mats drive the render, radar and foot contact.
 // The main aisle is kept clear by the floor planner. Neighbouring mats
 // are reachable with an ordinary running jump in either direction.
 mats(room){
   if(!room.mats){
     const {b,f}=room,flip=(b.index+f)%2?1:-1;
     const pads=[[-7.55,-3.8,1.76,3.1],[-7.55,0],[-4.05,.36*flip],[0,-.28*flip],[3.55,.38*flip],[6.24,0],[6.24,-3.8,1.55,1.9]];
     if(b.atria.some(a=>a.car&&a.f===f))for(const x of [-5,0,5])pads.push([x,7.2,1.6,1.35]);
     room.mats=pads.map(([x,z,w=1.49,d=1.43])=>({x:b.x+x,z:b.z+z,w,d}));
   }
   return room.mats;
 }
 insulated(room,p){
   return this.mats(room).some(a=>Math.abs(p.x-a.x)<=a.w/2&&Math.abs(p.z-a.z)<=a.d/2);
 }
 floor(b,f){
   if(!b||f<0||f>=b.floors)return null;
   const key=b.index*128+f;
   if(this.items.has(key))return this.items.get(key);
   const k=b.leases?.[f]?.k??-1,level=Math.floor(f/5),sector=b.index*32+level;
   const y=f*4;
   const shop=f===29||f===49?this.shop(b,f):null;
   const secure=!shop&&this.random()<Math.min(.86,([.14,.2,.055,.1,.085,.14,.16,.11][k]??.08)+f*.0088);
   const room={b,f,k,y,secure,shop,loot:[],tier:Math.floor(f/15)};
   this.items.set(key,room);
   if(!this.sectors.has(sector)){
     const first=level*5,points=[];
     const sequence=(b.index+level*7)%3;
     for(const [i,x,z] of [[0,-7.9,1],[2,5.8,-.94],[4,-2.1,1.04]]){
       const n=Math.min(first+i,b.floors-1);
       const col=[x,-x,Math.sign(x)*9.53][(sequence+i)%3];
       points.push({x:b.x+col,z:b.z+z,y:n*4,f:n,off:false});
     }
     this.sectors.set(sector,{points,first,off:false});
   }
   room.core=this.sectors.get(sector);
   room.live=secure&&f>=24&&this.random()<.35+(f>=50?.44:0);
   room.lock=secure&&f>=34&&this.random()<.28;
   room.trial=secure&&!room.lock&&f>=38&&f+2<b.floors&&f%5===1&&
     [f,f+1].every(n=>b.stairs[n]||b.shaft[n])&&this.random()<.62;
   if(this.random()<.18){
     // Spread containers over accessible floor cells, away from switches and stairs.
     const count=this.roll(1,3);
     const zones=[[[-8,7],[7,7],[-7,-8],[8,-8]],[[4,6],[-4,6],[2,-8],[-3,-8]],[[9,1.3],[-9,1],[4,1.25]]];
     for(let i=0;i<count;i++){
       const candidates=zones[i],start=this.roll(0,candidates.length-1);
       let site;
       for(let j=0;j<candidates.length;j++){
         const [u,v]=candidates[(j+start)%candidates.length],x=b.x+u,z=b.z+v;
         const solids=this.r.w.around(x,z,.64);
         if((!f||solids.some(o=>Math.abs(o.hi-y)<.05&&o.type!=="slope"))&&!solids.some(o=>o.hi>y+.1&&o.lo<y+1.4)){
           site={x,z};break;
         }
       }
       if(i===0&&room.shop==null){
         const wing=b.wings.find(a=>a.f===f&&a.depth>4.5&&Math.abs(a.shift)<4&&a.side%2===0);
         if(wing){
           const [x,,z]=wing.point(wing.shift,wing.curve(0)*.64,y);
           if(!this.r.w.around(x,z,.6).some(o=>o.type!=="slope"&&o.hi>y+.1&&o.lo<y+1.4))site={x,z};
         }
       }
       room.loot.push({...site||{x:b.x+[-5.7,1,8.4][i],z:b.z-.84},y,kind:"chest",reward:this.prize(k)});
     }
   }
   return room;
 }
 interact(){
   const r=this.r,p=r.p,room=this.room;
   if(!room||r.mode||Math.abs(p.y-room.y)>.85)return;
   const {shop,core}=room;
   const nearby=room.loot.filter(a=>!a.taken).map(a=>({type:"chest",a}));
   if(shop)nearby.push({type:"store",a:shop},{type:"slots",a:{x:shop.x+6,z:shop.z}});
   if(core.first>=10)for(const a of core.points)if(!a.off&&room.f===a.f)nearby.push({type:"node",a});
   let best=1.78;
   for(const n of nearby){
     const d=dist(p,n.a);
     if(d>=best)continue;
     const dx=n.a.x-p.x,dz=n.a.z-p.z;
     if(d>.82&&dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw)<.14*d)continue;
     if(!this.visible(p,n.a,room.y+.64))continue;
     if(r.near&&d>1.04&&!r.near.custom)continue;
     best=d;r.near={...n,custom:true};
   }
 }
 visible(p,a,y){
   const n=Math.ceil(dist(a,p)/.27);
   for(let i=1;i<n;i++){
     const x=mix(p.x,a.x,i/n),z=mix(p.z,a.z,i/n);
     if(this.r.w.around(x,z,.04).some(o=>!o.open&&o.lo<y&&o.hi>y&&o.type!=="slope"&&o.type!=="table"))return false;
   }
   return true;
 }
 operate(n){
   const {a,type}=n,r=this.r;
   if(type==="chest"){
     if(a.taken)return;
     a.open=true;const result=this.claim(a);
     if(!result&&a.reward.kind==="shield"&&this.shield)r.say("护盾已激活 · 奖励留在箱中");
     else if(!result){r.event("swap",a);return}
     else r.say(result);
     r.event("step");
   }else if(type==="node"){
     const core=this.room.core;
     a.off=true;core.off=core.points.every(q=>q.off);
     if(core.off){
       if(this.alarm?.core===core)this.alarm=null;
       if(this.hunter?.core===core)this.hunter=null;
       if(this.trial?.core===core)this.trial=null;
       this.money+=35;r.say("五层供电已中断 · +35 金币");r.event("gate");
     }else r.say("供电源损毁 "+core.points.filter(q=>q.off).length+"/3");
   }else r.event("trade",type);
 }
}
