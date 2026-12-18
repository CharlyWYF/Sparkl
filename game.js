"use strict";
const $=id=>document.getElementById(id);
const world=city(),sound=new Sound(),run=new Run(world,gameEvent);
let state="menu",view=0,last=performance.now(),acc=0,quality=1,dirty=true,scale=1,frames=0,sample=0;
const canvas=$("world"),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.19,1650);
const light=lighting(renderer,scene,cam),updateScene=construct(scene,light,world);
const rescueView=rescueFlight(scene);
const props=activeProps(scene,world,light);
const drawHands=makeHands(renderer),advanceCity=animatedCity(scene,world,light);
$("escapeHeight").textContent=world.target;
let selected="escape",record=0;
try{record=+(localStorage.getItem("highwater.relay.v1")||0)}catch{}
const beacon=new THREE.Group();
const ringMat=new THREE.MeshBasicMaterial({color:0xff6b28,transparent:true,opacity:.94});
for(const y of [.11,.34,2.9]){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(3.35,.059,8,64),ringMat);
 ring.rotation.x=Math.PI/2;ring.position.y=y;beacon.add(ring);
}
beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(3.35,3.35,5.8,36,1,true),new THREE.MeshBasicMaterial({color:0xff7a25,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false})));
beacon.visible=false;scene.add(beacon);
const relayCount=(()=>{let n=1,b=world.at(-14,2);while(b.index!==60){b=b.next;n++}return n})();
const descriptions={
 escape:["在海潮吞没城市之前，<br>登上 "+world.target+" 米，跳上东侧救援机。","开始逃生"],
 relay:["依次踏入 "+relayCount+" 个天台光环，冲向中央塔。<br>按序打卡，挑战你的个人最佳用时。","开始接力"],
 flight:["沿视线自由飞行，穿过建筑查看内部。<br>空格上升，C 下降，V 切换步行。","开始飞行"],
 free:["用右下角箭头选择探索起点。<br>无涨潮，无时限。","进入城市"]
};
function stopwatch(t){return formatTime(t)+"."+String(Math.floor(t*100)%100).padStart(2,"0")}
function choose(mode){
 selected=mode;
 for(const el of document.querySelectorAll("[data-mode]"))el.classList.toggle("chosen",el.dataset.mode===mode);
 $("missionHeight").textContent=mode==="escape"?world.target+" M":mode==="flight"?"480 M":mode==="free"?"CITY":GOAL+" M";
 $("duration").textContent=(mode==="free"||mode==="flight")?"∞":mode==="relay"?(record?"PB "+stopwatch(record):relayCount+" 站"):formatTime(roundSeconds());
 if(state==="menu"){
   $("story").innerHTML=descriptions[mode][0];$("go").firstChild.nodeValue=descriptions[mode][1];
 }else{
   $("go").firstChild.nodeValue=state==="win"&&mode===run.rule&&mode==="escape"?"继续探索":state==="pause"&&mode===run.rule?"继续游戏":descriptions[mode][1];
 }
}
for(const el of document.querySelectorAll("[data-mode]"))el.onclick=()=>choose(el.dataset.mode);
const views=[
 [-353,115,385,11,62,99,4,"岬湾港","PORT AZUR"],
 [-108.7,16.81,-18,-103,15.5,-2,0,"西岸博物馆","WEST MUSEUM"],
 [103,94,51,101,5,-1,1,"东岸体育场","ARENA"],
 [-86,25,-99,-25,13,-106,2,"北站综合体","NORTH STATION"],
 [19,31,109,-23,13,101,3,"南岸商场","SOUTH GALLERIA"]
];
// The escape mode always keeps its random street start. Free exploration
// can begin at the location shown in the live tour.
const visits=[null,[-99.5,8,30,-.25],[94,.18,18,.32],[-31,10,-92,1.57],[14,0,110,0]];
for(const [k,title] of uses.entries()){
 const b=k===1?world.ranking.find(a=>a.owner?.k===0&&!a.atria.some(h=>h.f<=2&&h.f+2>=2)):world.buildings.find(a=>a.use===k&&(k!==2||a.plans[2]?.art?.length===6)&&!a.buildingSite&&!a.curtain&&a.floors>5);
 const [x,z,u,v]=[[-1.82,1.16,3.49,5.84],[1.19,1.4,5.66,5.59],[2.88,5.71,5.94,3.92],[.7,.5,1.08,6.91],[.32,1.24,-3.45,6.76]][k];
 views.push([b.x+x,9.69,b.z+z,b.x+u,9.38,b.z+v,b.zone,(b.owner?.zh||title)+" · 3F",b.owner?.name||lobbyNames[k]]);
 visits.push([b.x+x,8,b.z+z,Math.atan2(u-x,z-v)]);
}
for(const b of world.sites){
 const {kind,y,r}=b.place;
 const [u,h,v,tx,ty,tz]=[[9,12,10,0,0,-3],[8,5,10,0,1,-9],[-6,2.3,5,5,1.35,-7],[8,5,9,0,5,-2],[-5,3.6,6,2,2,-5],[12,9,6,0,0,-12]][kind];
 views.push([b.x+u,y+h,b.z+v,b.x+tx,y+ty,b.z+tz,b.zone,skyPlaces[kind],placeCodes[kind]]);
 visits.push([b.x-3,y,b.z+5,.28]);
}
for(let k=1;k<8;k++){
 const b=world.ranking.find(a=>a.owner?.k===k&&!a.buildingSite);
 if(!b)continue;
 views.push([b.x+2.2,9.77,b.z+.83,b.x+5.92,9.24,b.z+6.52,b.zone,b.owner.zh,b.owner.name]);
 visits.push([b.x+2.2,8,b.z+.83,2.52]);
}
views.push([-120,16,245,-63,9,176,2,"游艇码头","MARINA"]);
visits.push([-65-39*world.marina.boats[3].S,.1,world.marina.boats[3].z-11,Math.PI]);
views.push([195,17,305,218,7,243,1,"东岸游艇 · 艉甲板","EAST MARINA"]);
visits.push([218-39*world.marina.boats[5].S,1.22*world.marina.boats[5].S,world.marina.boats[5].z,Math.PI/2]);
for(const k of [5,6,7,8,9,10,11,4,3,2,1,0]){
 const tower=world.ranking.find(b=>b.atria.some(h=>h.route===k));
 const a=tower.atria.find(h=>h.route===k);
 const y=a.f*4;
 views.push([tower.x-8.4*a.dir,y+2.28,tower.z+2.91,tower.x,y+4.87,tower.z+6.8,tower.zone,hallTypes[k],["ATRIUM","STACKS","FRIEZE","PLENUM","PENDULUM","CLOISTER","TRUSS","STACK","OFFSET","SEQUENCE","CIRCUIT","EXPRESS"][k]]);
 visits.push([tower.x-([7.5,6.75,7.45,6.94,7.96][k]??3)*a.dir,y,tower.z+1.1,Math.PI]);
}
function resize(){
 const level=+$("quality").value;
 quality=level===2?Number(scale>.76):level;
 renderer.setPixelRatio(Math.min(devicePixelRatio,level===2?scale:quality?1.45:.72));
 renderer.setSize(innerWidth,innerHeight,false);
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true;
}
addEventListener("resize",resize);resize();
function tour(){
 const [x,y,z,tx,ty,tz,i,title,en]=views[view];
 $("district").textContent=title||(selected==="free"?"随机街道":districts[i].name);$("districtEN").textContent=en||districts[i].en;
 cam.position.set(x,y,z);cam.fov=60;cam.updateProjectionMatrix();cam.lookAt(tx,ty,tz);
}
function changeView(d){view=(view+d+views.length)%views.length;dirty=true}
$("prev").onclick=()=>changeView(-1);$("next").onclick=()=>changeView(1);
$("audio").onclick=()=>{
 sound.toggle();$("audio").classList.toggle("off",!sound.enabled);
 $("audio").querySelector("span").textContent=sound.enabled?"音效开启":"已静音";
};
function dialog(k){
 $("historyPanel").hidden=k!=="history";$("controls").hidden=k!=="controls";$("prefs").hidden=k!=="prefs";$("info").showModal();
}
$("history").onclick=$("bulletin").onclick=()=>dialog("history");
$("guide").onclick=()=>dialog("controls");$("settings").onclick=()=>dialog("prefs");
$("close").onclick=()=>$("info").close();
$("quality").onchange=resize;
for(const id of ["daytime","weather"])$(id).onchange=()=>{dirty=true};
function roundSeconds(){
 return Math.max(1,clamp(Math.trunc(+$("minutes").value),0,999)*60+clamp(Math.trunc(+$("seconds").value),0,59));
}
for(const id of ["minutes","seconds"])$(id).onchange=()=>{
 const t=roundSeconds();$("minutes").value=Math.floor(t/60);$("seconds").value=t%60;choose(selected);
};
for(const id of ["sens","padSens"]){
 const el=$(id),v=document.createElement("output");el.after(v);
 el.oninput=()=>v.textContent=(+el.value).toFixed(2);el.oninput();
}
function gameEvent(type,g){
 if(type==="trade"){openBag(g);return}
 if(type==="swap"){openBag("manage",{chest:g,item:g.reward});return}
 sound.event(type);
 if(type==="fracture"||type==="repair"){
   for(const ref of g.pieces||[]){
     ref.mesh.setMatrixAt(ref.idx,type==="repair"?ref.mat:new THREE.Matrix4().makeScale(0,0,0));
     ref.mesh.instanceMatrix.needsUpdate=true;
   }
 }
 if(type==="glass"){
   g.mesh.setMatrixAt(g.idx,new THREE.Matrix4().makeScale(0,0,0));g.mesh.instanceMatrix.needsUpdate=true;
   shatter(g);
 }
}
const shards=[],chip=new THREE.TetrahedronGeometry(.095),shiny=new THREE.MeshBasicMaterial({color:0xceefff,transparent:true,opacity:.76});
function shatter(g){
 for(let i=0;i<38;i++){
   const m=new THREE.Mesh(chip,shiny);
   m.position.set(g.x+(Math.random()-.5)*g.w,g.y+(Math.random()-.5)*g.h,g.z+(Math.random()-.5)*g.d);
   m.scale.set(Math.random()*1.6,Math.random()*2.1,.18);
   m.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
   m.vel=V((Math.random()-.5)*4+run.p.vx*.5,Math.random()*3,(Math.random()-.5)*4+run.p.vz*.5);
   m.life=.8+Math.random()*.55;scene.add(m);shards.push(m);
 }
}
function particles(dt){
 for(let i=shards.length-1;i>=0;i--){
   const m=shards[i];m.life-=dt;m.rotation.x+=dt*7;m.rotation.z+=dt*10;
   m.vel.y-=dt*14;m.position.addScaledVector(m.vel,dt);
   if(m.life<0){scene.remove(m);shards.splice(i,1)}
 }
}
function start(fresh=false,fromPad=false){
 if($("info").open)return;
 const carry=!fresh&&state==="win"&&selected===run.rule&&run.continueEscape();
 if(!carry&&(state!=="pause"||fresh||selected!==run.rule)){
   for(const g of run.broken){g.mesh.setMatrixAt(g.idx,g.mat);g.mesh.instanceMatrix.needsUpdate=true}
   TIME=roundSeconds();
   particles(3);run.reset(null,selected);
   if(selected==="flight"){
     const [x,y,z,tx,ty,tz]=view?views[view]:[79,183,220,-15,112,-40];
     Object.assign(run.p,{x,y:y-1.61,z,yaw:Math.atan2(tx-x,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z)),ground:false});
   }
   if(selected==="free"&&visits[view]){
     const [x,y,z,yaw]=visits[view];
     Object.assign(run.p,{x,y,z,yaw,pitch:-.06});run.scan();
   }
 }
 sound.start();state="play";last=performance.now();sample=last;frames=0;acc=0;
 if((!carry&&fresh)||run.time===0){props(run,0);rescueView(run,cam)}
 $("menu").hidden=true;$("hud").hidden=false;run.keys={};
 clearMouse();
 if(!fromPad)lockMouse();
}
function stop(k){
 state=k;clearMouse();document.exitPointerLock?.();run.keys={};dirty=true;
 $("hud").hidden=true;$("menu").hidden=false;$("tour").hidden=true;$("mission").hidden=true;
 $("fx").style.background="none";
 const pause=k==="pause",won=k==="win";
 $("title").className="long";$("title").textContent=pause?"暂停":won?"逃生成功":k==="timeout"?"时间耗尽":"被潮水吞没";
 $("kicker").textContent=pause?"逃生任务进行中":won?"已完成登机":"逃生失败";
 $("story").textContent=pause?"目标高度 "+world.target+" 米，留意脚下的水位。":won?"你已赶在潮水之前抵达安全高度。":k==="timeout"?"倒计时结束，救援窗口关闭。":"连续触水达 10 秒。注意寻找不同高度的落脚点。";
 $("profile").hidden=false;profile();
 $("stats").textContent="用时 "+formatTime(run.time)+"　最高 "+run.best.toFixed(1)+" m　路程 "+Math.round(run.travel)+" m";
 $("go").firstChild.nodeValue=pause?"继续逃生":"再次挑战";$("restart").hidden=!pause;
 if(won&&run.rule==="escape"){
   $("story").textContent="已成功逃离。继续探索可保留当前位置和水位，海水仍会上涨，连续触水 10 秒会结束探索。";
   $("go").firstChild.nodeValue="继续探索";$("restart").hidden=false;
 }else if(run.overtime){
   $("title").textContent=pause?"暂停":"探索结束";$("kicker").textContent="已逃生 · 涨潮探索";
   $("story").textContent="逃生用时 "+formatTime(run.finishTime)+"　潮位 "+run.water.toFixed(1)+" 米";
   $("go").firstChild.nodeValue=pause?"继续探索":"再次挑战";
 }
 if(run.rule==="relay"){
   const better=won&&(!record||run.time<record);
   if(better){record=run.time;try{localStorage.setItem("highwater.relay.v1",String(record))}catch{}}
   $("kicker").textContent="天台接力　"+run.gate+" / "+run.gates.length;
   $("title").textContent=pause?"暂停":better?"新纪录":"接力完成";
   $("story").textContent="本次 "+stopwatch(run.time)+(record?"　个人最佳 "+stopwatch(record):"");
   $("go").firstChild.nodeValue=pause?"继续接力":"再跑一次";
 }else if(run.rule==="flight"){
   $("kicker").textContent="飞行巡游";$("story").textContent="V 切换步行 · 滚轮调速 · Shift 加速";$("go").firstChild.nodeValue="继续巡游";
 }else if(run.rule==="free"){
   $("kicker").textContent="自由探索";$("story").textContent="无涨潮 · 无时限";$("go").firstChild.nodeValue="继续探索";
 }
 if(k==="dead"){
   $("title").textContent="生命耗尽";$("kicker").textContent="行动终止";
   $("story").textContent=run.life.reason+" · 最高 "+run.best.toFixed(1)+" 米";
   $("go").firstChild.nodeValue="再试一次";
 }
 sound.update(0,0,false,false);
}
$("go").onclick=()=>start();$("restart").hidden=true;$("restart").onclick=()=>start(true);
document.addEventListener("pointerlockchange",()=>{
 clearMouse();
 if(document.pointerLockElement===canvas&&state!=="play")document.exitPointerLock();
 if(!document.pointerLockElement&&state==="play")stop("pause");
});
wireBag();
addEventListener("pointerdown",()=>padMode=false);
addEventListener("keydown",()=>padMode=false);
const controller=new PadInput();
function pollController(dt){
 let pad=null;
 try{
   pad=Array.from(navigator.getGamepads?.()||[]).find(g=>g?.connected&&g.mapping==="standard");
 }catch{} // Some embedded pages disallow the Gamepad API.
 const status=$("padStatus");
 const label=pad?"手柄已连接 · Start 开始 / 暂停":"手柄未连接 · 按任意手柄键连接";
 if(status.textContent!==label)status.textContent=label;
 const bagWasOpen=state==="bag";
 const wasInfo=$("info").open,wasPlay=state==="play";
 padMenus(pad);
 const padGain=+$("padSens").value;
 controller.update(pad,run,state==="play"&&wasPlay&&!bagWasOpen,dt,(x,y)=>look(x*padGain,y*padGain),()=>{
   if(!document.hasFocus()||wasInfo||$("info").open||state==="bag"||bagWasOpen)return;
   if(state==="play")stop("pause");
   else start(false,true);
 });
}
addEventListener("blur",()=>{run.pad={};if(state==="play")stop("pause")});
addEventListener("keydown",e=>{
 if($("info").open||e.repeat)return;
 if(state==="bag"){
   if(["KeyB","KeyI","Escape"].includes(e.code)){e.preventDefault();closeBag()}
   return;
 }
 if(state==="play"&&(e.code==="KeyB"||e.code==="KeyI")){e.preventDefault();openBag();return}
 if(state!=="play"){
   if(e.code==="Enter"){e.preventDefault();start()}
   else if(state==="menu"&&e.code==="ArrowLeft")changeView(-1);
   else if(state==="menu"&&e.code==="ArrowRight")changeView(1);
   else if(state==="pause"&&e.code==="KeyP")start();
   return;
 }
 if(e.code==="KeyP"||e.code==="Escape"){stop("pause");return}
 if(e.code==="Space"||e.code.startsWith("Arrow")||e.code.startsWith("Control"))e.preventDefault();
 run.press(e.code);
});
addEventListener("wheel",e=>{
 if(state!=="play"||!run.flying||e.ctrlKey)return;
 e.preventDefault();run.flySpeed=clamp(run.flySpeed*Math.exp(-Math.sign(e.deltaY)*.225),2,45);
 run.say("巡航速度  "+run.flySpeed.toFixed(1)+" m/s");
},{passive:false});
addEventListener("keyup",e=>run.keys[e.code]=false);
let drag=null,mouseX=0,mouseY=0,previousMove=null,suspectMove=null;
function clearMouse(){
 drag=previousMove=suspectMove=null;
 mouseX=mouseY=0;
}
async function lockMouse(){
 if(!canvas.requestPointerLock)return;
 try{
   await canvas.requestPointerLock({unadjustedMovement:true});
 }catch{
   // Browsers that cannot provide raw input may still allow ordinary lock.
   if(state==="play"&&!document.pointerLockElement){
     try{await canvas.requestPointerLock()}catch{} // Drag controls remain available.
   }
 }
}
canvas.onmousedown=e=>{
 if(state!=="play")return;
 if(document.pointerLockElement!==canvas)drag={x:e.clientX,y:e.clientY};
 if(e.button===0)run.press("Mouse");
};
addEventListener("mouseup",()=>{run.keys.Mouse=false;drag=null});
function look(x,y){
 const p=run.p;
 p.yaw+=x;p.pitch=clamp(p.pitch-y,-1.48,1.48);
}
function relativeMove(x,y,t){
 const length=Math.hypot(x,y);
 if(!length||!Number.isFinite(length))return;
 // A cursor warp can appear as an isolated screen-sized relative movement.
 // Accept an unusually large packet only if a nearby sample confirms a flick.
 const follows=m=>m&&t>=m.t&&t-m.t<=32&&
   length<=m.length*4&&m.length<=length*4&&x*m.x+y*m.y>length*m.length*.65;
 const confirmed=follows(suspectMove);
 if(confirmed){mouseX+=suspectMove.x;mouseY+=suspectMove.y}
 suspectMove=null;
 if(length>96&&!confirmed&&!follows(previousMove)){
   suspectMove={x,y,t,length};return;
 }
 mouseX+=x;mouseY+=y;
 previousMove={x,y,t,length};
}
addEventListener("mousemove",e=>{
 if(state!=="play")return;
 if(document.pointerLockElement===canvas){
   const packets=e.getCoalescedEvents?.();
   if(packets?.length)for(const m of packets)relativeMove(m.movementX,m.movementY,m.timeStamp);
   else relativeMove(e.movementX,e.movementY,e.timeStamp);
   applyMouse();
 }else if(drag){
   // In unlocked mode the absolute position is stable across lock changes.
   mouseX+=e.clientX-drag.x;mouseY+=e.clientY-drag.y;
   drag.x=e.clientX;drag.y=e.clientY;
 }
});
function applyMouse(){
 if(!mouseX&&!mouseY)return;
 const gain=+$("sens").value*.002;
 look(mouseX*gain,mouseY*gain);
 mouseX=mouseY=0;
}
function camera(dt){
 const p=run.p,v=run.flying?0:Math.hypot(p.vx,p.vz),bob=$("motion").checked?1:0;
 cam.rotation.order="YXZ";
 cam.position.set(p.x,p.y+p.eye+bob*((p.ground||run.mode?.type==="ladder"?Math.sin(p.bob*2)*.033*Math.min(1,v/6):0)-p.land),p.z);
 cam.rotation.set(p.pitch-bob*p.land*.125,-p.yaw,p.roll*bob*.64,"YXZ");
 cam.fov=mix(cam.fov,+$("fov").value+bob*Math.max(0,v-5)*.94,1-Math.exp(-dt*7));
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
function formatTime(t){
 const num=Math.max(0,Math.floor(t));
 return [Math.floor(num/60),num%60].map(a=>String(a).padStart(2,"0")).join(":");
}
function radar(full){
 const p=run.p,el=full?$("map").firstChild:$("radar"),ctx=el.getContext("2d"),width=el.width;
 ctx.save();ctx.clearRect(0,0,width,el.height);ctx.translate(width/2,el.height/2);
 if(full)ctx.translate(0,-clamp(20,p.z-292,p.z+292)*.69);
 ctx.scale(full?.69:2.15,full?.69:2.15);if(!full)ctx.translate(-p.x,-p.z)
 ctx.drawImage(world.streets.chart,-640,-320,1280,640);
 ctx.fillStyle="#108fa693";ctx.beginPath();ctx.moveTo(-650,650);
 for(let u=-650;u<=650;u+=2)ctx.lineTo(u,quay(u));
 ctx.lineTo(650,650);ctx.fill();
 ctx.fillStyle="#fbead4";for(const a of world.marina.decks)ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d);
 ctx.fillStyle="#effcff";for(const a of world.marina.boats){ctx.beginPath();ctx.ellipse(a.x,a.z,a.len/2,7*a.S,0,0,Math.PI*2);ctx.fill()}
 for(const c of world.districts3d.campuses){
   ctx.fillStyle="rgba(151,180,193,.35)";
   ctx.fillRect(c.x-(c.axis?10:5),c.z-(c.axis?5:10),c.axis?20:10,c.axis?10:20);
 }
 for(const [x,z,w,d,name] of [[0,-100,132,26,"北站"],[0,104,128,47,"商场"],[-104,0,44,114,"博物馆"],[101,0,46,108,"体育场"]]){
   ctx.fillStyle="#b7c7ce";if(name==="体育场"){ctx.beginPath();ctx.roundRect(77,-52,48,104,24);ctx.fill()}else ctx.fillRect(x-w/2,z-d/2,w,d);
   ctx.fillStyle="#122636";ctx.textAlign="center";ctx.font="bold 9px Arial";ctx.fillText(name,x,z+3);
 }
 if(full){
   ctx.textAlign="center";ctx.font="bold 10px Arial";ctx.fillStyle="#e5ffd2";
   for(const {x,z,name} of world.streets.parks){
     const wide=ctx.measureText(name).width+8;
     ctx.fillStyle="#193d32e8";ctx.fillRect(x-wide/2,z-7,wide,14);
     ctx.fillStyle="#e5ffd2";ctx.fillText(name,x,z+3);
   }
 }
 for(const peak of world.ranking.slice(0,3)){
    ctx.strokeStyle="#ffdf53";ctx.lineWidth=1.6;ctx.strokeRect(peak.x-11.7,peak.z-11.7,23.4,23.4);
 }
 for(const b of world.buildings){
   if(!full&&dist(p,b)>120)continue;
   ctx.fillStyle="#"+b.accent.toString(16).padStart(6,"0");ctx.globalAlpha=b.h<run.water?.18:.62;
   ctx.fillRect(b.x-10.7,b.z-10.7,21.4,21.4);
   for(const a of b.wings)if(a.f===Math.floor(p.y/4)){
     ctx.beginPath();
     for(let j=0;j<=12;j++){
       const t=j/6-1,[x,,z]=a.point(a.shift+a.span*t,a.curve(t),0);ctx.lineTo(x,z);
     }
     for(const k of [1,-1]){const [x,,z]=a.point(a.shift+a.span*k,0,0);ctx.lineTo(x,z)}
     ctx.fill();
   }
   ctx.globalAlpha=1;
   if(b.place){ctx.strokeStyle="#98fbd9";ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.z,9.3,0,2*Math.PI);ctx.stroke()}
   ctx.fillStyle="white";ctx.font=full?"bold 10px Arial":"bold 7px Arial";ctx.textAlign="center";ctx.fillText(b.h,b.x,b.z+2.3);

 }
 for(const d of world.districts3d.ducts)if(Math.abs(d.y-p.y)<6&&dist(p,d)<34){
   ctx.strokeStyle="#f8b238";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(d.l,d.z);ctx.lineTo(d.r,d.z);ctx.stroke();
 }
 if(run.rule==="relay")run.gates.slice(run.gate).forEach((b,i)=>{
   ctx.strokeStyle=i===0?"#ffdf50":"#ff894d";ctx.lineWidth=i===0?2.4:1;
   ctx.beginPath();ctx.arc(b.x,b.z,12.8,0,2*Math.PI);ctx.stroke();
 });
 for(const l of world.links){
   if(!full&&dist(p,l)>124)continue;
   for(const b of [l.a,l.b]){
     const dx=l.dx*(b===l.a?1:-1),dz=l.dz*(b===l.a?1:-1);
     if((l.pads||l.line||l.drop||l.ramp)&&Math.hypot(b.x+dx*9-p.x,b.z+dz*9-p.z)<5&&Math.abs(b.h-p.y)<3)run.seen.add(l);
   }
   if(l.deck&&l.deck.some(o=>dist(o,p)<4&&Math.abs(o.hi-p.y)<2.8))run.seen.add(l);
   if(!run.seen.has(l))continue;
   const {x,z,dx,dz}=l;
   ctx.strokeStyle=l.pads?"#5ce5ff":l.line?"#ff6731":l.drop?"#ffd233":l.ramp?"#9dfc80":"#fff";
   ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(l.a.x+dx*10,l.a.z+dz*10);ctx.lineTo(l.b.x-dx*10,l.b.z-dz*10);ctx.stroke();
   if(l.deck){ctx.fillStyle="#fff";ctx.fillRect(x-1.35,z-1.35,2.7,2.7)}
   if(l.drop){
     ctx.beginPath();ctx.fillStyle="#ffe242";ctx.arc(x+Math.sign(l.drop.target.x-x)*4,z+Math.sign(l.drop.target.z-z)*4,2.1,0,Math.PI*2);ctx.fill();
   }
 }
 const floor=run.life.room;
 if(!full&&floor?.live&&!floor.core.off){
   ctx.fillStyle="#92ffc7";ctx.strokeStyle="#052a26";ctx.lineWidth=.52;
   for(const q of run.life.mats(floor)){
     ctx.fillRect(q.x-1,q.z-1,2,2);ctx.strokeRect(q.x-1,q.z-1,2,2);
   }
 }
 ctx.translate(p.x,p.z);
 if(run.rescue){ctx.fillStyle="#ff743a";ctx.beginPath();ctx.arc(run.rescue.x-p.x,run.rescue.z-p.z,4.5,0,Math.PI*2);ctx.fill()}
 const scale=full?1/.69:1/2.15;ctx.scale(scale,scale);
 if(full){
   const side=p.x>490?-1:1;
   ctx.fillStyle="#071a29";ctx.fillRect(side>0?23:-119,-15,96,30);
   ctx.font="bold 16px sans-serif";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText("你在这里",side*71,6);
   ctx.strokeStyle="#82fffd";ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(0,0,21+5*Math.sin(run.time*5),0,Math.PI*2);ctx.stroke();
 }
 ctx.rotate(p.yaw);ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,12);ctx.lineTo(0,7);ctx.lineTo(-12,12);ctx.closePath();
 ctx.lineJoin="round";ctx.strokeStyle="#041625";ctx.lineWidth=7;ctx.stroke();
 ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="#00e4ef";ctx.fill();
 ctx.restore();
}
const hints={chest:"E　打开补给箱",store:"E　进入补给站",slots:"E　三连摇奖",node:"E　破坏供电源",swing:"E　抓住悬杆",ladder:"E　攀爬",line:"E　搭乘滑索",pad:"空格　跳板起跳",drop:"空格　跃入沙坑"};
function hud(){
 const p=run.p,b=world.nearest(p.x,p.z);
 const venue=portWater(p.x,p.z)?"岬湾港":Math.abs(p.z+100)<15&&Math.abs(p.x)<66?"北站":Math.abs(p.z-104)<24&&Math.abs(p.x)<64?"南岸商场":Math.abs(p.x+104)<22&&Math.abs(p.z)<57?"西岸博物馆":arena.coords(p.x,p.z)[1]<24?"东岸体育场":dist(p,b)>21?"滨海公园":b.buildingSite?"施工楼":b.owner?b.owner.zh:uses[b.use];
 const destination=world.sites.find(a=>Math.abs(p.y-a.place.y)<2.5&&dist(a,p)<a.place.r+2);
 $("location").textContent=destination?skyPlaces[destination.place.kind]+" · "+destination.place.y.toFixed(1)+" m":(b.hub?.name||districts[b.zone].name)+" · "+venue+(Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))<11&&p.y<b.h?"  "+(Math.floor(p.y/4)+1)+"F · "+b.plans[Math.floor(p.y/4)]?.name:"");
 $("clock").textContent=run.overtime?"已逃生":run.rule==="relay"?stopwatch(run.time):run.rule==="flight"?"巡游":run.rule==="free"?"探索":formatTime(Math.ceil(TIME-run.time));
 $("alt").innerHTML="高度　"+p.y.toFixed(1)+(!run.overtime&&run.rule==="escape"?" / "+world.target:"")+" m<br><span>潮位　"+run.water.toFixed(1)+" m</span>";
 $("warn").textContent=run.wet?"连续触水　"+(10-run.wet).toFixed(1)+" 秒后失败":"";
 $("action").textContent=run.toastTime>0?run.toast:run.action;
 const life=run.life,hp=$("health").firstChild;
 hp.style.width=life.hp+"%";hp.style.background=life.hp<=30?"#ff603d":"#87f2d6";
 $("hpValue").textContent=life.hp+" / 100 HP";
 if(!life.ropes&&!life.long||run.mode||run.flying)life.aim=null;
 else if(run.time>=(life.nextAim||0)){life.aim=run.anchor();life.nextAim=run.time+.09}
 $("aim").textContent=life.aim?(padMode?"RT　":"G　")+life.aim.d.toFixed(1)+" m":"";
 $("armorLine").classList.toggle("active",life.shield);
 $("shieldHUD").textContent=(life.shield?"护盾就绪":"护盾空缺")+"　"+(life.armor?"甲 "+life.armor.protect+"%":"");
 const label=(life.gear?.name||"徒手")+"|"+life.packs+"|"+life.ropes+"|"+life.money+"|"+!!life.long+"|"+padMode;
 if($("loadout").dataset.last!==label){
   $("loadout").dataset.last=label;
   $("loadout").innerHTML="<div>"+icon("credit")+life.money+"</div><div>"+icon("med")+life.packs+" <kbd>"+(padMode?"RB":"H")+"</kbd></div><div>"+icon("rope")+(life.long?"180 m":life.ropes)+" <kbd>"+(padMode?"RT":"G")+"</kbd></div><div>"+icon(life.gear?weaponGlyph(life.gear):"fist")+(life.gear?.name||"徒手")+"</div>";
   $("nav").lastElementChild.textContent=padMode?"↑ 北　View 城市地图":"↑ 北　M 城市地图";
   $("gear").lastElementChild.textContent=padMode?"↑ 背包":"B 背包";
 }
 const room=life.room;
 let brief="";
 if(room?.core.first>=10){
   const core=room.core,points=core.points.filter(q=>!q.off);
   brief=core.off?"安保已停用":("电源 "+(3-points.length)+"/3 · "+points.map(q=>(q.f+1)+"F").join(" "));
   if(room.live&&!core.off){
      const safe=life.boots?.effect==="insulated"?"绝缘保护":life.insulated(room,p)?"安全落脚点":"漏电 · 跳向绿底白十字";
      brief=safe+" · "+brief;
    }
   if(room.shop)brief="补给站 · 青色商店 / 金色摇奖";
 }
 if(life.hunter)brief="外墙追踪 · "+brief;
 if(life.trial)brief="限时突围　"+Math.ceil(life.trial.until-run.time)+" s　升至 "+life.trial.y+" m　"+brief;
 if(life.climbing)brief="攀爬保护　"+brief;
 $("brief").textContent=brief;
 $("hud").style.boxShadow=life.hurt?"inset 0 0 90px #ff311888":"none";
 if(!run.wet&&life.alarm)$("warn").textContent="警报　"+life.alarm.units.filter(d=>d.hp).length+" 架　"+[...new Set(life.alarm.units.filter(d=>d.hp).map(d=>(d.f+1)+"F"))].join(" / ")+"　"+(life.alarm.locked?"隔离封锁":Math.ceil(life.alarm.until-run.time)+"s");
 const shot=life.hunter?.charge||life.alarm?.units.find(d=>d.hp&&d.charge)?.charge;
 if(shot&&!life.climbing&&!run.wet)$("warn").textContent="激光锁定　"+Math.max(0,shot.at-run.time).toFixed(1)+" s　移开或跳跃";
 const tip=run.flying?"空格 ↑　 C ↓　 Shift 加速　 滚轮调速　 V 步行":run.mode?(run.mode.type==="hang"?(run.mode.covered?"上方受阻　 A / D 横移　 S 松手":"A / D 横移　 W 撑起　 S 松手"):run.mode.type==="swing"?"W / S 蓄势　 空格 腾跃　 E 松手":run.mode.type==="ladder"?(run.mode.a.kind==="shaft"?"E　就近楼层出井　 S 下行":"S 下行　 空格 脱离"):""):run.near?(run.near.type==="door"?"E　"+(run.near.a.open?"关门":"开门")+" · "+run.near.a.name:run.near.a.kind==="shaft"?"E　攀爬电梯井":run.near.a.kind==="crane"?"E　攀登塔吊":hints[run.near.type]):run.glass?"左键 / F　破窗":world.districts3d.ducts.some(d=>Math.abs(p.z-d.z)<1.4&&Math.abs(p.x-d.x)<d.len/2+2.4&&Math.abs(p.y-slopeY(d,p.x,p.z))<.6)?"按住 C　钻入通风管":run.time<15&&p.y<.3?"Shift 疾跑　 F 破窗　 E 互动　 M 地图":"";
 const museum=world.districts3d.museum;
 const inHall=!run.flying&&!run.mode&&Math.abs(p.x+104)<18&&Math.abs(p.z)<52&&p.y>=7.98&&p.y<10.5;
 const solved=museum.progress===museum.order.length;
 let puzzle="";
 if(run.near?.type==="lift"&&!run.mode&&!run.flying)puzzle=solved?"E　乘坐货梯":"货梯断电 · "+museum.progress+" / 3";
 else if(inHall&&solved)puzzle="鲸歌 · 货梯已供电　"+Math.ceil(dist(p,museum.lift))+" m";
 else if(inHall){
   const inspect=run.near?.type==="art"?"E　"+museum.names[run.near.a.id][0]+"　·　":"";
   puzzle=inspect+"观星，借风，听螺声　"+museum.progress+" / 3";
 }
 const c=run.panel;
 if(c&&!run.flying&&!run.mode){
   const id=run.near?.type==="terminal"?run.near.a.id+1:0;
   const lights=[0,1,2].map(i=>c.code&(1<<i)?"●":"○").join(" ");
   puzzle=c.ready?(run.near?.type==="car"?"E　呼叫 / 乘坐 · S + E 下行":"供电恢复 · 返回升降台"):
     (id?"E　切换 "+id+" 号　":"")+(c.phase||c.route===9?(c.phase?"复核电路 ":"依次启动 ")+c.order.map(i=>i+1).join(" → ")+"　"+c.code+"/"+c.order.length:
     c.route===10?"联动相邻灯 · 点亮两端　"+lights:"9 秒内点亮三盏灯　"+lights+(c.code?"　"+Math.ceil(c.until-run.time)+"s":""));
 }
 const help=run.near?.type==="chest"&&run.near.a.open?"E　领取 "+run.near.a.reward.name:run.near?.custom?hints[run.near.type]:run.mode?.type==="lift"?"空格　脱离升降台":puzzle||tip;
 $("prompt").textContent=padMode?(help||"").replace(/空格/g,"A").replace(/Shift/g,"L3").replace(/滚轮/g,"方向键").replace(/\bE\b/g,"X").replace(/\bC\b/g,"B").replace(/\bF\b/g,"Y"):help||"";
 const peaks=world.ranking.slice(0,3);
 const target=run.rescue||run.gates[run.gate]||peaks.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
 beacon.visible=run.rule==="relay";beacon.position.set(target.x,target.h,target.z);
 const to=V(target.x,run.rule==="escape"?world.target:target.h+2,target.z).sub(cam.position),d=to.length(),mark=$("destination");
 const rel=to.applyQuaternion(cam.quaternion.clone().invert());
 const screen=Math.tan(cam.fov*Math.PI/360)*Math.max(-rel.z,.1);
 let u=rel.x/(screen*cam.aspect),v=-rel.y/screen;
 if(rel.z>=0){u=Math.sign(rel.x||1)*2.4;v=-.25}
 const fit=Math.max(1,Math.abs(u)/.81,Math.abs(v)/.78);
 mark.style.left=(50+u/fit*50)+"%";mark.style.top=Math.max(Math.abs(u/fit)<.48?innerHeight*.03+124:68,(.5+.5*v/fit)*innerHeight)+"px";
 mark.hidden=run.overtime||run.flying||run.rule==="flight";
 mark.lastChild.textContent=(run.rule==="relay"?"接力 "+(run.gate+1)+"/"+run.gates.length:run.rescue?"跃上救援机":target.index===60?"中央塔":target.i<0?"西湾塔":"东岸塔")+" "+Math.ceil(d)+" m";
 const submerged=run.water>cam.position.y;
 $("fx").style.background=submerged?"#006e9299":run.wet?"radial-gradient(ellipse,transparent 37%,#008cafb0)":"radial-gradient(ellipse,transparent 58%,#07213042)";
 const fullMap=!!run.input().KeyM;
 $("map").hidden=!fullMap;radar(fullMap);
}
function loop(now){
 const dt=Math.min(.25,(now-last)*.001);last=now;
 pollController(dt);
 const playing=state==="play";
 if(playing){
   frames++;
   if(now-sample>=1500){
     const fps=frames*1000/(now-sample);frames=0;sample=now;
     $("fps").textContent=Math.round(fps)+" FPS";
     if($("quality").value==="2"){
       const before=scale;
       scale=clamp(scale+(fps<29?-.15:fps>46?.05:0),.55,1.15);
       if(before!==scale)resize();
     }
   }
   const k=run.keys;
   applyMouse();
   look(((k.ArrowRight?1:0)-(k.ArrowLeft?1:0))*dt*2.35,((k.ArrowDown?1:0)-(k.ArrowUp?1:0))*dt*1.75);
   acc+=dt;
   while(acc>=1/120&&state==="play"){run.step(1/120);acc-=1/120}
   if(state!=="play"){requestAnimationFrame(loop);return}
   particles(dt);camera(dt);hud();props(run,dt);rescueView(run,cam);
   $("hud").classList.toggle("cinema",!!run.extraction);
   sound.update(Math.hypot(run.p.vx,run.p.vz),run.time,$("music").checked,true);
   if(run.end)stop(run.end);
 }
 if(dirty||playing||state==="menu"&&now-(loop.menuTime||0)>66){
   loop.menuTime=now;
   if(state==="menu")tour();
   light.setTime($("daytime").value,$("weather").value==="rain",run.time/TIME);
   advanceCity(now/1000,run,light.basic.uniforms.night.value);updateScene(cam.position,quality);light.draw(state==="menu"?-4:run.water,now/1000,quality);
   if(playing&&!run.flying&&!run.extraction)drawHands(run,dt,$("motion").checked);
   $("loading").hidden=true;dirty=false;
 }
 requestAnimationFrame(loop);
}
function profile(){
 const p=run.p,b=world.nearest(p.x,p.z),ctx=$("section").getContext("2d");
 const route=world.buildings.filter(a=>a.j===b.j).sort((a,b)=>a.i-b.i);
 const y=h=>463-h*410/GOAL,n=route.length,dx=850/Math.max(2,n-1),x=i=>148+dx*i;
 ctx.clearRect(0,0,1040,580);
 ctx.font="bold 21px Consolas";ctx.textAlign="right";
 for(let i=0;i<=GOAL;i+=40){
   ctx.fillStyle="#c3d3dc";ctx.fillText(i+"m",76,y(i)+7);
   ctx.fillStyle="#ffffff30";ctx.fillRect(87,y(i),930,1);
 }
 route.forEach((a,i)=>{
   const width=Math.min(dx*.64,112),left=x(i)-width/2;
   ctx.fillStyle="#203e50";ctx.fillRect(left,y(a.h),width,410*a.h/GOAL);
   ctx.strokeStyle="#"+a.accent.toString(16).padStart(6,"0");ctx.lineWidth=3;
   ctx.strokeRect(left,y(a.h),width,410*a.h/GOAL);
   for(let k=4;k<a.h;k+=4){ctx.fillStyle="#698596";ctx.fillRect(left,y(k),width,1)}
   ctx.textAlign="center";ctx.fillStyle="#e4f5ff";ctx.font="bold 15px Arial";ctx.fillText(a.h+"m",x(i),y(a.h)-12,dx*.96);
   
   ctx.fillStyle="#d5e4ec";ctx.font="20px Microsoft YaHei";
   ctx.fillText(a.index===60?"中央塔":a.buildingSite?"施工楼":uses[a.use],x(i),552,dx*.9);
 });
 if(run.rule==="escape"){ctx.fillStyle="#ff642a";ctx.fillRect(87,y(world.target),936,3);ctx.textAlign="right";ctx.fillText("安全高度 "+world.target+"m",1014,y(world.target)-7)}
 ctx.fillStyle="#19bdeb4a";ctx.fillRect(87,y(run.water),936,507-y(run.water));
 ctx.fillStyle="#57d8ff";ctx.fillRect(87,y(run.water),936,4);
 ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x(route.indexOf(b)),y(p.y),13,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#ff4d19";ctx.beginPath();ctx.arc(x(route.indexOf(b)),y(p.y),8,0,Math.PI*2);ctx.fill();
 $("level").textContent="●  当前 "+p.y.toFixed(1)+" m　　 ≈  潮位 "+run.water.toFixed(1)+" m";
 $("floorInfo").textContent="当前位置所在街区 · 东西向剖面"+(!run.overtime&&run.rule==="escape"?"　·　剩余 "+formatTime(Math.ceil(TIME-run.time)):"");
}
requestAnimationFrame(loop);
