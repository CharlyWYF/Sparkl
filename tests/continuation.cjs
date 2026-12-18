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
 const assert=require("node:assert/strict");
 const brands=await page.evaluate(()=>{
   const owners=world.buildings.filter(b=>b.owner);
   const screens=[];
   scene.traverse(o=>{if(o.userData.companyScreen)screens.push(o)});
   return [owners.length,new Set(owners.map(b=>b.owner.name)).size,screens.length,owners.filter(b=>b.leases.some(t=>t!==b.owner)).length];
 });
 console.log("companies, names, primary displays, multi-tenant",brands);
 assert.equal(brands[0],brands[1]);
 await page.evaluate(()=>{
   window.testPad={connected:true,mapping:"standard",axes:[0,0,0,0],buttons:[]};
   Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[window.testPad]});
 });
 await page.waitForFunction(()=>document.querySelector("#padStatus").textContent.includes("已连接"));
 await page.evaluate(()=>window.testPad.buttons[9]={pressed:true});
 await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>window.testPad.buttons=[,,,,,,,,{pressed:true}]);
 await page.waitForFunction(()=>!document.querySelector("#map").hidden);
 await page.evaluate(()=>window.testPad.buttons[9]={pressed:true});
 await page.waitForFunction(()=>state==="pause");
 await page.evaluate(()=>{delete navigator.getGamepads;delete window.testPad});
 await page.waitForFunction(()=>document.querySelector("#padStatus").textContent.includes("未连接"));
 console.log("Gamepad start, map, pause and disconnect passed");
 await page.click("#go");
 await page.waitForFunction(()=>state==="play");
 await page.evaluate(()=>{
   run.time=TIME-5;run.water=seaAt(run.time/TIME,world.target);
   Object.assign(run.p,{x:12,y:world.target,z:0,ground:true,yaw:Math.PI/2,vx:0,vz:0,vy:0});
   run.press("KeyW");run.press("ShiftLeft");
   world.at(0,0).doors[0].open=true;
 });
 await page.waitForFunction(()=>run.p.x>12.55);await page.evaluate(()=>run.press("Space"));
 await page.waitForFunction(()=>state==="win");await snap("escape");
 const before=await page.evaluate(()=>[run.water,run.time,run.p.x]);
 await page.click("#go");
 await page.waitForTimeout(2050);
 const after=await page.evaluate(()=>[run.water,run.time,run.p.x,run.overtime,state,world.at(0,0).doors[0].open]);
 console.log("continued",before,after);
 assert(after[0]>before[0]&&after[1]>before[1]&&Math.abs(after[2]-12.4)<.1&&after[3]&&after[4]==='play'&&after[5]);
 await page.reload();await page.waitForFunction(()=>$('loading').hidden);
 await page.click('[data-mode="free"]');await page.click("#prev");await page.click("#go");
 await page.waitForTimeout(300);
 console.log("tour spawn",await page.evaluate(()=>[state,run.rule,view,run.p.y]));
 await page.keyboard.down("w");await page.waitForTimeout(850);await page.keyboard.up("w");await page.keyboard.press("e");await page.waitForTimeout(290);
 await snap("hang");
 console.log("grip",await page.evaluate(()=>[run.mode?.type,run.p.y]));
 assert.equal(await page.evaluate(()=>run.mode?.type),"hang");
 await page.keyboard.press("Space");await page.waitForTimeout(740);
 assert.equal(await page.evaluate(()=>run.mode),null);
 await page.reload();await page.waitForFunction(()=>$('loading').hidden);
 await page.click('[data-mode="flight"]');await snap('flight-menu');await page.click('#go');
 await page.waitForTimeout(600);await snap("flight");
 const pos=()=>page.evaluate(()=>[run.p.y,run.flying,run.flySpeed,run.rule,state]);
 const start=await pos();assert.equal(start[3],"flight");
 await page.keyboard.down("Space");await page.waitForTimeout(800);await page.keyboard.up("Space");
 const high=await pos();assert(high[0]>start[0]+4);
 await page.mouse.wheel(0,-110);await page.keyboard.down("c");await page.waitForTimeout(450);await page.keyboard.up("c");
 const low=await pos();assert(low[0]<high[0]&&low[2]>start[2]);
 await page.keyboard.press('v');assert(!(await pos())[1]);
 await page.keyboard.press('v');assert((await pos())[1]);
 console.log("Flight",start,high,low);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
