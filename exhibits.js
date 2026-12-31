"use strict";
// All art is generated in local coordinates. A small set of meshes is
// shared by life-size editions, tabletop studies and the west gallery.
function artCollection(scene,w,{grid,pipe,take}){
 const tau=2*Math.PI,pi=Math.PI,{sin,cos}=Math;
 const gold=0xad9672,ink=0x1d2c38,ice=0xe4e3dc,coral=0x926f5a,jade=0x587578;
 const museum=w.districts3d.museum,{names,lift}=museum;
 const titles=[],models=[];
 function surface(c,n,m,fn){grid("ART",c,n,m,fn)}
 function ball(c,x,y,z,a,b=a,d=a,n=20){
   surface(c,n,n/2,(s,t)=>[x+a*cos(s*tau)*sin(t*pi),y+b*cos(t*pi),z+d*sin(s*tau)*sin(t*pi)]);
 }
 function post(A,B,r,c=gold){pipe(A,B,r,c,"ART",10)}
 function ring(c,y,r,h,d,lean=0){
   surface(c,60,8,(s,t)=>{
     const u=tau*s,R=r+d*cos(t*tau),Y=d*sin(t*tau);
     return [R*cos(u),y+R*sin(u)*sin(lean)+Y*cos(lean),R*sin(u)*cos(lean)-Y*sin(lean)+h];
   });
 }
 function plaque(i){
   const c=document.createElement("canvas");c.width=512;c.height=160;
   const g=c.getContext("2d");
   g.fillStyle="#142431";g.fillRect(0,0,512,160);g.fillStyle="#f7b554";g.fillRect(0,0,9,160);
   g.font="bold 65px Arial";g.fillText("0"+(i+1),29,100);
   g.fillStyle="#fbf8ee";g.font="bold 47px Microsoft YaHei";g.fillText(names[i][0],143,70);
   g.font="bold 25px Arial";g.fillText(names[i][1],146,121);
   const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
   return new THREE.MeshBasicMaterial({map});
 }
 const plate=new THREE.PlaneGeometry(1,.3125);
 function collect(){
   const parts=take();models.push(parts);titles.push(plaque(titles.length));
 }
 // Continuous trefoil in red enamel. Use the tangent frame for the tube.
 surface(coral,156,14,(s,t)=>{
   const u=s*tau,v=t*tau;
   const p=V(sin(u)+2*sin(2*u),cos(u)-2*cos(2*u),-sin(3*u));
   const tangent=V(cos(u)+4*cos(2*u),-sin(u)+4*sin(2*u),-3*cos(3*u)).normalize();
   const a=V(0,0,1).cross(tangent).normalize(),b=V().crossVectors(tangent,a);
   return p.multiplyScalar(.246).addScaledVector(a,.099*cos(v)).addScaledVector(b,.099*sin(v)).add(V(0,.83,0)).toArray();
 });
 post([0,.01,0],[0,.57,0],.044,ink);collect();
 // Brass astronomical instrument with tilted meridian rings.
 ball(ink,0,.077,0,.39,.078,.39);post([0,0,0],[0,1.75,0],.023);
 for(let i=0;i<5;i++)ring(i%2?jade:gold,.92,.746-i*.085,0,.022,i*.53+.36);
 ball(gold,0,.92,0,.204);ball(coral,.42,1.16,.1,.085);
 for(let i=0;i<36;i++){
   const u=tau*i/36;
   post([.69*cos(u),.92+.69*sin(u),0],[.74*cos(u),.92+.74*sin(u),0],.007);
 }
 ring(gold,.92,.756,0,.026,pi/2);collect();
 // Thrown vessel with a fluted shoulder and gold inlay.
 const radius=t=>.238+.305*sin(pi*t)**2+.132*sin(2*pi*t)-.11*t+.085*t**12;
 surface(0x5c7777,96,40,(s,t)=>{
   const R=radius(t)*(1+.031*sin(s*tau*16+.6*t));
   return [cos(s*tau)*R,.04+1.58*t,sin(s*tau)*R];
 });
 surface(ink,48,1,(s,t)=>[.21*t*cos(s*tau),1.611,.21*t*sin(s*tau)]);
 for(const t of [0,.09,.12,.59,.625,.86,1])ring(gold,.04+1.58*t,radius(t)+.013,0,.014);
 collect();
 // A cutter with a curved wooden hull, two cloth sails and rigging.
 for(const side of [-1,1]){
   surface(ink,32,8,(s,t)=>[(s-.5)*1.62,.14+.2*t+.09*cos(s*tau),side*.21*sin(s*pi)*Math.sqrt(t)]);
   post([side*.32,.04,0],[side*.32,.27,0],.026);
   surface(side<0?ice:coral,14,18,(s,t)=>[side*(.022+s*.66*(1-t)),.49+(.94+(side>0?.21:0))*t+.035*s,.19*sin(s*pi)*(1-t)]);
   post([0,1.71,0],[side*.81,.436,0],.007,ink);
 }
 post([0,0,0],[0,1.74,0],.018);collect();
 // Lamellae following a breaking wave.
 for(let j=0;j<27;j++){
   const x=(j-13)*.051;
   const high=.81+.55*sin(j*.301)+.21*cos(j*.7);
   const bend=(s,t)=>[x+(t-.5)*.042+.084*sin(pi*s),.06+high*s,.295*cos(4.62*s+j*.14)];
   surface([0x5b7272,0x4c5a60,0x7b9399,0x304554][j%4],16,1,bend);
   ball(gold,...bend(1,.5),.027,.027,.027,8);
 }
 collect();
 // An open shell wound around its axis with gold seams.
 function shell(s,t){
   const a=s*tau*2.48,r=.045+.426*s*s,b=t*tau;
   const k=r*(1+.034*cos(a*32));
   return [(.57*r+k*cos(b))*cos(a),1.46-1.05*s+.84*k*sin(b),(.57*r+k*cos(b))*sin(a)];
 }
 surface(ice,196,28,shell);
 for(let k=1;k<=24;k++){
   const s=k/24;
   surface(k%4?0xcf9851:coral,1,28,(u,t)=>shell(s-.007*u,t));
 }
 ball(gold,0,.155,0,.19,.157,.19);collect();
 // The whale is suspended along the long axis of the atrium, above the
 // main sculpture row. The flukes and fins are lofted separately.
 const body=(s,t,factor=1)=>{
   const u=t*tau,rad=(.33+1.52*(1-s))*Math.pow(Math.max(0,sin(Math.pow(s,.62)*pi)),.52)*factor;
   return [-104+rad*cos(u)+.69*sin(4*s),18.13+1.16*sin(5.8*s)+rad*.83*sin(u),-13+26*s];
 };
 surface(0x117686,96,32,body);
 surface(ice,96,16,(s,t)=>body(s,.57+.36*t,1.012));
 for(let i=1;i<32;i++)surface(gold,1,32,(s,t)=>body((i+s*.074)/32,t,1.024));
 for(const sign of [-1,1]){
   const [x,y,z]=body(.315,0);
   surface(0x1d7788,30,12,(s,t)=>[-104+.69*sin(4*.315)+sign*(1.16+3.56*s),y-.27-1.43*sin(s*1.86)+.13*cos(tau*t)*(1-s),z+3.5*s+(.93-.87*s)*sin(tau*t)]);
   surface(0x208c98,36,12,(s,t)=>[-104+.69*sin(4)+sign*3.88*s,body(1,0)[1]+.71*s+.18*cos(t*tau)*(1-s),12.45+2.4*s+sin(t*tau)*(1.3-.76*s)]);
   const eye=body(.136,sign>0?0:.5);
   ball(gold,eye[0],eye[1]-.12,eye[2],.12);
   for(const s of [.18,.45,.73,.926]){
     const [x,y,z]=body(s,.25);
     post([x,y,z],[-104+sign*3.9,23.34,z],.023,ink);
   }
 }
 const suspended=take();
 function make(parts){
   const g=new THREE.Group();
   for(const [geo,mat] of parts)g.add(new THREE.Mesh(geo,mat));
   scene.add(g);return g;
 }
 const west=new THREE.Group();scene.add(west);west.position.set(-406,0,-160);
 west.add(make(suspended));
 // Original screen prints on the two side galleries. The same six canvas
 // textures are hung in different orders on the ground floor and balconies.
 const prints=names.map(([zh,en],i)=>{
   const c=document.createElement("canvas");c.width=1024;c.height=640;
   const g=c.getContext("2d"),hue=["#fc623b","#efb349","#83dfd9","#fa704a","#5bdeea","#edd29a"][i];
   g.fillStyle=i%2?"#183745":"#112644";g.fillRect(0,0,1024,640);
   g.fillStyle=hue;g.beginPath();g.arc(548+49*i,265,149,0,tau);g.fill();
   for(let j=0;j<37;j++){
     const path=new Path2D();
     path.moveTo(-4,642);
     for(let x=0;x<=1032;x+=4){
       const h=290+8*j+84*sin(.0065*x+i-.049*j)+31*cos(x*.014+.15*j)+8*sin(.046*x+.15*i);
       path.lineTo(x,h);
     }
     path.lineTo(1030,650);
     g.fillStyle=i%2?"#183745":"#112644";g.fill(path);
     g.strokeStyle=j%8===0?hue:"#87bfcc";g.lineWidth=j%8===0?4:1.6;g.stroke(path);
   }
   g.fillStyle="#fff6e3";g.font="bold 23px Arial";g.fillText("WEST MUSEUM    /    0"+(i+1),50,65);
   g.font="bold 66px Microsoft YaHei";g.fillText(zh,47,160);
   g.font="25px Arial";g.fillText(en,51,211);
   const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
   return new THREE.MeshBasicMaterial({map:texture});
 });
 const canvasPlane=new THREE.PlaneGeometry(7.36,4.6);
 const frame=new THREE.BoxGeometry(7.6,4.85,.16);
 const charcoal=new THREE.MeshBasicMaterial({color:0x202635});
 const hangers=new THREE.InstancedMesh(new THREE.BoxGeometry(.06,1.93,.06),charcoal,120);
 let count=0;
 for(const s of [-1,1])for(let j=0;j<10;j++)for(let level=0;level<3;level++){
   const z=j*10-45;
   if(!level&&Math.abs(z)>40)continue;
   const back=new THREE.Mesh(frame,charcoal),print=new THREE.Mesh(canvasPlane,prints[(j+(s>0?2:0)+level)%prints.length]);
   back.rotation.y=print.rotation.y=-s*pi/2;
   back.position.set(-104+18.52*s,level*8+3.68,z);
   print.position.copy(back.position);print.position.x-=s*.104;
   west.add(back,print);
   for(const end of [-1,1])hangers.setMatrixAt(count++,new THREE.Matrix4().makeTranslation(back.position.x,level*8+7,z+end*3.23));
 }
 hangers.count=count;west.add(hangers);
 const pool=[];
 function mount(i){
   const sculpture=make(models[i]),label=new THREE.Mesh(plate,titles[i]);
   scene.add(label);return {sculpture,label};
 }
 function place(pair,x,y,z,size,angle,depth){
   const {sculpture,label}=pair;
   sculpture.position.set(x,y,z);sculpture.scale.setScalar(size);sculpture.rotation.y=angle;
   label.position.set(x,y-.245*size,z+depth);label.scale.setScalar(.83*size);label.rotation.y=0;
 }
 const lit=[],statues=[];
 for(const [i,work] of museum.works.entries()){
   const art=mount(work.id);
   place(art,work.x+406,9,work.z+160,2.67,.23*i,2.033);
   west.add(art.sculpture,art.label);statues.push(art.sculpture);
   const rim=new THREE.Mesh(new THREE.BoxGeometry(4.46,.095,4.06),new THREE.MeshBasicMaterial({color:0x41ffdb}));
   rim.position.set(work.x+406,8.944,work.z+160);west.add(rim);lit.push(rim);
 }
 const cage=new THREE.Group();west.add(cage);
 function box(x,y,z,a,h,d,c){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(a,h,d),new THREE.MeshBasicMaterial({color:c}));
   mesh.position.set(x,y,z);cage.add(mesh);return mesh;
 }
 box(0,-.092,0,3.9,.184,3.5,0x384958);
 for(let j=-6;j<=6;j++)box(j*.265,.005,0,.022,.01,3.28,0x698593);
 const lights=[];
 for(const k of [-1,1]){
   lights.push(box(k*1.88,.011,0,.14,.022,3.5,gold));
   box(0,.58,k*1.69,.085,1.16,.085,ink);
   box(0,1.16,k*1.69,3.86,.082,.084,gold);
   for(const end of [-1,1])box(end*1.89,.58,k*1.69,.065,1.16,.065,ink);
 }
 // The sculpture lights up in three sections as the sequence is completed.
 const luminous=[];
 for(let k=0;k<3;k++){
   const bright=new THREE.MeshBasicMaterial({color:[0x26efd1,0xffcf65,0x98faff][k]});
   for(let i=0;i<9;i++){
     const s=.065+.032*(i+9*k);
     const points=Array.from({length:48},(_,j)=>V(...body(s,j/48,1.049)));
     const band=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),48,.036,6,true),bright);
     west.add(band);luminous.push({k,band});
   }
 }
 // One pool per work. Reuse the geometries when changing floors.
 for(let i=0;i<models.length;i++)pool.push([]);
 let last="";
 return p=>{
   west.visible=Math.hypot(p.x+510,p.z+160)<175;
   if(west.visible){
     statues.forEach((mesh,i)=>mesh.visible=!museum.works[i].owner.broken);
     cage.position.set(lift.x+406,lift.y,lift.z+160);
     for(const light of lights)light.material.color.setHex(museum.progress===3?0x44ffda:gold);
     for(const {band,k} of luminous)band.visible=k<museum.progress;
     lit.forEach((rim,i)=>{const k=museum.order.indexOf(museum.works[i].id);rim.visible=k>=0&&k<museum.progress});
   }
   const b=w.nearest(p.x,p.z),f=Math.floor(p.y/4),token=b.index+"/"+f+"/"+w.revision;
   if(token===last)return;
   last=token;
   const used=models.map(()=>0);
   for(let k=Math.max(0,f-2);k<Math.min(b.floors,f+2);k++){
     for(const work of b.plans[k].art||[]){
       if(work.owner.broken)continue;
       const [i,x,y,z,size,angle,depth]=work;
       const n=used[i]++,art=pool[i][n]??(pool[i][n]=mount(i));
       place(art,b.x+x,k*4+y,b.z+z,size,angle,depth);
     }
   }
   pool.forEach((list,i)=>list.forEach(({sculpture,label},n)=>sculpture.visible=label.visible=n<used[i]));
 };
}
