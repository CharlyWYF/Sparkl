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

 await page.click("#go");await page.waitForFunction(()=>state==="play");


 const pose=async(x,y,z,yaw,pitch,name)=>{
   await page.evaluate(([x,y,z,yaw,pitch])=>{run.reset(world.at(0,0),"free");run.life.random=()=>1;Object.assign(run.p,{x,y,z,yaw,pitch,ground:true})},[x,y,z,yaw,pitch]);
   await page.waitForTimeout(450);await snap(name);
 };
 await pose(0,196,-1,Math.PI,-.04,"shopfront");
 await page.evaluate(()=>{
   const l=run.life;l.shield=9;l.limit=l.used;
   l.room.loot=[{x:0,y:196,z:1.05,kind:"chest",reward:catalog("shield")}];
 });
 await page.waitForFunction(()=>run.near?.type==="chest",null,{timeout:4000});
 await page.mouse.click(600,337);
 await page.waitForFunction(()=>run.life.shield===20&&run.life.room.loot[0].taken,null,{timeout:4000});
 await pose(0,196,-1,Math.PI,-.04,"market");
 await page.evaluate(()=>{Object.assign(run.p,{x:-3,z:2.72,yaw:Math.PI})});
 await page.waitForTimeout(300);
 console.log(await page.evaluate(()=>[run.near?.type,!!document.pointerLockElement,run.life.room?.shop?.z]));
 await page.mouse.click(600,337);await page.waitForTimeout(550);
 assert(await page.evaluate(()=>$("bag").open));await page.keyboard.press("Escape");
 await page.waitForFunction(()=>state==="play",null,{timeout:4000});
 await pose(124.8,12,153,0,-.24,"walkway");
 await page.evaluate(()=>{run.flying=true;Object.assign(run.p,{x:107,y:101,z:257,yaw:0,pitch:-.88})});
 await page.waitForTimeout(500);await snap("grounds");
 assert.equal(errors,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});