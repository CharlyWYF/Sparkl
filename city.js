"use strict";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function randomSequence(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const districts=[
  {name:"白帆港",en:"MARINA",color:0x009baa},
  {name:"日冕工坊",en:"FOUNDRY",color:0xf1a221},
  {name:"青屿花园",en:"GARDENS",color:0x5ba477},
  {name:"棱镜湾",en:"PRISM",color:0x6756c2},
  {name:"中央商务区",en:"CENTRAL",color:0xf44119}
];
const STEP=32, HALF=11, LIMIT=637, GOAL=308, RED=0xff451b;
const sector=i=>i< -2?-1:i>2?1:0;
// Coastal terraces are set back from an independent, continuous high-water line.
function coastBend(x){
 return 41*Math.sin(x*.0085)+16*Math.sin(x*.0158+.45)+.00035*x*x;
}
function naturalQuay(x){
 const cape=(u,r,h)=>h*Math.exp(-(((x-u)/r)**2));
 return 137+coastBend(x)+7*Math.sin(.042*x)+3*Math.sin(.122*x+.31)+
   1.7*Math.cos(.29*x)+cape(-270,53,47)+cape(-46,40,43)+cape(351,25,22)+cape(501,32,14)+cape(74,30,25)+cape(116,53,72)+cape(426,45,39)-cape(193,46,22);
}
// Each berth follows a parallel quay wall, blended back to the rocky shore.
const berths=[[-493,53,1],[-342,86,0],[-184,64,2],[-65,92,0],[62,73,1],[218,101,2],[366,62,0],[506,80,1]].map(([x,len,variant])=>{
 const S=len/80,dir=variant===1?-1:1;
 const shore=Math.ceil(Math.max(...Array.from({length:len+1},(_,j)=>naturalQuay(x-len/2+j))));
 return {x,len,variant,dir,S,shore,z:shore+18,exit:x-dir*24*S};
});
function quay(x){
 let edge=naturalQuay(x);
 for(const b of berths){
   const d=Math.abs(x-b.x)-b.len/2;
   if(d>24)continue;
   const t=clamp(1-Math.max(0,d)/24,0,1);
   edge=Math.max(edge,mix(edge,b.shore,t*t*(3-2*t)));
 }
 return edge;
}
function ridge(x){return Math.min(x< -460?-245:-228,-233+coastBend(x)-13*Math.cos(x*.012))}
function portWater(x,z){return z>quay(x)}
// Low frequency terraces with locally correlated setbacks. The station and
// the two sports/museum entrances keep their surveyed coordinates.
function setbackAt(i){
 if(Math.abs(i)<4||Math.abs(i)>15)return 0;
 const noise=Math.sin(i*.78+.51)+.42*Math.sin(i*1.63);
 return noise<-.57?0:Math.round(9+5*(noise+.57));
}
function site(i,j){
  const x=i*STEP+sector(i)*(i>2?55:50)+sector(j)*12;
  const z=j*STEP+sector(j)*51-sector(i)*13-((j===-1||j===-2)?setbackAt(i):0);
  return {x:x+(i< -2?-5:0)+(j>3?7:j< -3?-7:0),
          z:z+(Math.abs(i)<=3?0:Math.round(coastBend(Math.trunc(i/2)*64+sector(i)*56)))};
}
let TIME=600;
const uses=["住宅","办公楼","博物馆","酒店","设计工作室"];
const hubs=[
  {name:"中央商务区",i:0,j:0,dx:-1,dz:-1,levels:[77,44,49,32]},
  {name:"东岸金融港",i:11,j:1,dx:1,dz:-1,levels:[68,54,39,27]},
  {name:"西湾商务区",i:-10,j:2,dx:-1,dz:-1,levels:[57,45,36,26]}
];
function business(i,j){
 for(const h of hubs){
   const u=(i-h.i)*h.dx,v=(j-h.j)*h.dz;
   if((u===0||u===1)&&(v===0||v===1))return {name:h.name,height:h.levels[u+2*v]};
 }
}
const district=(i,j)=>business(i,j)?4:j<0?(i<0?0:1):(i<0?2:3);
const cellKey=(i,j)=>i*1000+j;
function city(){
  const rand=randomSequence(732),buildings=[],grid=new Map(),links=[],hash=new Map(),panes=[],pads=[],lines=[],ladders=[],pits=[],drops=[];
  const at=(i,j)=>grid.get(cellKey(i,j));
  function nearest(x,z){
    let result=null,best=Infinity;
    for(const b of buildings){
      const d=(x-b.x)**2+(z-b.z)**2;
      if(d<best){best=d;result=b}
    }
    return result;
  }
  function register(o){
    for(let i=Math.floor(o.l/8);i<=Math.floor(o.r/8);i++)
      for(let j=Math.floor(o.n/8);j<=Math.floor(o.s/8);j++){
        const k=cellKey(i,j);
        if(!hash.has(k)) hash.set(k,[]);
        hash.get(k).push(o);
      }
    return o;
  }
  function around(x,z,r=1){
    const a=[];
    for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
      for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
        const set=hash.get(cellKey(i,j));
        if(set)for(const o of set)if(o.r>=x-r&&o.l<=x+r&&o.n<=z+r&&o.s>=z-r&&!o.broken&&(!o.touches||o.touches(x,z,r))&&!a.includes(o))a.push(o);
      }
    return a;
  }
  function solid(x,y,z,w,h,d,type="wall"){
    return register({x,y,z,w,h,d,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2,lo:y-h/2,hi:y+h/2,type});
  }
  function slope(x,y,z,len,rise,width,alongZ=false){
    const o=solid(x,y+rise/2,z,alongZ?width:len,Math.abs(rise)+.18,alongZ?len:width,"slope");
    Object.assign(o,{len,rise,width,alongZ,base:y});
    return o;
  }
  // Resettle the old inland blocks along an east-west waterfront, retaining core IDs.
  const terraces=[];
  for(let i=-16;i<=16;i++)for(let j=-4;j<=2;j++){
    if(Math.abs(i)===16&&j<-1)continue;
    if(Math.abs(i)>5)terraces.push([i,j]);
  }
  const outerRandom=randomSequence(1491);
  for(const ring of [false,true])for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){
    if((Math.max(Math.abs(u),Math.abs(v))>5)!==ring)continue;
    const [i,j]=Math.abs(u)>5||v>2||v< -4?terraces.shift():[u,v];
    const zone=district(i,j),{x,z}=site(i,j);
    const hub=business(i,j);
    const radius=Math.min(...hubs.map(a=>Math.hypot(i-a.i,j-a.j)));
    // Secondary peaks, transitional mixed-use blocks and low-rise precincts.
    const local=r=>Math.exp(-r*r/3);
    const secondary=[[3,2,27],[-4,-2,32],[1,4,16],[-2,-5,19],[5,0,14]]
      .reduce((acc,[u,v,boost])=>acc+boost*local(Math.hypot(u-i,v-j)*1.61),0);
    const rise=(radius<=1.1?13:radius<2.1?6:radius<3?2:0)+secondary;
    let floors=hub?.height??Math.max(5,Math.round(ring?7+outerRandom()**1.45*21:5+rand()**1.65*10+rise));
    const b={hub,x,z,i,j,zone,floors,h:floors*4,index:buildings.length,parts:[],ramps:[],windows:[],bridges:{},links:[],accent:districts[zone].color};
    b.curtain=zone===4?[48,61].includes(b.index):b.index%13===4;
    b.portals=new Set();
    b.use=zone===4?1:(b.index*3+zone+Math.abs(i*j))%5;
    b.buildingSite=zone!==4&&(zone===1&&b.index%4===0||b.index%19===0||b.index===80);
    b.obsidian=b.curtain||(!b.buildingSite&&(b.index%5===2||b.index===30||b.index===90));
    buildings.push(b);grid.set(cellKey(i,j),b);
  }
  // Renormalize the residential and mixed-use mass without flattening the peaks.
  const stock=buildings.filter(b=>!b.hub);
  let delta=3465-buildings.reduce((s,b)=>s+b.floors,0);
  while(delta)for(const b of stock)if(delta&&b.floors>5){b.floors+=Math.sign(delta);delta-=Math.sign(delta)}
  for(const b of buildings)b.h=b.floors*4;
  // Subdivide the vacated civic parcels. Keep the original street grid IDs stable.
  const parcels=[[-110,-43],[-110,-7],[-110,30],[108,-46],[108,-12],[108,22],[108,56],
    [-61,-101],[-27,-101],[12,-101],[54,-101],[-32,99],[4,104],[44,102],[157,141],[157,173]];
  for(const [x,z] of parcels){
    const index=buildings.length,zone=x<0?0:1,floors=8+(index*7)%15+(index%2);
    const b={index,zone,x,z,i:50+index*3,j:Math.round(z/32),infill:true,use:index%5,
      floors,h:floors*4,parts:[],ramps:[],windows:[],portals:new Set(),bridges:{},links:[],
      accent:districts[zone].color,curtain:index%7===0,buildingSite:false,obsidian:index%3===0};
    buildings.push(b);
  }
  const ranking=[...buildings].sort((a,b)=>b.h-a.h);
  assignCompanies(ranking);
  const target=ranking[2].h;
  // Every noncentral roof chooses one neighbor closer to the goal. Extra
  // routes create loops, with some streets deliberately left completely open.
  for(const b of buildings){
    const useX=b.i&&(!b.j||(b.index<121?rand():outerRandom())<.5);
    b.next=at(b.i-(useX?Math.sign(b.i):0),b.j-(useX?0:Math.sign(b.j)))||at(b.i,b.j-Math.sign(b.j));
    const rng=randomSequence((b.index+19)*13371);
    // A solid service floor interrupts both cores. Other interruptions
    // alternate between stairs and short open stretches of lift shaft.
    b.seal=b.index===60?31:b.zone===4?10+Math.floor(rng()*10):
      (b.index%3===1||b.index===110||b.index===9)?-1:2+Math.floor(rng()*(b.floors-2));
    if(b.infill){
      b.seal=-1;b.next=buildings.slice(0,225).reduce((c,d)=>dist(c,b)<dist(d,b)?c:d);
    }
    b.stairs=[];b.shaft=[];
    for(let f=0;f<b.floors;f++){
      const sealed=f===b.seal;
      b.shaft[f]=!sealed&&f<b.floors-1&&(f+b.index)%4<2;
      b.stairs[f]=!sealed&&(!b.shaft[f]||rng()<.36);
    }
  }
  at(0,1).next=at(-1,1);at(-1,1).next=at(-1,0);
  at(1,0).next=at(1,-1);at(1,-1).next=at(0,-1);
  function topAccessible(a,b){const top=a.h>b.h?a:b;return top.seal<0||top.links.some(l=>l.line||l.pads||l.ramp)}
  for(const ring of [false,true])for(const a of buildings)for(const axis of [0,1]){
    const b=at(a.i+1-axis,a.j+axis);
    if(!b||(Math.max(a.index,b.index)>=121)!==ring)continue;
    if(a.index===60)continue;
    const main=a.next===b||b.next===a;
    if(!main&&rand()<.52)continue;
    const dx=1-axis,dz=axis,x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    const skew=Math.abs(b.z-a.z-32*dz)+Math.abs(b.x-a.x-32*dx)>0;
    const min=Math.min(a.floors,b.floors), diff=b.h-a.h;
    const summit=b.index===60;
    const level=summit?(axis?40:38):min-1-Math.floor(rand()*Math.min(min-1,4));
    const link={a,b,x,z,dx,dz,level,axis};
    links.push(link);a.links.push(link);b.links.push(link);
    if(summit||rand()<(main?.22:.52)&&!skew&&level>=2){
      // Broken catwalks are staggered vertically. Neither end may be
      // immediately beside a sealed floor. The runner must jump the gap.
      const low=level-1;
      if(Math.abs(a.seal-level)>1&&Math.abs(b.seal-low)>1){
        a.portals.add(axis+"/"+level);b.portals.add((axis+2)+"/"+low);
        link.deck=[solid(x-3.85*dx,level*4-.14,z-3.85*dz,axis?2.8:2.3,.28,axis?2.3:2.8,"deck"),
                   solid(x+3.45*dx,low*4-.14,z+3.45*dz,axis?3:3.1,.28,axis?3.1:3,"deck")];
        if(summit||!main)continue;
      }
    }
    if(!skew&&Math.abs(diff)>=8&&topAccessible(a,b)&&(!main||(a.next===b?diff<0:diff>0))&&rand()<.63){
      const top=diff<0?a:b,low=diff<0?b:a,s=diff<0?1:-1;
      const pit={x:low.x-s*dx*8,y:low.h,z:low.z-s*dz*8};
      const drop={x:top.x+s*dx*9,y:top.h,z:top.z+s*dz*9,target:pit};
      pits.push(pit);drops.push(drop);link.drop=drop;
    }else if(!skew&&Math.abs(diff)<=8&&rand()<.55){
      link.ramp=slope(x,(a.h+b.h)/2-diff/2,z,10,diff,3.6,!!axis);
    }else if(!skew&&Math.abs(diff)<=4&&rand()<.66){
      link.pads=[a,b].map((c,k)=>{
        const s=k?-1:1,t=k?a:b;
        const p={x:c.x+s*dx*9,y:c.h,z:c.z+s*dz*9,dx:s*dx,dz:s*dz,target:t};
        pads.push(p);return p;
      });
    }else{
      const end=(c,s)=>({x:c.x+s*dx*8.7,y:c.h,z:c.z+s*dz*8.7});
      link.line={a:end(a,1),b:end(b,-1)};
      lines.push(link.line);
    }
  }
  routePlan(buildings,links,lines,solid);
  const districts3d=cityBlocks({at,buildings,solid,slope,links});
  function sculpture(x,y,z,size){
    const o=solid(x,y+.78*size,z,1.13*size,1.56*size,1.13*size,"loose");
    o.frag="sculpture";o.origin=[x,y,z];o.visual=[];
    for(let i=0;i<12;i++)o.visual.push([((i%2)-.5)*.42*size,(.25+Math.floor(i/4)*.5)*size,
      (Math.floor(i/2)%2-.5)*.42*size,.38*size,.45*size,.38*size,[0xc9c6ba,0x496071,0xb19564][i%3]]);
    return o;
  }
  for(const work of districts3d.museum.works)work.owner=sculpture(work.x,9,work.z,2.67);
  districts3d.byCell=at;
  const sites=planRoofs(ranking,solid,slope,districts3d);
  for(const b of buildings){
    const {x,z,h,floors,parts,accent}=b;
    // Reserve actual walkable storeys for encounters. Time trials may
    // only start where two consecutive climbs are possible in this tower.
    b.security=new Map();
    const clear=f=>f<floors-1&&f!==b.seal&&f!==29&&f!==49&&
      !b.atria.some(a=>f>=a.f&&f<=a.f+(a.rise||2));
    for(let n=6+(b.index%3);n<floors-1;n+=10){
      const band=Array.from({length:10},(_,i)=>n+i);
      const trial=band.find(f=>clear(f)&&f+2<floors&&f+1!==b.seal&&f+1!==29&&f+1!==49&&
        [f,f+1].every(k=>b.stairs[k]||b.shaft[k]));
      const lock=band.find(f=>clear(f)&&Math.abs(f-(trial??-10))>2&&
        ![...b.security.keys()].some(k=>Math.abs(k-f)<=2));
      if(trial!=null)b.security.set(trial,"trial");
      if(lock!=null)b.security.set(lock,"lock");
    }
    // Each electrified storey has an independent maintenance route.
    const serviceRandom=randomSequence(194027+b.index*7187);
    b.service=new Map();
    for(let f=18;f<floors-1;f++){
      if(!clear(f)||b.service.has(f-1)||b.atria.some(a=>a.f===f+1)||f===28||f===48||
         serviceRandom()>(f>=49?.66:.44))continue;
      b.service.set(f,null);b.stairs[f]=b.shaft[f]=false;
    }
    function part(px,y,pz,w,t,d,col,type="wall",inside=false){
      const o=solid(x+px,y,z+pz,w,t,d,type);
      o.col=col;o.inside=inside;o.structure=true;parts.push(o);return o;
    }
    if(ranking.indexOf(b)<3){
      b.portals.add("0/"+target/4);
      part(12.5,target-.16,0,3,.32,4.2,0xff6933,"deck");
      for(const side of [-1,1])part(12.48,target+.06,side*2,3,.12,.12,0xffedac,"rim");
    }
    buildWings(b,districts3d,part,solid);
    // Functional roof lips on close blocks. Recessed streets have no such shortcut.
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const next=at(b.i+dx,b.j+dz);
      if(!next||b.links.some(l=>l.ramp&&(l.a===next||l.b===next))||Math.abs(next.x-x)+Math.abs(next.z-z)>32.01)continue;
      part(dx*11.875,h-.19,dz*11.875,dx?1.75:16,.38,dz?1.75:16,0xd5dfe2,"rim");
    }
    const white=0xe9eef1, graphite=0x364752;
    for(let f=0;f<=floors;f++){
      const y=f*4;
      const hall=b.atria.find(a=>f>=a.f&&f<=a.f+(a.rise||2));
      if(f){
        // Leave only two service openings. The central lobby stays level.
        for(const [l,r,n,d] of [[-11,11,-11,-5.6],[-11,11,-2,hall&&f>hall.f?2.28:11],[-11,-6.4,-5.6,-2],[-.6,7.4,-5.6,-2],[10.6,11,-5.6,-2]])
          part((l+r)/2,y-.14,(n+d)/2,r-l,.28,d-n,white,"storey");
        if(hall?.rise&&f>hall.f){
          // Walkable galleries flank the express lift on every intermediate storey.
          for(const sign of [-1,1])part(sign*6.46,y-.14,6.62,9.08,.28,8.68,white,"slab");
          part(0,y-.14,8.51,3.84,.28,4.9,white,"slab");
        }
        if(hall&&f>hall.f){
          part(0,y-.14,10.98,22,.28,.04,white,"slab");
        }
        if(!b.stairs[f-1])part(-3.5,y-.14,-3.8,5.8,.28,3.6,white,"slab");
        if(!b.shaft[f-1])part(9,y-.14,-3.8,3.2,.28,3.6,white,"slab");
      }
      if(f===floors)break;
      if(b.stairs[f]){
        b.ramps.push(slope(x-4.4,y,z-4.7,4,2,1.8),slope(x-4.4,y+4,z-2.9,4,-2,1.8));
        b.ramps.at(-2).stair=true;
        b.ramps.at(-1).returnFlight=true;
        part(-1.5,y+1.9,-3.8,1.8,.2,3.6,0xbac5c9,"slab");
      }else part(-6.31,y+1.85,-4.7,.22,3.7,1.8,graphite,"shutter",true);
      if(!b.shaft[f]&&!b.shaft[f-1])part(7.44,y+1.35,-3.8,.14,2.7,2.2,graphite,"shutter",true);
      part(-3.5,y+1.86,-1.96,5.88,3.72,.12,white,"wall",true);
      part(-.59,y+1.86,-3.8,.15,3.72,3.68,accent,"wall",true);
      part(-3.5,y+1.86,-5.66,5.88,3.72,.12,white,"wall",true);
      part(9,y+1.86,-5.65,3.22,3.72,.15,graphite,"wall",true);
      part(9,y+1.86,-1.96,3.22,3.72,.12,graphite,"wall",true);
      for(const side of [-1,1])part(7.4,y+1.86,-3.8+side*1.45,.16,3.72,.72,graphite,"wall",true);
      part(7.4,y+3.2,-3.8,.16,1,2.26,accent,"wall",true);
      if(hall)atriumRoom(b,hall,f,part,districts3d.grips);else floorPlan(b,f,part);
      for(const art of b.plans[f].art||[])art.owner=sculpture(x+art[1],y+art[2],z+art[3],art[4]);
      for(let side=0;side<4;side++){
        const S=side<2?1:-1,alongZ=side%2===0;
        function facade(u,height,len,t,d,col,type){
          if(b.obsidian&&type==="concrete"&&height===1.86&&(side%2===0||Math.abs(u)<7))col=0x101725;
          return part(alongZ?10.91*S:u,y+height,alongZ?u:10.91*S,alongZ?d:len,t,alongZ?len:d,col,type);
        }
        const wing=b.wings.find(a=>a.f===f&&a.side===side);
        const door=!!wing||f===0||b.portals.has(side+"/"+f);
        const siteOpen=b.buildingSite&&f>=floors-3;
        const ribbon=(f+side+b.index)%4===0;
        const shutter=side===((b.index+1)%4);
        if(!b.curtain&&!siteOpen&&!door&&!ribbon&&shutter&&![2,-2].some(k=>b.portals.has(side+'/'+f+'/'+k))){
          facade(0,1.86,22,3.72,.29,white,"concrete");
          continue;
        }
        for(let k=-2;k<=2;k++){
          const u=k*4.36;
          if(wing&&Math.abs(u-wing.shift)+2.15<=wing.span+.15)continue;
          if(siteOpen||door&&k===0||b.portals.has(side+"/"+f+"/"+k))continue;
          if(b.curtain){
            const g=facade(u,1.86,4.36,3.72,.075,0x89afcf,"glass");
            g.side=side;g.id=panes.length;panes.push(g);b.windows.push(g);
          }else if((!shutter&&(k===0&&f%3!==0||ribbon&&Math.abs(k)<2))||f===0&&Math.abs(k)===1){
            // Open recessed loggias are real routes, not breakable wall tiles.
            facade(u,3.39,4.36,.66,.32,white,"concrete");
            facade(u,.16,4.36,.32,.34,0xb5bdc9,"concrete");
          }else{
            facade(u,1.86,4.36,3.72,.29,white,"concrete");
          }
        }
        for(const u of [-10.8,-6.54,-2.18,2.18,6.54,10.8]){
          if(b.curtain||siteOpen||Math.abs(u)>10)facade(u,1.86,Math.abs(u)>10?.39:.13,3.74,.34,b.curtain?graphite:white);
        }
      }
    }
    // Locate an accessible bay after furniture, walls and both landings exist.
    // Keep a clear route to the cross-aisle on BOTH floors, and split just
    // the ceiling plate at the chosen opening. A flush trapdoor closes above.
    for(const [f] of b.service){
      const y=4*f;
      const blocked=(u,v,extra,h)=>{
        for(const o of around(x+u,z+v,extra)){
          if(o.lo>=y+h-.02||o.hi<=y+.02||o.type==="storey"||o.type==="slope"&&o.surface)continue;
          if(o.type==="slab"&&o.hi===y+4)continue;
          return true;
        }
        return false;
      };
      const sites=[];
      for(const u of [-9.65,-7.3,-4.4,-1.65,1.4,4.2,6.3,9.5]){
        for(const v of [9,7,5,3.2,1.14,-1.1]){
          if(blocked(u,v,.68,6.1))continue;
          let valid=true;
          for(let d=.15;d<Math.abs(v);d+=.46)if(blocked(u,Math.sign(v)*d,.35,6.1)){valid=false;break}
          if(valid)sites.push([u,v]);
        }
      }
      const deep=sites.filter(a=>a[1]>2);
      const choices=deep.length?deep:sites;
      const [u,v]=choices[Math.floor(serviceRandom()*choices.length)]||[2.46,1.13];
      const cover=parts.find(o=>o.type==="storey"&&o.hi===y+4&&o.l<x+u&&o.r>x+u&&o.n<z+v&&o.s>z+v);
      const l=cover.l-x,r=cover.r-x,n=cover.n-z,s=cover.s-z;
      cover.broken=true;parts.splice(parts.indexOf(cover),1);
      for(const [a,c,d,e] of [[l,u-.6,n,s],[u+.6,r,n,s],[u-.6,u+.6,n,v-.6],[u-.6,u+.6,v+.6,s]]){
        part((a+c)/2,y+3.86,(d+e)/2,c-a,.28,e-d,white,"storey");
      }
      const hatch=solid(x+u,y+3.86,z+v,1.2,.28,1.2,"hatch");
      const ladder={x:x+u,z:z+v,base:y,y:y+4,kind:"service",b,hatch,exit:-Math.sign(v)};
      b.service.set(f,ladder);ladders.push(ladder);
    }
    for(let start=0;start<floors;start++)if(b.shaft[start]&&!b.shaft[start-1]){
      let end=start+1;
      while(b.shaft[end])end++;
      ladders.push({x:x+8.83,z:z-3.8,base:start*4,y:end*4,kind:"shaft",b});
    }
    // Each service connection keeps at least one permanent way up.
    const shafts=ladders.filter(o=>o.b===b&&o.kind==="shaft");
    for(const o of b.ramps)if(o.stair){
      o.backup=shafts.find(a=>a.base<=o.base&&a.y>=o.base+4);
    }
    for(const a of shafts){
      a.backups=b.ramps.filter(o=>o.stair&&o.backup===a);
    }
    if(b.buildingSite)ladders.push({x:x+8.6,z:z-6.56,y:h+13.35,base:h,kind:"crane",b});
    if(!b.place)for(const s of [-1,1]){
      part(s*6.6,h+.72,s*6.5,3.4,1.44,2.25,0xd4dce0,"vent");
      part(s*5,h+.46,-s*5,3,.92,.55,RED,"prop");
    }
    // Low street barriers and underpasses leave an unobstructed center lane.
    part(13,.51,-5,.68,1.02,3.3,RED,"prop");
    part(-5,1.68,-13,4.2,1.0,.45,accent,"prop");
    for(const s of [-1,1])part(-5+2*s,.6,-13,.18,1.2,.4,graphite);
  }
  routeCables(links,around);
  const marina=harborPlan(solid,slope);
  const halls=buildings.flatMap(b=>b.atria);
  const cars=halls.map(a=>a.car).filter(Boolean),pools=halls.map(a=>a.pool).filter(Boolean);
  return {marina,cars,pools,target,sites,ranking,districts3d,buildings,links,panes,pads,lines,ladders,pits,drops,nearest,around,at,solid};
}
const slopeY=(o,x,z)=>o.surface?o.surface(x,z):o.base+o.rise*(.5+clamp(((o.alongZ?z-o.z:x-o.x)/o.len),-.5,.5));

// The first switchback on the north ridge is reachable on foot.
function foothill(x,z){
 return Math.max(0,ridge(x)-z)*(.36+.08*Math.cos(x*.045));
}
function harborPlan(solid,slope){
 const decks=[],boats=[],ramps=[],steps=[],cabins=[],fittings=[];
 const dock=(x,z,w,d,y=.1)=>decks.push(solid(x,y-.36,z,w,.72,d,"dock"));
 // Moor broadside, with a direct side gangway beside the cabin.
 for(const berth of berths){
   const {x,z,len,dir,variant,S,exit}=berth;
   dock(x,z-16,len+3,5.2);
   boats.push(berth);
   const run=13.4-6.25*S;
   ramps.push(slope(exit,.1,z-13.4+run/2,run,3.45*S-.1,3.25,true));
   const deck=(u,h,l,w)=>solid(x+dir*u*S,h*S-.32,z,l*S,.64,w*S,"yacht");
   deck(-37,1.22,5.8,11.1);deck(-3,3.45,63,13.1);
   deck(31,3.45,7,9.6);deck(36,3.45,5,5.1);
   if(dir===1&&S>=.8){
     const b={x:x-21*S-2,z:z-6.5,y:3.45*S,
       name:["西湾号","白鹭号","潮汐号","东岬号"][cabins.length],
       trim:[0x346087,0x1a7969,0x995234,0x694e81][cabins.length]};
     cabins.push(b);
     const h=3.25*S-.43;
     const wall=(u,v,w,d,H=h,c=0xe1e6ea)=>{
       const o=solid(b.x+u,b.y+H/2,b.z+v,w,H,d,"wall");
       fittings.push([o.x,o.y,o.z,w,H,d,c]);
     };
     wall(6,3.1,8,.16,h,b.trim);wall(6,10,8,.16);
     wall(2,4.55,.16,2.9);wall(2,9.35,.16,1.3);
     wall(10,6.55,.16,7);wall(8,4.05,.16,1.9);wall(8,8.5,.16,3);
     wall(9.28,6,1.05,1.72,1,0x274353);
     b.locker=solid(b.x+8,b.y+h/2,b.z+6,.15,h,2,"wall");
     fittings.push([b.x+5,b.y+Math.min(1.7,h-.85),b.z+3.27,4.14,1.68,.23,0x152535],
       [b.x+5,b.y+h-.06,b.z+7.4,3.1,.09,.25,0xfff4d7]);
   }
   let base=3.45;
   for(const [u,h,l,w] of yachtLevels(variant)){
     deck(u,h,l,w);
     // Aft companionway between each pair of sundecks.
     const left=u-l/2;
     const n=Math.ceil((h-base)*S/.265);
     for(let k=0;k<n;k++){
       const y=mix(base,h,(k+1)/n);
       steps.push(solid(x+dir*(left-3.9+(k+.5)*3.9/n)*S,y*S-.13,z+2.24*S,3.9*S/n+.006,.26,1.35*S,"step"));
     }
     base=h;
   }
   const ramp=slope(x-dir*39*S,.1,z-(13.4+5.96*S)/2,13.4-5.96*S,1.22*S-.1,2.4,true);
   ramps.push(ramp);
   for(const s of [-1,1])for(let i=0;i<12;i++){
     const y=(1.22+(i+1)*2.23/12)*S;
     steps.push(solid(x+dir*(-37.95+(i+.5)*3.45/12)*S,y-.13,z+s*4.12*S,.29*S,.26,1.7*S,"step"));
   }

 }
 return {decks,boats,ramps,steps,cabins,fittings};
}
function yachtLevels(v){
 return [[-2,6.7,52,12.25],[-1,9.93,43,11],[1,13.08,32,9.64],...(v===1?[]:[[0,16,22,8]])];
}
