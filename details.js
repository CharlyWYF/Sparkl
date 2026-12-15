"use strict";
function ornaments(b,box,beam,w){
 const {x,z,h,zone,accent,index}=b;
 const ivory=0xf9f7f1,black=0x233440,orange=0xff9515,gray=0x84969b,pi=Math.PI;
 // Paired rooftop heat exchangers with circular intake grilles.
 for(const s of [-1,1]){
   const cx=x+s*6.6,cz=z+s*6.5,cy=h+1.61;
   for(let j=0;j<16;j++){
     const a=j*pi/8;
     if(j%2===0)box(cx+.45*Math.sin(a),cy+.004,cz+.45*Math.cos(a),.235,.035,.65,0x59676b,0,a+.27);
   }

   for(let j=-4;j<=4;j++)box(cx+j*.16,cy+.075,cz,.02,.025,1.65*Math.sqrt(1-j*j/28),gray);
 }
 if(b.buildingSite){
   const a=x+8.6,d=z-7.9,top=h+12;
   for(const s of [-1,1])for(const t of [-1,1])box(a+s*.75,h+7,d+t*.75,.17,14,.17,orange);
   w.solid(a,h+6,d,1.6,12,1.6);
   for(let i=0;i<8;i++)for(const s of [-1,1]){
     beam(V(a-.75,h+i*1.55,d+s*.75),V(a+.75,h+(i+1)*1.55,d+s*.75),.11,orange);
     beam(V(a+s*.75,h+i*1.55,d-.75),V(a+s*.75,h+(i+1)*1.55,d+.75),.11,orange);
   }
   box(a-10,top,d,34,.23,1.36,orange);
   box(a-10,top+1.14,d,34,.15,.14,orange);
   box(a-10,top+1.26,d,34,.18,1.6,orange);w.solid(a-10,top+1.26,d,34,.18,1.6,"slab");
   for(const s of [-1,1])box(a+s*.48,h+6.7,d+.91,.105,13.4,.1,RED);
   for(let k=0;k<33;k++)box(a,h+.34+.4*k,d+.91,.99,.084,.1,RED);
   for(let k=-26;k<7;k++)beam(V(a+k,top+(k%2?1.15:0),d),V(a+k+1,top+(k%2?0:1.15),d),.11,orange);
   for(const k of [-24,6])beam(V(a,top+5,d),V(a+k,top+1,d),.075,black);
   box(a,top+2.6,d,.24,5.2,.24,orange);
   box(a+5.6,top-.81,d,2.7,1.48,1.86,gray);
   box(a-1.65,top-1.04,d,1.43,1.91,1.68,black);
   box(a-18,top-4,d,.08,8,.08,black);box(a-18,top-8,d,.75,.9,.54,orange);
   for(let j=0;j<6;j++)box(x-4,h+.12+j*.18,z-8,4.8,.15,1.55,j%2?gray:orange);
   w.solid(x-4,h+.57,z-8,4.8,1.1,1.55);
 }
 if(index===60){
   for(let j=0;j<52;j++){
     const a=j*pi/26;
     box(x+10*Math.sin(a),h+6.4,z+10*Math.cos(a),1.27,.82,.63,ivory,0,a);
     box(x+10*Math.sin(a),h+6.96,z+10*Math.cos(a),1.27,.31,.54,RED,0,a);
     if(j%13===6)box(x+10*Math.sin(a),h+3.2,z+10*Math.cos(a),.51,6.4,.54,ivory,0,a);
   }
 }
}
function landscape(box,beam,label,commit,w){
 const rnd=randomSequence(498),steel=0x405362,ice=0xeaf3ef,yellow=0xf8ad1c;
 const at=(s,t)=>s*101+12*Math.sin(t/106)+5*Math.sin(t/29);
 // Curving cross-city boulevards, pocket parks and cycle paths
 for(const s of [-1,1])for(const rot of [0,1]){
   const point=(t,offset,h)=>rot?V(t,h,at(s,t)+offset):V(at(s,t)+offset,h,t);
   for(let t=-224;t<224;t+=4){
     if(Math.abs(t)<88)continue;
     if(![-17,0,17].every(d=>{const p=point(t,d,0);return p.z+5<quay(p.x)}))continue;
     const a=point(t,0,.06),b=point(t+4,0,.06),r=-Math.atan2(b.z-a.z,b.x-a.x);
     function strip(offset,width,col,y,len=.25){
       const m=point(t+2,offset,y);
       box(m.x,m.y,m.z,a.distanceTo(b)+len,.02,width,col,0,r);
     }
     strip(0,11,0x454c55,.082);
     strip(0,.11,ice,.099,-1.25);
     for(const k of [-1,1]){
       strip(k*5,.14,ice,.099);
       strip(k*7,3,0xc2c3b7,.073);
       strip(k*13,9,0x829954,.062);
     }
     if(t%12===0){
       const p=point(t,11.5*(rnd()>.5?1:-1),0);
       const bld=w.nearest(p.x,p.z);
       if(Math.max(Math.abs(bld.x-p.x),Math.abs(bld.z-p.z))<16||Math.abs(Math.abs(p.x)-100)<7&&Math.abs(Math.abs(p.z)-100)<7)continue;
       const h=3+rnd()*3;
       box(p.x,h/2,p.z,.29,h,.3,0x634c39);w.solid(p.x,h/2,p.z,.32,h,.32);
       for(let k=0;k<18;k++)box(p.x+rnd()*3-1.5,h+rnd()*2,p.z+rnd()*3-1.5,1.65,1.4,1.9,[0x8bb450,0x608438,0x3e6841][k%3],rnd(),rnd(),rnd());
       box(p.x+2,.46,p.z,1.95,.16,.65,0xaa7547);
       for(const u of [-1,1])box(p.x+2+.78*u,.24,p.z,.11,.46,.56,steel);
       w.solid(p.x+2,.31,p.z,1.95,.52,.6);
     }
   }
   commit();
 }
 // North interchange. A folded canopy rises from two low platforms.
 for(const s of [-1,1]){
   const z=-100+s*6;
   box(0,.15,z,121,.25,6.2,ice);w.solid(0,.15,z,121,.25,6.2);
   box(0,.29,z-s*2.8,121,.04,.3,yellow);
   for(let i=-56;i<=56;i+=8){
     box(i,2.87,z,.35,5.7,.35,steel);w.solid(i,2.87,z,.35,5.7,.35);
     beam(V(i,3,z),V(i,6,z+3*s),.23,steel);
     box(i,5.9,z,7.97,.22,8.5,ice,.18*s);
     box(i,5.16,z+4.1*s,7.97,.35,.22,0x13a2ac);
   }
   for(let i=-60;i<60;i+=1.1)box(i,.13,-100,.18,.09,4,steel);
   box(0,.22,-100+s*1.15,124,.16,.16,ice);
 }
 for(let k=-2;k<=1;k++){
   const x=k*18;
   box(x,1.83,-100,17.55,3,3.9,ice);w.solid(x,1.83,-100,17.55,3,3.9);
   box(x,3.38,-100,16.8,.27,3.4,0xb3c4c3);
   for(let s of [-1,1]){
     box(x,1.18,-100+1.97*s,17.5,.23,.08,RED);
     for(let q=-4;q<=4;q++)box(x+1.86*q,2.25,-100+s*1.96,1.56,1.24,.055,0x244154);
   }
 }
 label(1,4.3,-93,9,1.75,0,"NORTH   /   02","#ffffff","#164452");
 commit();
}
// Small objects share a single dynamic instance buffer. Regenerate only
// when the player moves into a different floor or building.
function interiors(scene,w,cube){
 const mat=new THREE.Matrix4(),color=new THREE.Color();
 const directoryAt=directory(scene);
 const fitting=new THREE.ShaderMaterial({uniforms:light.basic.uniforms,vertexShader:boxVS,fragmentShader:boxFS,defines:{FITTINGS:1}});
 const mesh=new THREE.InstancedMesh(cube,fitting,4200);
 mesh.setColorAt(0,color);mesh.frustumCulled=false;mesh.count=0;
 scene.add(mesh);
 let last="",count=0,doors=[],base=0,stamp=performance.now();
 function put(x,y,z,l,h,d,c,r=0){
   if(count>=4200)return;
   mat.makeRotationZ(r).scale(V(l,h,d)).setPosition(x,y,z);
   mesh.setMatrixAt(count,mat);mesh.setColorAt(count++,color.setRGB((c>>16)/255,((c>>8)&255)/255,(c&255)/255));
 }
 return (p,q)=>{
   const b=w.nearest(p.x,p.z),level=Math.floor(p.y/4);
   directoryAt(b,level);
   const token=b.index+"/"+level+"/"+q,now=performance.now(),dt=Math.min(.1,(now-stamp)/1000);
   stamp=now;
   const changed=token!==last;
   if(changed){
     last=token;count=0;doors=[];
     for(const a of [b,...w.buildings.filter(o=>o!==b)]){
       if(dist(a,b)>(q?36:1))continue;
       for(let f=Math.max(0,level-(q?2:1));f<Math.min(a.floors,level+(q?2:1));f++){
         for(const [x,h,z,l,t,d,c,r] of a.plans[f].items)put(a.x+x,4*f+h,a.z+z,l,t,d,c,r);
       }
       for(const o of a.doors)if(Math.abs(Math.floor(o.y/4)-level)<=(q?2:1))doors.push(o);
     }
     base=count;
   }
   if(!changed&&!doors.some(o=>o.slide!==+o.open||o.rendered!==o.slide))return;
   count=base;
   for(const o of doors){
     o.slide+=clamp(+o.open-o.slide,-dt*4.6,dt*4.6);
     o.rendered=o.slide;
     const {x,y,z,col}=o;
     // Two leaves retract into wall pockets. Retracted panels sit inside the wall.
     for(const s of [-1,1]){
       const X=x+s*(.41+.813*o.slide);
       put(X,y,z,.815,2.59,.081,col);
       if(o.slide<.97){
         put(X-s*.29,y-.09,z,.043,.58,.164,0xdcb771);
         put(X,y+.55,z,.33,.12,.098,0xf5ecd3);
         put(X,y-1.16,z,.81,.135,.092,0x586670);
       }
     }
   }
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 };
}
