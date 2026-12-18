"use strict";
// A separate short-range projection keeps the athlete's hands out of walls.
function makeHands(renderer){
 const stage=new THREE.Scene(),view=new THREE.PerspectiveCamera(70,1,.018,4);
 stage.add(new THREE.HemisphereLight(0xe2f5ff,0x788394,1.68));
 const sun=new THREE.DirectionalLight(0xfff3de,2.15);sun.position.set(4,7,-5);stage.add(sun);
 const fabric=new THREE.MeshStandardMaterial({color:0x263340,roughness:.86});
 const rubber=new THREE.MeshStandardMaterial({color:0x111820,roughness:.68});
 const skin=new THREE.MeshStandardMaterial({color:0xc6815d,roughness:.86});
 const band=new THREE.MeshStandardMaterial({color:0xff481a,roughness:.72});
 const seam=new THREE.MeshStandardMaterial({color:0x899ba3});
 const ball=new THREE.SphereGeometry(1,16,12);
 const hands=[];
 for(const side of [-1,1]){
   const palm=new THREE.Group();stage.add(palm);hands.push(palm);palm.scale.x=side;
   function part(x,y,z,w,h,d,m,rx=0,ry=0,rz=0){
     const o=new THREE.Mesh(ball,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);palm.add(o);return o;
   }
   part(.063,-.105,.139,.049,.058,.203,skin,.64,.38);
   part(.031,-.054,.082,.051,.055,.082,fabric,.61,.38);
   part(.016,-.032,.047,.051,.053,.022,band,.61,.36);
   part(0,0,0,.058,.036,.079,fabric,.1);
   part(.004,.018,-.005,.051,.021,.057,rubber,.09);
   for(let i=0;i<3;i++)part(.012,.038,-.015+i*.009,.025,.002,.002,i?seam:band,.06,-.21);
   for(let j=0;j<4;j++){
     const x=(j-1.5)*.026,z=-.059+Math.abs(j-1)*.007;
     part(x,.007,z,.016,.024,.035,fabric,-.28,.02);
     part(x,.019,z,.013,.015,.025,rubber,-.15);
     part(x,-.018,z-.02,.014,.027,.017,skin,.23);
     part(x,-.039,z-.005,.013,.013,.026,skin,.38);
   }
   part(-.046,-.007,-.015,.024,.023,.047,fabric,-.36,-.23);
   part(-.039,-.027,-.047,.018,.019,.031,skin,-.27,.6);
 }
 // Weapon coordinates are in hand space. Cache shared models per finish.
 const library=new Map();
 const steel=new THREE.MeshStandardMaterial({color:0x94b3c5,metalness:.48,roughness:.27});
 const alloys=[seam,steel,new THREE.MeshStandardMaterial({color:0xe8b65d,metalness:.42,roughness:.33}),band];
 const glow=color=>new THREE.MeshBasicMaterial({color});
 const blue=glow(0x7feaff),hot=glow(0xff6133),jade=glow(0x87ffb5);
 const cube=new THREE.BoxGeometry(),ring=new THREE.TorusGeometry(.018,.0045,7,16);
 function model(item){
   const name=item.name,q=item.quality||0,key=name+q;
   if(library.has(key))return library.get(key);
   const root=new THREE.Group();library.set(key,root);
   const trim=alloys[q],light=name==="霜刃"?blue:name==="虹吸镰"?jade:name==="光刃"?hot:blue;
   function put(x,y,z,w,h,d,mat,spin=0,shape=cube){
     const m=new THREE.Mesh(shape,mat);
     m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=spin;root.add(m);return m;
   }
   const rod=(x,y,w,h,m,a=0)=>put(x,y,0,w,h,w,m,a);
   if(["指虎","冲击手套","拳套"].includes(name)){
     for(let i=0;i<4;i++){
       const x=i*.029-.043;
       if(name==="指虎")put(x,.027,-.082,.86,.94,.85,trim,0,ring);
       else put(x,.018,-.078,.02,.036,.035,name==="拳套"?band:steel,0,ball);
     }
     put(0,.046,-.018,.098,.025,.079,trim);
     if(name==="冲击手套")for(let j=0;j<3;j++)put(.027*j-.027,.062,-.032,.011,.013,.064,blue);
     return root;
   }
   root.position.set(-.025,-.014,-.057);
   rod(0,0,.034,.225,rubber);
   for(let i=0;i<6;i++)rod(0,-.106+.034*i,.038,.006,i%2?trim:fabric);
   rod(0,.101,.043,.028,trim);
   if(name==="法槌"||name==="震荡锤"){
     rod(0,.186,.024,.18,trim);
     put(0,.267,0,.164,.075,.084,rubber);
     for(const s of [-1,1]){
       put(s*.066,.267,0,.034,.105,.104,trim);
       put(s*.083,.267,0,.01,.09,.088,name==="法槌"?fabric:hot);
     }
   }else if(name==="扳手"){
     put(0,.205,0,.044,.212,.021,steel);
     put(0,.191,.013,.019,.148,.007,rubber);
     for(const s of [-1,1])rod(s*.032,.322,.027,.079,steel,s*.48);
     put(.0,.283,.018,1,1,1,trim,0,ring);
   }else if(name==="教尺"){
     put(0,.221,0,.056,.32,.012,alloys[2]);
     for(let j=0;j<31;j++)put(-.019,.077+j*.0097,.0066,j%5?.011:.022,.002,.002,fabric);
   }else if(name.includes("鞭")){
     const curve=new THREE.CatmullRomCurve3([V(0,.1,0),V(-.024,.22,0),V(.115,.26,-.05),V(.2,.14,-.22),V(.19,-.16,-.32)]);
     root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,36,.008,6,false),name==="光鞭"?blue:trim));
     for(let j=2;j<12;j++){const p=curve.getPoint(j/12);put(p.x,p.y,p.z,.012,.012,.012,steel,0,ball)}
   }else if(name==="电弧棍"){
     rod(0,.21,.034,.24,steel);
     for(let j=0;j<5;j++)rod(0,.146+j*.043,.039,.014,blue);
     for(const s of [-1,1])rod(.017*s,.351,.012,.062,trim);
   }else{
     const len=name==="短刃"?.165:name==="虹吸镰"?.21:.294;
     put(0,.103,0,.103,.018,.032,trim);
     const shape=new THREE.Shape();
     shape.moveTo(-.022,0);shape.lineTo(-.024,len*.78);shape.lineTo(.013,len);shape.lineTo(.022,.02);
     const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.009,bevelThickness:.002,bevelSize:.001,bevelSegments:1}),steel);
     blade.position.y=.11;root.add(blade);
     if(name!=="短刃")put(-.018,.11+len*.39,.012,.008,len*.78,.005,light);
     if(name==="脉冲刃")for(let i=0;i<6;i++)put(.02,.14+i*.034,.007,.018,.017,.017,trim,.55);
     if(name==="虹吸镰")for(let i=0;i<7;i++)rod(-.021*i,.298-.0026*i*i,.028-i*.0025,.044,jade,1.58+.19*i);
     if(name==="霜刃")for(const s of [-1,1])rod(.038*s,.135,.013,.088,blue,-s*.48);
   }
   if(q>0)for(let j=0;j<q;j++)put(.0,.086-j*.011,.022,.028,.005,.004,q===3?hot:blue);
   return root;
 }
 let held=null;
 let exertion=0;
 return (run,dt,shake)=>{
   const p=run.p,mode=run.mode?.type,climb=["ladder","hang","pull"].includes(mode),speed=Math.hypot(p.vx,p.vz);
   const force=climb||mode==="line"?1:mode==="vault"||p.wall?.84:!p.ground?.64:p.slide?.56:clamp((speed-3)/8,0,.67);
   exertion=mix(exertion,force,1-Math.exp(-dt*10));
   const equipped=run.life.gear,show=equipped&&!climb&&mode!=="line"&&mode!=="pull"&&mode!=="hang";
   const weapon=show?model(equipped):null;
   if(held!==weapon){if(held)hands[1].remove(held);if(weapon)hands[1].add(weapon);held=weapon}
   if(exertion<.035&&!p.hit&&!show)return;
   view.aspect=innerWidth/innerHeight;view.updateProjectionMatrix();
   const rhythm=shake?Math.sin(p.bob*(climb?.68:1)):0;
   hands.forEach((palm,i)=>{
     const s=i?1:-1,punch=i?Math.sin(Math.min(1,p.hit/.28)*Math.PI):0;
     let x=.245+exertion*.017,y=-.36+exertion*(.205+s*rhythm*.112),z=-.369-exertion*s*rhythm*.045;
     if(climb){x=.2;y+=.19*exertion;z=-.405}
     if(mode==="hang"||mode==="pull"){x=.19;z=-.329;y=.045+s*.018*rhythm-(mode==="pull"?run.mode.t*.93:0)}
     if(mode==="line"){x=.12;y=.245;z=-.43}
     if(i&&show){x=.241;y=-.197+exertion*.024*rhythm;z=-.467}
     palm.position.set(s*mix(x,.065,punch),mix(y,-.042,punch),z-punch*.16);
     palm.rotation.set(climb?.5:.19+punch*.15,s*(-.22+punch*.36),s*(.64-.55*punch),"YXZ");
     if(i&&show)palm.rotation.set(-.42+punch*.63,-.31,.19+punch*.94,"YXZ");
   });
   renderer.autoClear=false;renderer.clearDepth();renderer.render(stage,view);renderer.autoClear=true;
 };
}
