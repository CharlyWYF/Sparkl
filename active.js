"use strict";
function activeProps(scene,w,light){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),light.basic,1500);
 mesh.setColorAt(0,new THREE.Color());mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
 const T=new THREE.Object3D(),color=new THREE.Color();
 const ivory=0xf3f2ed,iron=0x293644,red=0xff2a15,cyan=0xadfaff,brass=0xb19663;
 const drawGrid=liveGrid(scene);
 const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const ctx=canvas.getContext("2d"),rng=randomSequence(4321);
 ctx.translate(64,64);
 for(let j=0;j<44;j++){
   ctx.rotate(rng()*6.28);ctx.fillStyle=j%3?"#28212599":"#e7dfd6bc";
   ctx.fillRect(17+rng()*21,-1,2+rng()*18,1+rng()*4);
 }
 for(const [radius,tone] of [[34,"#161721b0"],[28,"#cdc0ae"],[23,"#160f0c"],[14,"#020306"]]){
   ctx.beginPath();
   for(let i=0;i<38;i++){const t=i*Math.PI/19,r=radius*(.78+.33*rng());ctx.lineTo(r*Math.cos(t),r*Math.sin(t))}
   ctx.closePath();ctx.fillStyle=tone;ctx.fill();
 }
 const decalMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const plane=new THREE.PlaneGeometry(.156,.156),holes=[];
 function drawHoles(life,t){
   while(life.holes?.length&&life.holes[0].time<=t-10)life.holes.shift();
   for(const m of holes)m.visible=false;
   for(const [i,q] of (life.holes||[]).entries()){
     if(q.o.open||q.o.broken)continue;
     if(!holes[i]){holes[i]=new THREE.Mesh(plane,decalMat);scene.add(holes[i])}
     const m=holes[i],n=V(q.nx,q.ny,q.nz).normalize();
     m.position.set(q.x,q.y,q.z).addScaledVector(n,.008);
     m.quaternion.setFromUnitVectors(V(0,0,1),n);m.rotateZ(i*2.47);m.visible=true;
   }
 }
 let count=0;
 function block(x,y,z,l,h,d,col,q=null){
   T.position.set(x,y,z);T.scale.set(l,h,d);
   if(q)T.quaternion.copy(q);else T.quaternion.identity();
   T.updateMatrix();mesh.setMatrixAt(count,T.matrix);
   mesh.setColorAt(count++,color.setRGB((col>>16)/255,((col>>8)&255)/255,(col&255)/255));
 }
 function line(a,b,t,col){
   const u=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);
   block(c.x,c.y,c.z,t,t,u.length(),col,new THREE.Quaternion().setFromUnitVectors(V(0,0,1),u.normalize()));
 }
 // Damped shallow-water wave grid, fixed steps and reflective pool walls.
 const N=37,grid=new THREE.PlaneGeometry(4.56,4.43,N-1,N-1);
 grid.rotateX(-Math.PI/2);
 const height=new Float32Array(N*N),velocity=height.slice();
 const surface=new THREE.Mesh(grid,new THREE.ShaderMaterial({
   uniforms:light.basic.uniforms,
   vertexShader:`varying vec3 n,p;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 n,p;uniform vec3 sun;uniform float night;
   void main(){vec3 v=normalize(cameraPosition-p),N=normalize(n);vec3 r=reflect(-v,N);
   vec3 a=mix(vec3(.05,.32,.37),vec3(.7,.86,.91),pow(1.-abs(dot(v,N)),2.));
   float slat=smoothstep(.83,.88,fract(r.x*3.+r.z*1.8));
   gl_FragColor=vec4((a+slat*.22+pow(max(0.,dot(r,normalize(vec3(.3,.95,.1)))),45.)*.55)*(1.-night*.52),1.);
   }`
 }));
 scene.add(surface);let current=null,acc=0;
 function ripple(p,dt,t){
   const pool=w.pools.find(q=>Math.abs(q.y-p.y)<12&&dist(q,p)<22);
   surface.visible=!!pool;
   if(!pool)return;
   if(current!==pool){height.fill(0);velocity.fill(0);current=pool}
   surface.position.set(pool.x,pool.y+.13,pool.z);
   acc+=Math.min(.1,dt);
   for(;acc>=1/60;acc-=1/60){
     const x=Math.round((p.x-pool.x)*7.9+18),z=Math.round((p.z-pool.z)*8+18);
     if(x>0&&x<N-1&&z>0&&z<N-1&&p.y<pool.y+.24)
       velocity[z*N+x]-=Math.min(.014,(Math.hypot(p.vx,p.vz)+p.land*20)*.0018);
     velocity[18*N+18]+=.0018*Math.sin(t*9);
     for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
       const k=j*N+i;
       velocity[k]=.978*(velocity[k]+.23*(height[k-1]+height[k+1]+height[k-N]+height[k+N]-4*height[k]));
     }
     for(let k=0;k<N*N;k++)height[k]=clamp(height[k]+velocity[k],-.057,.058);
   }
   for(let k=0;k<N*N;k++)grid.attributes.position.setY(k,height[k]);
   grid.attributes.position.needsUpdate=true;grid.computeVertexNormals();
 }
 const chests=[],unit=new THREE.BoxGeometry();
 function makeChest(){
   const root=new THREE.Group(),lid=new THREE.Group(),materials=[];
   root.name="supply";scene.add(root);root.add(lid);lid.position.set(0,.56,-.34);
   function part(parent,c,x,y,z,w,h,d){
     const m=new THREE.MeshBasicMaterial({color:c});
     materials.push(m);
     const o=new THREE.Mesh(unit,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);
   }
   part(root,0xa04d1c,0,.29,0,1.05,.54,.67);
   for(const k of [-1,1])part(root,iron,k*.39,.29,0,.076,.55,.72);
   part(root,cyan,0,.38,.344,.23,.12,.04);
   part(lid,brass,0,.08,.34,1.1,.15,.7);
   part(lid,iron,0,.022,.7,.18,.16,.04);
   return {root,lid,materials};
 }
 let used=0;
 function chest(a,t){
   const age=a.open?t-a.openedAt:0;
   if(age>=1.5){
     if(!a.taken)block(a.x,a.y+.58+.07*Math.sin(t*3),a.z,.24,.24,.24,cyan);
     return;
   }
   const {root,lid,materials}=chests[used]??=makeChest();used++;
   root.visible=true;root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw??0;
   lid.rotation.x=-1.97*(1-Math.pow(1-clamp(age/.36,0,1),3));
   const fade=clamp((age-.36)/1.14,0,1);
   for(const m of materials){
     m.opacity=1-fade*fade*(3-2*fade);
     if(m.transparent!==(fade>0)){m.transparent=fade>0;m.depthWrite=!m.transparent;m.needsUpdate=true}
   }
 }
 return (r,dt)=>{
   count=used=0;
   for(const c of chests)c.root.visible=false;
   const {life,p,time:t}=r,b=life.b;
   ripple(p,dt,t);
   if(life.room?.live)life.mats(life.room);
   drawGrid(life.room,t);
   if(b)for(const a of b.service.values())if(!a.hatch.open&&Math.abs(p.y-a.y)<12)
     block(a.x,a.y-.14,a.z,1.2,.28,1.2,0x8a97a3);
   if(b&&dist(b,p)<29){
     const f=Math.floor((p.y+.06)/4);
     for(let i=f-1;i<=f+1;i++){
       const room=life.floor(b,i);if(!room)continue;
       const y=room.y;
       for(const a of room.loot)chest(a,t);
       if(room.core.first>=10)for(const q of room.core.points)if(q.f===i){
         block(q.x,y+.63,q.z,.56,1.26,.42,iron);
         for(let j=0;j<4;j++)block(q.x,y+.67+j*.148,q.z,.59,.061,.45,q.off?0x495660:0xff6052);
         block(q.x,y+1.31,q.z,.59,.1,.46,ivory);
       }
       if(room.shop)for(const k of [-1,1]){
         const x=b.x+k*3,z=b.z+.65;
         block(x,y+1,z,1.45,2,.82,iron);
         block(x,y+1.31,z,1.37,.78,.86,k>0?brass:0x119398);
         block(x,y+1.96,z,1.52,.15,.94,k>0?0xff9351:cyan);
         block(x,y+.86,z,1.5,.09,1.22,ivory);
         if(k>0){
           for(let j=-1;j<2;j++){
             block(x+j*.408,y+1.35,z,.34,.51,.9,ivory);
             block(x+j*.408,y+1.35,z,.18,.17,.91,red);
           }
           block(x+.85,y+.91,z,.065,.94,.065,brass);block(x+.85,y+1.4,z,.19,.19,.19,red);
         }else{
           block(x,y+1.35,z,.54,.12,.9,cyan);block(x,y+1.35,z,.12,.54,.9,cyan);
         }
       }
       if(life.alarm?.locked&&life.alarm.room===room){
         for(const s of [-1,1])for(let k=0;k<3;k++){
           block(b.x,y+.5+k*.91,b.z+s*10.59,21.18,.048,.06,red);
           block(b.x+s*10.59,y+.5+k*.91,b.z,.06,.048,21.18,red);
         }
         if(b.stairs[i])for(let k=0;k<4;k++)block(b.x-6.22,y+4.12+k*.42,b.z-2.9,.07,.055,1.64,red);
         for(const x of [7.12])for(let k=0;k<5;k++)block(b.x+x,y+.34+k*.52,b.z-3.8,.074,.07,3.5,red);
       }
       if(room.secure&&!room.core.off&&!room.cleared){
         const y=room.y,s=life.sweep(room);
         block(b.x,y+3.51,b.z,.44,.4,.42,iron);
         block(b.x,y+3.27,b.z,.22,.11,.23,red);
         block(b.x,y+.16,b.z+s,13.6,.035,.045,red);
         for(const side of [-1,1]){
           block(b.x+side*6.8,y+.16,b.z+s,.16,.24,.19,iron);
           line(V(b.x,y+3.26,b.z),V(b.x+s+side*1.2,y+.07,b.z),.018,red);
         }
         for(let n=0;n<12;n++){
           const v=i=>V(b.x+s+1.21*Math.cos(i*Math.PI/6),y+.075,b.z+1.21*Math.sin(i*Math.PI/6));
           line(v(n),v(n+1),.034,red);
         }
       }
     }
   }
   for(const c of w.cars)if(dist(p,c)<32&&p.y>c.base-14&&p.y<c.top+14){
     block(c.x,c.y-.11,c.z,3.6,.22,3.6,iron);
     for(let j=-7;j<=7;j++)block(c.x+j*.22,c.y+.005,c.z,.026,.012,3.48,0x728696);
     for(const s of [-1,1])block(c.x+1.69*s,c.y+.018,c.z,.09,.03,3.57,c.ready?cyan:brass);
     for(let h=c.base;h<c.top+.1;h+=4){
       block(c.x+1.52,h+.58,c.z-2.24,.32,1.16,.25,iron);
       block(c.x+1.52,h+1.2,c.z-2.24,.35,.18,.31,c.ready?cyan:red);
     }
     for(const a of c.switches){
       const on=c.phase||c.route===9?c.order.slice(0,c.code).includes(a.id):c.code&(1<<a.id);
       block(a.x,a.y+1.33,a.z,.98,.11,.6,on?cyan:0xba6139);
     }
   }
   if(r.mode?.type==="rope"){
     const a=r.mode.a,end=V(a.x,a.y,a.z);
     const hand=V(p.x+.32*Math.cos(p.yaw),p.y+p.eye-.35,p.z+.32*Math.sin(p.yaw));
     line(hand,end,.047,brass);
     block(a.x,a.y,a.z,.21,.21,.21,cyan);
   }
   drawHoles(life,t);
   const team=life.alarm?.units||[];
   for(const d of life.hunter?[...team,life.hunter]:team){
     if(!d.hp)continue;
     const {x,y,z}=d;
     block(x,y,z,.68,.35,.57,d.frozen>t?cyan:d.outside?brass:iron);
     block(x,y+.15,z,.58,.14,.59,ivory);
     for(const s of [-1,1]){
       block(x,y,z+s*.29,.44,.075,.05,red);
       for(const k of [-1,1]){
         block(x+k*.42,y+.09,z+s*.31,.36,.12,.26,iron);
         block(x+k*.49,y+.18,z+s*.32,.54,.032,.08,ivory,new THREE.Quaternion().setFromAxisAngle(V(0,1,0),s*t*38));
       }
     }
     if(d.charge){
       const q=d.charge;
       line(V(x,y,z),V(q.x,q.y,q.z),.026,0xff672c);
       block(x,y+.29,z,.42,.1,.42,Math.floor(t*14)%2?red:ivory);
     }
     const v=d.beam;if(v&&t<v.until)line(V(x,y,z),V(v.x,v.y,v.z),.06,v.arc?cyan:red);
   }
   for(const d of life.debris)block(d.x,d.y,d.z,.3,.18,.26,0xa5b2bd);
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
   if(count)mesh.instanceColor.needsUpdate=true;
 };
}
