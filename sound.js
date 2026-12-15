"use strict";
class Sound {
 constructor(){this.enabled=true;this.beat=0;this.next=0}
 start(){
   if(!this.ctx){
     const a=this.ctx=new AudioContext();
     this.master=a.createGain();this.master.gain.value=this.enabled?.32:0;this.master.connect(a.destination);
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
 event(k){
   if(k==="alarm"){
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
