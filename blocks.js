"use strict";
// Two tangent semicircles and two straights. U spans 8 bays per side.
// Both the renderer and the movement solver use metres from the centreline.
const arena={
 x:101, straight:28, start:14, rows:12, depth:.65, pitch:.985, edge:24,
 pose(u,r){
   u=(u+32)%32;
   const a=u<8?0:u<16?(u-8)*Math.PI/8:u<24?Math.PI:(u-16)*Math.PI/8;
   const z=u<8?7*u-28:u<16?28:u<24?28-7*(u-16):-28;
   return [101+r*Math.cos(a),z+r*Math.sin(a),a];
 },
 coords(x,z){
   const dx=x-101,dz=z-clamp(z,-28,28),r=Math.hypot(dx,dz);
   const u=dz? (dz>0?8:32)+Math.atan2(dz,dx)*8/Math.PI : dx>0?4+z/7:20-z/7;
   return [u,r];
 },
 gate(u){return Math.abs(u%16-4)<.375},
 aisle(u){return Math.abs(u-2*Math.round(u/2))<.125&&!this.gate(u)},
 roof(u,r){
   const f=(r-12.4)/12;
   return 18.1+1.9*f+(3.1+1.5*f)*Math.cos((u-4)*Math.PI/8)-1.4*Math.sin(f*Math.PI)+.32*Math.cos(2*Math.PI*u)*(.3+f*.7);
 },
 floor(x,z){
   const [u,r]=this.coords(x,z);
   if(r>this.edge)return -Infinity;
   const t=(r-this.start)/this.depth;
   if(t<0||this.gate(u)&&t<4)return .18;
   if(t>=12)return 12;
   const steps=this.aisle(u)?4:1;
   return .18+this.pitch*(Math.floor(t*steps)+1)/steps;
 },
 canopy(x,z){
   const [u,r]=this.coords(x,z);
   return r>=12.4&&r<=24.4?this.roof(u,r):-Infinity;
 }
};
const plazas=[[101,67,8,4.65],[14,104,8,4]];
// The connected plinths, landmarks, catwalks and their collider surfaces
// are built from the same records, even when the surroundings switch LOD.
function cityBlocks({at,buildings,solid,slope,links}){
 const forms=[],ramps=[],grips=[],campuses=[],signs=[];
 const white=0xf3f4f6,stone=0xb7c0cc,black=0x243446,steel=0x657381,amber=0xffb227;
 const trim=0x00a6b8;
 function shape(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
   forms.push([x,y,z,w,h,d,c,rx,ry,rz]);
 }
 function mass(x,y,z,w,h,d,c=white,type="wall"){
   shape(x,y,z,w,h,d,c);return solid(x,y,z,w,h,d,type);
 }
 function deck(x,y,z,w,d,c=white,h=.42){
   return mass(x,y-h*.5,z,w,h,d,c,"slab");
 }
 function incline(x,z,y,rise,len,width,alongZ=false){
   const r=slope(x,y,z,len,rise,width,alongZ);
   ramps.push(r);
 }
 function grip(x,y,z,axis=0,kind="bar"){
   grips.push({x,y,z,axis,kind});
 }
 function portal(b,side,f){
   if(f>0&&f<b.floors)b.portals.add(side+"/"+f);
 }
 const signsAt=(x,y,z,width,h,angle,text,bg="#162e47")=>signs.push([x,y,z,width,h,angle,text,"#ffffff",bg]);
 // Full-width infill wings over street arcades. No finger bridges stacked
 // at the sealed level. Shared roofs remain accessible from several towers.
 for(const a of buildings)for(const axis of [0,1]){
   const b=at(a.i+1-axis,a.j+axis);
   if(!b||Math.abs(b.x-a.x)+Math.abs(b.z-a.z)!==32)continue;
   if(a.index===60||b.index===60||a.links.some(l=>l.b===b&&(l.deck||l.ledges)))continue;
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
   const same=a.h===b.h,lt=Math.min(a.floors,b.floors);
   const wings=axis?(a.i%3!==1&&a.j%3!==1):(a.i%3!==1||same);
   if(!wings)continue;
   const floors=[2,3,4,5,6].filter(f=>f<lt-1&&Math.abs(a.seal-f)>1&&Math.abs(b.seal-f)>1);
   const level=same?a.floors:floors[(a.index+axis)%floors.length];
   if(!level)continue;
   const high=level*4,span=same?21.94:18+(a.index%3)*1.8;
   function add(u,y,v,w,h,d,c,physics=false){
     (physics?mass:shape)(x+(axis?v:u),y,z+(axis?u:v),axis?d:w,h,axis?w:d,c);
   }
   deck(x,high,z,axis?span:10,axis?10:span,white,.66);
   if(!same){portal(a,axis,level);portal(b,axis+2,level)}
   for(const s of [-1,1]){
     add(0,high-.8,s*(span/2-.3),10,1.13,.58,a.index%4?white:a.accent);
     add(0,high-1.5,s*(span/2-.3),10,.26,.42,black);
     for(const u of [-3.85,3.85])add(u,high*.5,s*(span/2-1),.54,high-1,.68,white,true);
   }
   // Terraced shared floors with open ground-level underpasses.
   for(let y=8;y<high-2;y+=8){
     deck(x,y,z,axis?span-1:10,axis?10:span-1,stone);
     if(Math.abs(a.seal-y/4)>1&&Math.abs(b.seal-y/4)>1){
       portal(a,axis,y/4);portal(b,axis+2,y/4);
     }
     for(const s of [-1,1])add(0,y-.64,s*(span/2-.6),10,1.64,.43,white);
   }
   campuses.push({x,z,axis,high,span,a,b});
 }
 // Tie podium corners together across four-block courts.
 for(const a of buildings){
   const b=at(a.i+1,a.j),c=at(a.i,a.j+1),d=at(a.i+1,a.j+1);
   if(!b||!c||!d||b.x-a.x!==32||c.z-a.z!==32||b.z!==a.z||c.x!==a.x||a.zone===4)continue;
   const pair=campuses.filter(p=>p.a===a);
   if(pair.length!==2)continue;
   const y=Math.min(...pair.map(p=>p.high));
   deck(a.x+16,y,a.z+16,14,14,white,.8);
   for(const s of [-1,1])for(const t of [-1,1])mass(a.x+16+s*3.65,y/2,a.z+16+t*3.65,.48,y,.48,steel);
 }
 // Projecting cornices, scaffold decks and suspended grips. Each short
 // sequence leads to an opening or balcony several floors above its start.
 for(const b of buildings){
   const {x,z,seal,floors,index}=b;
   if(index%5===2&&!b.hub)continue;
   for(let f=0;f<=floors-3;f+=5){
     if(seal>=f-1&&seal<=f+2&&seal!==-1)continue;
     if(b.links.some(l=>l.dz&&(l.deck||l.ledges)&&l.a===b&&Math.abs(l.level-f)<=3))continue;
     if(f&&index%3===0&&!b.buildingSite&&!b.hub)continue;
     if(b.hub&&f>floors-10)continue;
     const y=4*f,sgn=(index+f)%2?1:-1;
     // Do not bury a scaffold in the shared podium's columns or roof.
     if(campuses.some(c=>c.axis===1&&c.a===b&&y<c.high))continue;
     const outer=z+12.58;
     if(f)b.portals.add("1/"+f+"/"+(-sgn*2));
     b.portals.add("1/"+(f+2)+"/"+(sgn*2));
     if(f)deck(x-8.65*sgn,y,outer,3.4,2.74);
     const scaffold=b.buildingSite||index%4===1;
     for(const [u,r] of [[-6.6,1.45],[-3.45,3.0],[-.5,4.55],[5.35,6.25],[8.52,8]]){
       const a=x+u*sgn,w=u===8.52?3.44:2.54;
       deck(a,y+r,outer,w,2.62,scaffold?0xe6ac4b:white,.23);
       shape(a,y+r-.16,outer+1.31,w,.25,.065,scaffold?black:RED);
       if(scaffold)for(const t of [-1,1])shape(a+t*(w*.5-.1),y+r*.5,outer+1.22,.083,r,.083,steel);
       else shape(a,y+r-.45,outer-.64,.32,.63,1.24,steel);
     }
     grip(x+2.2*sgn,y+7.73,outer,0,scaffold?"tube":"bar");
     shape(x+2.2*sgn,y+8.66,outer-.52,.29,.24,2.45,steel);
   }
 }
 // Museum on the western waterfront. Deep galleries over a sculpture hall.
 const mx=-104;
 const museum={
   works:[],order:[1,3,5],progress:0,
   names:[["潮结","TIDAL KNOT"],["星潮仪","ORRERY"],["青瓷","CELADON"],["逐风","WINDWARD"],["潮汐谱","TIDE SCORE"],["螺光","NACRE"]],
   lift:{x:-108.05,z:16,y:8.12}
 };
 const lift=museum.lift;
 const platform=solid(lift.x,12,lift.z,3.9,8.2,3.5,"slope");
 platform.surface=()=>lift.y;
 for(const s of [-1,1]){
   mass(lift.x,12,lift.z+s*1.92,.16,8,.2,steel);
   shape(lift.x+.09,12,lift.z+s*1.92,.047,8,.15,amber);
 }
 shape(lift.x,19.58,lift.z,.21,.36,4.05,steel);
 for(const s of [-1,1])shape(lift.x,17.81,lift.z+s*1.92,.16,3.62,.2,steel);

 deck(mx,8,0,44,114,white,1.35);
 for(const s of [-1,1]){
   deck(mx+s*14,16,0,16,106,white,1);
   deck(mx+s*17,24,0,10,108,white,1.24);
   for(let i=-5;i<=5;i++){
     const z=i*10;
     mass(mx+s*19,11.5,z,.74,23,1.33,white);
     shape(mx+s*21.65,18,z,.32,10,7.6,i%3?white:0x184e99);
     shape(mx+s*21.87,12,z,.13,.66,9.8,black);
   }
   for(const t of [-1,1]){
     mass(mx+14*s,4.1,48*t,9,8,4.2,white);
     deck(mx,16,43*t,14,20);
     deck(mx,24,49*t,26,10);
   }
 }
 for(let i=-3;i<=3;i++){
   const z=i*11;
   shape(mx,23.2,z,26,.38,9.36,white,0,0,-.29);
   slope(mx,21.86,z,9.12,2.68,26,true);
   shape(mx,23.3,z-4.42,26,2.82,.22,0x8dabbf);
   const px=i<0?mx+1.8:mx;
   museum.works.push({x:px,z,id:(i+5)%6});
   deck(px,9,z,4.4,4,0x253644,1);
   shape(px,8.945,z,4.42,.066,4.02,0xe9bd7d);
   shape(px,8.052,z,5.42,.094,4.86,0x758791);
   for(const side of [-1,1]){
     shape(mx+side*8.55,8.28,z,1.2,.56,5.24,0x9d6944);
     shape(mx+side*8.55,8.59,z,1.24,.12,5.28,0xc59362);
     solid(mx+side*8.55,8.32,z,1.24,.64,5.28,"prop");
     shape(mx+side*8.55,15.25,z,1.18,.09,7.3,0xffffee);
   }
 }
 // Switchback approach around the perimeter, then open to two wings.
 incline(mx-8,-67,0,8,20,4.5,true);
 incline(mx-3,-25,8,8,23,4,true);
 deck(mx-3,16,-11,7,5);
 incline(mx+9,13,16,8,24,4,true);
 deck(mx+9,24,27,8,5);
 for(let i=0;i<42;i++){
   const a=i*Math.PI/21;
   shape(mx+7*Math.cos(a),16.2+7*Math.sin(a),53,1.12,.84,1.35,RED,0,a+Math.PI/2);
   shape(mx+9*Math.cos(a),16.2+8*Math.sin(a),51,1.36,.63,.6,black,0,a+Math.PI/2);
 }
 signsAt(mx,5.3,57.26,22,3.1,0,"MUSEUM   /   04","#2249a0");
 // Elliptical terraces and canopy each use one spatial query, including the tunnels.
 function surface(x,z,w,d,top,sample){
   const o=solid(x,top/2,z,w,top,d,"slope");
   o.surface=sample;
 }
 surface(101,0,48,104,12,arena.floor.bind(arena));
 surface(101,0,49,105,26,arena.canopy.bind(arena));
 for(const [x,z,a,b] of plazas)surface(x,z,a*2,b*2,.29,(px,pz)=>{
   const t=Math.hypot((px-x)/a,(pz-z)/b);
   return t>1?-Infinity:t>.88?.29:.11;
 });
 for(let i=0;i<32;i++){
   const [x,z]=arena.pose(i+.5,23.4);
   solid(x,5.65,z,.44,11.3,.44);
 }
 signsAt(101,10.55,52.06,8,1.65,0,"EAST   /   ARENA","#124693");
 // The west arcade is shared with the arena rim. A public concourse on
 // the east leads up to the saddle or into the hotel service ducts.
 deck(76.38,12,0,2.92,58,white,.55);
 for(const j of [-1,1]){
   deck(77.4,12,j*32,5.2,7.3,white);
   portal(at(2,j),0,3);
   for(let k=0;k<6;k++)mass(76.55,5.8,j*(5.55+4.52*k),.29,11.6,.38,steel);
 }
 // Ascend from the northern promenade to the eastern crown landing.
 // Additional slope is attached at the side, clear of the curved fabric.
 deck(128.18,12,-12.52,7.4,32.96,white,.54);
 deck(125.17,12,16.46,1.36,25.08,white,.54);deck(131.08,12,16.46,1.9,25.08,white,.54);
 for(let i=-3;i<=3;i++){
   mass(131.42,5.8,i*8+.4,.62,11.6,.62,white);
   shape(130.1,10.38,i*8+.4,3.7,.34,1.1,steel,0,0,.49);
 }
 deck(127.6,12,-32.1,8.52,7.2,white);
 deck(121.5,12,-35.5,6.9,4.3,white);
 incline(128.3,-23,12,11.35,16,4,true);
 deck(127.95,23.35,-9,4.9,12,white);
 // A sloped catwalk exits the upper east sail to the finance block.
 deck(124.92,23.35,-13,1.28,4,white);
 incline(134.4,-13,23.35,4.65,11.4,3.5);
 portal(at(3,0),2,7);
 // East promenade stairs and a shaded street under the deck.
 incline(128,16,12,-12,24,4,true);
 for(const s of [-1,1])for(let k=0;k<9;k++)
   shape(128+s*1.93,11.4-k*1.328,5.22+k*2.65,.12,.14,1.19,amber,0,0,0);
 signsAt(128,10.65,29.15,7,1.5,0,"EAST   /   WALK","#1259a5");
 // Short, offset service tubes. Only the access slots in the two walls open.
 const ducts=[];
 function tunnel(a,b,f,x0,x1,z){
   if(b)portal(b,2,f+1);
   if(a)portal(a,0,f);
   const x=(x0+x1)/2,len=x1-x0,y=f*4,angle=Math.atan2(4,len),L=Math.hypot(len,4);
   const base=slope(x,y,z,len,4,2.12);
   base.duct=true;ducts.push(base);
   for(const h of [-.08,1.27])shape(x,y+2+h,z,L,.14,2.17,steel,0,angle);
   for(const s of [-1,1]){
     const side=solid(x,y+2.6,z+s*1.05,len,5.46,.105,"ventSide");
     side.baseRamp=base;
     shape(x,y+2.61,z+s*1.05,L,1.44,.107,0x98adbc,0,angle);
     shape(x,y+2.76,z+s*1.112,L,.14,.03,amber,0,angle);
   }
   const lid=slope(x,y+1.35,z,len,4,2.17);
   lid.lid=true;
   for(let i=0;i<=Math.ceil(len/1.45);i++){
     const t=i/Math.ceil(len/1.45),px=mix(x0,x1,t),py=y+4*t;
     shape(px,py+1.12,z,.079,.039,1.23,i%2?white:0xffffdb,0,angle);
     shape(px,py+.017,z,.079,.03,1.94,amber,0,angle);
     for(const s of [-1,1])shape(px,py+.6,z+1.11*s,.085,1.58,.09,black,0,angle);
   }
 }
 // First walk up to the outer east platform before crawling to the next storey.
 incline(131.34,10.9,12,4,12,2.54,true);
 deck(130.74,16,19,3.06,4.35,white);
 tunnel(null,at(3,1),4,132.16,140,19);
 for(const a of buildings){
   const b=at(a.i+1,a.j);
   if(!b||b.x-a.x!==32||b.z!==a.z||a.index%3!==1||a.hub||b.hub)continue;
   if(a.links.some(l=>l.b===b&&l.deck))continue;
   const lower=campuses.find(p=>p.a===a&&!p.axis)?.high||0;
   for(let f=lower/4+2;f<Math.min(a.floors-1,b.floors-2);f++){
     if(Math.abs(f-a.seal)<=1||Math.abs(f+1-b.seal)<=1||a.portals.has("0/"+f)||b.portals.has("2/"+(f+1)))continue;
     tunnel(a,b,f,a.x+11,b.x-11,a.z);break;
   }
 }
 // Central interchange. Walk below trains or ascend to either track.
 for(const k of [-1,1]){
   const z=-100+8*k;
   deck(0,10,z,132,11,white,1.57);
   deck(0,19,z,120,9.6,white,1.2);
   for(let j=-60;j<=60;j+=10){
     mass(j,9.5,z+k*2,.74,19,.85,white);
     shape(j,17,z,6.8,.38,.33,steel,0,k*.43);
   }
   incline(-76,z,0,10,20,4);
   incline(76,z,10,-10,20,4);
   for(let q=-3;q<=2;q++){
     const a=q*19+8;
     shape(a,19.9,z,18,.85,.14,k>0?RED:trim);
   }
 }
 for(const x of [-54,-21,24,54])deck(x,19,-100,10,8);
 incline(-3,-100,10,9,24,4);deck(-18,10,-100,8,9);deck(14,19,-100,12,9);
 for(let i=-8;i<=8;i++){
   const x=i*7;
   shape(x,24.85,-100,.42,.53,26,steel,0,0,.13);
   for(const s of [-1,1]){
     shape(x,25.6,-100+s*6.9,6.74,.22,13.8,white,0,0,-s*.124);
     slope(x,25.71-.85*s,-100+s*6.9,13.8,1.7*s,7,true);
     shape(x,22,-100+12*s,.24,6,.24,white);
   }
 }
 signsAt(0,14.5,-86,22,3.2,0,"NORTH   /   RAIL","#163248");
 // Mall. Three gallery rings around a large void, with criss-cross ramps.
 for(const y of [8,16,24]){
   for(const s of [-1,1]){
     deck(0,y,104+s*15.4,128,16.8,white,.66);
     deck(s*54,y,104,20,14.1,stone,.66);
     shape(0,y-.77,104+s*23.7,128,1.05,.38,y===16?0xd83464:steel);
     for(let i=-55;i<60;i+=11){
       mass(i,y-4.2,104+s*19,.54,7.62,.62,white);
       shape(i,y-3.8,104+s*18.8,8.7,5.4,.18,0x334d6c);
       shape(i,y-1.74,104+s*18.52,8.72,.21,.16,0xffffed);
       shape(i,y-4.4,104+s*18.4,3.35,3.72,.25,0x172337);
     }
   }
   const ax=-36+(y/8-1)*34;
   incline(ax,104,y-8,8,21,4);
   for(const k of [-1,1])deck(ax+k*13,y-4+k*4,104,5,14.5,stone);
 }
 for(const s of [-1,1])for(let i=-3;i<=3;i++){
   const x=i*13;
   shape(x,28,104+s*6.67,.28,.32,13.9,white,0,0,s*.24);
   shape(x,27.1,104+s*13.55,.26,6.3,.26,white);
 }
 for(const x of [-29,5,39])for(const y of [11.5,19.5,27.5]){
   grip(x,y,104,1,"light");
   for(const s of [-1,1])shape(x+s*1.1,y+1.32,104,.05,2.5,.05,steel);
 }
 signsAt(0,21.6,128.05,32,4.1,0,"SOUTH    GALLERIA","#bd275e");
 // Landmarks connect to the city at selected terraces, not at every floor.
 for(const [i,j,side,f,x,z,w,d] of [
   [2,0,0,3,77,0,4,4],[-2,0,2,4,-79,0,8,5],[-2,1,2,6,-79,32,8,5],
   [0,2,1,6,0,78,6,6],[-1,2,1,4,-32,78,6,6],[1,2,1,2,32,78,6,6],
   [0,-2,3,3,0,-80,5,10]
 ]){
   const b=at(i,j);
   if(f>=b.floors||Math.abs(b.seal-f)<=1)continue;
   portal(b,side,f);deck(x,f*4,z,w,d);
 }
 return {forms,ramps,grips,campuses,signs,ducts,museum};
}
