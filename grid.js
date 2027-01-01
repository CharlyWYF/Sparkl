"use strict";
// One draw for the live storey. The mesh follows actual floor plates,
// including non-rectangular wings. Open shafts have no triangles.
function liveGrid(scene){
 const holes=Array.from({length:8},()=>new THREE.Vector4());
 const uniforms={holes:{value:holes},count:{value:0},time:{value:0},origin:{value:new THREE.Vector2()}};
 uniforms.emissive={value:smoothArchitecture?1:0};
 const mat=new THREE.ShaderMaterial({uniforms,transparent:true,
 blending:smoothArchitecture?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`varying vec2 pos;
 void main(){pos=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 pos;uniform vec2 origin;uniform vec4 holes[8];uniform int count;uniform float time,emissive;
 void main(){
   for(int i=0;i<8;i++){
     if(i>=count)break;
     if(all(lessThan(abs(pos-holes[i].xy),holes[i].zw)))discard;
   }
   vec2 a=(pos-origin)*1.55;
   vec2 g=abs(fract(a+.5)-.5);
   vec2 aa=max(fwidth(a),vec2(.001));
   vec2 line=1.-smoothstep(vec2(.013),.025+aa,g);
   float pulse=pow(max(0.,sin(time*4.2-a.x*.45+a.y*.26)),8.);
   float spark=1.-smoothstep(.02,.085+aa.x,length(g));
   float t=max(line.x,line.y);
   vec3 c=mix(vec3(.012,.09,.19),vec3(.025,.54,.85),t);
   c+=vec3(.61,.73,.76)*(spark+pulse*t);
   vec2 soft=1.-smoothstep(vec2(.019),vec2(.14)+aa,g);
   float halo=max(soft.x,soft.y);
   vec3 lit=mix(vec3(.06,.56,1.),vec3(.70,.98,1.),max(spark,t*pulse));
   gl_FragColor=vec4(mix(c,lit,emissive),
     mix(.26+t*.55+spark*.16,min(1.,.025+.19*halo+.67*t+.19*spark),emissive));
 }`});
 const grid=new THREE.Mesh(new THREE.BufferGeometry(),mat);
 grid.frustumCulled=false;grid.visible=false;grid.renderOrder=2;scene.add(grid);
 let last=null;
 return (room,t)=>{
   grid.visible=!!(room?.live);
   if(!grid.visible)return;
   uniforms.time.value=t;
   if(last===room)return;
   last=room;
   const {b,f,y}=room,h=y+.073,points=[];
   const quad=(a,b,c,d)=>points.push(...a,...b,...c,...c,...d,...a);
   for(const o of b.parts)if((o.type==="storey"||o.type==="slab")&&Math.abs(o.hi-y)<.01){
     quad([o.l,h,o.n],[o.r,h,o.n],[o.r,h,o.s],[o.l,h,o.s]);
   }
   for(const a of b.wings)if(a.f===f){
     const at=(i,k)=>a.point(a.shift+a.span*(i/5-1),k*a.curve(i/5-1),h);
     for(let i=0;i<10;i++)quad(at(i,0),at(i,1),at(i+1,1),at(i+1,0));
   }
   grid.geometry.dispose();grid.geometry=new THREE.BufferGeometry();
   grid.geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
   uniforms.origin.value.set(b.x,b.z);
   uniforms.count.value=room.mats.length;
   room.mats.forEach((a,i)=>holes[i].set(a.x,a.z,a.w*.5,a.d*.5));
 };
}
