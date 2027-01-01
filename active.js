"use strict";
function activeProps(scene,w,light){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),light.basic,1500);
 mesh.setColorAt(0,new THREE.Color());mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
 const beamCapacity=128;
 const beamMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
   vertexShader:`varying vec2 profile;varying vec3 hue;
     void main(){
       vec3 center=instanceMatrix[3].xyz;
       vec3 span=instanceMatrix[2].xyz;
       vec3 across=cross(normalize(span),normalize(cameraPosition-center));
       float width=length(instanceMatrix[0].xyz);
       vec3 pos=center+span*position.y+across*width*position.x/max(length(across),.05);
       profile=position.xy;hue=instanceColor;
       gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
     }`,
   fragmentShader:`varying vec2 profile;varying vec3 hue;
     void main(){
       float x=abs(profile.x)*2.;
       float core=exp(-x*x*114.);
       float halo=exp(-x*x*8.)*(1.-smoothstep(.65,1.,x));
       float ends=1.-smoothstep(.48,.5,abs(profile.y));
       vec3 light=mix(hue,vec3(1.,.92,.84),core*.85);
       gl_FragColor=vec4(light,ends*min(1.,core+.34*halo));
     }`,
 }),beamCapacity);
 beamMesh.setColorAt(0,new THREE.Color());
 beamMesh.count=0;beamMesh.frustumCulled=false;beamMesh.renderOrder=4;scene.add(beamMesh);
 let beamCount=0;
 const T=new THREE.Object3D(),color=new THREE.Color();
 const ivory=0xf3f2ed,iron=0x293644,red=0xff2a15,cyan=0xadfaff,brass=0xb19663;
 const drawGrid=liveGrid(scene);
 const lcd=document.createElement("canvas");lcd.width=1024;lcd.height=384;
 const face=lcd.getContext("2d"),display=new THREE.CanvasTexture(lcd);
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(3.96,1.55),new THREE.MeshBasicMaterial({map:display}));
 scene.add(screen);screen.visible=false;
 let lastFace="";
 function station(r){
   const a=r.watch;
   screen.visible=!!a;
   for(const b of w.marina.cabins){
     const x=b.x,z=b.z,open=b.locker.open;
     if(Math.hypot(x-r.p.x,z-r.p.z)>45)continue;
     if(!open)block(x+8,b.locker.y,z+6,.15,b.locker.h,2,0xeeeef2);
     if(a?.b!==b)continue;
     if(!a.taken){
       block(x+9.25,b.y+1.07,z+6,.09,.08,.32,iron);
       block(x+9.25,b.y+1.07,z+5.63,.055,.035,.42,ivory);
       block(x+9.25,b.y+1.07,z+5.83,.18,.05,.04,brass);
     }
     screen.position.set(x+5,b.y+Math.min(1.71,b.locker.h-.84),z+3.42);
     const n=Math.max(0,Math.ceil(60+a.intro-r.time)),key=[b.name,n,a.progress,a.order].join("/");
     if(key===lastFace)continue;
     lastFace=key;
     face.fillStyle="#11171e";face.fillRect(0,0,1024,384);
     face.textAlign="center";face.fillStyle="#ff3627";face.shadowColor="#ef170b";face.shadowBlur=19;
     face.font="bold 148px monospace";face.fillText("0"+Math.floor(n/60)+":"+String(n%60).padStart(2,"0"),512,148);
     face.shadowBlur=0;face.font="bold 33px sans-serif";face.fillStyle="#f1d9cb";
     face.fillText(b.name+"   /   "+(open?"已解锁     →":"街道进水    /    接通顺序   "+a.order.join("   ›   ")),512,212);
     for(let j=1;j<=3;j++){
       const u=512+(j-2)*331;
       face.fillStyle=a.order.slice(0,a.progress).includes(j)?"#168469":"#384655";
       face.fillRect(u-144,242,288,125);face.fillStyle="#ffffff";face.font="bold 78px monospace";face.fillText("0"+j,u,329);
     }
     display.needsUpdate=true;
   }
 }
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
 function line(a,b,t,col,emissive=false){
   const u=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5),length=u.length();
   if(length<1e-5)return;
   const rotation=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),u.normalize());
   if(!smoothArchitecture||!emissive){
     block(c.x,c.y,c.z,t,t,length,col,rotation);
     return;
   }
   if(beamCount===beamCapacity)return;
   T.position.copy(c);T.scale.set(Math.max(.16,t*4.7),1,length);T.quaternion.copy(rotation);
   T.updateMatrix();beamMesh.setMatrixAt(beamCount,T.matrix);
   beamMesh.setColorAt(beamCount++,color.setRGB((col>>16)/255,((col>>8)&255)/255,(col&255)/255));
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
     if(smoothArchitecture){
       m.toneMapped=false;
       m.customProgramCacheKey=()=>"luminous-supply-case";
       m.onBeforeCompile=(shader)=>{
         shader.vertexShader="varying vec3 caseNormal;\n"+shader.vertexShader.replace(
           "#include <begin_vertex>",
           "#include <begin_vertex>\n caseNormal=normalize(normalMatrix*normal);",
         );
         shader.fragmentShader="varying vec3 caseNormal;\n"+shader.fragmentShader.replace(
           "#include <opaque_fragment>",
           `float faceLight=.82+.22*max(0.,dot(normalize(caseNormal),normalize(vec3(-.36,.75,.65))));
            float paintPeak=max(.055,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
            vec3 paintEmission=outgoingLight/paintPeak;
            float edge=pow(1.-abs(normalize(caseNormal).z),4.);
            outgoingLight=paintEmission*(mix(.34,.80,smoothstep(.06,.43,paintPeak))*faceLight);
            outgoingLight+=vec3(.055,.06,.068)*edge;
            #include <opaque_fragment>`,
         );
       };
     }
     materials.push(m);
     const o=new THREE.Mesh(unit,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);
   }
   part(root,0xa04d1c,0,.29,0,1.05,.54,.67);
   for(const k of [-1,1])part(root,iron,k*.39,.29,0,.076,.55,.72);
   part(root,smoothArchitecture?0xe5ffff:cyan,0,.38,.344,.23,.12,.04);
   part(lid,brass,0,.08,.34,1.1,.15,.7);
   part(lid,iron,0,.022,.7,.18,.16,.04);
   const aura=new THREE.Sprite(chestAura);
   aura.position.set(0,.34,0);
   aura.scale.set(.67,.46,1);
   root.add(aura);
   return {root,lid,materials,aura};
 }
 // A shared additive atlas for the chest motes, with a small four-point core.
 const glint=document.createElement("canvas");glint.width=glint.height=96;
 const pen=glint.getContext("2d"),halo=pen.createRadialGradient(48,48,0,48,48,47);
 const sparks=smoothArchitecture
   ? [[0,"#ffffff"],[.15,"#eff9ffc9"],[.43,"#d7ebff35"],[1,"#d7ebff00"]]
   : [[0,"#fffce0"],[.15,"#ffe997c9"],[.43,"#ffba452e"],[1,"#ffad2200"]];
 for(const [k,c] of sparks)halo.addColorStop(k,c);
 pen.fillStyle=halo;pen.fillRect(0,0,96,96);
 const auraCanvas=document.createElement("canvas");
 auraCanvas.width=auraCanvas.height=256;
 const glowContext=auraCanvas.getContext("2d");
 glowContext.translate(128,128);
 const outer=glowContext.createRadialGradient(0,0,6,0,0,127);
 for(const [stop,tint] of [[0,"#ffffffd9"],[.31,"#f2f8ff96"],[.61,"#d8ebff38"],[1,"#d8ebff00"]])
   outer.addColorStop(stop,tint);
 glowContext.fillStyle=outer;
 glowContext.fillRect(-128,-128,256,256);
 for(const [angle,length,width] of [[.02,120,9],[.79,92,5],[1.59,110,8],[2.41,84,5]]){
   glowContext.save();glowContext.rotate(angle);
   const ray=glowContext.createLinearGradient(-length,0,length,0);
   for(const [stop,tint] of [[0,"#e4f2ff00"],[.32,"#e4f2ff45"],[.5,"#ffffffad"],[.68,"#e4f2ff45"],[1,"#e4f2ff00"]])
     ray.addColorStop(stop,tint);
   glowContext.fillStyle=ray;
   glowContext.beginPath();glowContext.moveTo(-length,0);glowContext.lineTo(0,-width);
   glowContext.lineTo(length,0);glowContext.lineTo(0,width);glowContext.closePath();glowContext.fill();
   glowContext.restore();
 }
 const chestAura=new THREE.SpriteMaterial({
   map:new THREE.CanvasTexture(auraCanvas),color:0xffffff,
   blending:THREE.AdditiveBlending,depthWrite:false,opacity:.80,
 });
 pen.fillStyle="#fffde2";
 pen.beginPath();pen.moveTo(48,5);
 for(const [x,y] of [[51,45],[78,48],[51,51],[48,91],[45,51],[18,48],[45,45]])pen.lineTo(x,y);
 pen.fill();
 const glintMat=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glint),blending:THREE.AdditiveBlending,depthWrite:false});
 const motes=[],plates=[];
 let used=0,moteCount=0,plateCount=0;
 function sparkle(a,t){
   for(let j=0;j<10;j++){
     let s=motes[moteCount++];
     if(!s){s=new THREE.Sprite(glintMat);motes.push(s);scene.add(s)}
     const cycle=(t*(.38+j*.019)+j*.618+a.x*.11+100)%1;
     const rad=.43+.14*Math.cos(j*8),angle=j*2.4+t*.65;
     s.visible=true;
     s.position.set(a.x+rad*Math.cos(angle),a.y+.32+cycle*1.36,a.z+rad*Math.sin(angle));
     s.scale.setScalar((j%3?.16:.33)*Math.sin(cycle*Math.PI)**1.6);
   }
 }
 function plate(x,y,z,title,width){
   let board=plates[plateCount++];
   if(!board){
     const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
     const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),side:THREE.DoubleSide});
     board=new THREE.Mesh(new THREE.PlaneGeometry(),mat);scene.add(board);plates.push(board);
   }
   board.visible=true;board.position.set(x,y,z);board.rotation.y=Math.PI;
   board.scale.set(width,width>2?.69:.48,1);
   if(board.name===title)return;
   board.name=title;
   const map=board.material.map,g=map.image.getContext("2d");
   g.fillStyle="#172332";g.fillRect(0,0,512,128);
   g.fillStyle="#f4bd59";g.fillRect(0,0,10,128);
   g.fillStyle="#fff1cc";g.font="bold "+(width>2?57:86)+"px sans-serif";
   g.textAlign="center";g.textBaseline="middle";g.fillText(title,256,66,465);
   map.needsUpdate=true;
 }
 function chest(a,t){
   if(!a.open)sparkle(a,t);
   const age=a.open?t-a.openedAt:0;
   if(age>=1.5&&a.taken)return;
   const {root,lid,materials,aura}=chests[used]??=makeChest();used++;
   root.visible=true;root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw??0;
   aura.visible=smoothArchitecture&&!a.taken;
   const haloScale=1+.065*Math.sin(t*2.1);
   aura.scale.set(2.32*haloScale,1.96*haloScale,1);
   lid.rotation.x=-1.97*(1-Math.pow(1-clamp(age/.36,0,1),3));
   const fade=a.taken?clamp((age-.36)/1.14,0,1):0;
   for(const m of materials){
     m.opacity=1-fade*fade*(3-2*fade);
     if(m.transparent!==(fade>0)){m.transparent=fade>0;m.depthWrite=!m.transparent;m.needsUpdate=true}
   }
 }
 return (r,dt)=>{
   count=used=moteCount=plateCount=beamCount=0;station(r);
   for(const s of motes)s.visible=false;
   for(const s of plates)s.visible=false;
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
         for(let j=0;j<4;j++)block(q.x,y+.67+j*.148,q.z,.59,.061,.45,q.off?0x495660:fixtureTint("amber",0xffb62a));
         block(q.x,y+1.31,q.z,.59,.1,.46,ivory);
       }
       if(room.shop){
         const x=b.x+3,z=b.z+5.38;
         plate(b.x,y+3.25,b.z+2.1,room.shop.large?"港湾便利    /    50F":"港湾便利    /    30F",5.46);
         plate(b.x-3,y+1.52,z-.13,"收银",.92);
         plate(x,y+1.71,z-.46,"777",1.4);
         for(let j=-1;j<=1;j++){
           block(x+j*.41,y+1.16,z-.46,.38,.58,.1,ivory);
           block(x+j*.41,y+1.16,z-.52,.19,.21,.04,brass);
         }
         block(x+.88,y+1.08,z,.06,.87,.06,brass);
         block(x+.88,y+1.55,z,.19,.19,.19,red);
       }
       if(life.alarm?.locked&&life.alarm.room===room){
         for(const s of [-1,1])for(let k=0;k<3;k++){
           const h=y+.5+k*.91;
           line(V(b.x-10.59,h,b.z+s*10.59),V(b.x+10.59,h,b.z+s*10.59),.048,red,true);
           line(V(b.x+s*10.59,h,b.z-10.59),V(b.x+s*10.59,h,b.z+10.59),.048,red,true);
         }
         if(b.stairs[i])for(let k=0;k<4;k++)block(b.x-6.22,y+4.12+k*.42,b.z-2.9,.07,.055,1.64,red);
         for(const x of [7.12])for(let k=0;k<5;k++)block(b.x+x,y+.34+k*.52,b.z-3.8,.074,.07,3.5,red);
       }
       if(room.secure&&!room.cleared){
         const y=room.y,s=life.sweep(room);
         block(b.x,y+3.51,b.z,.44,.4,.42,iron);
         block(b.x,y+3.27,b.z,.22,.11,.23,red);
         line(V(b.x-6.8,y+.16,b.z+s),V(b.x+6.8,y+.16,b.z+s),.035,red,true);
         for(const side of [-1,1]){
           block(b.x+side*6.8,y+.16,b.z+s,.16,.24,.19,iron);
           line(V(b.x,y+3.26,b.z),V(b.x+s+side*1.2,y+.07,b.z),.018,red,true);
         }
         for(let n=0;n<12;n++){
           const v=i=>V(b.x+s+1.21*Math.cos(i*Math.PI/6),y+.075,b.z+1.21*Math.sin(i*Math.PI/6));
           line(v(n),v(n+1),.034,red,true);
         }
       }
     }
   }
   for(const c of w.cars)if(dist(p,c)<32&&p.y>c.base-14&&p.y<c.top+14){
     block(c.x,c.y-.11,c.z,3.6,.22,3.6,iron);
     for(let j=-7;j<=7;j++)block(c.x+j*.22,c.y+.005,c.z,.026,.012,3.48,0x728696);
     for(const s of [-1,1])block(c.x+1.69*s,c.y+.018,c.z,.09,.03,3.57,c.ready?fixtureTint("cool",cyan):brass);
     for(let h=c.base;h<c.top+.1;h+=4){
       block(c.x+1.52,h+.58,c.z-2.24,.32,1.16,.25,iron);
       block(c.x+1.52,h+1.2,c.z-2.24,.35,.18,.31,c.ready?fixtureTint("cool",cyan):fixtureTint("red",red));
     }
     plate(c.x,c.base+2.94,c.z+5.93,liftPlate(c),3.38);
     block(c.x,c.base+2.94,c.z+6.02,3.56,.83,.15,iron);
     for(const a of c.switches){
       const i=a.id,v=c.state[i],mark=liftMarks[c.key[i]];
       const text=c.route===9?(v?"✓":mark):c.route===10?c.weights[i]+" kg":liftMarks[v];
       const reversed=a.z<c.z;
       plate(a.x,a.y+.61,a.z+(reversed ? .443:-.443),text,1.15);
       if(reversed)plates[plateCount-1].rotation.y=0;
       if(c.route===9&&!v){
         block(a.x,a.y+1.16,a.z,.57,.42,.43,brass);
         for(const s of [-1,1])block(a.x+s*.17,a.y+1.46,a.z,.08,.2,.11,ivory);
       }else if(c.route===10){
         const x=v?c.x+(i-1)*.85:a.x,z=v?c.z+1.34:a.z;
         for(let j=0;j<Math.ceil(c.weights[i]/2);j++)
           block(x,(v?c.y:a.y+.94)+.067+j*.135,z,.69,.12,.48,j%2?iron:brass);
       }else if(c.route===11){
         const q=new THREE.Quaternion().setFromAxisAngle(V(0,0,1),v*Math.PI/2);
         block(a.x,a.y+1.46,a.z,.75,.75,.38,iron,q);
         block(a.x+.29*Math.cos(v*Math.PI/2),a.y+1.46+.29*Math.sin(v*Math.PI/2),a.z-.21,.21,.13,.11,brass,q);
       }
     }
   }
   if(r.mode?.type==="rope"){
     const a=r.mode.a,end=V(a.x,a.y,a.z);
     const hand=V(p.x+.32*Math.cos(p.yaw),p.y+p.eye-.35,p.z+.32*Math.sin(p.yaw));
     line(hand,end,.047,brass);
     block(a.x,a.y,a.z,.21,.21,.21,cyan);
   }
   drawHoles(life,t);
   if(life.flashes?.length)life.flashes=life.flashes.filter(d=>t-d.hitAt<.12);
   const team=[...(life.alarm?.units||[]),...(life.flashes||[])];
   for(const d of life.hunter?[...team,life.hunter]:team){
     if(!d.hp)continue;
     const {x,y,z}=d;
     const age=t-(d.hitAt??-10),lean=age<.46?.56*Math.sin(age*12)*Math.exp(-age*5):0;
     const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(lean*(d.kz||0),0,-lean*(d.kx||0)));
     const fill=age<.095?.23:d.maxHp?-.175+.395*d.hp/d.maxHp:-1;
     function hull(u,v,w,l,h,b,c,q){
       const rotation=q?tilt.clone().multiply(q):tilt;
       const split=clamp(fill-v+h/2,0,h);
       function piece(mid,height,col){
         if(height<.0001)return;
         const pos=V(u,mid,w).applyQuaternion(tilt);
         block(x+pos.x,y+pos.y,z+pos.z,l,height,b,col,rotation);
       }
       piece(v-(h-split)/2,split,0xff1010);
       piece(v+split/2,h-split,c);
     }
     hull(0,0,0,.68,.35,.57,d.frozen>t?cyan:d.outside?brass:iron);
     hull(0,.15,0,.58,.14,.59,ivory);
     for(const s of [-1,1]){
       hull(0,0,s*.29,.44,.075,.05,d.maxHp?iron:red);
       for(const k of [-1,1]){
         hull(k*.42,.09,s*.31,.36,.12,.26,iron);
         hull(k*.49,.18,s*.32,.54,.032,.08,ivory,new THREE.Quaternion().setFromAxisAngle(V(0,1,0),s*t*38));
       }
     }
     if(d.charge){
       const q=d.charge;
       line(V(x,y,z),V(q.x,q.y,q.z),.026,0xff672c,true);
       block(x,y+.29,z,.42,.1,.42,Math.floor(t*14)%2?red:ivory);
     }
     const v=d.beam;if(v&&t<v.until)line(V(x,y,z),V(v.x,v.y,v.z),.06,v.arc?cyan:red,true);
   }
   for(const d of life.debris)block(d.x,d.y,d.z,.3,.18,.26,0xa5b2bd);
   beamMesh.count=beamCount;
   if(beamCount){beamMesh.instanceMatrix.needsUpdate=true;beamMesh.instanceColor.needsUpdate=true;}
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
   if(count)mesh.instanceColor.needsUpdate=true;
 };
}
