"use strict";
// One bounded rigid-body island, active only while there are moving fragments.
// Static contacts come directly from the same spatial hash used by Run.
class Breakage {
 constructor(city,scene,uniforms){
   this.city=city;this.pieces=[];this.fixed=new Map();this.next=0;this.clock=0;
   const C=CANNON,w=this.world=new C.World({gravity:new C.Vec3(0,-16,0),allowSleep:true});
   w.broadphase=new C.SAPBroadphase(w);w.solver.iterations=5;
   w.defaultContactMaterial.friction=.46;w.defaultContactMaterial.restitution=.19;
   this.player=new C.Body({type:C.Body.KINEMATIC,shape:new C.Box(new C.Vec3(.31,.85,.31))});
   w.addBody(this.player);
   const floor=new C.Body({shape:new C.Plane()});
   floor.quaternion.setFromEuler(-Math.PI/2,0,0);w.addBody(floor);
   this.limit=96;
   if(scene){
     const geo=new THREE.BufferGeometry(),n=this.limit*36;
     this.pos=new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);
     this.tint=new THREE.BufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);
     this.norm=new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);
     geo.setAttribute("position",this.pos);geo.setAttribute("rgba",this.tint);geo.setAttribute("normal",this.norm);
     // Identical display space, shadows and material response before and after impact.
     const material=glass=>new THREE.ShaderMaterial({
       uniforms,defines:glass?{WINDOW:1}:{FITTINGS:1},transparent:true,depthWrite:!glass,
       vertexShader:`
         attribute vec4 rgba;
         varying vec3 wp,N,tint,localPos,sz;
         varying float fade;
         varying vec4 sunCoord;
         uniform mat4 sunVP;
         void main(){
           wp=position;N=normal;tint=rgba.rgb;fade=rgba.a;
           localPos=vec3(.25,0.,0.);sz=vec3(1.);
           sunCoord=sunVP*vec4(wp+N*.065,1.);
           gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
         }`,
       fragmentShader:"varying float fade;\n"+boxFS.replace("vec4(color,alpha)","vec4(color,alpha*fade)")
     });
     this.mesh=new THREE.Mesh(geo,[material(false),material(true)]);
     this.mesh.frustumCulled=false;this.mesh.visible=false;scene.add(this.mesh);
   }
 }
 clear(){
   for(const o of this.pieces)this.world.removeBody(o.body);
   for(const o of this.fixed.values())this.world.removeBody(o);
   this.pieces.length=0;this.fixed.clear();this.next=0;
   if(this.mesh)this.mesh.visible=false;
 }
 add(shape,center,col,weight,p,glass=false){
   const C=CANNON;
   if(this.pieces.length===this.limit)this.world.removeBody(this.pieces.shift().body);
   const body=new C.Body({mass:weight,shape,position:center,linearDamping:.16,angularDamping:.36,sleepSpeedLimit:.3,sleepTimeLimit:.3});
   const noise=()=>Math.random()-.5;
   const impulse=1.6+Math.random()*2.65;
   body.velocity.set(p.vx*.39+Math.sin(p.yaw)*impulse+noise()*3,.8+Math.random()*2.9,p.vz*.39-Math.cos(p.yaw)*impulse+noise()*3);
   body.angularVelocity.set(noise()*10,noise()*7,noise()*12);
   this.world.addBody(body);
   const hull=shape.convexPolyhedronRepresentation||shape;
   this.pieces.push({body,hull,col,glass,age:0,alpha:1});
 }
 // Cut a complete pane into irregular triangular prisms. Each prism is
 // rendered from the very same vertices and faces used by the solver.
 pane(o,p){
   const V=CANNON.Vec3,across=o.w>o.d,width=Math.max(o.w,o.d);
   const nx=Math.max(2,Math.min(5,Math.ceil(width/1.25))),ny=3;
   const grid=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>[
     width*((i+(i&&i<nx?(Math.random()-.5)*.59:0))/nx-.5),
     o.h*((j+(j&&j<ny?(Math.random()-.5)*.53:0))/ny-.5)
   ]));
   const prism=(a,b,c)=>{
     const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3;
     const vertices=[];
     for(const z of [-.029,.029])for(const [i,j] of [a,b,c])vertices.push(new V((i-x)*.966,(j-y)*.966,z));
     const shape=new CANNON.ConvexPolyhedron({vertices,faces:[[2,1,0],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]]});
     const area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5;
     this.add(shape,new V(o.x+(across?x:0),o.y+y,o.z+(across?0:x)),o.color??(o.frag?0x86c4ce:0x38485d),.2+area*.85,p,true);
     if(!across)this.pieces.at(-1).body.quaternion.setFromEuler(0,-Math.PI/2,0);
   };
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
     if((i+j)%2){prism(a,b,d);prism(b,c,d)}else{prism(a,b,c);prism(a,c,d)}
   }
 }
 smash(o,p){
   this.next=0;
   if(o.type==="glass"){this.pane(o,p);return}
   if(!o.visual)return;
   const [X,Y,Z]=o.origin,V=CANNON.Vec3;
   for(const [x,y,z,w,h,d,c] of o.visual){
     if(Math.min(w,h,d)<.017)continue;
     const n=o.frag==="vase"?2:o.frag==="table"&&w>1?Math.ceil(w/1.25):1;
     for(let j=0;j<n;j++){
       const l=w/n;
       this.add(new CANNON.Box(new V(l*.482,Math.max(.02,h*.48),Math.max(.02,d*.48))),
         new V(X+x-w*.5+(j+.5)*l,Y+y,Z+z),c,Math.min(4,.14+l*h*d*32),p);
       if(o.frag==="books"){
         const book=this.pieces.at(-1);
         book.book=o.shelf?"upright":"flat";
         // A struck row spills out through the open side, away from the backing.
         if(o.shelf){
           const direction=p.z<o.z?-1:1;
           book.body.velocity.set((Math.random()-.5)*4,.4+Math.random()*1.6,direction*(1.65+Math.random()*2.55));
         }
       }
     }
   }
 }
 contacts(){
   const seen=new Set(),cells=new Set(),C=CANNON;
   for(const a of this.pieces){
     const {x,y,z}=a.body.position;
     const k=Math.floor(x/4)+"/"+Math.floor(y/4)+"/"+Math.floor(z/4);
     if(cells.has(k))continue;
     cells.add(k);
     for(const o of this.city.around(x,z,5.8)){
       if(o.open||o.broken||o.lo>y+4.5||o.hi<y-5.5||o.surface)continue;
       seen.add(o);if(this.fixed.has(o))continue;
       const incline=o.type==="slope",len=incline?Math.hypot(o.len,o.rise):0;
       const half=new C.Vec3(incline&&!o.alongZ?len/2:o.w/2,incline?.08:o.h/2,incline&&o.alongZ?len/2:o.d/2);
       const b=new C.Body({shape:new C.Box(half),position:new C.Vec3(o.x,o.y,o.z)});
       if(incline){const theta=Math.atan2(o.rise,o.len);b.quaternion.setFromEuler(o.alongZ?-theta:0,0,o.alongZ?0:theta)}
       this.world.addBody(b);this.fixed.set(o,b);
     }
   }
   for(const [o,b] of this.fixed)if(!seen.has(o)){this.world.removeBody(b);this.fixed.delete(o)}
 }
 step(dt,p){
   if(!this.pieces.length)return;
   this.clock+=dt;
   if(this.clock>=this.next){this.contacts();this.next=this.clock+.095}
   this.player.position.set(p.x,p.y+.85,p.z);this.player.aabbNeedsUpdate=true;
   this.world.step(1/90,Math.min(.08,dt),6);
   for(let i=this.pieces.length-1;i>=0;i--){
     const o=this.pieces[i];o.age+=dt;
     o.alpha=Math.max(0,1-Math.max(0,o.age-3)/.4);
     if(o.alpha<=0){this.world.removeBody(o.body);this.pieces.splice(i,1)}
   }
   if(!this.pieces.length){this.clear();return}
   if(!this.mesh)return;
   let n=0;
   const v=new CANNON.Vec3(),normal=new CANNON.Vec3();
   const geo=this.mesh.geometry;geo.clearGroups();
   for(const glass of [false,true]){
    const start=n;
    for(const piece of this.pieces){
     if(piece.glass!==glass)continue;
     const {hull,body,col,alpha}=piece;
     const q=body.quaternion,a=body.position;
     for(let f=0;f<hull.faces.length;f++){
       q.vmult(hull.faceNormals[f],normal);
       const face=hull.faces[f],axis=hull.faceNormals[f];
       const page=piece.book==="upright"?Math.abs(axis.y)>.9||axis.z>.9:
         piece.book==="flat"&&(Math.abs(axis.x)>.9||axis.z>.9);
       const finish=page?0xdcd2b9:col;
       for(let j=1;j<face.length-1;j++)for(const id of [0,j,j+1]){
         q.vmult(hull.vertices[face[id]],v);
         this.pos.setXYZ(n,a.x+v.x,a.y+v.y,a.z+v.z);
         this.norm.setXYZ(n,normal.x,normal.y,normal.z);
         this.tint.setXYZW(n++,(finish>>16)/255,(finish>>8&255)/255,(finish&255)/255,alpha);
       }
     }
   }
    if(n>start)geo.addGroup(start,n-start,+glass);
   }
   this.norm.needsUpdate=true;
   geo.setDrawRange(0,n);this.mesh.visible=true;
   this.pos.needsUpdate=this.tint.needsUpdate=true;
 }
}
