"use strict";
class Sound {
 constructor(){this.enabled=true;this.beat=0;this.next=0}
 start(){
   if(!this.ctx){
     const a=this.ctx=new AudioContext();
     this.master=a.createGain();this.master.gain.value=this.enabled?.32:0;this.master.connect(a.destination);
     this.eagleReady=this.loadEagle(a).catch(()=>false);
     this.noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);
     const d=this.noise.getChannelData(0);
     for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
     const wind=a.createBufferSource();wind.buffer=this.noise;wind.loop=true;
     this.filter=a.createBiquadFilter();this.filter.type="lowpass";this.filter.frequency.value=500;
     this.wg=a.createGain();this.wg.gain.value=.09;wind.connect(this.filter).connect(this.wg).connect(this.master);wind.start();
   }
   this.ctx.resume();
 }
 toggle(){this.enabled=!this.enabled;this.start();this.master.gain.setTargetAtTime(this.enabled?.32:0,this.ctx.currentTime,.04)}
 tone(f,end,duration,amount,type="sine",delay=0){
   const a=this.ctx;if(!a||!this.enabled)return;
   const t=a.currentTime+delay,g=a.createGain(),noise=type==="noise";
   const src=noise?a.createBufferSource():a.createOscillator();
   let node=src;
   if(noise){src.buffer=this.noise;node=a.createBiquadFilter();node.type="bandpass";src.connect(node)}
   else src.type=type;
   node.frequency.setValueAtTime(f,t);node.frequency.exponentialRampToValueAtTime(end,t+duration);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amount,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   node.connect(g).connect(this.master);src.start(t);src.stop(t+duration+.01);
 }
 async loadEagle(ctx){
   const clips=await Promise.all(eagleAudio.map(async encoded=>{
     const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
     const buffer=await ctx.decodeAudioData(bytes.buffer);
     const first=buffer.getChannelData(0).findIndex(v=>Math.abs(v)>.035);
     return {buffer,offset:Math.max(0,first/buffer.sampleRate-.003)};
   }));
   const eq=ctx.createBiquadFilter();
   eq.type="lowshelf";eq.frequency.value=175;eq.gain.value=2.8;
   eq.connect(this.master);
   this.eagleBus=eq;this.eagleClips=clips;this.shotIndex=0;
   return true;
 }
 fireEagle(){
   if(!this.enabled)return;
   const ctx=this.ctx,now=ctx.currentTime;
   const play=(index,delay,volume,rate)=>{
     const {buffer,offset}=this.eagleClips[index];
     const src=ctx.createBufferSource(),gain=ctx.createGain();
     src.buffer=buffer;src.playbackRate.value=rate;
     const end=now+delay+(buffer.duration-offset)/rate;
     gain.gain.setValueAtTime(volume,now+delay);
     gain.gain.setValueAtTime(volume,end-.065);
     gain.gain.linearRampToValueAtTime(0,end);
     src.connect(gain).connect(this.eagleBus);
     src.start(now+delay,offset);
   };
   const index=this.shotIndex++%2;
   play(index,0,index?1.44:1.7,.955+Math.random()*.045);
   play(2,.078,.29,.97+Math.random()*.065);
 }
 event(k){
   if(k==="flyby"){
     for(const delay of [0,.31]){
       this.tone(520,3200,.93,.3,"noise",delay);
       this.tone(1940,95,1.55,.67,"noise",delay+.72);
       this.tone(277,54,1.15,.18,"triangle",delay+.75);
     }
   }else if(k==="rare"){[392,587,784,1175].forEach((f,i)=>this.tone(f,f,.46,.22,"sine",i*.1))}
   else if(k==="eagle"&&this.eagleClips)this.fireEagle();
   else if(k==="eagle"){this.tone(115,32,.32,.88,"triangle");this.tone(5600,230,.26,.98,"noise");this.tone(480,80,.42,.32,"noise",.065)}
   else if(k==="royal"){[523,659,784,1046,1318].forEach((f,i)=>this.tone(f,f*.995,.93,.16,"sine",.42+i*.087))}
   else if(k==="inspect"){
     this.tone(2600,620,.27,.38,"noise");this.tone(1780,1150,.46,.056,"sine",.13);
   }else if(k==="hurt"||k==="shock"){
     this.tone(156,41,.29,.8,"triangle");this.tone(980,190,.14,.58,"noise");
     if(k==="shock")for(let j=0;j<6;j++){
       this.tone(200+j*52,74,.067,.155,"sawtooth",j*.042);
       this.tone(5300,1200,.056,.64,"noise",j*.042);
     }
   }else if(k==="node"||k==="offline"){
     const notes=k==="offline"?[880,660,440,220]:[560,840];
     notes.forEach((f,i)=>this.tone(f,f*.94,.23,.28,"sine",i*.115));
   }else if(k==="surge"){this.tone(270,80,.94,.46,"triangle");this.tone(4200,370,.98,.8,"noise")}
   else if(k==="tick")this.tone(1160,910,.11,.21,"sine");
   else if(k==="impact"){this.tone(135,39,.25,.55,"triangle");this.tone(1720,300,.31,.75,"noise")}
   else if(k==="lever"){this.tone(520,82,.28,.34,"triangle");this.tone(1720,210,.16,.56,"noise",.18)}
   else if(k==="alarm"){
     for(let j=0;j<3;j++)this.tone(550,930,.28,.26,"triangle",j*.32);
   }else if(k==="fracture")this.tone(2800,92,.56,.7,"noise");
   else if(k==="glass"){
     this.tone(6800,870,.68,1,"noise");
     for(let j=0;j<12;j++){const f=1800+Math.random()*4200;this.tone(f,f*.91,.23+Math.random()*.31,.085,"sine",Math.random()*.18)}
   }else if(k==="land"||k==="step"||k==="vault"){
     this.tone(137,43,.18,k==="land"?.68:.36);this.tone(1800,240,.14,.26,"noise");
   }else if(k==="splash"||k==="slide")this.tone(3600,280,.82,.67,"noise");
   else if(k==="win")[220,330,440,554,660,880].forEach((f,i)=>this.tone(f,f,1.7,.32,"sine",i*.14));
   else if(k==="timeout"||k==="drowned")this.tone(180,36,1.95,.45,"triangle");
   else this.tone(350,1150,.32,.28,"noise");
 }
 update(v,time,music,play){
   if(!this.ctx)return;
   const t=this.ctx.currentTime;
   this.wg.gain.setTargetAtTime(play?.05+v*.013:.008,t,.3);
   this.filter.frequency.setTargetAtTime(270+v*68,t,.25);
   if(!music||!play||this.next>t)return;
   const i=this.beat++,r=[110,82.407,130.813,97.999][Math.floor(i/16)%4];
   if(i%8===0){this.tone(r,r,2.95,.18,"triangle");this.tone(r*1.5,r*1.5,2.55,.11)}
   if(i%2===0||time>210){
     const f=r*[2,3,4,4.5,3,4,6,3][(i+Math.floor(i/7))%8];
     this.tone(f,f,.75,.085);this.tone(f,f,.53,.035,"sine",.24);
   }
   if(i%4===0)this.tone(115,39,.28,.32);
   if(i%4===2)this.tone(8000,5500,.13,.09,"noise");
   this.next=t+(time>210?.125:.153);
 }
}
