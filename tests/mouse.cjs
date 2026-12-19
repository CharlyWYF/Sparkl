const assert=require('node:assert/strict'),fs=require('fs');
const chromium=(fs.existsSync("tests/mouse-tools/package")?require("./mouse-tools/package"):require("playwright-core")).chromium;
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,ignoreDefaultArgs:['--use-angle=swiftshader-webgl'],args:['--enable-gpu','--use-angle=d3d11']});
 try {
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
 await page.waitForFunction(()=>document.getElementById('loading').hidden);
 if(process.argv[2]==='views'){
   for(let i=0;i<5;i++){
     await page.evaluate(i=>{view=i;dirty=true},i);
     await page.waitForTimeout(240);
     await page.screenshot({path:"tests/"+["skyline","museum","arena","station","galleria"][i]+".jpg",type:"jpeg",quality:88});
   }
 }
 await page.click("#go");
 await page.waitForTimeout(400);
 const result=await page.evaluate(async()=>{
  const locked=document.pointerLockElement===canvas;
  const send=(x,y)=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:x,movementY:y}));
  if(!locked)throw new Error("pointer lock unavailable");
  const baseline=[run.p.yaw,run.p.pitch];
  send(7,2);send(1024,-684);send(5,3);
  await new Promise(requestAnimationFrame);
  const after=[run.p.yaw-baseline[0],run.p.pitch-baseline[1]];
  send(150,0);send(175,0);
  await new Promise(requestAnimationFrame);
  const flick=run.p.yaw-after[0]-baseline[0];
  send(-700,660);stop("pause");
  return {after,flick,locked};
 });
 console.log('relative motion',result);
 assert(Math.abs(result.after[0]-.024)<1e-6&&Math.abs(result.after[1]+.01)<1e-6);
 assert(Math.abs(result.flick-.65)<1e-6);
 const before=await page.evaluate(()=>[run.p.yaw,run.p.pitch]);
 await page.click('#go');await page.waitForTimeout(350);
 assert.deepEqual(await page.evaluate(()=>[run.p.yaw,run.p.pitch]),before);
 await page.keyboard.press("Escape");
 await page.waitForFunction(()=>state==="pause"&&!document.pointerLockElement);
 // Reproduce browsers that reject Esc as a fresh engagement gesture.
 await page.evaluate(()=>{
   const request=canvas.requestPointerLock.bind(canvas);
   canvas.requestPointerLock=(options)=>window.allowMouseCapture?request(options):
     Promise.reject(new DOMException("A click is needed","NotAllowedError"));
   $("captureHint").addEventListener("click",()=>{window.allowMouseCapture=true},{capture:true,once:true});
 });
 await page.keyboard.press("Escape");
 await page.waitForFunction(()=>state==="play"&&!$("captureHint").hidden&&!document.pointerLockElement);
 await page.click("#captureHint");
 await page.waitForFunction(()=>state==="play"&&document.pointerLockElement===canvas&&$("captureHint").hidden);
 await page.keyboard.press("p");await page.waitForTimeout(250);
 await page.evaluate(()=>{canvas.requestPointerLock=undefined});
 await page.click("#go");
 const drag=await page.evaluate(async()=>{
   const start=run.p.yaw;
   canvas.dispatchEvent(new MouseEvent("mousedown",{clientX:200,clientY:120,button:1}));
   window.dispatchEvent(new MouseEvent("mousemove",{clientX:214,clientY:120,movementX:800}));
   window.dispatchEvent(new MouseEvent("mouseup"));
   await new Promise(requestAnimationFrame);return run.p.yaw-start;
 });
 assert(Math.abs(drag-.028)<1e-6);
 console.log('pause/resume and drag passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
