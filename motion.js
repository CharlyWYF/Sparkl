"use strict";
// Keep moving traffic in its own rendering pass collection. It is excluded
// from the infrequent static sun-shadow bake.
// Closed flight lanes with a conservative swept-volume clearance profile.
// The three-metre margin encloses the complete car at any heading or pitch.
function airLanes(w){
 const solids=[];
 const zone=(x,z,rx,rz,h)=>solids.push({x,z,rx,rz,h});
 for(const b of w.buildings){
   let radius=b.buildingSite?19:16;
   for(const wing of b.wings)radius=Math.max(radius,11.5+wing.depth);
   if(b.place?.reach)zone(b.x,b.z+b.place.sign*(b.place.r+b.place.reach/2),4,b.place.reach/2+3,b.place.y+4);
   zone(b.x,b.z,radius,radius,b.h+Math.max(b.place?21:b.buildingSite?18:8,b.profile.cut+1));
 }
 for(const l of w.links)if(l.line||l.ramp||l.deck){
   const {a,b}=l;
   zone((a.x+b.x)/2,(a.z+b.z)/2,Math.abs(b.x-a.x)/2+3,Math.abs(b.z-a.z)/2+3,
        l.line||l.ramp?Math.max(a.h,b.h)+5:l.level*4+3);
 }
 for(const c of w.districts3d.campuses)zone(c.x,c.z,13,13,c.high+3);
 zone(0,0,143,140,42);
 // Route in the horizontal plane, using a clearance raster at each altitude.
 const lanes=[],busRoutes=[];
 function circuit(cx,cz,rx,rz,h,r){
   const W=321,H=135,N=W*H;
   const closed=new Uint8Array(N),prev=new Int32Array(N),queue=new Int32Array(N);
   const point=k=>({x:k%W*4-640,z:Math.floor(k/W)*4-212,y:h});
   const cell=(x,z)=>Math.round((x+640)/4)+W*Math.round((z+212)/4);
   for(const b of solids){
     if(b.h<h-2.5)continue;
     const dx=b.rx+r+5.4,dz=b.rz+r+5.4;
     for(let j=Math.max(0,Math.ceil((b.z-dz+212)/4));j<=Math.min(H-1,Math.floor((b.z+dz+212)/4));j++)
       closed.fill(1,j*W+Math.max(0,Math.ceil((b.x-dx+640)/4)),j*W+Math.min(W,Math.floor((b.x+dx+640)/4)+1));
   }
   // Only snap waypoints to the connected airspace above the harbour.
   let tail=1;
   queue[0]=N-1;prev[N-1]=1;
   for(let head=0;head<tail;head++){
     const k=queue[head];
     for(const d of [1,-1,W,-W]){
       const v=k+d;
       if(v<0||v>=N||prev[v]||closed[v]||Math.abs(v%W-k%W)>1)continue;
       prev[v]=1;queue[tail++]=v;
     }
   }
   for(let k=0;k<N;k++)if(!prev[k])closed[k]=1;
   const near=(x,z)=>{
     let score=Infinity,key=-1;
     for(let k=0;k<N;k++)if(!closed[k]){
       const d=(k%W*4-640-x)**2+(Math.floor(k/W)*4-212-z)**2;
       if(d<score){score=d;key=k}
     }
     return key;
   };
   const nodes=Array.from({length:12},(_,i)=>near(cx+rx*Math.cos(i*Math.PI/6),cz+rz*Math.sin(i*Math.PI/6)));
   const path=[];
   if(h===52){
     // Follow the outer faces of the waterfront towers. A sloped horizontal
     // offset gives the loop a rounded turn before each projecting headland.
     const shore=solids.filter(b=>b.h>=h-2.5);
     for(let i=0;i<360;i++){
       const t=i*Math.PI/180,x=cx+rx*Math.cos(t);
       let edge=30;
       for(const b of shore)edge=Math.max(edge,b.z+b.rz+16-Math.max(0,Math.abs(x-b.x)-b.rx-16)*.78);
       path.push({x,z:edge+36*(1+Math.sin(t)),y:h});
     }
   }
   for(let i=0;h!==52&&i<nodes.length;i++){
     const start=nodes[i],end=nodes[(i+1)%nodes.length];
     prev.fill(-1);prev[start]=start;queue[0]=start;
     let head=0,tail=1;
     while(head<tail&&prev[end]<0){
       const k=queue[head++];
       for(const d of [1,-1,W,-W,1+W,-1-W,1-W,W-1]){
         const v=k+d;
         if(v<0||v>=N||closed[v]||prev[v]>=0||Math.abs(v%W-k%W)>1)continue;
         prev[v]=k;queue[tail++]=v;
       }
     }
     if(prev[end]<0)throw Error("Disconnected air lane "+[cx,cz,h]);
     const leg=[];
     for(let v=end;v!==start;v=prev[v])leg.push(point(v));
     path.push(...leg.reverse());
   }
   // Round the turns, testing every new position against the inflated map.
   for(let round=0;round<28;round++){
     const smooth=path.map((p,i)=>{
       const a=path[(i+path.length-1)%path.length],b=path[(i+1)%path.length];
       const x=(a.x+2*p.x+b.x)/4,z=(a.z+2*p.z+b.z)/4;
       return closed[cell(x,z)]||Math.hypot(x-a.x,z-a.z)>6||Math.hypot(x-b.x,z-b.z)>6?p:{x,z,y:h};
     });
     path.splice(0,path.length,...smooth);
   }
   let length=0;
   for(let i=0;i<path.length;i++){
     const p=path[i],q=path[(i+1)%path.length];
     p.start=length;p.len=Math.hypot(q.x-p.x,q.z-p.z);length+=p.len;
   }
   return {pts:path,length,h};
 }
 for(let j=0;j<17;j++){
   const rx=112+24*(j%5),rz=53+10*(j%7);
   lanes.push(circuit(Math.sin(j*2.39996)*(588-rx),-153+rz+j*47%127,rx,rz,63+9*(j%10),3.5));
 }
 for(const upper of [false,true])for(let i=0;i<3;i++)
   busRoutes.push(circuit((i-1)*386+(upper?38:-8),upper?-26:27,upper?172:180,upper?129:144,upper?108:52,7));
 return {lanes,solids,busRoutes};
}
function busesAt(w,t,duration,used){
 if(!w.airTraffic||t<60||t>=duration)return [];
 const phase=2*(t-60)/(duration-60),buses=[];
 for(const [index,lane] of w.airTraffic.busRoutes.entries())for(let side=0;side<2;side++){
   const id=index*2+side,dir=index%2?-1:1;
   const d=(dir*phase+side*.5+index*.139)*lane.length;
   const p=flightPoint(lane,d),a=flightPoint(lane,d-dir*2),b=flightPoint(lane,d+dir*2);
   buses.push({...p,id,used:used.has(id),yaw:-Math.atan2(b.z-a.z,b.x-a.x)});
 }
 return buses;
}
function flightPoint(lane,d){
 const {pts,length}=lane;
 d=((d%length)+length)%length;
 let lo=0,hi=pts.length;
 while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(pts[mid].start<=d)lo=mid;else hi=mid;
 }
 const a=pts[lo],b=pts[(lo+1)%pts.length],u=(d-a.start)/a.len;
 return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u)};
}
function animatedCity(scene,w,light){
 const root=new THREE.Group();scene.add(root);
 const box=new THREE.BoxGeometry(),metal=0x34485e,white=0xf4f6fe,cyan=0x7dfaff;
 const parts=[],cars=[],grips=w.districts3d.grips,swings=[],ads=[],beams=[];
 const rand=randomSequence(788),rot=new THREE.Quaternion(),up=V(0,1,0);
 const local=new THREE.Matrix4(),final=new THREE.Matrix4(),rgb=new THREE.Color();
 function model(){
   const obj={parts:[],matrix:new THREE.Matrix4()};
   obj.add=(x,y,z,w,h,d,color,rx=0,ry=0,rz=0)=>{
     const shape=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).scale(V(w,h,d)).setPosition(x,y,z);
     obj.parts.push({id:parts.length,shape});parts.push(color);
   };
   return obj;
 }
 for(const g of grips){
   if(g.indoor)continue;
   const o=model();
   const len=g.kind==="light"?3.4:2.46;
   for(const s of [-1,1])o.add(0,-.52,s*len*.44,.042,1.04,.042,metal);
   o.add(0,-1.04,0,.12,.12,len,RED);
   if(g.kind==="light"){
     o.add(0,-.89,0,.46,.16,len,white);o.add(0,-.98,0,.35,.04,len*.97,0xfffbdc);
   }
   if(g.kind==="tube")o.add(.1,-.81,0,.09,.09,len,0xffc947);
   for(const s of [-1,1])o.add(0,-1.04,s*.56,.135,.135,.38,0x243440);
   swings.push({g,o});
 }
 const network=w.airTraffic=airLanes(w);
 for(let i=0;i<85;i++){
   const o=model(),drone=i%4===1;
   if(drone){
     o.add(0,0,0,.88,.36,.62,white);
     o.add(.23,-.15,0,.43,.23,.52,metal);
     for(const s of [-1,1])for(const t of [-1,1]){
       o.add(s*.37,.04,t*.36,.92,.085,.09,metal,0,-s*t*.71);
       o.add(s*.67,.13,t*.6,.37,.085,.37,metal);
       o.add(s*.67,.18,t*.6,.85,.022,.12,s<0?fixtureTint("red",RED):fixtureTint("cool",cyan));
     }
   }else{
     o.add(0,0,0,4.93,.61,1.91,i%4?white:0x2255a1);
     o.add(0,-.33,0,4.34,.31,1.55,metal);
     o.add(-.12,.51,0,2.57,.55,1.66,0x142947);
     o.add(1.37,.48,0,1.04,.15,1.65,0x283f5b,0,0,-.48);
     o.add(-1.68,.5,0,.75,.13,1.62,metal,0,0,.5);
     o.add(-.14,.82,0,2.41,.085,1.7,white);
     for(const s of [-1,1]){
       o.add(2.48,0,s*.61,.08,.15,.58,fixtureTint("cool",0xffffeb));
       o.add(-2.48,0,s*.68,.08,.16,.48,fixtureTint("red",RED));
       o.add(-.1,-.45,.78*s,3.84,.07,.145,fixtureTint("cool",cyan));
       for(const t of [-1,1])o.add(t*1.55,-.27,.88*s,1.16,.42,.32,metal);
     }
   }
   const j=i%17,lane=network.lanes[j];
   cars.push({o,drone,lane,speed:(j%2?1:-1)*(12+j%6*2),
     start:lane.length*(Math.floor(i/17)+rand()*.45)/5});
 }
 const buses=Array.from({length:12},(_,i)=>{
   const o=model(),color=i<6?0x029fa7:0xe87b19;
   o.add(0,0,0,10.4,2.45,3,white);
   o.add(0,.16,0,10.56,1.38,3.09,0x142b46);
   o.add(0,-.86,0,10.55,.48,3.14,color);
   o.add(0,1.29,0,9.94,.21,2.96,color);
   o.add(0,-1.25,0,8.5,.32,2.34,metal);
   o.add(0,-1.48,0,1.3,.24,1.3,0xffbb25);
   for(const s of [-1,1]){
     for(let j=-4;j<=4;j++)o.add(j*1.08,.17,s*1.57,.084,1.42,.07,metal);
     for(const j of [-1,1]){
       o.add(j*3.3,-1.15,s*1.37,2.4,.67,.7,metal);
       o.add(j*3.3,-1.5,s*1.37,1.96,.06,.55,cyan);
     }
     o.add(5.31,-.5,s*.92,.1,.19,.93,white);
     o.add(-5.31,-.5,s*.92,.1,.19,.93,RED);
   }
   return o;
 });
 const instances=new THREE.InstancedMesh(box,light.basic,parts.length);
 instances.frustumCulled=false;instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 parts.forEach((c,i)=>instances.setColorAt(i,rgb.setRGB((c>>16)/255,((c>>8)&255)/255,(c&255)/255)));
 root.add(instances);
 function move(o,x,y,z,angle,bank=0){
   local.makeRotationY(angle).setPosition(x,y,z);
   if(bank)local.multiply(o.matrix.makeRotationZ(bank));
   for(const p of o.parts)instances.setMatrixAt(p.id,final.multiplyMatrices(local,p.shape));
 }
 const campaigns=[["AERA","AIR TRANSIT","#072353","#67edff"],["07","PORT ATHLETICS","#e74316","#fff9cb"],
  ["FORM","DESIGN WEEK","#111629","#e3e9ff"],["WAVE","CITY RADIO","#342397","#ff6498"]];
 const billboard=new THREE.PlaneGeometry(1,1);
 for(const b of w.buildings){
   if(b.buildingSite||!b.owner&&b.index%3!==1)continue;
   const c=document.createElement("canvas");c.width=320;c.height=640;
   const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
   texture.anisotropy=4;
   const surface=new THREE.MeshBasicMaterial({map:texture,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   const front=b.adSide===1,wide=Math.min(b.owner?13.9:9.4,b.h*.321);
   const screen=new THREE.Mesh(billboard,surface);
   screen.scale.set(wide,wide*1.94,1);
   screen.position.set(b.x+(front?0:-12.34),b.h-3.53-wide*.97,b.z+(front?12.34:0));
   screen.rotation.y=front?0:-Math.PI/2;
   root.add(screen);
   if(b.owner&&b.h>74){
     const other=screen.clone();other.scale.set(6.62,13.26,1);
     other.position.set(b.x+15.63,b.h*.48,b.z+6.12);other.rotation.y=Math.PI/2;root.add(other);
   }
   screen.userData.companyScreen=true;
   ads.push({c,texture,ctx:c.getContext("2d"),b,page:-1});
 }
 function lightSigns(t){
   for(const a of ads){
     const {ctx,b}=a,phase=Math.floor(t/6.6+b.index*.426);
     if(phase===a.page)continue;
     a.page=phase;
     const slide=phase%3;
     const firm=slide===1&&b.leases?b.leases.find(o=>o!==b.owner)||b.owner:b.owner;
     const [title,sub,bg,accent]=firm?[firm.name,sectors[firm.k][1],slide===2?hexColor(firm.color):"#0b1a33",slide===2?"#f2f7ff":hexColor(firm.color)]:campaigns[(phase+b.index)%4];
     ctx.fillStyle=bg;ctx.fillRect(0,0,320,640);
     ctx.save();ctx.translate(160,253);ctx.rotate(slide*.54+(firm?.k||0)*.15);
     ctx.strokeStyle=accent;ctx.fillStyle=accent;
     const art=((firm?.k||b.index)+slide)%4;
     for(let j=0;j<19;j++){
       if(art===0){
         const x=102*Math.sin(j*.39),y=(j-9)*17;
         ctx.fillRect(-x,y,2*x,2);
         for(const k of [-1,1]){ctx.beginPath();ctx.arc(k*x,y,5.5,0,Math.PI*2);ctx.fill()}
       }else if(art===1){
         ctx.rotate(.079);ctx.lineWidth=3.4;ctx.strokeRect(-106+j*4,-106+j*4,212-j*8,212-j*8);
       }else if(art===2)ctx.fillRect(-137+j*15,-79*Math.sin(j*.31),10,93+j*2);
       else{
         ctx.lineWidth=1+j*.12;ctx.beginPath();ctx.ellipse(0,0,44+j*5,13+j*7,j*.123,.38,5.89);ctx.stroke();
       }
     }
     ctx.restore();ctx.fillStyle="#fff";ctx.font="bold 47px Arial";ctx.fillText(title,19,513,283);
     ctx.fillStyle=accent;ctx.font="bold 21px Arial";ctx.fillText(sub,21,556,276);
     ctx.fillRect(20,40,73,8);ctx.fillRect(20,598,90*(1+slide),4);
     ctx.fillStyle="#fff";ctx.font="bold 12px Arial";ctx.fillText(b.owner?.name||"HIGHWATER",174,50,123);
     a.texture.needsUpdate=true;
   }
 }
 const cone=new THREE.ConeGeometry(3.7,1,12,1,true).translate(0,-.5,0);
 const glow=new THREE.ShaderMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
   side:THREE.DoubleSide,uniforms:{power:{value:0}},
   vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float power;varying vec2 coord;void main(){gl_FragColor=vec4(.31,.58,1.,power*coord.y*coord.y);}`});
 for(const [i,j] of [[0,0],[1,-1],[-1,1],[11,1],[-3,-3],[3,-3],[-10,2]]){
   const b=w.at(i,j);
   for(let q=0;q<4;q++){
     const m=new THREE.Mesh(cone,glow);m.scale.set(.42,230,.42);
     m.position.set(b.x+7,b.h+1.6,b.z+6.5);root.add(m);beams.push({m,q,phase:b.index});
   }
 }
 let last=-Infinity;
 const dir=V();
 return function(t,run,night){
   if(t-last>.16||t<last){lightSigns(t);last=t}
   for(const {g,o} of swings){
     const m=run.mode;
     const a=m?.a===g?m.direction*m.angle:.047*Math.sin(t*1.35+g.x);
     move(o,g.x,g.y+1.04,g.z,g.axis?-Math.PI/2:0,a);
   }
   for(const a of cars){
     const d=a.start+t*a.speed,p=flightPoint(a.lane,d);
     const delta=Math.sign(a.speed)*3;
     const prev=flightPoint(a.lane,d-delta),next=flightPoint(a.lane,d+delta);
     const yaw=-Math.atan2(next.z-prev.z,next.x-prev.x);
     const pitch=Math.atan2(next.y-prev.y,6)*(a.drone?.15:.68);
     move(a.o,p.x,p.y+Math.sin(t*1.22+a.start)*(a.drone?1.1:.32),p.z,yaw,pitch);
   }
   for(const [i,o] of buses.entries()){
     const bus=run.buses?.[i];
     if(bus)move(o,bus.x,bus.y,bus.z,bus.yaw);
     else move(o,0,-1500,0,0);
   }
   instances.instanceMatrix.needsUpdate=true;
   glow.uniforms.power.value=.014+.25*night+.065*light.basic.uniforms.rain.value;
   for(const {m,q,phase} of beams){
     const a=t*.26+phase+.078*q;
     dir.set(Math.sin(a),.08+.34*Math.sin(t*.33+phase)+q*.075,Math.cos(a)).normalize().negate();
     m.quaternion.copy(rot.setFromUnitVectors(up,dir));
   }
 };
}
