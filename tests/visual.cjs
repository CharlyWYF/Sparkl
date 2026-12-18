// Optional browser smoke test. Install playwright-core and set CHROME_PATH to a local Chromium executable.
const {chromium}=require(require("fs").existsSync("tests/mouse-tools/package")? "./mouse-tools/package":"playwright-core");
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 page.on("console",m=>console.log(m.type(),m.text().slice(0,1800)));
 page.on("pageerror",e=>{errors++;console.log("ERROR",e.stack)});
 let errors=0;page.on("console",m=>{if(m.type()==="error")errors++});
 await page.goto(pathToFileURL((process.env.GAME_DIR||process.cwd())+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById("loading").hidden,null,{timeout:60000});
 const snap=async name=>page.screenshot({path:"tests/"+name+".jpg",type:"jpeg",quality:91,timeout:60000});
 console.log(await page.evaluate(()=>{const gl=renderer.getContext();return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}));
 const assert=require("node:assert/strict");
 const pose=async data=>page.evaluate(({b,f,x,z,yaw,pitch})=>{
   const tower=world.buildings[b];
   run.reset(tower,"free");run.life.random=()=>1;
   Object.assign(run.p,{x:tower.x+x,y:4*f,z:tower.z+z,ground:true,yaw,pitch});
 },data);
 const profile=async label=>{
   const stats=await page.evaluate(async()=>{
     let times=[],start=performance.now(),prev=start;
     while(performance.now()-start<3300){
       await new Promise(requestAnimationFrame);
       const now=performance.now();times.push(now-prev);prev=now;
     }
     times=times.slice(4).sort((a,b)=>a-b);
     return [Math.round(1000*times.length/times.reduce((a,b)=>a+b)),Math.round(times[Math.floor(times.length*.95)]),scale,renderer.getPixelRatio(),debris.pieces.length,run.life.hp];
   });
   console.log(label,stats);
 };
 await page.click("#settings");
 await page.fill("#minutes","0");await page.fill("#seconds","0");await page.keyboard.press("Tab");
 assert.equal(await page.evaluate(()=>roundSeconds()),60);
 await page.fill("#minutes","10");await page.click("#closeSettings");await page.waitForSelector("#settingsOverlay",{state:"hidden"});
 await page.click('#modeOpen');await page.click('[data-mode="free"]');await page.click("#go");await page.waitForFunction(()=>state==="play");
 const data=await page.evaluate(()=>{
   const b=world.ranking[0];
   const [lock,trial]=["lock","trial"].map(k=>[...b.security].find(a=>a[1]===k)[0]);
   const m=world.buildings.find(o=>o.use===2&&o.plans[2]?.art?.length===2&&!o.buildingSite);
   return {lock,trial,b:b.index,m:m.index,live:[...b.service.keys()].find(f=>!b.security.has(f))};
 });
 const {lock,trial,b,m,live}=data;
 await pose({b,f:trial,x:-2.9,z:0,yaw:1.57,pitch:-.22});await page.waitForSelector("#encounter[data-type=trial]");await snap("sprint");
 await pose({b,f:lock,x:0,z:0,yaw:1.6,pitch:-.14});await page.waitForSelector("#encounter[data-type=lock]");await page.waitForTimeout(350);await snap("lock");
 await pose({b,f:live,x:-7.55,z:0,yaw:1.57,pitch:-.46});
 await page.evaluate(()=>{run.life.room=run.life.floor(world.ranking[0],Math.round(run.p.y/4));run.life.room.secure=false});
 await page.waitForTimeout(450);await snap("electrified");await profile("grid");
 await pose({b:m,f:2,x:5.66,z:1.46,yaw:Math.PI,pitch:.04});
 await page.waitForTimeout(450);await snap("partition");
 await page.keyboard.press("f");await page.waitForFunction(()=>debris.pieces.length>0,null,{timeout:5000});
 await page.waitForTimeout(180);await snap("shattered");await profile("glass");
 await page.waitForTimeout(550);assert.equal(await page.evaluate(()=>debris.pieces.length),0);
 await page.evaluate(()=>{run.reset(null,"flight");Object.assign(run.p,{x:-326,y:95,z:212,yaw:.6,pitch:-.4})});
 await profile("harbor");await snap("newbay");
 assert(!errors);console.log("Dispatch UI, performance and debris passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
