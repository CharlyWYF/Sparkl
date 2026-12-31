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

 for(const route of [9,10,11]){
   await page.evaluate(route=>{
     const b=world.buildings.find(b=>b.atria.some(a=>a.route===route));
     const a=b.atria.find(a=>a.route===route);
     run.reset(b,"free");Object.assign(run.p,{x:b.x,y:a.f*4,z:b.z+.7,yaw:Math.PI,pitch:0,ground:true});
     const room=run.life.floor(b,a.f);room.secure=false;
     room.loot=[{x:b.x+2.5,y:a.f*4,z:b.z+4,kind:"chest",reward:catalog("shield")}];
   },route);
   await page.waitForTimeout(750);await snap("lift"+route);
 }
 assert.equal(errors,0);console.log("Lift plates and motes rendered");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});