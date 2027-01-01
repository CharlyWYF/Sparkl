"use strict";
// Outriggers are sized from the available street setback. Keep the service
// core fixed so that shafts, stairs and transfer portals line up vertically.
const programmes=[
 ["住宅","客餐厅","家庭厨房","书房","起居室"],
 ["办公楼","开放工位","会议中心","项目组","管理层"],
 ["博物馆","雕塑厅","长廊","特别展厅","常设展厅"],
 ["酒店","标准客房","套房","客房层","行政客房"],
 ["设计工作室","模型间","材料库","制图间","评图室"]
];
const lobbyNames=["RESIDENCES","OFFICES","GALLERY","HOTEL","ATELIER"];
function buildWings(b,districts3d,part,solid){
 const {index,x,z,floors}=b;
 b.wings=[];b.doors=[];b.plans=[];
 for(const side of [0,2,3,1]){
   const axis=side%2,sign=side<2?1:-1;
   const X=axis?0:sign,Z=axis?sign:0;
   if(!axis&&Math.abs(z)<66&&(x===64&&sign===1||x===151&&sign===-1||x===-64&&sign===-1||x===-151&&sign===1))continue;
   if(axis&&Math.abs(x)<80&&((z===64&&sign===1)||(z===-64&&sign===-1)||(z===153&&sign===-1)))continue;
   const out=axis?false:b.i*sign===16;
   const neighbor=districts3d.byCell?.(b.i+X,b.j+Z);
   const gap=neighbor?Math.abs(axis?neighbor.z-z:neighbor.x-x)-22:10;
   const setback=out?Math.min(10,635-11-x*sign):Math.min(7,Math.max(3.5,gap*.43));
   const podium=districts3d.campuses.find(p=>p.axis===axis&&(sign>0?p.a:p.b)===b);
   const link=b.links.find(l=>l.axis===axis&&(sign>0?l.a:l.b)===b);
   const ad=(!b.buildingSite&&(index%3===1||b.owner||b.zone===4))&&side===(b.zone===4&&(b.j>0||index===60)?1:2);
   const layer=[];
   for(let f=1;f<floors;f++){
     if(b.buildingSite&&f>=floors-3||ad&&f*4>b.h-38||podium&&f*4<=podium.high)continue;
     if(side===1&&districts3d.grips.some(g=>Math.abs(g.x-x)<5&&Math.abs(g.z-z-12.58)<1&&g.y>=f*4-1.4&&g.y<f*4+12))continue;
     if(b.portals.has(side+"/"+(f+1))||b.portals.has(side+"/"+f)||b.portals.has(side+"/"+(f-1)))continue;
     if(link?.line&&f>=floors-3)continue;
     if(link&&(link.deck&&Math.abs(f-link.level)<3||link.ramp&&f>=floors-2||link.line&&f*4>=Math.min(link.a.h,link.b.h)-3&&link.a.h!==link.b.h&&f>=floors-2))continue;
     const phase=Math.floor(f/(3+index%5)),q=(index+phase+side*2)%5;
     const span=[10.8,6.4,8.95,5.35,7.3][q];
     const shift=(10.83-span)*((index+side)%2?1:-1);
     const depth=out?setback*(1-.1*q):setback*(.66+.32*Math.cos((index*3+side+phase)*1.3)**2);
     if((index+side+phase*2)%6===0)continue;
     if(depth<2)continue;
     const style=(index+side)%5;
     const curve=t=>depth*(1-[.19,.13,.11,.16,.08][style]*t*t+(style===2?.07*t:style===3?-.06*t:0));
     const y=4*f;
     const point=(u,d,h)=>[x+axis*u+X*(11+d),h,z+(1-axis)*u+Z*(11+d)];
     const ratio=[.25,.155,.31,.195,.12][b.use];
     const wing={f,side,span,shift,depth,style,point,curve,y,ratio};
     b.wings.push(wing);layer[f]=wing;
     const edge=curve(-1),end=curve(1);
     for(const k of [-1,1]){
       const D=k===1?end:edge,U=shift+k*(span-.12);
       part(axis?U:X*(11+D*.5),y+1.86,axis?Z*(11+D*.5):U,axis?.24:D,3.72,axis?D:.24,0xf0f2f6);
     }
     if(out&&depth>7){
       for(const s of [-1,1]){
         const a=shift+s*span*.46,d=depth*.45;
         part(axis?a:X*(11+d),y+.46,axis?Z*(11+d):a,axis?3.4:1.28,.92,axis?1.28:3.4,b.accent,"prop",true);
       }
     }
   }
   for(let f=1;f<=floors;f++){
     const low=layer[f-1],high=layer[f];
     if(!low&&!high)continue;
     const d=Math.max(low?.depth||0,high?.depth||0),y=f*4;
     const o=solid(x+X*(11+d/2),y-.14,z+Z*(11+d/2),axis?22:d,.28,axis?d:22,"slope");
     const profile=(wing,u)=>!wing||Math.abs(u-wing.shift)>wing.span?0:wing.curve((u-wing.shift)/wing.span);
     o.surface=(px,pz)=>{
       const u=axis?px-x:pz-z,v=X*(px-x)+Z*(pz-z)-11;
       return v>=0&&v<=Math.max(profile(low,u),profile(high,u))?y:-Infinity;
     };
     if(high)o.blocks=(px,py,pz,h)=>{
       if(py>=y+3.32||py+h<=y+.22)return false;
       const u=(axis?px-x:pz-z)-high.shift,v=X*(px-x)+Z*(pz-z)-11;
       if(Math.abs(u)>high.span+.21||Math.abs(u)<high.span*(1-2*high.ratio)-.21)return false;
       return Math.abs(v-high.curve(clamp(u/high.span,-1,1)))<.31;
     };
     if(high)high.below=low;
     if(low)low.above=high;
   }
 }
}
// Fit out one level. All dimensions are local to the tower. Furnishings are
// streamed by storey, while collision is registered once in the city's hash.
function floorPlan(b,f,part){
 const y=f*4,use=b.use,i=b.index,variant=(i+f*3)%4;
 const rng=randomSequence(91827+i*104729+f*3779);
 const plan={name:f?programmes[use][1+variant]:["公寓门厅","前台","展览序厅","酒店大堂","接待展厅"][use],items:[]};
 b.plans[f]=plan;
 if(f===29||f===49){
   plan.name=f===49?"港湾便利 · 旗舰店":"港湾便利 · 快取店";
   const ink=0x213340,oak=0xb89367,white=0xeeeae0,teal=0x008581;
   const bit=(...args)=>plan.items.push(args);
   const fixture=(x,z,w,h,d,c)=>part(x,y+h/2,z,w,h,d,c,"slab",true);
   const wide=f===49?8:6;
   bit(0,.033,6,wide*2,.04,7.6,0xbabdb4);
   bit(0,3.24,2.35,wide*2,.73,.42,ink);
   for(const s of [-1,1]){
     fixture(s*(wide-.15),2.35,.3,3.2,.42,teal);
     bit(s*(wide-1.7),3.23,2.11,2.9,.19,.08,0xffb32b);
     bit(s*3.5,3.57,6.3,.24,.12,6.45,0xfff7db);
   }
   fixture(-3,5.38,3.65,1,.92,teal);
   bit(-3,1.035,5.38,3.75,.11,1.04,oak);
   bit(-3,1.25,5.33,.17,.38,.21,ink);
   bit(-3,1.52,5.33,.99,.59,.13,ink);
   fixture(3,5.38,1.55,2.1,.85,ink);
   const colors=[0xf0ae41,0x1b9691,0xc64530,white,0x6176aa];
   for(let j=0;j<(f===49?6:4);j++){
     const x=(j-(f===49?2.5:1.5))*2.39;
     fixture(x,9.27,2.36,2.48,.36,ink);
     bit(x,2.34,9,2.28,.18,.26,j%2?teal:white);
     for(let row=0;row<4;row++){
       bit(x,.32+row*.49,8.9,2.36,.063,.59,white);
       for(let k=0;k<8;k++){
         const u=x+(k-3.5)*.277,h=.23+.14*rng(),v=.36+row*.49;
         bit(u,v+h/2,8.87,.23,h,.29,colors[(j+row+Math.floor(k/2))%5]);
         bit(u,v+h*.65,8.713,.205,.064,.018,0xffefd1);
       }
     }
   }
   for(const s of [-1,1]){
     fixture(s*(wide-.55),6,.65,2.38,3.9,ink);
     for(let j=0;j<3;j++){
       const z=4.72+j*1.28;
       bit(s*(wide-.9),1.28,z,.08,1.9,1.18,0x397080);
       bit(s*(wide-.96),1.28,z+.44,.055,.65,.048,white);
       for(let k=0;k<4;k++)bit(s*(wide-.952),.62+.41*k,z,.026,.043,1.15,0x8bb5bf);
     }
     bit(s*(wide-.55),2.24,4.015,.64,.15,.06,teal);
     bit(s*(wide-.55),1.38,4.015,.56,1.32,.06,0x397080);
     for(let k=0;k<3;k++)bit(s*(wide-.55),1.12+.24*k,3.97,.37,.048,.03,white);
     for(const z of [3.1,7.65])bit(s*3.75,3.51,z,6.48,.08,.17,white);
   }
   return;
 }
 if(b.buildingSite&&f>=b.floors-3){plan.name="施工层";return}
 const wall=0xeeeef2,ink=0x1e3444,oak=0xbb8759,linen=0xfff7ea,tone=[0xb57042,0x227d9f,0x973e2b,0x455172,0xe7971c][use];
 const p=(x,h,z,a,t,d,col,kind="wall")=>part(x,y+h,z,a,t,d,col,kind,true);
 const item=(x,h,z,a,t,d,col,r=0)=>plan.items.push([x,h,z,a,t,d,col,r]);
 function wallX(l,r,z,c=wall){if(r>l)p((l+r)/2,1.86,z,r-l,3.72,.15,c)}
 // The visible pieces and the collider share impact state. Only debris
 // near an impact needs live rigid bodies.
 function fragile(o,kind,start){
   o.frag=kind;o.visual=plan.items.slice(start);
   for(const bit of o.visual)bit.owner=o;
   o.origin=[b.x,y,b.z];
   return o;
 }
 function partition(left,right,z,height=3.5){
   const x=(left+right)/2,w=right-left;
   const g=p(x,height/2,z,w,height,.075,0x95cfdf,"glass");
   b.windows.push(g);
   const start=plan.items.length;
   for(const h of [1.12,1.23])item(x,h,z,w,.045,.09,0xcef3ff);
   fragile(g,"partition",start);
   for(const s of [-1,1])item(x+s*w/2,height/2,z,.063,height,.1,ink);
   item(x,height,z,w,.082,.12,ink);
 }
 function display(x,z,vase){
   const stand=table(x,z,1.64,.98,oak,.74,true),start=plan.items.length;
   if(vase){
     for(const [dy,w,h,c] of [[.84,.38,.12,ink],[1.01,.49,.24,0x9ac7c5],[1.21,.39,.16,0xc0deda],[1.39,.21,.22,0xf7f6ed],[1.53,.28,.06,0xa98c58]])
       item(x,dy,z,w,h,w,c);
   }else{
     for(let j=0;j<7;j++)item(x+.028*Math.sin(j*3),.82+.083*j,z,.59,.076,.4,[ink,tone,linen,0xb95237][j%4]);
   }
   stand.payloads=[fragile(p(x,1.14,z,.59,.74,.48,ink,"loose"),vase?"vase":"books",start)];
 }
 const tower=b;
 function wallZ(x,a,b,c=wall){if(Math.abs(x)<.65&&tower.portals.has((a<0?3:1)+"/"+f))return;if(b>a)p(x,1.86,(a+b)/2,.15,3.72,b-a,c)}
 function door(l,r,z,x,name){
   if(use===1&&x-l>2.7)partition(l,x-.82,z,3.7);
   else wallX(l,x-.82,z);
   wallX(x+.82,r,z);
   p(x,3.16,z,1.64,1.12,.15,tone);
   for(const s of [-1,1])item(x+s*.84,1.3,z,.08,2.6,.22,ink);
   const o=p(x,1.3,z,1.64,2.6,.095,use===0||use===3?oak:ink,"door");
   b.doors.push(o);Object.assign(o,{name,open:false,slide:0});
 }
 let desk;
 function table(x,z,w,d,c=oak,h=.78,breakable=false){
   desk=p(x,h/2,z,w,h,d,c,"table");
   const start=plan.items.length;
   for(const a of [-1,1])for(const k of [-1,1])item(x+a*(w*.5-.11),h*.5,z+k*(d*.5-.11),.092,h,.092,ink);
   item(x,h,z,w+.08,.07,d+.08,c);
   if(breakable)fragile(desk,"table",start);
   return desk;
 }
 function chair(x,z,s,c=tone){
   const start=plan.items.length;
   item(x,.46,z,.61,.12,.54,c);item(x,.81,z+.25*s,.61,.72,.1,c);
   item(x,.22,z,.12,.44,.12,ink);item(x,.07,z,.54,.045,.47,ink);
   fragile(p(x,.58,z,.61,1.16,.59,c,"loose"),"chair",start);
 }
 function pc(x,z,s){
   const start=plan.items.length;
   item(x,1.03,z,.095,.47,.11,ink);item(x,1.29,z,1.01,.62,.08,ink);
   item(x,1.29,z+.047*s,.94,.55,.016,0x76caf1);
   item(x,.844,z+.38*s,.58,.028,.19,ink);
   item(x+.38,.85,z+.4*s,.093,.04,.125,ink);
   for(let k=0;k<3;k++)item(x-.17,1.45-.07*k,z+.059*s,.43-.072*k,.018,.005,linen);
   const screen=fragile(p(x,1.2,z,1.02,.81,.18,ink,"loose"),"screen",start);
   if(desk?.frag)(desk.payloads??=[]).push(screen);
   chair(x,z+1.07*s,s);
   return screen;
 }
 function bed(x,z,w=2.45){
   table(x,z,w,2,oak,.43);item(x,.56,z,w,.24,2,linen);
   item(x,.74,z+.33,w,.13,1.34,tone);item(x,1,z-.99,w,.92,.14,oak);
   for(const k of [-1,1])item(x+k*w*.24,.79,z-.64,w*.38,.2,.42,linen);
   item(x+w*.5+.52,.37,z-.6,.72,.74,.65,oak);item(x+w*.5+.52,1.04,z-.6,.34,.43,.34,0xffedb7);
 }
 function art(x,z,w,c,s=1){
   item(x,1.95,z,w,1.84,.07,ink);item(x,1.95,z+s*.05,w-.12,1.72,.045,linen);
   for(let j=0;j<5;j++)item(x+w*(j-2)*.147,1.95+.33*Math.sin(j+f),z+s*.085,w*.128,.62+.31*Math.cos(j),.025,j%2?c:oak,.3*Math.sin(j+i));
 }
 function sofa(x,z){
   table(x,z,3.6,1,tone,.48);item(x,.91,z+.43,3.6,.86,.16,tone);
   for(let j=-1;j<=1;j++)item(x+1.13*j,.59,z,1.09,.21,.83,linen);
   for(const s of [-1,1])item(x+s*1.72,.63,z,.18,.56,1,tone);
 }
 function exhibit(x,z){
   const index=plan.art.length,id=(index+f*5+b.index)%6;
   const size=index===1?1.26:1;
   p(x,.44,z,1.79,.88,1.75,ink,"prop");
   item(x,.82,z,1.83,.06,1.8,0xd5a153);
   item(x,.1,z,1.94,.14,1.94,0x394755);
   plan.art.push([id,x,.926,z,size,.37*index,.902]);
   item(x,3.52,z,1.56,.105,.32,fixtureTint("warm",0xffffe4));
 }
 const dz=variant*.26+rng()*.22, m=5.1+dz, width=4.1+variant*.41+rng()*.43;
 // Leave the landing at z=0 and the egress routes around both cores clear.
 if(!f){
   table(-4.7,3.25,width,1.12,tone,1.03);
   item(-4.7,1.4,3.27,1.05,.64,.15,ink);
   item(-4.7,1.4,3.36,.92,.53,.025,0x83d3df);
   item(-4.7,3.48,3.28,width,.14,.41,fixtureTint("warm",0xfff6c9));
 }
 if(use===0){
   // Apartments: entry vestibule, living / dining room, kitchen and bedrooms.
   door(-10.85,.08,m,-2.88,"卧室");wallZ(.08,m,10.88);
   bed(-6+dz,8.5,2.85);art(-6,m+.14,3,tone);
   sofa(5.75,7.3+dz);table(5.75,5.46,2.25,.85,oak,.38);
   table(7.4,9.96,5,.84,linen,.92);
   for(let k=0;k<6;k++)item(5.4+.82*k,2.21,10,.78,.87,.59,oak);
   item(5.9,.99,9.93,.91,.06,.58,0x69919e);item(5.9,1.17,10,.05,.38,.05,ink);
   if(f){table(-4.8,2.7,2.4,1.22,oak,.78,true);for(const k of [-1,1])chair(-4.8+k*.85,3.89,1)}
   door(-10.9,1,-7.39,-2.37,"书房");table(-6,-9.5,3.4,1.05,oak,.78,true);pc(-6,-9.45,1);
 }else if(use===1){
   officeSuite(b,f,plan,{item,table,chair,pc,art,door,wallX,wallZ,variant,dz});
 }else if(use===2){
   // Staggered exhibition walls create a continuous loop.
   plan.art=[];
   const a=3.05+dz;
   if(f)wallX(-8.2,-2.3,a,tone);wallX(2+dz,8.1,6.5,ink);
   if(f)art(-5.2,a-.14,4.18,b.accent,-1);
   art(5.48,6.63,3.79,0x934520);
   exhibit(-5.25,7.5);exhibit(5.66,8.8);
   partition(3.42,7.9,3.43,2.86);
   display(-1.74,-9.3,false);display(-6.37,5.46,true);display(8.44,4.25,(i+f)%2===0);
   door(1,10.8,-7.45,4.45,"展品库");
   wallZ(1,-10.8,-7.45);item(-5.2,3.58,7.5,.18,.13,5.2,ink);
 }else if(use===3){
   // Hotel: continuous guest corridor with doors on separate suites.
   wallZ(.03,4.45+dz,10.85);
   for(const s of [-1,1]){
     door(s<0?-10.8:(f?.03:2.21),s<0?.03:10.8,4.45+dz,s*(f?2.15+dz:3.77),"客房 "+(f+1)+(s<0?"01":"02"));
     bed(s*6,8.42,variant===1?3.31:2.19);
     table(s*8.77,6.2,1.26,.59,oak,.87);
     art(5.9*s,4.32+dz,2.28,tone,-1);
   }
   if(f)sofa(-5.78,-8.89);
   door(1.2,10.8,-7.43,3.8,"客房服务");wallZ(1.2,-10.85,-7.43);
   item(0,.025,2.32,20,.046,1.62,tone);
 }else{
   door(f?1.35:2.21,10.8,6.5+dz,f?3.02:4.02,"模型间");wallZ(f?1.35:2.21,6.5+dz,10.8);
   for(let j=0;j<3;j++){
     const x=-8.4+2.97*j;
     table(x,7+dz,2.36,1.56,oak,.88);
     item(x,1.07,7+dz,1.89,.085,1.22,linen,.18);chair(x,8.32+dz,1);
   }
   table(6.3,8.98,4.6,1.4,linen);
   for(let j=0;j<9;j++)item(4.7+.4*j,1.04,9,.3,.28+.061*j,.48,j%2?tone:ink);
   for(let j=0;j<4;j++)item(7+j*.77,1.65,3.8,.7,3.28,.6,j%2?oak:ink);
   art(6.7,6.35+dz,3.42,ink,-1);
 }
 // Alternative circulation at the back of the core. Keep both service
 // approaches clear even when the previous floor has a different partition.
 if(f){
   const u=-4.1+rng()*1.45;
   if(use===0){
     if(variant===0||variant===3){
       wallZ(1,-10.85,-7.39);door(1,10.8,-7.39,4.6+dz,"洗衣房");
       for(let j=0;j<2;j++){item(7.32+j*1.25,.69,-9.68,1.19,1.38,1.16,linen);item(7.32+j*1.25,.68,-9.07,.78,.78,.09,ink)}
     }else {
       wallZ(3.7+dz,2.19,4.64+dz,oak);
       table(5.75,-8.8,3.24,1.24,oak,.78,true);chair(5.78,-7.6,1);
     }
   }else if(use===1){
     if((variant===1||variant===3)&&!b.portals.has("3/"+f)){
       door(-10.88,.45,-7.48,u,"资料室");wallZ(.45,-10.85,-7.48);
       if(b.leases[f].k===1)wallX(2.6,9.8,5.72,tone);
     }else {
       if(b.leases[f].k===1)wallZ(1.9+dz,2.1,variant?5.18:8.2,ink);
       table(4.48,-9.5,4.81,1.28,linen,.78,true);
       pc(3.25,-9.6,1);pc(5.54,-9.6,1);
     }
   }else if(use===2){
     if(variant%2){wallZ(variant===1?-2.3:-8.2,3.05+dz,7.55,tone);wallX(2.82,8.22,1.63)}
     else {wallZ(1.7,4.3+dz,9.8);wallX(-7+dz,-2.6,-7.67);art(-4.82,-7.8,2.7,oak,-1)}
   }else if(use===3){
     if(variant===1||variant===2){
       wallZ(-4.18,m+.6,8.29,oak);wallZ(3.73,m+.69,8.85,oak);
     }else {
       wallZ(.1,-10.85,-7.49);door(-10.8,.1,-7.49,u,"休息室");
     }
   }else{
     if(variant%2){door(-10.8,.73,-7.45,u,"材料库");wallZ(.73,-10.8,-7.45)}
     else {wallX(-8.4,-3.4,4.62+dz);art(-5.84,4.49+dz,3.31,tone,-1)}
     for(let j=0;j<4;j++)item(-8+j*1.52,1.46,-10.21,1.45,2.92,.74,j%2?ink:oak);
   }
 }
 // Every side wing gets a usable perimeter bay. Deep lots have additional
 // cross-partitions so the outer end can be explored as a second room.
 for(const a of b.wings)if(a.f===f){
   const t=a.side%2;
   const furnish=(u,d,h,l,w,e,c)=>{
     const [X,Y,Z]=a.point(u,d,h);item(X-b.x,Y,Z-b.z,t?l:e,w,t?e:l,c);
   };
   const U=a.shift+a.span*(f%2?.33:-.33);
   if(a.depth>7){
     for(const k of [-1,1]){
       const [X,Y,Z]=a.point(a.shift+k*(a.span*.27+1.23),a.depth*.29,1.86);
       p(X-b.x,Y,Z-b.z,t?a.span*.54:.16,3.72,t?.16:a.span*.54,wall);
     }
   }
   const limits=[-1.76,0,1.76].map(k=>a.curve(clamp((U+k-a.shift)/a.span,-1,1)));
   const D=Math.min(a.depth*.62,Math.min(...limits)-.48);
   if(D<.53)continue;
   if(use===0||use===3){
     furnish(U,D,.45,2.86,.49,.73,oak);furnish(U,D,.74,2.83,.13,.75,linen);
     for(const k of [-1,1])furnish(U+k*1.28,D,.26,.14,.5,.61,ink);
   }else if(use===2){
     furnish(U,D,.51,.91,1.02,.91,wall);furnish(U,D,1.54,.65,1.05,.54,tone);
   }else{
     furnish(U,D,.84,3.51,.1,.71,oak);
     for(const k of [-1,1])furnish(U+k*1.43,D,.43,.13,.86,.61,ink);
     for(let j=0;j<7;j++)furnish(U-.57+j*.14,D,1.1,.115,.32+rng()*.18,.27,j%2?ink:tone);
   }
   furnish(U,D,3.5,3.12,.08,.19,fixtureTint("warm",0xffffee));
 }
 // Rugs and lighting follow the plan, with a different offset on every level.
 item(-4.95,.021,8.2,7.4,.035,3.97,tone);
 item(3.44,.023,-3.62,3.2,.04,3.8,0x768795);
 item(-3.18+dz,3.52,1.4,4.7,.12,.28,0xfff6df);
}

// Roof destinations occupy separate towers. The service ramp reaches a gap
// in the deck; the last metres of the ramp have clear headroom.
const skyPlaces=["露天停机坪","云端观景台","旋转餐厅","阻尼器展廊","空中花园","悬挑栈桥"];
const placeCodes=["HELIPORT","SKY DECK","ORBIT","PENDULUM","SKY GARDEN","OVERLOOK"];
const spinRate=.052;
function planRoofs(ranking,solid,slope,blocks){
 const available=ranking.filter(b=>b.h>=68&&b.h<232&&!b.buildingSite);
 const sites=[];
 for(let kind=0;kind<skyPlaces.length;kind++){
   const score=b=>{
     const separation=Math.min(130,...sites.map(a=>dist(a,b)));
     const lines=b.links.filter(l=>l.line&&Math.max(l.a.h,l.b.h)>b.h).length;
     return separation+b.h*(kind===3?1.25:.45)-lines*38;
   };
   const b=available.filter(b=>!b.place).sort((a,b)=>score(b)-score(a))[0];
   const {x,z,h}=b,y=h+6.4,r=[11.4,12,11.7,11.5,12.25,10.7][kind];
   const gap=(dx,dz)=>dx>1.25&&dx<7.6&&Math.abs(dz-2.62)<1.55;
   b.place={kind,y,r,gap};sites.push(b);
   const plate=solid(x,y-.18,z,2*r,.36,2*r,"slope");
   plate.surface=(a,c)=>Math.hypot(a-x,c-z)<=r&&!gap(a-x,c-z)?y:-Infinity;
   blocks.ramps.push(slope(x-.8,h,z+2.62,16.8,6.4,2.69));
   // A suspended bridge runs away from the dense side of the block.
   if(kind===5||kind===1){
     const sign=z<0?-1:1,reach=kind===5?18:9;
     b.place.sign=sign;b.place.reach=reach;
     solid(x,y-.17,z+sign*(r+reach/2-.34),3.4,.34,reach+1.1,"slab");
     solid(x,y-.2,z+sign*(r+reach),7.1,.4,5.5,"slab");
   }
   if(kind===3)solid(x,y+4,z-2.8,5.3,7.96,5.3,"wall");
 }
 for(const b of ranking){
   const rand=randomSequence(3581+7331*b.index);
   const side=b.zone===4&&(b.j>0||b.index===60)?0:1;
   b.profile={side:(side+(rand()>.5?2:0))%4,flip:rand()>.5?-1:1,
     split:.34+rand()*.49,bow:1.9+rand()*2.27,lean:rand()*.58+.22,
     cut:Math.min(34,b.h*(.085+rand()*.13)),style:b.index===60?0:b.index%4};
 }
 return sites;
}

// Upper convex envelope of the clearance samples. Bends are supported by
// return sheaves. A short level lead keeps both terminals outside parapets.
function routeCables(links,around){
 for(const {a,b,line,dx,dz} of links){
   if(!line)continue;
   const lead=(p,k,b)=>{
     const extra=b.place?b.place.r+.66-8.7:3.24;
     return {x:p.x+k*extra*dx,z:p.z+k*extra*dz,y:p.y+.18};
   };
   const A=lead(line.a,1,a),B=lead(line.b,-1,b);
   const n=Math.ceil(dist(A,B)*4),hull=[];
   for(let i=0;i<=n;i++){
     const t=i/n,x=mix(A.x,B.x,t),z=mix(A.z,B.z,t);
     let y=-100;
     if(i===0||i===n)y=i?B.y:A.y;
     else {
       for(const o of around(x,z,.54)){
         if(o.surface){

           const y0=Math.max(o.surface(x,z),o.surface(x+.48*dx,z+.48*dz),o.surface(x-.48*dx,z-.48*dz));
           if(Number.isFinite(y0))y=Math.max(y,y0+.85);
         }else y=Math.max(y,o.hi+.66);
       }
       if(Math.abs(z+198)<15&&Math.abs(x-335)<67)y=Math.max(y,28);
       if(Math.abs(z-158)<25&&Math.abs(x-427)<65)y=Math.max(y,35);
       if(Math.abs(x+510)<23&&Math.abs(z+160)<58)y=Math.max(y,27);
       if(arena.coords(x,z)[1]<25)y=Math.max(y,31);
     }
     while(hull.length>1){
       const m=hull[hull.length-1],l=hull[hull.length-2];
       if((y-m.y)*(m.i-l.i)<(m.y-l.y)*(i-m.i)-1e-6)break;
       hull.pop();
     }
     hull.push({x,y,z,i});
   }
   line.path=[line.a,...hull,line.b];
   line.length=0;
   for(let j=1;j<line.path.length;j++){
     const p=line.path[j-1],q=line.path[j];
     line.length+=Math.hypot(dist(p,q),p.y-q.y);
   }
 }
}
function cableAt(path,s){
 let a=path[0];
 for(const b of path.slice(1)){
   const len=Math.hypot(dist(a,b),a.y-b.y);
   if(s<=len){const t=s/len;return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)}}
   s-=len;a=b;
 }
 return a;
}

// Cut redundant routes. Cross-district cables are reserved for moderate
// elevation changes. Local transfers require a manual leap and a mantle.
function routePlan(buildings,links,lines,solid){
 const keep=new Set(links.filter(l=>l.line&&Math.abs(l.a.h-l.b.h)<=28&&!l.deck)
   .sort((a,b)=>dist(b.a,b.b)-dist(a.a,a.b)||b.level-a.level).slice(0,16));
 lines.length=0;
 for(let i=links.length-1;i>=0;i--){
   const l=links[i],{a,b,dx,dz,axis}=l;
   if(!l.line)continue;
   if(keep.has(l)){lines.push(l.line);continue}
   delete l.line;
   if(l.deck)continue;
   if(dist(a,b)===32&&(a.next===b||b.next===a)){
     const highest=Math.min(a.floors,b.floors)-1;
     const f=clamp(Math.max(a.seal,b.seal)+2,1,highest);
     const F=f+1<b.floors?f+1:f-1;
     a.portals.add(axis+"/"+f);b.portals.add((axis+2)+"/"+F);
     const landing=(x,z,y,len)=>solid(x,y-.16,z,dx?len:2.65,.32,dx?2.65:len,"slab");
     l.ledges=[landing(a.x+dx*12.3,a.z+dz*12.3,f*4,2.65),
       landing(l.x,l.z,2*(f+F),1.64),landing(b.x-dx*12.3,b.z-dz*12.3,F*4,2.65)];
     l.level=f;l.arrival=F;
   }else{
     links.splice(i,1);
     for(const bld of [a,b])bld.links.splice(bld.links.indexOf(l),1);
   }
 }
 // Only keep a closed core when an upper entrance can be reached. The
 // remaining dead ends are converted to walk-through vertical puzzles.
 const reached=new Set(buildings.filter(b=>b.seal<0));
 function expand(){
   let prev;
   do{
     prev=reached.size;
     for(const l of links){
       const {a,b}=l;
       if(l.ramp||l.line||l.pads){
         if(reached.has(a)||reached.has(b)){reached.add(a);reached.add(b)}
       }else if(l.drop){
         const top=l.drop.y===a.h?a:b;if(reached.has(top))reached.add(top===a?b:a);
       }else if(l.deck&&reached.has(a)&&l.level-1>b.seal)reached.add(b);
       else if(l.ledges){
         if(reached.has(a)&&l.arrival>b.seal)reached.add(b);
         if(reached.has(b)&&l.level>a.seal)reached.add(a);
       }
     }
   }while(prev!==reached.size);
 }
 expand();
 for(const b of [...buildings].sort((a,b)=>a.h-b.h)){
   if(reached.has(b)||b.index===60)continue;
   const f=b.seal;b.stairs[f]=true;b.seal=-1;b.bypass=f;
   reached.add(b);expand();
 }
 for(const b of buildings){
   b.atria=[];
   const reserve=(start)=>{
     if([29,49].some(f=>start<=f&&start+2>=f))return;
     if(b.links.some(l=>(l.deck||l.ledges)&&[start+1,start+2].includes(l.b===b?(l.arrival??l.level-1):l.level)))return;
     if(start<(b.owner?3:1)||start+2>=b.floors-(b.buildingSite?3:0)||b.atria.some(a=>Math.abs(a.f-start)<4))return;
     if(b.seal>=start&&b.seal<=start+1)return;
     const a={f:start,dir:(start+b.index)%2?1:-1,variant:(b.index+start)%3};
     b.atria.push(a);
     for(const f of [start,start+1])b.shaft[f]=b.stairs[f]=false;
   };
   if(b.bypass)reserve(Math.min(b.floors-3,b.bypass-1));
   for(let f=3+b.index%3;f<b.floors-2;f+=b.h>80?6:8)reserve(f);
   b.atria.sort((a,b)=>a.f-b.f);
   // Alternate paths even in towers whose service cores repeat every six floors.
   b.atria.forEach((a,i)=>{a.route=(b.index+2*i)%hallTypes.length});
   for(let j=0;j<b.atria.length;j++){
     const a=b.atria[j];
     if(a.route<9)continue;
     const last=Math.min(b.floors-(b.buildingSite?4:1),b.seal>=a.f?b.seal:b.floors);
     const rise=Math.min(last-a.f,...[29,49].filter(f=>f>a.f).map(f=>f-a.f-1),5+(b.index+a.f)%3);
     if(rise<5)continue;
     a.rise=rise;
     // A longer open shaft supersedes any short puzzle intersecting it.
     while(b.atria[j+1]?.f<=a.f+rise){
       const removed=b.atria.splice(j+1,1)[0];
       for(const f of [removed.f,removed.f+1])b.stairs[f]=true;
     }
   }
 }
}

const hallTypes=["挑空中庭","折返书廊","悬挑画廊","百叶风道","钟摆展厅","回字天井","双肩桁架","交错书塔","折线悬庭","备件仓","配重工坊","转轮档案厅"];
const liftMarks=["▲","◆","●","■"];
const liftLoad=c=>c.state.reduce((sum,on,i)=>sum+on*c.weights[i],0);
function liftPlate(c){
 if(c.ready)return "已解锁　↑  "+c.rise+" F";
 if(c.route===9)return "缺件   "+c.required.map(i=>c.state[i]?"✓":liftMarks[c.key[i]]).join("   ");
 if(c.route===10)return "配重   "+liftLoad(c)+" / "+c.target+" kg";
 // Looking into the hall (+Z), the left pedestal has the largest X.
 return "锁孔   "+[...c.key].reverse().map(i=>liftMarks[i]).join("  ");
}
function atriumRoom(b,a,f,part,grips){
 const {dir,variant}=a;
 const y=a.f*4,s=f-a.f,items=[];
 b.plans[f]={name:hallTypes[a.route],items};
 const c=[0xb38a62,0x78919f,0xc4b6a6,0x8a7466,0x929c9f][b.use];
 const item=(x,h,z,w,t,d,col)=>items.push([dir*x,h,z,w,t,d,col]);
 // The opposite half of the floor keeps a fire corridor and a shallow bay.
 item(-4.3,3.48,-8.46,6.4,.12,.25,fixtureTint("warm",0xffffee));
 item(4.6,1.36,-10.1,3.6,2.72,1.24,c);
 item(-.55,3.59,1.65,12,.11,.29,fixtureTint("warm",0xffffee));
 if(s)return;
 // Leave the central landing and the route through the void completely clear.
 if(a.route>=5){
   const pier=(x,z,h,w,d,col)=>part(dir*x,y+h-.2,z,w,.4,d,col,"ledge",true);
   const slate=0x344958,stone=0xdee2dc,bronze=0xa38d70;
   if(a.route<=8){
     // Tiles touch at the edge. Each 2 m rise needs a real handhold.
     const grid=[
       [[-2,0],[-2,1],[-1,1],[-1,0]],
       [[-2,0],[-1,0],[0,0],[1,0]],
       [[-1,0],[-1,1],[0,1],[1,1]],
       [[-2,0],[-1,0],[-1,1],[0,1]]
     ][a.route-5];
     a.path=grid.map(([x,z])=>[3.6*x,4.08+3.6*z]);
     a.path.forEach(([x,z],i)=>{
       const h=2+i*2;
       pier(x,z,h,3.6,3.6,[bronze,slate,stone,slate][i]);
       if(!i)part(x*dir,y+.8,z,3.52,1.6,3.52,slate,"wall",true);
       else for(const u of [-1,1])item(x+1.56*u,(h+11.72)/2,z+1.54,.042,11.72-h,.042,bronze);
       item(x,h-.14,z-1.815,3.48,.045,.036,0xfff5df);
     });
     const [ex,ez]=a.path[3];
     if(ez>6)pier(ex,4.08,8,3.6,3.6,slate);
     if(a.route===6)for(const x of [-5.4,-1.8,1.8])item(x,9.9,4.08,.12,2.7,3.64,bronze);
     a.pool={x:b.x+dir*7,z:b.z+7.65,y};
     for(const u of [-1,1]){
       item(7+u*2.38,.1,7.65,.16,.2,4.72,stone);
       item(7,.1,7.65+u*2.31,4.7,.2,.16,stone);
     }
     item(7,.035,7.65,4.6,.07,4.5,0x224356);
     b.plans[f].art=[[1,dir*7,.16,7.65,.8,.65,.8]];
   }else{
     const lift=part(0,y-.105,4.08,3.6,.22,3.6,slate,"lift",true);
     lift.inside=false;
     a.car={x:b.x,y:y+.005,z:b.z+4.08,base:y+.005,slab:lift,route:a.route,
       switches:[-7,2.6*dir,7].map((x,id)=>({x:b.x+x,z:b.z+(id===1?9.3:7.9),y,id}))};
     const car=a.car,seed=17*b.index+a.f*7;
     if(car.route===9){
       // Tool benches occupy the side bays, with one part stored by the entrance.
       const back=car.switches[seed%3];
       back.x=b.x+dir*8.65;back.z=b.z+3.6;
       const others=car.switches.filter(q=>q!==back);
       others[0].x=b.x-7.2*dir;others[0].z=b.z+7.1;
       others[1].x=b.x+2.6*dir;others[1].z=b.z+9;
     }
     car.rise=a.rise||2;car.top=car.base+4*car.rise;
     car.required=[seed%3,(seed+1)%3];
     car.weights=[3,5,7].map(n=>n+seed%4);
     car.target=car.required.reduce((sum,i)=>sum+car.weights[i],0);
     car.key=[0,1,2].map(i=>(seed+3*i)%4);
     car.initial=car.key.map((k,i)=>a.route===11?(k+1+(seed+i)%3)%4:0);
     car.state=[...car.initial];
     const height=car.rise*4+3.68;
     for(const u of [-1,1]){
       item(u*1.93,height/2,4.08,.14,height,.34,slate);
       item(u*1.93,height/2,3.88,.075,height,.05,0xfff9dc);
     }
     for(const q of car.switches)
       part(q.x-b.x,y+.47,q.z-b.z,1.22,.94,.86,slate,"slab",true);
   }
   return;
 }
 const galleryX=a.route===3||a.route===4?-3.45:7.86;
 const galleryZ=a.route===3||a.route===4?9.15:4.14;
 const X=galleryX*dir;
 part(X,y+.46,galleryZ,1.58,.92,1.58,0x162f46, "prop",true);
 item(galleryX,.86,galleryZ,1.62,.066,1.62,0xe1b575);
 b.plans[f].art=[[(b.index+f+a.route)%6,X,.968,galleryZ,1.08,.37,.81]];
 const z=[6.46,5.87,7.17][variant],dz=[1.46,2.05,-1.91][variant];
 a.z=z;a.exitZ=z+dz;
 function bookRow(start){
   const visual=items.slice(start),edge=(axis,s)=>Math.max(...visual.map(v=>s*v[axis]+v[axis+3]/2));
   const [l,n,d]=[0,1,2].map(i=>-edge(i,-1)),[r,t,e]=[0,1,2].map(i=>edge(i,1));
   const row=part((l+r)/2,y+(t+n)/2,(d+e)/2,r-l,t-n,e-d,0x38485d,"loose",true);
   Object.assign(row,{origin:[b.x,y,b.z],visual,frag:"books",shelf:true});
   for(const v of visual)v.owner=row;
 }
 const bay=(x,h,Z,w,t,d,col,type="ledge")=>part(x*dir,y+h-t/2,Z,w,t,d,col,type,true);
 if(a.route){
   galleryRoute(a,b,bay,item,grips,c,bookRow);
   return;
 }
 // Cabinet, gallery return, high service beam and the far reading balcony.
 bay(-7.5,2.16,z,4,2.16,3.52,c);
 for(let k=0;k<6;k++)item(-9.17+k*.668,1.07,z-1.777,.622,2.03,.045,k%2?c:0x956d50);
 item(-7.5,2.12,z-1.78,4.04,.08,.08,0x455766);
 bay(-3.62,4,z,3.76,.29,3.56,0xcdd4d6);
 bay(-3.62,4,(z-1.78+2.28)/2,2.16,.29,z-1.78-2.28,0xcdd4d6);
 bay(.14,6.18,z+dz,3.76,.57,3.22,0x7c8e9b);
 bay(5.72,8,z+dz,7.4,.34,3.28,0xdce1db);
 bay(5.32,8,(z+dz-1.64+2.28)/2,2.61,.34,z+dz-1.64-2.28,0xdce1db);
 for(const t of [-1,1]){
   item(.14+t*1.55,8.97,z+dz+1.28,.06,5.62,.06,0x516273);
   item(-3.62+t*1.64,1.86,z+1.43,.19,3.72,.19,0x394351);
   item(5.72+t*3.43,3.84,z+dz+1.28,.23,7.68,.23,0x6d767b);
 }
 // A suspended luminaire over the void offers a manual swing shortcut.
 const lampZ=variant===2?8.64:4.23;
 item(.44,7.09,lampZ,.16,.15,2.75,0x324653);
 item(.44,7.01,lampZ,.1,.047,2.58,fixtureTint("warm",0xfff6d8));
 for(const k of [-1,1])item(.44,9.38,lampZ+k*1.22,.04,4.56,.04,0x455364);
 grips.push({x:b.x+.44*dir,y:y+7.09,z:b.z+lampZ,axis:0,kind:"light",indoor:true});
 // Recessed wall shelves and an alternate route at the back of the hall.
 for(let i=0;i<3;i++){
   const h=2.2+2.1*i;
   bay(-5.9+4.58*i,h,9.96,4.1,.48,1.32,c);
   const first=items.length;
   for(let j=0;j<18;j++)item(-7.76+i*4.58+j*.219,h-.88,10.33,.18,1.18,.45,j%2?0x405263:c);
   bookRow(first);
 }
}

// Walkable solids are measured from the bottom of the three-storey void.
// These can all be solved without a jump pad. Positive X is mirrored per hall.
function galleryRoute(a,b,bay,item,grips,finish,bookRow){
 const chalk=0xe3e8e6,ink=0x273e50,brass=0xbc8949,oak=0xb17649,steel=0x8399a6;
 const start=(x,z,w,d)=>{
   bay(x,2.1,z,w,2.1,d,finish);
   for(let i=0;i<8;i++)item(x+w*((i+.5)/8-.5),1.04,z-d/2-.025,w/8-.033,1.97,.05,i%2?oak:finish);
   item(x,2.04,z-d/2-.04,w+.02,.085,.09,ink);
 };
 const beam=(x,y,z,w,d,c=chalk,t=.38)=>{
   const o=bay(x,y,z,w,t,d,c);
   item(x,y-t+.075,z-d/2-.019,w,.075,.038,brass);
   return o;
 };
 function cables(x,z,h,w){
   for(const side of [-1,1])item(x+w*.46*side,(11.72+h)/2,z,.048,11.72-h,.048,steel);
 }
 function library(x,z,w){
   for(let i=0;i<4;i++){
     const y=.5+i*.86;
     item(x,y,z,w,.095,.45,oak);
     for(let group=0;group<4;group++){
       const start=b.plans[a.f].items.length;
       for(let k=group*10;k<(group+1)*10;k++){
         const h=.49+.13*Math.sin(i*8+k);
         item(x+w*((k+.5)/40-.5),y+.05+h/2,z,w/40-.023,h,.35,[ink,steel,brass,finish][(k+3*i)%4]);
       }
       bookRow(start);
     }
   }
 }
 if(a.route===1){
   // Follow the two-sided bookcase, double back across the suspended mezzanine.
   start(-6.75,5.42,4,3.16);
   beam(-3.9,4,8.55,10.2,3.1,oak);
   library(-3.8,9.51,9.4);
   beam(-.64,6.08,5.61,3.68,2.78,ink);
   cables(-.64,4.39,6.08,3.68);
   beam(4.17,8,4.52,5.94,4.48);
   item(5.72,5.15,4.2,.38,5.02,.38,oak);
   item(5.72,1.32,4.2,.56,2.64,.56,ink);
 }else if(a.route===2){
   // A recessed frieze is long enough to traverse, but the first part is
   // covered. The player must hang below its edge to find standing room.
   start(-7.45,5.62,3.7,3.16);
   const lip=beam(-3.35,4,8.75,11.7,3.1);
   lip.traverse=true;
   bay(-5.86,6.54,8.86,6.72,1.55,3.32,ink);
   for(let i=0;i<17;i++){
     const h=.44+.75*(.5+.5*Math.sin(.68*i));
     item(-9+i*.39,5.74,h*.02+7.14,.23,h,.11,[brass,steel,chalk][i%3]);
   }
   beam(4.61,6.07,8.01,4.22,3.66,finish);
   beam(4.61,8,4.23,4.22,3.90);
   for(const x of [2.71,6.51])item(x,2.84,9.41,.16,5.68,.16,steel);
 }else if(a.route===3){
   // The plenum cuts through the middle gallery. Its grille leaves 1.22 m.
   start(-6.94,6.67,3.88,3.74);
   beam(0,4,6.5,10,2.96,steel);
   bay(-.38,6.4,6.5,4.7,1.18,3.13,ink);
   for(const side of [-1,1]){
     bay(-.38,5.24,6.5+1.42*side,4.7,1.24,.13,steel);
     for(let j=0;j<16;j++)item(-2.55+.29*j,5.8,6.5+1.61*side,.12,.99,.12,brass);
   }
   for(const x of [-2.42,-.3,1.68])item(x,5.17,6.5,.08,.058,2.47,fixtureTint("warm",0xffffee));
   beam(7.12,6.06,6.89,4.24,3.78);
   cables(7.12,8.57,6.06,4.24);
   beam(7.12,8,3.64,4.24,2.72,steel);
 }else{
   // Momentum route. Sprint across the void or swing from the light fitting.
   start(-7.96,6.49,3.12,3.74);
   beam(-4.18,4,6.5,4.44,3.3);
   beam(4.65,4.52,6.5,3.5,3.3,oak);
   beam(8,6.25,6.67,3.2,3.64,steel);
   beam(8,8,3.565,3.2,2.57);
   for(const x of [-4,4.7])for(const s of [-1,1])item(x,1.79,6.5+s*1.37,.17,3.58,.17,ink);
   for(const s of [-1,1])item(4.7,3.86,6.5+s*1.37,.17,.58,.17,ink);
   item(0,6.25,6.5,.27,.19,3,ink);
   item(0,6.14,6.5,.16,.05,2.76,0xfff6da);
   for(const k of [-1,1])item(0,9.02,6.5+k*1.33,.065,5.46,.065,brass);
   grips.push({x:b.x,y:a.f*4+6.15,z:b.z+6.5,axis:0,kind:"light",indoor:true});
 }
}
