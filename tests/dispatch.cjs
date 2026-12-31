// Optional browser smoke test. Install playwright-core and set CHROME_PATH to a local Chromium executable.
const {chromium}=require(require("fs").existsSync("tests/mouse-tools/package")? "./mouse-tools/package":"playwright-core");
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1200,height:675}});
 page.on("console",m=>console.log(m.type(),m.text().slice(0,1800)));
 page.on("pageerror",e=>{errors++;console.log("ERROR",e.stack)});
 let errors=0;page.on("console",m=>{if(m.type()==="error")errors++});
 await page.goto(pathToFileURL((process.env.GAME_DIR||process.cwd())+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById("loading").hidden,null,{timeout:60000});
 const snap=async name=>page.screenshot({path:"tests/"+name+".jpg",type:"jpeg",quality:91,timeout:60000});
 console.log(await page.evaluate(()=>{const gl=renderer.getContext();return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}));
 const assert=require("node:assert/strict");
 await snap("dispatch");
 await page.click("#bulletin");await page.waitForSelector("#historyPanel");await page.click("#close");
 // Exercise the same edge-triggered inputs as a standard browser gamepad.
 await page.evaluate(()=>{
   window.padTap=i=>{
     const pad={axes:[0,0,0,0],buttons:Array.from({length:16},(_,n)=>({pressed:n===i}))};
     padMenus(pad);pad.buttons[i].pressed=false;padMenus(pad);
   };
   $("settings").focus();padTap(0);
 });
 await page.waitForSelector("#settingsOverlay[open]");
 await page.evaluate(()=>padTap(5)); // 游戏 → 操作
 // Keyboard rebinding: A starts capture, the next key is saved.
 await page.evaluate(()=>document.querySelector('.bindBtn[data-key="jump"]').focus());
 await page.evaluate(()=>padTap(0));
 await page.keyboard.press("k");
 assert.deepEqual(await page.evaluate(()=>[keyBindings.jump,keyCode("KeyK")]),[["KeyK"],"Space"]);
 await page.evaluate(()=>padTap(0));
 await page.keyboard.press("Space");
 assert.equal(await page.evaluate(()=>keyBindings.jump[0]),"Space");
 // Gamepad rebinding works the same way on its own rows.
 await page.evaluate(()=>document.querySelector('.bindBtn[data-action="jump"]').focus());
 await page.evaluate(()=>{padTap(0);padTap(6)});
 assert.equal(await page.evaluate(()=>padBindings.jump),6);
 await page.evaluate(()=>{padTap(0);padTap(0)});
 assert.equal(await page.evaluate(()=>padBindings.jump),0);
 // RB / LB switch top-level categories; D-pad selects a full-width row.
 await page.evaluate(()=>padTap(5));
 assert.equal(await page.evaluate(()=>$("settingsTabs").querySelector(".chosen").dataset.page),"video");
 await page.evaluate(()=>{padTap(13);padTap(13);padTap(13);padTap(15)});
 assert.equal(await page.evaluate(()=>$("weather").value),"rain");
 await page.evaluate(()=>{padTap(5);padTap(4)});
 assert.equal(await page.evaluate(()=>$("settingsTabs").querySelector(".chosen").dataset.page),"video");
 await page.evaluate(()=>padTap(1));
 await page.waitForSelector("#settingsOverlay",{state:"hidden"});
 await page.click("#go");await page.waitForFunction(()=>state==="play");
 await page.waitForFunction(()=>$("tideClock").textContent.includes("街道进水倒计时"));
 await snap("street-clock");
 await page.evaluate(()=>{run.time=50.1});
 await page.waitForFunction(()=>$("tideClock").classList.contains("urgent"));
 await page.evaluate(()=>{run.time=59.96});
 await page.waitForFunction(()=>run.water>0&&$("tideClock").textContent.includes("开始进水"));
 await page.evaluate(()=>{run.reset(world.at(0,0),"escape")});
 await page.evaluate(()=>{
   Object.assign(run.p,{x:-3,z:3.65,y:196,yaw:Math.PI,ground:true});
   run.life.money=1600;run.life.packs=2;
 });
 await page.waitForFunction(()=>run.near?.type==="store",null,{timeout:6000});
 await page.keyboard.press("e");await page.waitForSelector("#bag[open]");await snap("trader");
 const clock=await page.evaluate(()=>run.time);
 assert.match(await page.locator("#craftNote").innerText(),/平均返还 60 金币/);
 const buy=page.locator("#bagList button").filter({hasText:"购买"}).first();
 await buy.click();assert(await page.evaluate(()=>run.life.money<1600));
 await page.locator("#bagList button").filter({hasText:"换一批"}).click();
 const wallet=await page.evaluate(()=>run.life.money);
 const med=page.locator(".bRow").filter({hasText:"急救包 ×"}).locator("button.pri");
 assert.match(await med.innerText(),/出售 · 50/);
 await med.click();
 assert.deepEqual(await page.evaluate(()=>[run.life.packs,run.life.money]),[1,wallet+50]);
 await med.click();
 assert.deepEqual(await page.evaluate(()=>[run.life.packs,run.life.money]),[0,wallet+100]);
 assert.equal(await med.count(),0);

 await page.click(".lever");await page.waitForTimeout(180);await snap("slots");
 await page.waitForTimeout(2100);await snap("payout");
 assert.equal(clock,await page.evaluate(()=>run.time));
 await page.keyboard.press("b");
 await page.evaluate(()=>{
   const l=run.life;
   l.packs+=l.limit-l.used;
   const room=l.floor(world.at(0,0),41);
   Object.assign(room,{secure:false,live:true,trial:false,loot:[{x:0,y:164,z:-.72,reward:l.normal("weapon",5)}]});
   Object.assign(run.p,{x:0,y:164,z:0,yaw:0,pitch:-.5,ground:true});
 });
 await page.waitForFunction(()=>run.near?.type==="chest");await snap("safe-mat");
 await page.keyboard.press("e");await page.waitForSelector("#bag[open]");
 const count=await page.evaluate(()=>run.life.packs);
 await page.click("#closeBag");await page.waitForFunction(()=>state==="play");
 assert.deepEqual(await page.evaluate(()=>[run.life.packs,!!run.life.room.loot[0].taken]),[count,false]);
 await page.keyboard.press("e");await page.waitForSelector("#bag[open]");
 await snap("swap");await page.locator(".bRow").filter({hasText:"急救包"}).locator("button.pri").click();
 await page.waitForFunction(()=>state==="play");
 assert.deepEqual(await page.evaluate(()=>[run.life.packs,run.life.used,!!run.life.room.loot[0].taken]),[count-1,24,true]);
 await page.keyboard.press("b");await page.locator(".bRow").filter({hasText:"急救包"}).locator("button.danger").click();
 assert.equal(await page.evaluate(()=>run.life.used),23);
 await page.keyboard.press("b");
 await page.evaluate(()=>{run.life.packs=0;for(const k of ["frost","arc","drain","pulse"])run.life.take(catalog(k));run.life.gear=run.life.weapons.at(-2);Object.assign(run.p,{x:12,z:0,y:world.target,yaw:Math.PI/2,pitch:.08,ground:true})});
 await page.waitForTimeout(900);await snap("eastgate");
 console.log("HUD fps",await page.evaluate(()=>$("fps").textContent));
 await page.evaluate(()=>{Object.assign(run.p,{x:12,y:world.target,z:0,yaw:Math.PI/2,pitch:.08,ground:true,vx:0,vy:0,vz:0});run.press("KeyW");run.press("ShiftLeft");});
 await page.waitForFunction(()=>run.p.x>12.5);
 await page.keyboard.press("Space");
 await page.waitForFunction(()=>run.extraction>1,null,{timeout:6000});await snap("depart");
 await page.waitForFunction(()=>state==="win",null,{timeout:16000});await snap("rescued");
 if(errors)throw Error("WebGL errors: "+errors);
 console.log("Menu, trading freeze, reels and extraction passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});