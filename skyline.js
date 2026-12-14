"use strict";
// Faceted curtain walls, shell structures and distant coastal towers.
// Build the shells as triangles rather than scaling boxes at each floor.
function skyline(scene,uniforms,w){
 const positions=[],colors=[],kinds=[],normals=[],seed=randomSequence(664);
 const ice=0xf4f8ff,ink=0x172745,steel=0x435c7d;
 function tri(a,b,c,col,k){
   const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   for(const p of [a,b,c]){
     positions.push(p.x,p.y,p.z);colors.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255);
     normals.push(n.x,n.y,n.z);kinds.push(k);
   }
 }
 function quad(a,b,c,d,col,k=0){tri(a,b,c,col,k);tri(c,d,a,col,k)}
 function blade(a,b,thick,depth,color,k=0){
   const v=b.clone().sub(a).normalize(),u=v.clone().cross(depth).normalize().multiplyScalar(thick*.5);
   const l=a.clone().sub(u),r=a.clone().add(u),m=b.clone().add(u),n=b.clone().sub(u);
   quad(l,r,m,n,color,k);quad(l.clone().add(depth),r.clone().add(depth),m.clone().add(depth),n.clone().add(depth),color,k);
   quad(l,n,n.clone().add(depth),l.clone().add(depth),color,k);
   quad(r,m,m.clone().add(depth),r.clone().add(depth),color,k);
 }
 for(const b of w.buildings){
   const {x,z,h,zone,index,accent}=b;
   if(b.buildingSite||b.index%3!==1&&b.zone!==4)continue;
   const shape=zone===4?[0,2,4,3][index%4]:(index*7+zone*3)%6;
   const paint=zone===4?[0x17335a,0x335cd9,0xe64a19,0x202e71][index%4]:accent;
   for(let face=0;face<4;face++){
     const sign=face<2?1:-1,along=face%2;
     const P=(u,y,d)=>along?V(x+u,y,z+sign*d):V(x+sign*d,y,z+u);
     const depth=P(0,0,.42).sub(P(0,0,0));
     if(face===1||face===3||face===2&&index%2||Math.abs(z)<69&&(x===64&&face===0||x===-64&&face===2))continue;
     for(const s of [-1,1]){
       if(face===1&&s===-1)continue;
       if((shape===0||shape===3)&&s===-1&&face!==2)continue;
       const maxH=Math.min(GOAL,h+(index===60?0:[5,1,0,7,3,2][shape]));
       const profile=[
         [[10.72,3,11.44],[7.3,h*.53,14.4],[3.88,maxH,12.5]],
         [[4.5,3.6,11.55],[9.62,h*.31,13.8],[6.85,h*.79,14.1],[4.5,maxH,11.55]],
         [[8.8,2,11.8],[8.8,h*.55,11.8],[4.2,h*.67,13.7],[4.2,h,13.7]],
         [[5.7,1,11.55],[3.8,h*.3,12.9],[9.6,maxH,13.4]],
         [[8,2,11.6],[4.65,h*.33,13.7],[4.65,h*.72,13.7],[8,h,11.6]],
         [[4.4,4,11.7],[4.4,h*.55,13.2],[9.4,h*.93,14.2],[10.65,h+2,11.6]]
       ][shape];
       const outer=(p,k)=>P(s*11.37,p[1]+(k===profile.length-1?(shape===0?-4:shape===3?-7:0):0),p[2]);
       const inner=p=>P(s*p[0],p[1],p[2]);
       for(let i=1;i<profile.length;i++){
         const a=profile[i-1],d=profile[i],A=inner(a),B=outer(a,i-1),C=outer(d,i),D=inner(d);
         const material=shape===3||shape===1?steel:ice;
         const style=(shape===3||shape===1)?1:0;
         quad(A,B,C,D,material,style);
         quad(B,C,P(s*11.37,C.y,10.6),P(s*11.37,B.y,10.6),ice);
         quad(A,D,P(s*d[0],d[1],10.95),P(s*a[0],a[1],10.95),ink);
         blade(A,D,shape===0?1.14:.58,depth,shape===0?paint:ice);
         blade(B,C,.39,depth,ice);
         if(i===profile.length-1){
           quad(C,D,P(s*d[0],d[1],10.95),P(s*11.37,C.y,10.6),ice);
           blade(C,D,.52,depth,ice,2);
         }
         if(style===1){
           const p=A.clone().lerp(B,.17),q=D.clone().lerp(C,.17);
           blade(p,q,.13,depth,0xabcfff,2);
         }
       }
       if(index===60){
         const c=P(10.3*s,0,11.8);
         blade(c,P(10.3*s,h+3,11.8),.66,depth,ice);
         blade(P(9.7*s,0,11.8),P(9.7*s,h+3,11.8),.23,depth,index===60?RED:0x497fff,2);
       }
     }
     if(shape===2||shape===4||index===60){
       const y=h-(index===60?9:5);
       for(const dy of [0,.62,1.24]){
         const l=P(-10.7,y+dy,11.95),r=P(10.7,y+dy,11.95);
         if(face!==1)blade(l,r,.29,depth,ice,dy===0?2:0);
       }
     }
   }
   // A swept crown with an open central notch preserves the landing.
   if(shape===0&&index%4===2&&zone!==4){
     const apex=h+3.4;
     for(const s of [-1,1]){
       const a=V(x+s*10.8,h,z-10.8),c=V(x+s*10.8,apex,z+6);
       const d=V(x+s*10.8,h,z+10.8);
       tri(a,c,d,paint,0);
       blade(a,c,.8,V(-s*1.4,0,0),ice);blade(c,d,1.1,V(-s*1.4,0,0),ice);
       w.solid(x+s*10.61,h+1,z+6,.4,2,4);
     }
   }
 }
 // Finer, tapered skyline on the opposite shore.
 for(let i=0;i<310;i++){
   const a=seed()*Math.PI*2,r=295+seed()*178,x=r*Math.sin(a),z=r*Math.cos(a);
   const h=28+seed()**2*146,size=5+seed()*12,count=[4,6,8,16][i%4],angle=Math.round(seed()*8)*Math.PI/4;
   const scheme=[0x354971,0x24365a,0xbfcbd8,0x455271][i%4];
   const ring=(j,t)=>{
     const theta=angle+j/count*Math.PI*2;
     const tilt=i%3===0?Math.sin(theta)*.13*t:0;
     const k=size*(1-(i%5===0?.17:0)*t);
     return V(x+k*Math.cos(theta)+t*size*.37,(t+tilt)*h-5,z+k*Math.sin(theta));
   };
   for(let j=0;j<count;j++){
     const l=ring(j,0),r=ring(j+1,0),p=ring(j+1,1),q=ring(j,1);
     quad(l,r,p,q,scheme,1);tri(q,p,V(x+size*.37,h-5,z),ice,0);
     if(j%2===0)blade(l,q,.74,V(0,0,.26),ice,0);
     blade(p,q,1,V(0,.4,0),i%7===0?RED:ice,2);
   }
 }
 const geo=new THREE.BufferGeometry();
 for(const [key,array,num] of [["position",positions,3],["normal",normals,3],["base",colors,3],["kind",kinds,1]])
   geo.setAttribute(key,new THREE.Float32BufferAttribute(array,num));
 const mat=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
 vertexShader:`attribute vec3 base;attribute float kind;varying vec3 wp,tint,n;varying float style;
 void main(){wp=position;tint=base;style=kind;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:skyGLSL+`
 varying vec3 wp,tint,n;varying float style;
 uniform sampler2D shade;uniform mat4 sunVP;
 void main(){
   vec3 eye=cameraPosition-wp,N=gl_FrontFacing?n:-n;
   float d=length(eye);
   vec3 p=(sunVP*vec4(wp+.09*N,1.)).xyz*.5+.5;
   float vis=max(abs(p.x-.5),abs(p.y-.5))>.49?1.:step(p.z-.00019,texture2D(shade,p.xy).x);
   float diff=max(0.,dot(N,sun))*vis;
   vec3 color=tint*(vec3(.47,.55,.68)+diff*mix(vec3(.67,.61,.53),vec3(1.,.48,.14),warm));
   color*=1.-vec3(.81,.78,.68)*night;
   float u=(wp.x+wp.z)*.51;
   if(style>.5&&style<1.5){
     vec3 r=reflect(-normalize(eye),N);
     vec2 tile=vec2(u,wp.y*.28);
     float rnd=fract(sin(dot(floor(tile),vec2(75.71,1.97)))*4832.);
     color=mix(color,hazeColor()*(.32+.32*r.y+.25*rnd),.5);
     if(fract(tile.y)>.92||fract(tile.x)>.97)color*=.62;
     else if(rnd>.61)color+=night*(.45+.4*rnd)*mix(vec3(.58,.78,1.),vec3(1.,.79,.53),step(.86,rnd));
   }
   if(style>1.5)color+=tint*(.37+night*.94);
   color+=(noise2(wp.xy*8.+wp.z)-.5)*.025;
   float fog=1.-exp(-d*(.0016+.002*rain)-d*d*.000006);
   color=mix(color,hazeColor(),fog*(.96-.26*night));
   color+=night*vec3(.066,.11,.23)*exp(-abs(wp.y-17.)*.024)*smoothstep(25.,140.,d);
   gl_FragColor=vec4(color,1.);
 }`});
 scene.add(new THREE.Mesh(geo,mat));
}
