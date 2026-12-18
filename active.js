"use strict";
function activeProps(scene,w,light){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),light.basic,1500);
 mesh.setColorAt(0,new THREE.Color());mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
 const T=new THREE.Object3D(),color=new THREE.Color();
 const ivory=0xf3f2ed,iron=0x293644,red=0xff2a15,cyan=0xadfaff,brass=0xb19663;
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
 return (r,dt)=>{
   count=0;
   const {life,p,time:t}=r,b=life.b;
   ripple(p,dt,t);
   if(b&&dist(b,p)<29){
     const f=Math.floor((p.y+.06)/4);
     for(let i=f-1;i<=f+1;i++){
       const room=life.floor(b,i);if(!room)continue;
       const y=room.y;
       for(const a of room.loot){
         const {x,z}=a;
         block(x,y+.29,z,1.05,.55,.67,a.taken?iron:0xb86632);
         for(const k of [-1,1]){
           block(x+k*.39,y+.29,z,.076,.59,.72,iron);
           block(x,y+.38,z+k*.344,.23,.12,.04,a.taken?iron:cyan);
         }
         if(a.open)block(x,y+.83,z+.32,1.06,.62,.115,iron);
         else block(x,y+.62,z,1.1,.15,.7,brass);
       }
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
       if(room.live&&!room.core.off){
         for(let j=-5;j<=5;j++){
           const c=Math.sin(j*.8+t*6)>0?cyan:0x3688cd;
           block(b.x+j*1.84,y+.07,b.z,.04,.02,3.54,c);
           block(b.x,y+.066,b.z+j*.27,20,.014,.025,c);
         }
         for(const off of [-7.48,6.42])for(let j=0;j<=6;j++)block(b.x+off,y+.07,b.z-1.9-j*.5,1.5,.04,.06,cyan);
       }
       if(room.live&&!room.core.off)for(const a of life.mats(room)){
         // White rim and paired markers distinguish safe footing by shape as well as tint.
         block(a.x,y+.103,a.z,a.w,.032,a.d,ivory);
         block(a.x,y+.13,a.z,a.w-.15,.026,a.d-.15,0x12694e);
         for(const s of [-1,1]){
           block(a.x+s*(a.w/2-.16),y+.15,a.z,.078,.024,a.d-.32,0x8bffbb);
           block(a.x,y+.152,a.z,s>0?.46:.11,.022,s>0?.11:.46,ivory);
         }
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
