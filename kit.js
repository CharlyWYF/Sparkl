"use strict";
function weaponGlyph(a){
 const n=a.name;
 return n.includes("鞭")?"whip":n.includes("锤")||n==="法槌"?"hammer":n==="扳手"?"wrench":
   n==="教尺"?"rule":n==="虹吸镰"?"sickle":n==="电弧棍"?"baton":/拳|指虎|手套/.test(n)?"fist":"weapon";
}
const glyphs={
 hammer:"M4 6l4-4 13 13-4 4zM11 13l-8 8M3 18l3 3",
 rule:"M2 17 17 2l5 5L7 22zM14 5l3 3M11 8l2 2M8 11l3 3M5 14l2 2",
 wrench:"M15 3a5 5 0 0 0-5 7l-8 8 4 4 8-8a6 6 0 0 0 7-8l-5 5-4-4z",
 whip:"M3 21l7-7-2-2L1 19zM9 13Q20 2 21 12T9 18Q1 12 7 7T19 4",
 sickle:"M4 22 18 4M8 3q12 1 13 13l-6-7-7-4Z",
 baton:"M5 22l5-7-2-2-5 7zM9 14l9-12 3 3-9 12M7 12l6 5m1-11 4 4",

 weapon:"M4 20l6-6M5 11l8 8M8 13l9-10h4v4L11 16M3 18l3 3",
 armor:"M4 4l5-2q3 5 6 0l5 2-2 6v10H6V10ZM9 11h6m-6 4h6",
 boots:"M5 3h9v10l7 3v4H4l1-9ZM6 8h6M4 17h13",
 shield:"M12 2l9 4v6q-1 6-9 10-8-4-9-10V6ZM9 12l2 2 5-5",
 med:"M3 7h18v14H3ZM9 7V3h6v4m-3 3v8m-4-4h8",
 tool:"M3 8h18v12H3ZM9 8V4h6v4M3 12h18m-9-1v4",
 rope:"M14 4a8 8 0 1 0 6 8V3l-5 4m0 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 18l-4 4",
 credit:"M12 2 3 7v10l9 5 9-5V7ZM15 9h-6v6h6",
 fist:"M5 13V7q0-3 4-1V4q2-2 4 0v2q2-3 4 0v2q4-2 4 2v5l-5 6H8L3 14Q2 10 5 13ZM9 6v5m4-5v5m4-3v4"
};
function icon(kind){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(glyphs[kind]||glyphs.weapon)+'"/></svg>'}
let pageKind="arms",trader=null,spinning=false,padMode=false;
const materials=new Set();
let incoming=null,chosenDrop=null;
function openBag(type="arms",offer=null){
 if(state!=="play"||run.extraction)return;
 trader=type==="store"||type==="slots"?run.life.room?.shop:null;
 if(type==="slots"&&!trader)return;
 incoming=offer;chosenDrop=null;
 state="bag";pageKind=type;clearMouse();run.keys={};run.pad={};run.jump=0;run.use=run.punch=false;
 document.exitPointerLock?.();$("map").hidden=true;
 materials.clear();inventory();$("bag").showModal();
 $("tabs").querySelector(".chosen").focus();sound.update(0,0,false,false);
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
function closeBag(){
 if(state!=="bag"||spinning)return;
 $("bag").close();clearMouse();state="play";last=sample=performance.now();frames=0;acc=0;
 if(incoming?.chest)run.say("已保留背包 · 奖励留在箱中");
 incoming=chosenDrop=null;
 if(!padMode)lockMouse();
}
function inventory(message=""){
 const l=run.life,shop=trader,grid=$("weapons"),tabs=$("tabs"),reels=$("reels");
 const button=(text,fn,off=false)=>{
   const el=document.createElement("button");el.innerHTML=text;el.disabled=off;el.onclick=fn;return el;
 };
 if(pageKind==="slots"&&shop?.pending){
   incoming={prize:shop.pending,item:shop.pending.reward};pageKind="manage";chosenDrop=null;
 }
 const arms=pageKind==="arms",casino=pageKind==="slots";
 $("bagTitle").textContent=shop?(shop.large?"50F　高区补给站":"30F　中继补给站"):"行动背包";
 $("bagCount").textContent=l.used+" / "+l.limit+"　已用格数";
 $("balance").innerHTML=icon("credit")+" "+l.money;
 $("bagHP").textContent=l.hp+" / 100 HP";
 $("packUse").innerHTML=icon("med")+" 急救包 × "+l.packs+"　+50";
 $("packUse").disabled=!!incoming||!l.packs||l.hp>=100;
 if(incoming){
   $("bagTitle").textContent=(l.used>=l.limit?"背包已满":"领取奖励")+" · "+incoming.item.name;
 }
 updateBagClose();
 $("shieldState").textContent=l.shield?"护盾就绪":"无护盾";
 $("ropeUse").textContent="牵引绳 × "+l.ropes+(l.long?"　180 m 就绪":"");
 tabs.replaceChildren();grid.replaceChildren();grid.hidden=casino;reels.hidden=!casino;
 const names=incoming?.chest?{manage:"选择替换物品"}:shop?{store:"采购",sell:"出售",slots:shop.pending?"领取奖品":"摇奖",manage:"整理"}:{arms:"武器",suit:"防具",tools:"道具",manage:"整理"};
 for(const [id,text] of Object.entries(names)){
   const btn=button(text,()=>{if(spinning)return;
     if(!incoming?.chest)incoming=null;
     chosenDrop=null;pageKind=id;inventory();$("tabs").querySelector(".chosen").focus()});
   btn.classList.toggle("chosen",id===pageKind);tabs.append(btn);
 }
 const action=$("craft"),note=$("craftNote");
 note.innerHTML=bagHintText(message);action.hidden=false;action.disabled=false;
 function cell(a,fn,caption){
   const tile=document.createElement("div");tile.className="tile q"+(a?.quality||0);
   const name=a?.name||"徒手",stats=a?.power?"威力 "+a.power+" · "+a.reach+" m":a?.protect&&!a?.desc?"减伤 "+a.protect+"%":"";
   const label=button(icon(!a?"fist":a.power?weaponGlyph(a):a.kind)+"<b>"+name+"</b><small>"+[stats,a?.desc].filter(Boolean).join(" · ")+"</small><em>"+caption+"</em>",fn);
   tile.append(label);grid.append(tile);return tile;
 }
 if(pageKind==="manage"){
   const swap=!!incoming,free=l.used<l.limit,needChoice=!swap||!free;
   const options=[...l.weapons,...l.equipment];
   for(const [kind,count,name] of [["med",l.packs,"急救包"],["shield",+l.shield,"能量护盾"],["rope",l.ropes,"牵引绳"],["kit",l.kits,"牵引组件"]])
     if(count)options.push({kind,name,desc:"持有 "+count+" · 每次一件",stack:true});
   if(needChoice)for(const item of options){
     const picked=chosenDrop&&(chosenDrop===item||item.stack&&item.kind===chosenDrop.kind);
     const worn=[l.gear,l.boots,l.armor].includes(item);
     const tile=cell(item,()=>{
       chosenDrop=picked?null:item;inventory();
       if(chosenDrop)$("craft").focus();
     },picked?"已选中":worn?"已装备":"选择");
     tile.classList.toggle("marked",!!picked);
   }
   if(!grid.children.length)grid.hidden=true;
   const a=incoming?.item;
   const stats=a?.power?"威力 "+a.power+" · "+a.reach+" m":a?.protect?"减伤 "+a.protect+"%":a?.desc||"";
   const price=incoming?.purchase?" · "+a.price+" 金币":"";
   note.innerHTML=bagHintText(message||(chosenDrop?"将永久丢弃 1 件「"+chosenDrop.name+"」"+(swap?"，换取「"+a.name+"」"+price:"，不返还金币"):
     swap?[stats+price,incoming.chest?"返回可将奖励留在箱中":incoming.prize?"暂存于本机，领取后可继续摇奖":"切回采购可取消交易"].filter(Boolean).join("　"):
     options.length?"选择要丢弃的物品，再确认。丢弃不会获得金币。":"背包为空"));
   action.textContent=swap?(free?"领取奖励":incoming.purchase?"丢弃并购买":"确认替换"):"确认丢弃";
   action.disabled=needChoice&&!chosenDrop;
   action.onclick=()=>{
     const old=chosenDrop;
     if(needChoice&&!old)return;
     const ok=!swap?l.discard(old):incoming.purchase?l.buy(shop,a,old):l.claim(incoming.chest||incoming.prize,old);
     if(!ok){chosenDrop=null;inventory("物品未变更，请检查库存或余额");return}
     materials.delete(old);
     const fromBox=incoming?.chest;
     if(incoming?.prize){shop.pending=null;pageKind="slots"}
     if(incoming?.purchase)pageKind="store";
     incoming=chosenDrop=null;
     if(fromBox){run.say("已收纳 "+a.name);closeBag();return}
     inventory(swap?"已收纳 "+a.name:"已丢弃 "+old.name);
   };
   return;
 }
 if(casino){
   reels.className="";
   reels.innerHTML='<div class="machine">'+[0,1,2].map(()=>'<div class="window"><div>◆</div></div>').join("")+'</div><strong>三连线即中奖</strong>';
   action.textContent="摇奖　50";action.disabled=l.money<50;
   note.innerHTML=bagHintText(l.used>=l.limit?"背包已满 · 物品奖可暂存在本机":"中奖 90% · 平均返还 60 金币 · 最高 500 · 无保底");
   action.onclick=()=>{
     const result=l.spin(shop);if(!result)return;spinning=true;action.disabled=true;
     $("closeBag").disabled=true;reels.className="";reels.lastChild.textContent="滚动中";
     $("balance").innerHTML=icon("credit")+" "+(l.money-(result.coins||0));
     const icons=["◆","♣","★","♛","7","⬡","✚","◎"];
     reels.querySelectorAll(".window div").forEach((el,j)=>{
       const values=Array.from({length:18+j*5},()=>l.pick(icons));
       values.push(icons[result.symbol<0?(j+1)%8:result.symbol]);
       el.innerHTML=values.map(c=>'<span style="color:'+["#be4216","#11283b","#b15b08","#64337f","#c92a17","#135087","#147366","#134675"][icons.indexOf(c)]+'">'+c+'</span>').join("");
       el.animate([{transform:"translateY(0)"},{transform:"translateY(-"+(values.length-1)*80+"px)"}],
        {duration:1050+440*j,easing:"cubic-bezier(.13,.56,.28,1)",fill:"forwards"});
     });
     setTimeout(()=>{
       spinning=false;action.disabled=l.money<50;$("closeBag").disabled=false;
       $("balance").innerHTML=icon("credit")+" "+l.money;
       reels.lastChild.textContent=result.label;reels.className=result.coins===500?"jackpot":result.symbol>=0?"paid":"";
       if(shop.pending){
         note.innerHTML=bagHintText("奖品已暂存，可替换物品或稍后回来领取");
         action.textContent="领取奖品";action.disabled=false;action.onclick=()=>inventory();
       }
       sound.event(result.symbol>=0?"gate":"miss");if(!action.disabled)action.focus();
     },2010);
   };return;
 }
 if(arms){
   const equip=a=>{l.gear=a;inventory(a?"已装备 "+a.name:"切换至徒手")};
   cell(null,()=>equip(null),l.gear?"装备":"已装备");
   for(const [i,a] of l.weapons.entries()){
     const t=cell(a,()=>equip(a),a===l.gear?"已装备":"装备");
     const check=document.createElement("input");check.type="checkbox";check.checked=materials.has(a);check.disabled=!check.checked&&materials.size>=3;
     check.setAttribute("aria-label","合成材料 "+(i+1));
     check.onchange=()=>{if(check.checked)materials.add(a);else materials.delete(a);inventory()};t.append(check);
   }
   action.disabled=materials.size!==3;action.textContent="合成绳索　"+materials.size+" / 3";
   note.innerHTML=bagHintText(message||(materials.has(l.gear)?"已勾选手持武器，合成将消耗它":"勾选三件武器合成一条 120 m 绳索"));
   action.onclick=()=>{if(l.craft([...materials])){materials.clear();inventory("新绳索已收纳 · G / RT 发射")}};
 }else if(pageKind==="store"){
   for(const a of shop.stock)cell(a,()=>{
     if(l.money<a.price)return inventory("余额不足");
     if(l.used>=l.limit){
       incoming={purchase:true,item:a};pageKind="manage";chosenDrop=null;inventory();return;
     }
     inventory(l.buy(shop,a)?"购入 "+a.name:"未能购买");
   },"购入　"+a.price);
   action.textContent="换一批　"+l.fee(shop);action.disabled=l.money<l.fee(shop);
   action.onclick=()=>{if(l.restock(shop))inventory("已刷新货架")};
   note.innerHTML=bagHintText(message||"每家商店限购一份修复工具");
 }else{
   action.hidden=true;
   if(pageKind==="sell"){
     for(const a of [...l.weapons,...l.equipment])if(l.sellPrice(a))
       cell(a,()=>{l.sell(a);inventory("已售出 "+a.name)},"出售　"+l.sellPrice(a));
     if(l.packs){
       const med=catalog("med"),price=l.sellPrice(med);
       med.desc="剩余 "+l.packs+" 包 · 每次出售一包";
       cell(med,()=>{if(l.sell(med))inventory("已售出 1 包急救包 · +"+price+" 金币")},"出售　"+price);
     }
     note.innerHTML=bagHintText(message||"急救包每包 50 金币 · 购入装备按原价 80% 回收");
   }else{
     for(const a of l.equipment)if((a.kind==="tool")===(pageKind==="tools")){
       const worn=l[a.kind]===a;
       cell(a,()=>{
         if(a.effect==="repair")inventory(l.useRepair(a)?"通道已修复":"请靠近断裂的梯子或楼梯");
         else if(a.effect==="long")inventory("关闭背包，按 G 或 RT 优先发射 180 m 牵引器");
         else{l[a.kind]=worn?null:a;inventory()}
       },a.kind==="tool"?"使用":worn?"卸下":"装备");
     }
     if(pageKind==="tools"){
       if(l.kits)cell(catalog("kit"),()=>{l.kits--;l.ropes++;inventory("已合成 120 m 绳索")},"合成 × "+l.kits);
       if(l.ropes)cell({kind:"rope",name:"牵引绳",desc:"120 m · G / "+padActionGlyph("grapple","inline")},()=>inventory("瞄准建筑表面发射"),"已备 × "+l.ropes);
       if(l.shield)cell(catalog("shield"),()=>inventory("自动抵消下一次激光"),"已激活");
       if(l.packs)cell(catalog("med"),()=>{l.heal();inventory(run.toast)},"使用 × "+l.packs);
     }
   }
 }
 if(!grid.children.length)grid.innerHTML='<p>暂无物品</p>';
 while(grid.children.length<5)grid.append(document.createElement("div"));
}
function wireBag(){
 $("packUse").onclick=()=>{run.life.heal();inventory(run.toast)};
 $("closeBag").onclick=closeBag;
 $("bag").oncancel=e=>{e.preventDefault();closeBag()};
}
let buttonHistory=[],padAxis=0,repeatAt=0;
function padMenus(pad){
 const last=buttonHistory,now=pad?.buttons.map(b=>b?.pressed)||[],press=i=>now[i]&&!last[i];
 buttonHistory=now;
 if(!pad||!document.hasFocus())return;
 if(now.some(Boolean)||pad.axes.some(x=>Math.abs(x)>.25)){
   if(!padMode){padMode=true;if($("bag").open)updateBagClose()}
 }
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
   if(press(1)){$("settingsOverlay").close();return}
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
 if(press(2)&&!info.open&&!bag.open){openModes();return}
 // Y starts / retries from any non-play menu state.
 if(press(3)&&!info.open&&!bag.open){start(false,true);return}
 if(press(1)||press(9)){
   if(info.open)info.close();else if(bag.open)closeBag();
   else if(press(1)&&state==="pause"){if(restartArmed)disarmRestart();else start(false,true)}
   return;
 }
 if(bag.open&&spinning)return;
 if(bag.open&&(press(4)||press(5))){
   const list=[...$("tabs").children],i=list.indexOf($("tabs").querySelector(".chosen"));
   list[(i+(press(4)?-1:1)+list.length)%list.length].click();return;
 }
 if(info.open&&Math.abs(pad.axes[3])>.2)info.scrollTop+=pad.axes[3]*13;
 const controls=()=>[...modal.querySelectorAll("button:enabled,input:enabled,select:enabled")].filter(a=>a.getClientRects().length);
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
   if(bag.open&&i>=0&&document.activeElement!==$("craft"))controls()[Math.min(i,controls().length-1)]?.focus();
 }else if(move){
   if(Math.abs(axis)===2&&el&&(el.matches("select,input[type=number],input[type=range]"))){
     if(el.tagName==="SELECT")el.selectedIndex=clamp(el.selectedIndex+Math.sign(axis),0,el.length-1);
     else if(axis>0)el.stepUp();else el.stepDown();
     for(const type of ["input","change"])el.dispatchEvent(new Event(type));
   }else list[i<0?0:(i+list.length+Math.sign(axis))%list.length]?.focus();
 }
}
