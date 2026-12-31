"use strict";
// Five equal intervals with speeds in the ratio 10:11:12:13:14.
const INTERACTION_SCALE=1.2;
const LOW_TIDE=-8, GUARD_FIRE_RATE=1.3;
function seaAt(t,target,duration=TIME){
 const seconds=clamp(t,0,1)*duration;
 if(seconds<=60||duration<=60)return LOW_TIDE*(1-seconds/60);
 const u=5*(seconds-60)/(duration-60),i=Math.min(4,Math.floor(u));
 if(u>=5)return target-1.2;
 return (target-1.2)*(10*i+i*(i-1)/2+(u-i)*(10+i))/60;
}
class Run {
  constructor(world,event=()=>{}){
    this.w=world;this.event=event;this.keys={};this.reset();
  }
  reset(spawn,rule="escape"){
    const w=this.w;
    if(this.watch)this.watch.b.locker.open=false;
    this.watch=null;
    if(this.hatch)this.hatch.open=false;
    this.usedBuses=new Set();this.buses=[];
    this.hatch=null;w.revision=(w.revision||0)+1;
    for(const c of w.cars){
      c.state=[...c.initial];c.ready=false;c.call=null;this.positionCar(c,c.base);
    }
    w.districts3d.museum.progress=0;w.districts3d.museum.lift.y=8.12;
    if(this.life)for(const o of this.life.failed.keys())this.life.repair(o);
    this.life=new Survival(this);this.fallPeak=null;this.panel=null;
    this.rule=rule;this.gates=[];this.gate=0;
    if(rule==="relay"){
      spawn=w.at(-14,2);
      for(let a=spawn;;a=a.next){
        this.gates.push(a);
        if(a.index===60)break;
      }
    }
    for(const b of w.buildings)for(const o of b.doors){o.open=false;o.slide=0}
    for(const g of this.broken||[])g.broken=false;
    const starts=w.buildings.filter(b=>b.zone!==4&&Math.abs(b.z+100)>26&&Math.abs(b.z-104)>26);
    const b=spawn||starts[Math.floor(Math.random()*starts.length)];
    const p=this.p={x:b.x+1.21,z:b.z+16,y:0,vx:0,vy:0,vz:0,yaw:0,pitch:.045,ground:true,wall:0,
      slide:0,eye:1.61,roll:0,bob:0,land:0,stride:0,coyote:.1,wallTime:0,wallLock:0,hit:0};
    Object.assign(this,{keys:{},pad:{},inspect:null,rescue:null,extraction:0,broken:[],overtime:false,flying:rule==="flight",flySpeed:15,finishTime:0,time:0,wet:0,water:rule==="escape"?LOW_TIDE:-8,end:"",mode:null,jump:0,use:false,
      punch:false,near:null,glass:null,best:0,travel:0,action:"",toast:"",toastTime:0,stun:0,seen:new Set(),catchLock:0});
    this.scan();
  }
  beginWatch(){
    const rooms=this.w.marina.cabins;
    // Persist a shuffle bag across page reloads, not just in-game restarts.
    const key="highwater.berths.v1";
    let bag=this.berths;
    try{bag=JSON.parse(localStorage.getItem(key))||bag}catch{}
    if(!Array.isArray(bag?.left)||bag.left.some(i=>!rooms[i])||
       new Set(bag.left).size!==bag.left.length||bag.left.includes(bag.last))bag={left:[]};
    if(!bag.left.length){
      bag.left=rooms.map((_,i)=>i);
      for(let i=rooms.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [bag.left[i],bag.left[j]]=[bag.left[j],bag.left[i]];
      }
      if(rooms.length>1&&bag.left[0]===bag.last){
        const j=1+Math.floor(Math.random()*(rooms.length-1));
        [bag.left[0],bag.left[j]]=[bag.left[j],bag.left[0]];
      }
    }
    bag.last=bag.left.shift();this.berths=bag;
    try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
    const b=rooms[bag.last];
    if(!b)return;
    const orders=[[2,1,3],[3,1,2],[1,3,2],[2,3,1]];
    this.watch={b,order:orders[Math.floor(Math.random()*orders.length)],progress:0,intro:5,taken:false};
    Object.assign(this.p,{x:b.x+5,z:b.z+7.8,y:b.y,yaw:0,pitch:.06});
    this.scan();
  }
  inKnifeRange(){
    const {b}=this.watch;
    return this.p.x-b.x>9.25-1.3*INTERACTION_SCALE&&Math.abs(this.p.z-b.z-6)<1.2*INTERACTION_SCALE;
  }
  watchHint(){
    const a=this.watch;
    if(!a||this.flying||this.mode||Math.abs(this.p.y-a.b.y)>1.5)return "";
    const x=this.p.x-a.b.x,z=this.p.z-a.b.z;
    if(x<1.9||x>10||z<3||z>10)return "";
    if(a.taken)return "F 攻击　·　出舱右转，沿侧舷跳板上岸";
    if(a.b.locker.open)return this.inKnifeRange()?"E　拿取匕首":"右侧暗门已开　·　进入取刀";
    const depth=z-3.42;
    const id=Math.round((x-5+depth*Math.tan(this.p.yaw))/1.28)+2;
    a.button=depth>=0&&depth<1.68*INTERACTION_SCALE&&id>=1&&id<=3&&Math.cos(this.p.yaw)>.25?id:0;
    return (a.button?"E　按下 "+id+" 号":"WASD　靠近墙上开关")+"　·　"+a.order.join(" → ")+"　"+a.progress+"/3";
  }
  watchUse(){
    const a=this.watch;
    if(!this.watchHint()||a.taken)return false;
    if(a.b.locker.open){
      if(!this.inKnifeRange())return false;
      const knife={kind:"weapon",name:"匕首",quality:0,power:2,reach:2.4,value:50,colors:[0x263344,0xcdd8dc,0xe85637]};
      if(this.life.take(knife)){
        a.taken=true;this.life.gear=knife;this.say("已装备匕首");this.event("gate");
      }else this.say("背包已满");
    }else if(a.button){
      a.progress=a.order[a.progress]===a.button?a.progress+1:0;
      a.b.locker.open=a.progress===3;
      this.event(a.b.locker.open?"gate":a.progress?"step":"miss");
      if(!a.progress)this.say("顺序错误 · 电路重置");
    }else return false;
    return true;
  }
  continueEscape(){
    if(this.rule!=="escape"||this.end!=="win")return false;
    if(this.rescue){
      const {b}=this.rescue;Object.assign(this.p,{x:b.x+12.4,y:this.w.target,z:b.z,vx:0,vy:0,vz:0,ground:true});
      this.extraction=0;this.rescue=null;
    }
    this.finishTime=this.time;this.overtime=true;this.end="";this.keys={};
    this.jump=0;this.use=this.punch=false;
    return true;
  }
  get unrestrictedFlight(){return this.overtime||this.rule==="flight"||this.rule==="free"}
  toggleFlight(){
    if(this.extraction||this.mode?.type==="lift")return;
    if(!this.unrestrictedFlight&&!this.life.developer){
      this.say("自由探索、开发者模式或逃生成功后可飞行");return;
    }
    const p=this.p;
    if(this.flying&&this.w.around(p.x,p.z,.32).some(o=>{
      if(o.open)return false;
      if(o.type==="slope"){
        const y=slopeY(o,p.x,p.z);
        return o.blocks?.(p.x,p.y,p.z,1.78)||y>p.y+.001&&y<p.y+1.82;
      }
      return o.hi>p.y+.001&&o.lo<p.y+1.8;
    })){this.say("请移到空旷处再退出飞行");return}
    this.flying=!this.flying;
    this.mode=this.near=this.glass=null;
    this.use=this.punch=false;this.jump=this.stun=0;
    Object.assign(p,{vx:0,vy:0,vz:0,slide:0,wall:0,glide:false,kickTime:0,ground:false,land:0,roll:0,eye:1.61,coyote:0});
    this.say(this.flying?"飞行巡游":"已恢复重力");
  }
  fly(dt){
    const p=this.p,k=this.input();
    const f=(k.KeyW||0)-(k.KeyS||0),s=(k.KeyD||0)-(k.KeyA||0),h=+!!k.Space-+!!(k.KeyC||k.KeyQ);
    const speed=this.flySpeed*(k.ShiftLeft||k.ShiftRight?3:1);
    const x=Math.sin(p.yaw)*Math.cos(p.pitch)*f+Math.cos(p.yaw)*s;
    const z=-Math.cos(p.yaw)*Math.cos(p.pitch)*f+Math.sin(p.yaw)*s;
    const y=h+Math.sin(p.pitch)*f,scale=speed/Math.max(1,Math.hypot(x,y,z));
    const a=1-Math.exp(-dt*14);
    p.vx=mix(p.vx,x*scale,a);p.vy=mix(p.vy,y*scale,a);p.vz=mix(p.vz,z*scale,a);
    p.x=clamp(p.x+p.vx*dt,-LIMIT,LIMIT);p.z=clamp(p.z+p.vz*dt,-340,540);
    p.y=clamp(p.y+p.vy*dt,0,480);
    p.ground=false;p.eye=1.61;p.wall=0;
    this.near=this.glass=null;
    this.action="飞行  "+Math.round(Math.hypot(p.vx,p.vy,p.vz))+" m/s";
  }
  input(){
    const k=this.keys,g=this.pad;
    if(!g.active)return k;
    const keys={...k};
    for(const key of g.buttons)keys[key]=true;
    if(!k.KeyW&&!k.KeyS&&!k.KeyA&&!k.KeyD){
      keys.KeyW=Math.max(0,-g.y);keys.KeyS=Math.max(0,g.y);
      keys.KeyD=Math.max(0,g.x);keys.KeyA=Math.max(0,-g.x);
      keys.analog=true;
    }
    return keys;
  }
  press(k){
    if(this.keys[k])return;
    this.keys[k]=true;
    this.actionDown(k);
  }
  actionDown(k){
    if(k==="KeyR"&&!this.flying&&!this.extraction){
      if(!this.life.gear){this.say("先在背包中装备武器");return}
      if(this.inspect){this.inspect=null;return}
      if(!this.mode&&!this.p.hit){this.inspect={gear:this.life.gear,start:this.time};this.event(this.life.gear.eagle?"royal":"inspect")}
      return;
    }
    if(["KeyF","Mouse","KeyE","KeyV","KeyG","Space","KeyC","ControlLeft","ControlRight"].includes(k))this.inspect=null;
    if(k==="KeyV"){this.toggleFlight();return}
    if(this.flying&&(k==="KeyZ"||k==="KeyX"))this.flySpeed=clamp(this.flySpeed*(k==="KeyZ"?1.25:.8),2,45);
    if(this.flying)return;
    if(k==="KeyH")this.life.heal();
    if(k==="KeyG")this.launch();
    if(k==="Space"){
      this.jump=.2;
      if(this.p.slide>0&&this.p.ground){this.p.slide=0;this.p.glide=true}
    }
    if(k==="KeyE")this.use=true;
    if(k==="KeyF"||k==="Mouse")this.punch=true;
    if(["KeyC","ControlLeft","ControlRight"].includes(k)){
      const p=this.p,s=Math.hypot(p.vx,p.vz);
      if(p.ground&&s>4&&!p.slide){
        const gain=Math.min(1.32,12.67*this.life.runScale/s);
        p.slide=.83;p.vx*=gain;p.vz*=gain;this.event("slide");
      }
    }
  }
  say(t){this.toast=t;this.toastTime=1.35}
  smash(g){
    if(g.broken)return;
    g.broken=true;this.broken.push(g);this.w.revision++;this.p.hit=.28;
    for(const item of g.payloads||[])this.smash(item);
    this.event(g.type==="glass"?"glass":"impact",g);
    if(g.frag==="sculpture"){
      const reward=this.life.random()<.4?100:0;
      this.life.money+=reward;
      this.say(reward?"雕塑破碎 · +100 金币":"雕塑破碎");
      return;
    }
    this.say(g.type==="glass"?"玻璃破裂":g.frag==="books"?"书本散落":"撞碎物件");
  }
  positionCar(c,y){
    c.y=y;
    Object.assign(c.slab,{hi:y,lo:y-.22,y:y-.11});
  }
  terminal(c,id){
    if(c.ready)return;
    if(c.route===9){
      if(!c.required.includes(id)){this.say("接口不符");this.event("miss");return}
      c.state[id]=1;
      c.ready=c.required.every(i=>c.state[i]);
    }else if(c.route===10){
      c.state[id]^=1;
      c.ready=liftLoad(c)===c.target;
    }else{
      c.state[id]=(c.state[id]+1)%4;
      c.ready=c.state.every((v,i)=>v===c.key[i]);
    }
    this.event(c.ready?"gate":"step");
    if(c.ready)this.say("制动解除 · 升降台可用");
  }
  scan(){
    const p=this.p,w=this.w;
    this.near=this.glass=null;
    this.panel=null;
    for(const c of w.cars){
      if(Math.abs(c.x-p.x)>11||Math.abs(c.z-p.z)>8||p.y<c.base-.15||p.y>c.top+.15)continue;
      this.panel=c;
      if(Math.abs(p.y-c.base)<.3){
        for(const a of c.switches)if(dist(a,p)<1.7*INTERACTION_SCALE)this.near={type:"terminal",a,c};
        if(!this.near&&dist(p,c)<1.65*INTERACTION_SCALE)this.near={type:"car",a:c};
      }
      const deck=clamp(Math.round((p.y-c.base)/4),0,c.rise)*4+c.base;
      if(Math.abs(p.y-deck)<.36&&dist(p,c)<3.25*INTERACTION_SCALE&&this.near?.type!=="terminal")this.near={type:"car",a:c,deck};
    }
    for(const l of w.lines)for(const s of ["a","b"]){
      const a=l[s],b=l[s==="a"?"b":"a"];
      if(Math.abs(p.y-a.y)<1.8&&dist(p,a)<2.6)this.near={type:"line",a,b,path:s==="a"?l.path:l.path.slice().reverse(),length:l.length};
    }
    for(const a of w.ladders)if(!a.broken&&(a.kind!=="service"||(dist(p,a)<1.24&&this.life.visible(p,a,p.y+.92)))&&(a.kind!=="shaft"||Math.abs(p.z-a.z)<.72)&&dist(p,a)<(a.kind==="shaft"?2.05:1.68)&&p.y<a.y-.1&&p.y>=(a.base||0)-.2)this.near={type:"ladder",a};
    for(const a of w.pads)if(dist(p,a)<1.9&&Math.abs(p.y-a.y)<.6)this.near={type:"pad",a};
    for(const a of w.drops)if(dist(p,a)<1.9&&Math.abs(p.y-a.y)<.6)this.near={type:"drop",a};
    if(this.catchLock<=0)for(const a of w.districts3d.grips){
      const across=a.axis?p.x-a.x:p.z-a.z,along=a.axis?p.z-a.z:p.x-a.x;
      if(Math.abs(across)<1.46&&Math.abs(along)<2.45&&a.y-p.y<3.42&&a.y-p.y>.42){
        this.near={type:"swing",a};break;
      }
    }
    const vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw);
    if(Math.abs(p.x+510)<10){
      const m=w.districts3d.museum;
      if(p.y>=7.95&&p.y<9.32)for(const a of m.works){
        const dx=a.x-p.x,dz=a.z-p.z;
        if(Math.abs(dx)<3.94*INTERACTION_SCALE&&Math.abs(dz)<3.75*INTERACTION_SCALE&&vx*dx+vz*dz>.43*Math.hypot(dx,dz))
          this.near={type:"art",a};
      }
      if(Math.abs(p.y-m.lift.y)<.21&&dist(p,m.lift)<1.64*INTERACTION_SCALE)this.near={type:"lift",a:m.lift};
    }
    let impactScore=Infinity;
    for(const o of w.around(p.x,p.z,2.35*INTERACTION_SCALE)){
      if(o.type==="door"&&Math.abs(o.y-p.y-1.3)<1.2&&Math.abs(o.z-p.z)<2.15*INTERACTION_SCALE&&Math.abs(o.x-p.x)<1.42*INTERACTION_SCALE&&(o.z-p.z)*vz>0){this.near={type:"door",a:o};continue}
      if((o.type!=="glass"&&!o.frag)||o.lo>p.y+1.75||o.hi<p.y+.25)continue;
      const dx=clamp(p.x,o.l,o.r)-p.x,dz=clamp(p.z,o.n,o.s)-p.z;
      const range=Math.hypot(dx,dz),facing=(vx*dx+vz*dz)/Math.max(.001,range);
      if(range>2.34||facing<.42)continue;
      const h=clamp(p.y+p.eye+Math.tan(p.pitch)*range,o.lo+.02,o.hi-.02);
      const score=range+1.3*(1-facing)+.8*Math.abs(p.y+p.eye+Math.tan(p.pitch)*range-h);
      if(score<impactScore&&this.life.visible(p,{x:p.x+dx,z:p.z+dz},h)){
        impactScore=score;this.glass=o;
      }
    }
    this.life.interact();
  }
  // Sweep the tucked capsule through the approach, vertical pull and
  // step-over. Checking the landing alone allowed grabs through ceilings.
  canClimb(o){
    return !o.open&&!o.broken&&!o.frag&&!o.baseRamp&&!["rail","tree","foliage","lift","shutter","door","concrete","glass","slope"].includes(o.type);
  }
  clearClimb(a,b,ignore,H=1.5,R=.305){
    const length=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    if(length>5){
      const steps=Math.ceil(length/4);
      let prev=a;
      for(let i=1;i<=steps;i++){
        const next={x:mix(a.x,b.x,i/steps),y:mix(a.y,b.y,i/steps),z:mix(a.z,b.z,i/steps)};
        if(!this.clearClimb(prev,next,ignore,H,R))return false;
        prev=next;
      }
      return true;
    }
    const count=Math.max(1,Math.ceil(length/.11));
    const near=this.w.around(a.x,a.z,Math.hypot(a.x-b.x,a.z-b.z)+.35);
    for(let i=1;i<=count;i++){
      const t=i/count,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t);
      for(const o of near){
        if(o===ignore||o.open||o.broken||o.touches&&!o.touches(x,z,R)||x+R<=o.l||x-R>=o.r||z+R<=o.n||z-R>=o.s)continue;
        if(o.type==="slope"){
          if(o.blocks?.(x,y,z,H))return false;
          const h=slopeY(o,x,z);if(h>y+(o.surface||H<.1?.001:.15)&&h<y+H+(o.surface?.28:H<.1?.13:0))return false;
        }else if(o.hi>y+.001&&o.lo<y+H-.001)return false;
      }
    }
    return true;
  }
  gripPoint(o,nx,nz,x,z){
    const top=o.hi,px=nx?(nx>0?o.r:o.l):clamp(x,o.l+.13,o.r-.13);
    const pz=nz?(nz>0?o.s:o.n):clamp(z,o.n+.13,o.s-.13);
    const to={x:px-nx*.44,y:top,z:pz-nz*.44};
    const hand={x:px+nx*.345,y:top-1.59,z:pz+nz*.345};
    if(o.type==="storey"||o.type==="slab"){
      // Reject interior seams, thin trim and approaches through the underside.
      if(to.x<o.l+.315||to.x>o.r-.315||to.z<o.n+.315||to.z>o.s-.315)return null;
      if(!this.clearClimb(this.p,hand,null))return null;
      // A stair reaches this lip from below. Do not pull through the riser.
      if(this.w.around(hand.x,hand.z,.34).some(a=>a.type==="slope"&&!a.surface&&
          slopeY(a,hand.x,hand.z)>hand.y+.03&&slopeY(a,hand.x,hand.z)<=top+.1))return null;
    }
    const blocked=(p,height)=>this.w.around(p.x,p.z,.29).some(a=>a!==o&&!a.open&&a.type!=="slope"&&a.lo<p.y+height&&a.hi>p.y+.015);
    const crest={...hand,y:top};
    if(o.type!=="storey"&&o.type!=="slab"&&!this.clearClimb(this.p,hand,o))return null;
    const covered=blocked(to,1.8)||!this.clearClimb(hand,crest,o)||!this.clearClimb(crest,to,o);
    if(covered&&!o.traverse||blocked(hand,1.7))return null;
    return {to,hand,covered};
  }
  grab(){
    const p=this.p,vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw);
    if(p.track||this.catchLock>0||p.slide>0||p.vy< -13)return false;
    let best=Infinity,found=null;
    for(const o of this.w.around(p.x,p.z,1.06)){
      const rise=o.hi-p.y;
      if(!this.canClimb(o)||rise<1.58||rise>2.55)continue;
      const u=p.x-clamp(p.x,o.l,o.r),v=p.z-clamp(p.z,o.n,o.s);
      const d=Math.hypot(u,v);
      if(d<.25||d>1.04||u*vx+v*vz>-.65*d)continue;
      const nx=Math.abs(u)>Math.abs(v)?Math.sign(u):0,nz=nx?0:Math.sign(v);
      const score=d+.3*(nx*vx+nz*vz);
      if(score>=best||Math.abs(nx*vx+nz*vz)<.58)continue;
      const goal=this.gripPoint(o,nx,nz,p.x,p.z);
      if(goal){best=score;found={type:"hang",o,nx,nz,...goal,t:0,from:{...p}}}
    }
    if(!found)return false;
    this.mode=found;this.jump=0;p.vx=p.vy=p.vz=p.wall=0;p.ground=false;
    this.event("vault");return true;
  }
  cordClear(start,a){
    // The anchor is flush with a wall. Stop at the hook shank so a second
    // slab sharing that face is not mistaken for an intervening obstacle.
    const length=Math.hypot(a.x-start.x,a.y-start.y,a.z-start.z);
    const t=Math.max(0,1-.115/Math.max(length,.001));
    const end={x:mix(start.x,a.x,t),y:mix(start.y,a.y,t),z:mix(start.z,a.z,t)};
    return this.clearClimb(start,end,null,.032,.019);
  }
  anchor(){
    const p=this.p,c=Math.cos(p.pitch);
    const origin=[p.x,p.y+p.eye,p.z],dir=[Math.sin(p.yaw)*c,Math.sin(p.pitch),-Math.cos(p.yaw)*c];
    // Ray / box slab intersection. Walk small hash cells rather than all towers.
    let hit=null;
    const seen=new Set();
    const reach=this.life.long?120:80;
    for(const bus of this.buses){
      if(this.usedBuses.has(bus.id))continue;
      const dx=bus.x-p.x,dy=bus.y-origin[1],dz=bus.z-p.z;
      const d=dx*dir[0]+dy*dir[1]+dz*dir[2],u=dx-dir[0]*d,v=dz-dir[2]*d;
      const cs=Math.cos(bus.yaw),sn=Math.sin(bus.yaw);
      const range=Math.hypot(dx,dy-1.61,dz);
      if(d<1.4||range>reach||d>=(hit?.d??Infinity)||Math.abs(dy-dir[1]*d)>1.92||
         Math.abs(cs*u-sn*v)>5.5||Math.abs(sn*u+cs*v)>1.99)continue;
      const target={bus:bus.id,x:bus.x,y:bus.y-1.61,z:bus.z,d:range};
      if(this.clearClimb({...p,y:origin[1]},target,null,.04,.025))hit=target;
    }
    for(let s=0;s<=reach;s+=4){
      if(hit&&s>hit.d+4)break;
      for(const o of this.w.around(p.x+s*dir[0],p.z+s*dir[2],2.05)){
        if(o.open||o.type==="slope"||seen.has(o))continue;
        seen.add(o);
        const lo=[o.l,o.lo,o.n],hi=[o.r,o.hi,o.s];
        let d=0,end=reach;
        for(let i=0;i<3;i++){
          if(Math.abs(dir[i])<1e-8){
            if(origin[i]<lo[i]||origin[i]>hi[i]){end=-1;break}
          }else{
            const a=(lo[i]-origin[i])/dir[i],b=(hi[i]-origin[i])/dir[i];
            d=Math.max(d,Math.min(a,b));end=Math.min(end,Math.max(a,b));
          }
        }
        if(d<=end&&(!hit||d<hit.d))hit={o,d,x:p.x+d*dir[0],y:origin[1]+d*dir[1],z:p.z+d*dir[2]};
      }
    }
    if(hit&&!this.cordClear({...p,y:origin[1]},hit))return null;
    if(hit?.bus!=null)return hit;
    return hit&&hit.d>=1.4&&hit.o.structure&&!["prop","door","table","lift"].includes(hit.o.type)?hit:null;
  }
  releaseRope(jump=false){
    const m=this.mode,p=this.p;
    if(m?.type!=="rope")return;
    const scale=Math.min(1,18/(Math.hypot(p.vx,p.vz)||1));
    p.vx*=scale;p.vz*=scale;p.vy=clamp(p.vy,-12,9);
    if(jump){
      p.vx+=Math.sin(p.yaw)*4;p.vz-=Math.cos(p.yaw)*4;p.vy=Math.max(6,p.vy+3);
    }
    this.mode=null;this.jump=0;p.coyote=0;this.catchLock=.17;
    this.say("已松绳");
  }
  launch(){
    if(this.mode?.type==="rope"){this.releaseRope();return}
    if(this.mode){this.event("ropeFail");return}
    const l=this.life;
    if(!l.ropes&&!l.long){this.say("绳索不足 · 打开背包合成");this.event("ropeFail");return}
    const a=this.anchor();
    if(!a){this.say("请瞄准 "+(l.long?120:80)+" 米内的建筑面或空中巴士");this.event("ropeFail");return}
    if(!l.infinite){
      if(l.long)l.equipment.splice(l.equipment.indexOf(l.long),1);else l.ropes--;
    }
    if(a.bus!=null)this.usedBuses.add(a.bus);
    const p=this.p;
    this.mode={type:"rope",a,eye:p.eye,length:Math.min(10,a.d),vx:0,vz:0};
    p.slide=p.wall=p.kickTime=p.vx=p.vy=p.vz=0;p.ground=p.glide=false;
    this.jump=0;this.use=false;this.fallPeak=null;this.event("line");
  }
  reel(dt){
    const p=this.p,m=this.mode,a=m.a,k=this.input();
    if(this.jump>0||this.use||a.o?.broken)return this.releaseRope(this.jump>0);
    const oldX=a.x,oldZ=a.z;
    if(a.bus!=null){
      const bus=this.buses[a.bus];
      if(!bus)return this.releaseRope();
      a.x=bus.x;a.z=bus.z;a.y=bus.y-1.61;
    }
    const dx=p.x-a.x,dy=p.y+m.eye-a.y,dz=p.z-a.z,d=Math.hypot(dx,dy,dz)||.001;
    const lift=(k.KeyX||0)-(k.KeyZ||0);
    m.length=clamp(m.length+lift*dt*5,1.35,10);
    let to;
    if(!m.hold&&d>m.length+.02){
      const s=Math.max(m.length/d,1-31*dt/d);
      to={x:a.x+dx*s,y:a.y-m.eye+dy*s,z:a.z+dz*s};
    }else{
      // Angular displacement in the horizontal tangent plane. Unlike a
      // horizontal offset, it remains well conditioned at the horizon.
      m.hold=true;
      const f=(k.KeyW||0)-(k.KeyS||0),s=(k.KeyD||0)-(k.KeyA||0);
      const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
      const x0=p.x-oldX,z0=p.z-oldZ,r=Math.hypot(x0,z0);
      const cap=Math.PI/2,theta=Math.min(cap,Math.atan2(r,-dy));
      const nx=x0/(r||1),nz=z0/(r||1);
      const gravity=9.5/Math.max(4,m.length);
      const drive=.236*gravity/Math.max(1,Math.hypot(f,s));
      const restoring=gravity*Math.sin(theta);
      m.vx+=((u*f+v*s)*drive-restoring*nx-.105*m.vx)*dt;
      m.vz+=((-v*f+u*s)*drive-restoring*nz-.105*m.vz)*dt;
      // Brake only outward motion, preserving tangential momentum. The
      // stopping speed falls continuously to zero over the remaining arc.
      const radial=m.vx*nx+m.vz*nz;
      const limit=Math.sqrt(3.4*gravity*(cap-theta));
      const excess=Math.max(0,radial-limit);
      m.vx-=excess*nx;m.vz-=excess*nz;
      const x=nx*theta+m.vx*dt,z=nz*theta+m.vz*dt;
      const angle=Math.hypot(x,z),arc=Math.min(angle,cap);
      const scale=m.length*Math.sin(arc)/(angle||1);
      to={x:a.x+x*scale,y:a.y-m.eye-m.length*Math.cos(arc),z:a.z+z*scale};
      const step=Math.hypot(to.x-p.x,to.y-p.y,to.z-p.z);
      if(step>31*dt)for(const key of ["x","y","z"])to[key]=mix(p[key],to[key],31*dt/step);
    }
    // The floor can support part of the load near low anchors. At a wall,
    // keep the tangential component instead of throwing the player off.
    const free=q=>q.y>=foothill(q.x,q.z)-.001&&this.clearClimb(p,q,null,1.78,.32);
    if(!free(to)&&m.hold){
      for(const key of ["y","x","z"]){
        const slide={...to,[key]:p[key]};
        if(Math.hypot(slide.x-a.x,slide.y+m.eye-a.y,slide.z-a.z)>m.length+.035||!free(slide))continue;
        if(key==="x")m.vx=0;
        if(key==="z")m.vz=0;
        to=slide;break;
      }
    }
    const bodyClear=free(to);
    const cordClear=bodyClear&&this.cordClear({...to,y:to.y+m.eye},a);
    if(!cordClear){
      this.releaseRope();this.say("牵引受阻 · 松绳");return;
    }
    p.vx=(to.x-p.x)/dt;p.vz=(to.z-p.z)/dt;p.vy=(to.y-p.y)/dt;
    Object.assign(p,to);
    this.action=(a.bus!=null?"空中巴士 · ":"")+(m.hold?"摆荡 ":"牵引 ")+(m.hold?m.length:d).toFixed(1)+" m";
  }
  barPoint(a,angle){
    const d=a.indoor?0:1.04*Math.sin(angle);
    return {x:a.x+(a.axis?0:d),z:a.z+(a.axis?d:0),y:a.y+(a.indoor?0:1.04*(1-Math.cos(angle)))};
  }
  swingClear(p,to,a,angle){
    const grip=this.barPoint(a,angle);
    return to.y>=0&&this.clearClimb(p,to,null,1.78,.3199)&&
      this.clearClimb({...to,y:to.y+1.43},{...grip,y:grip.y-.06},null,.12,.27);
  }
  special(dt){
    if(this.mode.type==="rope"){this.reel(dt);return}
    const p=this.p,m=this.mode,k=this.input();
    if(m.type==="lift"){
      if(m.a.slab&&this.jump>0){this.mode=null;this.jump=0;p.vy=5.8;p.ground=false;return}
      m.t=Math.min(1,m.t+dt/Math.max(2.45,Math.abs(m.to-m.from)/4.8));
      p.y=m.a.y=mix(m.from,m.to,m.t*m.t*(3-2*m.t));
      if(m.a.slab)this.positionCar(m.a,p.y);
      p.vx=p.vy=p.vz=0;p.ground=true;this.action="展厅货梯";
      if(m.t===1){this.mode=null;this.event("land")}
      return;
    }
    if(m.type==="hang"||m.type==="pull"){
      const smooth=t=>t*t*(3-2*t);
      m.t+=dt;p.ground=false;
      if(m.type==="pull"){
        const t=clamp(m.t/.47,0,1),u=smooth(clamp((t-.62)/.38,0,1));
        p.y=mix(m.hand.y,m.to.y,smooth(Math.min(1,t/.62)));
        p.x=mix(m.hand.x,m.to.x,u);p.z=mix(m.hand.z,m.to.z,u);this.action="撑起";
        if(t>=1){p.ground=true;p.coyote=.1;this.mode=null;this.jump=0}
        return;
      }
      const t=smooth(Math.min(1,m.t/.2));
      for(const a of ["x","y","z"])p[a]=mix(m.from[a],m.hand[a],t);
      this.action="悬挂";
      if(k.KeyS||k.KeyC||k.ControlLeft||this.use){
        this.mode=null;this.catchLock=.38;p.vy=-1.1;p.vx=m.nx*1.3;p.vz=m.nz*1.3;return;
      }
      if(t<1)return;
      if(!m.covered&&(k.KeyW||k.Space||this.jump>0)){m.type="pull";m.t=0;this.jump=0;return}
      const step=((+!!k.KeyD)-(+!!k.KeyA))*dt*2.48;
      if(step){
        const g=this.gripPoint(m.o,m.nx,m.nz,p.x+step*m.nz,p.z-step*m.nx);
        if(g){Object.assign(m,g);p.bob+=dt*6}
      }
      return;
    }
    if(m.type==="swing"){
      const a=m.a,L=3.05;
      const oldAngle=m.angle;
      const facing=(a.axis?-Math.cos(p.yaw):Math.sin(p.yaw))*m.direction;
      const pump=((k.KeyW||0)-(k.KeyS||0))*facing;
      m.omega+=(-16/L*Math.sin(m.angle)-.29*m.omega+pump*1.95)*dt;
      m.omega=clamp(m.omega,-3.85,3.85);
      m.angle+=m.omega*dt;
      if(Math.abs(m.angle)>1.36){
        m.angle=clamp(m.angle,-1.36,1.36);m.omega*=-.73;
      }
      const sin=Math.sin(m.angle),cos=Math.cos(m.angle);
      const along=L*sin*m.direction;
      m.attach=Math.min(1,m.attach+dt*6);
      const t=m.attach*m.attach*(3-2*m.attach);
      const next={x:mix(m.start.x,a.x+(a.axis?0:along),t),
        z:mix(m.start.z,a.z+(a.axis?along:0),t),y:mix(m.start.y,a.y+1.04-L*cos,t)};
      if(this.swingClear(p,next,a,m.direction*m.angle))Object.assign(p,next);
      else{
        m.angle=oldAngle;m.omega=0;
        if(m.attach<1){this.mode=null;this.catchLock=.35;return}
      }
      p.vx=p.vy=p.vz=0;p.ground=false;
      this.action=a.kind==="light"?"吊灯摆荡":"横杆摆荡";
      if(this.jump>0||this.use){
        const leap=this.jump>0;
        const launch=(L*m.omega*cos+(leap?3.1*(facing<-.1?-1:1):0))*m.direction;
        p.vx=a.axis?0:launch;p.vz=a.axis?launch:0;
        p.vy=L*m.omega*sin+(leap?6.45:0);
        this.mode=null;this.jump=0;this.catchLock=.48;p.coyote=0;
        this.event("jump");
      }
      return;
    }
    if(m.type==="ladder"){
      // Approach the rungs without teleporting the camera to their center.
      m.align=Math.min(1,m.align+dt/.18);
      const t=m.align*m.align*(3-2*m.align);
      p.x=mix(m.startX,m.a.x,t);p.z=mix(m.startZ,m.a.z,t);
      p.vy=0;p.vx=p.vz=0;p.ground=false;
      if(this.jump>0||(this.use&&m.a.kind!=="shaft")){
        this.mode=null;
        if(m.a.kind==="shaft")p.vx=-5;else p.vz=4;
        p.vy=5;this.jump=0;return;
      }
      if(this.use)m.exitY=clamp(4*Math.ceil(p.y/4),m.a.base,m.a.y);
      if(!m.a.hatch&&p.y>m.a.base+1.22&&p.y<m.a.base+1.8){
        this.life.collapse(m.a,p.x,p.y,p.z);
        if(!this.mode)return;
      }
      p.y=Math.min(m.exitY??m.a.y,p.y+6*dt);
      if(m.exitY!=null&&p.y>=m.exitY&&m.align===1){
        this.mode={type:"vault",shaftExit:true,from:{...p},to:{x:m.a.x-2.5,y:p.y,z:p.z},t:0,d:.43};return;
      }
      if(p.y>=m.a.y){
        if(m.a.hatch){
          p.y=m.a.y;
          this.mode={type:"vault",shaftExit:true,from:{...p},to:{x:m.a.x,y:m.a.y,z:m.a.z+m.a.exit*1.16},t:0,d:.32};return;
        }
        const crane=m.a.kind==="crane";
        this.mode={type:"vault",shaftExit:true,from:{...p},to:{x:p.x-(crane?2.4:2.64),y:m.a.y,z:p.z-(crane?1.34:0)},t:0,d:.4};
      }
      this.action="攀爬";p.bob+=dt*10;
      return;
    }
    m.t=Math.min(1,m.t+dt/m.d);
    const t=m.t,a=m.from,b=m.to;
    p.x=mix(a.x,b.x,t);p.z=mix(a.z,b.z,t);
    p.y=m.type==="drop"?mix(a.y,b.y,t*t)+3*t*(1-t):mix(a.y,b.y,t)+(m.type==="line"?.24:m.type==="pad"?3.8:.45)*4*t*(1-t);
    if(m.type==="vault"&&m.shaftExit){
      // Align inside the shaft before crossing the lintel. A diagonal exit
      // through the slab would let the runner skip a sealed landing.
      const u=clamp((t-.36)/.64,0,1);
      p.y=mix(a.y,b.y,Math.min(1,t/.36));p.x=mix(a.x,b.x,u);p.z=mix(a.z,b.z,u);
    }
    if(m.type==="vault"&&!m.shaftExit){
      const u=clamp((t-.62)/.38,0,1);
      p.x=mix(a.x,b.x,u);p.z=mix(a.z,b.z,u);p.y=mix(a.y,b.y,Math.min(1,t/.62));
    }
    if(m.type==="line"){
      const elapsed=t*m.d,u=Math.min(1,elapsed/.16);
      const point=cableAt(m.path,Math.max(0,elapsed-.16)*15);
      for(const key of ["x","y","z"])p[key]=mix(a[key],point[key],u);
    }
    p.ground=false;p.vy=p.vx=p.vz=0;
    this.action=m.type==="line"?"索道穿行":m.type==="pad"?"弹跳":m.type==="drop"?"跃降":"翻越";
    if(m.type==="line"&&this.jump>0){
      p.vx=(b.x-a.x)/m.d;p.vz=(b.z-a.z)/m.d;p.vy=6;this.mode=null;this.jump=0;
    }else if(t>=1){
      this.mode=null;p.ground=true;p.land=.1;this.event("land");
      if(m.type==="drop")this.say("沙坑缓冲");
    }
  }
  get rescueTier(){
    const coins=this.rescue?.boardingCoins??this.life.money;
    return coins>=2400?3:coins>=1600?2:coins>=800?1:0;
  }
  get rescueName(){return ["轻型直升机","专业救援机","阿帕奇","阿帕奇护航编队"][this.rescueTier]}
  step(dt){
    const p=this.p,x=p.x,y=p.y,z=p.z;
    this.advance(dt);
    if(!this.end&&!this.flying&&!this.extraction)this.life.guardBodies(dt,x,y,z);
  }
  advance(dt){
    if(this.end)return;
    if(this.extraction){
      const prev=this.extraction;
      this.extraction+=dt;
      if(this.rescueTier===3&&prev<2.32&&this.extraction>=2.32)this.event("flyby");
      if(this.extraction>=5.2){this.end="win";this.event("win")}
      return;
    }
    const p=this.p,k=this.input();
    const x0=p.x,z0=p.z,y0=p.y,airborne=!p.ground;
    const priorSecond=Math.ceil(60-this.time);
    this.time+=dt;
    if(this.w.airTraffic&&this.rule==="escape"&&this.time>=60)this.buses=busesAt(this.w,this.time,TIME,this.usedBuses);
    if(Math.abs(this.time-60)<1e-8)this.time=60;
    if(this.rule==="escape"&&!this.overtime&&priorSecond>0&&priorSecond<=11&&Math.ceil(60-this.time)<priorSecond)
      this.event(priorSecond===1?"surge":"tick");
    for(const c of this.w.cars)if(c.call!=null){
      this.positionCar(c,c.y+clamp(c.call-c.y,-dt*6,dt*6));
      if(Math.abs(c.y-c.call)<.001)c.call=null;
    }
    if(this.inspect&&(this.mode||this.life.gear!==this.inspect.gear||this.time-this.inspect.start>=3.15||p.track))this.inspect=null;
    this.life.tick(dt);if(this.end)return;
    const lift=this.w.districts3d.museum.lift;
    if(lift.y>8.12&&this.mode?.type!=="lift"&&dist(p,lift)>4)lift.y=Math.max(8.12,lift.y-dt*3.4);
    const dining=this.w.sites[2];
    if(p.ground&&Math.abs(p.y-dining.place.y)<.04){
      const u=p.x-dining.x,v=p.z-dining.z,r=Math.hypot(u,v);
      if(r>9&&r<11.63){
        const a=spinRate*dt;
        p.x=dining.x+u*Math.cos(a)+v*Math.sin(a);
        p.z=dining.z+v*Math.cos(a)-u*Math.sin(a);
      }
    }
    this.water=this.rule==="escape"?seaAt(clamp(this.time/TIME,0,1),this.w.target)+Math.max(0,this.time-TIME)*(this.overtime?.52:0):-8;
    this.toastTime-=dt;this.catchLock-=dt;p.hit=Math.max(0,p.hit-dt);p.land*=Math.exp(-11*dt);
    if(!this.flying)this.scan();
    if(this.use&&this.watch&&this.watchUse())this.use=false;
    const n=this.near;
    if(this.flying)this.fly(dt);
    else if(this.mode)this.special(dt);
    else if((this.use&&(!n||n.type==="swing")||k.Space&&k.KeyW&&!n)&&this.grab()){this.action="抓沿"}
    else if(n&&(this.use||(!n.custom&&!["line","swing","ladder","door","art","lift","terminal","car"].includes(n.type)&&this.jump>0))){
      const a=n.a;
      const museum=this.w.districts3d.museum;
      if(n.custom)this.life.operate(n);
      if(n.type==="terminal")this.terminal(n.c,a.id);
      if(n.type==="car"){
        if(!a.ready)this.say("检查升降台铭牌");
        else if(Math.abs(a.y-p.y)>.4){a.call=n.deck??a.base;this.say("升降台已呼叫")}
        else if(Math.abs(p.x-a.x)>1.42||Math.abs(p.z-a.z)>1.47)this.say("请站到轿厢中央");
        else{a.call=null;this.mode={type:"lift",a,t:0,from:a.y,to:k.KeyS||a.y>=a.top-.15?a.base:a.top}}
      }
      if(n.type==="art"&&museum.progress<museum.order.length){
        const match=a.id===museum.order[museum.progress];
        museum.progress=match?museum.progress+1:a.id===museum.order[0]?1:0;
        const done=museum.progress===museum.order.length;
        this.say(done?"鲸歌响起 · 货梯已供电":match?"共鸣 "+museum.progress+" / 3":"顺序有误 · 再看线索");
        this.event(done?"win":match?"vault":"miss");
      }
      if(n.type==="lift"){
        if(museum.progress===museum.order.length){
          this.mode={type:"lift",a,t:0,from:a.y,to:a.y<12?16:8.12};
          this.event("vault");
        }else this.say("货梯断电 · 寻找三件展品");
      }
      if(n.type==="door"){
        if(a.open&&Math.abs(p.z-a.z)<.42)this.say("请先离开门口");
        else {a.open=!a.open;this.say(a.name+(a.open?" · 已打开":" · 已关闭"));this.event("step")}
      }
      if(n.type==="ladder"&&this.life.alarm?.locked)this.say("出口封锁 · 先清除守卫");
      else if(n.type==="ladder"){
        if(a.hatch){this.hatch=a.hatch;this.hatch.open=true}
        this.mode={...n,startX:p.x,startZ:p.z,align:0};
      }
      if(n.type==="swing"){
        const offset=a.axis?a.z-p.z:a.x-p.x;
        const direction=Math.sign(Math.abs(offset)>.4?offset:a.axis?-Math.cos(p.yaw):Math.sin(p.yaw))||1;
        const angle=-Math.asin(Math.abs(offset)/3.05);
        if(this.swingClear(p,p,a,angle*direction)){
          this.mode={...n,start:{...p},direction,attach:0,angle,omega:1.86+Math.min(.8,Math.hypot(p.vx,p.vz)*.1)};
        }else this.say("横杆受阻");
      }
      if(n.type==="drop")this.mode={type:"drop",t:0,d:Math.sqrt((a.y-a.target.y+3)/10),from:{...p},to:a.target};
      if(n.type==="line")this.mode={...n,t:0,d:n.length/15+.16,from:{...p},to:n.b};
      if(n.type==="pad")this.mode={type:"pad",t:0,d:1.23,from:{...p},to:{x:a.target.x-a.dx*8,z:a.target.z-a.dz*8,y:a.target.h}};
      p.slide=0;p.wall=0;this.jump=0;this.event(n.type);
    }else{
      if(this.punch){
        p.hit=.25;
        if(this.glass)this.smash(this.glass);else this.event("miss");
      }
      this.move(dt);
    }
    const guard=this.life.alarm;
    if(guard?.locked){
      const b=guard.b,base=guard.f*4;
      // Close only the exit planes. Rolling all coordinates back also
      // cancelled gravity and input on the return flight of the stairs.
      let blocked=false;
      for(const axis of ["x","z"]){
        const edge=clamp(p[axis],b[axis]-10.85,b[axis]+10.85);
        if(p[axis]!==edge){p[axis]=edge;p["v"+axis]=0;blocked=true}
      }
      if(p.y<base){p.y=base;p.vy=0;p.ground=true;blocked=true}
      if(p.y>base+3.82){
        p.y=base+3.82;p.vy=Math.min(0,p.vy);blocked=true;
      }
      if(blocked){
        this.mode=null;this.say("出口已封锁 · 消灭全部守卫");
      }
    }
    if(this.mode||this.flying)this.fallPeak=null;
    if(this.hatch&&!this.mode&&(p.y>=this.hatch.hi||p.y+1.8<=this.hatch.lo||dist(p,this.hatch)>1.4)){
      this.hatch.open=false;this.hatch=null;
    }
    this.travel+=Math.hypot(p.x-x0,p.z-z0);
    this.best=Math.max(this.best,p.y);
    this.jump=Math.max(0,this.jump-dt);this.use=this.punch=false;
    const wet=p.y<=this.water||portWater(p.x,p.z)&&p.y<=-.85;
    if(wet&&!this.wet&&!this.life.invincible)this.event("splash");
    this.wet=wet&&!this.life.invincible?this.wet+dt:0;
    if(this.end)return;
    if(this.rule==="free"||this.rule==="flight")return;
    if(this.rule==="relay"){
      const target=this.gates[this.gate];
      if(p.ground&&Math.abs(p.y-target.h)<.08&&dist(p,target)<3.4){
        this.gate++;this.event("gate");this.say("接力点 "+this.gate+" / "+this.gates.length);
        if(this.gate===this.gates.length)this.end="win";
      }
    }
    else if(this.wet>=10-1e-7)this.end="drowned";
    else if(!this.overtime&&this.time>TIME)this.end="timeout";
    else if(!this.overtime&&this.rule==="escape"){
      const y=this.w.target;
      if(p.y>=y-.01){
        const b=this.w.ranking.slice(0,3).find(b=>dist(b,p)<24);
        if(b&&b!==this.rescue?.b){
          this.rescue={b,x:b.x+18.6,z:b.z,y,arrived:this.time};
          this.say(this.rescueName+"到位 · 从东侧橙色跳台跃上舱门");
          this.event("gate");
        }
      }
      const a=this.rescue;
      // The cabin wall stops a long sprint or spring-boot jump over the step.
      if(a&&airborne&&!this.flying&&!this.mode&&p.y>=y&&p.y<=y+2.6&&Math.abs(p.z-a.z)<2.3&&x0<=a.x+.75&&p.x>a.x+.75){
        p.x=a.x+.75;p.vx=0;
      }
      if(a&&airborne&&!this.flying&&!this.mode&&p.vy<=0&&y0>=y&&p.y<=y&&Math.abs(p.x-a.x)<1.92&&Math.abs(p.z-a.z)<2.34){
        Object.assign(p,{y,vx:0,vy:0,vz:0,ground:true});
        a.boardingCoins=this.life.money;this.extraction=dt;this.event("gate");
      }
    }
    if(this.end)this.event(this.end);
  }
  move(dt){
    const p=this.p,k=this.input(),w=this.w,R=.32;
    const sx=Math.sin(p.yaw),cz=Math.cos(p.yaw),f=(k.KeyW||0)-(k.KeyS||0),s=(k.KeyD||0)-(k.KeyA||0);
    const norm=Math.max(1,Math.hypot(f,s)),dx=(sx*f+cz*s)/norm,dz=(-cz*f+sx*s)/norm;
    const run=k.ShiftLeft||k.ShiftRight||(k.analog&&Math.hypot(f,s)>.75), duck=k.KeyC||k.ControlLeft||k.ControlRight;
    const here=w.around(p.x,p.z,1.1);
    // Ignore roundoff at exact contact so the other axis cannot eject us through a wall.
    const eps=1e-7;
    const overlaps=(o,x=p.x,z=p.z)=>!o.open&&(!o.touches||o.touches(x,z,R-eps))&&(!o.baseRamp||Math.abs(p.y-slopeY(o.baseRamp,x,z))<1.32)&&x+R>o.l+eps&&x-R<o.r-eps&&z+R>o.n+eps&&z-R<o.s-eps;
    p.slide=Math.max(0,p.slide-dt);p.wallLock=Math.max(0,p.wallLock-dt);
    const crouch=p.slide>0||duck||here.some(o=>o.type!=="slope"&&overlaps(o)&&o.lo>=p.y+.95&&o.lo<p.y+1.79);
    const H=crouch?.94:1.78;
    p.eye=mix(p.eye,crouch?.74:1.61,1-Math.exp(-15*dt));
    this.stun=Math.max(0,this.stun-dt);
    const speed=this.stun?1:crouch?3:(run||k.analog)?9.6*this.life.runScale:5.8;
    const approach=(v,t,inc)=>v+clamp(t-v,-inc,inc);
    const ac=dt*(p.ground?36:f||s?13:3.5);
    if(p.glide){
      // Preserve launch momentum. Steering rotates it without braking.
      const v=Math.hypot(p.vx,p.vz);
      if(v>.01&&(dx||dz)){
        const turn=clamp(Math.atan2(p.vx*dz-p.vz*dx,p.vx*dx+p.vz*dz),-2.7*dt,2.7*dt);
        const x=p.vx*Math.cos(turn)-p.vz*Math.sin(turn);
        p.vz=p.vx*Math.sin(turn)+p.vz*Math.cos(turn);p.vx=x;
      }
    }else if(!p.slide){
      p.vx=approach(p.vx,dx*speed,ac);p.vz=approach(p.vz,dz*speed,ac);
    }else{
      const q=Math.exp(-dt*.88);
      p.vx=p.vx*q+dx*dt*2;p.vz=p.vz*q+dz*dt*2;
      for(const o of here)if(o.type==="slope"&&Math.abs(slopeY(o,p.x,p.z)-p.y)<.25){
        if(o.surface)continue;
        p[o.alongZ?"vz":"vx"]-=o.rise/o.len*dt*25;
      }
    }
    const v=Math.hypot(p.vx,p.vz);
    p.coyote=p.ground?.12:p.coyote-dt;
    let wall=null;
    p.kickTime=Math.max(0,(p.kickTime||0)-dt);
    for(const o of here){
      if(o.open||o.baseRamp||o.vehicle||o.type==="door"||o.type==="slope"||o.lo>p.y+H-.05||o.hi<p.y+.36)continue;
      const ax=p.x-clamp(p.x,o.l,o.r),az=p.z-clamp(p.z,o.n,o.s),d=Math.hypot(ax,az);
      if(!d)continue;
      const nx=ax/d,nz=az/d,into=-nx*dx-nz*dz;
      if((o.type==="glass"||o.frag)&&(run||p.slide>0)&&v>6&&into>.55&&d<.65){this.smash(o);continue}
      if(!p.track&&!o.frag&&o.type!=="storey"&&o.type!=="slab"&&this.canClimb(o)&&(this.jump>0||k.Space&&!p.ground&&p.vy<2)&&into>.55&&d<1.04&&o.hi-p.y<=2.45&&o.hi-p.y>.42){
        const to={x:clamp(p.x-nx*(d+.18),o.l,o.r),z:clamp(p.z-nz*(d+.18),o.n,o.s),y:o.hi};
        const crest={x:p.x,y:to.y,z:p.z};
        if(this.clearClimb(p,crest,o)&&this.clearClimb(crest,to,o)&&!w.around(to.x,to.z).some(a=>a.type!=="slope"&&a.lo<to.y+1.8&&a.hi>to.y+.01&&overlaps(a,to.x,to.z))){
          this.mode={type:"vault",from:{...p},to,t:0,d:.22+.1*(o.hi-p.y)};
          this.jump=0;this.event("vault");return;
        }
      }
      // Accept oblique entries within 60 degrees of the wall tangent.
      const tangent=sx*nz+cz*nx;
      const score=d+.32*(1-Math.abs(tangent));
      if(!p.ground&&f>0&&p.wallLock===0&&p.wallTime<1.24&&!p.wallEnded&&Math.abs(nx*nz)<.001&&d<.9&&o.hi>p.y+1&&
         Math.abs(tangent)>=.5&&v>3.1&&p.vy>-10&&into>-.4&&(!wall||score<wall.score))
        wall={nx,nz,score,tangent};
    }
    p.wall=0;
    if(p.ground){p.wallTime=0;p.kickTime=0;p.wallEnded=false;p.track=null}
    if(p.track&&(!wall||wall.nx*p.track.nx+wall.nz*p.track.nz<.999||wall.tangent*p.track.tangent<=0)){
      p.wallEnded=true;p.track=null;wall=null;
    }
    // Keep the contact briefly when crossing a window seam.
    if(!wall&&p.kickTime>0){
      if(this.jump>0)wall=p.lastWall;
      else p.wall=(p.lastWall.nx*cz+p.lastWall.nz*sx)*p.kickTime/.15;
    }
    if(wall){
      const {nx,nz}=wall;
      p.wall=nx*cz+nz*sx;p.wallTime+=dt;p.vy=clamp(p.vy,-.7,0);
      p.track=wall;
      p.lastWall=wall;p.kickTime=.15;p.glide=false;
      const stride=Math.sign(wall.tangent)*Math.max(4,Math.abs(p.vx*nz-p.vz*nx));
      p.vx=nz*stride-nx*1.8;p.vz=-nx*stride-nz*1.8;
      if(this.jump>0){
        p.track=null;p.wallEnded=true;p.kickTime=0;p.vx+=nx*9;p.vz+=nz*9;p.vy=8.2;p.wallLock=.32;this.jump=0;this.event("jump");
      }
    }else if(this.jump>0&&p.coyote>0&&(!crouch||duck&&!here.some(o=>o.type!=="slope"&&overlaps(o)&&o.lo>=p.y+.93&&o.lo<p.y+1.79))){
      p.vy=this.life.boots?.effect==="spring"?10.45:8.5;p.ground=false;p.coyote=0;this.jump=0;this.event("jump");
    }
    const lock=this.life.alarm?.locked?this.life.alarm:null;
    const oldY=p.y,oldGround=p.ground;
    this.fallPeak=Math.max(this.fallPeak??oldY,oldY);
    for(const a of ["x","z"]){
      const vel="v"+a;
      p[a]=clamp(p[a]+p[vel]*dt,a==="x"?-LIMIT:-340,a==="x"?LIMIT:540);
      // Stop before the final riser, leaving the landing and descent open.
      if(a==="x"&&lock&&lock.b.stairs[lock.f]&&p.y>=lock.f*4+2&&
         Math.abs(p.z-lock.b.z+2.9)<.91&&p.x<lock.b.x-5.9&&p.x-p.vx*dt>=lock.b.x-5.9){
        p.x=lock.b.x-5.9;p.vx=0;this.say("出口封锁 · 返回本层清除守卫");
      }
      for(const o of here){
        if(o.surface&&overlaps(o)){
          // Stop at the vertical riser, while allowing passage beneath the terraces.
          if(o.blocks&&o.blocks(p.x,p.y,p.z,H)){
            p[a]-=p[vel]*dt;p[vel]=0;continue;
          }
          const sy=o.surface(p.x,p.z);
          if(sy>p.y+.31&&sy-.13<p.y+H-.001){
            const prev=p[a]-p[vel]*dt;
            const prior=o.surface(a==="x"?prev:p.x,a==="z"?prev:p.z);
            if(prior<=p.y+.31||prior-.13>=p.y+H-.001){p[a]=prev;p[vel]=0}
          }
          continue;
        }
        if(o.broken||o.type==="slope"||!overlaps(o)||o.hi<=p.y+.31||o.lo>=p.y+H-.001)continue;
        if(p[vel]===0)continue;
        if(o.vehicle){
          let outside=p[a]-p[vel]*dt,inside=p[a];
          for(let j=0;j<12;j++){
            p[a]=(outside+inside)/2;
            if(overlaps(o))inside=p[a];else outside=p[a];
          }
          p[a]=outside;p[vel]=0;continue;
        }
        p[a]=p[vel]>0?(a==="x"?o.l:o.n)-R:(a==="x"?o.r:o.s)+R;
        p[vel]=0;
      }
    }
    if(p.track&&Math.abs(p.vx*p.track.nz-p.vz*p.track.nx)<.01){
      p.track=null;p.wallEnded=true;p.wall=0;p.kickTime=0;wall=null;
    }
    p.vy-=dt*(wall?3:21);p.y+=p.vy*dt;
    let floor=portWater(p.x,p.z)?-1.32:Math.max(0,foothill(p.x,p.z));
    for(const o of here){
      if(o.broken||!overlaps(o))continue;
      if(o.type==="slope"){
        const sy=slopeY(o,p.x,p.z);
        if(o.stair&&p.ground&&Math.abs(sy-oldY)<.14&&p.x>o.x-.55&&p.x<o.x+.55){
          this.life.collapse(o,p.x,p.y,p.z);
          if(o.broken)continue;
        }
        if(sy<=oldY+.36)floor=Math.max(floor,sy);
        else if(oldY+H<=sy-.13&&p.y+H>sy-.13){p.y=sy-.13-H;p.vy=Math.min(p.vy,0)}
      }else{
        if(o.hi<=oldY+.31)floor=Math.max(floor,o.hi);
        if(o.lo>=oldY+H-.001&&p.y+H>o.lo){p.y=o.lo-H;p.vy=0}
      }
    }
    p.ground=p.vy<=0&&p.y<=floor+(oldGround?.22:.001);
    if(!p.ground&&p.slide>0){p.slide=0;p.glide=true}
    if(p.ground){
      p.glide=false;p.y=floor;
      this.life.landing(this.fallPeak-floor,duck);
      this.fallPeak=null;
      if(this.end)return;
      if(p.vy<-3){p.land=Math.min(.36,-p.vy*.018);this.event("land")}
      p.vy=0;p.y=floor;
      if(v>.7&&!p.slide){
        p.bob+=dt*v*2.05;p.stride+=dt*v;
        if(p.stride>2.4){p.stride=0;this.event("step")}
      }
    }
    p.roll=mix(p.roll,p.wall*.25-s*.035-(p.slide?.115:0),1-Math.exp(-9*dt));
    this.action=p.slide?"滑铲":p.wall?"贴墙疾跑":!p.ground?"腾空":crouch?"下蹲":v>7?"疾跑":"";
  }
}

// Standard Gamepad layout. Each action owns a button index that the settings
// overlay can rebind; device state stays independent of held keyboard keys.
const PAD_ACTIONS=[
 {id:"forward",label:"前进",key:"KeyW",button:12},
 {id:"back",label:"后退",key:"KeyS",button:13},
 {id:"left",label:"左移",key:"KeyA",button:14},
 {id:"right",label:"右移",key:"KeyD",button:15},
 {id:"jump",label:"跳跃 / 翻越",key:"Space",button:0},
 {id:"crouch",label:"下蹲 / 滑铲",key:"KeyC",button:1},
 {id:"interact",label:"交互 / 抓沿",key:"KeyE",button:5},
 {id:"inspect",label:"武器检视",key:"KeyR",button:2},
  {id:"melee",label:"破窗 / 近战",key:"KeyF",button:7},
 {id:"fly",label:"切换飞行",key:"KeyV",button:11},
 {id:"heal",label:"使用急救包",key:"KeyH",button:4},
 {id:"grapple",label:"发射牵引绳",key:"KeyG",button:6},
 {id:"map",label:"查看城市地图",key:"KeyM",button:8},
 {id:"sprint",label:"按住疾跑",key:"ShiftLeft",button:10},
 {id:"bag",label:"背包 / 装备",key:"KeyB",button:3},
 {id:"pause",label:"暂停",key:"Start",button:9}
];
const PAD_BINDINGS_KEY="highwater.padBindings.v1";
const padBindings=Object.fromEntries(PAD_ACTIONS.map(a=>[a.id,a.button]));
try{
 const saved=JSON.parse(typeof localStorage==="undefined"?null:localStorage.getItem(PAD_BINDINGS_KEY));
 if(saved&&typeof saved==="object")for(const a of PAD_ACTIONS){
   const v=saved[a.id];
   if(Number.isInteger(v)&&v>=0&&v<=16)padBindings[a.id]=v;
 }
 // Migrate the old defaults where X toggled flight and R3 inspected the weapon.
 try{
   if(!localStorage.getItem("highwater.padBindings.v2")){
     if(padBindings.fly===2&&padBindings.inspect===11){padBindings.fly=11;padBindings.inspect=2;localStorage.setItem(PAD_BINDINGS_KEY,JSON.stringify(padBindings))}
     localStorage.setItem("highwater.padBindings.v2","1");
   }
 }catch{}
}catch{}
// Rebinding a button already in use swaps the two actions instead of leaving
// two actions on one button.
function setPadBinding(id,button){
 if(!Object.hasOwn(padBindings,id)||!Number.isInteger(button)||button<0||button>16)return false;
 for(const a of PAD_ACTIONS)if(a.id!==id&&padBindings[a.id]===button)padBindings[a.id]=padBindings[id];
 padBindings[id]=button;
 try{if(typeof localStorage!=="undefined")localStorage.setItem(PAD_BINDINGS_KEY,JSON.stringify(padBindings))}catch{}
 return true;
}
// Keyboard/mouse bindings translate physical input into the stable codes the
// simulation already uses, so gameplay logic never needs to change.
const KEY_ACTIONS=[
 {id:"forward",label:"前进",key:"KeyW",codes:["KeyW"],fixed:true},
 {id:"back",label:"后退",key:"KeyS",codes:["KeyS"],fixed:true},
 {id:"left",label:"左移",key:"KeyA",codes:["KeyA"],fixed:true},
 {id:"right",label:"右移",key:"KeyD",codes:["KeyD"],fixed:true},
 {id:"jump",label:"跳跃 / 翻越",key:"Space",codes:["Space"]},
 {id:"crouch",label:"下蹲 / 滑铲",key:"KeyC",codes:["KeyC","ControlLeft","ControlRight","KeyQ"]},
 {id:"interact",label:"交互 / 抓沿",key:"KeyE",codes:["KeyE"]},
 {id:"inspect",label:"武器检视",key:"KeyR",codes:["KeyR"]},
 {id:"melee",label:"破窗 / 近战",key:"KeyF",codes:["KeyF","Mouse0"]},
 {id:"fly",label:"切换飞行",key:"KeyV",codes:["KeyV"]},
 {id:"heal",label:"使用急救包",key:"KeyH",codes:["KeyH"]},
 {id:"grapple",label:"发射牵引绳",key:"KeyG",codes:["KeyG"]},
 {id:"map",label:"查看城市地图",key:"KeyM",codes:["KeyM"]},
 {id:"sprint",label:"按住疾跑",key:"ShiftLeft",codes:["ShiftLeft","ShiftRight"]},
 {id:"bag",label:"背包 / 装备",key:"KeyB",codes:["KeyB","KeyI"]},
 ...["Up","Down","Left","Right"].map((d,i)=>({id:"look"+d,label:["视角向上","视角向下","视角向左","视角向右"][i],key:"Arrow"+d,codes:["Arrow"+d],fixed:true})),
 {id:"shorten",label:"收绳 / 飞行加速",key:"KeyZ",codes:["KeyZ"]},
 {id:"lengthen",label:"放绳 / 飞行减速",key:"KeyX",codes:["KeyX"]},
 {id:"developer",label:"开发者面板",key:"F2",codes:["F2"]},
 {id:"pause",label:"暂停",key:"KeyP",codes:["KeyP","Escape"]}
];
const KEY_BINDINGS_KEY="highwater.keyBindings.v1";
const keyBindings=Object.fromEntries(KEY_ACTIONS.map(a=>[a.id,[...a.codes]]));
try{
 const saved=JSON.parse(typeof localStorage==="undefined"?null:localStorage.getItem(KEY_BINDINGS_KEY));
 if(saved&&typeof saved==="object")for(const a of KEY_ACTIONS){
   const v=saved[a.id];
   const norm=c=>c==="Mouse"?"Mouse0":c;
   if(Array.isArray(v)&&v.length>=1&&v.length<=4&&v.every(s=>typeof s==="string"&&/^\w{1,23}$/.test(s)))keyBindings[a.id]=v.map(norm);
 }
}catch{}
function setKeyBinding(id,code){
 if(!Object.hasOwn(keyBindings,id)||typeof code!=="string"||!/^\w{1,23}$/.test(code))return false;
 const old=keyBindings[id][0];
 for(const a of KEY_ACTIONS)if(a.id!==id)keyBindings[a.id]=keyBindings[a.id].map(c=>c===code?old:c).filter(Boolean);
 keyBindings[id]=[code];
 try{if(typeof localStorage!=="undefined")localStorage.setItem(KEY_BINDINGS_KEY,JSON.stringify(keyBindings))}catch{}
 return true;
}
function keyCode(code){
 for(const a of KEY_ACTIONS)if(keyBindings[a.id].includes(code))return a.key;
 return null;
}
function keyHeld(id,code){return !!keyBindings[id]?.includes(code)}
class PadInput {
  constructor(){this.previous=new Set()}
  update(device,run,playing,dt,look,toggle){
    run.pad={};
    const down=i=>device?.buttons[i]?.pressed;
    const buttons=new Set();
    for(const a of PAD_ACTIONS)if(a.id!=="pause"&&down(padBindings[a.id]))buttons.add(a.key);
    if(run.mode?.type==="rope"||run.flying){
      for(const [key,code] of [["KeyW","KeyZ"],["KeyS","KeyX"]])if(buttons.delete(key))buttons.add(code);
    }
    const pauseDown=!!down(padBindings.pause);
    if(pauseDown)buttons.add("Start");
    const old=this.previous;
    this.previous=buttons;
    if(!device)return;
    if(pauseDown&&!old.has("Start")){toggle();return}
    if(!playing)return;
    const [x=0,y=0,rx=0,ry=0]=device.axes;
    const radius=Math.hypot(x,y);
    const scale=radius>.12?Math.min(1,(radius-.12)/.88)/radius:0;
    run.pad={active:true,buttons,x:x*scale,y:y*scale};
    look(rx*dt*2.35,ry*dt*1.75);
    for(const key of buttons)if(!old.has(key)&&!run.keys[key])run.actionDown(key);
  }
}

// Per-run state. Loot belongs to a storey, security to its tenant.
class Survival extends Expedition {
 get climbing(){
   return (!this.r.mode&&!this.r.p.ground&&!!this.r.p.track)||["hang","pull","vault","ladder"].includes(this.r.mode?.type);
 }
 get runScale(){return this.boots?.effect==="speed"?1.18:1}
 constructor(r){
   super();this.r=r;this.items=new Map();this.alarm=null;this.debris=[];
   this.failed=new Set();this.tried=new Set();this.hp=100;this.packs=0;
   this.weapons=[];this.gear=null;this.shield=0;this.buffEnd=0;this.ropes=0;
   this.cooldown=0;this.hurt=0;this.attack=0;this.random=Math.random;
 }
 craft(parts){
   if(parts.length!==3||new Set(parts).size!==3||parts.some(a=>a.eagle||!this.weapons.includes(a)))return false;
   if(this.infinite){this.r.event("vault");return true}
   this.weapons=this.weapons.filter(a=>!parts.includes(a));
   if(parts.includes(this.gear))this.gear=this.weapons[0]||null;
   this.ropes++;this.r.event("vault");return true;
 }
 // Resolve the nearest visible target along the reticle, including breakable
 // partitions. A shot consumes the attack input even when it misses.
 shoot(){
   const r=this.r,p=r.p,g=this.gear;
   r.punch=false;
   if(this.attack||r.mode)return;
   this.attack=.24;p.hit=.2;
   const x=p.x,y=p.y+p.eye,z=p.z,c=Math.cos(p.pitch);
   const vx=c*Math.sin(p.yaw),vy=Math.sin(p.pitch),vz=-c*Math.cos(p.yaw);
   let length=g.reach,victim=null,barrier=null;
   const units=this.alarm?.units||[];
   for(const d of this.hunter?[...units,this.hunter]:units){
     if(!d.hp)continue;
     const dx=d.x-x,dy=d.y-y,dz=d.z-z;
     const along=dx*vx+dy*vy+dz*vz;
     if(along<0||along>length||Math.hypot(dx,dy,dz)>g.reach)continue;
     if(Math.hypot(dx-along*vx,dy-along*vy,dz-along*vz)>.46)continue;
     length=along;victim=d;
   }
   for(const o of r.w.around(x,z,g.reach)){
     if(o.open||o.hi<y-g.reach||o.lo>y+g.reach)continue;
     if(o.type==="slope"){
       for(let s=.08;s<length;s+=.08){
         const u=x+vx*s,v=z+vz*s;
         if(u<o.l||u>o.r||v<o.n||v>o.s)continue;
         if(Math.abs(y+vy*s-slopeY(o,u,v))<.1){length=s;barrier=o;break}
       }
       continue;
     }
     let enter=0,exit=length;
     for(const [a,b,l,h] of [[x,vx,o.l,o.r],[y,vy,o.lo,o.hi],[z,vz,o.n,o.s]]){
       if(Math.abs(b)<1e-7){if(a<l||a>h){exit=-1;break}continue}
       const t=(l-a)/b,u=(h-a)/b;enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u));
     }
     if(enter<=exit&&enter<length){barrier=o;length=enter}
   }
   this.shot={x:x+vx*length,y:y+vy*length,z:z+vz*length,time:r.time,hit:!!(victim||barrier)};
   if(barrier&&!barrier.frag&&barrier.type!=="glass"){
     const {x:u,y:v,z:w}=this.shot,b=barrier;
     const faces=[[u-b.l,-1,0,0],[b.r-u,1,0,0],[v-b.lo,0,-1,0],[b.hi-v,0,1,0],[w-b.n,0,0,-1],[b.s-w,0,0,1]];
     const [,nx,ny,nz]=faces.sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]))[0];
     const mark={x:u,y:v,z:w,nx,ny,nz,o:b,time:r.time};
     if(b.type==="slope"){
       const gradient=b.surface?0:b.rise/b.len;
       mark.y=slopeY(b,u,w);mark.nx=b.alongZ?0:-gradient;mark.nz=b.alongZ?-gradient:0;mark.ny=1;
     }
     (this.holes??=[]).push(mark);
   }
   if(barrier){if(barrier.type==="glass"||barrier.frag)r.smash(barrier)}
   else if(victim){this.wound(victim,g.power);if(victim.hp)r.say("命中守卫 · "+victim.hp)}
   r.event("eagle");
 }
 guardBodies(dt,x,y,z){
   const r=this.r,p=r.p;
   if(!this.alarm&&!this.hunter){this.contactTime=0;return}
   const group=(this.alarm?.units||[]).filter(d=>d.hp);
   if(this.hunter?.hp)group.push(this.hunter);
   const move=(d,dx,dz)=>{
     const u=d.x+dx,v=d.z+dz;
     if(p.y<d.y+.27&&p.y+1.78>d.y-.27&&Math.abs(u-p.x)<.93999&&Math.abs(v-p.z)<.78999)return false;
     if(r.w.around(u,v,.5).some(o=>!o.open&&(o.type==="slope"?
       Math.abs(slopeY(o,u,v)-d.y)<.32:o.lo<d.y+.26&&o.hi>d.y-.26)))return false;
     d.x=u;d.z=v;
     if(d===this.hunter){
       d.angle=Math.atan2(v-d.b.z,u-d.b.x);
       d.radius=Math.max(Math.abs(v-d.b.z),Math.abs(u-d.b.x));
     }
     return true;
   };
   for(const d of group){
     const age=r.time-d.hitAt;
     if(age<.23){
       const kick=dt*8*(1-age/.23);
       move(d,d.kx*kick,d.kz*kick);
     }
   }
   // Resolve overlapping hulls symmetrically, with a fallback against walls.
   for(let pass=0;pass<4;pass++)for(let i=0;i<group.length;i++){
     const a=group[i];
     for(let j=i+1;j<group.length;j++){
       const b=group[j],dx=1.24-Math.abs(a.x-b.x),dz=.94-Math.abs(a.z-b.z);
       if(dx<=0||dz<=0||Math.abs(a.y-b.y)>.55)continue;
       const u=dx<dz?(a.x<b.x?-dx:dx)*.5:0,v=dx<dz?0:(a.z<b.z?-dz:dz)*.5;
       const moved=move(a,u,v);
       if(!move(b,moved?-u:-2*u,moved?-v:-2*v)&&moved)move(a,u,v);
     }
   }
   let close=false;
   const height=p.eye<1.1?.94:1.78;
   for(const d of group){
     const dx=p.x-d.x,dz=p.z-d.z;
     if(p.y>d.y+.27||p.y+height<d.y-.27)continue;
     if(Math.abs(dx)<1.08&&Math.abs(dz)<.93&&this.visible(p,d,d.y))close=true;
     if(Math.abs(dx)>=.94||Math.abs(dz)>=.79)continue;
     if(y>=d.y+.26||y+height<=d.y-.26){
       p.y=y;p.vy=0;
     }else if(Math.abs(x-d.x)>=.94){p.x=x;p.vx=0}
     else if(Math.abs(z-d.z)>=.79){p.z=z;p.vz=0}
     else{
       const u=.94-Math.abs(dx),v=.79-Math.abs(dz);
       if(!move(d,u<v?-Math.sign(dx||1)*u:0,u<v?0:-Math.sign(dz||1)*v)){
         p.x=x;p.z=z;p.vx=p.vz=0;
       }
     }
   }
   this.contactTime=close&&!this.climbing&&!this.invincible?(this.contactTime||0)+dt:0;
   if(this.contactTime>=.25-1e-8){
     this.contactTime-=.25;this.damage(2,"守卫接触");
   }
 }
 wound(d,power){
   if(!d.hp)return;
   d.maxHp??=d.hp;
   d.hitAt=this.r.time;d.charge=null;d.beam=null;
   d.shot=Math.max(d.shot||0,this.r.time+.38);
   d.frozen=Math.max(d.frozen||0,this.r.time+.23);
   this.r.event("step");
   const p=this.r.p,len=dist(d,p)||1;
   d.kx=(d.x-p.x)/len;d.kz=(d.z-p.z)/len;
   d.hp=Math.max(0,d.hp-power);
   if(!d.hp){
     (this.flashes??=[]).push({...d,hp:1});
     const coins=this.roll(3,8);this.money+=coins;this.r.say("守卫离线 +"+coins+" 金币")}
 }
 hit(d){
   const r=this.r,g=this.gear;
   const strike=!g&&(r.p.slide>0||!r.p.ground&&r.p.vy<0||this.dodgeUntil>r.time);
   this.attack=.32;r.p.hit=.28;r.punch=false;
   if(strike){d.charge=null;d.frozen=r.time+.6;this.dodgeUntil=0}
   this.wound(d,g?.power||(strike?3:1));
   if(d.hp)r.say("命中守卫 · "+d.hp);
   if(g?.effect==="drain")this.hp=Math.min(100,this.hp+6);
   if(g?.effect==="frost")d.frozen=r.time+3;
   for(const o of this.alarm?.units||[])if(o!==d&&Math.hypot(dist(d,o),d.y-o.y)<5){
     if(g?.effect==="arc"){this.wound(o,2);o.beam={x:d.x,y:d.y,z:d.z,until:r.time+.2,arc:true}}
     if(g?.effect==="pulse")o.frozen=r.time+1.3;
   }
   r.event("glassHit");
 }
 // Lock the shot in world space. The telegraph never follows the player
 // during wind-up, and cover is checked both at aim and on discharge.
 aimShot(d){
   const r=this.r,p=r.p,y=p.y+(p.eye<1?.62:1.22);
   if(!this.visible(d,p,y))return false;
   d.charge={x:p.x,y,z:p.z,at:r.time+Math.max(.64,.94-d.f*.004)};
   // Scale the entire firing cycle, preserving the visible telegraph.
   d.shot=r.time+(d.charge.at-r.time+1.68)/GUARD_FIRE_RATE;return true;
 }
 fireShot(d){
   const r=this.r,p=r.p,t=r.time,q=d.charge;
   if(!q)return false;
   if(d.frozen>t){d.charge=null;return false}
   if(t<q.at)return true;
   d.charge=null;
   if(!this.visible(d,q,q.y))return false;
   d.beam={...q,until:t+.13};
   const dx=q.x-d.x,dz=q.z-d.z;
   const a=clamp(((p.x-d.x)*dx+(p.z-d.z)*dz)/(dx*dx+dz*dz||1),0,1);
   const height=mix(d.y,q.y,a)-p.y;
   const gap=Math.hypot(p.x-d.x-dx*a,p.z-d.z-dz*a);
   if(gap<.4&&height>.04&&height<(p.eye<1.06?.94:1.78))this.laser(d);
   else if(gap<4){this.dodgeUntil=t+1.15;if(!this.gear)r.say("闪避成功 · 徒手反击 ×3")}
   return false;
 }
 laser(d){
   if(this.invincible||this.climbing)return;
   this.damage(Math.round((14+(this.alarm?.tier||0))*(1-(this.armor?.protect||0)/100)),"守卫脉冲");
   if(d&&this.armor?.effect==="reflect")this.wound(d,2);
 }
 // One shared pool. Adding charge extends its lifetime without resetting the current tick.
 get shieldCharge(){return Math.max(0,this.buffEnd-this.r.time)}
 get temporaryShield(){return Math.max(0,Math.ceil(this.shieldCharge-1e-8))}
 get totalShield(){return this.shield+this.temporaryShield}
 damage(n,reason){
   if(this.invincible||n<=0||!this.hp)return;
   const bonus=Math.min(this.temporaryShield,n);
   if(bonus)this.buffEnd-=bonus;
   const base=Math.min(this.shield,n-bonus),absorbed=bonus+base;
   if(!this.infinite)this.shield-=base;
   if(absorbed)this.r.event("vault");
   n=Math.min(n-absorbed,this.hp);
   if(!n){this.r.say("护盾吸收 "+absorbed+" 点伤害");return}
   this.damageInfo={amount:n,reason,at:this.r.time};
   this.hp-=n;this.hurt=.48;
   this.r.event(reason==="地面漏电"?"shock":"hurt");this.r.say(reason+"  −"+n);
   if(!this.hp){this.r.end="dead";this.reason=reason}
 }
 heal(){
   if(!this.packs&&!this.infinite){this.r.say("未持有急救包");this.r.event("healEmpty");return}
   if(this.hp===100){this.r.say("生命值已满");this.r.event("healFull");return}
   this.hp=Math.min(100,this.hp+50);if(!this.infinite)this.packs--;this.r.say("已包扎");this.r.event("step");this.r.event("heal");
 }
 landing(drop,duck){
   const r=this.r,p=r.p;
   if(drop<=15+1e-6)return;
   if(r.w.pits.some(a=>Math.abs(p.x-a.x)<=2.45&&Math.abs(p.z-a.z)<=2.6&&Math.abs(a.y-p.y)<.4)){
     r.say("沙坑缓冲");return;
   }
   if(drop<=50+1e-6)this.damage(Math.max(1,Math.round((drop-15)/35*(duck?50:90))),duck?"翻滚缓冲":"高处坠落");
   else this.damage(100+this.totalShield,"高处坠落");
 }
 collapse(o,x,y,z){
   if(o.kind==="service"||this.tried.has(o))return;
   this.tried.add(o);
   // Reserve the alternative for every floor spanned by this flight or shaft.
   if(o.stair&&(!o.backup||o.backup.broken))return;
   if(o.kind==="shaft"&&(o.backups.length!==(o.y-o.base)/4||o.backups.some(s=>s.broken)))return;
   if(this.random()>=.08)return;
   const r=this.r;
   this.failed.add(o);o.broken=true;
   const dynamic=r.event("fracture",o);
   r.say(o.stair?"楼梯断裂 · 改走电梯井":o.kind==="shaft"?"井梯断裂 · 改走楼梯":"吊塔梯已断裂");
   if(r.mode?.type==="ladder"){r.mode=null;r.p.vy=-1}
   if(dynamic)return;
   for(let j=-2;j<=2;j++){
     const d={x:x+j*.17,y:y+.12,z,vx:j*1.1,vy:1.6+Math.random(),vz:Math.random()*3-1.5,age:0};
     this.debris.push(d);
   }
 }
 repair(o){
   o.broken=false;this.failed.delete(o);this.r.event("repair",o);
 }
 rubble(dt){
   const r=this.r,p=r.p;

   for(let j=this.debris.length-1;j>=0;j--){
     const d=this.debris[j];
     if((d.age+=dt)>4.5){this.debris.splice(j,1);continue}
     d.vy-=21*dt;
     const nearby=r.w.around(d.x,d.z,.48);
     for(const a of ["x","z","y"]){
       const v="v"+a,old=d[a];d[a]+=d[v]*dt;
       for(const o of nearby){
         if(o.open||d.x+.15<o.l||d.x-.15>o.r||d.z+.13<o.n||d.z-.13>o.s)continue;
         const top=o.type==="slope"?slopeY(o,d.x,d.z):o.hi;
         if(d.y-.09>=top||d.y+.09<o.lo)continue;
         if(a==="y"&&old-.09>=top-.01){d.y=top+.09;d.vx*=.73;d.vz*=.73}
         else if(o.type!=="slope")d[a]=old;else continue;
         d[v]*=-.25;break;
       }
     }
     if(d.y<.09){d.y=.09;d.vy*=-.23;d.vx*=.8;d.vz*=.8}
     if(d.y+.09>p.y&&d.y<p.y+1.7&&dist(d,p)<.48){
       d.vx=(d.x-p.x)*8;d.vz=(d.z-p.z)*8;
     }
   }
 }
 // Build just the next storey transfer, then reacquire the runner.
 transfer(d,b,goal){
   const low=Math.min(d.f,goal),h=4*low,up=d.f===low;
   let points;
   if(b.service.has(low)){
     const a=b.service.get(low),x=a.x-b.x,z=a.z-b.z;
     points=[[x,0,0],[x,0,z],[x,4,z],[x,4,0]];
   }else if(b.shaft[low]){
     points=[[6.1,0,0],[6.1,0,-3.8],[9,0,-3.8],[9,4,-3.8],[6.1,4,-3.8],[6.1,4,0]];
   }else if(b.stairs[low]){
     points=[[-7.5,0,0],[-7.5,0,-4.7],[-6.4,0,-4.7],[-2.4,2,-4.7],[-1.45,2,-4.7],
       [-1.45,2,-2.9],[-2.4,2,-2.9],[-6.4,4,-2.9],[-7.5,4,-2.9],[-7.5,4,0]];
   }else{
     const hall=b.atria.find(a=>low===a.f||low===a.f+1);
     if(!hall)return;
     const x=hall.dir*9.85;
     points=[[x,0,0],[x,0,3.44],[x,4,3.44],[x,4,0]];
   }
   d.route=(up?points:points.reverse()).map(([x,y,z])=>({x:b.x+x,y:h+y+1.47,z:b.z+z}));
   d.goal=goal;
 }
 chaseScale(f){return f<29?1:Math.min(2.2,1.55+(f-29)*.021)}
 // Assign the nearest available guard to each interception sector.
 flank(alarm,p,t,f){
   if(t<(alarm.replan||0))return;
   alarm.replan=t+.48+.16*Math.sin(t*2.3);
   const speed=Math.hypot(p.vx,p.vz),ahead=Math.min(3.6,1.65+speed*.24);
   const angle=Math.atan2(Math.sin(p.yaw)+p.vx*.17,-Math.cos(p.yaw)+p.vz*.17);
   const available=alarm.units.filter(d=>d.hp&&!d.route&&d.f===f&&!(d.frozen>t));
   for(const d of available)d.target=null;
   const side=Math.sin(t*.73+alarm.b.index)>0?1:-1;
   const spread=[0,1.65*side,-1.65*side,Math.PI,.84*side,-.84*side,2.5*side];
   for(let i=0;i<spread.length&&available.length;i++){
     const theta=angle+spread[i]+.18*Math.sin(t*1.4+i);
     const radius=i===0?ahead:i===3?1.4:2.1+.4*Math.cos(t+i);
     for(const turn of [0,.43,-.43]){
       const goal={x:p.x+Math.sin(theta+turn)*radius,z:p.z+Math.cos(theta+turn)*radius};
       if(Math.abs(goal.x-alarm.b.x)>10.25||Math.abs(goal.z-alarm.b.z)>10.25)continue;
       const y=f*4+1.55;
       if(this.r.w.around(goal.x,goal.z,.48).some(o=>!o.open&&o.lo<y+.25&&o.hi>y-.25))continue;
       available.sort((a,b)=>dist(a,goal)-dist(b,goal));
       const j=available.findIndex(d=>this.visible(d,goal,y));
       if(j<0)continue;
       available.splice(j,1)[0].target=goal;break;
     }
   }
 }
 pursue(d,b,f,dt){
   if(!d.route&&d.f!==f)this.transfer(d,b,d.f+Math.sign(f-d.f));
   if(!d.route)return d.f!==f;
   const q=d.route[0],len=Math.hypot(q.x-d.x,q.y-d.y,q.z-d.z);
   const t=Math.min(1,dt*d.speed*this.chaseScale(Math.max(f,d.f))/Math.max(.001,len));
   for(const k of ["x","y","z"])d[k]=mix(d[k],q[k],t);
   if(t===1){
     d.route.shift();
     if(!d.route.length){
       d.f=d.goal;d.route=null;d.shot=Math.max(d.shot,this.r.time+.48);
     }
   }
   return true;
 }
 // Exterior sentries need clearance for their propellers as well as the hull.
 exteriorClear(b,x,y,z){
   if(y<.48||Math.max(Math.abs(x-b.x),Math.abs(z-b.z))<12.73)return false;
   for(const o of this.r.w.around(x,z,.8)){
     if(o.open||o.hi<y-.39||o.lo>y+.39)continue;
     return false;
   }
   for(const a of b.wings){
     if(y<a.y-.72||y>a.y+4.4)continue;
     const u=(a.side%2?x-b.x:z-b.z)-a.shift,v=(a.side%2?z-b.z:x-b.x)*(a.side<2?1:-1);
     if(Math.abs(u)<a.span+.82&&v>10.2&&v<11.9+a.depth)return false;
   }
   return true;
 }
 sentryPoint(b,angle,radius){
   const u=Math.cos(angle),v=Math.sin(angle),d=radius/Math.max(Math.abs(u),Math.abs(v));
   return {x:b.x+u*d,z:b.z+v*d};
 }
 spawnSentry(b,patrol,p,core){
   const aim=Math.atan2(p.z-b.z,p.x-b.x);
   for(const radius of [13.35,15.35,17.35,20.35])for(let i=0;i<24;i++){
     const angle=aim+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
     const q=this.sentryPoint(b,angle,radius);
     if(this.exteriorClear(b,q.x,patrol.y,q.z))return {...patrol,...q,b,core,angle,radius};
   }
   return null;
 }
 tick(dt){
   const r=this.r,p=r.p,t=r.time;
   this.hurt=Math.max(0,this.hurt-dt);this.attack=Math.max(0,this.attack-dt);
   if(this.debris.length)this.rubble(dt);
   if(r.flying){this.room=null;this.alarm=null;this.trial=null;this.hunter=null;return}
   if(!this.b||Math.abs(this.b.x-p.x)>15||Math.abs(this.b.z-p.z)>15){
     if(!this.b||t>=this.nextQuery){this.b=r.w.nearest(p.x,p.z);this.nextQuery=t+.12}
   }
   const b=this.b,f=Math.floor((p.y+.06)/4);
   const u=p.x-b.x,v=p.z-b.z;
   const inside=Math.max(Math.abs(u),Math.abs(v))<10.85;
   const inBay=!inside&&Math.max(Math.abs(u),Math.abs(v))<26&&b.wings.some(a=>{
     if(a.f!==f)return false;
     const t=((a.side%2?u:v)-a.shift)/a.span,d=(a.side%2?v:u)*(a.side<2?1:-1);
     return Math.abs(t)<=1&&d>=10.85&&d<11+a.curve(t);
   });
   const room=this.room=inside||inBay?this.floor(b,f):null;
   if(this.trial){
     const seconds=Math.ceil(this.trial.until-t);
     if(seconds<=10&&seconds>0&&this.trial.tick!==seconds){this.trial.tick=seconds;r.event("tick")}
     if(p.y>=this.trial.y-.04){this.trial=null;this.money+=24;r.say("限时突围完成 · +24 金币")}
     else if(t>=this.trial.until){if(this.invincible)this.trial=null;else this.damage(100+this.totalShield,"限时突围失败");return}
   }
   if(room){
     if(room.trial&&!this.trial&&!this.alarm?.locked&&
        (r.rule==="escape"||r.rule==="free")&&!r.flying){
       room.trial=false;this.trial={core:room.core,y:room.y+8,until:t+28};
       r.say("限时突围 · 28 秒内上升 8 米");r.event("alarm");
     }
     if(room.live&&!this.climbing&&this.boots?.effect!=="insulated"&&p.ground&&
        p.y-room.y<.38&&t>=this.nextShock&&!this.insulated(room,p)&&r.mode?.type!=="lift"){
       this.nextShock=t+1.05;this.damage(4+room.tier,"地面漏电");if(r.end)return;
     }
     // A floor lockdown takes precedence over normal pursuit/cooldown.
     // Latch an airborne scan, but only close the gates on a safe landing.
     const lock=room.lock&&!this.trial;
     if(room.secure&&!room.cleared&&!this.alarm?.locked&&
        (lock||(!room.lock&&t>this.cooldown&&!this.alarm))){
       const s=this.sweep(room),x=p.x-b.x,z=p.z-b.z;
       const detected=p.y-room.y<1.85&&((room.tier>=2&&Math.abs(z+3.8)<2.5)||
         (Math.abs(z-s)<.19&&Math.abs(x)<6.8&&p.y-room.y<.38)||(Math.hypot(x-s,z)<1.28&&p.eye>1));
       if(lock&&(detected||inside&&Math.abs(z)<5.55))room.tripped=true;
       if(lock?room.tripped&&inside&&p.ground&&p.y-room.y<.32&&!r.mode:detected){
         const levels=[f-1,f+1].filter(i=>i>=0&&i<b.floors);
         const tier=room.tier;
         this.alarm={b,f,room,tier,core:room.core,locked:lock,until:lock?Infinity:t+25+4*tier,units:Array.from({length:4+Math.min(tier,3)},(_,j)=>{
           const level=levels[j%levels.length];
           return {x:b.x+[-5,5,2.6,-2.6,-6.6,6.6,.75][j],y:level*4+1.55,z:b.z+.48,
             f:level,hp:(3+tier)*1.5,shot:t+1.6+j*.32,speed:5.7+j*.43+tier*.32,phase:j*1.57,
             outside:tier>=2&&!room.lock&&j===4};
         })};
         const patrol=this.alarm.units.find(d=>d.outside);
         if(patrol){
           this.alarm.units=this.alarm.units.filter(d=>!d.outside);
           if(!this.hunter)this.hunter=this.spawnSentry(b,patrol,p,room.core);
         }
         if(this.alarm.locked){
           this.hunter=null;
           this.alarm.units.forEach((d,j)=>{
             d.f=f;d.x=b.x+(j%2?1:-1)*(2+Math.floor(j/2)*1.8);d.y=f*4+1.5
           });
         }else this.alarm.until=t+25+4*tier;
         r.event("alarm");r.say(lock?"出口封锁 · 击毁全部守卫":"警报 · 邻层守卫已启动");
       }
     }
   }
   if(r.punch&&this.gear?.eagle)this.shoot();
   const drone=this.hunter;
   if(drone){
     if(!drone.hp||drone.b!==b&&dist(drone.b,p)>36)this.hunter=null;
     else if(drone.frozen>t||t-drone.hitAt<.23){
       drone.charge=null;
       if(r.punch&&!this.attack&&Math.hypot(dist(p,drone),drone.y-p.y-1.4)<(this.gear?.reach||1.95))this.hit(drone);
     }else{
       // Track around the facade rather than teleporting between opposite windows.
       const chase=this.chaseScale(Math.max(f,drone.f));
       const aim=Math.atan2(p.z-drone.b.z,p.x-drone.b.x);
       const delta=aim-drone.angle;
       if(!drone.charge){
         const angle=drone.angle+clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*1.4*chase,dt*1.4*chase);
         const y=drone.y+clamp(p.y+1.36-drone.y,-dt*9*chase,dt*9*chase);
         const radius=drone.radius??13.35;
         const tryMove=(theta,height,R)=>{
           const q=this.sentryPoint(drone.b,theta,R);
           if(!this.exteriorClear(drone.b,q.x,height,q.z))return false;
           Object.assign(drone,q,{angle:theta,y:height,radius:R,f:Math.floor(height/4)});
           return true;
         };
         // Slide along a blocked corner or climb away from a projecting slab.
         if(!tryMove(angle,y,Math.max(13.35,radius-dt*5))&&!tryMove(angle,y,radius)){
           if(radius<21&&tryMove(drone.angle,drone.y,radius+dt*7))drone.charge=null;
           else if(!tryMove(angle,drone.y,radius))tryMove(drone.angle,y,radius);
         }
       }
       const gap=Math.hypot(dist(drone,p),drone.y-p.y-1.36);
       this.fireShot(drone);if(r.end)return;
       if(gap<12&&Math.abs(drone.y-p.y-1.36)<1.2&&t>drone.shot&&!this.aimShot(drone))drone.shot=t+.22;
       if(r.punch&&!this.attack&&gap<(this.gear?.reach||1.95)&&this.visible(drone,p,drone.y))this.hit(drone);
     }
   }
   const alarm=this.alarm;
   if(!alarm)return;
   if(t>alarm.until||!alarm.units.some(d=>d.hp)){
     if(!alarm.units.some(d=>d.hp)){
       alarm.room.cleared=true;
       if(alarm.locked){r.say("守卫清除 · 出口已开放");r.event("gate")}
     }
     this.alarm=null;this.cooldown=t+9;return
   }
   if(inside&&alarm.b===b)this.flank(alarm,p,t,f);
   for(const d of alarm.units){
     if(!d.hp)continue;
     const charging=this.fireShot(d);if(r.end)return;
     if(d.frozen>t||charging||t-d.hitAt<.23){
       if(r.punch&&!this.attack&&Math.abs(p.y+1.4-d.y)<1.7&&dist(d,p)<(this.gear?.reach||1.95)&&this.visible(p,d,d.y))this.hit(d);
       continue;
     }
     if(alarm.b!==b||!inside||!room)continue;
     if(this.pursue(d,b,f,dt))continue;
     const speed=3.8*this.chaseScale(f);
     const goal=d.target||p;
     const dx=goal.x-d.x,dz=goal.z-d.z,len=Math.hypot(dx,dz)||.01;
     const next=Math.min(speed*dt,Math.max(0,len-(d.target ? .05 : 1.34)));
     const nx=d.x+dx/len*next,nz=d.z+dz/len*next;
     if(next&&!r.w.around(nx,nz,.34).some(o=>!o.open&&o.type!=="slope"&&o.lo<d.y+.21&&o.hi>d.y-.21)){
       d.x=nx;d.z=nz;
     }
     d.y=f*4+1.56+.18*Math.cos(3*t+d.phase);
     const range=dist(d,p);
     if(range<(f>=29?12:9)&&t>=d.shot&&t>=(alarm.nextShot||0)){
       if(this.aimShot(d))alarm.nextShot=t+Math.max(.98,1.4-alarm.tier*.1)/GUARD_FIRE_RATE;
       else d.shot=t+.2;
     }
     if(r.punch&&!this.attack&&range<(this.gear?.reach||1.95)&&this.visible(p,d,d.y)){
       this.hit(d);
     }
   }
 }
 sweep(room){return 5.7*Math.sin(this.r.time*1.55+room.f)}
}
