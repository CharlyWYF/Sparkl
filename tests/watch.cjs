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

 await page.waitForTimeout(1100);await snap("watch");
 console.log(await page.evaluate(()=>[run.watch?.intro,run.time,world.marina.cabins.length]));
 await page.waitForFunction(()=>run.watch?.intro===0,null,{timeout:9000});
 await snap("watch-play");
 for(let j=0;j<3;j++){
   await page.evaluate(j=>{const a=run.watch;Object.assign(run.p,{x:a.b.x+5,z:a.b.z+5.36,yaw:Math.atan2((a.order[j]-2)*1.28,1.94)})},j);
   await page.mouse.click(600,337);await page.waitForTimeout(150);
   assert.equal(await page.evaluate(()=>run.watch.progress),j+1);
 }
 await page.evaluate(()=>{const a=run.watch;Object.assign(run.p,{x:a.b.x+7.75,z:a.b.z+6})});
 await page.mouse.click(600,337);await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>run.life.gear?.name),"匕首");
 await page.evaluate(()=>{
   const boat=world.marina.boats.find(o=>o.z===run.watch.b.z+6.5);
   Object.assign(run.p,{x:boat.exit,y:run.watch.b.y,z:boat.z-3,yaw:0,pitch:-.24,ground:true});
 });
 await page.waitForTimeout(350);await snap("gangway");
 await page.evaluate(()=>{
   const b=run.watch.b;
   Object.assign(run.p,{x:b.x-28,y:39,z:b.z+42,yaw:.55,pitch:-.68,ground:false});run.flying=true;
 });
 await page.waitForTimeout(400);await snap("berth");
 assert.equal(errors,0);console.log("watch passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
