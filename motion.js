"use strict";
// Keep moving traffic in its own rendering pass collection. It is excluded
// from the infrequent static sun-shadow bake.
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
 for(let i=0;i<85;i++){
   const o=model(),drone=i%4===1;
   if(drone){
     o.add(0,0,0,.88,.36,.62,white);
     o.add(.23,-.15,0,.43,.23,.52,metal);
     for(const s of [-1,1])for(const t of [-1,1]){
       o.add(s*.37,.04,t*.36,.92,.085,.09,metal,0,-s*t*.71);
       o.add(s*.67,.13,t*.6,.37,.085,.37,metal);
       o.add(s*.67,.18,t*.6,.85,.022,.12,s<0?RED:cyan);
     }
   }else{
     o.add(0,0,0,4.93,.61,1.91,i%4?white:0x2255a1);
     o.add(0,-.33,0,4.34,.31,1.55,metal);
     o.add(-.12,.51,0,2.57,.55,1.66,0x142947);
     o.add(1.37,.48,0,1.04,.15,1.65,0x283f5b,0,0,-.48);
     o.add(-1.68,.5,0,.75,.13,1.62,metal,0,0,.5);
     o.add(-.14,.82,0,2.41,.085,1.7,white);
     for(const s of [-1,1]){
       o.add(2.48,0,s*.61,.08,.15,.58,0xffffeb);
       o.add(-2.48,0,s*.68,.08,.16,.48,RED);
       o.add(-.1,-.45,.78*s,3.84,.07,.145,cyan);
       for(const t of [-1,1])o.add(t*1.55,-.27,.88*s,1.16,.42,.32,metal);
     }
   }
   const axis=i%2,dir=i%4<2?1:-1,track=([101,-102,103,-104,16,-16,48,-48])[Math.floor(i/2)%8];
   cars.push({o,drone,axis,dir,track:track+(rand()-.5)*4,base:track>75||track< -75?34+rand()*40:88+rand()*67,
     v:(drone?4.3:15)+rand()*8,t:rand()*476});
 }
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
     const x=((t*a.v+a.t)%476-238)*a.dir;
     const y=a.base+Math.sin(t*1.22+a.t)*(a.drone?1.64:.42);
     move(a.o,a.axis?a.track:x,y,a.axis?x:a.track,(a.dir>0?0:Math.PI)-(a.axis?Math.PI/2:0),.035*Math.sin(t+a.t));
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
