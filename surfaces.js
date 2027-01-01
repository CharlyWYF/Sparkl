"use strict";
// Shared solar depth map and weather, with material response in the same
// display space as the city shader. Geometry is batched by finish and site.
function citySurfaces(scene,light,w){
 const mats=new Map(),clear=[],lod=[],pi=Math.PI,tau=2*pi;
 function material(kind){
   if(mats.has(kind))return mats.get(kind);
   const transparent=kind==="GLAZING"||kind==="POOL"||kind==="MESHNET";
   const m=new THREE.ShaderMaterial({
     defines:{[kind]:1},uniforms:light.basic.uniforms,side:THREE.DoubleSide,
     transparent,depthWrite:!transparent,forceSinglePass:true,
     vertexShader:`
       attribute vec3 color;
       varying vec3 wp,N,base;
       varying vec2 st;
       uniform float clock;
       void main(){
         st=uv; base=color;
         vec4 p=vec4(position,1.);
         vec3 n=normal;
         #ifdef USE_INSTANCING
           p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
           base*=instanceColor;
         #endif
         #ifdef BANNER
           p.x+=.18*uv.y*sin(clock*2.4+position.y*2.5+position.z);
           p.z+=.06*uv.y*cos(clock*1.8+position.y*3.);
         #endif
         p=modelMatrix*p;wp=p.xyz;N=normalize(mat3(modelMatrix)*n);
         gl_Position=projectionMatrix*viewMatrix*p;
       }`,
     fragmentShader:skyGLSL+`
       varying vec3 wp,N,base;
       varying vec2 st;
       uniform sampler2D shade;
       uniform mat4 sunVP;
       uniform float texel;
       float shadow(vec3 n){
         vec3 q=(sunVP*vec4(wp+n*.08,1.)).xyz*.5+.5;
         if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
         vec2 p=(floor(q.xy/texel-.5)+.5)*texel;
         vec2 f=(q.xy-p)/texel;
         vec2 s=vec2(texel,0.);
         vec4 v=step(vec4(q.z-.00019),vec4(texture2D(shade,p).x,texture2D(shade,p+s.xy).x,texture2D(shade,p+s.yx).x,texture2D(shade,p+s.xx).x));
         return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
       }
       float grout(vec2 p){
         vec2 d=abs(fract(p+.5)-.5);
         return 1.-smoothstep(.012,.034+min(.06,fwidth(p.x)*.5),min(d.x,d.y));
       }
       void main(){
         vec3 v=cameraPosition-wp;
         float d=length(v);v=normalize(v);
         vec3 n=normalize(N);
         if(dot(v,n)<0.)n=-n;
         vec3 c=base;
         float gloss=.05,power=22.,env=.0,alpha=1.;
         vec2 p=abs(n.y)>.6?wp.xz:vec2(wp.x+wp.z,wp.y);
         float fine=noise2(p*75.)-.5;
         #ifdef MESHNET
           vec2 g=vec2(st.x+st.y,st.x-st.y)*6.;
           vec2 a=abs(fract(g+.5)-.5);
           if(min(a.x,a.y)>.043+min(.039,fwidth(g.x)*.1))discard;
           alpha=.88*(1.-smoothstep(.16,.75,max(fwidth(g.x),fwidth(g.y))));
           c*=.65+.35*step(a.x,a.y);
           gloss=.7;power=70.;env=.22;
         #elif defined(METAL)
           c*=.91+.15*noise2(vec2(p.x*2.,p.y*230.));
           gloss=1.1;power=128.;env=.44;
         #elif defined(ART)
           gloss=.77;power=78.;env=.14;
         #elif defined(PLASTIC)
           c*=.98+.035*fine;gloss=.46;power=62.;env=.075;
         #elif defined(TILE)
           c*=.87+.19*noise2(floor(p*5.)+.5);
           c=mix(c,vec3(.73,.84,.85),grout(p*5.)*.55);
           gloss=.76;power=110.;env=.13;
         #elif defined(POOL)
           vec2 t=wp.xz;
           float a=noise2(t*2.1+clock*.46),b=noise2(t*4.8-clock*.37);
           n=normalize(vec3(.24*(a-.5),1.,.28*(b-.5)));
           vec2 q=t*2.+vec2(a,b)*.42;
           float k=abs(sin(q.x*4.+q.y)+sin(q.y*5.-q.x*.9)+.55*cos(q.y*9.+clock));
           c+=vec3(.37,.56,.51)*(1.-smoothstep(.02,.19,k));
           gloss=1.8;power=190.;env=.28;alpha=.54;
         #elif defined(GLAZING)
           gloss=1.6;power=160.;env=.54;alpha=.26;
         #elif defined(FABRIC) || defined(BANNER)
           vec2 thread=sin(st*vec2(421.,407.));
           c*=.96+.037*thread.x*thread.y*(1.-smoothstep(.001,.008,length(fwidth(st))))+.078*fine;
           c*=1.-.12*(1.-smoothstep(.001,.009,abs(fract(st.x+.5)-.5)));
           gloss=.09;power=7.;
         #elif defined(GRASS)
           c*=.83+.1*step(.5,fract(wp.z/6.))+.22*fine+.14*noise2(wp.xz*1.4);
         #elif defined(LAMP)
           c+=night*vec3(2.4,2.1,1.9);
         #else
           c*=.98+.11*fine+.08*(noise2(p*1.65)-.5);
         #endif
         if(smoothArchitecture>.5){
           #if !defined(POOL) && !defined(GLAZING) && !defined(LAMP)
             c=mix(c,base,.78);
           #endif
           gloss=max(gloss,1.26);
           power=max(power,78.);
           env=max(env,.24);
         }
         float vis=shadow(n),nd=max(0.,dot(n,sun));
         vec3 amb=mix(vec3(.32,.36,.45),vec3(.61,.685,.81),n.y*.5+.5);
         #if defined(FABRIC) || defined(BANNER)
           amb+=.24*abs(dot(n,sun))*(1.-rain*.75);
         #endif
         amb*=mix(1.,mix(.67,1.,smoothstep(.025,.55,nd)*vis),smoothArchitecture);
         vec3 col=c*(amb+vis*nd*mix(vec3(.75,.71,.62),vec3(1.24,.64,.31),warm)*(1.-rain*.78));
         col*=mix(vec3(1.),vec3(.29,.38,.6),night);
         vec3 r=reflect(-v,n);
         #ifdef ART
           // Gallery strip lights remain on at night.
           vec3 key=normalize(vec3(.31,.91,.46));
           col+=c*(.21+.27*max(0.,dot(n,key))+.14*night);
           col+=vec3(1.,.89,.67)*.74*pow(max(0.,dot(r,key)),53.);
           col+=vec3(.22,.31,.36)*pow(1.-max(0.,dot(v,n)),3.);
         #endif
         float fres=pow(1.-max(0.,dot(n,v)),4.);
         #if defined(GLAZING) || defined(POOL)
           alpha+=fres*.44;
           col=mix(col,skyColor(r),env+.42*fres);
         #else
           vec3 sky=mix(vec3(.12,.17,.24),hazeColor(),smoothstep(-.4,.6,r.y));
           col=mix(col,sky,env*(.65+.6*fres)+.12*rain*max(n.y,0.));
         #endif
         col+=smoothArchitecture*fres*vec3(.26,.34,.45);
         col+=gloss*vis*pow(max(0.,dot(n,normalize(v+sun))),power)*(1.-rain*.84)*(1.-night);
         // Floodlight spill over the pitch.
         col+=c*night*vec3(.41,.47,.54)*(1.-smoothstep(10.,23.,wp.y))*(1.-smoothstep(21.,26.,abs(wp.x-101.)))*(1.-smoothstep(46.,55.,abs(wp.z-154.)));
         col=mix(col,hazeColor(),1.-exp(-max(d-8.,0.)*(.0017+.0035*rain)));
         if(smoothArchitecture>.5)col=polishHighlightRollOff(col);
         #ifdef LAMP
           if(smoothArchitecture>.5)col=max(col,mix(vec3(.93,.99,1.),hazeColor(),smoothstep(12.,140.,d)));
         #endif
         gl_FragColor=vec4(col,alpha);
       }`
   });
   mats.set(kind,m);return m;
 }
 const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
 let batches=new Map();
 function grid(kind,col,n,m,point,uv=(s,t)=>[s,t]){
   if(!batches.has(kind))batches.set(kind,{p:[],uv:[],c:[],i:[]});
   const b=batches.get(kind),base=b.p.length/3,color=rgb(col);
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const s=i/n,t=j/m;
     b.p.push(...point(s,t));b.uv.push(...uv(s,t));b.c.push(...color);
     if(i&&j){
       const a=base+(j-1)*(n+1)+i-1;
       b.i.push(a,a+1,a+n+1,a+n+1,a+1,a+n+2);
     }
   }
 }
 function geometry(b){
   const g=new THREE.BufferGeometry();
   for(const [k,data,size] of [["position",b.p,3],["uv",b.uv,2],["color",b.c,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(data,size));
   g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 let siteOffset=2;
 function add(mesh,range){
   const [x,z]=venueOffsets[siteOffset];
   mesh.position.set(x,0,z);
   scene.add(mesh);
   if(mesh.material.transparent||mesh.material===mats.get("MESHNET"))clear.push(mesh);
   if(range)lod.push({mesh,range});
 }
 function flush(range=0){
   for(const [kind,b] of batches)add(new THREE.Mesh(geometry(b),material(kind)),range);
   batches.clear();
 }
 function pipe(a,b,r,col=0xbecbd3,kind="METAL",sides=8){
   const d=V(...b).sub(V(...a)).normalize(),n=V(0,1,0);
   if(Math.abs(d.y)>.95)n.set(1,0,0);
   n.cross(d).normalize();const m=V().crossVectors(n,d);
   grid(kind,col,sides,1,(s,t)=>{
     const u=r*Math.cos(tau*s),v=r*Math.sin(tau*s);
     return [mix(a[0],b[0],t)+n.x*u+m.x*v,mix(a[1],b[1],t)+n.y*u+m.y*v,mix(a[2],b[2],t)+n.z*u+m.z*v];
   });
 }
 const pt=(u,r,y)=>{const [x,z]=arena.pose(u,r);return [x,y,z-154]};
 const white=0xf4f6f9,blue=0x1457b4,navy=0x16365b,silver=0xabc0cc;
 // Sweep one profile along all four tangent arcs. Split only at real portals.
 function band(r,y,R,Y,c,kind="STONE",u=0,v=32){
   grid(kind,c,Math.round((v-u)*16),1,(s,t)=>pt(mix(u,v,s),mix(r,R,t),mix(y,Y,t)),(s,t)=>[mix(u,v,s)*7,t*Math.hypot(R-r,Y-y)]);
 }
 band(0,.18,9.58,.18,0x459e68,"GRASS");
 band(9.58,.18,13.61,.18,0xd85840);
 band(13.61,.18,14,.18,0x405773);
 for(let j=0;j<=5;j++)band(9.6+j*.80,.19,9.65+j*.80,.19,white);
 for(const k of [-1,1]){
   for(let j=0;j<6;j++)pipe([101+k*9.62,.194,17+j*.32],[101+k*13.61,.194,17+j*.32],.035,white,"STONE",5);
   const line=(x,z,X,Z)=>pipe([101+x,.19,k*z],[101+X,.19,k*Z],.055,white,"STONE",6);
   line(-8.85,26,8.85,26);line(k*8.85,-26,k*8.85,26);
   line(-6,19.5,6,19.5);
   for(const s of [-1,1]){
     line(s*6,19.5,s*6,26);
     pipe([101+s*3,.18,k*26],[101+s*3,2.55,k*26],.077,white);
     pipe([101+s*3,2.55,k*26],[101+s*3,.18,k*27.6],.039,white);
     grid("MESHNET",white,1,1,(a,b)=>[101+s*3,.18+b*2.37,k*(26+1.6*a*(1-b))],(a,b)=>[a*(1-b)*1.6,b*2.37]);
   }
   pipe([98,2.55,k*26],[104,2.55,k*26],.078,white);
   grid("MESHNET",white,1,1,(s,t)=>[98+s*6,.18+2.37*t,k*(27.6-1.6*t)],(s,t)=>[s*6,t*2.37]);
 }
 pipe([92.15,.19,0],[109.85,.19,0],.05,white,"STONE",6);
 grid("STONE",white,80,1,(s,t)=>[101+(4+.11*t)*Math.cos(tau*s),.203,(4+.11*t)*Math.sin(tau*s)]);
 const chairs=[],rnd=randomSequence(4711);
 for(let j=0;j<12;j++){
   const r=14+j*.65,y=.18+j*.985;
   for(let bay=0;bay<16;bay++){
     const u=bay*2,v=u+2;
     const a=u+(arena.gate(u)?(j<4?.375:0):.125),b=v-(arena.gate(v)?(j<4?.375:0):.125);
     band(r,y,r,y+.985,navy,"STONE",a,b);
     band(r,y+.985,r+.65,y+.985,0x8096a8,"STONE",a,b);
     if(!arena.gate(u))for(let k=0;k<4;k++){
       const R=r+k*.1625,Y=y+k*.24625;
       band(R,Y,R,Y+.24625,0xd3dce4,"STONE",u-.125,u+.125);
       band(R,Y+.24625,R+.1625,Y+.24625,white,"STONE",u-.125,u+.125);
       if(k>0)for(const h of [u-.125,u+.125])bandSide(h,r,R,Y,y+.985);
     }
     const len=(b-a)*(bay%8<4?7:(r+.33)*pi/8),n=Math.floor(len/.54);
     for(let i=0;i<n;i++){
       const t=mix(a,b,(i+.5)/n),[x,Z,angle]=arena.pose(t,r+.32),z=Z-154;
       const stripe=Math.sin(t*1.57-j*.41);
       chairs.push([x,y+.985,z,angle,rnd()<.07?0xc3e7f6:stripe>.7?0x23abd9:stripe>-.28?0x1372ca:0x123f98]);
     }
   }
   if(j<4)for(const h of [3.625,4.375,19.625,20.375])bandSide(h,r,r+.65,.18,y+.985);
 }
 function bandSide(h,a,b,y,Y){
   grid("STONE",white,1,1,(s,t)=>pt(h,mix(a,b,s),mix(y,Y,t)));
 }
 // Underside and upper promenade
 band(16.6,3.65,21.8,11.52,0xb5c6d0);
 band(21.8,12,24,12,white);
 band(21.8,11.52,24,10.1,0xb0bfcc);
 band(24,10.1,24,12,white);
 band(24.065,10.4,24.065,11.45,blue,"METAL");
 for(const [a,b] of [[.375,3.4],[4.6,15.5],[16.5,19.52],[20.48,23.5],[24.5,31.625]]){
   band(23.84,12,23.84,13.22,0x94d8ed,"GLAZING",a,b);
   band(23.84,13.22,23.79,13.28,white,"METAL",a,b);
 }
 for(let i=0;i<32;i++){
   const u=i+.5;
   pipe(pt(u,23.4,0),pt(u,23.4,11.65),.24,white,"STONE",14);
   pipe(pt(u,23.4,5.35),pt(i,21.7,11.65),.12);
   pipe(pt(u,23.4,5.35),pt(i+1,21.7,11.65),.12);
   if(i%2===1&&![3,11,19].includes(i))grid("BANNER",i%4===1?blue:0xf54c29,14,20,(s,t)=>pt(i+.15+.65*s,24.17+.12*Math.sin(s*16+5*t),11.65-7.2*t));
 }
 const top=(u,r,h=0)=>pt(u,r,arena.roof(u,r)+h);
 grid("FABRIC",0xfcfbf7,512,12,(s,t)=>top(s*32,12.4+t*12),(s,t)=>[32*s,t*12]);
 for(const r of [12.4,24.4]){
   grid("METAL",white,512,1,(s,t)=>top(s*32,r,-.43*t));
   grid("LAMP",0xc4eeff,512,1,(s,t)=>top(s*32,r,-.43-.095*t));
 }
 for(let i=0;i<32;i++){
   for(let j=0;j<8;j++)pipe(top(i,12.4+j*1.5,-.1),top(i,13.9+j*1.5,-.1),.13,white);
   if(i%2===0)continue;
   const high=arena.roof(i,24.4)+4.8;
   pipe(pt(i,23.4,11.45),pt(i,24.5,high),.16,white,"METAL",12);
   pipe(pt(i,23.7,13),top(i,18,-.14),.12,white);
   for(const k of [-1,1]){
     pipe(pt(i,24.5,high),top(i+k,12.4),.043,silver);
     pipe(pt(i,24.5,high),top(i+k,24.4),.049,silver);
     pipe(top(i+k*.22,12.6,-.61),top(i,12.6,-.61),.117,white,"LAMP");
   }
 }
 flush();
 // A single moulded section is instanced across all seating rows.
 grid("PLASTIC",white,5,6,(s,t)=>{
   const row=[[.29,-.25],[.36,-.28],[.37,.02],[.44,.19],[.68,.22],[.81,.24],[.84,.23]][Math.round(t*6)];
   const x=s*2-1;
   return [x*.243,row[0]+x*x*(t<.5?.044:-.043),row[1]-x*x*.05];
 });
 grid("PLASTIC",0x53718c,1,1,(s,t)=>[(s-.5)*.17,.39*t,.11]);
 const seats=new THREE.InstancedMesh(geometry(batches.get("PLASTIC")),material("PLASTIC"),chairs.length);
 batches.clear();
 chairs.forEach(([x,y,z,a,c],i)=>{
   seats.setMatrixAt(i,new THREE.Matrix4().makeRotationY(pi/2-a).setPosition(x,y,z));
   seats.setColorAt(i,new THREE.Color(...rgb(c)));
 });
 add(seats,104);
 for(const [x,z,a,b] of plazas){
   siteOffset=x===101?2:4;
   function oval(r,y,R,Y,c,kind="TILE"){
     grid(kind,c,128,1,(s,t)=>[x+mix(r,R,t)*a*Math.cos(tau*s),mix(y,Y,t),z+mix(r,R,t)*b*Math.sin(tau*s)]);
   }
   oval(1,0,1,.29,0xdcedef);
   oval(1,.29,.88,.29,0xf9f9ea);
   oval(.88,.29,.88,.11,0x28a7bc);
   oval(0,.11,.88,.11,0x39bec6);
   oval(0,.255,.88,.255,0x20b1c7,"POOL");
   for(let k=0;k<3;k++){
     const X=x+(k-1)*a*.43;
     pipe([X,.12,z],[X,.37,z],.16,silver,"METAL",24);
     for(let i=0;i<8;i++)grid("POOL",0xb2fcff,6,16,(s,t)=>{
       const l=i*tau/8,r=.032*Math.sin(tau*s);
       return [X+Math.cos(l)*(t+.1)+r,.32+4*t*(1-t)*(k===1?1.5:.81)+.032*Math.cos(tau*s),z+Math.sin(l)*(t+.1)+r];
     });
   }
   flush();
 }
 // Road and paving now share the continuous ground texture.
 siteOffset=2;
 for(const k of [-1,1]){
   pipe([128.3+1.87*k,12,-31],[128.3+1.87*k,23.35,-15],.107,white);
   pipe([128+1.88*k,12,4],[128+1.88*k,.14,27.77],.09,white);
   pipe([128.75,23.35,-13+1.67*k],[139.83,27.98,-13+1.67*k],.13,white);
   pipe([131.4,11.67,-13+1.67*k],[128.86,23.18,-13+1.67*k],.19,white);
   pipe([131.4,11.67,-13+1.67*k],[137,26.38,-13+1.67*k],.17,white);
 }
 flush();
 // Arched skylight over the south shopping arcade.
 siteOffset=4;
 const arch=(x,t)=>[x,27.12+6.4*Math.sin(pi*t),104+13.55*Math.cos(pi*t)];
 grid("GLAZING",0x95d3ee,1,44,(s,t)=>arch(108*s-54,t));
 for(let i=-12;i<=12;i++)for(let j=0;j<22;j++)pipe(arch(i*4.5,j/22),arch(i*4.5,(j+1)/22),.097,white);
 for(let j=1;j<10;j++)pipe(arch(-54,j/10),arch(54,j/10),.058,silver);
 flush();
 siteOffset=0;
 // Sweep the same depth profile used by the collision sampler. Each building
 // owns its strips so the renderer can cull them with the outer-wall LOD.
 const envelopes=[];
 for(const b of w.buildings){
   for(const wing of b.wings){
     const {span,shift,curve,point,y,f,style,above,below}=wing;
     const n=10;
     const sample=(s,t,h)=>point(shift+span*(2*s-1),curve(2*s-1)*t,h);
     const edge=(a,A,c,from=0,to=1,N=n)=>grid("STONE",c,N,1,(s,t)=>sample(mix(from,to,s),1,y+mix(a,A,t)));
     const slab=(h,other)=>{
       // One shared plate in repeated floors. Cover both outlines at setbacks.
       const same=other&&other.depth===wing.depth&&other.shift===shift&&other.span===span;
       if(same&&h>y)return;
       const H=h+(h>y?-.052:!h?.012:0);
       grid("STONE",0xe8e8e3,n,1,(s,t)=>sample(s,t,H));
       grid("STONE",0xbcc8d1,n,1,(s,t)=>sample(s,t,H-.26));
       edge(H-y-.43,H-y+.04,white);
       for(const k of [0,1])grid("STONE",white,1,1,(s,t)=>sample(k,s,H-.42*t));
     };
     slab(y,below);slab(y+4,above);
     const bandColor=b.use===3?0x334666:b.zone===4?0x2b425b:b.accent;
     edge(y?.04:.052,.22,f%4===0?bandColor:white);
     edge(3.32,above&&above.depth===wing.depth&&above.shift===shift&&above.span===span?3.57:3.518,f%4===0?bandColor:0x677a88);
     // Deep white end walls, with the gallery cut open along the centre.
     const ratio=wing.ratio;
     for(const k of [-1,1]){
       const start=k<0?0:1-ratio;
       edge(.22,3.32,white,start,start+ratio,4);
       const u=shift+k*span*(1-2*ratio);
       grid("STONE",0xb5c3d1,1,1,(s,t)=>point(u,curve(k*(1-2*ratio))-.27*s,y+.22+t*3.1));
     }
   }
   if(batches.size){
     const mesh=new THREE.Mesh(geometry(batches.get("STONE")),material("STONE"));
     add(mesh);envelopes.push({b,mesh});batches.clear();
   }
 }
 // Display pieces are streamed only near office lots. Position relative
 // to each room's actual floor instead of stacking an object on the roof.
 const displays=[];
 for(const b of w.buildings){
   if(!b.owner)continue;
   for(const [f,room] of b.plans.entries()){
     const y=f*4;
     if(room.helix){
       const hel=(i,s)=>[b.x+5.2+.7*s*Math.sin(i*.32),y+.38+i*.102,b.z+5.25+.7*s*Math.cos(i*.32)];
       for(let j=0;j<28;j++){
         for(const k of [-1,1])pipe(hel(j,k),hel(j+1,k),.066,k>0?0x00b1af:0x2c599d,"PLASTIC",6);
         if(j%2===0)pipe(hel(j,1),hel(j,-1),.033,0xeadc9f,"METAL",6);
       }
     }
     if(room.car){
       for(const s of [-1,1])for(const k of [-1,1]){
         const x=b.x+5.89+1.48*s,z=b.z+6+.85*k;
         pipe([x,y+.76,z],[x,y+.76,z+.27*k],.461,0x192333,"PLASTIC",24);
         for(const [r,c] of [[.46,0x192333],[.32,0xabbcc4],[.16,0x232733]])
           grid("PLASTIC",c,24,1,(a,t)=>[x+r*t*Math.cos(tau*a),y+.76+r*t*Math.sin(tau*a),z+(.28+(.46-r)*.06)*k]);
       }
     }
   }
   for(const [kind,batch] of batches){
     const mesh=new THREE.Mesh(geometry(batch),material(kind));add(mesh);displays.push({b,mesh});
   }
   batches.clear();
 }
 const revolving=[];
 function rotate(x,z){
   for(const [kind,b] of batches){
     const g=geometry(b);g.translate(-x,0,-z);
     const mesh=new THREE.Mesh(g,material(kind));mesh.position.set(x,0,z);
     add(mesh);revolving.push(mesh);
   }
   batches.clear();
 }
 function disc(x,y,z,r,col){
   const outer=Array.from({length:96},(_,i)=>new THREE.Vector2(Math.cos(i*tau/96)*r,Math.sin(i*tau/96)*r));
   const hole=[[1.25,1.07],[1.25,4.17],[7.6,4.17],[7.6,1.07]].map(a=>new THREE.Vector2(...a));
   const pts=[...outer,...hole];
   const b={p:[],uv:[],c:[],i:THREE.ShapeUtils.triangulateShape(outer,[hole]).flat()};
   for(const p of pts){b.p.push(x+p.x,y,z+p.y);b.c.push(...rgb(col));b.uv.push(p.x,p.y)}
   add(new THREE.Mesh(geometry(b),material("STONE")));
 }
 landmarks(w,{grid,pipe,flush,disc,rotate});
 for(const b of w.sites)if(b.place.reach){
   const {r,reach,sign,y}=b.place;
   grid("METAL",silver,1,1,(s,t)=>[b.x+(s-.5)*3.4,y,b.z+sign*(r-1+t*(reach+1))]);
   grid("STONE",white,1,1,(s,t)=>[b.x+(s-.5)*7.1,y,b.z+sign*(r+reach+(t-.5)*5.5)]);
   flush();
 }
 // Circular turbine grilles replace the box approximation at every building.
 for(const b of w.buildings)if(!b.place)for(const k of [-1,1]){
   const x=b.x+6.6*k,z=b.z+6.5*k,y=b.h+1.61;
   const circle=(r,h,R,H,c)=>grid("METAL",c,32,1,(s,t)=>[x+mix(r,R,t)*Math.cos(tau*s),y+mix(h,H,t),z+mix(r,R,t)*Math.sin(tau*s)]);
   circle(0,-.042,.86,-.042,0x112637);circle(.89,-.06,.89,.1,0x82919b);
   circle(.89,.1,.8,.1,silver);circle(.8,.1,.8,-.04,navy);
   circle(0,.115,.18,.09,white);
 }
 flush();
 const exhibition=artCollection(scene,w,{grid,pipe,take(){
   const result=Array.from(batches,([kind,b])=>[geometry(b),material(kind)]);
   batches.clear();return result;
 }});
 return {
   beforeBake(){for(const {mesh} of envelopes)mesh.visible=true;for(const o of clear)o.visible=false},
   afterBake(){for(const o of clear)o.visible=true},
   update(p){exhibition(p);for(const {b,mesh} of displays)mesh.visible=dist(b,p)<36;for(const m of revolving)m.rotation.y=spinRate*(state==="menu"?performance.now()/1000:run.time);for(const {b,mesh} of envelopes)mesh.visible=b.outer.visible;for(const {mesh,range} of lod)mesh.visible=Math.hypot(p.x-101,p.z-154,Math.max(p.y-18,0))<range}
 };
}
