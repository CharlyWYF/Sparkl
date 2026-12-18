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
 for(const [coins,t] of [[799,1.4],[800,1.4],[1600,1.4],[2400,3.22],[2400,4.5]]){
   const result=await page.evaluate(({coins,t})=>{
     const b=world.ranking[0];run.reset(b);run.life.developerKit();run.life.money=coins;
     Object.assign(run.p,{x:b.x+12,y:world.target,z:b.z,ground:true});
     run.step(1/120);const a=run.rescue;
     Object.assign(run.p,{x:a.x,y:a.y+.01,z:a.z,ground:false,vy:-3});
     run.step(1/120);
     if(!run.extraction)throw Error("not boarded");
     run.life.money=0;run.extraction=t;run.step=()=>{};
     return [run.rescueTier,a.boardingCoins];
   },{coins,t});
   assert.deepEqual(result,[Math.floor(coins/800),coins]);
   await page.waitForFunction(coins=>$("hud").dataset.evac?.includes(coins+" 金币"),coins,{timeout:12000});await page.waitForTimeout(420);assert.match(await page.locator("#hud").getAttribute("data-evac"),new RegExp(coins+" 金币"));await snap("flight"+coins+"-"+t);
   await page.evaluate(()=>{delete run.step});
 }
 assert.equal(errors,0);console.log("Four flyout tiers rendered");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
