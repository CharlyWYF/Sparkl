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
 for(const [name,...pose] of [
   ['bowl',108,59,69,101,6,9],['pitch',94,2.2,18,104,7,-12],['pool',96,2,73,102,1,65],
   ['stands',119,10,-21,102,8,9],['towers',84,111,93,0,63,-20],
 ]){
  if(name!=='towers'){pose[2]+=154;pose[5]+=154}
  await page.evaluate(p=>{views[0].splice(0,6,...p);dirty=true},pose);await page.waitForTimeout(470);await snap(name)
 }
 const numbers=await page.evaluate(()=>{
   const area=world.buildings.flatMap(b=>b.plans.map((p,i)=>b.wings.filter(a=>a.f===i).reduce((s,a)=>{
     for(let j=0;j<64;j++)s+=a.span/32*a.curve((j+.5)/32-1);
     return s;
   },484)));
   return [area.length, Math.min(...area),Math.max(...area), area.reduce((x,y)=>x+y,0)/area.length,area.filter(x=>x>484).length,world.buildings.filter(b=>!b.wings.length).map(b=>b.index),world.buildings.flatMap(b=>b.doors).length];
 });
 console.log('floor stats', numbers);
 for(const [kind,name] of ['flat','work','gallery','hotel','studio'].entries()){
   await page.evaluate(k=>{
     view=k+5;dirty=true;
   },kind);await page.waitForTimeout(350);await snap(name);
 }
 for(const [k,name] of ['heli','skywalk','orbit','gold','garden','pier'].entries()){
   await page.evaluate(i=>{view=10+i;dirty=true},k);await page.waitForTimeout(370);await snap(name);
 }
 await page.evaluate(()=>{view=views.length-1;dirty=true});
 await page.waitForTimeout(500);await snap("atrium");
 console.log("tenants",await page.evaluate(()=>[world.buildings.filter(b=>b.owner).length,world.buildings.flatMap(b=>b.atria).length,views.length,world.buildings.filter(b=>b.owner?.k===0).map(b=>b.index)]));
 await page.evaluate(()=>{state='play';run.reset(null,'free');Object.assign(run.p,{x:94,z:172,y:.18,pitch:.18,yaw:.31});sample=performance.now();frames=0});
 await page.waitForTimeout(6100);
 console.log("arena",await page.evaluate(()=>[$('fps').textContent,scale,run.p.y,renderer.info.render]));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
