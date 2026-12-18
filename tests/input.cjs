const fs=require("fs"),assert=require("node:assert/strict");
const {city,Run,PadInput,PAD_ACTIONS,padBindings,setPadBinding,KEY_ACTIONS,keyBindings,keyCode,keyHeld,setKeyBinding,TIME,GOAL,seaAt,ornaments,landscape,arena}=new Function("V",["blocks","identity","plans","city","expedition","runner","details"].map(n=>fs.readFileSync(n+".js","utf8")).join("\n")+"\nreturn {city,Run,PadInput,PAD_ACTIONS,padBindings,setPadBinding,KEY_ACTIONS,keyBindings,keyCode,keyHeld,setKeyBinding,TIME,GOAL,seaAt,ornaments,landscape,arena};")((x,y,z)=>({x,y,z,distanceTo:v=>Math.hypot(v.x-x,v.y-y,v.z-z)}));
const w=city(),r=new Run(w),noop=()=>{};

const step=(seconds)=>{for(let i=0;i<seconds*120;i++)r.step(1/120)};
function push(x,y,z,yaw){
 r.reset(null,"free");r.life.random=()=>1;
 Object.assign(r.p,{x,y,z,yaw});
 r.press("KeyW");step(.8);
 return r.p;
}
for(const yaw of [Math.PI/2,Math.PI/4,Math.PI*.75]){
 const p=push(-1.5,10,-3.8,yaw);
 assert(Math.abs(p.x+.985)<1e-6 && p.y===10,JSON.stringify(p));
}
const upper=push(-5,11.3,-2.9,0);
assert(upper.y>=11.29 && upper.z>-3.5,JSON.stringify(upper));

// Jump into each side of the half landing, including the left turn from
// the first flight. No ceiling, rail or floor slab can become a pull-up.
for(const yaw of [0,.3,-.3,Math.PI/2,-Math.PI/2]){
 for(const key of ["Space","KeyE"]){
   r.reset(null,"free");r.life.random=()=>1;
   Object.assign(r.p,{x:-1.55,y:10,z:-4.7,yaw,ground:true});
   r.press("KeyW");r.press(key);
   for(let i=0;i<80;i++){
     r.step(1/120);assert(!["pull","hang","vault"].includes(r.mode?.type));
     assert(r.p.y<11.95&&r.p.z>=-5.29);
   }
 }
}
const pad=new PadInput();
let toggles=0;
const sample=(axes=[],held=[])=>pad.update(axes&&{axes,buttons:Array.from({length:17},(_,i)=>({pressed:held.includes(i)}))},r,true,.1,(x,y)=>{r.p.yaw+=x;r.p.pitch-=y},()=>toggles++);
r.reset(null,"free");
Object.assign(r.p,{x:0,z:0,y:400,yaw:0,pitch:0});
sample([0,-.56]);step(.5);
assert(Math.abs(r.p.vz+4.8)<.01);
sample([0,-1]);step(.5);
assert(Math.abs(r.p.vz+9.6)<.01);
sample([0,0,.01,-.01],[0,1,2,3,8]);
assert(r.p.yaw>0 && r.p.pitch>0);
assert(r.jump && r.punch && r.use && r.input().KeyC && r.input().KeyM);
sample([],[4]);sample([],[4]);assert(r.flying);
sample([],[9]);sample([],[9]);assert.equal(toggles,1);
r.press("KeyW");sample([1,0],[8]);sample(null);
assert(r.input().KeyW && !r.input().KeyM && !r.input().KeyD);

// Rebinding moves the action to the new button and swaps with any action
// already using it. Pause follows its own rebinding as well.
assert.equal(PAD_ACTIONS.find(a=>a.id==="jump").button,0);
assert(setPadBinding("jump",6));
assert.equal(padBindings.jump,6);
r.reset(null,"free");sample([],[6]);assert(r.jump);
sample(null);
assert(setPadBinding("crouch",6));
assert.deepEqual([padBindings.crouch,padBindings.jump],[6,1]);
assert(setPadBinding("pause",11));
r.reset(null,"free");sample([],[11]);assert.equal(toggles,2);
assert(!setPadBinding("jump",99));

// Keyboard bindings translate physical codes into simulation codes. Old keys
// stop working, a conflicting action swaps its binding, and defaults persist.
assert.equal(keyCode("Space"),"Space");
assert(setKeyBinding("jump","KeyK"));
assert.equal(keyCode("KeyK"),"Space");
assert.equal(keyCode("Space"),null);
assert(setKeyBinding("crouch","KeyK"));
assert.deepEqual([keyBindings.crouch,keyBindings.jump],[["KeyK"],["KeyC"]]);
assert(keyHeld("bag","KeyB")&&keyHeld("pause","Escape"));
r.reset(null,"free");r.press(keyCode("KeyK"));assert(r.input().KeyC);
assert(!setKeyBinding("jump",""));
console.log("Stair walls, switchback, gamepad and keyboard rebinding passed");
