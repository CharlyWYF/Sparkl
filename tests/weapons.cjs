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
 const assert=require('node:assert/strict');
 await page.click('#modeOpen');await page.click('[data-mode="free"]');await page.click("#go");
 await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>{
   Object.assign(run.p,{x:-270,y:0,z:120,yaw:0,pitch:.03});run.life.random=()=>1;
   const l=run.life;
   for(let k=0;k<11;k++)l.take(l.normal("weapon",k));
   for(const k of ["frost","drain","arc","pulse"])l.take(l.paint(catalog(k)));
   l.random=()=>.01;l.claim({reward:l.chestWeapon(7)});
   const a=l.weapons.find(a=>a.name==="霜刃");
   a.gradient=true;a.colors=auroras[0];l.random=()=>1;
 });
 const equip=async name=>page.evaluate(name=>{run.life.gear=run.life.weapons.find(a=>a.name===name);run.inspect=null;run.p.hit=0},name);
 assert.equal(await page.evaluate(()=>sound.eagleReady),true);
 assert(await page.evaluate(()=>sound.eagleClips.every(c=>c.buffer.duration>c.offset+.15&&c.offset<.12)));
 await equip("沙鹰");await page.waitForTimeout(400);await page.keyboard.press("r");
 await page.waitForTimeout(1320);await snap("eagle");
 await page.keyboard.press("f");
 await page.waitForFunction(()=>!!run.life.shot&&!run.inspect&&sound.shotIndex===1,null,{timeout:3000});
 await page.waitForTimeout(420);await snap("eagle-aim");
 await page.keyboard.press("b");await page.waitForSelector("#bag[open]");await snap("collection");
 await page.keyboard.press("b");await page.waitForFunction(()=>state==="play");
 await equip("霜刃");await page.waitForTimeout(450);
 await page.keyboard.press("r");await page.waitForFunction(()=>!!run.inspect);
 await page.waitForTimeout(640);await snap("frost");
 await page.waitForTimeout(1010);await snap("reverse");
 await page.mouse.down();await page.waitForTimeout(76);await snap("edge-trail");await page.mouse.up();
 assert(await page.evaluate(()=>!run.inspect));
 await equip("短刃");await page.waitForTimeout(340);await page.keyboard.press("r");await page.waitForTimeout(630);await snap("steel");
 await page.keyboard.press("r");await page.waitForTimeout(75);assert(await page.evaluate(()=>!run.inspect));
 for(const [name,image] of [["虹吸镰","sickle"],["法槌","gavel"],["教尺","ruler"],["光鞭","whip"]]){
   await equip(name);await page.waitForTimeout(340);await snap(image);
 }
 await page.evaluate(()=>{
   const b=world.ranking[0];
   run.reset(b,"free");const l=run.life;l.gear=l.eagleWeapon();
   Object.assign(run.p,{x:b.x,y:0,z:b.z,yaw:0,pitch:-1,ground:true});
   const wall=world.solid(b.x,1,b.z-2,3,2,.2);
   run.p.pitch=0;l.shoot();window.targetHole=l.holes?.[0];
 });
 await page.waitForTimeout(180);assert(await page.evaluate(()=>!!window.targetHole));
 await snap("impact");
 await page.evaluate(()=>{run.time+=10.1});
 await page.waitForFunction(()=>!run.life.holes?.length);
 await page.evaluate(()=>run.life.developerKit());
 for(const [name,gradient,image] of [["指虎",false,"knuckles"],["拳套",true,"orange"],["教尺",false,"plainrule"],["教尺",true,"prismrule"]]){
   await page.evaluate(([name,gradient])=>{run.inspect=null;run.life.gear=run.life.weapons.find(a=>a.name===name&&!!a.gradient===gradient)},[name,gradient]);
   await page.waitForTimeout(320);await snap(image);
 }
 for(const name of await page.evaluate(()=>[...new Set(run.life.weapons.map(a=>a.name))])){
   await equip(name);await page.keyboard.press("r");await page.waitForTimeout(80);
 }
 await page.evaluate(()=>{run.inspect=null;const buttons=Array.from({length:16},(_,i)=>({pressed:i===padBindings.inspect}));
   run.life.gear=run.life.weapons.find(a=>a.name==="震荡锤");
   Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[{mapping:"standard",connected:true,axes:[0,0,0,0],buttons}]})});
 await page.waitForFunction(()=>run.inspect&&run.life.gear.name==="震荡锤");
 await page.waitForTimeout(640);await snap("hammer");
 await page.waitForFunction(()=>!run.inspect);assert.equal(errors,0);console.log("All weapon models, R / bound controller button, interruption and return passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});