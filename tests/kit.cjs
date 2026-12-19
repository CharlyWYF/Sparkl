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
 await page.click('#modeOpen');await page.click('[data-mode="free"]');await page.click("#go");
 await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>{
   const l=run.life;
   l.weapons=["光刃","法槌","教尺","扳手"].map((name,i)=>({name,power:i%2+2,reach:2.8}));
   l.gear=l.weapons[0];l.hp=45;l.packs=1;l.shield=true;
 });
 await page.keyboard.press("b");
 await page.waitForSelector("#bag[open]");
 await page.locator(".bRow").filter({hasText:"急救包"}).locator("button.pri").click();
 const row=name=>page.locator("#bagList .bDragRow").filter({hasText:name});
 await row("法槌").click();
 for(const name of ["光刃","教尺","扳手"])await row(name).press("x");
 await snap("bag");await page.click("#craftGo");
 assert.deepEqual(await page.evaluate(()=>[run.life.weapons.length,run.life.gear.name,run.life.ropes,run.life.hp]),[1,"法槌",1,95]);
 await page.keyboard.press("b");await page.waitForFunction(()=>state==="play");
 await page.keyboard.down("m");await page.waitForSelector("#map");
 assert(await page.evaluate(()=>getComputedStyle($("vitals")).visibility==="hidden"));
 await snap("north-map");await page.keyboard.up("m");
 await page.evaluate(()=>{
   Object.assign(run.p,{x:0,y:0,z:16,yaw:0,pitch:.44,vx:0,vy:0,vz:0});
 });
 await page.waitForTimeout(350);await snap("vitals");
 await page.keyboard.press("g");await page.waitForTimeout(240);
 console.log(await page.evaluate(()=>[run.mode?.type,run.life.ropes,run.p.x,run.p.y,run.p.z,run.action,run.toast]));
 assert.equal(await page.evaluate(()=>run.mode?.type),"rope");
 await page.keyboard.press("Space");await page.waitForTimeout(100);
 assert.notEqual(await page.evaluate(()=>run.mode?.type),"rope");
 await page.evaluate(()=>{
   window.fakeButtons=Array.from({length:16},()=>({pressed:false}));
   Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[{mapping:"standard",connected:true,buttons:fakeButtons,axes:[0,0,0,0]}]});
   fakeButtons[6].pressed=true;
 });
 await page.waitForFunction(()=>state==="bag");
 await page.evaluate(()=>{fakeButtons[6].pressed=false;fakeButtons[1].pressed=true});
 await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>{delete navigator.getGamepads;delete window.fakeButtons});
 assert(!errors);
 console.log("Backpack, kit, compass and grapple passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});