"use strict";
// The open port-side step is the landing volume used by Run.step.
function rescueFlight(scene){
 const craft=new THREE.Group();scene.add(craft);craft.visible=false;
 const paint=new Map(),hull=0xf1f4ed,trim=0x182833,red=0xff4816,glass=0x214559;
 const cube=new THREE.BoxGeometry(),oval=new THREE.SphereGeometry(1,24,14);
 function piece(group,g,x,y,z,l,h,d,color,angle=0){
   if(!paint.has(color))paint.set(color,new THREE.MeshStandardMaterial({color,roughness:color===glass?.12:.48,metalness:.18,emissive:color,emissiveIntensity:color===0xffe488?2:.42}));
   const o=new THREE.Mesh(g,paint.get(color));
   o.scale.set(l,h,d);o.position.set(x,y,z);o.rotation.x=angle;
   group.add(o);return o;
 }
 const box=(...a)=>piece(craft,cube,...a);
 const body=(...a)=>piece(craft,oval,...a);
 const fill=new THREE.HemisphereLight(0xe3f5ff,0x587085,1.55);craft.add(fill);
 box(.86,-.145,0,5.55,.27,4.8,trim);
 for(let i=0;i<12;i++)box(-1.92,.012,-2.2+i*.4,.16,.022,.23,0xffe488);
 for(let i=0;i<17;i++)box(-.32,.008,-2.25+i*.28,2.9,.016,.024,0x89989e);
 body(2.92,1.25,0,1.58,1.39,3.94,hull);
 body(2.92,1.43,-2.28,1.51,1.25,1.92,glass);
 body(2.92,.67,-2.28,1.44,.65,1.89,red);
 box(2.92,.32,0,3.17,.4,4.9,red);
 body(2.92,2.64,.39,.92,.52,2.24,trim);
 box(2.92,2.03,5.82,.55,.56,7.92,hull,-.16);
 box(2.92,3.33,9.27,.24,2.72,.82,red,.35);
 box(2.92,2.57,7.56,3.82,.14,.72,red);
 for(const i of [-1,1]){
   const x=2.92+i*1.5;
   box(x,1.45,.22,.2,1.8,3.1,trim);
   box(x+i*.11,1.48,.22,.065,1.45,2.62,glass);
   for(const z of [-1.29,1.55]){
     box(x+i*.18,1.37,z,.12,1.95,.13,hull);
     box(x,-.42,z,.14,1.5,.13,trim);
   }
   box(x,-1.14,0,.16,.15,5.92,trim);
   box(x,-.98,-3.12,.16,.15,.62,trim,.54);
   body(2.92+i*.62,2.52,.54,.56,.54,1.7,red);
   body(2.92+i*.62,2.59,2,.34,.31,.42,trim);
   box(x,2.4,.29,.25,.19,3.2,red);
   box(x,1.51,.42,.32,1.62,.1,hull);
 }
 box(1.16,1.22,0,.08,1.36,1.65,trim);
 box(1.1,1.28,0,.04,.88,.25,red);box(1.08,1.28,0,.04,.25,.9,red);
 box(2.92,3.18,0,.2,.87,.2,trim);
 const rotor=new THREE.Group(),tail=new THREE.Group();
 rotor.position.set(2.92,3.61,0);tail.position.set(2.62,3.34,9.4);craft.add(rotor,tail);
 for(let i=0;i<4;i++){
   const arm=new THREE.Group();arm.rotation.y=i*Math.PI/2;rotor.add(arm);
   piece(arm,cube,3.46,0,0,6.82,.065,.21,trim);
   piece(arm,cube,6.78,.006,0,.34,.07,.235,0xffe488);
 }
 for(let j=0;j<3;j++)piece(tail,cube,0,0,0,.07,.14,2.12,trim,j*Math.PI/3);
 const flash=body(2.92,4.74,9.81,.115,.11,.14,0xffe488);
 return (run,cam)=>{
   const a=run.rescue;craft.visible=!!a;
   if(!a)return;
   const t=run.extraction,s=Math.max(0,t-.6),time=run.time+t;
   rotor.rotation.y=time*27;tail.rotation.x=time*38;flash.visible=time%1<.36;
   craft.position.set(a.x+1.35*s*s,a.y+.06*Math.sin(time*2)+.87*s*s,a.z-.84*s*s);
   craft.rotation.z=-.13*Math.min(1,s);craft.rotation.x=-.06*Math.min(1,s);
   if(t){
     cam.position.set(a.x+6+Math.sin(t*.68)*9,a.y+3.5+t*2.4,a.z-12-t*1.6);
     cam.lookAt(craft.position.x+2.4,craft.position.y+1.4,craft.position.z);
     cam.updateMatrixWorld();
   }
 };
}
