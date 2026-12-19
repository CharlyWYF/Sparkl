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
 await page.evaluate(()=>{
   run.reset(null,"escape");run.time=60;run.life.developerKit();
   const a=busesAt(world,60,TIME,new Set())[0];
   Object.assign(run.p,{x:a.x,y:a.y-22,z:a.z+9,yaw:0,pitch:1.14,ground:false});
 });
 await page.waitForFunction(()=>run.life.aim?.bus===0,null,{timeout:2000});
 await page.keyboard.press("g");
 await page.waitForFunction(()=>run.mode?.hold,null,{timeout:3000});
 await snap("airbus");await page.keyboard.down("z");await page.waitForTimeout(480);await page.keyboard.up("z");
 assert(await page.evaluate(()=>run.mode.length<9&&run.mode.a.bus===0));
 await page.keyboard.down("m");await page.waitForTimeout(300);await snap("transit-map");await page.keyboard.up("m");
 await page.keyboard.press("g");assert(await page.evaluate(()=>!run.mode&&run.usedBuses.has(0)));
 await page.evaluate(()=>{
   run.reset(null,"flight");
   const t=world.streets.trees.filter(t=>t.street);
   const car=world.streets.parking.find(a=>t.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<12)&&Math.abs(a.z)<120);
   const yaw=car.angle;Object.assign(run.p,{x:car.x+Math.cos(yaw)*6+Math.sin(yaw)*4,z:car.z+Math.sin(yaw)*6-Math.cos(yaw)*4,y:1,pitch:-.21,yaw:Math.atan2(-Math.cos(yaw)*6-Math.sin(yaw)*4,Math.sin(yaw)*6-Math.cos(yaw)*4)});
 });
 await page.waitForTimeout(400);await snap("curb");
 assert.equal(errors,0);console.log("Moving hook, keyboard reel, map and curb passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
