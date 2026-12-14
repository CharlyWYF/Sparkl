"use strict";
const seaAt=(t,target)=>-8+86.8*t+(target-80)*t*t;
class Run {
  constructor(world,event=()=>{}){
    this.w=world;this.event=event;this.keys={};this.reset();
  }
  reset(spawn,rule="escape"){
    const w=this.w;
    w.districts3d.museum.progress=0;w.districts3d.museum.lift.y=8.12;
    this.rule=rule;this.gates=[];this.gate=0;
    if(rule==="relay"){
      spawn=w.at(-5,5);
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
    Object.assign(this,{keys:{},pad:{},broken:[],overtime:false,flying:rule==="flight",flySpeed:15,finishTime:0,time:0,wet:0,water:-8,end:"",mode:null,jump:0,use:false,
      punch:false,near:null,glass:null,best:0,travel:0,action:"",toast:"",toastTime:0,stun:0,seen:new Set(),catchLock:0});
    this.scan();
  }
  continueEscape(){
    if(this.rule!=="escape"||this.end!=="win")return false;
    this.finishTime=this.time;this.overtime=true;this.end="";this.keys={};
    this.jump=0;this.use=this.punch=false;
    return true;
  }
  toggleFlight(){
    if(this.mode?.type==="lift")return;
    if(!this.overtime&&!["flight","free"].includes(this.rule)){
      this.say("自由探索或逃生成功后可飞行");return;
    }
    const p=this.p;
    if(this.flying&&this.w.around(p.x,p.z,.31).some(o=>{
      if(o.open)return false;
      if(o.type==="slope"){
        const y=slopeY(o,p.x,p.z);
        return y>p.y+.25&&y<p.y+1.82;
      }
      return o.hi>p.y+.25&&o.lo<p.y+1.8;
    })){this.say("请移到空旷处再退出飞行");return}
    this.flying=!this.flying;
    this.mode=this.near=this.glass=null;
    this.use=this.punch=false;this.jump=this.stun=0;
    Object.assign(p,{vx:0,vy:0,vz:0,slide:0,wall:0,ground:false,land:0,roll:0,eye:1.61,coyote:0});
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
    p.x=clamp(p.x+p.vx*dt,-LIMIT,LIMIT);p.z=clamp(p.z+p.vz*dt,-LIMIT,LIMIT);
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
    if(k==="KeyV"){this.toggleFlight();return}
    if(this.flying)return;
    if(k==="Space")this.jump=.2;
    if(k==="KeyE")this.use=true;
    if(k==="KeyF"||k==="Mouse")this.punch=true;
    if(["KeyC","ControlLeft","ControlRight"].includes(k)){
      const p=this.p,s=Math.hypot(p.vx,p.vz);
      if(p.ground&&s>4&&!p.slide){
        p.slide=.83;p.vx*=1.32;p.vz*=1.32;this.event("slide");
      }
    }
  }
  say(t){this.toast=t;this.toastTime=1.35}
  smash(g){
    if(g.broken)return;
    g.broken=true;this.broken.push(g);this.p.hit=.28;this.event("glass",g);this.say("破窗");
  }
  scan(){
    const p=this.p,w=this.w;
    this.near=this.glass=null;
    for(const l of w.lines)for(const s of ["a","b"]){
      const a=l[s],b=l[s==="a"?"b":"a"];
      if(Math.abs(p.y-a.y)<1.8&&dist(p,a)<2.6)this.near={type:"line",a,b,path:s==="a"?l.path:l.path.slice().reverse(),length:l.length};
    }
    for(const a of w.ladders)if(dist(p,a)<(a.kind==="shaft"?2.05:1.68)&&p.y<a.y-.1&&p.y>=(a.base||0)-.2)this.near={type:"ladder",a};
    for(const a of w.pads)if(dist(p,a)<1.9&&Math.abs(p.y-a.y)<.6)this.near={type:"pad",a};
    for(const a of w.drops)if(dist(p,a)<1.9&&Math.abs(p.y-a.y)<.6)this.near={type:"drop",a};
    if(this.catchLock<=0)for(const a of w.districts3d.grips){
      const across=a.axis?p.x-a.x:p.z-a.z,along=a.axis?p.z-a.z:p.x-a.x;
      if(Math.abs(across)<1.46&&Math.abs(along)<2.45&&a.y-p.y<3.42&&a.y-p.y>.42){
        this.near={type:"swing",a};break;
      }
    }
    const vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw);
    if(Math.abs(p.x+104)<10){
      const m=w.districts3d.museum;
      if(p.y>=7.95&&p.y<9.32)for(const a of m.works){
        const dx=a.x-p.x,dz=a.z-p.z;
        if(Math.abs(dx)<3.94&&Math.abs(dz)<3.75&&vx*dx+vz*dz>.43*Math.hypot(dx,dz))
          this.near={type:"art",a};
      }
      if(Math.abs(p.y-m.lift.y)<.21&&dist(p,m.lift)<1.64)this.near={type:"lift",a:m.lift};
    }
    for(const o of w.around(p.x,p.z,2.35)){
      if(o.type==="door"&&Math.abs(o.y-p.y-1.3)<1.2&&Math.abs(o.z-p.z)<2.15&&Math.abs(o.x-p.x)<1.42&&(o.z-p.z)*vz>0){this.near={type:"door",a:o};continue}
      if(o.type!=="glass"||o.lo>p.y+1.65||o.hi<p.y+.35)continue;
      const dx=clamp(p.x,o.l,o.r)-p.x,dz=clamp(p.z,o.n,o.s)-p.z;
      if(Math.hypot(dx,dz)<2.35&&vx*dx+vz*dz>.32*Math.hypot(dx,dz))this.glass=o;
    }
  }
  gripPoint(o,nx,nz,x,z){
    const top=o.hi,px=nx?(nx>0?o.r:o.l):clamp(x,o.l+.13,o.r-.13);
    const pz=nz?(nz>0?o.s:o.n):clamp(z,o.n+.13,o.s-.13);
    const to={x:px-nx*.44,y:top,z:pz-nz*.44};
    const hand={x:px+nx*.345,y:top-1.59,z:pz+nz*.345};
    const blocked=(p,height)=>this.w.around(p.x,p.z,.29).some(a=>a!==o&&!a.open&&a.type!=="slope"&&a.lo<p.y+height&&a.hi>p.y+.015);
    const covered=blocked(to,1.8);
    if(covered&&!o.traverse||blocked(hand,1.7))return null;
    return {to,hand,covered};
  }
  grab(){
    const p=this.p,vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw);
    if(this.catchLock>0||p.slide>0||p.vy< -13)return false;
    let best=Infinity,found=null;
    for(const o of this.w.around(p.x,p.z,1.06)){
      const rise=o.hi-p.y;
      if(o.open||o.type==="slope"||o.type==="door"||o.type==="glass"||o.baseRamp||rise<1.58||rise>2.55)continue;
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
  special(dt){
    const p=this.p,m=this.mode,k=this.input();
    if(m.type==="lift"){
      m.t=Math.min(1,m.t+dt/2.45);
      p.y=m.a.y=mix(m.from,m.to,m.t*m.t*(3-2*m.t));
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
      const pump=(k.KeyW?1:0)-(k.KeyS?1:0);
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
      p.x=mix(m.start.x,a.x+(a.axis?0:along),t);
      p.z=mix(m.start.z,a.z+(a.axis?along:0),t);
      p.y=mix(m.start.y,a.y+1.04-L*cos,t);
      p.vx=p.vy=p.vz=0;p.ground=false;
      this.action=a.kind==="light"?"吊灯摆荡":"横杆摆荡";
      if(this.jump>0||this.use){
        const leap=this.jump>0;
        const launch=(L*m.omega*cos+(leap?3.1:0))*m.direction;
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
      if(this.use||this.jump>0){
        if(m.a.kind==="shaft"&&this.use){
          const y=clamp(4*Math.round(p.y/4),0,m.a.y);
          this.mode={type:"vault",from:{...p},to:{x:m.a.x-2.5,y,z:p.z},t:0,d:.43};
        }else{
          this.mode=null;
          if(m.a.kind==="shaft")p.vx=-5;else p.vz=4;
          p.vy=5;
        }
        this.jump=0;return;
      }
      const vy=k.KeyS?-4:6;
      p.y=Math.max(m.a.base||0,p.y+vy*dt);
      if(vy<0&&p.y===(m.a.base||0))this.mode=null;
      if(p.y>=m.a.y){
        const crane=m.a.kind==="crane";
        this.mode={type:"vault",from:{...p},to:{x:p.x-(crane?2.4:2.64),y:m.a.y,z:p.z-(crane?1.34:0)},t:0,d:.4};
      }
      this.action="攀爬";p.bob+=dt*10;
      return;
    }
    m.t=Math.min(1,m.t+dt/m.d);
    const t=m.t,a=m.from,b=m.to;
    p.x=mix(a.x,b.x,t);p.z=mix(a.z,b.z,t);
    p.y=m.type==="drop"?mix(a.y,b.y,t*t)+3*t*(1-t):mix(a.y,b.y,t)+(m.type==="line"?.24:m.type==="pad"?3.8:.45)*4*t*(1-t);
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
  step(dt){
    if(this.end)return;
    const p=this.p,k=this.input();
    const x0=p.x,z0=p.z;
    this.time+=dt;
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
    const n=this.near;
    if(this.flying)this.fly(dt);
    else if(this.mode)this.special(dt);
    else if((this.use&&(!n||n.type==="swing")||k.Space&&k.KeyW&&!n)&&this.grab()){this.action="抓沿"}
    else if(n&&(this.use||(!["line","swing","ladder","door","art","lift"].includes(n.type)&&this.jump>0))){
      const a=n.a;
      const museum=this.w.districts3d.museum;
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
      if(n.type==="ladder")this.mode={...n,startX:p.x,startZ:p.z,align:0};
      if(n.type==="swing"){
        const offset=a.axis?a.z-p.z:a.x-p.x;
        const direction=Math.sign(Math.abs(offset)>.4?offset:a.axis?-Math.cos(p.yaw):Math.sin(p.yaw))||1;
        this.mode={...n,start:{...p},direction,attach:0,angle:-Math.asin(Math.abs(offset)/3.05),omega:1.86+Math.min(.8,Math.hypot(p.vx,p.vz)*.1)};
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
    this.travel+=Math.hypot(p.x-x0,p.z-z0);
    this.best=Math.max(this.best,p.y);
    this.jump=Math.max(0,this.jump-dt);this.use=this.punch=false;
    const wet=p.y<=this.water;
    if(wet&&!this.wet)this.event("splash");
    this.wet=wet?this.wet+dt:0;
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
    else if(!this.overtime&&p.y>=this.w.target-1e-6)this.end="win";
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
    const overlaps=(o,x=p.x,z=p.z)=>!o.open&&(!o.baseRamp||Math.abs(p.y-slopeY(o.baseRamp,x,z))<1.32)&&x+R>o.l+eps&&x-R<o.r-eps&&z+R>o.n+eps&&z-R<o.s-eps;
    p.slide=Math.max(0,p.slide-dt);p.wallLock=Math.max(0,p.wallLock-dt);
    const crouch=p.slide>0||duck||here.some(o=>o.type!=="slope"&&overlaps(o)&&o.lo>=p.y+.95&&o.lo<p.y+1.79);
    const H=crouch?.94:1.78;
    p.eye=mix(p.eye,crouch?.74:1.61,1-Math.exp(-15*dt));
    this.stun=Math.max(0,this.stun-dt);
    const speed=this.stun?1:crouch?3:(run||k.analog)?9.6:5.8;
    const approach=(v,t,inc)=>v+clamp(t-v,-inc,inc);
    const ac=dt*(p.ground?36:f||s?13:3.5);
    if(!p.slide){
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
    for(const o of here){
      if(o.open||o.baseRamp||o.type==="door"||o.type==="slope"||o.lo>p.y+H-.05||o.hi<p.y+.36)continue;
      const ax=p.x-clamp(p.x,o.l,o.r),az=p.z-clamp(p.z,o.n,o.s),d=Math.hypot(ax,az);
      if(!d)continue;
      const nx=ax/d,nz=az/d,into=-nx*dx-nz*dz;
      if(o.type==="glass"&&run&&v>6&&into>.55&&d<.65){this.smash(o);continue}
      if((this.jump>0||k.Space&&!p.ground&&p.vy<2)&&into>.55&&d<1.04&&o.hi-p.y<=2.45&&o.hi-p.y>.42){
        const to={x:clamp(p.x-nx*(d+.18),o.l,o.r),z:clamp(p.z-nz*(d+.18),o.n,o.s),y:o.hi};
        if(!w.around(to.x,to.z).some(a=>a.type!=="slope"&&a.lo<to.y+1.8&&a.hi>to.y+.01&&overlaps(a,to.x,to.z))){
          this.mode={type:"vault",from:{...p},to,t:0,d:.22+.1*(o.hi-p.y)};
          this.jump=0;this.event("vault");return;
        }
      }
      if(!p.ground&&run&&f>0&&p.wallLock===0&&p.wallTime<1.32&&d<.7&&o.hi>p.y+1&&Math.abs(sx*nx-cz*nz)<.58&&v>4.2&&p.vy>-8)wall={nx,nz};
    }
    p.wall=0;
    if(p.ground)p.wallTime=0;
    if(wall){
      const {nx,nz}=wall;
      p.wall=nx*cz+nz*sx;p.wallTime+=dt;p.vy=Math.max(p.vy,-.7);
      if(nx)p.vx=-nx*1.8;else p.vz=-nz*1.8;
      if(this.jump>0){
        p.vx+=nx*8;p.vz+=nz*8;p.vy=7.6;p.wallLock=.32;this.jump=0;this.event("jump");
      }
    }else if(this.jump>0&&p.coyote>0&&!crouch){
      p.vy=8.5;p.ground=false;p.coyote=0;this.jump=0;this.event("jump");
    }
    const oldY=p.y,oldGround=p.ground;
    for(const a of ["x","z"]){
      const vel="v"+a;
      p[a]=clamp(p[a]+p[vel]*dt,-LIMIT,LIMIT);
      for(const o of here){
        if(o.duct&&overlaps(o)&&!crouch&&Math.abs(p.y-slopeY(o,p.x,p.z))<.41){
          p[a]-=p[vel]*dt;p[vel]=0;continue;
        }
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
        p[a]=p[vel]>0?(a==="x"?o.l:o.n)-R:(a==="x"?o.r:o.s)+R;
        p[vel]=0;
      }
    }
    p.vy-=dt*(wall?3:21);p.y+=p.vy*dt;
    let floor=0;
    for(const o of here){
      if(o.broken||!overlaps(o))continue;
      if(o.type==="slope"){
        const sy=slopeY(o,p.x,p.z);
        if(sy<=oldY+.36)floor=Math.max(floor,sy);
        else if(oldY+H<=sy-.13&&p.y+H>sy-.13){p.y=sy-.13-H;p.vy=Math.min(p.vy,0)}
      }else{
        if(o.hi<=oldY+.31)floor=Math.max(floor,o.hi);
        if(o.lo>=oldY+H-.001&&p.y+H>o.lo){p.y=o.lo-H;p.vy=0}
      }
    }
    p.ground=p.vy<=0&&p.y<=floor+(oldGround?.22:.001);
    if(p.ground){
      if(p.vy < -17){
        if(w.pits.some(a=>dist(p,a)<2.8&&Math.abs(a.y-floor)<.4))this.say("沙坑缓冲");
        else if(duck)this.say("翻滚缓冲");
        else {this.stun=.85;p.vx=p.vz=0;this.say("重落地 · 按住 C 可缓冲")}
      }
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

// Standard Gamepad layout. Keep device state independent of held keyboard keys.
class PadInput {
  constructor(){this.previous=new Set()}
  update(device,run,playing,dt,look,toggle){
    run.pad={};
    const down=i=>device?.buttons[i]?.pressed;
    const buttons=new Set();
    for(const [i,key] of [[0,"Space"],[1,"KeyC"],[2,"KeyE"],[3,"KeyF"],[4,"KeyV"],[8,"KeyM"],[9,"Start"]]){
      if(down(i))buttons.add(key);
    }
    const old=this.previous;
    this.previous=buttons;
    if(!device)return;
    if(buttons.has("Start")&&!old.has("Start")){toggle();return}
    if(!playing)return;
    const [x=0,y=0,rx=0,ry=0]=device.axes;
    const radius=Math.hypot(x,y);
    const scale=radius>.12?Math.min(1,(radius-.12)/.88)/radius:0;
    run.pad={active:true,buttons,x:x*scale,y:y*scale};
    look(rx*dt*2.35,ry*dt*1.75);
    for(const key of buttons)if(!old.has(key)&&!run.keys[key])run.actionDown(key);
  }
}
