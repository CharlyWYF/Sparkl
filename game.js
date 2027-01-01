"use strict";
const $=id=>document.getElementById(id);
const modePicker=$("modePicker");
const pauseVeil=$("pauseVeil");
const world=city(),sound=new Sound(),run=new Run(world,gameEvent);
let state="menu",view=0,last=performance.now(),acc=0,quality=1,dirty=true,scale=1,frames=0,sample=0,promptKey="",aimKey="";
let pauseMix=0,pauseTween=null,pauseExitTimer=0,hudHideTimer=0,restartArmed=false;
const PAUSE_FOV=13;
const canvas=$("world"),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.19,1650);
let camFov=62;
const light=lighting(renderer,scene,cam),updateScene=construct(scene,light,world);
const rescueView=rescueFlight(scene,light);
const props=activeProps(scene,world,light);
const drawHands=makeHands(renderer,cam,light.basic.uniforms),advanceCity=animatedCity(scene,world,light);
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
const MODE_META={
 escape:{name:"潮汐逃生",en:"TIDAL ESCAPE",no:"01"},
 relay:{name:"天台接力",en:"ROOFTOP RELAY",no:"02"},
 free:{name:"自由探索",en:"FREE ROAM",no:"03"},
 flight:{name:"飞行巡游",en:"FLIGHT TOUR",no:"04"}
};
function setGoLabel(text){$("goLabel").textContent=text}
function stopwatch(t){return formatTime(t)+"."+String(Math.floor(t*100)%100).padStart(2,"0")}
function modeStats(mode){
 const time=mode==="escape"?formatTime(roundSeconds()):mode==="relay"&&record?stopwatch(record):"∞";
 const height=mode==="escape"?world.target+" M":mode==="relay"?GOAL+" M":mode==="flight"?"480 M":"任意";
 return {time,height};
}
function previewArt(mode){
 const src=document.querySelector('.modeCard[data-mode="'+mode+'"] .modeArt');
 return src?src.outerHTML.replace(/m([A-D]\d)/g,"pv$1"):"";
}
function modesOpen(){return modePicker.classList.contains("open")}
function choose(mode){
 selected=mode;
 for(const el of document.querySelectorAll("[data-mode]")){
   const on=el.dataset.mode===mode;
   el.classList.toggle("chosen",on);el.setAttribute("aria-pressed",String(on));
 }
 const meta=MODE_META[mode];
 $("modeName").textContent=meta.name;$("modeNameEn").textContent=meta.en;$("modeNo").textContent=meta.no;
 $("modePreviewArt").innerHTML=previewArt(mode);
 for(const m of Object.keys(MODE_META)){
   const card=document.querySelector('.modeCard[data-mode="'+m+'"]');if(!card)continue;
   const st=modeStats(m);
   card.querySelector("[data-stat-time]").textContent=st.time;
   card.querySelector("[data-stat-height]").textContent=st.height;
 }
 const st=modeStats(mode);
 $("modeTime").textContent=st.time;$("modeHeight").textContent=st.height;
 if(state==="menu"){
   $("story").innerHTML=descriptions[mode][0];setGoLabel(descriptions[mode][1]);
 }else{
   setGoLabel(state==="win"&&mode===run.rule&&mode==="escape"?"继续探索":state==="pause"&&mode===run.rule?"继续":descriptions[mode][1]);
 }
}
function openModes(){
 if(state==="play"||modesOpen())return;
 modePicker.inert=false;
 modePicker.classList.add("open");modePicker.setAttribute("aria-hidden","false");
 $("menu").inert=true;$("modeOpen").setAttribute("aria-expanded","true");
 const active=modePicker.querySelector(".modeCard.chosen")||modePicker.querySelector(".modeCard");
 active?.focus();
}
function closeModes(){
 if(!modesOpen())return;
 modePicker.classList.remove("open");modePicker.setAttribute("aria-hidden","true");modePicker.inert=true;
 $("menu").inert=false;$("modeOpen").setAttribute("aria-expanded","false");
 if(document.activeElement===document.body||modePicker.contains(document.activeElement))$("modeOpen").focus();
}
for(const el of document.querySelectorAll("[data-mode]"))el.onclick=()=>{choose(el.dataset.mode);closeModes()};
$("modeOpen").onclick=openModes;
modePicker.addEventListener("click",e=>{if(!e.target.closest?.(".modeCard"))closeModes()});
const views=[
 [-353,115,385,11,62,99,4,"岬湾港","PORT AZUR"],
 [-108.7,16.81,-18,-103,15.5,-2,0,"西岸博物馆","WEST MUSEUM"],
 [103,94,51,101,5,-1,1,"东岸体育场","ARENA"],
 [-86,25,-99,-25,13,-106,2,"北站综合体","NORTH STATION"],
 [19,31,109,-23,13,101,3,"南岸商场","SOUTH GALLERIA"]
];
// Free exploration
// can begin at the location shown in the live tour.
const visits=[null,[-99.5,8,30,-.25],[94,.18,18,.32],[-31,10,-92,1.57],[14,0,110,0]];
for(let i=1;i<=4;i++){
 const [x,z]=venueOffsets[i];
 views[i][0]+=x;views[i][2]+=z;views[i][3]+=x;views[i][5]+=z;
 visits[i][0]+=x;visits[i][2]+=z;
}
for(const [k,title] of uses.entries()){
 const b=k===1?world.ranking.find(a=>a.owner?.k===0&&!a.atria.some(h=>h.f<=2&&h.f+2>=2)):world.buildings.find(a=>a.use===k&&(k!==2||a.plans[2]?.art?.length===2)&&!a.buildingSite&&!a.curtain&&a.floors>5);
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
views.push([-120,26,world.marina.boats[3].z+55,-63,7,world.marina.boats[3].z,2,"游艇码头","MARINA"]);
visits.push([-65-39*world.marina.boats[3].S,.1,world.marina.boats[3].z-16,Math.PI]);
views.push([195,17,world.marina.boats[5].z+62,218,7,world.marina.boats[5].z,1,"东岸游艇 · 艉甲板","EAST MARINA"]);
visits.push([218-39*world.marina.boats[5].S,1.22*world.marina.boats[5].S,world.marina.boats[5].z,Math.PI/2]);
for(const k of [5,6,7,8,9,10,11,4,3,2,1,0]){
 const tower=world.ranking.find(b=>b.atria.some(h=>h.route===k));
 const a=tower.atria.find(h=>h.route===k);
 const y=a.f*4;
 views.push([tower.x-8.4*a.dir,y+2.28,tower.z+2.91,tower.x,y+4.87,tower.z+6.8,tower.zone,hallTypes[k],["ATRIUM","STACKS","FRIEZE","PLENUM","PENDULUM","CLOISTER","TRUSS","STACK","OFFSET","SEQUENCE","CIRCUIT","EXPRESS"][k]]);
 visits.push([tower.x-([7.5,6.75,7.45,6.94,7.96][k]??3)*a.dir,y,tower.z+1.1,Math.PI]);
}
const settingsKey="highwater.settings.v1";
const prefs=[...document.querySelectorAll("#devCoins,#invincible,#infinite,#hitbox,#settingsOverlay input[id],#settingsOverlay select[id]")];
function saveSettings(){
 const data={audio:sound.enabled};
 for(const el of prefs)data[el.id]=el.type==="checkbox"?el.checked:el.value;
 data.minutes=String(Math.floor(roundSeconds()/60));data.seconds=String(roundSeconds()%60);
 try{localStorage.setItem(settingsKey,JSON.stringify(data))}catch{}
}

try{
 const saved=JSON.parse(localStorage.getItem(settingsKey))||{};
 for(const el of prefs){
   const v=saved[el.id];
   if(el.type==="checkbox"){if(typeof v==="boolean")el.checked=v}
   else if(el.options){if([...el.options].some(o=>o.value===v))el.value=v}
   else if(el.id==="devCoins"){if(Number.isSafeInteger(+v)&&+v>=0&&typeof v==="string"&&v.trim())el.value=v}
   else if(typeof v==="string"&&v.trim()&&Number.isFinite(+v))el.value=clamp(el.type==="number"?Math.trunc(+v):+v,+el.min,+el.max);
 }
 if(typeof saved.audio==="boolean")sound.enabled=saved.audio;
 // One-time migration: saved padSens values that were only old defaults (1 / 3 / 0.25) adopt the 2.5 default.
 try{
  if(!localStorage.getItem("highwater.padSens.v4")){
   if(["1","1.00","3","3.0","3.00",".25","0.25"].includes(saved.padSens))$("padSens").value="2.5";
   localStorage.setItem("highwater.padSens.v4","1");
  }
 }catch{}
}catch{}
syncSfxToggle();
for(const el of prefs)for(const ev of ["input","change"])el.addEventListener(ev,saveSettings);
const renderOptions={reflections:"off",post:"off",samples:0};
function resize(){
 const level=+$("quality").value;
 quality=level===2?Number(scale>(quality?.64:.76)):level;
 const reflectionMode=$("reflectionMode").value;
 const postMode=$("postMode").value;
 renderOptions.reflections=reflectionMode==="preset"
   ? (level===1?"all":level===2&&quality?"water":"off")
   : reflectionMode;
 renderOptions.post=postMode==="preset"
   ? (level===1?"full":level===2&&quality?"glow":"off")
   : postMode;
 renderOptions.samples=level===1&&renderOptions.post==="full"?2:0;
 const resolution=$("renderScale").value;
 const ceiling=resolution==="preset"?(level===1?1.45:level===2?1:.72):Number(resolution);
 const ratio=level===2?Math.min(scale,ceiling,Math.sqrt(2304000/(innerWidth*innerHeight))):ceiling;
 renderer.setPixelRatio(Math.min(devicePixelRatio,ratio));
 renderer.setSize(innerWidth,innerHeight,false);
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true;
}
addEventListener("resize",resize);resize();
function tour(){
 const [x,y,z,tx,ty,tz,i,title,en]=views[view];
 $("district").textContent=title||(selected==="free"?"随机街道":districts[i].name);$("districtEN").textContent=en||districts[i].en;
 cam.position.set(x,y,z);cam.fov=60;camFov=60;cam.updateProjectionMatrix();cam.lookAt(tx,ty,tz);
}
function changeView(d){view=(view+d+views.length)%views.length;dirty=true}
$("prev").onclick=()=>changeView(-1);$("next").onclick=()=>changeView(1);
function syncSfxToggle(){$("sfxToggle").textContent=sound.enabled?"开启":"静音"}
function dialog(k){
 $("historyPanel").hidden=k!=="history";$("controls").hidden=k!=="controls";$("info").showModal();
}
$("bulletin").onclick=()=>dialog("history");
$("settings").onclick=openSettings;
$("close").onclick=()=>$("info").close();
$("sfxToggle").onclick=()=>{sound.toggle();syncSfxToggle();saveSettings()};
$("settingsGuide").onclick=()=>{closeSettings(true);dialog("controls")};
$("closeSettings").onclick=()=>closeSettings();

const padNames=["A","B","X","Y","LB","RB","LT","RT","View","Start","L3","R3","↑","↓","←","→"];
const padName=i=>padNames[i]||("按键 "+(i+1));
const MOUSE_BUTTON_NAMES=["鼠标左键","鼠标中键","鼠标右键","鼠标后退键","鼠标前进键"];
function mouseCode(button){return "Mouse"+button}
function mouseButtonOf(code){
 if(code==="Mouse")return 0;
 const m=/^Mouse([0-4])$/.exec(code);
 return m?+m[1]:-1;
}
function keyLabel(code){
 const mb=mouseButtonOf(code);
 if(mb>=0)return MOUSE_BUTTON_NAMES[mb];
 if(code==="Space")return "空格";
 if(code.startsWith("Key"))return code.slice(3);
 if(code.startsWith("Shift"))return "Shift"+code.slice(5);
 if(code.startsWith("Control"))return "Ctrl"+code.slice(7);
 return code;
}
const keyShort={Space:"␣",ShiftLeft:"⇧",ShiftRight:"⇧",ControlLeft:"⌃",ControlRight:"⌃",Escape:"Esc",Enter:"↵",ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→"};
function keyGlyph(code){
 const mb=mouseButtonOf(code);
 if(mb>=0){
  const lit=['<path class="lit" d="M2 10h8v17H9a7 7 0 0 1-7-7z"/>','<rect class="lit" x="8.35" y="2.4" width="3.3" height="6.4" rx="1.65"/>','<path class="lit" d="M18 10h-8v17h1a7 7 0 0 0 7-7z"/>','<rect class="lit" x="0.2" y="5.8" width="3.1" height="5" rx="1.4"/>','<rect class="lit" x="0.2" y="12" width="3.1" height="5" rx="1.4"/>'][mb];
  return '<span class="glyph keyCap mouseCap mouse'+mb+'" title="'+MOUSE_BUTTON_NAMES[mb]+'"><svg viewBox="0 0 20 28"><rect x="2" y="1" width="16" height="26" rx="8"/>'+lit+'<path d="M10 1v9"/><path d="M2 10h16"/></svg></span>';
 }
 const text=code.startsWith("Key")?code.slice(3):(keyShort[code]||code);
 return '<span class="glyph keyCap'+(text.length>2?" wide":"")+'" title="'+keyLabel(code)+'">'+text+'</span>';
}
function padSvgImg(svg){
 const vb=svg.match(/viewBox="([^"]+)"/);
 let w=100,h=100;
 if(vb){
  const p=vb[1].trim().split(/[\s,]+/).map(Number);
  if(p[2]>0&&p[3]>0)h=+(w*p[3]/p[2]).toFixed(2);
 }
 const sized=svg.replace(/^<svg\b/,'<svg width="'+w+'" height="'+h+'"');
 return '<img class="padSvgImg" alt="" draggable="false" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sized)+'">';
}
function padGlyph(i,extra=""){
 const more=extra?" "+extra:"";
 const svg=window.PAD_SVG&&window.PAD_SVG[i];
 if(svg)return '<span class="glyph padGlyph icon'+more+'" title="'+padName(i)+'">'+padSvgImg(svg)+'</span>';
 const faces=["A","B","X","Y"],tones=["a","b","x","y"];
 if(i<4)return '<span class="glyph padGlyph face '+tones[i]+more+'" title="'+faces[i]+'">'+faces[i]+'</span>';
 if(i===4||i===5)return '<span class="glyph padGlyph bumper'+more+'" title="'+(i===4?"LB":"RB")+'">'+(i===4?"L":"R")+'</span>';
 if(i===6||i===7)return '<span class="glyph padGlyph trigger'+more+'" title="'+(i===6?"LT":"RT")+'">'+(i===6?"L":"R")+'</span>';
 if(i===8)return '<span class="glyph padGlyph center'+more+'" title="View">≡</span>';
 if(i===9)return '<span class="glyph padGlyph center'+more+'" title="Start">▮▮</span>';
 if(i===10||i===11)return '<span class="glyph padGlyph stick'+more+'" title="'+(i===10?"L3":"R3")+'">'+(i===10?"L":"R")+'</span>';
 if(i>=12&&i<=15)return '<span class="glyph padGlyph dpad'+more+'" title="方向键">'+["↑","↓","←","→"][i-12]+'</span>';
 return '<span class="glyph padGlyph center'+more+'" title="'+padName(i)+'">'+i+'</span>';
}
function padButton(id){
 const fallback=PAD_ACTIONS.find(a=>a.id===id)?.button;
 const button=Object.hasOwn(padBindings,id)?padBindings[id]:fallback;
 return Number.isInteger(button)?button:0;
}
function padActionGlyph(id,extra=""){return padGlyph(padButton(id),extra)}
function padExtraGlyph(name,extra=""){
 const more=extra?" "+extra:"";
 const svg=window.PAD_EXTRA&&window.PAD_EXTRA[name];
 if(svg)return '<span class="glyph padGlyph icon'+more+'" title="'+(name==="dpad"?"方向键":name)+'">'+padSvgImg(svg)+'</span>';
 return padGlyph(12,extra);
}
const keyPromptHTML=text=>{
 const boxes=[],mark=html=>"\u0001"+(boxes.push(html)-1)+"\u0002";
 const box=k=>'<span class="kbdKey'+(k.length>1||/[↑↓←→]/.test(k)?" wide":"")+'">'+k+'</span>';
 let s=String(text||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const arrows=/空格\s*[↑↓←→]|方向键/.test(text);
 s=s.replace(/空格|Shift|Ctrl|Tab|Esc|左键|右键|滚轮|方向键/g,m=>mark(box(m)));
 if(arrows)s=s.replace(/[↑↓←→]/g,m=>mark(box(m)));
 s=s.replace(/(^|[^A-Za-z0-9])([A-Z])(?![A-Za-z0-9])/g,(_,pre,k)=>pre+mark(box(k)));
 return s.replace(/\u0001(\d+)\u0002/g,(_,i)=>boxes[+i]);
};
function padPrompt(text){
 const slots=[],put=html=>"\u0001"+(slots.push(html)-1)+"\u0002";
 let s=String(text||"");
 s=s.replace(/左键\s*\/\s*F/g,()=>put(padActionGlyph("melee","inline")));
 s=s.replace(/A\s*\/\s*D/g,()=>put(padActionGlyph("left","inline")+" / "+padActionGlyph("right","inline")));
 s=s.replace(/W\s*\/\s*S/g,()=>put(padActionGlyph("forward","inline")+" / "+padActionGlyph("back","inline")));
 const words=[["空格","jump"],["Shift","sprint"],["滚轮","dpad"],["方向键","dpad"],["左键","melee"]];
 for(const [word,id] of words)s=s.split(word).join(put(id==="dpad"?padExtraGlyph("dpad","inline"):padActionGlyph(id,"inline")));
 const keys={E:"interact",C:"crouch",F:"melee",M:"map",G:"grapple",H:"heal",V:"fly",W:"forward",S:"back",A:"left",D:"right"};
 s=s.replace(/\b([ECFMGHVWSAD])\b/g,m=>put(padActionGlyph(keys[m],"inline")));
 return s.replace(/\u0001(\d+)\u0002/g,(_,i)=>slots[+i]);
}
function hydratePadHints(root=document){
 for(const el of root.querySelectorAll("[data-pad-index]"))el.innerHTML=padGlyph(+el.dataset.padIndex,"inline");
 for(const el of root.querySelectorAll("[data-pad-action]"))el.innerHTML=padActionGlyph(el.dataset.padAction,"inline");
 for(const el of root.querySelectorAll("[data-pad-extra]"))el.innerHTML=padExtraGlyph(el.dataset.padExtra,"inline");
}
hydratePadHints();
const TAB_ICONS={
 game:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.2 2L15 15H9l-1.8 2A3 3 0 0 1 2 15v-3a4 4 0 0 1 4-4Z"/><path d="M7 11v4M5 13h4M16.5 12h.01M18.5 14h.01"/></svg>',
 controls:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
 video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
 audio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/></svg>'
};
const settingsPages=[["game","游戏"],["controls","操作"],["video","画面"],["audio","音频"]];
const settingsTabs=$("settingsTabs"),settingsBody=$("settingsBody");
let settingsPage=0,settingsCol=0,rebindAction=null,rebindKeyAction=null;
for(const [id,label] of settingsPages){
 const b=document.createElement("button");b.type="button";b.dataset.page=id;
 b.innerHTML=TAB_ICONS[id]+"<b>"+label+"</b>";
 b.onclick=()=>{if(isRebinding())clearRebind();if(isKeyRebinding())clearKeyRebind();showSettingsPage(id)};settingsTabs.append(b);
}
function settingsRows(){
 const page=settingsBody.querySelector(".settingsPage:not([hidden])");
 return page?[...page.querySelectorAll(".setting-row:not([hidden])")]:[];
}
// Every row exposes a list of focusable cells. Bind rows have two columns
// (keyboard, gamepad); ordinary rows have a single value control. settingsCol
// tracks which column the pad cursor is on so ↑/↓ keep it while changing rows.
function settingCells(row){
 if(row.classList.contains("bind-row"))return [...row.querySelectorAll(".bindBtn:not(:disabled)")];
 return [...row.querySelectorAll(".settingControl > *")];
}
function focusSettingRow(i){
 const rows=settingsRows();if(!rows.length)return;
 const row=rows[(i+rows.length)%rows.length];
 for(const r of rows)r.classList.toggle("active",r===row);
 const cells=settingCells(row);
 const cell=cells[Math.min(settingsCol,cells.length-1)];
 cell?.focus({preventScroll:true});
 row.scrollIntoView({block:"nearest"});
}
function showSettingsPage(id){
 const i=Math.max(0,settingsPages.findIndex(p=>p[0]===id));
 settingsPage=(i+settingsPages.length)%settingsPages.length;
 [...settingsTabs.children].forEach((b,k)=>b.classList.toggle("chosen",k===settingsPage));
 document.querySelectorAll(".settingsPage").forEach((p,k)=>{p.hidden=k!==settingsPage});
 settingsBody.scrollTop=0;settingsCol=0;focusSettingRow(0);
}
function settingsPageStep(d){showSettingsPage(settingsPages[(settingsPage+d+settingsPages.length)%settingsPages.length][0])}
function settingsMove(d){
 const rows=settingsRows(),i=rows.indexOf(document.activeElement?.closest(".setting-row"));
 focusSettingRow(i<0?0:i+d);
}
function settingsAdjust(d){
 const row=document.activeElement?.closest(".setting-row");
 if(!row)return;
 // Bind rows: left/right switch between the keyboard and gamepad columns.
 if(row.classList.contains("bind-row")){
  const cells=settingCells(row);
  if(cells.length<2)return;
  const cur=Math.min(settingsCol,cells.length-1);
  const next=clamp(cur+d,0,cells.length-1);
  if(next===cur)return;
  settingsCol=next;
  cells[next].focus({preventScroll:true});
  row.scrollIntoView({block:"nearest"});
  return;
 }
 const el=document.activeElement?.matches(".settingControl input,.settingControl select")?document.activeElement:row?.querySelector(".settingControl input,.settingControl select");
 if(!el||el.tagName==="BUTTON")return;
 if(el.type==="checkbox")el.click();
 else if(el.tagName==="SELECT"){
   const next=clamp(el.selectedIndex+d,0,el.length-1);
   if(next!==el.selectedIndex){el.selectedIndex=next;el.dispatchEvent(new Event("change"))}
 }else if(el.type==="range"||el.type==="number"){
   if(d>0)el.stepUp();else el.stepDown();
   el.dispatchEvent(new Event("input"));el.dispatchEvent(new Event("change"));
 }
}
function settingsActivate(){
 const el=document.activeElement;if(!el)return;
 if(el.dataset?.key)beginKeyRebind(el.dataset.key);
 else if(el.classList?.contains("bindBtn"))beginRebind(el.dataset.action);
 else if(el.tagName==="BUTTON"||el.type==="checkbox")el.click();
}

function renderBindings(){
 const box=$("bindRows");box.textContent="";
 for(const a of KEY_ACTIONS){
  if(a.fixed)continue;
  const row=document.createElement("div");row.className="setting-row bind-row";
  const text=document.createElement("div");text.className="settingText";text.innerHTML="<b>"+a.label+"</b>";
  const key=document.createElement("button");key.className="bindBtn";key.type="button";key.dataset.key=a.id;
  key.innerHTML=keyGlyph(keyBindings[a.id][0]);key.title=keyLabel(keyBindings[a.id][0]);key.onclick=()=>beginKeyRebind(a.id);
  const padAction=PAD_ACTIONS.find(p=>p.id===a.id);
  const pad=document.createElement("button");pad.className="bindBtn";pad.type="button";
  if(padAction){
   pad.dataset.action=a.id;pad.innerHTML=padGlyph(padBindings[a.id]);pad.title=padName(padBindings[a.id]);pad.onclick=()=>beginRebind(a.id);
  }else{
   pad.disabled=true;pad.classList.add("empty");pad.innerHTML=a.id.startsWith("look")?"右摇杆 "+keyShort[a.key]:a.id==="developer"?padGlyph(10,"inline")+" + "+padGlyph(11,"inline"):padActionGlyph(a.id==="shorten"?"forward":"back","inline");pad.title="随关联动作改键";
  }
  row.append(text,key,pad);box.append(row);
 }
}
function focusAction(id,key){
 settingsCol=key?0:1;
 const i=settingsRows().findIndex(r=>[...r.querySelectorAll(".bindBtn")].some(b=>key?b.dataset.key===id:b.dataset.action===id));
 focusSettingRow(i<0?0:i);
}
function beginRebind(id){
 if(!KEY_ACTIONS.some(a=>a.id===id&&!a.fixed))return;
 if(isKeyRebinding())clearKeyRebind();
 if(rebindAction&&rebindAction!==id)clearRebind();
 settingsCol=1;
 rebindAction=id;
 const btn=settingsBody.querySelector('.bindBtn[data-action="'+id+'"]');
 if(btn){btn.classList.add("listening");btn.textContent="按键…"}
}
function clearRebind(){
 const id=rebindAction;rebindAction=null;renderBindings();
 if(id)focusAction(id);
}
function gamepadRebind(index){
 if(!rebindAction)return;
 if(index!==9)setPadBinding(rebindAction,index);
 clearRebind();
}
function isRebinding(){return !!rebindAction}
function beginKeyRebind(id){
 if(!KEY_ACTIONS.some(a=>a.id===id&&!a.fixed))return;
 if(isRebinding())clearRebind();
 if(rebindKeyAction&&rebindKeyAction!==id)clearKeyRebind();
 settingsCol=0;
 rebindKeyAction=id;
 const btn=settingsBody.querySelector('.bindBtn[data-key="'+id+'"]');
 if(btn){btn.classList.add("listening");btn.textContent="按键…"}
}
function clearKeyRebind(){
 const id=rebindKeyAction;rebindKeyAction=null;renderBindings();
 if(id)focusAction(id,true);
}
function finishKeyRebind(code){
 if(!rebindKeyAction)return;
 if(code!=="Escape")setKeyBinding(rebindKeyAction,code);
 clearKeyRebind();
}
function isKeyRebinding(){return !!rebindKeyAction}
let settingsCloseTimer=0;
function openSettings(){
 if(state==="play")return;
 const d=$("settingsOverlay");
 if(d.open)return;
 clearTimeout(settingsCloseTimer);
 syncSfxToggle();syncCoinRows();
 d.classList.remove("closing");
 d.showModal();renderBindings();showSettingsPage(settingsPages[0][0]);
}
function closeSettings(immediate=false){
 const d=$("settingsOverlay");
 if(!d.open||d.classList.contains("closing"))return;
 if(isRebinding())clearRebind();if(isKeyRebinding())clearKeyRebind();
 clearTimeout(settingsCloseTimer);
 if(immediate){d.classList.remove("closing");d.close();return}
 d.classList.add("closing");
 settingsCloseTimer=setTimeout(()=>{
   d.classList.remove("closing");
   if(d.open)d.close();
 },300);
}
$("settingsOverlay").addEventListener("cancel",e=>{e.preventDefault();closeSettings()});
for(const id of ["quality","renderScale","reflectionMode","postMode"])$(id).onchange=resize;
for(const id of ["daytime","weather"])$(id).onchange=()=>{dirty=true};
function roundSeconds(){
 return Math.max(60,clamp(Math.trunc(+$("minutes").value),0,999)*60+clamp(Math.trunc(+$("seconds").value),0,59));
}
for(const [id,digits] of [["sens",2],["padSens",1],["fov",0]]){
 const el=$(id),v=document.createElement("input");
 v.type="number";v.className="rangeNum";v.min=el.min;v.max=el.max;v.step=el.step;
 el.after(v);
 el.oninput=()=>v.value=(+el.value).toFixed(digits);
 v.oninput=()=>{if(v.value===""||v.value==="-")return;const n=+v.value;if(Number.isFinite(n))el.value=clamp(n,+el.min,+el.max)};
 v.onchange=()=>v.value=(+el.value).toFixed(digits);
 el.oninput();
 v.addEventListener("input",saveSettings);
}
for(const id of ["minutes","seconds"])$(id).onchange=()=>{
 const t=roundSeconds();$("minutes").value=Math.floor(t/60);$("seconds").value=t%60;choose(selected);
};
// Debug only. Draw the same spatial-query bounds used for player movement.
let hitLines,hitTime=0;
function updateHitboxes(now){
 const enabled=run.life.developer&&$("hitbox").checked&&!run.extraction&&["play","dev","pause"].includes(state);
 if(!enabled){if(hitLines)hitLines.visible=false;return}
 if(hitLines?.visible&&now-hitTime<75)return;
 hitTime=now;
 if(!hitLines){
   hitLines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({
     vertexColors:true,transparent:true,opacity:.86,depthWrite:false,depthTest:false
   }));
   hitLines.frustumCulled=false;hitLines.renderOrder=999;
   scene.add(hitLines);
 }
 const p=run.p,coords=[],colors=[];
 function edge(a,b,c){
   coords.push(...a,...b);colors.push(...c,...c);
 }
 const solid=[.02,.86,1],ramp=[1,.69,.04],fragile=[1,.08,.12];
 for(const o of world.around(p.x,p.z,14)){
   if(o.open||o.hi<p.y-4||o.lo>p.y+6)continue;
   const {l,r,n,s,hi,lo}=o;
   if(o.surface){
     const sample=(x,z)=>[x,o.surface(x,z),z];
     for(let x=l;x<=r;x++)for(let z=n;z<=s;z++){
       const a=sample(x,z);
       if(!Number.isFinite(a[1]))continue;
       for(const b of [sample(x+1,z),sample(x,z+1)])
         if(b[0]<=r&&b[2]<=s&&Number.isFinite(b[1]))edge(a,b,ramp);
     }
     continue;
   }
   const incline=o.type==="slope",c=incline?ramp:o.frag||o.type==="glass"?fragile:solid;
   let corners=[[l,n],[r,n],[r,s],[l,s]];
   if(o.oriented){
     const {a,b,halfLength:u,halfWidth:v}=o.oriented;
     corners=[[-u,-v],[u,-v],[u,v],[-u,v]].map(([i,j])=>[o.x+a*i-b*j,o.z+b*i+a*j]);
   }
   const top=corners.map(([x,z])=>[x,incline?slopeY(o,x,z):hi,z]);
   const bottom=top.map(([x,y,z])=>[x,incline?y-.13:lo,z]);
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     edge(top[i],top[j],c);edge(bottom[i],bottom[j],c);edge(top[i],bottom[i],c);
   }
 }
 const life=run.life;
 for(const d of [...(life.alarm?.units||[]),life.hunter]){
   if(!d?.hp||Math.hypot(p.x-d.x,p.y-d.y,p.z-d.z)>18)continue;
   const bounds=[.62,.27,.47],center=[d.x,d.y,d.z];
   for(let axis=0;axis<3;axis++){
     for(const i of [-1,1])for(const j of [-1,1]){
       const start=center.map((n,k)=>n+bounds[k]*[ -1,i,j ][(k-axis+3)%3]);
       const end=start.slice();end[axis]+=bounds[axis]*2;
       edge(start,end,[1,.62,.05]);
     }
     let last;
     for(let i=0;i<=20;i++){
       const t=i*Math.PI/10,q=[d.x,d.y,d.z];
       q[axis]+=.46*Math.cos(t);q[(axis+1)%3]+=.46*Math.sin(t);
       if(last)edge(last,q,[1,.2,.85]);
       last=q;
     }
   }
 }
 if(!hitLines.geometry.attributes.position||hitLines.geometry.attributes.position.count<coords.length/3){
   hitLines.geometry.dispose();
   hitLines.geometry=new THREE.BufferGeometry();
   for(const key of ["position","color"])hitLines.geometry.setAttribute(key,
     new THREE.BufferAttribute(new Float32Array(Math.max(3072,coords.length*2)),3).setUsage(THREE.DynamicDrawUsage));
 }
 const {position,color}=hitLines.geometry.attributes;
 position.array.set(coords);color.array.set(colors);
 position.needsUpdate=color.needsUpdate=true;
 hitLines.geometry.setDrawRange(0,coords.length/3);
 hitLines.visible=true;
}
const panel=$("devPanel");
let panelFrom=null;
function openDeveloper(){
 if(panel.open||run.extraction||!["menu","pause","play"].includes(state))return;
 panelFrom=state;
 if(state==="play"){
   state="dev";clearMouse();releaseMouse();run.keys={};run.pad={};run.jump=0;run.use=run.punch=false;
 }
 $("devOptions").hidden=false;
 $("developer").checked=true;
 $("flightHint").textContent="V / R3 切换，关闭后恢复重力";
 applyDeveloper();
 panel.showModal();$("developer").focus();
}
function closeDeveloper(){
 panel.close();
 if(panelFrom==="play"){
   state="play";last=sample=performance.now();acc=frames=0;
   if(!padMode)lockMouse();
 }
 panelFrom=null;
}
function syncDev(){
 const l=run.life;
 l.invincible=!!l.developer&&$("invincible").checked;
 l.infinite=!!l.developer&&$("infinite").checked;
}
function syncCoinRows(){
 const live=run.life.developer&&!run.extraction&&(state==="pause"||state==="dev");
 $("devCoins").closest(".setting-row").hidden=!$("developer").checked;
 $("devFlight").closest(".setting-row").hidden=!live;
 $("devFlight").checked=run.flying;
 $("devTeleportRow").hidden=!live||!teleportTarget();
 $("liveCoins").closest(".setting-row").hidden=!live;
 if(live)$("liveCoins").value=run.life.money;
}
function teleportTarget(){
 const b=world.buildings.find(b=>b.zone===4&&b.owner?.zh==="折线建筑");
 if(!b)return null;
 const level=29;
 return {b,x:b.x,z:b.z,y:level*4,level};
}
function devTeleport(){
 if(!run||run.extraction||(state!=="pause"&&state!=="dev"))return;
 const t=teleportTarget();if(!t)return;
 const p=run.p;
 run.flying=false;
 Object.assign(p,{x:t.x,z:t.z,y:t.y,vx:0,vy:0,vz:0,ground:true,yaw:-Math.PI/2,pitch:.045,slide:0,wall:0,wallTime:0,wallLock:0,glide:false,roll:0,land:0,stride:0,bob:0,coyote:0,eye:1.61,hit:0,track:null,kickTime:0,wallEnded:false});
 Object.assign(run,{mode:null,near:null,glass:null,inspect:null,keys:{},pad:{},jump:0,use:false,punch:false,stun:0,fallPeak:null,wet:0,action:"",toast:"",toastTime:0});
 const l=run.life;
 if(l){l.trial=null;l.alarm=null;l.hunter=null;l.b=null;l.nextQuery=0;l.hurt=0;l.attack=0;l.room=null}
 dirty=true;
 $("devFlight").checked=false;
 closeDeveloper();
}
function setDeveloperFlight(active){
 if(run.flying!==active)run.toggleFlight();
 $("devFlight").checked=run.flying;
 $("flightHint").textContent=run.flying!==active?(active?"请先离开升降台":"请先飞离障碍物，再关闭飞行或开发者模式"):"V / R3 切换，关闭后恢复重力";
 return run.flying===active;
}
$("devFlight").onchange=()=>setDeveloperFlight($("devFlight").checked);
function applyDeveloper(){
 if(state==="pause"||state==="dev"){
   const l=run.life;
   if($("developer").checked)l.developerKit(l.money);
   else if(!run.unrestrictedFlight&&run.flying&&!setDeveloperFlight(false))$("developer").checked=true;
   else l.leaveDeveloper();
   run.inspect=null;syncDev();
 }
 syncCoinRows();
}
$("devDone").onclick=closeDeveloper;
$("devTeleport").onclick=devTeleport;
$("devOpen").onclick=openDeveloper;
panel.oncancel=e=>{e.preventDefault();closeDeveloper()};
$("developer").onchange=applyDeveloper;
$("hitbox").onchange=()=>{dirty=true;hitTime=0};
$("infinite").onchange=$("invincible").onchange=syncDev;
function devPad(press){
 const controls=[...panel.querySelectorAll("button,input")].filter(x=>x.getClientRects().length);
 const el=document.activeElement,i=controls.indexOf(el);
 if(press(1)||press(9))return closeDeveloper();
 if(press(0))return el.click();
 const delta=press(12)?-1:press(13)?1:0;
 if(delta)controls[(i+delta+controls.length)%controls.length].focus();
 if(press(14)||press(15)){
   if(el.type==="number"){
     el.value=Math.max(0,+el.value+(press(15)?100:-100));el.dispatchEvent(new Event("change"));
   }else if(el.type==="checkbox")el.click();
   else controls[(i+1)%controls.length].focus();
 }
}
for(const id of ["devCoins","liveCoins"]){
 const el=$(id);
 const valid=()=>Number.isSafeInteger(el.valueAsNumber)&&el.valueAsNumber>=0;
 let last=el.value;
 el.oninput=()=>{
   if(!valid())return;
   last=el.value;
   if(id==="liveCoins"&&run.life.developer&&!run.extraction)run.life.money=el.valueAsNumber;
 };
 el.onchange=()=>{
   if(!valid())el.value=id==="liveCoins"?run.life.money:last;
   el.oninput();saveSettings();
 };
}
choose(selected);
const slotPulse={med:0,rope:0},slotShake={med:0,rope:0},slotSwap={bag:0};
const coinRoll={shown:null,from:0,to:0,start:0,dur:0,raf:0,hold:false};
function holdCoinDisplay(value){
 if(coinRoll.raf){cancelAnimationFrame(coinRoll.raf);coinRoll.raf=0}
 coinRoll.hold=true;coinRoll.shown=value;
 const el=$("coinNum");if(el){el.classList.remove("coinRoll");el.textContent=value}
}
function releaseCoinDisplay(){coinRoll.hold=false}
function setCoin(value){
 const el=$("coinNum");
 if(!el)return;
 if(coinRoll.hold)return;
 const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(coinRoll.raf&&value===coinRoll.to)return;
 if(coinRoll.shown===value)return;
 if(calm&&coinRoll.raf){cancelAnimationFrame(coinRoll.raf);coinRoll.raf=0;el.classList.remove("coinRoll")}
 if(coinRoll.shown===null||calm){
   if(coinRoll.raf){cancelAnimationFrame(coinRoll.raf);coinRoll.raf=0}
   coinRoll.shown=value;
   el.classList.remove("coinRoll");
   el.textContent=value;
   return;
 }
 coinRoll.from=coinRoll.shown;
 coinRoll.to=value;
 coinRoll.start=performance.now();
 coinRoll.dur=Math.min(720,400+Math.log10(Math.abs(value-coinRoll.from)+1)*120);
 cancelAnimationFrame(coinRoll.raf);
 el.classList.remove("coinRoll");
 void el.offsetWidth;
 el.classList.add("coinRoll");
 const step=now=>{
   const t=Math.min(1,(now-coinRoll.start)/coinRoll.dur);
   const e=1-Math.pow(1-t,3);
   const v=Math.round(coinRoll.from+(coinRoll.to-coinRoll.from)*e);
   coinRoll.shown=v;
   el.textContent=v;
   if(t<1){coinRoll.raf=requestAnimationFrame(step)}
   else{
     coinRoll.raf=0;
     coinRoll.shown=coinRoll.to;
     el.textContent=coinRoll.to;
     el.classList.remove("coinRoll");
   }
 };
 coinRoll.raf=requestAnimationFrame(step);
}
let lastGearRef;
let hpShown=null,hpCrossTimer=0,hpHealToken=0,hpHealCleanup=0;
function hpBarShake(){
 const bar=$("health");
 if(!bar)return;
 bar.classList.remove("hpHurt");
 void bar.offsetWidth;
 bar.classList.add("hpHurt");
}
function spawnHealCrosses(from,to){
 if(hpCrossTimer)clearInterval(hpCrossTimer);
 const bar=$("health");
 let ticks=0;
 const spawn=()=>{
   const r=bar.getBoundingClientRect();
   if(!r.width)return;
   for(let k=0;k<1;k++){
     const x=document.createElement("i");
     x.className="hpCross";
     x.textContent="+";
     const frac=from+(to-from)*Math.random();
     x.style.left=(r.left+r.width*frac)+"px";
     x.style.top=(r.top+r.height*(.12+Math.random()*.76))+"px";
     x.style.fontSize=(9+Math.random()*8).toFixed(1)+"px";
     x.style.setProperty("--r",Math.round(Math.random()*56-28)+"deg");
     document.body.appendChild(x);
     setTimeout(()=>x.remove(),760);
   }
 };
 spawn();
 hpCrossTimer=setInterval(()=>{
   spawn();
   if(++ticks>=13){clearInterval(hpCrossTimer);hpCrossTimer=0}
 },52);
}
function setHealthVisual(cur){
 const life=run.life,bar=$("health"),fill=bar.querySelector(".hpFill"),loss=bar.querySelector(".hpLoss"),gain=bar.querySelector(".hpGain");
 if(hpShown===null){hpShown=cur;}
 const prev=hpShown;
 if(cur!==prev){
   hpShown=cur;
   if(cur<prev){
     // Damage: keep the lost span red for a beat, then let it drain while the bar jolts.
     clearTimeout(hpHealCleanup);hpHealToken++;
     bar.classList.remove("hpHealing");
     gain.style.transition="none";gain.style.width="0%";
     loss.style.transition="none";
     loss.style.left=cur+"%";
     loss.style.width=(prev-cur)+"%";
     loss.style.opacity="1";
     void loss.offsetWidth;
     loss.style.transition="width .46s cubic-bezier(.22,.7,.28,1) .14s,opacity .3s ease .42s";
     loss.style.width="0%";
     loss.style.opacity="0";
     hpBarShake();
   }else{
     // Heal: grow slowly, show the gained span green then blend it to white, popping green crosses.
     const delta=cur-prev;
     bar.classList.remove("hpHurt");
     bar.classList.add("hpHealing");
     const token=++hpHealToken;
     gain.style.transition="none";
     gain.style.left=prev+"%";
     gain.style.width="0%";
     gain.style.backgroundColor="#4df3a1";
     gain.style.opacity="1";
     void gain.offsetWidth;
     gain.style.transition="width .62s cubic-bezier(.24,.8,.3,1),background-color .44s ease .48s";
     gain.style.width=delta+"%";
     gain.style.backgroundColor="#eef6ff";
     spawnHealCrosses(prev/100,cur/100);
     clearTimeout(hpHealCleanup);
     hpHealCleanup=setTimeout(()=>{
       if(token!==hpHealToken)return;
       bar.classList.remove("hpHealing");
       gain.style.transition="opacity .16s ease";
       gain.style.opacity="0";
       setTimeout(()=>{if(token===hpHealToken){gain.style.transition="none";gain.style.width="0%"}},180);
     },940);
   }
 }
 fill.style.width=cur+"%";
 fill.style.background=cur<=30?"#ff6a3d":"#eef6ff";
}
function slotCircle(kind){return document.querySelector('#loadoutCenter .cSlot[data-fx="'+kind+'"]')}
function slotRipple(slot,kind){
 if(!slot)return;
 const r=slot.getBoundingClientRect(),ring=document.createElement("i");
 ring.className="slotRipple "+kind;
 ring.style.left=(r.left+r.width/2)+"px";ring.style.top=(r.top+r.height/2)+"px";
 document.body.appendChild(ring);
 const drop=()=>ring.remove();
 ring.addEventListener("animationend",drop,{once:true});
 setTimeout(drop,2100);
}
function pulseSlot(kind){
 slotPulse[kind]=performance.now();
 const slot=slotCircle(kind);
 if(!slot)return;
 slot.classList.remove("qpop");
 void slot.offsetWidth;
 slot.classList.add("qpop");
 slot.addEventListener("animationend",()=>slot.classList.remove("qpop"),{once:true});
 setTimeout(()=>slot.classList.remove("qpop"),600);
 slotRipple(slot,kind);
}
function shakeSlot(kind){
 slotShake[kind]=performance.now();
 const slot=slotCircle(kind);
 if(!slot)return;
 slot.classList.remove("qshake");
 void slot.offsetWidth;
 slot.classList.add("qshake");
 slot.addEventListener("animationend",()=>slot.classList.remove("qshake"),{once:true});
 setTimeout(()=>slot.classList.remove("qshake"),700);
}
function lootTarget(a){
 const w=innerWidth,h=innerHeight;
 const spot=el=>{if(!el)return null;const r=el.getBoundingClientRect();return r.width&&r.height?{x:r.left+r.width/2,y:r.top+r.height/2}:null};
 const slot=kind=>spot(slotCircle(kind));
 // cash -> bottom-left coin readout; med -> medicine circle; weapon auto-equipped into an empty hand -> held-weapon circle;
 // shield -> bottom-left status block; rope -> rope circle; weapons/armor/boots/tools -> bottom-right bag corner.
 if(a.kind==="cash")return spot($("coinNum"))||{x:w*.14,y:h*.93};
 if(a.kind==="shield")return spot(document.querySelector("#vitals .vitalRow:nth-of-type(2) .vitalIcon"))||{x:w*.12,y:h*.88};
 if(a.kind==="med")return slot("med")||{x:w*.42,y:h*.86};
 if(a.kind==="weapon"&&!run.life.gear&&!(a.eagle&&run.life.weapons.some(w=>w.eagle)))return slot("bag")||{x:w*.5,y:h*.86};
 if(a.kind==="rope")return slot("rope")||{x:w*.58,y:h*.86};
 return spot(document.querySelector("#bagCorner .bcMark"))||{x:w-62,y:h-62};
}
function lootPop(a,onLand,opt={}){
 if(!a)return;
 let cls=" lootNormal",ico=icon("weapon"),label=a.name||"";
 if(a.kind==="cash"){cls=" lootCash";ico=icon("credit");label="+"+(a.coins||0)+" 金币"}
 else if(a.kind==="weapon"){cls=a.eagle?" lootEagle":a.gradient?" lootPrism":" lootNormal";ico=icon(weaponGlyph(a))}
 else if(a.kind==="armor"){
   if(a.effect==="plate")cls=" lootRed";
   else{const p=a.protect||0;cls=p>=28?" lootPrism":p>=25?" lootGold":p>=21?" lootPurple":p>=17?" lootBlue":p>=13?" lootWhite":" lootNormal"}
   ico=icon("armor");
 }else if(a.kind==="boots"){cls=" lootNormal";ico=icon(a.effect==="insulated"?"bootInsulated":a.effect==="speed"?"bootSpeed":a.effect==="spring"?"bootSpring":"boots")}
 else if(a.kind==="tool"){cls=" lootWhite";ico=icon(toolGlyph(a))}
 else if(a.kind==="med"){cls=" lootWhite";ico=icon("med")}
 else if(a.kind==="kit"){cls=" lootWhite";ico=icon("tool")}
 else if(a.kind==="shield"){cls=" lootBlue";ico=icon("shield")}
 else ico=icon("weapon");
 const el=document.createElement("div");
 el.className="lootPop"+(opt.inBag?" lootInBag":"");
 const from=opt.from||{x:innerWidth/2,y:innerHeight/2},dest=opt.to||lootTarget(a);
 if(opt.from){el.style.left=from.x+"px";el.style.top=from.y+"px"}
 el.style.setProperty("--dx",Math.round(dest.x-from.x)+"px");
 el.style.setProperty("--dy",Math.round(dest.y-from.y)+"px");
 el.innerHTML='<div class="lootBadge'+cls+'">'+ico+'</div><span class="lootName"></span>';
 el.querySelector(".lootName").textContent=label;
 (opt.host||document.body).appendChild(el);
 let landed=false;
 const land=()=>{
   if(landed)return;landed=true;
   if(typeof onLand==="function")onLand();
 };
 el.addEventListener("animationend",e=>{if(e.target!==el)return;land();el.remove()});
 setTimeout(()=>{land();el.remove()},2600);
}
function gameEvent(type,g){
 if(type==="trade"){openBag(g);return}
 if(type==="swap"){openBag("manage",{chest:g,item:g.reward});return}
 if(type==="loot"){const p=g?.reward?g:{reward:g};lootPop(p.reward,p.land);return}
 if(type==="heal"){pulseSlot("med");return}
 if(type==="healEmpty"){shakeSlot("med");return}
 if(type==="healFull"){shakeSlot("med");hpBarShake();return}
 if(type==="ropeFail"){shakeSlot("rope");return}
 if(type==="line")pulseSlot("rope");
 sound.event(type);
 if(type==="fracture"||type==="repair"){
   for(const ref of g.pieces||[]){
     ref.mesh.setMatrixAt(ref.idx,type==="repair"?ref.mat:new THREE.Matrix4().makeScale(0,0,0));
     ref.mesh.instanceMatrix.needsUpdate=true;
   }
 }
 if(type==="fracture"&&g.pieces?.length){
   debris.smash({origin:[0,0,0],visual:g.pieces.map(ref=>{
     const pos=V(),size=V();
     ref.mat.decompose(pos,new THREE.Quaternion(),size);
     return [pos.x,pos.y,pos.z,size.x,size.y,size.z,ref.color??0xa5b2bd];
   })},run.p);
   return true;
 }
 if(type==="glass"||type==="impact"){
   if(g.mesh){g.mesh.setMatrixAt(g.idx,new THREE.Matrix4().makeScale(0,0,0));g.mesh.instanceMatrix.needsUpdate=true}
   debris.smash(g,run.p);
 }
}
const debris=new Breakage(world,scene,light.basic.uniforms);
const warp=$("warp");let warpTimer=0;
function startFlash(){
 const r=$("go").getBoundingClientRect(),w=innerWidth,h=innerHeight;
 const cx=r.width?r.left+r.width/2:w/2,cy=r.height?r.top+r.height/2:h/2;
 const rad=Math.max(Math.hypot(cx,cy),Math.hypot(w-cx,cy),Math.hypot(cx,h-cy),Math.hypot(w-cx,h-cy))*1.03;
 const ws=Math.max(.05,Math.min(.32,(r.width||220)*.3/(.68*rad)));
 warp.style.setProperty("--wx",cx.toFixed(1)+"px");
 warp.style.setProperty("--wy",cy.toFixed(1)+"px");
 warp.style.setProperty("--wd",(rad*2).toFixed(1)+"px");
 warp.style.setProperty("--ws",ws.toFixed(4));
 warp.classList.remove("run");void warp.offsetWidth;warp.classList.add("run");
 clearTimeout(warpTimer);warpTimer=setTimeout(()=>warp.classList.remove("run"),840);
}
function easeOutCubic(t){return 1-Math.pow(1-t,3)}
function easeInOutCubic(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function tweenPause(to){
 if(pauseMix===to&&!pauseTween)return;
 pauseTween={from:pauseMix,to,start:performance.now(),dur:to?900:520};
}
function stepPauseTween(now){
 if(!pauseTween)return false;
 const t=clamp((now-pauseTween.start)/pauseTween.dur,0,1);
 pauseMix=mix(pauseTween.from,pauseTween.to,(pauseTween.to?easeOutCubic:easeInOutCubic)(t));
 if(t>=1){pauseMix=pauseTween.to;pauseTween=null;}
 return true;
}
function showPauseMenu(){
 clearTimeout(pauseExitTimer);
 disarmRestart();
 const m=$("menu");
 m.hidden=false;
 m.classList.remove("paused","pause-leave");
 void m.offsetWidth;
 m.classList.add("paused");
 pauseVeil.classList.add("show");
 tweenPause(1);
}
function hidePauseMenu(){
 clearTimeout(pauseExitTimer);
 const m=$("menu");
 pauseVeil.classList.remove("show");
 tweenPause(0);
 if(!m.classList.contains("paused")){m.hidden=true;return}
 m.classList.add("pause-leave");
 pauseExitTimer=setTimeout(()=>{
   m.hidden=true;
   m.classList.remove("paused","pause-leave");
 },460);
}
function clearPauseState(){
 clearTimeout(pauseExitTimer);
 pauseVeil.classList.remove("show");
 $("menu").classList.remove("paused","pause-leave");
 if(pauseMix||pauseTween){
   pauseTween=null;pauseMix=0;
   cam.fov=camFov;cam.updateProjectionMatrix();
 }
}
function setRestartArmed(on){
 restartArmed=!!on;
 const btn=$("restart");
 btn.classList.toggle("armed",restartArmed);
 btn.parentElement.classList.toggle("confirm-restart",restartArmed);
 $("restartLabel").textContent=restartArmed?"确认重新开始":"重新开始";
 btn.setAttribute("aria-label",restartArmed?"确认重新开始，再次点击将重置当前进度":"重新开始");
 for(const id of ["go","settings"])$(id).disabled=restartArmed;
 if(restartArmed){
   btn.style.animation="none";void btn.offsetWidth;btn.style.animation="";
 }
}
function disarmRestart(){if(restartArmed)setRestartArmed(false)}
function armRestart(){if(!restartArmed)setRestartArmed(true)}
function start(fresh=false,fromPad=false){
 disarmRestart();
 if($("info").open||$("settingsOverlay").open||modesOpen())return;
 const wasPaused=state==="pause";
 if(state==="menu")startFlash();
 const carry=!fresh&&state==="win"&&selected===run.rule&&run.continueEscape();
 if(!carry&&(state!=="pause"||fresh||selected!==run.rule)){
   for(const g of run.broken)if(g.mesh){g.mesh.setMatrixAt(g.idx,g.mat);g.mesh.instanceMatrix.needsUpdate=true}
   TIME=roundSeconds();
   if(state!=="menu")$("developer").checked=false;
   debris.clear();run.reset(null,selected);
   if(selected==="escape"){
     run.beginWatch();
     if($("developer").checked&&run.watch)run.watch.intro=0;
   }
   if($("developer").checked)run.life.developerKit($("devCoins").valueAsNumber);syncDev();
   if(selected==="flight"){
     const [x,y,z,tx,ty,tz]=view?views[view]:[79,183,220,-15,112,-40];
     Object.assign(run.p,{x,y:y-1.61,z,yaw:Math.atan2(tx-x,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z)),ground:false});
   }
   if(selected==="free"&&visits[view]){
     const [x,y,z,yaw]=visits[view];
     Object.assign(run.p,{x,y,z,yaw,pitch:-.06});run.scan();
   }
 }
 hpShown=null;lastGearRef=undefined;clearInterval(hpCrossTimer);hpCrossTimer=0;hpHealToken++;
 if(!wasPaused){
   if(coinRoll.raf){cancelAnimationFrame(coinRoll.raf);coinRoll.raf=0}
   coinRoll.shown=null;coinRoll.to=0;coinRoll.hold=false;
   const coinEl=$("coinNum");if(coinEl)coinEl.classList.remove("coinRoll");
 }
 sound.start();state="play";last=performance.now();sample=last;frames=0;acc=0;
 if((!carry&&fresh)||run.time===0){props(run,0);rescueView(run,cam)}
 clearTimeout(hudHideTimer);
 const hud=$("hud");hud.classList.remove("pause-fade");hud.hidden=false;run.keys={};
 if(wasPaused)hidePauseMenu();
 else{
   clearPauseState();
   $("menu").hidden=true;
 }
 hud.lastMap=null;
 clearMouse();
 if(!fromPad)lockMouse();
}
function stop(k){
 disarmRestart();
 state=k;clearMouse();releaseMouse();run.keys={};dirty=true;
 $("tour").hidden=true;
 $("fx").style.background="none";
 const pause=k==="pause",won=k==="win";
 if(pause){
   const hud=$("hud");clearTimeout(hudHideTimer);
   hud.classList.remove("pause-fade");void hud.offsetWidth;hud.classList.add("pause-fade");
   hudHideTimer=setTimeout(()=>{if(state==="pause"){hud.hidden=true;hud.classList.remove("pause-fade")}},230);
   $("profile").hidden=false;profile();
   showPauseMenu();
 }else{
   clearTimeout(hudHideTimer);
   $("hud").classList.remove("pause-fade");$("hud").hidden=true;
   clearPauseState();
   $("menu").hidden=false;
   $("profile").hidden=false;profile();
 }
 $("title").className="long";$("title").textContent=pause?"暂停":won?"逃生成功":k==="timeout"?"时间耗尽":"被潮水吞没";
 $("kicker").textContent=pause?"逃生任务进行中":won?"已完成登机":"逃生失败";
 $("story").textContent=pause?"目标高度 "+world.target+" 米，留意脚下的水位。":won?"你已赶在潮水之前抵达安全高度。":k==="timeout"?"倒计时结束，救援窗口关闭。":"连续触水达 10 秒。注意寻找不同高度的落脚点。";
 $("stats").textContent="用时 "+formatTime(run.time)+"　最高 "+run.best.toFixed(1)+" m　路程 "+Math.round(run.travel)+" m";
 setGoLabel(pause?"继续":"再次挑战");$("restart").hidden=!pause;
 if(won&&run.rule==="escape"){
   $("story").textContent=run.rescueName+" · 登机时 "+run.rescue.boardingCoins+" 金币。继续探索可保留当前位置和水位，海水仍会上涨，连续触水 10 秒会结束探索。";
   setGoLabel(pause?"继续":"继续探索");$("restart").hidden=!pause;
 }else if(run.overtime){
   $("title").textContent=pause?"暂停":"探索结束";$("kicker").textContent="已逃生 · 涨潮探索";
   $("story").textContent="逃生用时 "+formatTime(run.finishTime)+"　潮位 "+run.water.toFixed(1)+" 米";
   setGoLabel(pause?"继续":"再次挑战");
 }
 if(run.rule==="relay"){
   const better=!run.life.assisted&&won&&(!record||run.time<record);
   if(better){record=run.time;try{localStorage.setItem("highwater.relay.v1",String(record))}catch{}}
   $("kicker").textContent="天台接力　"+run.gate+" / "+run.gates.length;
   $("title").textContent=pause?"暂停":better?"新纪录":"接力完成";
   $("story").textContent="本次 "+stopwatch(run.time)+(record?"　个人最佳 "+stopwatch(record):"");
   setGoLabel(pause?"继续":"再跑一次");
 }else if(run.rule==="flight"){
   $("kicker").textContent="飞行巡游";$("story").textContent="V 切换步行 · 滚轮调速 · Shift 加速";setGoLabel(pause?"继续":"继续巡游");
 }else if(run.rule==="free"){
   $("kicker").textContent="自由探索";$("story").textContent="无涨潮 · 无时限";setGoLabel(pause?"继续":"继续探索");
 }
 if(k==="dead"){
   $("title").textContent="生命耗尽";$("kicker").textContent="行动终止";
   $("story").textContent=run.life.reason+" · 最高 "+run.best.toFixed(1)+" 米";
   setGoLabel("再试一次");
 }
 sound.update(0,0,false,false);
}
$("go").onclick=()=>start();$("restart").hidden=true;
$("restart").onclick=e=>{
 e.stopPropagation();
 if(!restartArmed){armRestart();return}
 setRestartArmed(false);start(true);
};
addEventListener("pointerdown",e=>{
 if(restartArmed&&!e.target.closest?.("#restart"))disarmRestart();
},true);
let lockStamp=-Infinity, releasePending=false, mouseCaptureWanted=false;
function showCaptureHint(){
 $("captureHint").hidden=state!=="play"||!mouseCaptureWanted||
   !canvas.requestPointerLock||document.pointerLockElement===canvas;
}
function releaseMouse(){
 mouseCaptureWanted=false;
 if(document.pointerLockElement===canvas){
   releasePending=true;
   document.exitPointerLock();
 }
 showCaptureHint();
}
document.addEventListener("pointerlockchange",()=>{
 clearMouse();
 if(document.pointerLockElement===canvas){
   lockStamp=performance.now();
   if(state!=="play")releaseMouse();
 }else{
   const releasedByGame=releasePending;
   releasePending=false;
   if(state==="play"&&!releasedByGame)stop("pause");
 }
 showCaptureHint();
});
wireBag();
function useKeyboardMode(){
 if(!padMode)return;
 padMode=false;
 document.body.classList.remove("padMode");
 if($("bag").open)updateBagClose();
}
addEventListener("pointerdown",useKeyboardMode);
addEventListener("pointerdown",e=>{
 if(!rebindKeyAction||e.button<0||e.button>4)return;
 const ctrl=e.target.closest?.("#settingsOverlay button,#settingsOverlay input,#settingsOverlay select");
 if(e.button===0&&ctrl&&!ctrl.classList.contains("listening"))return;
 e.preventDefault();e.stopPropagation();finishKeyRebind(mouseCode(e.button));
},{capture:true});
function mouseBusy(){return state==="play"||$("settingsOverlay").open||!!rebindKeyAction}
addEventListener("contextmenu",e=>{if(mouseBusy())e.preventDefault()});
addEventListener("mousedown",e=>{if(e.button>=1&&e.button<=4&&mouseBusy())e.preventDefault()},true);
addEventListener("auxclick",e=>{if(e.button>=1&&e.button<=4&&mouseBusy())e.preventDefault()},true);
addEventListener("keydown",useKeyboardMode);
const controller=new PadInput();
function pollController(dt){
 let pad=null;
 try{
   pad=Array.from(navigator.getGamepads?.()||[]).find(g=>g?.connected&&g.mapping==="standard");
 }catch{} // Some embedded pages disallow the Gamepad API.
 const bagWasOpen=state==="bag";
 const wasInfo=$("info").open,wasPlay=state==="play";
 padMenus(pad);
 if(panel.open)return;
 const padGain=+$("padSens").value;
 controller.update(pad,run,state==="play"&&wasPlay&&!bagWasOpen,dt,(x,y)=>look(x*padGain,y*padGain),()=>{
   if(!document.hasFocus()||wasInfo||$("info").open||$("settingsOverlay").open||modesOpen()||state==="bag"||bagWasOpen)return;
   if(state==="play")stop("pause");
   else start(false,true);
 });
}
addEventListener("blur",()=>{run.pad={};if(state==="play")stop("pause")});
addEventListener("keydown",e=>{
 if(panel.open){if(!e.repeat&&keyHeld("developer",e.code)){e.preventDefault();closeDeveloper()}return}
 if(!$("settingsOverlay").open&&!e.repeat&&keyHeld("developer",e.code)){e.preventDefault();openDeveloper();return}
 if($("settingsOverlay").open){
   if(rebindKeyAction){e.preventDefault();finishKeyRebind(e.code);return}
   if(rebindAction&&e.code==="Escape")clearRebind();
   return;
 }
 if($("info").open||e.repeat)return;
 if(modesOpen()){
   if(e.code==="Escape"){e.preventDefault();closeModes();}
   else if(e.code==="Enter"||e.code==="Space"){
     e.preventDefault();
     const card=document.activeElement?.closest?.(".modeCard");
     if(card)card.click();
   }else if(e.code.startsWith("Arrow")){
     e.preventDefault();
     const cards=[...modePicker.querySelectorAll(".modeCard")],i=cards.indexOf(document.activeElement);
     const step=e.code==="ArrowRight"||e.code==="ArrowDown"?1:-1;
     cards[(i+step+cards.length)%cards.length]?.focus();
   }
   return;
 }
 if(state==="bag"){
   if(keyHeld("bag",e.code)||e.code==="Escape"){e.preventDefault();closeBag()}
   return;
 }
 if(state==="play"&&keyHeld("bag",e.code)){e.preventDefault();openBag();return}
 if(state!=="play"){
   if(state==="pause"&&restartArmed){
     if(e.code==="Escape"||keyHeld("pause",e.code)){e.preventDefault();disarmRestart();return}
     if(e.code==="Enter"){e.preventDefault();$("restart").click();return}
   }
   if(e.code==="Enter"){e.preventDefault();start()}
   else if(state==="menu"&&e.code==="ArrowLeft")changeView(-1);
   else if(state==="menu"&&e.code==="ArrowRight")changeView(1);
   else if(state==="pause"&&keyHeld("pause",e.code)){e.preventDefault();start()}
   return;
 }
 if(keyHeld("pause",e.code)){e.preventDefault();stop("pause");return}
 if(e.code==="Space"||e.code.startsWith("Arrow")||e.code.startsWith("Control"))e.preventDefault();
 const mapped=keyCode(e.code);if(mapped)run.press(mapped);
});
addEventListener("wheel",e=>{
 if(state!=="play"||!run.flying||e.ctrlKey)return;
 e.preventDefault();run.flySpeed=clamp(run.flySpeed*Math.exp(-Math.sign(e.deltaY)*.225),2,45);
 run.say("巡航速度  "+run.flySpeed.toFixed(1)+" m/s");
},{passive:false});
addEventListener("keyup",e=>{const mapped=keyCode(e.code);if(mapped)run.keys[mapped]=false});
let drag=null,mouseX=0,mouseY=0,previousMove=null,suspectMove=null;
function clearMouse(){
 drag=previousMove=suspectMove=null;
 mouseX=mouseY=0;
 try{mouseButtons.clear()}catch{}
}
async function lockMouse(){
 mouseCaptureWanted=true;
 showCaptureHint();
 if(!canvas.requestPointerLock||releasePending||document.pointerLockElement===canvas)return;
 lockStamp=performance.now();
 try{
   await canvas.requestPointerLock({unadjustedMovement:true});
 }catch{
   // Browsers that cannot provide raw input may still allow ordinary lock.
   if(state==="play"&&mouseCaptureWanted&&!document.pointerLockElement){
     try{await canvas.requestPointerLock()}catch{} // Drag controls remain available.
   }
 }
}
const mouseButtons=new Set();
canvas.addEventListener("click",()=>{
 if(state==="play"&&document.pointerLockElement!==canvas)lockMouse();
});
$("captureHint").onclick=()=>{if(state==="play")lockMouse()};
canvas.onmousedown=e=>{
 if(state!=="play")return;
 if(document.pointerLockElement!==canvas&&canvas.requestPointerLock&&e.button===0){
   e.preventDefault();
   return;
 }
 if(document.pointerLockElement!==canvas)drag={x:e.clientX,y:e.clientY};
 if(e.button<0||e.button>4)return;
 e.preventDefault();
 if(e.button===0&&!run.flying&&!run.mode&&!run.extraction){
   run.scan();
   if(run.watch?.intro>0||run.watchHint().startsWith("E")||clickTypes.has(run.near?.type)){
     run.use=true;run.punch=false;run.inspect=null;return;
   }
 }
 mouseButtons.add(e.button);
 const mapped=keyCode(mouseCode(e.button));
 if(mapped==="F2")openDeveloper();else if(mapped==="KeyP")stop("pause");else if(mapped==="KeyB")openBag();else if(mapped)run.press(mapped);
};
addEventListener("mouseup",e=>{
 if(state==="play"&&e.button>=0&&e.button<=4){
   mouseButtons.delete(e.button);
   const mapped=keyCode(mouseCode(e.button));
   if(mapped&&![...mouseButtons].some(b=>keyCode(mouseCode(b))===mapped))run.keys[mapped]=false;
 }
 drag=null;
});
function look(x,y){
 const p=run.p;
 p.yaw+=x;p.pitch=clamp(p.pitch-y,-1.48,1.48);
}
function relativeMove(x,y,t){
 if(performance.now()-lockStamp<95&&Math.hypot(x,y)>35)return;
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
   // A dialog close can enqueue the old desktop cursor offset when the
   // browser recentres the pointer. Ignore stale packets at that boundary.
   if(performance.now()-lockStamp<95&&Math.hypot(e.movementX,e.movementY)>35)return;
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
 camFov=mix(camFov,+$("fov").value+bob*Math.max(0,v-5)*.94,1-Math.exp(-dt*7));
 cam.fov=camFov+pauseMix*PAUSE_FOV;
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
function formatTime(t){
 const num=Math.max(0,Math.floor(t));
 return [Math.floor(num/60),num%60].map(a=>String(a).padStart(2,"0")).join(":");
}
function radar(full){
 const p=run.p,el=full?$("map").querySelector("canvas"):$("radar"),ctx=el.getContext("2d");
 const dpr=Math.min(2,window.devicePixelRatio||1);
 let unit;
 ctx.save();
 if(full){
   const vw=Math.max(320,el.clientWidth),vh=Math.max(220,el.clientHeight);
   const bw=Math.round(vw*dpr),bh=Math.round(vh*dpr);
   if(el.width!==bw||el.height!==bh){el.width=bw;el.height=bh}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vw,vh);
   unit=Math.min(vw/1280,vh/640)*.985;
   ctx.translate(vw/2,vh/2);ctx.scale(unit,unit);
 }else{
   const vw=Math.max(100,el.clientWidth||160);
   const bw=Math.round(vw*dpr);
   if(el.width!==bw||el.height!==bw){el.width=bw;el.height=bw}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vw,vw);
   unit=vw/150;
   const half=vw/2/unit;
   ctx.translate(vw/2,vw/2);ctx.scale(unit,unit);
   ctx.translate(-clamp(p.x,-640+half,640-half),-clamp(p.z,-320+half,320-half));
 }
 ctx.drawImage(world.streets.chart,-640,-320,1280,640);
 ctx.fillStyle="rgba(24,36,45,.09)";ctx.beginPath();ctx.moveTo(-650,650);
 for(let u=-650;u<=650;u+=2)ctx.lineTo(u,quay(u));
 ctx.lineTo(650,650);ctx.fill();
 ctx.fillStyle="rgba(24,36,45,.32)";for(const a of world.marina.decks)ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d);
 ctx.fillStyle="rgba(16,26,34,.6)";for(const a of world.marina.boats){ctx.beginPath();ctx.ellipse(a.x,a.z,a.len/2,7*a.S,0,0,Math.PI*2);ctx.fill()}
 for(const c of world.districts3d.campuses){
   ctx.fillStyle="rgba(24,36,45,.1)";
   ctx.fillRect(c.x-(c.axis?10:5),c.z-(c.axis?5:10),c.axis?20:10,c.axis?10:20);
 }
 for(const [x,z,w,d,name] of [[335,-198,132,26,"北站"],[427,158,128,47,"商场"],[-510,-160,44,114,"博物馆"],[101,154,46,108,"体育场"]]){
   ctx.fillStyle="rgba(24,36,45,.16)";if(name==="体育场"){ctx.beginPath();ctx.roundRect(77,102,48,104,24);ctx.fill()}else ctx.fillRect(x-w/2,z-d/2,w,d);
   ctx.fillStyle="#132029";ctx.textAlign="center";ctx.font='bold 9px "Sparkl Sans",Arial,sans-serif';ctx.fillText(name,x,z+3);
 }
 if(full){
   ctx.textAlign="center";ctx.font='bold 10px "Sparkl Sans",Arial,sans-serif';ctx.fillStyle="#e5ffd2";
   for(const {x,z,name} of world.streets.parks){
     const wide=ctx.measureText(name).width+8;
     ctx.fillStyle="rgba(255,255,255,.42)";ctx.fillRect(x-wide/2,z-7,wide,14);
     ctx.fillStyle="#132029";ctx.fillText(name,x,z+3);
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
   if(b.place){ctx.strokeStyle="rgba(18,28,36,.5)";ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.z,9.3,0,2*Math.PI);ctx.stroke()}
   ctx.fillStyle="#ffffff";ctx.font=full?'bold 10px "Sparkl Sans",Arial,sans-serif':'bold 7px "Sparkl Sans",Arial,sans-serif';ctx.textAlign="center";ctx.shadowColor="rgba(0,0,0,.85)";ctx.shadowBlur=full?4:3;ctx.fillText(b.h,b.x,b.z+2.3);ctx.shadowBlur=0;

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
 if(run.buses.length){
   if(full)for(const lane of world.airTraffic.busRoutes){
     ctx.strokeStyle=lane.h===52?"#59ffeeaa":"#ffc153aa";ctx.lineWidth=1.45;
     ctx.beginPath();for(const q of lane.pts)ctx.lineTo(q.x,q.z);ctx.closePath();ctx.stroke();
   }
   for(const q of run.buses){
     if(run.usedBuses.has(q.id))continue;
     ctx.save();ctx.translate(q.x,q.z);ctx.rotate(-q.yaw);
     ctx.fillStyle=q.y===52?"#59ffee":"#ffc153";ctx.strokeStyle="#152333";ctx.lineWidth=1.6;
     ctx.fillRect(-6,-3,12,6);ctx.strokeRect(-6,-3,12,6);ctx.restore();
   }
 }
 ctx.translate(p.x,p.z);
 if(run.rescue){ctx.fillStyle="#ff743a";ctx.beginPath();ctx.arc(run.rescue.x-p.x,run.rescue.z-p.z,4.5,0,Math.PI*2);ctx.fill()}
 const scale=1/unit;ctx.scale(scale,scale);
 if(full){
   const side=p.x>490?-1:1;
   ctx.fillStyle="#071a29";ctx.fillRect(side>0?23:-119,-15,96,30);
   ctx.font="bold 16px \"Sparkl Sans\",sans-serif";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText("你在这里",side*71,6);
   ctx.strokeStyle="#82fffd";ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(0,0,21+5*Math.sin(run.time*5),0,Math.PI*2);ctx.stroke();
 }
 ctx.rotate(p.yaw);ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,12);ctx.lineTo(0,7);ctx.lineTo(-12,12);ctx.closePath();
 ctx.lineJoin="round";ctx.strokeStyle="#041625";ctx.lineWidth=7;ctx.stroke();
 ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="#00e4ef";ctx.fill();
 ctx.restore();
}
const clickTypes=new Set(["store","slots","node","chest","terminal","car","door","art","lift"]);
const hints={chest:"E　打开补给箱",store:"E　进入补给站",slots:"E　三连摇奖",node:"E　临时护盾 +10",swing:"E　抓住悬杆",ladder:"E　攀爬",line:"E　搭乘滑索",pad:"空格　跳板起跳",drop:"空格　跃入沙坑"};
function hud(){
 const p=run.p,b=world.nearest(p.x,p.z);
 const venue=run.watch&&run.watchHint()?run.watch.b.name+" · 值班舱":portWater(p.x,p.z)?"岬湾港":Math.abs(p.z+198)<15&&Math.abs(p.x-335)<66?"北站":Math.abs(p.z-158)<24&&Math.abs(p.x-427)<64?"南岸商场":Math.abs(p.x+510)<22&&Math.abs(p.z+160)<57?"西岸博物馆":arena.coords(p.x,p.z)[1]<24?"东岸体育场":dist(p,b)>21?"滨海公园":b.buildingSite?"施工楼":b.owner?b.owner.zh:uses[b.use];
 const destination=world.sites.find(a=>Math.abs(p.y-a.place.y)<2.5&&dist(a,p)<a.place.r+2);
 const floorEl=$("floor"),floorTag=$("floorTag"),subEl=$("placeSub"),locEl=$("location");
 let locText,floorText="—",subText="",tagText="楼层";
 if(destination){
   locText=skyPlaces[destination.place.kind];
   tagText="高度";floorText=destination.place.y.toFixed(1)+"m";
 }else{
   locText=(b.hub?.name||districts[b.zone].name)+" · "+venue;
   if(Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))<11&&p.y<b.h){
     const level=Math.floor(p.y/4);
     floorText=(level+1)+"F";
     subText=b.plans[level]?.name||"";
   }
 }
 if(locEl.textContent!==locText)locEl.textContent=locText;
 if(floorEl.textContent!==floorText)floorEl.textContent=floorText;
 if(subEl.textContent!==subText)subEl.textContent=subText;
 if(floorTag.textContent!==tagText)floorTag.textContent=tagText;
 $("clock").textContent=run.overtime?"已逃生":run.rule==="relay"?stopwatch(run.time):run.rule==="flight"?"巡游":run.rule==="free"?"探索":formatTime(Math.ceil(TIME-run.time));
 const tide=$("tideClock"),pre=run.time<60,escape=run.rule==="escape"&&!run.overtime;
 const phase=Math.min(4,Math.floor(5*Math.max(0,run.time-60)/Math.max(1,TIME-60)));
 const remaining=Math.ceil(60-run.time);
 const title=!escape?"":pre?"街道进水倒计时　"+formatTime(remaining):
   run.time<62?"街道开始进水":"涨潮 "+(phase+1)+" / 5　"+(1+phase/10).toFixed(1)+"×";
 if(tide.textContent!==title)tide.textContent=title;
 tide.classList.toggle("urgent",escape&&remaining<=10&&run.time<62);
 altimeter();
 $("warn").textContent=run.wet?"连续触水　"+(10-run.wet).toFixed(1)+" 秒后失败":"";
 const airborne=state==="play"&&run.action==="腾空";
 if(hud.air!==airborne){hud.air=airborne;$("hud").classList.toggle("airborne",airborne)}
 const life=run.life;
 setHealthVisual(life.hp);
 $("hpNum").textContent=life.hp;
 if(!life.ropes&&!life.long||run.mode||run.flying)life.aim=null;
 else if(run.time>=(life.nextAim||0)){life.aim=run.anchor();life.nextAim=run.time+.09}
 const aimText=life.aim?(life.aim.bus!=null?"巴士 ":"")+life.aim.d.toFixed(1)+" m":"";
 const aimKeyNow=(padMode?"p"+padBindings.grapple:"k")+"|"+aimText;
 if(aimKey!==aimKeyNow){
   aimKey=aimKeyNow;
   if(!aimText)$("aim").textContent="";
   else if(padMode)$("aim").innerHTML=padActionGlyph("grapple","inline")+"　"+aimText;
   else $("aim").textContent=keyLabel(keyBindings.grapple[0])+"　"+aimText;
 }
 const shield=life.totalShield;
 const flowing=life.shield+life.shieldCharge;
 const baseWidth=life.shield+"%",endWidth=Math.min(100,flowing)+"%";
 $("armorLine").classList.toggle("active",shield>0);
 $("armorLine").style.background=shield?"linear-gradient(90deg,#63cfff,#d6f6ff "+baseWidth+",#56f4d0 "+baseWidth+",#56f4d0 "+endWidth+",#ffffff25 "+endWidth+")":"";
 $("shieldNum").textContent=shield||"—";
 if(lastGearRef!==undefined&&life.gear!==lastGearRef&&life.gear&&state==="play")slotSwap.bag=performance.now();
 lastGearRef=life.gear;
 const padSig=PAD_ACTIONS.map(a=>padBindings[a.id]).join(",");
 const label=!!life.infinite+"|"+(life.gear?.name||"徒手")+(life.gear?.eagle?"*G":life.gear?.gradient?"*P":"")+"|"+life.packs+"|"+life.ropes+"|"+life.money+"|"+!!life.long+"|"+padMode+"|"+padSig;
 if($("loadout").dataset.last!==label){
   $("loadout").dataset.last=label;
   const healHint=padMode?padActionGlyph("heal","inline"):"<kbd>H</kbd>";
   const ropeHint=padMode?padActionGlyph("grapple","inline"):"<kbd>G</kbd>";
   const nav=padMode?padActionGlyph("map","inline")+"　城市地图":"M　城市地图";
   const gear=padMode?padActionGlyph("bag","inline"):"<kbd>B</kbd>";
   const handName=(life.gear?.name||"徒手")+(life.gear?.eagle?" ∞":"");
   const handHint=padMode?padActionGlyph("melee","inline"):keyGlyph(keyBindings.melee[0]);
   setCoin(life.money);
   const gearCls=life.gear&&life.gear.eagle?"wGold":life.gear&&life.gear.gradient?"wPrism":"wNormal";
   const medCls=(life.infinite||life.packs>0)?" wWhite":"";
   const ropeCls=(life.infinite||life.long||life.ropes>0)?" wGold":"";
   $("loadoutCenter").innerHTML="<div class=\"cItem\"><div class=\"cSlotWrap\"><div class=\"cSlot"+medCls+"\" data-fx=\"med\">"+icon("med")+"<b class=\"cNum\">"+(life.infinite?"∞":life.packs)+"</b></div></div><span class=\"cLabel\">药品</span><div class=\"cKey\">"+healHint+"</div></div><div class=\"cItem cBag\"><div class=\"cSlotWrap\"><div class=\"cSlot "+gearCls+"\" data-fx=\"bag\">"+icon(life.gear?weaponGlyph(life.gear):"fist")+"</div></div><span class=\"cLabel\">"+handName+"</span><div class=\"cKey\">"+handHint+"</div></div><div class=\"cItem\"><div class=\"cSlotWrap\"><div class=\"cSlot"+ropeCls+"\" data-fx=\"rope\">"+icon("rope")+"<b class=\"cNum\">"+(life.infinite?"∞":life.long?"120":life.ropes)+"</b></div></div><span class=\"cLabel\">钩索</span><div class=\"cKey\">"+ropeHint+"</div></div>";
   $("navHint").innerHTML=nav;
   $("bagCornerKey").innerHTML=gear;
   const nowMs=performance.now();
   if(nowMs-slotSwap.bag<900){
     const bagEl=$("loadoutCenter").querySelector(".cSlot[data-fx='bag']");
     if(bagEl){
       slotSwap.bag=0;
       bagEl.classList.add("qflash");
       bagEl.addEventListener("animationend",()=>bagEl.classList.remove("qflash"),{once:true});
       setTimeout(()=>bagEl.classList.remove("qflash"),920);
     }
   }
   for(const kind of ["med","rope"]){
     const el=$("loadoutCenter").querySelector(".cSlot[data-fx='"+kind+"']");
     if(!el)continue;
     if(nowMs-slotPulse[kind]<540){
       slotPulse[kind]=0;
       el.classList.add("qpop");el.addEventListener("animationend",()=>el.classList.remove("qpop"),{once:true});setTimeout(()=>el.classList.remove("qpop"),600);
     }
     if(nowMs-slotShake[kind]<620){
       slotShake[kind]=0;
       el.classList.add("qshake");el.addEventListener("animationend",()=>el.classList.remove("qshake"),{once:true});setTimeout(()=>el.classList.remove("qshake"),700);
     }
   }
 }
 const room=life.room;
 let brief="";
 if(room?.live){
   const safe=life.boots?.effect==="insulated"?"绝缘保护":life.insulated(room,p)?"绝缘区 · 注意激光":"全层带电";
   brief=safe+"　寻找检修梯";
 }else if(room?.shop)brief="港湾便利 · 右侧收银 / 左侧摇奖";
 if(life.reveal?.until>run.time)brief=life.reveal.title;
 if(life.hunter)brief="外墙追踪　"+brief;
 if(life.climbing)brief="攀爬保护　"+brief;
 $("brief").textContent=(life.developer?(life.invincible?"开发 · 无敌　":"开发 · 正常受伤　"):"")+brief;
 const trial=life.trial,lock=life.alarm?.locked,notice=$("encounter");
 const type=trial?"trial":lock?"lock":"";
 if(notice.dataset.type!==type){
   notice.dataset.type=type;
   notice.innerHTML=type?"<strong>"+(trial?"限时突围":"出口封锁")+"</strong><span></span><b></b>":"";
 }
 if(type){
   notice.children[1].textContent=trial?"升至 "+Math.round(trial.y)+" m · 超时即死":"击毁全部守卫后解锁";
   notice.lastChild.textContent=trial?formatTime(Math.ceil(trial.until-run.time)):life.alarm.units.filter(d=>d.hp).length+" 架";
 }
 const power=$("powerStatus"),recent=life.lastCore?.until>run.time;
 const core=recent?life.lastCore.core:room?.core;
 const remain=core?.points.filter(a=>!a.off);
 const count=(core?.points.length||0)-(remain?.length||0);
 const powerText=core?.points.length?(remain.length?
   "临时护盾　"+count+"/"+core.points.length+"　·　每次 +10"+"　"+remain.map(q=>(q.f+1)+"F").join("　"):"本区护盾终端已用完"):"";
 if(power.textContent!==powerText)power.textContent=powerText;
 power.classList.toggle("confirmed",recent);
 const hit=life.damageInfo,pop=$("damagePop");
 if(hit!==hud.hit){
   hud.hit=hit;
   pop.textContent=hit?"−"+hit.amount+"　"+hit.reason:"";
   if(hit){
     pop.animate([{transform:"translate(-50%,8px) scale(1.22)"},{transform:"translate(-50%,0)"}],180);
     $("vitals").animate([{filter:"drop-shadow(0 0 12px red) brightness(2)"},{filter:"none"}],380);
   }
 }
 pop.style.opacity=hit?clamp((hit.at+.96-run.time)*3,0,1):0;
 $("damageFx").style.opacity=Math.min(1,life.hurt*3.5);
 if(!run.wet&&life.alarm&&!lock)$("warn").textContent="警报　"+life.alarm.units.filter(d=>d.hp).length+" 架　"+[...new Set(life.alarm.units.filter(d=>d.hp).map(d=>(d.f+1)+"F"))].join(" / ")+"　"+(life.alarm.locked?"隔离封锁":Math.ceil(life.alarm.until-run.time)+"s");
 const shot=life.hunter?.charge||life.alarm?.units.find(d=>d.hp&&d.charge)?.charge;
 if(shot&&!life.climbing&&!run.wet)$("warn").textContent="激光锁定　"+Math.max(0,shot.at-run.time).toFixed(1)+" s　移开或跳跃";
 const tip=run.flying?"空格 ↑　 C ↓　 Shift 加速　 滚轮调速　 V 步行":run.mode?(run.mode.type==="hang"?(run.mode.covered?"上方受阻　 A / D 横移　 S 松手":"A / D 横移　 W 撑起　 S 松手"):run.mode.type==="swing"?"W / S 蓄势　 空格 腾跃　 E 松手":run.mode.type==="ladder"?(run.mode.a.kind==="shaft"?"E　上方楼层出井　 空格 脱离":"空格 脱离"):""):run.near?(run.near.type==="door"?"E　"+(run.near.a.open?"关门":"开门")+" · "+run.near.a.name:run.near.a.kind==="service"?"E　攀爬检修梯":run.near.a.kind==="shaft"?"E　攀爬电梯井":run.near.a.kind==="crane"?"E　攀登塔吊":hints[run.near.type]):run.glass?(run.glass.type==="glass"?"左键 / F　破窗":"左键 / F　击碎物品"):run.time<15&&p.y<.3?"Shift 疾跑　 F 破窗　 E 互动　 M 地图":"";
 const museum=world.districts3d.museum;
 const inHall=!run.flying&&!run.mode&&Math.abs(p.x+510)<18&&Math.abs(p.z+160)<52&&p.y>=7.98&&p.y<10.5;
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
   const action=c.route===9?"取件":c.route===10?(c.state[id-1]?"卸下":"装载"):"旋转";
   puzzle=c.ready?(run.near?.type==="car"?"E　呼叫 / 乘坐 · S + E 下行":"返回升降台"):
     (id?"E　"+action+"　　":"")+liftPlate(c);
 }
 const help=run.mode?.type==="rope"?(padMode?"左摇杆 摆荡 · 方向键 ↑↓ 收放 · RT 松绳":"WASD 摆荡 · Z / X 收放 · G 松绳"):run.near?.type==="chest"&&run.near.a.open?"E　领取 "+run.near.a.reward.name:run.near?.custom?hints[run.near.type]:run.mode?.type==="lift"?"空格　脱离升降台":puzzle||(life.gear?.eagle&&!run.mode&&!run.near&&run.time<15?"左键 / F　射击 · 无限弹药":tip);
 $("hud").classList.toggle("inspecting",!!run.inspect);
 const inspected=run.inspect?.gear;
 $("inspectInfo").textContent=inspected?((inspected.eagle?"大隐藏 · ":inspected.gradient?"小隐藏 · ":"")+inspected.name+"　·　威力 "+inspected.power+"　范围 "+inspected.reach+" m"+(inspected.eagle?"　∞":"")+"　"+(padMode?padName(padBindings.inspect):keyLabel(keyBindings.inspect[0]))+" 收起"):"";
 const promptText=inspected?"":run.watchHint()||help||"";
 const pKey=(padMode?"p"+padSig:"k")+"|"+promptText;
 if(promptKey!==pKey){
   promptKey=pKey;
   if(padMode)$("prompt").innerHTML=padPrompt(promptText);
   else $("prompt").innerHTML=keyPromptHTML(clickTypes.has(run.near?.type)||run.watchHint().startsWith("E")?promptText.replace(/\bE\b/g,"左键"):promptText);
 }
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
 mark.lastChild.textContent=(run.rule==="relay"?"接力 "+(run.gate+1)+"/"+run.gates.length:run.rescue?"跃上"+run.rescueName:target.index===60?"中央塔":target.i<0?"西湾塔":"东岸塔")+" "+Math.ceil(d)+" m";
 const submerged=run.water>cam.position.y;
 $("fx").style.background=submerged?"#006e9299":run.wet?"radial-gradient(ellipse,transparent 37%,#008cafb0)":"radial-gradient(ellipse,transparent 58%,#07213042)";
 const fullMap=!!run.input().KeyM;
 $("map").hidden=!fullMap;if(hud.lastMap!==fullMap||performance.now()-(hud.mapTime||0)>45){radar(fullMap);hud.lastMap=fullMap;hud.mapTime=performance.now()}
}
function loop(now){
 const dt=Math.min(.25,(now-last)*.001);last=now;
 pollController(dt);
 const pauseMoved=stepPauseTween(now);
 const playing=state==="play";
 const watch=run.watch,note=$("watchNote");
 note.hidden=!(playing&&watch?.intro>0);
 if(!note.hidden){
   watch.intro=run.use?0:Math.max(0,watch.intro-dt);
   note.querySelector("strong").textContent=watch.order.join("  →  ");
   note.hidden=!watch.intro;
   run.keys={};run.use=run.punch=false;run.jump=0;clearMouse();
   run.p.yaw=0;run.p.pitch=.06;camera(0);props(run,0);
   $("hud").hidden=!note.hidden;
   if(note.hidden)hud();
   light.setTime($("daytime").value,$("weather").value==="rain",0);
   updateScene(cam.position,quality);light.draw(run.water,now/1000,renderOptions);
   requestAnimationFrame(loop);return;
 }
 if(playing){
   frames++;
   if(now-sample>=1000){
     const fps=frames*1000/(now-sample);frames=0;sample=now;
     $("fps").textContent=Math.round(fps)+" FPS";
     if($("quality").value==="2"){
       const before=scale;
       // Leave room for jitter around a 60 Hz display.
       const adjustment=fps<48?-.16:fps<55?-.08:fps>=59?.04:0;
       scale=clamp(scale+adjustment,.52,1);
       if(before!==scale)resize();
     }
   }
   const k=run.keys;
   applyMouse();
   look(((k.ArrowRight?1:0)-(k.ArrowLeft?1:0))*dt*2.35,((k.ArrowDown?1:0)-(k.ArrowUp?1:0))*dt*1.75);
   acc+=dt;
   while(acc>=1/120&&state==="play"){run.step(1/120);acc-=1/120}
   if(state!=="play"){requestAnimationFrame(loop);return}
   debris.step(dt,run.p);camera(dt);hud();props(run,dt);rescueView(run,cam);
   $("hud").classList.toggle("cinema",!!run.extraction);
   if(run.extraction){
     const iris=Math.min(1,run.extraction/.58);
     const bar=clamp(50*(1-cam.aspect/2.39),8,14);
     $("hud").style.setProperty("--matte",bar*iris*iris*(3-2*iris)+"vh");
   }
   if(run.extraction&&hud.flight!==run.rescue){
     hud.flight=run.rescue;
     $("hud").dataset.evac=run.rescueName+"　 /　 "+run.rescue.boardingCoins+" 金币　 ·　 撤离中";
   }
   else if(!run.extraction&&hud.flight){hud.flight=null;delete $("hud").dataset.evac;}
   sound.update(Math.hypot(run.p.vx,run.p.vz),run.time,$("music").checked,true);
   if(run.end)stop(run.end);
 }else if(state==="pause"&&pauseMoved)camera(dt);
 if(dirty||playing||state==="pause"&&pauseMoved||state==="menu"&&now-(loop.menuTime||0)>66){
   loop.menuTime=now;
   if(state==="menu")tour();
   updateHitboxes(now);
   light.setTime($("daytime").value,$("weather").value==="rain",run.time/TIME);
   advanceCity(now/1000,run,light.basic.uniforms.night.value);updateScene(cam.position,quality);light.draw(state==="menu"?-4:run.water,now/1000,renderOptions);
   if(playing&&!run.flying&&!run.extraction)drawHands(run,dt,$("motion").checked);
   if(!$("loading").classList.contains("ldDone")&&now-(loop.born||(loop.born=now))>=850){
     $("loading").classList.add("ldDone");
     setTimeout(()=>{$("loading").hidden=true},420);
   }
   dirty=false;
 }
 requestAnimationFrame(loop);
}
function altimeter(){
 const el=$("altCanvas");if(!el)return;
 const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
 const dpr=Math.min(2,window.devicePixelRatio||1),bw=Math.round(w*dpr),bh=Math.round(h*dpr);
 if(el.width!==bw||el.height!==bh){el.width=bw;el.height=bh}
 const ctx=el.getContext("2d");
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const p=run.p,goal=profileGoal(run.rule),water=run.water;
 const maxY=Math.max(240,goal||0,320);
 const minY=Math.min(-20,Math.floor((Math.min(water,0)-10)/10)*10);
 const T=24,B=h-24,x=w/2,barW=w*.30,barL=(w-barW)/2,rad=barW/2;
 const Y=v=>B-(clamp(v,minY,maxY)-minY)/(maxY-minY)*(B-T);
 const wy=clamp(Y(water),T,B),yc=clamp(Y(p.y),T,B);
 // tide water fill, clipped to the capsule-shaped bar
 ctx.save();
 ctx.beginPath();ctx.roundRect(barL,0,barW,h,rad);ctx.clip();
 const wg=ctx.createLinearGradient(0,wy,0,h);
 wg.addColorStop(0,"rgba(116,206,255,.62)");wg.addColorStop(.45,"rgba(96,188,248,.4)");wg.addColorStop(1,"rgba(72,160,226,.26)");
 ctx.fillStyle=wg;ctx.fillRect(barL,wy,barW,h-wy);
 ctx.restore();
 // axis and ticks
 ctx.strokeStyle="rgba(255,255,255,.36)";ctx.lineWidth=1.2;
 ctx.beginPath();ctx.moveTo(x,T-10);ctx.lineTo(x,B+10);ctx.stroke();
 for(let v=Math.ceil(minY/40)*40;v<=maxY;v+=40){
   const yy=Math.round(Y(v))+.5,isMajor=v%80===0;
   ctx.strokeStyle=v===0?"rgba(255,255,255,.68)":"rgba(255,255,255,"+(isMajor?".46":".22")+")";
   ctx.lineWidth=isMajor?1.3:1;
   ctx.beginPath();ctx.moveTo(x-(isMajor?3.6:2),yy);ctx.lineTo(x+(isMajor?3.6:2),yy);ctx.stroke();
 }
 // water surface
 ctx.save();ctx.strokeStyle="rgba(220,245,255,.98)";ctx.lineWidth=2.4;ctx.shadowColor="rgba(140,214,255,.85)";ctx.shadowBlur=12;
 const lx=barL-4,rx=barL+barW+4;
 ctx.beginPath();
 for(let xx=lx;xx<=rx;xx+=2){
   const yy=wy+Math.sin((xx-lx)*.5+run.time*2.1)*1.9;
   if(xx===lx)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
 }
 ctx.stroke();ctx.restore();
 // icons + side labels for goal and tide, pill only for current height
 const drawIcon=(kind,cx,cy,size,color)=>{
   ctx.save();ctx.translate(cx-size/2,cy-size/2);ctx.scale(size/12,size/12);
   ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.6;ctx.lineCap="round";ctx.lineJoin="round";
   if(kind==="flag"){
     ctx.beginPath();ctx.moveTo(3.3,2.2);ctx.lineTo(3.3,10.4);ctx.stroke();
     ctx.beginPath();ctx.moveTo(3.9,2.6);ctx.lineTo(9.8,4.6);ctx.lineTo(3.9,6.6);ctx.closePath();ctx.fill();
   }else if(kind==="water"){
     for(let r=0;r<2;r++){
       const yy=4.7+r*3.6;
       ctx.beginPath();ctx.moveTo(1.6,yy);
       ctx.bezierCurveTo(3.1,yy-2.1,4.7,yy+2.1,6.2,yy);
       ctx.bezierCurveTo(7.7,yy-2.1,9.3,yy+2.1,10.8,yy);
       ctx.stroke();
     }
   }else{
     ctx.beginPath();ctx.moveTo(6,10.9);
     ctx.bezierCurveTo(6,10.9,2.4,7.4,2.4,4.9);
     ctx.arc(6,4.9,3.6,Math.PI,0);
     ctx.bezierCurveTo(9.6,7.4,6,10.9,6,10.9);ctx.closePath();
     ctx.lineWidth=1.5;ctx.stroke();
     ctx.beginPath();ctx.arc(6,4.9,1.15,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
 };
 const sideLabel=(cy,val,color,unit)=>{
   cy=clamp(cy,T+9,B-9);
   for(let k=0;k<3;k++){
     if(Math.abs(cy-yc)<24)cy=clamp(yc>cy?yc-24:yc+24,T+9,B-9);
   }
   const tx=barL+barW+7;
   let fs=15;
   ctx.font='800 '+fs+'px "Sparkl Mono","Sparkl Sans",monospace';
   let tw=ctx.measureText(val).width;
   const maxW=w-tx-3;
   if(tw+8>maxW){fs=Math.max(9,fs*maxW/(tw+8));ctx.font='800 '+fs+'px "Sparkl Mono","Sparkl Sans",monospace';tw=ctx.measureText(val).width}
   ctx.save();ctx.textAlign="left";ctx.textBaseline="middle";
   ctx.shadowColor="rgba(2,10,18,.62)";ctx.shadowBlur=7;
   ctx.fillStyle=color;ctx.fillText(val,tx,cy+.5);
   ctx.font='700 '+Math.max(8,fs*.74).toFixed(1)+'px "Sparkl Mono","Sparkl Sans",monospace';ctx.fillStyle=unit;
   ctx.fillText("m",tx+tw+2.4,cy+1.6);
   ctx.restore();
 };
 if(goal!=null){
   const yg=clamp(Y(goal),T,B);
   ctx.save();ctx.strokeStyle="rgba(255,196,166,.98)";ctx.lineWidth=2.4;ctx.setLineDash([5,4]);ctx.shadowColor="rgba(255,120,64,.85)";ctx.shadowBlur=12;
   ctx.beginPath();ctx.moveTo(barL-4,yg);ctx.lineTo(barL+barW+4,yg);ctx.stroke();ctx.restore();
   drawIcon("flag",x,yg-11,34,"#ffc9ab");
   sideLabel(yg,String(Math.round(goal)),"#ffc9ab","rgba(255,180,150,.85)");
 }
 sideLabel(wy,water.toFixed(1),"#c4f0ff","rgba(160,226,255,.85)");
 // current height pill
 const pill=(cy,val,opt)=>{
   const calc=()=>{
     ctx.font='900 '+opt.fs+'px "Sparkl Mono","Sparkl Sans",monospace';
     const tw=ctx.measureText(val).width;
     ctx.font='700 '+opt.us+'px "Sparkl Mono","Sparkl Sans",monospace';
     const uw=ctx.measureText("m").width;
     const iw=opt.fs*.72,gapI=4.5,gapU=3.5;
     return {tw,uw,iw,gapI,gapU,pw:Math.ceil(8+iw+gapI+tw+gapU+uw+9)};
   };
   let m=calc();
   if(m.pw>w-4){const k=(w-6)/m.pw;opt.fs=Math.max(12,opt.fs*k);opt.us=Math.max(8,opt.us*k);m=calc()}
   const ph=32;
   let py=clamp(cy,T+ph/2,B-ph/2);
   const px=Math.round(clamp(x-m.pw/2,2,w-m.pw-2)),y0=Math.round(py-ph/2),mid=y0+ph/2;
   ctx.save();
   ctx.shadowColor=opt.glow;ctx.shadowBlur=16;
   ctx.fillStyle=opt.bg;ctx.beginPath();ctx.roundRect(px,y0,m.pw,ph,ph/2);ctx.fill();
   ctx.shadowBlur=0;
   ctx.strokeStyle=opt.stroke;ctx.lineWidth=opt.lw||1.4;ctx.beginPath();ctx.roundRect(px,y0,m.pw,ph,ph/2);ctx.stroke();
   ctx.shadowColor="rgba(4,14,24,.5)";ctx.shadowBlur=6;
   drawIcon(opt.icon,px+8+m.iw/2,mid,m.iw,opt.ink);
   const base=mid+6.4;
   ctx.textAlign="left";ctx.textBaseline="alphabetic";
   ctx.font='900 '+opt.fs+'px "Sparkl Mono","Sparkl Sans",monospace';ctx.fillStyle=opt.color;
   const tx=px+8+m.iw+m.gapI;ctx.fillText(val,tx,base);
   ctx.font='700 '+opt.us+'px "Sparkl Mono","Sparkl Sans",monospace';ctx.fillStyle=opt.unit;
   ctx.fillText("m",tx+m.tw+m.gapU,base);
   ctx.restore();
 };
 pill(yc,p.y.toFixed(1),{icon:"pin",fs:18,us:10.5,lw:2.4,bg:"rgba(255,255,255,.25)",ink:"#ffffff",color:"#ffffff",unit:"rgba(255,255,255,.82)",stroke:"rgba(255,255,255,.95)",glow:"rgba(255,255,255,.4)"});
}
function profileGoal(rule){
 if(rule==="escape")return world.target;
 if(rule==="relay")return GOAL;
 if(rule==="flight")return 480;
 return null;
}
function profile(){
 const p=run.p,b=world.nearest(p.x,p.z),ctx=$("section").getContext("2d");
 const route=world.buildings.filter(a=>a.j===b.j).sort((a,b)=>a.i-b.i);
 const goal=profileGoal(run.rule);
 const W=1040,H=620,L=88,R=1004,T=34,B=586,plotW=R-L,plotH=B-T;
 const cur=route.indexOf(b),n=route.length,step=plotW/Math.max(1,n);
 const topH=route.reduce((m,a)=>Math.max(m,a.h),0);
 const maxY=Math.max(40,Math.ceil(Math.max(GOAL,topH,run.water+12,goal||0)/40)*40);
 const minY=Math.min(-24,Math.floor((Math.min(run.water,0)-10)/10)*10);
 const Y=h=>B-(h-minY)/(maxY-minY)*plotH;
 ctx.clearRect(0,0,W,H);
 const gStep=maxY>360?80:40;
 ctx.textAlign="right";ctx.textBaseline="middle";
 for(let h=0;h<=maxY;h+=gStep){
   const yy=Y(h);
   ctx.fillStyle=h===0?"rgba(226,242,255,.34)":"rgba(214,236,252,.11)";
   ctx.fillRect(L,yy,plotW,h===0?1.8:1.2);
   ctx.save();ctx.font='700 19px "Sparkl Mono","Sparkl Sans",monospace';ctx.shadowColor="rgba(2,10,18,.7)";ctx.shadowBlur=7;
   ctx.fillStyle=h===0?"rgba(238,248,255,.9)":"rgba(214,234,250,.62)";
   ctx.fillText(h+"m",L-18,yy);ctx.restore();
 }
 ctx.fillStyle="rgba(214,236,252,.18)";ctx.fillRect(L-1,T,1.2,plotH);
 ctx.save();ctx.beginPath();ctx.rect(L,T-6,plotW+6,plotH+12);ctx.clip();
 const barW=Math.min(34,Math.max(5,step*.44));
 route.forEach((a,i)=>{
   const top=Y(a.h),base=Y(0),x=L+(i+.5)*step-barW/2,h=Math.max(2,base-top),active=i===cur,r=2;
   ctx.save();
   ctx.beginPath();ctx.roundRect(x,top,barW,h,[r,r,0,0]);
   ctx.fillStyle=active?"rgba(232,246,255,.2)":"rgba(206,232,250,.055)";
   ctx.fill();
   if(active){ctx.shadowColor="rgba(176,222,255,.7)";ctx.shadowBlur=12;ctx.strokeStyle="rgba(255,255,255,.96)";ctx.lineWidth=2.4}
   else{ctx.strokeStyle="rgba(208,234,252,.44)";ctx.lineWidth=1.7}
   ctx.stroke();ctx.restore();
 });
 const wy=Y(run.water);
 const wg=ctx.createLinearGradient(0,wy,0,B);
 wg.addColorStop(0,"rgba(91,214,255,.2)");wg.addColorStop(.45,"rgba(62,176,222,.08)");wg.addColorStop(1,"rgba(30,118,164,.015)");
 ctx.fillStyle=wg;ctx.fillRect(L,wy,plotW,Math.max(0,B-wy));
 ctx.save();ctx.strokeStyle="#68e2ff";ctx.lineWidth=2.4;ctx.shadowColor="#4fd5ffcc";ctx.shadowBlur=14;
 ctx.beginPath();
 for(let xx=L;xx<=R;xx+=5){
   const yy=wy+Math.sin((xx-L)*.036)*2.2+Math.sin((xx-L)*.012+1.4)*1.3;
   if(xx===L)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
 }
 ctx.stroke();ctx.restore();
 if(goal!=null&&goal<=maxY){
   const gy=Y(goal);
   ctx.save();ctx.strokeStyle="#ff7a45";ctx.lineWidth=2;ctx.setLineDash([10,9]);ctx.shadowColor="#ff501eb3";ctx.shadowBlur=12;
   ctx.beginPath();ctx.moveTo(L,gy);ctx.lineTo(R,gy);ctx.stroke();ctx.restore();
 }
 if(cur>=0){
   const mx=L+(cur+.5)*step,my=Y(p.y);
   ctx.save();ctx.strokeStyle="rgba(214,240,255,.34)";ctx.lineWidth=1;ctx.setLineDash([3,7]);
   ctx.beginPath();ctx.moveTo(L,my);ctx.lineTo(R,my);ctx.stroke();ctx.restore();
   ctx.save();ctx.shadowColor="#9fe1ff";ctx.shadowBlur=24;
   ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(mx,my,8,0,Math.PI*2);ctx.fill();
   ctx.shadowBlur=0;ctx.fillStyle="#2fb6e8";ctx.beginPath();ctx.arc(mx,my,4,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(mx,my,1.5,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 ctx.restore();
 const pillFont='700 21px "Sparkl Mono","Sparkl Sans",monospace';
 const pillW=text=>{ctx.save();ctx.font=pillFont;const w=Math.ceil(ctx.measureText(text).width)+30;ctx.restore();return w};
 const pill=(left,centerY,text,color,fill,stroke,lead)=>{
   ctx.save();
   ctx.font=pillFont;
   const w=pillW(text),h=38,x=clamp(left,L+4,R-w-4),yy=clamp(centerY-h/2,T+2,B-h-2);
   ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=1.3;
   ctx.beginPath();ctx.roundRect(x,yy,w,h,19);ctx.fill();ctx.stroke();
   if(lead){ctx.fillStyle=lead;ctx.beginPath();ctx.arc(x+15,yy+h/2,4.2,0,Math.PI*2);ctx.fill();}
   ctx.shadowColor="rgba(2,8,14,.75)";ctx.shadowBlur=8;
   ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,x+w/2+(lead?5:0),yy+h/2+1.5);
   ctx.restore();
 };
 if(goal!=null&&goal<=maxY)pill(R-pillW("目标 "+goal+" m")-6,Y(goal),"目标 "+goal+" m","#ffc7ad","rgba(34,14,7,.34)","rgba(255,132,82,.62)","#ff7a45");
 const tideText="潮位 "+run.water.toFixed(1)+" m";
 pill(R-pillW(tideText)-6,wy,tideText,"#bdf3ff","rgba(4,26,40,.34)","rgba(104,226,255,.56)","#68e2ff");
 if(cur>=0){
   const mx=L+(cur+.5)*step,my=Y(p.y),txt="当前 "+p.y.toFixed(1)+" m",w=pillW(txt);
   let px=mx+16;
   if(px+w>R-6)px=mx-w-16;
   const py=my-38<T+2?my+22:my-38;
   pill(px,py,txt,"#ffffff","rgba(8,22,36,.36)","rgba(214,240,255,.62)","#eaf7ff");
 }
}
requestAnimationFrame(loop);
