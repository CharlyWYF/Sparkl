// Optional browser smoke test. Install playwright-core and set CHROME_PATH to a local Chromium executable.
const {chromium}=require(require("fs").existsSync("tests/mouse-tools/package")? "./mouse-tools/package":"playwright-core");
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1200,height:675}});
 page.on("console",m=>console.log(m.type(),m.text().slice(0,1800)));
 page.on("pageerror",e=>console.log("ERROR",e.stack));
 let errors=0;page.on("console",m=>{if(m.type()==="error")errors++});
 await page.goto(pathToFileURL((process.env.GAME_DIR||process.cwd())+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById("loading").hidden,null,{timeout:60000});
 const snap=async name=>page.screenshot({path:"tests/"+name+".jpg",type:"jpeg",quality:91,timeout:60000});
 console.log(await page.evaluate(()=>{const gl=renderer.getContext();return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}));
 await page.evaluate(()=>{$('menu').hidden=true;$('daytime').value='day'});

 for(const [name,...pose] of [
  ["port",-353,115,385,11,62,99],["quay",-120,16,245,-63,9,176],["coast",-568,212,436,36,42,90],["yacht",195,17,305,218,7,243]
 ]){
   await page.evaluate(p=>{views[0].splice(0,6,...p);dirty=true},pose);await page.waitForTimeout(650);await snap(name);
 }
 await page.evaluate(()=>{
   view=views.length-13;selected="free";start(false,true);
 });
 await page.waitForTimeout(600);
 const boat=await page.evaluate(()=>[run.p.x,run.p.y,run.p.z,run.p.ground,state]);
 console.log("Yacht spawn",boat);if(!boat[3]||boat[1]<1||boat[4]!=="play")throw Error("bad spawn");
 await snap("onboard");
 await page.evaluate(()=>{const b=world.ranking.find(b=>b.atria.some(a=>a.route===5));const a=b.atria.find(a=>a.route===5);
 Object.assign(run.p,{x:b.x+5*a.dir,y:a.f*4,z:b.z+2,yaw:Math.PI,pitch:-.12});
 run.life.floor(b,a.f).secure=true;
 });
 await page.waitForTimeout(3000);await snap("pool");
 console.log(await page.evaluate(()=>[state,$("fps").textContent,run.life.hp,world.ranking.slice(0,3).map(b=>[b.x,b.z,b.h])]));
 if(errors)throw Error("WebGL errors: "+errors);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});