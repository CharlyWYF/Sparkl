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
 shield:"M12 2l9 4v6q-1 6-9 10-8-4-9-10V6ZM9 12l2 2 5-5",
 med:"M3 7h18v14H3ZM9 7V3h6v4m-3 3v8m-4-4h8",
 tool:"M3 8h18v12H3ZM9 8V4h6v4M3 12h18m-9-1v4",
 rope:"M14 4a8 8 0 1 0 6 8V3l-5 4m0 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 18l-4 4",
 bag:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 6h14v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM5 11h14M9 15h6",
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
 ($("bagList").querySelector("button:enabled")||$("closeBag")).focus();sound.update(0,0,false,false);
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
 const l=run.life,shop=trader,list=$("bagList");
 const packBtn=$("packUse"),action=$("craft"),note=$("craftNote");
 if(shop?.pending&&!incoming){incoming={prize:shop.pending,item:shop.pending.reward};chosenDrop=null}
 const item=incoming?.item,swap=!!incoming,free=l.used<l.limit;
 const shopMode=!!shop&&!swap;
 $("bagTitle").textContent=item?(free?"领取奖励":"背包已满 · 选择替换"):shop?(shop.large?"50F 补给站":"30F 补给站"):"背包";
 $("bagCount").textContent=l.infinite?"无限物品":l.used+" / "+(l.developer?"∞":l.limit)+" 格";
 $("balance").innerHTML=icon("credit")+" "+l.money;
 updateBagClose();
 const acts=[];
 const act=fn=>{acts.push(fn);return acts.length-1};
 const tag=a=>a?.eagle?'<i class="eagleTag" title="大隐藏">◆</i>':a?.gradient?'<i class="prismTag" title="渐变"></i>':"";
 const stats=a=>a?.power?"威力 "+a.power+" · "+a.reach+" m":a?.protect?"减伤 "+a.protect+"%":a?.desc||"";
 const glyph=a=>!a?"fist":a.power?weaponGlyph(a):a.kind;
 const btn=(text,fn,kind="",off=false)=>l.infinite&&/^(丢弃|出售)/.test(text)?"":'<button type="button" class="'+kind+'" data-a="'+act(fn)+'"'+(off?" disabled":"")+'>'+text+'</button>';
 const row=({ico,name,meta="",actions=""})=>'<div class="bRow"><span class="bIco">'+ico+'</span><span class="bMain"><b>'+name+'</b>'+(meta?'<small>'+meta+'</small>':'')+'</span><span class="bActs">'+actions+'</span></div>';
 const sec=(title,rows,extra="")=>'<section class="bSec"><h3>'+title+extra+'</h3><div class="bRows">'+(rows.length?rows.join(""):'<p class="bEmpty">暂无</p>')+'</div></section>';
 const bind=()=>{
   list.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{if(spinning)return;acts[+b.dataset.a]?.()});
   list.querySelectorAll("input[data-c]").forEach(c=>c.onchange=()=>{const a=l.weapons[+c.dataset.c];if(!a)return;if(c.checked)materials.add(a);else materials.delete(a);inventory()});
 };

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
   let html='<div class="bBanner"><span class="bIco">'+icon(glyph(item))+'</span><span class="bMain"><b>'+item.name+'</b><small>'+[stats(item),incoming.purchase?item.price+" 金币":""].filter(Boolean).join(" · ")+'</small></span>'+(incoming.purchase?btn("取消",()=>{incoming=null;chosenDrop=null;inventory()}):"")+'</div>';
   if(need){
     const options=[...l.weapons.filter(a=>!a.eagle),...l.equipment];
     for(const [kind,count,name] of [["med",l.packs,"急救包"],["shield",+l.shield,"能量护盾"],["rope",l.ropes,"牵引绳"],["kit",l.kits,"牵引组件"]])
       if(count)options.push({kind,name,desc:"持有 "+count+" · 每次一件",stack:true});
     html+=sec("选择一件物品替换",options.map(o=>row({
       ico:icon(glyph(o)),name:o.name,meta:stats(o),
       actions:btn(incoming.purchase?"替换购入":"替换",()=>takeIncoming(o),"pri")
     })));
   }else html+='<p class="bEmpty">背包有空位，可直接领取。</p>';
   list.className="swapMode";list.innerHTML=html;bind();
   packBtn.hidden=true;
   action.hidden=false;action.disabled=need||(incoming.purchase&&l.money<item.price);
   action.textContent=incoming.purchase?(need?"请选择替换物品":"确认购买"):"领取奖励";
   action.onclick=()=>{if(need)return;takeIncoming()};
   note.innerHTML=bagHintText(message||(need?"选择一件要替换的物品，或关闭并保留原物品":incoming.purchase?"确认后扣除金币并收入背包":"确认后收入背包"));
   return;
 }

 if(shopMode){
   let html="";
   const stockRows=shop.stock.map(a=>row({
     ico:icon(glyph(a)),name:a.name+tag(a),meta:stats(a),
     actions:btn("购买 · "+a.price,()=>{
       if(l.money<a.price)return inventory("余额不足");
       if(l.used>=l.limit){incoming={purchase:true,item:a};chosenDrop=null;inventory();return}
       inventory(l.buy(shop,a)?"已购入 "+a.name:"未能购买");
     },"pri",l.money<a.price)
   }));
   html+=sec("货架",stockRows,btn("换一批 · "+l.fee(shop),()=>{if(l.restock(shop))inventory("已刷新货架")},"",l.money<l.fee(shop)));
   const startSpin=()=>{
     if(spinning)return;
     const reels=$("reels");if(!reels)return;
     const result=l.spin(shop);
     if(!result)return inventory("金币不足或奖品待领取");
     spinning=true;
     reels.querySelector(".lever i").animate([{transform:"rotateX(-22deg)"},{transform:"rotateX(-155deg)",offset:.42},{transform:"rotateX(-22deg)"}],650);
     list.querySelectorAll("button").forEach(b=>b.disabled=true);$("closeBag").disabled=true;
     reels.className="";reels.lastChild.textContent="滚动中";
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
       spinning=false;$("closeBag").disabled=false;
       $("balance").innerHTML=icon("credit")+" "+l.money;
       sound.event(result.symbol>=0?"gate":"miss");
       inventory(shop.pending?"摇中 "+result.label+" · 请领取或替换":result.label);
     },2010);
   };
   html+='<section class="bSec"><h3>摇奖'+btn("摇奖 · 50",()=>startSpin(),"pri",l.money<50)+'</h3><div class="bRows bReels"><div id="reels"></div></div></section>';
   const mine=[];
   for(const a of [...l.weapons,...l.equipment])if(l.sellPrice(a))mine.push(row({
     ico:icon(glyph(a)),name:a.name+tag(a),meta:stats(a),
     actions:btn("出售 · "+l.sellPrice(a),()=>{l.sell(a);materials.clear();inventory("已售出 "+a.name)},"pri")+btn("丢弃",()=>{l.discard(a);materials.clear();inventory("已丢弃 "+a.name)},"danger")
   }));
   if(l.packs){
     const med=catalog("med"),price=l.sellPrice(med);
     mine.push(row({ico:icon("med"),name:"急救包"+(l.infinite?"":" × "+l.packs),meta:"每包回收 "+price+" 金币",
       actions:btn("出售 · "+price,()=>{if(l.sell(med))inventory("已售出 1 包急救包")},"pri")+btn("丢弃 1",()=>{l.discard(med);inventory("已丢弃 1 包急救包")},"danger")}));
   }
   html+=sec("我的物品",mine);
   list.className="shopMode";list.innerHTML=html;
   const reels=$("reels");
   if(reels){reels.className="";reels.innerHTML='<div class="machine">'+[0,1,2].map(()=>'<div class="window"><div>◆</div></div>').join("")+'<button type="button" class="lever" aria-label="拉杆摇奖"><i></i></button></div><strong>三连线即中奖</strong>';reels.querySelector(".lever").onclick=startSpin}
   bind();
   packBtn.hidden=true;action.hidden=true;
   note.innerHTML=bagHintText(message||"选购或出售物品 · 摇奖 50 金币一次，三连线中奖 · 平均返还 60 金币");
   return;
 }

 const weapons=[row({ico:icon("fist"),name:"徒手",meta:"赤手空拳",
   actions:btn(l.gear?"装备":"已装备",()=>{l.gear=null;inventory("切换至徒手")},"pri",!l.gear)})];
 for(const [i,a] of l.weapons.entries()){
   const sel=materials.has(a);
   const check=a.eagle||l.infinite?"":'<label class="bCheck" title="合成绳索材料"><input type="checkbox" data-c="'+i+'"'+(sel?" checked":"")+((!sel&&materials.size>=3)?" disabled":"")+'>材料</label>';
   weapons.push(row({ico:icon(weaponGlyph(a)),name:a.name+tag(a),meta:stats(a)+(a.eagle?" · ∞ · 绑定":"")+(a===l.gear?" · 手持":""),
     actions:check+btn(a===l.gear?"已装备":"装备",()=>{if(a===l.gear)return;l.gear=a;inventory("已装备 "+a.name)},"pri",a===l.gear)+(a.eagle?"":btn("丢弃",()=>{l.discard(a);materials.delete(a);inventory("已丢弃 "+a.name)},"danger"))}));
 }
 const gearRows=l.equipment.map(a=>{
   const worn=l[a.kind]===a;
   const ico=a.kind==="armor"?"armor":a.kind==="boots"?"boots":"tool";
   let text="装备",fn;
   if(a.kind==="tool"&&a.effect==="repair"){text="使用";fn=()=>inventory(l.useRepair(a)?"通道已修复":"请靠近断裂的梯子或楼梯")}
   else if(a.kind==="tool"&&a.effect==="long"){text="说明";fn=()=>inventory("关闭背包，按 G 发射 120 m 牵引器")}
   else{text=worn?"卸下":"装备";fn=()=>{l[a.kind]=worn?null:a;inventory()}}
   return row({ico:icon(ico),name:a.name+tag(a),meta:stats(a)+(worn?" · 已装备":""),
     actions:btn(text,fn,worn?"":"pri")+btn("丢弃",()=>{l.discard(a);inventory("已丢弃 "+a.name)},"danger")});
 });
 const items=[];
 if(l.packs)items.push(row({ico:icon("med"),name:"急救包"+(l.infinite?"":" × "+l.packs),meta:"恢复 50 HP",
   actions:btn("使用",()=>{l.heal();inventory(run.toast)},"pri",l.hp>=100)+btn("丢弃 1",()=>{l.discard({kind:"med"});inventory("已丢弃 1 包急救包")},"danger")}));
 if(l.shield)items.push(row({ico:icon("shield"),name:"能量护盾",meta:"抵挡下一次激光 · 不叠加",
   actions:btn("已激活",()=>{},"pri",true)+btn("丢弃",()=>{l.discard({kind:"shield"});inventory("已丢弃能量护盾")},"danger")}));
 if(l.ropes)items.push(row({ico:icon("rope"),name:"牵引绳"+(l.infinite?"":" × "+l.ropes),meta:"80 m · 按 G 发射",
   actions:btn("丢弃 1",()=>{l.discard({kind:"rope"});inventory("已丢弃 1 条牵引绳")},"danger")}));
 if(l.kits)items.push(row({ico:icon("tool"),name:"牵引组件"+(l.infinite?"":" × "+l.kits),meta:"含三件材料 · 可合成 80 m 绳索",
   actions:btn("合成",()=>{if(!l.infinite){l.kits--;l.ropes++}inventory("已合成 80 m 绳索")},"pri")+btn("丢弃 1",()=>{l.discard({kind:"kit"});inventory("已丢弃 1 个牵引组件")},"danger")}));
 list.className="bagMode";list.innerHTML=sec("手持",weapons)+sec("防具与工具",gearRows)+sec("消耗品",items);
 bind();
 packBtn.hidden=!l.packs;packBtn.disabled=!l.packs||l.hp>=100;packBtn.innerHTML=icon("med")+" 急救包"+(l.infinite?"":" × "+l.packs)+"　+50";
 action.hidden=l.infinite;action.disabled=materials.size!==3;action.textContent="合成绳索 "+materials.size+" / 3";
 action.onclick=()=>{if(l.craft([...materials])){materials.clear();inventory("新绳索已收纳 · 按 G 发射")}};
 note.innerHTML=bagHintText(message||(l.infinite?"无限物品 · 使用不消耗，关闭无限物品后可丢弃或出售":materials.has(l.gear)?"已勾选手持武器，合成将消耗它":"勾选三件武器合成一条 80 m 牵引绳"));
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
 if(panel.open){devPad(press);return}
 if(!infoOpen()&&now[padBindings.map]&&press(padBindings.inspect)){openDeveloper();return}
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
