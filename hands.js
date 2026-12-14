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
 let exertion=0;
 return (run,dt,shake)=>{
   const p=run.p,mode=run.mode?.type,climb=["ladder","hang","pull"].includes(mode),speed=Math.hypot(p.vx,p.vz);
   const force=climb||mode==="line"?1:mode==="vault"||p.wall?.84:!p.ground?.64:p.slide?.56:clamp((speed-3)/8,0,.67);
   exertion=mix(exertion,force,1-Math.exp(-dt*10));
   if(exertion<.035&&!p.hit)return;
   view.aspect=innerWidth/innerHeight;view.updateProjectionMatrix();
   const rhythm=shake?Math.sin(p.bob*(climb?.68:1)):0;
   hands.forEach((palm,i)=>{
     const s=i?1:-1,punch=i?Math.sin(Math.min(1,p.hit/.28)*Math.PI):0;
     let x=.245+exertion*.017,y=-.36+exertion*(.205+s*rhythm*.112),z=-.369-exertion*s*rhythm*.045;
     if(climb){x=.2;y+=.19*exertion;z=-.405}
     if(mode==="hang"||mode==="pull"){x=.19;z=-.329;y=.045+s*.018*rhythm-(mode==="pull"?run.mode.t*.93:0)}
     if(mode==="line"){x=.12;y=.245;z=-.43}
     palm.position.set(s*mix(x,.065,punch),mix(y,-.042,punch),z-punch*.16);
     palm.rotation.set(climb?.5:.19+punch*.15,s*(-.22+punch*.36),s*(.64-.55*punch),"YXZ");
   });
   renderer.autoClear=false;renderer.clearDepth();renderer.render(stage,view);renderer.autoClear=true;
 };
}
