"use strict";
function landmarks(w,{grid,pipe,flush,disc,rotate}){
 const white=0xf4f7f5,ink=0x172d49,metal=0x7895ad,glass=0x91bedb,brass=0xde9b36,pi=Math.PI,tau=2*pi;
 // Swept curtain fins run down opposite corners, leaving the axial transfer
 // bays open. A diagonal cut changes both the crown line and the depth.
 for(const b of w.buildings){
   const {x,z,h,index,accent,profile:q}=b;
   // Company-specific fins and coloured spines beside the vertical marquee.
   if(b.owner){
     const {k,color,id}=b.owner,front=b.adSide===1;
     const base=Math.max(3.7,h-35),width=8.52+(id%6)*.21;
     const point=(u,y,d)=>front?[x+u,y,z+d]:[x-d,y,z+u];
     for(const sign of [-1,1]){
       const ribs=[2,4,3,1,2,3,5,2][k];
       for(let j=0;j<ribs;j++){
         const fin=(s,t)=>{
           const offset=[.68*Math.sin(t*tau+j*pi),t*.42,.57*Math.cos(t*pi*2),.8*t,.86*(1-Math.abs(t*2-1)),.25*Math.sin(t*pi),.12*Math.sin(t*10+j),.94*Math.sin(t*pi)][k];
           return point(sign*(width+offset+j*.31+.154*s),mix(base,h+.44+j*.41,t),12.42+.13*j+.42*s);
         };
         grid("METAL",j===0?color:white,1,22,fin);
       }
     }
   }
   const small=h<77,cut=b.place||b.buildingSite?2:q.cut;
   const sx=q.flip,sz=q.side<2?1:-1;
   const shape=q.style;
   const count=small?1:2;
   for(let k=0;k<count;k++){
     const axis=(q.side+k)%2;
     const sign=k?-sz:sz,signU=k?-sx:sx;
     if((!axis&&Math.abs(z)<65&&(x===64&&sign>0||x===151&&sign<0||x===-64&&sign<0))||
        (axis&&Math.abs(x)<78&&Math.abs(z)===64&&Math.sign(z)===sign))continue;
     const height=cut*(k?.45:1),y0=4+h*(q.split*.5-.14);
     const limit=b.place?10.65:11.24;
     const sail=(s,t,offset=0)=>{
       const waved=shape===0||shape===2;
       const taper=waved?Math.sin(pi*Math.pow(t,q.lean+.53)):1-Math.abs(t-q.split)/(t<q.split?q.split:1-q.split);
       const width=(small?4.5:6.8)*(.46+q.lean*.52)+2.05*taper;
       const u=signU*(limit-width*(1-s));
       const top=h+height*(waved?Math.pow(s,1.9):s)-height*(1-s)*(.75+q.lean);
       const y=mix(y0,top,t);
       const swell=waved?Math.sin(s*pi*.89):1-Math.abs(s-.54)*1.65;
       const d=sign*(11.45+q.bow*(.2+.79*taper)*(.69+.3*swell)+offset);
       return [x+(axis?u:d),y,z+(axis?d:u)];
     };
     const strips=small?6:20;
     grid("STONE",white,6,strips,sail);
     const flip=shape===1||shape===2;
     const material=flip?ink:accent;
     const band=(s,t)=>sail(.038+s*(flip?.25:.095),t,.045);
     grid("METAL",material,2,strips,band);
     grid("STONE",ink,1,strips,(s,t)=>{const p=sail(1,t);p[axis?2:0]=mix(p[axis?2:0],(axis?z:x)+sign*10.86,s);return p});
     // A deep sloping soffit closes the blade at the skyline.
     grid("METAL",metal,8,1,(s,t)=>{const p=sail(s,1);p[axis?2:0]-=sign*t*2.3;p[1]-=t*.57;return p});
     if(!small){
       for(const u of [.48,.61,.74,.87])grid("STONE",0xcdd7e3,1,strips,(s,t)=>sail(u+.018*s,t,.09));
       for(let j=0;j<8;j++)pipe(sail(j/8,1),sail((j+1)/8,1),.105,white,"LAMP");
       if(!b.place&&!b.buildingSite&&k===0){
         const a=sail(1,1);
         // The glazed triangular return frames the open space above the roof.
         const inset=b.links.some(l=>l.axis===axis&&l.line&&(l.a===b?1:-1)===sign)?2.36:-9.7;
         const end=[x+(axis?signU*inset:sign*10.8),h+.26,z+(axis?sign*10.8:signU*inset)];
         const heel=[a[0],h,a[2]];
         grid("GLAZING",0x4b80a3,1,1,(s,t)=>a.map((v,j)=>mix(mix(heel[j],v,t),end[j],s)));
         pipe(a,end,.34,white);
         for(let i=1;i<=5;i++){
           const f=i/6,P=a.map((v,j)=>mix(v,end[j],f));
           pipe(P,[P[0],h,P[2]],.075,metal);
         }
       }
     }
   }
 }
 flush();
 for(const b of w.sites){
   const {x,z,place:{kind,r,y,sign,reach}}=b;
   const p=(a,R,h)=>[x+Math.cos(a)*R,y+h,z+Math.sin(a)*R];
   const hoop=(R,h,H,c,m="METAL")=>grid(m,c,88,1,(s,t)=>p(s*tau,R,mix(h,H,t)));
   const ring=(R,S,h,c,m="STONE")=>grid(m,c,88,1,(s,t)=>p(s*tau,mix(R,S,t),h));
   function sphere(X,Y,Z,a,h,c,m="METAL",n=20){
     grid(m,c,n,n/2,(s,t)=>[X+a*Math.cos(tau*s)*Math.sin(pi*t),Y-h*Math.cos(pi*t),Z+a*Math.sin(tau*s)*Math.sin(pi*t)]);
   }
   disc(x,y,z,r,kind===0?0x475667:0xd8d6ce);
   hoop(r,-.78,.025,white,"STONE");hoop(r+.01,-.62,-.43,b.accent,"LAMP");
   for(let i=0;i<8;i++){
     const a=(i+.5)*pi/4;
     pipe(p(a,7.9,-6.4),p(a,r-.4,-.63),.186,white);
     pipe(p(a,7.9,-6.4),p(a+pi/4,r-.4,-.63),.103,metal);
   }
   for(const z0 of [1.07,4.17]){
     pipe([x+1.25,y,z+z0],[x+7.6,y,z+z0],.071,RED);
     pipe([x+1.25,y+.86,z+z0],[x+7.6,y+.86,z+z0],.047,metal);
     for(const dx of [1.25,4.3,7.6])pipe([x+dx,y,z+z0],[x+dx,y+.86,z+z0],.044,metal);
   }
   if(kind===0){
     grid("STONE",0xf9be31,88,1,(s,t)=>[x+Math.cos(tau*s)*(4.7+t*.38),y+.026,z-4.24+Math.sin(tau*s)*(4.7+t*.38)]);
     for(const k of [-1,1])grid("STONE",white,1,1,(s,t)=>[x+k*1.2+.69*(s-.5),y+.034,z-6.92+t*5.35]);
     grid("STONE",white,1,1,(s,t)=>[x-1.2+2.4*s,y+.038,z-4.59+t*.69]);
     for(let j=0;j<18;j++)pipe(p(j*tau/18,r-.12,0),p(j*tau/18,r-.12,.27),.093,0xff9412,"LAMP");
   }else{
     for(let j=0;j<40;j++){
       const a=j*tau/40;
       if(reach&&Math.abs(Math.cos(a+.078)*r)<1.83&&Math.sin(a)*sign>0)continue;
       pipe(p(a,r,0),p(a,r,1.16),.041,metal);
       pipe(p(a,r,1.16),p(a+tau/40,r,1.16),.052,white);
       grid("GLAZING",glass,2,1,(s,t)=>p(a+s*tau/40,r,1.12*t));
     }
   }
   if(reach){
     for(const k of [-1,1]){
       const end=z+sign*(r+reach),X=x+k*1.62;
       pipe([X,y,z+sign*(r-.12)],[X,y+6,z+sign*r],.14,white);
       pipe([X,y+6,z+sign*r],[X,y,end],.063,b.accent);
       pipe([X,y+6,z+sign*r],[X,y,z+sign*(r-5)],.048,metal);
       pipe([X,y+1,z+sign*r],[X,y+1,end],.056,metal);
       grid("MESHNET",metal,1,1,(s,t)=>[X,y+t,z+sign*(r+s*reach)],(s,t)=>[s*reach,t]);
     }
   }
   if(kind===2){
     hoop(r,1.16,4.54,glass,"GLAZING");hoop(r,4.55,5.48,white,"STONE");
     ring(.01,r,4.58,0x566578);
     for(const radius of [4.2,8.84,10.51])ring(radius,radius+.17,4.54,0xffdf99,"LAMP");
     for(let j=0;j<14;j++){const a=j*tau/14;pipe(p(a,7.9,4.56),p(a,7.9,3.08),.028,brass);sphere(...p(a,7.9,3.08),.26,.18,0xffdb81,"LAMP",12)}
     ring(.01,3,.055,0xba8650);ring(.01,r,5.46,white);hoop(r+.01,4.68,4.79,0xffdc80,"LAMP");
     for(let i=0;i<12;i++)pipe(p(i*pi/6,r-.12,0),p(i*pi/6,r-.12,4.59),.074,metal);
     flush();
     ring(9,11.63,.045,0x875448);
     for(let i=0;i<14;i++){
       const a=i*tau/14;
       const [X,Y,Z]=p(a,10.34,.89);
       pipe([X,y,Z],[X,Y,Z],.086,brass);
       grid("TILE",white,18,1,(s,t)=>[X+.7*t*Math.cos(s*tau),Y,Z+.7*t*Math.sin(s*tau)]);
       for(const k of [-1,1]){
         const [A,B,C]=p(a+.107*k,10.34,.52);
         pipe([A,y,C],[A,B,C],.19,metal);
         sphere(A,B,C,.39,.13,0xc44524,"PLASTIC",10);
         sphere(A,B+.36,C+k*.14,.29,.37,0xed8e37,"PLASTIC",10);
       }
     }
     rotate(x,z);
   }
   if(kind===3){
     sphere(x,y+4.3,z-2.8,3.83,3.83,brass,"METAL",48);
     for(let j=-6;j<=6;j++){
       const h=j*.48,R=Math.sqrt(3.83**2-h*h);
       grid("METAL",0xf9ca71,64,1,(s,t)=>[x+R*1.01*Math.cos(s*tau),y+4.26+h+t*.079,z-2.8+R*1.01*Math.sin(s*tau)]);
     }
     for(let k=0;k<8;k++){
       const a=k*pi/4,Q=(v,h)=>[x+Math.cos(v)*5,y+h,z-2.8+Math.sin(v)*5];
       pipe(Q(a,0),Q(a,15),.18,white);pipe(Q(a,15),Q(a+pi/4,15),.21,white);
       pipe(Q(a,15),[x+3*Math.cos(a),y+6.55,z-2.8+3*Math.sin(a)],.055,metal);
     }
   }
   if(kind===4){
     for(let j=0;j<14;j++){
       const a=j*tau/14,[X,Y,Z]=p(a,9.83,0),h=3+Math.cos(a*3)*.74;
       pipe([X,Y,Z],[X,Y+h,Z],.146,0x664635,"STONE");
       for(let k=0;k<5;k++)sphere(X+.95*Math.sin(k*4),Y+h+.38*k,Z+.94*Math.cos(k*4),1.25,.92,[0x5b923c,0x85b84b,0x397749][(j+k)%3],"GRASS",10);
       sphere(X,Y+.15,Z,1.9,.38,0x719642,"GRASS",12);
     }
     for(let k=-4;k<=4;k++)pipe([x+k,y+3.44,z-8],[x+k,y+3.44,z-3],.16,0xd4914b);
     for(const k of [-4,4])for(const a of [-8,-3])pipe([x+k,y,z+a],[x+k,y+3.44,z+a],.13,white);
   }
   flush();
 }
}
