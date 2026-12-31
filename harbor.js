"use strict";
// Baked coastal mesh. One material for limestone cliffs, evergreens and hulls.
function harborScene(scene,light,w,box,beam,label){
 const random=randomSequence(531),pos=[],rgb=[],normals=[];
 const chalk=0xf4efe1,slate=0x162d40,teak=0xc49a6e,steel=0x949ea5;
 function tri(a,b,c,col,lum=1){
   const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   for(const p of [a,b,c]){
     pos.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
     rgb.push((col>>16)*lum/255,(col>>8&255)*lum/255,(col&255)*lum/255);
   }
 }
 function quad(a,b,c,d,col,lum){tri(a,b,c,col,lum);tri(a,c,d,col,lum)}
 function pine(x,y,z,size,tall=false,compact=false,street=false,angle=0){
   const h=size*(tall?1.6:1),r=size*(street?.18:tall?.113:.49);
   const tone=[0x305748,0x46674c,0x284c40,0x6a804d][Math.floor(random()*4)];
   // Clustered crowns near the coast. Distant slopes use the light silhouette.
   if(y===0){
     const tree=randomSequence(Math.floor((x+997)*571+z*37));
     if(!compact){
       const span=r*1.42;
       if(!w.streets.offRoad(x,z,span)||w.around(x,z,span).some(o=>o.hi>.05&&o.lo<h*1.1))return;
     }
     if(street){
       const dx=Math.cos(angle),dz=Math.sin(angle);
       box(x,.14,z,5.08,.28,1.64,0xc3ccce,0,-angle);
       box(x,.288,z,4.85,.034,1.42,0x364933,0,-angle);
       for(let j=-4;j<=4;j++){
         const u=x+dx*.54*j,v=z+dz*.54*j;
         const ht=j===0?.28:.42+tree()*.32;
         box(u,ht/2+.28,v,.56,ht,1.16,j%2?0x548359:0x426e4a,0,-angle);
         w.solid(u,.31,v,.54*Math.abs(dx)+1.38*Math.abs(dz),.62,.54*Math.abs(dz)+1.38*Math.abs(dx),"prop");
       }
     }
     const trunk=street?.72:.46;
     w.solid(x,h*trunk/2,z,.29,h*trunk,.29,"tree");
     const clusters=tall?2:compact?4:6;
     for(let k=0;k<clusters;k++){
       const a=k*2.4,offset=k&& !tall?.55*r:0;
       const cx=x+offset*Math.cos(a),cz=z+offset*Math.sin(a);
       const cy=y+h*(street?(k?.72+tree()*.064:.855):tall?.43+.21*k:k?.57+tree()*.15:.81);
       const radius=r*(tall?1-k*.17:.51+tree()*.22),depth=h*(street?.158:tall?.31:.23);
       // Two overlapping sections follow the crown without a ground-level wall.
       w.solid(cx,cy,cz,radius*1.75,depth*1.15,radius*1.75,"foliage");
       w.solid(cx,cy,cz,radius*1.07,depth*1.86,radius*1.07,"foliage");
       const ring=(i,j)=>{
         const u=i*Math.PI/4,v=j*Math.PI/4;
         const jitter=1+.154*Math.sin(i%8*43+j*5+k*37);
         return V(cx+radius*Math.sin(v)*Math.cos(u)*jitter,cy+depth*Math.cos(v)*jitter,cz+radius*Math.sin(v)*Math.sin(u)*jitter);
       };
       for(let i=0;i<8;i++)for(let j=0;j<4;j++)
         quad(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),tone,(1.32-.18*j)*(.87+.25*tree()));
       if(k&& !tall)beam(V(x,h*.23,z),V(cx,cy,cz),.11,0x574834);
     }
     box(x,h*trunk/2,z,.24,h*trunk,.24,0x514338);return;
   }
   const point=(i,t,r)=>V(x+Math.sin(i*1.0472)*r,y+t*h,z+Math.cos(i*1.0472)*r);
   for(let i=0;i<6;i++){
     const a=point(i,.41,r),b=point(i+1,.41,r);
     tri(a,b,point(i,1,0),tone,.78+random()*.34);
     tri(b,a,point(i,.1,0),tone,.63);
   }
   if(size>3)box(x,y+.14*h,z,.17,h*.3,.17,0x604937);
 }
 // Three craggy ridges. Near slopes blend into the walkable strip.
 const wave=(x,z)=>Math.sin(.019*x+.016*z)*.47+Math.cos(.039*z-.021*x)*.26+
   Math.sin(x*.061-z*.042)*.14+Math.sin(z*.16+x*.09)*.07;
 {
   const field=(u,v)=>{
     const x=u,z=ridge(x)-v;
     const y=v<=114?foothill(x,z):114*(.36+.08*Math.cos(x*.045))+
       (186+wave(x,z)*94+47*Math.cos(u*.013))*Math.sin((v-114)/236*Math.PI);
     return V(x,y,z);
   };
   for(let i=-972;i<972;i+=6)for(let j=0;j<348;j+=6){
     const a=field(i,j),b=field(i+6,j),c=field(i+6,j+6),d=field(i,j+6);
     const grade=Math.max(Math.abs(a.y-c.y),Math.abs(b.y-d.y));
     const karst=grade>6.8||a.y>190+wave(i,j)*40;
     const t=wave(i*2.9,j*3.1);
     quad(a,b,c,d,karst?(t>.2?0xc6bba4:0xaaa99e):t>0?0x294c40:0x556b42,.89+random()*.11+t*.16);
     if(!karst&&a.y>8&&random()<.28)pine(a.x,a.y-1,a.z,2+random()*4);
   }
 }
 // Coastal ribbons share the exact crest sampled by the player.
 for(let x=-656;x<656;x+=2){
   const shore=quay(x),next=quay(x+2);
   const a=V(x,.06,shore),b=V(x+2,.06,next);
   quad(a,b,V(x+2,-6,next),V(x,-6,shore),0x928a74);
   quad(a,b,V(x+2,.06,next-5),V(x,.06,shore-5),0xd9c7ab);
   quad(V(x,.082,shore),V(x+2,.082,next),V(x+2,.082,next-.32),V(x,.082,shore-.32),chalk);
   if(Math.abs(x)<77||w.marina.boats.some(o=>Math.abs(o.x-x)<o.len*.5+3))continue;
   if(x%6===0&&w.nearest(x,shore-7).z<shore-21){
     pine(x,0,shore-6,3+random()*4,random()<.57);
     if(x%18===0){
       box(x,2.55,shore-4.78,.1,5.1,.1,steel);
       box(x,5.1,shore-4.33,.38,.13,1.08,chalk);
       box(x,5,shore-4.28,.34,.055,.94,0xfffefe);
     }
   }
   if(Math.sin(x*.033)>.12){
     for(let j=0;j<4;j++){
       const q=random()*1.7;
       box(x+random()*2,-.75+random()*.26,shore+q*1.25,1.4+random(),.63+random(),1.1+random(),j%2?0x756f63:0x918875,random(),random(),random());
     }
   }
 }
 for(const {x,z,h,tall,street,angle} of w.streets.trees){
   pine(x,0,z,h,tall,true,street,angle);
 }
 // A distant island ridge runs parallel to the shipping channel.
 for(let x=-980;x<980;x+=10)for(let z=650;z<990;z+=10){
   const island=(u,v)=>V(u,-16+Math.sin((v-650)*Math.PI/340)*(87+wave(u,v)*64+38*Math.sin(u*.011)),v);
   quad(island(x,z),island(x+10,z),island(x+10,z+10),island(x,z+10),0x425f5c);
 }
 for(const part of w.marina.fittings)box(...part);
 for(const d of w.marina.steps){
   box(d.x,d.y,d.z,d.w,d.h,d.d,chalk);
   box(d.x,d.hi+.005,d.z,d.w,.024,d.d*.95,teak);
 }
 for(const r of w.marina.ramps){
   box(r.x,r.y-.09,r.z,r.width,.18,Math.hypot(r.rise,r.len),teak,-Math.atan2(r.rise,r.len));
   for(const s of [-1,1]){
     const x=r.x+s*(r.width/2-.08);
     beam(V(x,r.base+.8,r.n),V(x,r.base+r.rise+.8,r.s),.055,chalk);
     for(let j=0;j<=4;j++)box(x,r.base+.4+j*r.rise/4,r.n+r.len*j/4,.055,.8,.055,steel);
   }
 }
 for(const d of w.marina.decks){
   box(d.x,d.y,d.z,d.w,d.h,d.d,teak);
   for(const s of [-1,1]){
     const h=d.w>d.d;
     box(d.x+(h?0:s*d.w/2),d.hi-.045,d.z+(h?s*d.d/2:0),h?d.w:.16,.19,h?.16:d.d,chalk);
   }
   for(let i=5;i<d.w;i+=9)if(!w.marina.boats.some(b=>Math.abs(d.l+i-b.exit)<2))box(d.l+i,d.hi+.18,d.n+.19,.19,.36,.24,slate);
 }
 for(const {x,z,dir,len,variant,S} of w.marina.boats){
   const paint=[0xf5f3eb,0x203444,0xb0b9bd][variant],glass=0x122639,ice=0xf6f6f1;
   const P=(u,y,v)=>V(x+dir*u*S,y*S,z+v*S);
   const bar=(u,y,v,a,h,d,c,rx=0,rz=0)=>box(x+dir*u*S,y*S,z+v*S,a*S,h*S,d*S,c,rx,0,dir*rz);
   const tube=(a,b,t,c)=>beam(a,b,t*S,c);
   // Sections through a plumb transom, flared bow, waterline and sheer stripe.
   const sections=[[-40,4.8],[-39.4,5.6],[-37,5.9],[-34,6.35],[-30,6.92],[-22,7.3],[-8,7.48],[9,7.36],[20,6.96],[26,6.28],[31,5.14],[35,3.44],[38,1.66],[40,.18]];
   for(let j=1;j<sections.length;j++){
     const [u,r]=sections[j-1],[v,s]=sections[j];
     const height=t=>t<=-35?1.22:t< -33?2.4:3.45+Math.pow(Math.max(0,(t-22)/18),2)*1.98;
     const A=height(u),B=height(v);
     for(const k of [-1,1]){
       const a=(h,d)=>P(u,h,k*d*r),b=(h,d)=>P(v,h,k*d*s);
       quad(a(-3,.67),b(-3,.67),b(-.28,.94),a(-.28,.94),0x1e3947);
       quad(a(-.28,.94),b(-.28,.94),b(B,1),a(A,1),paint);
       quad(a(A,1),b(B,1),b(Math.min(B,3.45),0),a(Math.min(A,3.45),0),teak);
       tube(a(A,1),b(B,1),.16,ice);
       if(u>=-34){
         tube(a(A-.46,1.004),b(B-.46,1.004),.115,slate);
         if(!(k<0&&u<=-22&&v>=-26)){
         tube(a(A+.94,1),b(B+.94,1),.06,steel);
         tube(a(A+.49,1),b(B+.49,1),.038,steel);
         const n=Math.ceil((v-u)/1.82);
         for(let i=0;i<n;i++){
           const p=a(A,1).lerp(b(B,1),i/n);
           tube(p,p.clone().add(V(0,.94*S,0)),.046,steel);
         }
         }
         if(v<35){
           for(let i=0;i<Math.ceil((v-u)/3);i++){
             const p=(i+.12)/Math.ceil((v-u)/3),q=(i+.89)/Math.ceil((v-u)/3);
             const port=(t,h)=>P(mix(u,v,t),h,k*mix(r,s,t)*.996);
             quad(port(p,1),port(q,1),port(q,1.78),port(p,1.78),glass);
           }
         }
       }
     }
   }
   bar(-37,1.1,0,5.9,.24,10.5,teak);
   bar(-39.98,.04,0,.12,2.3,9.6,paint);
   bar(-34.4,2.26,0,.4,2.3,7,glass);
   // Teak beach club with infinity pool, sun pads and transom lounges.
   bar(-30,3.54,0,7.8,.18,5.2,ice);
   bar(-30,3.65,0,7.4,.045,4.8,0x37abb2);
   for(const k of [-1,1])for(let i=0;i<3;i++){
     bar(-31.8+i*2.4,3.68,k*5,2.1,.41,.94,0xe5dcc6);
     bar(-31.16+i*2.4,3.97,k*5,.8,.19,.94,chalk,0,.31);
   }
   const levels=yachtLevels(variant);
   let base=3.45;
   for(const [u,h,l,wid] of levels){
     const lo=u-l/2,hi=u+l/2,r=wid/2;
     // Rounded decks with stepped aft overhangs and swept panoramic glazing.
     const outline=(cut,rr,left,right,y,fn)=>{
       for(const k of [-1,1]){
         const rail=[[left,0],[left,r*.63],[left+.48,r*.84],[left+1.6,r],[right-4,r],[right-2,r*.92],[right-.55,r*.68],[right,r*.31],[right,0]];
         for(let i=1;i<rail.length;i++){
           const p=([a,d],t)=>P(a+cut*t,y+t*rr,d*k*(1-.045*t));
           fn(p(rail[i-1],0),p(rail[i],0),p(rail[i],1),p(rail[i-1],1));
         }
       }
     };
     outline(0,.42,lo,hi,h-.42,(a,b,c,d)=>{
       quad(a,b,c,d,ice);tri(c,d,P(u,h,0),teak);
       tube(a,b,.08,steel);
       tube(d.clone().add(V(0,.83*S,0)),c.clone().add(V(0,.83*S,0)),.055,steel);
       const n=Math.ceil(d.distanceTo(c)/(1.9*S));
       for(let j=0;j<n;j++){const t=d.clone().lerp(c,j/n);tube(t,t.clone().add(V(0,.83*S,0)),.042,steel)}
     });
     const left=base===3.45&&dir===1&&S>=.8?-10:lo+6,right=hi-.67;
     outline(-1.1,h-base-1.22,left,right,base+.78,(a,b,c,d)=>{
       quad(a,b,c,d,glass);
       const n=Math.ceil(a.distanceTo(b)/(2.25*S));
       for(let j=0;j<n;j++)tube(a.clone().lerp(b,j/n),d.clone().lerp(c,j/n),.071,steel);
     });
     outline(0,.8,left,right,base,(a,b,c,d)=>quad(a,b,c,d,ice));
     for(const k of [-1,1]){
       if(k>0||base!==3.45)bar(lo+3,base+1.38,k*(r-.43),.48,3.08,.47,ice,0,-.46);
       bar(right-4,base+1.44,k*(r-.015),.38,2.99,.25,ice,0,.39);
       bar(lo+2.5,h+.36,k*(r-.94),2.69,.71,1.09,0xe4dcca);
       for(let i=0;i<5;i++)bar(lo+1+i*.82,h-.45,k*(r-.43),.26,.08,.17,0xffffec);
     }
     base=h;
   }
   // Bridge, radar arch, paired radomes, whip aerials and navigation lights.
   for(const k of [-1,1]){
     bar(.8,base+1.88,k*1.78,.92,4.55,.53,ice,0,.45);
     bar(-1,base+4,k*1.75,4.1,.33,1.12,ice);
     for(let j=0;j<10;j++)for(let i=0;i<14;i++){
       const orb=(a,b)=>P(-1+Math.cos(a*.449)*Math.sin(b*.314),base+5.1+Math.cos(b*.314),k*1.85+Math.sin(a*.449)*Math.sin(b*.314));
       quad(orb(i,j),orb(i+1,j),orb(i+1,j+1),orb(i,j+1),ice);
     }
     bar(-.9,base+6.45,k*.65,.065,5.9,.065,steel);
     bar(0,base+4.25,k*2.65,.14,.21,.25,k>0?0xff311b:0x69e8a9);
   }
   bar(-.45,base+4.08,0,2.7,.55,5.6,ice);
   bar(-.4,base+6.8,0,.24,.22,4.92,slate);
   bar(-.5,base+7.4,0,.18,6.82,.18,glass);
   bar(-39,2.68,0,.06,3,.06,steel);
   tri(P(-39,4.18,0),P(-39,3.31,0),P(-41.3,3.88,.48),0xc64535);
 }
 const geo=new THREE.BufferGeometry();
 for(const [name,array] of [["position",pos],["normal",normals],["color",rgb]])geo.setAttribute(name,new THREE.Float32BufferAttribute(array,3));
 const mat=new THREE.ShaderMaterial({uniforms:light.basic.uniforms,side:THREE.DoubleSide,vertexColors:true,
 vertexShader:`varying vec3 c,n,p;
 void main(){c=color;n=normal;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 c,n,p;uniform vec3 sun;uniform float night,warm,rain;
 void main(){
 vec3 N=gl_FrontFacing?n:-n;
 float d=length(cameraPosition-p);
 vec3 fog=mix(vec3(.75,.83,.94),vec3(.97,.7,.56),warm);
 fog=mix(fog,vec3(.08,.13,.24),night);
 float strata=.94+.06*sin(p.y*3.+p.x*.53+sin(p.z*.37)*5.);
 vec3 tone=c*mix(1.,strata,smoothstep(10.,30.,p.y))*(vec3(.46,.53,.64)+max(0.,dot(N,sun))*vec3(.68,.59,.49)*(1.-rain*.67));
 tone*=1.-.82*night;
 gl_FragColor=vec4(mix(tone,fog,1.-exp(-d*(.00119+.0018*rain))),1.);
 }`});
 scene.add(new THREE.Mesh(geo,mat));
}
