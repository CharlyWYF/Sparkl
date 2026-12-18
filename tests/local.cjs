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
 await page.fill("#minutes","17");await page.fill("#seconds","23");
 await page.evaluate(()=>showSettingsPage("video"));await page.selectOption("#weather","rain");await page.evaluate(()=>showSettingsPage("audio"));await page.uncheck("#music");
 await page.evaluate(()=>{const s=$("sens");s.value="2.35";s.dispatchEvent(new Event("input"))});
 await page.click("#sfxToggle");await page.click("#closeSettings");
 await page.reload();await page.waitForFunction(()=>$("loading").hidden,null,{timeout:60000});
 assert.deepEqual(await page.evaluate(()=>[roundSeconds(),$("weather").value,$("music").checked,sound.enabled,$("sens").value]),[1043,"rain",false,false,"2.35"]);
 const result=await page.evaluate(()=>{
   const b=world.ranking[0];run.reset(b,"free");run.life.b=b;
   const a={kind:"chest",reward:{coins:10},x:b.x,z:b.z,y:0};
   Object.assign(run.p,{x:b.x+1,z:b.z,y:0});
   const room=run.life.floor(b,0);room.loot=[a];
   run.life.operate({type:"chest",a});props(run,0);
   const root=scene.getObjectByName("supply");
   const first=root.rotation.y;
   run.time+=.95;run.p.x-=2;props(run,0);
   const mid=root.children[1].material.opacity,angle=root.rotation.y,hinge=root.children[0].rotation.x;
   run.time+=.56;props(run,0);
   run.life.damage(14,"守卫脉冲");hud();
   return {first,mid,angle,hinge,gone:!scene.children.some(o=>o.name==="supply"&&o.visible&&o.position.x===a.x&&o.position.y===a.y&&o.position.z===a.z),hit:$("damagePop").textContent,
     fixed:world.buildings.reduce((n,b)=>n+b.separated,0)};
 });
 console.log(result);
 assert.equal(result.first,Math.PI/2);assert.equal(result.first,result.angle);
 assert(result.gone&&result.mid>0&&result.mid<1&&result.hinge< -1.9&&result.fixed>0);
 assert.equal(result.hit,"−14　守卫脉冲");assert.equal(errors,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
