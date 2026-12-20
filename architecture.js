"use strict";
// Keep collision dimensions intact. Resolve coincident outward faces only where
// their rectangles intersect. Shared seams between adjacent tiles stay flush.
function separateFaces(boxes,planes=new Map()){
 let moved=0;
 for(const o of boxes){
   if(o.rx||o.ry||o.rz)continue;
   const lo=[o.x-o.a/2,o.y-o.b/2,o.z-o.c/2],hi=[o.x+o.a/2,o.y+o.b/2,o.z+o.c/2];
   for(let i=0;i<3;i++){
     const j=(i+1)%3,k=(i+2)%3;
     for(let side=0;side<2;side++){
       const p=side?hi:lo,step=side?12:-12;
       let key=Math.round(p[i]*1000)*8+i*2+side;
       const initial=key;
       while(planes.get(key)?.some(q=>q.hi[j]>lo[j]+.001&&q.lo[j]<hi[j]-.001&&q.hi[k]>lo[k]+.001&&q.lo[k]<hi[k]-.001))key+=step*8;
       if(key!==initial){p[i]+=(key-initial)/8000;moved++}
       if(!planes.has(key))planes.set(key,[]);
       planes.get(key).push({lo,hi});
     }
   }
   o.x=(lo[0]+hi[0])/2;o.y=(lo[1]+hi[1])/2;o.z=(lo[2]+hi[2])/2;
   o.a=hi[0]-lo[0];o.b=hi[1]-lo[1];o.c=hi[2]-lo[2];
 }
 return moved;
}
function construct(scene,light,w){
 const random=randomSequence(291),cube=new THREE.BoxGeometry(),mat=new THREE.Matrix4(),rgb=new THREE.Color();
 const white=0xf4f6f5,metal=0x526571,dark=0x263745,amber=0xffb126;
 const near=[],panels=[],glassMeshes=[],labels=new Map(),distant=[];
 let batch=[],fragile=null;
 function box(x,y,z,a,b,c,col,rx=0,ry=0,rz=0,pane){
   if(fragile){pane={};(fragile.pieces??=[]).push(pane)}
   batch.push({x,y,z,a,b,c,col,rx,ry,rz,pane});
 }
 function commit(material=light.basic,geometry=cube){
   if(!batch.length)return new THREE.Group();
   const mesh=new THREE.InstancedMesh(geometry,material,batch.length);
   for(let i=0;i<batch.length;i++){
     const {x,y,z,a,b,c,col,rx,ry,rz,pane}=batch[i];
     mat.makeRotationFromEuler(new THREE.Euler(rx,ry,rz,"YXZ")).scale(V(a,b,c)).setPosition(x,y,z);
     mesh.setMatrixAt(i,mat);
     mesh.setColorAt(i,rgb.setRGB((col>>16)/255,((col>>8)&255)/255,(col&255)/255));
     if(pane){pane.color=col;pane.mesh=mesh;pane.idx=i;pane.mat=mat.clone()}
   }
   mesh.computeBoundingSphere();scene.add(mesh);batch=[];return mesh;
 }
 function beam(a,b,t,c){
   const d=b.clone().sub(a),mid=b.clone().add(a).multiplyScalar(.5);
   box(mid.x,mid.y,mid.z,d.length(),t,t,c,0,-Math.atan2(d.z,d.x),Math.atan2(d.y,Math.hypot(d.x,d.z)));
 }
 function label(x,y,z,width,height,angle,str,col,bg){
   const key=str+col+bg;
   if(!labels.has(key)){
     const c=document.createElement("canvas");c.width=512;c.height=256;
     const ctx=c.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);
     ctx.fillStyle=col;ctx.font="900 174px Arial";ctx.textAlign="center";ctx.fillText(str,256,189,465);
     const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
     labels.set(key,new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.2}));
   }
   const o=new THREE.Mesh(new THREE.PlaneGeometry(width,height),labels.get(key));
   o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);panels.push(o);return o;
 }
 function slope(o,exterior){
   const {x,y,z,len,rise,width,alongZ}=o,rot=alongZ?-Math.PI/2:0,r=Math.atan2(rise,len),L=Math.hypot(len,rise);
   const a=alongZ?0:1,b=1-a;
   box(x,y-.105,z,L,.21,width,exterior?0xc0ced1:0xc8cfd0,0,rot,r);
   for(const s of [-1,1])box(x+b*s*(width/2-.12),y+.012,z+a*s*(width/2-.12),L,.035,.2,RED,0,rot,r);
   for(let i=-1;i<=1;i++)for(const s of [-1,1]){
     const yp=y+rise*.21*i+.036;
     box(x+a*i*len*.21+b*s*.32,yp,z+b*i*len*.21+a*s*.32,.22,.05,.83,RED,0,rot+s*Math.sign(rise||1)*.56*(a?1:-1),r);
   }
 }
 // Embankment, avenue markings, street lights and planted islands
 for(const {x,z} of w.buildings){
   box(x+13,2.82,z+10,.115,5.6,.115,metal);
   box(x+14.1,5.55,z+10,2.32,.11,.17,metal);
   box(x+15,5.47,z+10,.92,.08,.28,white);
   w.solid(x+13,2.82,z+10,.16,5.6,.16);
 }
 commit();
 streetGround(light,w,box,commit);
 harborScene(scene,light,w,box,beam,label);
 landscape(box,beam,label,commit,w);
 for(const data of w.districts3d.forms)box(...data);
 for(const r of w.districts3d.ramps)slope(r,true);
 for(const data of w.districts3d.signs)label(...data);
 commit();
 const furniture=interiors(scene,w,cube);
 for(const b of w.buildings){
   const {x,z,h,accent:c,zone,floors}=b;
   const id=b.index===60?"01":String(b.index+10);
   for(const o of b.parts)if(!o.inside&&o.type!=="glass"&&o.type!=="lift")box(o.x,o.y,o.z,o.w,o.h,o.d,o.col);
   for(const o of b.ramps){
     fragile=o.stair?o:null;
     box(o.x,o.y-.18,o.z,4.46,.14,1.8,0x75818a,0,0,Math.atan(o.rise/4));
   }
   fragile=null;
   function face(side,u,y,offset,width,height,depth,col){
     const s=side<2?1:-1,axis=side%2;
     box(x+(axis?u:s*offset),y,z+(axis?s*offset:u),axis?width:depth,height,axis?depth:width,col);
   }
   for(let side=0;side<4;side++){
     const s=side<2?1:-1,a=side%2;
     for(let f=1;f<=floors;f++){
       const t=f*4;
       face(side,0,t-.32,11.04,22.17,.56,.28,zone===4?metal:white);
       face(side,0,t-.61,11.04,22.14,.08,.32,metal);
       if(zone===0||zone===2&&f%2===0){
         face(side,0,t-.16,11.41,22.7,.22,.91,white);
         face(side,6.9,t-.32,11.84,8,.23,.14,c);
       }
       if(zone===1&&f%3===0)face(side,0,t-.4,11.18,22,.56,.38,c);
     }
     for(const sign of [-1,1]){
       const u=sign*10.63;
       face(side,u,h/2,11.12,zone===3?1.3:.74,h,.44,zone===1?0xaab1b2:white);
       if(zone===4||zone===3)face(side,sign*6.45,h/2,11.18,.44,h,.45,white);
       if(zone===4)for(const q of [2.1,8.78])face(side,sign*q,h/2,11.24,.16,h,.62,white);
     }
     if(side!==1&&zone!==4)face(side,-10,h*.46,11.37,1.03,h*.92,.25,c);
     if(zone===2)for(let f=2;f<floors;f+=2){
       face(side,6.45,f*4+.16,11.35,7.4,.63,.8,0x548742);
       for(let v=0;v<6;v++)face(side,4+v,f*4+.51,11.52,.84,.36+random()*.64,.62,0x83a348);
     }
     if(zone===1)for(const u of [8.7,9.2])face(side,u,h/2,11.5,.24,h,.24,amber);
     if(zone===3)for(let f=1;f<floors;f+=2)face(side,0,4*f-.2,11.3,21,.32,.51,c);
     if(zone===4){
       face(side,-9.18,h/2,11.26,1.56,h,.36,b.index===60?RED:0x2c566d);
       if(b.index===60){
         face(side,0,h-3.8,11.59,6.3,7.6,.32,RED);
         label(x+(a?0:11.8*s),h-3.8,z+(a?11.8*s:0),6,4,Math.atan2((1-a)*s,a*s),"01","#ffffff","#ff451b");
       }
     }
     if((side===1||side===2)&&b.index%5===0){
       const pos=side===1?6.46:5.5;
       face(side,pos,h-2.22,11.62,4.2,3.6,.19,c);
       label(x+(a?pos:11.74*s),h-2.22,z+(a?11.74*s:pos),4.12,2.68,Math.atan2((1-a)*s,a*s),id,"#ffffff","transparent");
     }
     // Narrow architectural light slots are inset in the spandrels.
     for(let y=7.56;y<h;y+=b.zone===4?8:12){
       const u=Math.sin(Math.floor(y/8)+side+7*b.index)>0?4.7:-4.7;
       face(side,u,y,11.255,6.7,.115,.046,0xfffffb);
     }
     if(b.zone===4){
       face(side,-10.1,h*.52,11.47,.17,h*.92,.1,0xdaf3ff);
       face(side,-9.8,h*.52,11.44,.05,h*.92,.09,0xcfdfff);
     }
     face(side,0,3.36,11.38,4.52,.66,.88,c);
     face(side,0,3,11.51,3.8,.063,.63,white);
     face(side,0,h-.025,11.12,22.3,.17,.43,white);
   }
   if(!b.place)for(const s of [-1,1]){
     const a=x+s*6.6,d=z+s*6.5;
     box(a,h+1.5,d,3.6,.12,2.42,white);
     for(let i=0;i<7;i++)box(a,h+.32+.14*i,d+1.14,2.96,.075,.074,metal);
     box(a,h+.09,d,3.8,.18,2.58,metal);
     box(a+1.78,h+.74,d,.16,1.3,.64,metal);
     if(zone===4){
       box(x+s*10.5,h+1.19,z+8,1.16,2.4,6,white);
       box(x+s*10.5,h+1.19,z-8,1.16,2.4,6,white);
     }
   }
   for(const s of [-1,1])box(x+s*.78,h+.035,z+4.2,.19,.07,1.33,RED,0,-s*.49);
   if(b.index===60){
     for(let i=0;i<4;i++){
       const s=i<2?-1:1,u=i%2?1:-1;
       box(x+9.5*s,h+3,z+9.5*u,.38,6,.38,white);
       box(x+9.5*s,h+6,z+9.5*u,.55,.45,.55,RED);
     }
     for(const s of [-1,1])box(x+s*6,h+.025,z,.7,.07,16,RED);
   }else if(!b.place&&random()<.46){
     const a=x+7.5,d=z-7.5,ht=3+random()*7;
     box(a,h+ht/2,d,.13,ht,.13,metal);box(a,h+ht,d,.15,.48,.15,RED);
     for(let m=0;m<3;m++)box(a,h+ht-1-m*.45,d,1.8,.075,.085,white);
     for(const s of [-1,1])beam(V(a,h+ht*.66,d),V(a+2*s,h,d+1),.04,metal);
   }
   if(!b.place)ornaments(b,box,beam,w);
   box(x,3.48,z+11.91,4.4,.68,.12,0x192d43);
   label(x,3.48,z+12,4.26,.61,0,b.owner?b.owner.name:lobbyNames[b.use]+"  ↑","#ffffff","transparent");
   if(b.owner){
     const {name,k,color}=b.owner;
     const face=b.adSide===1;
     const offset=12.28;
     const word=name+"   "+sectors[k][1];
     label(x+(face?0:-offset),h-1.84,z+(face?offset:0),15.9,2.86,face?0:-Math.PI/2,word,"#ffffff",hexColor(color));
     // Second marquee faces the skyline, above the mechanical floor.
     label(x,h+1.27,z+10.54,12.9,2.18,0,name,"#ffffff","#142942");
     for(const k of [-1,1])box(x+k*5.74,h+.8,z+10.32,.14,1.56,.14,metal);
   }
   const planes=new Map();
   b.separated=separateFaces(batch,planes);
   b.outer=commit();
   for(const o of b.ramps){
     fragile=o.stair?o:null;
     for(let j=0;j<11;j++){
       const t=(j+.5)/11,y=o.base+o.rise*t;
       box(o.x-2+t*4,y-.02,o.z,.367,.19,1.78,0xc4cacc);
       box(o.x-2+t*4-Math.sign(o.rise)*.155,y+.08,o.z,.047,.02,1.76,RED);
     }
   }
   fragile=null;
   for(const hall of b.atria)if(hall.garden){
     for(const {ramp:o,stone} of hall.flights){
       const n=Math.max(Math.ceil(Math.abs(o.rise)/.18),Math.ceil(o.len/.42));
       const step=o.len/n;
       const span=Math.hypot(o.len,o.rise),angle=Math.atan2(o.rise,o.len);
       box(o.x,o.base+o.rise/2-.21,o.z,o.alongZ?2.12:span,.14,o.alongZ?span:2.12,
         0x777976,o.alongZ?-angle:0,0,o.alongZ?0:angle);
       for(let j=0;j<n;j++){
         const offset=(j+.5)*step-o.len/2;
         const u=o.x+(o.alongZ?0:offset),v=o.z+(o.alongZ?offset:0);
         const top=o.base+o.rise*(j+.5)/n;
         box(u,top-.12,v,o.alongZ?o.width:step,.24,o.alongZ?step:o.width,stone);
         const lip=Math.sign(o.rise)*(.028-step/2);
         box(u+(o.alongZ?0:lip),top+.005,v+(o.alongZ?lip:0),o.alongZ?2.15:.045,.01,o.alongZ?.045:2.15,0x665e53);
       }
     }
     const {x,y,z,w}=hall.garden;
     for(let i=0;i<18;i++){
       const u=x+(i-8.5)*(w-1.6)/17,v=z+.64*(i%2?1:-1)+.19*Math.sin(i*5);
       box(u,y+.08,v,.82,.34,.64,0x66716b,.13,i,.22);
       for(let j=0;j<7;j++){
         const t=j*2.4+i,h=.75+.33*Math.cos(t*5);
         box(u+.21*Math.cos(t),y+.24+h*.34,v+.21*Math.sin(t),.13,h,.055,
           [0x38543b,0x688451,0x849b66][j%3],0,-t,-.75);
       }
     }
   }
   for(const a of b.service.values()){
     for(const k of [-1,1])box(a.x+k*.42,a.base+2,a.z-a.exit*.33,.068,4,.07,metal);
     for(let j=0;j<13;j++)box(a.x,a.base+.24+j*.301,a.z-a.exit*.32,.88,.048,.095,j%4?white:amber);
   }
   for(const o of b.parts)if(o.inside&&!o.frag&&o.type!=="door"&&o.type!=="table"){
     box(o.x,o.y,o.z,o.w,o.h,o.d,o.col);
     if(o.type==="shutter")for(const s of [-1,1])box(o.x-.133,o.y,o.z,.05,.14,o.d*.93,amber,s*.61);
     if(o.type==="prop")box(o.x,o.hi+.035,o.z,o.w+.06,.09,o.d+.06,white);
   }
   for(let f=0;f<floors;f++)for(const s of [-1,1]){
     if(s<0&&b.atria.some(a=>f>=a.f&&f<a.f+(a.rise||2))){
       box(x,4*f+3.66,z+2.09,10,.09,.14,0xffedd0);
     }else box(x+s*5,4*f+3.65,z-s*5,5.4,.09,.18,0xffffee);
     box(x+s*8.9,4*f+.017,z,2.5,.026,3.6,0xd8dfe1);
     if(b.shaft[f])box(x+9,4*f+2,z-3.8+s*.62,.073,4,.1,RED);
     box(x+10.36,4*f+2,z-3.8+s*1.4,.13,4,.13,metal);
     if(s===1){
       if(b.shaft[f]){
         fragile=w.ladders.find(o=>o.b===b&&o.kind==="shaft"&&o.base<=4*f&&o.y>4*f);
         for(let j=0;j<10;j++)box(x+9,4*f+.22+.4*j,z-3.8,.075,.07,1.32,metal);
         fragile=null;
       }
       if(b.stairs[f]){box(x-7.5,4*f+.014,z-4.7,1.3,.028,1.6,RED);
       box(x-7.5,4*f+.04,z-4.7,.62,.04,.09,white);
       for(const side of [-1,1])box(x-7.24,4*f+.04,z-4.7+side*.14,.084,.04,.41,white,0,-side*.61);}
       box(x+7.27,4*f+2.93,z-3.8,.1,.085,1.72,white);
     }

   }
   b.separated+=separateFaces(batch,planes);
   near.push({mesh:commit(),b});
   for(const o of b.windows)box(o.x,o.y,o.z,o.w,o.h,o.d,o.frag?0x86c4ce:0x38485d,0,0,0,o);
   b.glass=commit(light.glass);glassMeshes.push(b.glass);
   box(x,h/2,z,22,h,22,b.obsidian?0x122337:0xe7eaf0);
   for(const wing of b.wings){
     const {f,side,shift,span,depth,above}=wing;
     if(wing.below&&wing.below.depth===depth&&wing.below.shift===shift&&wing.below.span===span)continue;
     let end=wing;
     while(end.above&&end.above.depth===depth&&end.above.shift===shift&&end.above.span===span)end=end.above;
     const height=(end.f-f+1)*4;
     face(side,shift,f*4+height/2,11+depth*.44,span*1.9,height,depth*.88,b.obsidian?0x162538:0xd9e2ea);
     face(side,shift,f*4+height-.67,11+depth*.89,span*1.92,1.28,.18,b.zone===4?metal:c);
   }
   if(!b.curtain)for(let side=0;side<4;side++){
     const u=side%2?8.7:-8.7;
     face(side,u,h*.49,11.14,b.zone===4?2.9:1.2,h*.98,.35,b.index%4?white:c);
   }
   if(!b.place)for(let s of [-1,1])box(x+s*6.6,h+.73,z+s*6.5,3.4,1.46,2.25,white);
   b.separated+=separateFaces(batch);
   b.proxy=commit();
   b.outer.visible=false;
 }
 for(const l of w.links){
   const {x,z,dx,dz,deck,ramp,line,pads,drop}=l;
   function block(x,y,z,a,h,b,c){box(x,y,z,dx?a:b,h,dx?b:a,c)}
   if(l.ledges)for(const piece of l.ledges){
     box(piece.x,piece.y,piece.z,piece.w,piece.h,piece.d,metal);
     box(piece.x,piece.y+.155,piece.z,piece.w,.063,piece.d,white);
   }
   if(deck)for(const piece of deck){
     const {x:px,y:py,z:pz,w,h,d}=piece;
     box(px,py,pz,w,h,d,0x9daab3);
     for(const side of [-1,1]){
       block(px+dz*side*1.31,py+.17,pz+dx*side*1.31,dx?w:d,.073,.13,amber);
       block(px+dz*side*1.31,py-.2,pz+dx*side*1.31,dx?w:d,.22,.13,metal);
     }
     for(let i=-3;i<=3;i++)block(px+dx*i*.33,py+.15,pz+dz*i*.33,.048,.018,2.5,metal);
   }
   if(ramp)slope(ramp,true);
   if(line){
     for(const a of [line.a,line.b]){
       for(const s of [-1,1]){
         block(a.x+s*dz*1.15,a.y+1.49,a.z+s*dx*1.15,.22,3,.24,RED);
         block(a.x+s*dz*1.15,a.y+.31,a.z+s*dx*1.15,.48,.62,.48,metal);
       }
       block(a.x,a.y+3,a.z,.32,.32,2.52,RED);block(a.x,a.y+.043,a.z,1.95,.086,2.22,RED);
     }
     for(let j=1;j<line.path.length;j++){
       const a=line.path[j-1],b=line.path[j];
       beam(V(a.x,a.y+3,a.z),V(b.x,b.y+3,b.z),.099,dark);
       beam(V(a.x,a.y+3.18,a.z),V(b.x,b.y+3.18,b.z),.044,RED);
       if(j<line.path.length-1){
         block(b.x,b.y+3.09,b.z,.34,.34,.46,amber);
         if(j===1||j===line.path.length-2){
           const end=j===1?line.a:line.b;
           for(const s of [-1,1])beam(V(end.x+dz*s*1.12,end.y+2.85,end.z+dx*s*1.12),V(b.x,b.y+3,b.z),.064,metal);
         }else block(b.x,b.y+1.45,b.z,.15,3.08,.15,metal);
       }
     }
   }
   if(drop){
     const p=drop.target;
     block(p.x,p.y+.055,p.z,4.9,.11,5.2,0xe7bd80);
     for(const s of [-1,1]){
       block(p.x+dx*s*2.46,p.y+.13,p.z+dz*s*2.46,.15,.26,5.3,amber);
       block(p.x+dz*s*2.52,p.y+.13,p.z+dx*s*2.52,5,.26,.15,amber);
     }
     for(let i=0;i<58;i++)box(p.x+random()*4-2,p.y+.1,p.z+random()*4-2,.72,.1+random()*.22,.68,0xe1ba81,.11,random(),-.11);
   }
   if(pads||drop)for(const p of pads||[drop]){
     const c=pads?RED:amber,s=dx?Math.sign(x-p.x):Math.sign(z-p.z);
     block(p.x,p.y+.06,p.z,3.36,.12,3.24,c);
     for(const u of [-1,1])for(const i of [-1,0,1])box(p.x+dx*i*.84+dz*u*.48,p.y+.133,p.z+dz*i*.84+dx*u*.48,.23,.035,1.21,white,0,dx?s*u*.58:Math.PI/2-s*u*.58);
   }
 }
 commit();
 skyline(scene,light.basic.uniforms,w);

 const finishes=citySurfaces(scene,light,w);
 function shadows(){
   finishes.beforeBake();
   for(const a of [...glassMeshes,...distant,...panels])a.visible=false;
   for(const {mesh,b} of near){b.outer.visible=true;mesh.visible=true;b.proxy.visible=false}
   light.bake();finishes.afterBake();
   for(const a of distant)a.visible=true;
 }
 light.shadows=shadows;renderer.domElement.addEventListener("webglcontextrestored",()=>{shadows();dirty=true});
 return function update(pos,quality){
   furniture(pos,quality);
   for(const {mesh,b} of near){
     const d=dist(b,pos);
     mesh.visible=d<(quality?40:26)+(mesh.visible?3:0);
     b.outer.visible=b.glass.visible=d<(quality?79:44)+(b.glass.visible?6:0)||b.index===60||state==="menu"&&(d<176||b.zone===4);
     b.proxy.visible=!b.outer.visible;
   }
   finishes.update(pos);
   for(const a of panels)a.visible=dist(pos,a.position)<214;
 };
}
