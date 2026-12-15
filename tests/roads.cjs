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


 const chart=await page.evaluate(()=>world.streets.chart.toDataURL("image/jpeg",.94));
 require('fs').writeFileSync('tests/road-chart.jpg',Buffer.from(chart.split(',')[1],'base64'));
 for(const [name,...pose] of [
  ["park",-326,94,212,-268,0,120],["road",-287,2.4,83,-253,2,87],
  ["ridge",499,140,-118,445,1,-201],["skyroad",0,625,50,0,0,-10]
 ]){
   await page.evaluate(p=>{views[0].splice(0,6,...p);dirty=true},pose);await page.waitForTimeout(750);await snap(name);
 }
 if(errors)throw Error("WebGL errors: "+errors);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});