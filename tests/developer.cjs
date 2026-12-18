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
 await page.click("#settings");
 await page.check("#developer");await page.check("#invincible");
 const back=async()=>{await page.click("#closeSettings");await page.waitForSelector("#settingsOverlay",{state:"hidden"})};
 await back();await page.click("#go");await page.waitForFunction(()=>state==="play");
 assert.deepEqual(await page.evaluate(()=>{run.life.damage(9,"test");return [run.life.hp,run.life.weapons.length,run.life.equipment.length]}),[100,31,11]);
 await page.keyboard.press("p");await page.waitForFunction(()=>state==="pause");
 await page.click("#settings");await page.uncheck("#invincible");await back();
 await page.click("#go");await page.waitForFunction(()=>state==="play");
 assert.equal(await page.evaluate(()=>{run.life.damage(9,"test");return run.life.hp}),91);
 await page.keyboard.press("b");await page.waitForSelector("#bag[open]");
 assert.equal(await page.locator("#bagList .bRow").filter({hasText:"沙鹰"}).locator("button").count(),1);
 await snap("devpack");await page.keyboard.press("b");await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>{
   const a=world.districts3d.grips.find(a=>a.kind==="bar");
   run.life.gear=run.life.weapons[0];
   Object.assign(run.p,{x:a.x,y:a.y-2.01,z:a.z,yaw:Math.PI/2,pitch:1.19,ground:false});
   run.mode={type:"swing",a,attach:1,start:{...run.p},omega:0,angle:0,direction:1};
 });
 await page.waitForTimeout(400);await snap("bar");assert(await page.evaluate(()=>run.mode?.type==="swing"));
 await page.evaluate(()=>{
   const b=world.buildings.find(b=>b.parts.some(o=>o.shelf&&o.visual.length===10));
   const s=b.parts.find(o=>o.shelf&&o.visual.length===10);
   run.reset(b,"free");Object.assign(run.p,{x:s.x,y:s.origin[1],z:s.z-1.8,yaw:Math.PI,pitch:-.52,ground:true});
 });
 await page.waitForTimeout(350);await snap("shelf");
 await page.keyboard.press("f");await page.waitForFunction(()=>debris.pieces.length===10,null,{timeout:3000});
 await page.waitForTimeout(450);await snap("books");
 assert.equal(errors,0);console.log("Developer kit, pause toggle, swing hands and scattered books passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
