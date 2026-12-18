// Optional browser smoke test. Install playwright-core and set CHROME_PATH to a local Chromium executable.
const {chromium}=require(require("fs").existsSync("tests/mouse-tools/package")? "./mouse-tools/package":"playwright-core");
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 page.on("console",m=>console.log(m.type(),m.text().slice(0,1800)));
 page.on("pageerror",e=>console.log("ERROR",e.stack));
 await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById("loading").hidden,null,{timeout:60000});
 const snap=async name=>page.screenshot({path:"tests/"+name+".jpg",type:"jpeg",quality:91,timeout:60000});
 console.log(await page.evaluate(()=>{const gl=renderer.getContext();return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}));
 await snap("menu");
 console.log("MENU ready",await page.evaluate(()=>renderer.info.render));
 if(process.argv[2]==='menu')return;
 if(process.argv[2]==='weather'){
   for(const scene of ['night','morning','dusk','cycle','day']){
     await page.evaluate(s=>{document.querySelector('#daytime').value=s;document.querySelector('#weather').value=s==='night'?'rain':'clear';dirty=true},scene);
     await page.waitForTimeout(330);await snap(scene);
   }
   await page.evaluate(()=>{document.querySelector('#daytime').value="night";document.querySelector('#weather').value="rain";dirty=true});
 }
 await page.click("#settings",{timeout:20000});await page.click("#settingsGuide");await snap("guide");await page.click("#close");
 await page.click("#go",{timeout:20000});await page.waitForTimeout(700);await snap("game");
 console.log("GAME",await page.evaluate(()=>[state,run.p,renderer.info.render]));
 await page.evaluate(()=>{run.reset(world.at(0,1));Object.assign(run.p,{x:-6.1,z:32,y:4,yaw:1.95,pitch:-.12});document.querySelector("#daytime").value="day"});
 await page.waitForTimeout(420);await snap("office");
 await page.evaluate(()=>{run.reset();document.querySelector("#daytime").value="night"});
 await page.keyboard.down("w");await page.waitForTimeout(1500);await page.keyboard.up("w");
 await page.keyboard.press("e");await page.waitForTimeout(6000);
 console.log("performance",await page.evaluate(()=>[document.querySelector("#fps").innerText,scale,run.time,renderer.info.render]));
 await page.keyboard.press("p");await page.waitForTimeout(700);console.log("pause",await page.evaluate(()=>[state,run.time,run.p]));await snap("pause");
 await page.click('[data-mode=relay]');await page.click('#go');await page.waitForTimeout(400);await snap('relay');
 console.log('relay',await page.evaluate(()=>[run.rule,run.gates.length]));
 await page.keyboard.press('p');await page.click('[data-mode=free]');await page.click('#go');
 await page.waitForTimeout(400);console.log('free',await page.evaluate(()=>[run.rule,run.water]));
 await page.keyboard.press('p');await page.click('[data-mode=escape]');
 await page.click('#go');await page.evaluate(()=>{run.time=218;run.p.x=-18;run.p.z=47;run.p.y=81;run.p.pitch=-.37;run.p.yaw=.3});
 await page.waitForTimeout(900);await snap('water');
 await page.evaluate(()=>{run.reset();run.time=245;Object.assign(run.p,{x:-32,z:8,y:world.at(-1,0).h,yaw:2.6,pitch:-.52});});
 await page.waitForTimeout(5000);
 console.log("water view",await page.evaluate(()=>[document.querySelector("#fps").innerText,scale,run.time,renderer.info.render]));await snap("roof");
 await page.keyboard.down('m');await snap("map");await page.keyboard.up('m');
 await page.evaluate(()=>{run.reset();Object.assign(run.p,{x:-19,z:38,y:0,yaw:.2});run.press('KeyW');run.press('ShiftLeft')});
 await page.waitForTimeout(430);await snap('sprint');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
