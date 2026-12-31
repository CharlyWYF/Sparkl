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


 const history=[];
 for(let i=0;i<2;i++){
   if(i){await page.reload();await page.waitForFunction(()=>$("loading").hidden)}
   await page.click("#go");await page.waitForFunction(()=>state==="play");
   history.push(...await page.evaluate(()=>{
     const seq=[run.watch.b.name];
     for(let k=1;k<4;k++){start(true);seq.push(run.watch.b.name)}
     return seq;
   }));
 }
 console.log(history);
 assert(new Set(history.slice(0,4)).size===4&&new Set(history.slice(4)).size===4&&history[3]!==history[4]);
 await page.evaluate(()=>{
   run.reset(world.at(0,0),"free");run.life.random=()=>1;
   Object.assign(run.p,{x:30,y:0,z:149,yaw:0,ground:true});
 });
 await page.waitForTimeout(350);await snap("idle-hands");
 await page.keyboard.down("Shift");await page.keyboard.down("w");
 for(let i=0;i<3;i++){await page.waitForTimeout(i===0?500:120);await snap("sprint"+i)}
 await page.keyboard.up("w");await page.keyboard.up("Shift");
 await page.evaluate(()=>{run.life.gear={kind:"weapon",name:"匕首",quality:0,power:2,reach:2.4,value:50,colors:[0x263344,0xcdd8dc,0xe85637]}});
 await page.waitForTimeout(400);await snap("knife-hands");
 await page.keyboard.press("r");await page.waitForTimeout(900);await snap("inspect-hands");
 await page.evaluate(()=>{run.inspect=null;run.life.gear=run.life.eagleWeapon()});
 await page.waitForTimeout(450);await snap("gun-hands");
 assert.equal(errors,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});