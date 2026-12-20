// Optional browser smoke test. Install playwright-core and set CHROME_PATH to a local Chromium executable.
const {chromium}=require(require("fs").existsSync("tests/mouse-tools/package")? "./mouse-tools/package":"playwright-core");
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1200,height:675}});
 page.on("console",m=>console.log(m.type(),m.text().slice(0,1800)));
 page.on("pageerror",e=>console.log("ERROR",e.stack));
 await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById("loading").hidden,null,{timeout:60000});
 const snap=async name=>page.screenshot({path:"tests/"+name+".jpg",type:"jpeg",quality:91,timeout:60000});
 console.log(await page.evaluate(()=>{const gl=renderer.getContext();return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}));
 await page.evaluate(()=>{$('menu').hidden=true;$('daytime').value='day'});
 const poses={garden:14,breach:13,wings:12,museum:1,gallery:7,atrium:0,stacks:1,frieze:2,plenum:3,pendulum:4};
 for(const [name,k] of Object.entries(poses)){
   await page.evaluate(({name,k})=>{
     view=['museum','gallery'].includes(name)?k:views.length-1-k;
     dirty=true;
   },{name,k});await page.waitForTimeout(510);await snap(name);
 }
 console.log(await page.evaluate(()=>[world.buildings.flatMap(b=>b.plans).filter(p=>p.art?.length===2).length,hallTypes.map((name,i)=>[name,world.buildings.flatMap(b=>b.atria).filter(a=>a.route===i).length])]));
 await page.evaluate(()=>{state="play";run.reset(null,"free");Object.assign(run.p,{x:-99.5,y:8,z:30,yaw:-.23,pitch:.38});sample=performance.now();frames=0});
 await page.waitForTimeout(5300);
 console.log("museum",await page.evaluate(()=>[$("fps").textContent,scale,run.p.y]));await snap("whale");
 for(const id of [1,3,5]){
   await page.evaluate(i=>{const a=world.districts3d.museum.works.find(o=>o.id===i);Object.assign(run.p,{x:a.x,y:8,z:a.z+3.25,yaw:0,pitch:-.1})},id);
   await page.waitForTimeout(140);await page.keyboard.press("e");await page.waitForTimeout(130);
 }
 if(await page.evaluate(()=>world.districts3d.museum.progress)!==3)throw Error("Gallery order failed");
 await page.evaluate(()=>{Object.assign(run.p,{x:-108.05,y:8.12,z:16,yaw:0})});
 await page.waitForTimeout(280);await page.keyboard.press("e");await page.waitForTimeout(2800);
 if(await page.evaluate(()=>run.p.y)!==16)throw Error("Lift landing failed");console.log("Gallery and lift passed");
 await page.evaluate(()=>{state="menu";view=1;dirty=true});
 await page.waitForTimeout(450);await snap("resonance");
 await page.evaluate(()=>{views[1].splice(0,6,-99.3,15.42,14,-104,14,-1);dirty=true});
 await page.waitForTimeout(520);await snap("installation");
 await page.evaluate(()=>{views[1].splice(0,6,-99.4,11.85,25,-105,12.6,9);dirty=true});
 await page.waitForTimeout(480);await snap("collection");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
