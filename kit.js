"use strict";
function weaponGlyph(a){
 if(a.eagle)return "eagle";
 const n=a.name;
 return n.includes("鞭")?"whip":n.includes("锤")||n==="法槌"?"hammer":n==="扳手"?"wrench":
   n==="教尺"?"rule":n==="虹吸镰"?"sickle":n==="电弧棍"?"baton":/拳|指虎|手套/.test(n)?"fist":"weapon";
}
const glyphs={
 eagle:"M2 5h20v5h-9l-1 4H9l-2 6H2l3-10H2zM8 10h5M5 7h2m2 0h2",
 hammer:"M4 6l4-4 13 13-4 4zM11 13l-8 8M3 18l3 3",
 rule:"M2 17 17 2l5 5L7 22zM14 5l3 3M11 8l2 2M8 11l3 3M5 14l2 2",
 wrench:"M15 3a5 5 0 0 0-5 7l-8 8 4 4 8-8a6 6 0 0 0 7-8l-5 5-4-4z",
 whip:"M3 21l7-7-2-2L1 19zM9 13Q20 2 21 12T9 18Q1 12 7 7T19 4",
 sickle:"M4 22 18 4M8 3q12 1 13 13l-6-7-7-4Z",
 baton:"M5 22l5-7-2-2-5 7zM9 14l9-12 3 3-9 12M7 12l6 5m1-11 4 4",

 weapon:"M4 20l6-6M5 11l8 8M8 13l9-10h4v4L11 16M3 18l3 3",
 armor:"M4 4l5-2q3 5 6 0l5 2-2 6v10H6V10ZM9 11h6m-6 4h6",
 boots:"M5 3h9v10l7 3v4H4l1-9ZM6 8h6M4 17h13",
 bootInsulated:"M5 3h9v10l7 3v2H4l1-8ZM4 16h13M9.6 5.6 7.4 9h2.4l-1.4 3.4",
 shield:"M12 2l9 4v6q-1 6-9 10-8-4-9-10V6ZM9 12l2 2 5-5",
 med:"M3 7h18v14H3ZM9 7V3h6v4m-3 3v8m-4-4h8",
 tool:"M3 8h18v12H3ZM9 8V4h6v4M3 12h18m-9-1v4",
 bootSpeed:"M7 4h8v9l6 3v3H6l1-9ZM7 10 2 7l2.5 3.5L2 13l5 .5M3 18.5h3M2 15.5h3",
 bootSpring:"M5 2h8v8l7 3v2H4l1-7ZM6 6h5M6 16.5h12M6 18.2q3-1.5 6 0t6 0M6 20.4q3-1.5 6 0t6 0",
 grapple:"M12 2.6a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6M12 6.2V15M12 15c-5 0-8-2.5-8-6.5m8 6.5c5 0 8-2.5 8-6.5M4 8.5 2.8 11.4M4 8.5l3 .9M20 8.5l1.2 2.9M20 8.5l-3 .9",
 screwdriver:"M9.5 2.5h5a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM12 10.5V18M9.8 21.5h4.4l-1.1-3.5h-2.2zM9.5 5h5",
 rope:"M14 4a8 8 0 1 0 6 8V3l-5 4m0 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 18l-4 4",
 bag:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 6h14v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM5 11h14M9 15h6",
 credit:"M12 2 3 7v10l9 5 9-5V7ZM15 9h-6v6h6",
 fist:"M5 13V7q0-3 4-1V4q2-2 4 0v2q2-3 4 0v2q4-2 4 2v5l-5 6H8L3 14Q2 10 5 13ZM9 6v5m4-5v5m4-3v4"
};
function icon(kind){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(glyphs[kind]||glyphs.weapon)+'"/></svg>'}
let pageKind="arms",trader=null,spinning=false,padMode=false;
const materials=new Set();
let incoming=null,chosenDrop=null;
let dragFns=[],dragJustEnded=0,bagDragCancel=null,bagCloseTimer=0;
// Drag a bag card: right panel = equip/use, craft box = add material, left edge strip = discard.
// Cards already in the right loadout panel can be dragged back to the left list to unequip.
function startBagDrag(e,row){
 const info=dragFns[+row.dataset.drag];if(!info||(!info.primary&&!info.discard&&!info.craftAdd))return;
 const bag=$("bag"),gs=$("gearStatus"),bl=$("bagList"),disc=$("dropDiscard"),discR=$("dropDiscardR"),eq=$("dropEquip"),back=$("dropBag"),cz=$("craftZone");
 const fromGear=!!info.fromGear,slot=info.slot||"",canEquipHint=!!(info.primary&&!info.noEquip);
 // Machine panes: left = the machine itself, right = the backpack card list.
 // Hit zones cover each pane's card area only (inset past the glow padding), so the
 // section heading above and the outer edges stay inert.
 const paneRect=sel=>{
   const el=document.querySelector(sel);if(!el)return null;
   const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
   const pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0,pt=parseFloat(cs.paddingTop)||0,pb=parseFloat(cs.paddingBottom)||0;
   return {left:r.left+pl,right:r.right-pr,top:r.top+pt,bottom:r.bottom-pb,width:r.width-pl-pr,height:r.height-pt-pb};
 };
 const machinePane=()=>paneRect("#bagList .mPane:first-child .bRows");
 const bagPane=()=>paneRect("#bagList .mPane:last-child .bRows");
 const rect=row.getBoundingClientRect(),startX=e.clientX,startY=e.clientY;
 let ghost=null,card=null,started=false,tilt=0,lastX=startX,lastT=performance.now();
 // Fixed drag helpers live inside the dialog; if it becomes their containing block,
 // their left/top are dialog-relative. Probe the offset so viewport rects map correctly.
 const probe=document.createElement("i");
 probe.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden";
 bag.appendChild(probe);
 const pr=probe.getBoundingClientRect(),offX=pr.left,offY=pr.top;
 probe.remove();
 let discTop=0;
 const craftReady=!!(info.craftAdd&&!fromGear);
 // Always resolve the live node: renderGear() rebuilds #craftZone on every inventory() call.
 const craftEl=()=>$("craftZone");
 // Equip hint should track only the matching slot card (weapon / armor / boots), not the whole loadout band
 const eqRect=()=>{
   const cell=slot?gs?.querySelector('[data-slot="'+slot+'"]'):null;
   return cell?.getBoundingClientRect()||gs?.querySelector(".eqRows")?.getBoundingClientRect()||gs?.getBoundingClientRect();
 };
 const setHot=h=>{
   eq.classList.toggle("hot",h.eq);
   disc.classList.toggle("hot",h.discSide==="L");
   if(discR)discR.classList.toggle("hot",h.discSide==="R");
   if(back)back.classList.toggle("hot",h.back||h.buy);
   {const liveCz=craftEl();if(liveCz)liveCz.classList.toggle("hot",h.craft)}
   if(ghost){
     ghost.classList.toggle("willEquip",h.eq);ghost.classList.toggle("willDiscard",h.disc);
     ghost.classList.toggle("willBack",h.back||h.buy);ghost.classList.toggle("willCraft",h.craft);
   }
 };
 const hotAt=(x,y,moved)=>{
   const gr=gs?.getBoundingClientRect(),lr=bl?.getBoundingClientRect();
   const liveCz=craftEl();
   const cr=liveCz?liveCz.getBoundingClientRect():null;
   const inCraft=!!(cr&&x>=cr.left-8&&x<=cr.right+8&&y>=cr.top-8&&y<=cr.bottom+8);
   const onCraft=!!(craftReady&&inCraft);
   const lw=disc.offsetWidth||120,rw=discR?discR.offsetWidth||120:0;
   const onDisc=!!(info.discard&&moved&&y>=discTop&&(x<=lw||x>=innerWidth-rw));
   const discSide=onDisc?(x<=lw?"L":"R"):"";
   const onBack=!!(fromGear&&info.primary&&!onDisc&&lr&&x>=lr.left-8&&x<=lr.right+8&&y>=lr.top-8&&y<=lr.bottom+8);
   const er=eqRect();
   const onEq=!!(!fromGear&&canEquipHint&&er&&!inCraft&&x>=er.left-8&&x<=er.right+8&&y>=er.top-8&&y<=er.bottom+8);
   const mr=machinePane(),br=bagPane();
   const onSell=!!(info.onSell&&mr&&!onDisc&&x>=mr.left-8&&x<=mr.right+8&&y>=mr.top-8&&y<=mr.bottom+8);
   const onBuy=!!(info.onBuy&&br&&!onDisc&&x>=br.left-8&&x<=br.right+8&&y>=br.top-8&&y<=br.bottom+8);
   return {eq:onEq||onSell,back:onBack,disc:onDisc,discSide,craft:onCraft,sell:onSell,buy:onBuy};
 };
 const cleanup=()=>{
   row.classList.remove("isDragging");
   bag.classList.remove("isDragging","canEquip","canDiscard","canCraft","canBack");
   eq.classList.remove("hot");disc.classList.remove("hot");
   if(discR)discR.classList.remove("hot");
   if(back)back.classList.remove("hot");
   {const liveCz=craftEl();if(liveCz)liveCz.classList.remove("hot","dropReady")}
 };
 const move=ev=>{
   if(ev.pointerId!==e.pointerId)return;
   const x=ev.clientX,y=ev.clientY;
   if(!started){
     if(Math.hypot(x-startX,y-startY)<7)return;
     started=true;
     card=row.cloneNode(true);card.classList.add("bDragCard");card.removeAttribute("tabindex");
     ghost=document.createElement("div");ghost.className="bDragGhost";
     ghost.style.left=(rect.left-offX)+"px";ghost.style.top=(rect.top-offY)+"px";
     ghost.style.width=rect.width+"px";ghost.style.height=rect.height+"px";
     ghost.appendChild(card);bag.appendChild(ghost);
     row.classList.add("isDragging");
     bag.classList.add("isDragging");
     const gr=gs?.getBoundingClientRect();
     const narrow=!!(gr&&gr.width>innerWidth*.52);
     discTop=fromGear?0:(narrow?Math.max(0,gr.bottom):0);
     disc.style.left=(-offX)+"px";disc.style.top=(discTop-offY)+"px";
     if(discR){discR.style.right="auto";discR.style.left=(innerWidth-(discR.offsetWidth||120)-offX)+"px";discR.style.top=(discTop-offY)+"px";}
     if(info.onSell&&eq){
       const mr=machinePane();
       if(mr){
         eq.style.left=(mr.left-offX)+"px";eq.style.top=(mr.top-offY)+"px";
         eq.style.width=mr.width+"px";eq.style.height=mr.height+"px";
         eq.querySelector("b").textContent="松手出售";
         eq.querySelector("small").textContent="拖到机器上回收";
         bag.classList.add("canEquip");
       }
     }else if(info.onBuy&&back){
       const br=bagPane();
       if(br){
         back.style.left=(br.left-offX)+"px";back.style.top=(br.top-offY)+"px";
         back.style.width=br.width+"px";back.style.height=br.height+"px";
         back.querySelector("b").textContent="松手购买";
         back.querySelector("small").textContent="拖到背包购买";
         bag.classList.add("canBack");
       }
     }else if(fromGear&&back){
       const lr=bl?.getBoundingClientRect();
       if(lr){
         back.style.left=(lr.left-offX)+"px";back.style.top=(lr.top-offY)+"px";
         back.style.width=lr.width+"px";back.style.height=lr.height+"px";
         back.querySelector("b").textContent="松手卸下";
         back.querySelector("small").textContent="拖回下方背包";
         bag.classList.add("canBack");
       }
     }else if(canEquipHint){
       const er=eqRect();
       if(er){
         eq.style.left=(er.left-offX)+"px";eq.style.top=(er.top-offY)+"px";
         eq.style.width=er.width+"px";eq.style.height=er.height+"px";
         eq.querySelector("b").textContent="松手"+(info.primaryLabel||"装备");
         eq.querySelector("small").textContent="";
         bag.classList.add("canEquip");
       }
     }
     bag.classList.toggle("canDiscard",!!info.discard);
     if(craftReady){bag.classList.add("canCraft");const liveCz=craftEl();if(liveCz)liveCz.classList.add("dropReady")}
   }
   ev.preventDefault();
   const now=performance.now(),dt=Math.max(1,now-lastT),vx=(x-lastX)/dt;lastX=x;lastT=now;
   tilt=Math.max(-5,Math.min(5,tilt*.72+vx*22));
   const ox=x-startX,oy=y-startY;
   ghost.style.transform="translate("+ox+"px,"+oy+"px) rotate("+tilt.toFixed(2)+"deg) scale(1.035)";
   setHot(hotAt(x,y,Math.hypot(ox,oy)>34));
 };
 const revert=()=>{
   cleanup();
   if(!ghost)return;
   ghost.classList.remove("willEquip","willDiscard","willBack","willCraft");
   ghost.style.transition="transform .18s cubic-bezier(.2,.8,.3,1),opacity .18s ease-out";
   ghost.style.transform="translate(0px,0px) rotate(0deg) scale(.96)";
   ghost.style.opacity="0";
   const g=ghost;ghost=null;setTimeout(()=>g.remove(),200);
 };
 const end=ev=>{
   if(ev.pointerId!==e.pointerId)return;
   window.removeEventListener("pointermove",move,true);
   window.removeEventListener("pointerup",end,true);
   window.removeEventListener("pointercancel",cancel,true);
   bagDragCancel=null;
   if(!started||!ghost)return;
   dragJustEnded=performance.now();
   if(ev.type==="pointercancel"){revert();return}
   const x=ev.clientX,y=ev.clientY;
   const h=hotAt(x,y,true);
   const g=ghost;ghost=null;
   const liveCz=craftEl();
   const cr=craftReady&&liveCz?liveCz.getBoundingClientRect():null;
   cleanup();
   if(h.sell&&info.onSell){
     const mr=machinePane();
     if(mr){
       const dx=mr.left+mr.width/2-(rect.left+rect.width/2);
       const dy=mr.top+mr.height/2-(rect.top+rect.height/2);
       g.style.transition="transform .2s cubic-bezier(.45,.05,.25,1),opacity .2s ease-in";
       g.style.transform="translate("+dx+"px,"+dy+"px) rotate(0deg) scale(.32)";
       g.style.opacity="0";
       setTimeout(()=>g.remove(),220);
       info.onSell();
       return;
     }
   }
   if(h.buy&&info.onBuy){
     const br=bagPane();
     if(br){
       const dx=br.left+br.width/2-(rect.left+rect.width/2);
       const dy=br.top+br.height/2-(rect.top+rect.height/2);
       g.style.transition="transform .2s cubic-bezier(.45,.05,.25,1),opacity .2s ease-in";
       g.style.transform="translate("+dx+"px,"+dy+"px) rotate(0deg) scale(.42)";
       g.style.opacity="0";
       setTimeout(()=>g.remove(),220);
       info.onBuy();
       return;
     }
   }
   if(h.craft&&craftReady&&info.craftAdd&&cr){
     const dx=cr.left+cr.width/2-(rect.left+rect.width/2);
     const dy=cr.top+cr.height/2-(rect.top+rect.height/2);
     g.style.transition="transform .2s cubic-bezier(.45,.05,.25,1),opacity .2s ease-in";
     g.style.transform="translate("+dx+"px,"+dy+"px) rotate(0deg) scale(.28)";
     g.style.opacity="0";
     setTimeout(()=>g.remove(),220);
     info.craftAdd();
     return;
   }
   if(h.back&&info.primary){
     const lr=bl.getBoundingClientRect();
     const dx=lr.left+lr.width/2-(rect.left+rect.width/2);
     const dy=lr.top+lr.height/2-(rect.top+rect.height/2);
     g.style.transition="transform .2s cubic-bezier(.45,.05,.25,1),opacity .2s ease-in";
     g.style.transform="translate("+dx+"px,"+dy+"px) rotate(0deg) scale(.42)";
     g.style.opacity="0";
     setTimeout(()=>g.remove(),220);
     info.primary();
     if(bl){bl.classList.remove("unequipBurst");void bl.offsetWidth;bl.classList.add("unequipBurst");setTimeout(()=>bl.classList.remove("unequipBurst"),560)}
     return;
   }
   if(h.eq&&canEquipHint){
     const er=eqRect()||gs.getBoundingClientRect();
     const dx=er.left+er.width/2-(rect.left+rect.width/2);
     const dy=er.top+er.height/2-(rect.top+rect.height/2);
     g.style.transition="transform .2s cubic-bezier(.45,.05,.25,1),opacity .2s ease-in";
     g.style.transform="translate("+dx+"px,"+dy+"px) rotate(0deg) scale(.32)";
     g.style.opacity="0";
     setTimeout(()=>g.remove(),220);
     info.primary();
     return;
   }
   if(h.disc&&info.discard){
     const ox=x-startX,oy=y-startY,dir=h.discSide==="R"?1:-1;
     g.style.transition="transform .22s cubic-bezier(.35,.05,.35,1),opacity .22s ease-in";
     g.style.transform="translate("+(ox+190*dir)+"px,"+oy+"px) rotate("+(dir>0?16:-16)+"deg) scale(.5)";
     g.style.opacity="0";
     setTimeout(()=>g.remove(),240);
     info.discard();
     const zone=dir>0?(discR||disc):disc;
     zone.classList.add("burst");
     setTimeout(()=>zone.classList.remove("burst"),400);
     return;
   }
   started=false;
   cleanup();
   g.classList.remove("willEquip","willDiscard","willCraft");
   g.style.transition="transform .18s cubic-bezier(.2,.8,.3,1),opacity .18s ease-out";
   g.style.transform="translate(0px,0px) rotate(0deg) scale(.96)";
   g.style.opacity="0";
   setTimeout(()=>g.remove(),200);
 };
 const cancel=ev=>{
   if(ev.pointerId!==e.pointerId)return;
   window.removeEventListener("pointermove",move,true);
   window.removeEventListener("pointerup",end,true);
   window.removeEventListener("pointercancel",cancel,true);
   bagDragCancel=null;
   revert();
 };
 bagDragCancel=()=>{
   window.removeEventListener("pointermove",move,true);
   window.removeEventListener("pointerup",end,true);
   window.removeEventListener("pointercancel",cancel,true);
   cleanup();
   if(ghost){ghost.remove();ghost=null}
 };
 window.addEventListener("pointermove",move,true);
 window.addEventListener("pointerup",end,true);
 window.addEventListener("pointercancel",cancel,true);
}
function finishBagClose(relock=true){
 const bag=$("bag");
 if(bagCloseTimer){clearTimeout(bagCloseTimer);bagCloseTimer=0}
 bag.classList.remove("closing","machine","unfold");
 if(bag.open)bag.close();
 if(!relock)return;
 document.body.classList.remove("bagOpen");
 clearMouse();state="play";last=sample=performance.now();frames=0;acc=0;
 if(incoming?.chest)run.say("已保留背包 · 奖励留在箱中");
 incoming=chosenDrop=null;
 if(!padMode)lockMouse();
}
// Plain backpack panels start on top of the bottom-right bag icon and unfold from there.
function bagUnfoldOffsets(bag){
 const icon=document.querySelector("#bagCorner .bcMark");
 const ir=icon?.getBoundingClientRect();
 const ox=ir&&ir.width?ir.left+ir.width/2:innerWidth-58;
 const oy=ir&&ir.height?ir.top+ir.height/2:innerHeight-58;
 for(const el of bag.querySelectorAll(".bHead,#bagList,#gearStatus,.bFoot")){
   const r=el.getBoundingClientRect();
   if(!r.width||!r.height)continue;
   el.style.setProperty("--bx",Math.round(ox-(r.left+r.width/2))+"px");
   el.style.setProperty("--by",Math.round(oy-(r.top+r.height/2))+"px");
 }
}
function primeBagUnfold(bag){
 bagUnfoldOffsets(bag);
 void bag.offsetWidth;
 bag.classList.add("unfold");
}
function openBag(type="arms",offer=null){
 if(state!=="play"||run.extraction)return;
 if(bagCloseTimer||$("bag").classList.contains("closing"))finishBagClose(false);
 trader=type==="store"||type==="slots"?run.life.room?.shop:null;
 if(type==="slots"&&!trader)return;
 incoming=offer;chosenDrop=null;
 state="bag";pageKind=type;clearMouse();run.keys={};run.pad={};run.jump=0;run.use=run.punch=false;
 $("bag").classList.toggle("machine",type==="store"||type==="slots");
 releaseMouse();$("map").hidden=true;
 materials.clear();releaseCoinDisplay();resetBagCoins(run.life.money);inventory();
 const bag=$("bag");bag.classList.remove("unfold");bag.showModal();
 if(type!=="store"&&type!=="slots")primeBagUnfold(bag);
 document.body.classList.add("bagOpen");
 ($("bagList").querySelector(".bDragRow")||$("bagList").querySelector("button:enabled")||$("bag")).focus();sound.update(0,0,false,false);
}
function updateBagClose(){
 const label=incoming?.chest?"保留原物品":"返回游戏";
 $("closeBag").innerHTML=label+"　"+(padMode?padGlyph(1,"inline"):"B");
}
function bagHintText(text){
 const safe=String(text).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 return safe
  .replace(/G\s*\/\s*RT/g,"G / "+padActionGlyph("grapple","inline"))
  .replace(/G\s*或\s*RT/g,"G 或 "+padActionGlyph("grapple","inline"));
}
let noteTimer=0,noteClearTimer=0;
function showNote(html){
 const note=$("craftNote");if(!note)return;
 if(noteTimer){clearTimeout(noteTimer);noteTimer=0}
 if(noteClearTimer){clearTimeout(noteClearTimer);noteClearTimer=0}
 note.classList.remove("show","leaving");
 if(!html){note.innerHTML="";return}
 note.innerHTML=html;
 void note.offsetWidth;
 note.classList.add("show");
 noteTimer=setTimeout(()=>{
   noteTimer=0;
   note.classList.remove("show");
   note.classList.add("leaving");
   noteClearTimer=setTimeout(()=>{
     noteClearTimer=0;
     note.classList.remove("leaving");
     note.innerHTML="";
   },220);
 },1000);
}
let bagCoinShown=null,bagCoinRaf=0,bagCoinTo=null;
function bagCoinEls(){
 const out=[];
 for(const id of ["balance","slotBank","bagBank"]){const el=$(id);if(el)out.push(el)}
 return out;
}
function paintBagCoin(v,roll){
 for(const el of bagCoinEls()){
   if(!el.querySelector(".coinAmt"))el.innerHTML=icon("credit")+'<span class="coinAmt"></span>';
   const n=el.querySelector(".coinAmt");
   if(n.textContent!==String(v))n.textContent=v;
   n.classList.toggle("coinRoll",!!roll);
 }
}
function setBagCoins(value,instant=false){
 const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 // Keep the HUD counter in step while the bag/machine dialogs are open (hud() only runs during play).
 setCoin(value);
 if(instant||bagCoinShown===null||value===bagCoinShown||calm){
   if(bagCoinRaf){cancelAnimationFrame(bagCoinRaf);bagCoinRaf=0}
   bagCoinShown=value;bagCoinTo=null;
   paintBagCoin(value,false);return;
 }
 if(bagCoinRaf&&value===bagCoinTo){paintBagCoin(bagCoinShown,true);return}
 const from=bagCoinShown,to=value;
 if(bagCoinRaf)cancelAnimationFrame(bagCoinRaf);
 bagCoinTo=to;
 const start=performance.now(),dur=Math.min(680,360+Math.log10(Math.abs(to-from)+1)*130);
 paintBagCoin(from,false);
 const step=now=>{
   const t=Math.min(1,(now-start)/dur),e=1-Math.pow(1-t,3);
   const v=Math.round(from+(to-from)*e);
   bagCoinShown=v;
   paintBagCoin(v,true);
   if(t<1)bagCoinRaf=requestAnimationFrame(step);
   else{bagCoinRaf=0;bagCoinTo=null;bagCoinShown=to;paintBagCoin(to,false)}
 };
 bagCoinRaf=requestAnimationFrame(step);
}
function resetBagCoins(value){
 if(bagCoinRaf){cancelAnimationFrame(bagCoinRaf);bagCoinRaf=0}
 bagCoinTo=null;bagCoinShown=value;
}
function closeBag(){
 if(state!=="bag"||spinning)return;
 if(bagDragCancel){bagDragCancel();bagDragCancel=null}
 const bag=$("bag");
 if(!bag.open||bagCloseTimer)return;
 const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(!bag.classList.contains("machine")&&!calm)bagUnfoldOffsets(bag);
 bag.classList.add("closing");
 bagCloseTimer=setTimeout(()=>finishBagClose(true),calm?0:bag.classList.contains("machine")?140:270);
}
function inventory(message=""){
 dragFns=[];
 const l=run.life,shop=trader,list=$("bagList");
 const packBtn=$("packUse"),action=$("craft"),note=$("craftNote");
 // Keep gamepad/keyboard focus on the list after a re-render (equip, craft, discard...)
 const activeRow=document.activeElement?.matches?.(".bDragRow")?document.activeElement:null;
 const activeName=activeRow?.querySelector("b")?.textContent||"";
 const activeIdx=activeRow?[...document.querySelectorAll("#bagList .bDragRow")].indexOf(activeRow):-1;
 const restoreFocus=()=>{
   if(!activeRow||state!=="bag"||!$("bag").open)return;
   const rows=[...document.querySelectorAll("#bag .bDragRow")];
   const match=rows.find(r=>r.querySelector("b")?.textContent===activeName);
   const left=[...document.querySelectorAll("#bagList .bDragRow")];
   const pick=match||left[Math.min(Math.max(activeIdx,0),left.length-1)]||rows[0];
   if(pick&&document.activeElement!==pick)pick.focus();
 };
 if(shop?.pending&&!incoming){incoming={prize:shop.pending,item:shop.pending.reward};chosenDrop=null}
 const item=incoming?.item,swap=!!incoming,free=l.used<l.limit;
 const shopMode=!!shop&&!swap;
 $("bagTitle").textContent=item?(free?"领取奖励":"背包已满 · 选择替换"):shop?(pageKind==="slots"?"摇奖机":shop.large?"50F 补给站":"30F 补给站"):"背包";
 $("bagCount").textContent=l.infinite?"无限物品":l.used+" / "+(l.developer?"∞":l.limit)+" 格";
 setBagCoins(l.money);
 updateBagClose();
 const acts=[];
 const act=fn=>{acts.push(fn);return acts.length-1};
 const tag=a=>a?.eagle?'<i class="eagleTag" title="大隐藏">◆</i>':"";
 const gradCls=a=>a?.eagle?' eagleIco':a?.gradient?' prismIco':"";
 // Armor icons are tinted by grade, ordered by current in-game damage reduction (protect):
 // <13 normal (default), 13-16 white, 17-20 blue, 21-24 purple, 25-27 gold, 28+ iridescent
 const armorCls=a=>{
   if(!a||a.kind!=="armor")return "";
   if(a.effect==="plate")return " armorRed";
   const p=a.protect||0;
   return p>=28?" armorPrism":p>=25?" armorGold":p>=21?" armorPurple":p>=17?" armorBlue":p>=13?" armorWhite":" normalIco";
 };
 // Ordinary (non-gradient, non-eagle) weapons and all boots share the dark slate normal background
 const itemCls=a=>{
   const c=armorCls(a);if(c)return c;
   if(a?.gradient||a?.eagle)return gradCls(a);
   if(a?.kind==="weapon"||a?.kind==="boots")return " normalIco";
   if(a?.kind==="tool")return " armorWhite";
   return "";
 };
 const stats=a=>a?.power?"威力 "+a.power+" · "+a.reach+" m":a?.protect?"减伤 "+a.protect+"%":a?.desc||"";
 // Compact stats for bag cards: no attack reach / ammo / bound text
 const bagStats=a=>a?.power?"威力 "+a.power:a?.protect?"减伤 "+a.protect+"%":a?.desc||"";
 const bootsGlyph=a=>a?.effect==="insulated"?"bootInsulated":a?.effect==="speed"?"bootSpeed":a?.effect==="spring"?"bootSpring":"boots";
const toolGlyph=a=>a?.effect==="long"?"grapple":a?.effect==="repair"?"screwdriver":"tool";
const glyph=a=>!a?"fist":a.power?weaponGlyph(a):a.kind==="tool"?toolGlyph(a):a.kind==="boots"?bootsGlyph(a):a.kind;
 const btn=(text,fn,kind="",off=false)=>l.infinite&&/^(丢弃|出售)/.test(text)?"":'<button type="button" class="'+kind+'" data-a="'+act(fn)+'"'+(off?" disabled":"")+'>'+text+'</button>';
 const row=({ico,name,meta="",actions="",drag=null,slot=null,grad="",price=null,priceTone=""})=>{
   const ds=slot?' data-slot="'+slot+'"':'';
   const ic='<span class="bIco'+(grad||'')+'">'+ico+'</span>';
   const ps=price!=null&&price!==""?'<span class="bPrice'+(priceTone?' '+priceTone:'')+'">'+icon("credit")+'<b>'+price+'</b></span>':"";
   if(!drag)return '<div class="bRow"'+ds+'>'+ic+'<span class="bMain"><b>'+name+'</b>'+(meta?'<small>'+meta+'</small>':'')+'</span>'+ps+(actions?'<span class="bActs">'+actions+'</span>':'')+'</div>';
   const d=dragFns.push(drag)-1;
   return '<div class="bRow bDragRow'+(drag.worn?' worn':'')+'"'+ds+' data-drag="'+d+'" tabindex="0">'+ic+'<span class="bMain"><b>'+name+'</b>'+(meta?'<small>'+meta+'</small>':'')+'</span>'+ps+(actions?'<span class="bActs">'+actions+'</span>':'')+'</div>';
 };
 const sec=(title,rows,extra="")=>'<section class="bSec"><h3>'+title+extra+'</h3><div class="bRows">'+(rows.length?rows.join(""):'<p class="bEmpty">暂无</p>')+'</div></section>';
 const bind=()=>{
   list.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{if(spinning)return;acts[+b.dataset.a]?.()});
   const bindRows=root=>{
     if(!root)return;
     root.querySelectorAll(".bDragRow").forEach(r=>{
       const fn=dragFns[+r.dataset.drag];
       r.onkeydown=e=>{
         if(e.key==="Enter"||e.key===" ")fn.primary?.();
         else if(e.code==="KeyX")fn.craftAdd?.();
         else if(e.code==="Delete")fn.discard?.();
         else return;
         e.preventDefault();
       };
       r.addEventListener("pointerdown",e=>{
         if(spinning||(e.pointerType==="mouse"&&e.button!==0)||e.target.closest("button,input,label"))return;
         startBagDrag(e,r);
       });
     });
     root.ondragstart=e=>e.preventDefault();
   };
   bindRows(list);
   bindRows($("gearStatus"));
 };
 const renderGear=()=>{
   const el=$("gearStatus");if(!el)return;
   for(const a of [...materials])if(!l.weapons.includes(a))materials.delete(a);
   const bagMode=!swap&&!shopMode;
   const drop=a=>a&&!a.eagle&&!l.infinite?()=>{l.discard(a);inventory("已丢弃 "+a.name)}:null;
   const emptySlot=(kind,label,sub,slot)=>'<div class="bRow eqSlotEmpty" data-slot="'+slot+'"><span class="bIco">'+icon(kind)+'</span><span class="bMain"><b>'+label+'</b><small>'+(sub||"未装备")+'</small></span></div>';
   const equipped=[];
   const g=l.gear;
   equipped.push(g
     ?row({slot:"weapon",grad:itemCls(g),ico:icon(weaponGlyph(g)),name:g.name+tag(g),meta:bagStats(g),
        drag:bagMode?{slot:"weapon",worn:true,fromGear:true,primaryLabel:"卸下",
          primary:()=>{l.gear=null;inventory("切换至徒手")},discard:drop(g)}:null})
     :emptySlot("fist","徒手","赤手空拳","weapon"));
   for(const [kind,label] of [["armor","护甲"],["boots","靴子"]]){
     const a=l[kind];
     equipped.push(a
       ?row({slot:kind,grad:itemCls(a),ico:icon(kind==="boots"?bootsGlyph(a):kind),name:a.name+tag(a),meta:bagStats(a),
          drag:bagMode?{slot:kind,worn:true,fromGear:true,primaryLabel:"卸下",
            primary:()=>{l[kind]=null;inventory("已卸下 "+a.name)},discard:drop(a)}:null})
       :emptySlot(kind,label,null,kind));
   }
   const mats=[...materials];
   let craftHtml='';
   if(bagMode){
     const slots=[0,1,2].map(i=>{
       const a=mats[i];
       return a?'<button type="button" class="czSlot filled'+(a.gradient?' prismSlot':'')+'" data-rm="'+i+'" title="'+a.name+' · 点击移出"><span class="czIco">'+icon(weaponGlyph(a))+'</span></button>':'<span class="czSlot"><i>+</i></span>';
     }).join("");
     craftHtml='<div id="craftZone" class="bRow craftCard'+(mats.length?' has':'')+(mats.length>=3?' full':'')+'">'
       +'<span class="bIco craftIco'+((l.ropes||0)>0?' ropeGold':'')+'">'+icon("rope")+'<em class="craftCount">'+(l.ropes||0)+'</em></span>'
       +'<span class="bMain craftBody"><b class="craftTitle">合成绳索</b><span class="craftSlots">'+slots+'</span></span>'
       +'</div>';
   }
   let html='<div class="eqScroll">'
     +'<div class="eqHead"><b>当前装备</b><small>EQUIPPED</small></div>'
     +'<div class="eqRows eqLoadout">'+equipped.join("")+craftHtml+'</div>'
     +'</div>';
   el.innerHTML=html;
   if(bagMode){
     el.querySelectorAll(".czSlot.filled").forEach(b=>b.onclick=()=>{const a=mats[+b.dataset.rm];if(!a)return;materials.delete(a);inventory()});
   }
 };
 renderGear();

 if(swap){
   const takeIncoming=replace=>{
     if(!incoming)return;
     const a=incoming.item,fromBox=incoming.chest;
     const ok=incoming.purchase?l.buy(shop,a,replace):l.claim(incoming.chest||incoming.prize,replace);
     if(!ok){inventory("物品未变更，请检查库存或余额");return}
     if(incoming.prize){shop.pending=null;pageKind="slots"}
     if(incoming.purchase)pageKind="store";
     incoming=null;chosenDrop=null;materials.clear();
     if(fromBox){run.say(ok);closeBag();return}
     inventory("已收纳 "+a.name);
   };
   const need=!free;
   let html='<div class="bBanner"><span class="bIco'+itemCls(item)+'">'+icon(glyph(item))+'</span><span class="bMain"><b>'+item.name+'</b><small>'+[bagStats(item),incoming.purchase?item.price+" 金币":""].filter(Boolean).join(" · ")+'</small></span>'+(incoming.purchase?btn("取消",()=>{incoming=null;chosenDrop=null;inventory()}):"")+'</div>';
   if(need){
     const options=[...l.weapons.filter(a=>!a.eagle),...l.equipment];
     for(const [kind,count,name] of [["med",l.packs,"急救包"],["shield",Number(!!l.shield),"能量护盾"],["rope",l.ropes,"牵引绳"],["kit",l.kits,"牵引组件"]])
       if(count)options.push({kind,name,desc:"持有 "+count+" · 每次一件",stack:true});
     html+=sec("选择一件物品替换",options.map(o=>row({
       ico:icon(glyph(o)),name:o.name,meta:bagStats(o),grad:itemCls(o),
       actions:btn(incoming.purchase?"替换购入":"替换",()=>takeIncoming(o),"pri")
     })));
   }else html+='<p class="bEmpty">背包有空位，可直接领取。</p>';
   list.className="swapMode";list.innerHTML=html;bind();
   packBtn.hidden=true;
   action.hidden=false;action.disabled=need||(incoming.purchase&&l.money<item.price);
   action.textContent=incoming.purchase?(need?"请选择替换物品":"确认购买"):"领取奖励";
   action.onclick=()=>{if(need)return;takeIncoming()};
   showNote(bagHintText(message||(need?"选择一件要替换的物品，或关闭并保留原物品":incoming.purchase?"确认后扣除金币并收入背包":"确认后收入背包")));
   return;
 }

 if(shopMode){
   const buy=a=>{
     if(l.money<a.price)return inventory("余额不足");
     if(l.used>=l.limit){incoming={purchase:true,item:a};chosenDrop=null;inventory();return}
     inventory(l.buy(shop,a)?"已购入 "+a.name:"未能购买");
   };
   const stockRows=shop.stock.map(a=>row({
     ico:icon(glyph(a)),name:a.name+tag(a),meta:bagStats(a),grad:itemCls(a),price:a.price,
     drag:{noEquip:true,primaryLabel:"购买",primary:()=>buy(a),onBuy:()=>buy(a)}
   }));
   const stockSec=sec("货架",stockRows,btn("换一批 "+icon("credit")+l.fee(shop),()=>{if(l.restock(shop))inventory("已刷新货架")},"",l.money<l.fee(shop)));
   const startSpin=()=>{
     if(spinning)return;
     const reels=$("reels");if(!reels)return;
     const result=l.spin(shop);
     if(!result)return inventory("金币不足或奖品待领取");
     spinning=true;
     reels.querySelector(".lever i").animate([{transform:"rotateX(-22deg)"},{transform:"rotateX(-155deg)",offset:.42},{transform:"rotateX(-22deg)"}],650);
     list.querySelectorAll("button").forEach(b=>b.disabled=true);$("closeBag").disabled=true;
     reels.className="";reels.lastChild.textContent="滚动中";
     setBagCoins(l.money-(result.coins||0));
     const icons=["◆","♣","★","♛","7","⬡","✚","◎"];
     const step=reels.querySelector(".window")?.getBoundingClientRect().height||80;
     reels.querySelectorAll(".window div").forEach((el,j)=>{
       const values=Array.from({length:18+j*5},()=>l.pick(icons));
       values.push(icons[result.symbol<0?(j+1)%8:result.symbol]);
       el.innerHTML=values.map(c=>'<span style="color:'+["#be4216","#11283b","#b15b08","#64337f","#c92a17","#135087","#147366","#134675"][icons.indexOf(c)]+'">'+c+'</span>').join("");
       el.animate([{transform:"translateY(0)"},{transform:"translateY(-"+(values.length-1)*step+"px)"}],
        {duration:1050+440*j,easing:"cubic-bezier(.13,.56,.28,1)",fill:"forwards"});
     });
     setTimeout(()=>{
       $("closeBag").disabled=false;
       sound.event(result.symbol>=0?"gate":"miss");
       const win=result.symbol>=0&&!shop.pending&&(result.coins||result.item);
       if(win){
         const reward=result.coins?{kind:"cash",coins:result.coins}:result.item;
         if(result.coins)holdCoinDisplay(l.money-result.coins);
         // Keep the machine open and play the reward flight inside the dialog:
         // from the reels to the balance readout for coins, or a small upward settle for items.
         const rr=reels.getBoundingClientRect();
         const from={x:rr.left+rr.width/2,y:rr.top+rr.height/2};
         // Reward bubble drifts downward out of the cabinet rather than rising.
         let to={x:from.x,y:Math.min(innerHeight-64,from.y+124)};
         if(result.coins){
           const cr=$("coinNum")?.getBoundingClientRect();
           if(cr&&cr.width&&cr.height)to={x:cr.left+cr.width/2,y:cr.top+cr.height/2};
         }
         lootPop(reward,()=>{
           spinning=false;
           if(result.coins){releaseCoinDisplay();setCoin(l.money)}
           if($("bag").open)inventory(result.coins?"摇中 "+result.coins+" 金币":"摇中 "+result.label);
           else setBagCoins(l.money);
         },{inBag:true,host:$("bag"),from,to});
         return;
       }
       spinning=false;
       inventory(shop.pending?"摇中 "+result.label+" · 请领取或替换":result.label);
     },2010);
   };
   const slotCostHTML='<div class="slotCost" aria-label="每次 50 金币">'+icon("credit")+'<b>50</b></div>';
   const spinSec='<section class="bSec mReels"><h3>摇奖<span class="slotBank" id="slotBank" aria-label="当前金币">'+icon("credit")+'<span class="coinAmt">'+l.money+'</span></span></h3><div class="bRows bReels"><div id="reels"></div></div></section>';
   const sellOne=a=>{l.sell(a);materials.clear();inventory("已售出 "+a.name)};
   const discardOne=a=>{l.discard(a);materials.clear();inventory("已丢弃 "+a.name)};
   const bagCards=[];
   for(const a of [...l.weapons,...l.equipment])if(l.sellPrice(a)){
     bagCards.push(row({ico:icon(glyph(a)),name:a.name+tag(a),meta:bagStats(a),grad:itemCls(a),price:l.sellPrice(a),priceTone:"sell",
       drag:{noEquip:true,primaryLabel:"出售",primary:()=>sellOne(a),onSell:()=>sellOne(a),
         discard:(a.eagle||l.infinite)?null:()=>discardOne(a)}}));
   }
   if(l.packs){
     const med=catalog("med"),price=l.sellPrice(med);
     const sellMed=()=>{if(l.sell(med))inventory("已售出 1 包急救包")};
     bagCards.push(row({ico:icon("med"),name:"急救包"+(l.infinite?"":" × "+l.packs),meta:"",price,priceTone:"sell",
       drag:{noEquip:true,primaryLabel:"出售",primary:sellMed,onSell:sellMed,
         discard:l.infinite?null:()=>{l.discard(med);inventory("已丢弃 1 包急救包")}}}));
   }
   const bagBankHTML='<span class="slotBank" id="bagBank" aria-label="当前金币">'+icon("credit")+'<span class="coinAmt">'+l.money+'</span></span>';
   const bagSec=sec("背包"+bagBankHTML,bagCards);
   const isSlots=pageKind==="slots";
   let html=isSlots
     ?'<div class="mPane mSlots">'+spinSec+'</div>'
     :'<div class="mPane">'+stockSec+'</div><div class="mPane">'+bagSec+'</div>';
   list.className=isSlots?"slotsMode":"storeMode";list.innerHTML=html;
   if(isSlots||$("bagBank"))paintBagCoin(bagCoinShown===null?l.money:bagCoinShown,bagCoinTo!==null);
   const reels=$("reels");
   if(reels){reels.className="";reels.innerHTML='<div class="machine">'+[0,1,2].map(()=>'<div class="window"><div>◆</div></div>').join("")+'<div class="leverCol"><button type="button" class="lever" aria-label="拉杆摇奖"><i></i></button>'+slotCostHTML+'</div></div><strong>三连线即中奖</strong>';reels.querySelector(".lever").onclick=startSpin}
   bind();
   packBtn.hidden=true;action.hidden=true;
   const hint=message||(isSlots?"":"选购或出售物品 · 换一批 "+l.fee(shop)+" 金币刷新货架");
   showNote(hint?bagHintText(hint):"");
   restoreFocus();
   return;
 }

 const weapons=[];
 const canCraft=a=>!a.eagle;
 for(const a of l.weapons){
   // 已手持的武器 / 已放入合成区的武器只在右侧显示
   if(a===l.gear||materials.has(a))continue;
   weapons.push(row({ico:icon(weaponGlyph(a)),name:a.name+tag(a),meta:bagStats(a),grad:itemCls(a),
     drag:{slot:"weapon",primaryLabel:"装备",
       primary:()=>{l.gear=a;inventory("已装备 "+a.name)},
       craftAdd:canCraft(a)?()=>{
         if(materials.has(a))return inventory(a.name+" 已在合成区");
         if(materials.size>=3)return inventory("合成区已满，先点击已放入的分格移出");
         materials.add(a);
         if(materials.size>=3){
           if(l.craft([...materials])){
             materials.clear();
             inventory("新绳索已收纳 · 按 G 发射");
             const z=$("craftZone");
             if(z){z.classList.remove("crafted");void z.offsetWidth;z.classList.add("crafted");setTimeout(()=>z.classList.remove("crafted"),1050)}
             return;
           }
           return inventory("合成失败，材料已保留");
         }
         inventory("已放入合成区 "+materials.size+" / 3");
       }:null,
       discard:a.eagle||l.infinite?null:()=>{l.discard(a);materials.delete(a);inventory("已丢弃 "+a.name)}}}));
 }
 // 护甲、靴子各占一列；工具不占装备槽，常驻显示在右侧装备栏
 const armorRow=a=>row({ico:icon(a.kind==="boots"?bootsGlyph(a):a.kind),name:a.name+tag(a),meta:bagStats(a),grad:itemCls(a),
   drag:{slot:a.kind,primaryLabel:"装备",primary:()=>{l[a.kind]=a;inventory("已装备 "+a.name)},
     discard:l.infinite?null:()=>{l.discard(a);inventory("已丢弃 "+a.name)}}});
 const armorRows=l.equipment.filter(a=>a.kind==="armor"&&l[a.kind]!==a).map(armorRow);
 const bootRows=l.equipment.filter(a=>a.kind==="boots"&&l[a.kind]!==a).map(armorRow);
 // 工具不占装备槽，作为独立一列与手持/护甲/靴子并列
 const toolRows=l.equipment.filter(a=>a.kind==="tool").map(a=>{
   let label="说明",fn;
   if(a.effect==="repair"){label="使用";fn=()=>inventory(l.useRepair(a)?"通道已修复":"请靠近断裂的梯子或楼梯")}
   else if(a.effect==="long"){label="说明";fn=()=>inventory("关闭背包，按 G 发射 120 m 牵引器")}
   else fn=()=>inventory(a.name+(a.desc?" · "+a.desc:""));
   return row({ico:icon(toolGlyph(a)),name:a.name+tag(a),meta:a.desc||"工具",grad:itemCls(a),
     drag:{noEquip:true,primaryLabel:label,primary:fn,discard:l.infinite?null:()=>{l.discard(a);inventory("已丢弃 "+a.name)}}});
 });
 list.className="bagMode";list.innerHTML=sec("手持",weapons)+sec("护甲",armorRows)+sec("靴子",bootRows)+sec("工具",toolRows);
 bind();
 packBtn.hidden=true;
 action.hidden=true;
 showNote(bagHintText(message||(l.infinite?"无限物品 · 关闭无限物品后可丢弃或出售":materials.has(l.gear)?"合成将消耗合成区中的手持武器 · 点击分格可移出":"")));
 restoreFocus();
}
function wireBag(){
 $("packUse").onclick=()=>{run.life.heal();inventory(run.toast)};
 $("closeBag").onclick=closeBag;
 $("bag").oncancel=e=>{e.preventDefault();closeBag()};
 // Click empty space (dialog gaps or its backdrop) to exit; ignore cards/buttons and drag releases.
 $("bag").addEventListener("click",e=>{
   if(state!=="bag"||spinning||bagCloseTimer)return;
   if(performance.now()-dragJustEnded<220)return;
   if(e.target.closest&&e.target.closest(".bRow,button"))return;
   closeBag();
 });
}
function spatialFocus(step,cands,cur){
 const pool=(cands||[]).filter(el=>el&&el.getClientRects().length);
 if(!pool.length)return null;
 if(!cur||!pool.includes(cur))return pool[0];
 const cr=cur.getBoundingClientRect();
 const cx=cr.left+cr.width/2,cy=cr.top+cr.height/2;
 const dx=step===2?1:step===-2?-1:0,dy=step===1?1:step===-1?-1:0;
 if(!dx&&!dy)return null;
 let best=null,bestScore=Infinity;
 for(const el of pool){
   if(el===cur)continue;
   const r=el.getBoundingClientRect();
   if(r.width<2||r.height<2)continue;
   const vx=(r.left+r.width/2)-cx,vy=(r.top+r.height/2)-cy;
   const along=vx*dx+vy*dy;
   if(along<=1)continue;
   const cross=Math.abs(vx*dy-vy*dx);
   const overlap=dx?Math.min(r.bottom,cr.bottom)-Math.max(r.top,cr.top)
                   :Math.min(r.right,cr.right)-Math.max(r.left,cr.left);
   let score=along+cross*(dx?2.5:2.1);
   if(overlap>-2)score*=.58;
   if(score<bestScore){bestScore=score;best=el}
 }
 return best;
}
let buttonHistory=[],padAxis=0,repeatAt=0;
function padMenus(pad){
 const last=buttonHistory,now=pad?.buttons.map(b=>b?.pressed)||[],press=i=>now[i]&&!last[i];
 buttonHistory=now;
 if(!pad||!document.hasFocus())return;
 if(now.some(Boolean)||pad.axes.some(x=>Math.abs(x)>.25)){
   if(!padMode){padMode=true;document.body.classList.add("padMode");if($("bag").open)updateBagClose()}
 }
 // Developer panel combo: press both physical stick clicks (L3 + R3) together, either order.
 const devCombo=()=>!!((now[10]&&!last[10]&&now[11])||(now[11]&&!last[11]&&now[10]));
 if(panel.open){if(devCombo())closeDeveloper();else devPad(press);return}
 if(!infoOpen()&&devCombo()){openDeveloper();return}
 function infoOpen(){return $("settingsOverlay").open||$("info").open}
 if($("settingsOverlay").open){
   // The settings overlay uses fixed UI controls so a rebound game button
   // can never lock the player out of navigating it.
   if(isKeyRebinding()){
     if(press(1)||press(9))clearKeyRebind();
     return;
   }
   if(isRebinding()){
     const i=now.findIndex((v,k)=>v&&!last[k]);
     if(i>=0)gamepadRebind(i);
     return;
   }
   if(press(5)||press(4)){settingsPageStep(press(4)?-1:1);return}
   if(press(1)){closeSettings();return}
   if(Math.abs(pad.axes[3])>.2)$("settingsBody").scrollTop+=pad.axes[3]*13;
   const axis=now[12]||pad.axes[1]<-.55?-1:now[13]||pad.axes[1]>.55?1:now[14]||pad.axes[0]<-.55?-2:now[15]||pad.axes[0]>.55?2:0;
   const move=axis!==0&&(axis!==padAxis||performance.now()>repeatAt);
   if(move)repeatAt=performance.now()+(axis===padAxis?137:360);
   padAxis=axis;
   if(press(0))settingsActivate();
   else if(move){
     if(Math.abs(axis)===2)settingsAdjust(Math.sign(axis));
     else settingsMove(Math.sign(axis));
   }
   return;
 }
 if(modesOpen()){
   // Mode cards: D-pad / left stick to move, A to choose, B to go back.
   if(press(1)||press(2)){closeModes();return}
   const cards=[...modePicker.querySelectorAll(".modeCard")];
   let mi=cards.indexOf(document.activeElement);
   if(mi<0)mi=Math.max(0,cards.findIndex(c=>c.classList.contains("chosen")));
   const maxis=now[12]||pad.axes[1]<-.55?-1:now[13]||pad.axes[1]>.55?1:now[14]||pad.axes[0]<-.55?-2:now[15]||pad.axes[0]>.55?2:0;
   const mmove=maxis!==0&&(maxis!==padAxis||performance.now()>repeatAt);
   if(mmove)repeatAt=performance.now()+(maxis===padAxis?137:360);
   padAxis=maxis;
   if(press(0)){
     const card=cards[mi];
     if(card)card.click();
     return;
   }
   if(mmove&&cards.length){
     cards[(mi+Math.sign(maxis)+cards.length)%cards.length].focus();
   }
   return;
 }
 if(state==="play"){
   if(press(padBindings.bag))openBag();
   if(run.flying&&(press(14)||press(15)))run.flySpeed=clamp(run.flySpeed*(press(14)?.8:1.25),2,45);
   return;
 }
 const info=$("info"),bag=$("bag"),modal=info.open?info:bag.open?bag:$("menu");
 // X switches mode from the main / pause menu.
 // Bag drag cards: D-pad moves focus, A equips/unequips, X discards, Y adds to craft.
 if(bag.open&&!spinning&&document.activeElement?.matches(".bDragRow")){
   const fn=dragFns[+document.activeElement.dataset.drag];
   if(press(0)){fn?.primary?.();return}
   if(press(2)){fn?.discard?.();return}
   if(press(3)){fn?.craftAdd?.();return}
 }
 if(press(2)&&!info.open&&!bag.open){openModes();return}
 // Y starts / retries from any non-play menu state.
 if(press(3)&&!info.open&&!bag.open){start(false,true);return}
 if(press(1)||press(9)){
   if(info.open)info.close();else if(bag.open)closeBag();
   else if(press(1)&&state==="pause"){if(restartArmed)disarmRestart();else start(false,true)}
   return;
 }
 if(bag.open&&spinning)return;
 if(info.open&&Math.abs(pad.axes[3])>.2)info.scrollTop+=pad.axes[3]*13;
 const controls=()=>[...modal.querySelectorAll("button:enabled,input:enabled,select:enabled,.bDragRow")].filter(a=>a.getClientRects().length);
 const list=controls(),i=list.indexOf(document.activeElement),el=list[i];
 let axis=now[12]||pad.axes[1]<-.55?-1:now[13]||pad.axes[1]>.55?1:now[14]||pad.axes[0]<-.55?-2:now[15]||pad.axes[0]>.55?2:0;
 const move=axis!==0&&(axis!==padAxis||performance.now()>repeatAt);
 if(move)repeatAt=performance.now()+(axis===padAxis?137:360);
 padAxis=axis;
 if(press(0)){
   const target=el||(modal===$("menu")?(state==="menu"?$("modeOpen"):$("go")):list[0]);
   if(target===$("go"))start(false,true);
   else if(target===$("restart"))target.click();
   else if(target?.tagName!=="SELECT")target?.click();
   if(bag.open&&(!document.activeElement||document.activeElement===document.body||!document.activeElement.closest?.("#bag"))){
     controls()[0]?.focus();
   }
 }else if(move){
   if(bag.open){
     const next=el?spatialFocus(axis,list,el):list[0];
     if(next)next.focus();
   }else if(Math.abs(axis)===2&&el&&(el.matches("select,input[type=number],input[type=range]"))){
     if(el.tagName==="SELECT")el.selectedIndex=clamp(el.selectedIndex+Math.sign(axis),0,el.length-1);
     else if(axis>0)el.stepUp();else el.stepDown();
     for(const type of ["input","change"])el.dispatchEvent(new Event(type));
   }else list[i<0?0:(i+list.length+Math.sign(axis))%list.length]?.focus();
 }
}
