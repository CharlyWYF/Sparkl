"use strict";
// Coordinates are in metres. Each street ends on another street. Where two
// terraces step past each other, intersect the shared spine at two different T's.
function streetPlan(w){
 const roads=[],walks=[],crossings=[],parks=[],trees=[],seats=[],pierPaths=[];
 const street=(width,...points)=>roads.push({width,points});
 const path=(width,...points)=>{const line={width,points};walks.push(line);return line};
 const civic=[[0,-100,86,13],[0,106,66,23],[-104,0,21,57],[105,0,28,53],[101,67,10,6],[-112,-67,4,11]];
 const lots=w.buildings.map(b=>[b.x,b.z,13.5,13.5]).concat(civic);
 const columns=Array.from({length:33},(_,k)=>w.at(k-16,0));
 const edges=new Map();
 function spine(x,...heights){
   if(!edges.has(x))edges.set(x,[]);
   edges.get(x).push(...heights);
 }
 function row(l,r,z,width=4.8){
   street(width,[l,z],[r,z]);spine(l,z);spine(r,z);
 }
 // The old town, with narrower lanes at the arena arcade.
 for(const {i,x,z} of columns){
   const left=x-16,right=x+16;
   for(let j=Math.abs(i)===16?-1: -2;j<=3;j++){
     if(i===2&&j>-2&&j<3){path(4,[left,z+j*32-16],[76,z+j*32-16]);continue}
     if(j===3&&i===-3)continue; // The last quay here is only a pedestrian walk.
     const south=j===3,central=Math.abs(i)<=2;
     const center=z+j*32-16-(j<0?setbackAt(i):j===0?setbackAt(i)/2:0);
     row(left,right,center,south&&!central?5.8:4.8);
     if(j<3&&j>=-1&&(i+j)%3===0)crossings.push([left+4.8,center,4.7]);
   }
 }
 // North station forecourt and routes around (not through) the four landmarks.
 row(-135,-80,-80,5.8);row(80,135,-80,5.8);
 row(-135,-80,80,5.8);row(80,135,80,5.8);
 row(-135,135,-123,6);
 for(const x of [-94,94])street(6,[x,-123],[x,-80]);
 path(3,[76,-80],[76,80]);
 // The two hillside rows are offset by another seven metres. A ridge drive
 // skirts the uppermost row; switchbacks cross only the matching pairs.
 const upper=columns.filter(b=>Math.abs(b.i)<16);
 const high=x=>Math.max(ridge(x)+6,Math.min(...upper.map(b=>b.z-204+.45*Math.max(0,Math.abs(x-b.x+19)-17))));
 const crest=[];
 for(let x=-602;x<=602;x+=4)crest.push([x,high(x)]);
 street(7,...crest);
 for(const b of upper){
   const {i,x,z}=b,l=x-28-(i===4||i===-3?7:0),r=x+4-(i===3||i===-4?7:0);
   if(Math.abs(i)>2)row(l,r,z-131,5.4);
   else row(l,r,-131,4.6);
   const next=w.at(i+1,0);
   if(next&&next.x-x===32&&next.z===z){
     const u=r-7;
     street(4.6,[u,high(u)],[u,z-167],[r,z-159],[r,z-131]);
     path(3.4,[l-3.5,z-163],[r+28.5,z-163]);
     if(Math.abs(i)>2){
       const end=z-80-Math.max(setbackAt(i),setbackAt(i+1));
       street(5.6,[r,z-131],[r,z-122],[r+12,end-8],[r+12,end]);
     }
     else spine(r,-123);
   }
 }
 // Tie both ends of the hill road back into the lower districts.
 for(const s of [-1,1]){
   const end=w.at(s*15,0),x=602*s;
   const u=end.x+16*s,v=u-12;
   row(Math.min(x,v),Math.max(x,v),end.z-131,6);
   row(Math.min(x,u),Math.max(x,u),end.z-80-setbackAt(end.i),6);
   spine(x,high(x));
 }
 row(-147,-92,-134,5);row(68,123,-131,5);
 spine(-147,-118);spine(-92,-123);spine(123,-144);
 // Broad parkways close the seaward loops. Leave the slim western cap
 // and the mall's over-water terrace to pedestrians.
 const coastDrive=x=>(quay(x-12)+2*quay(x-6)+3*quay(x)+2*quay(x+6)+quay(x+12))/9-18;
 function coastal(xs,junctions){
   const points=xs.map(x=>[x,coastDrive(x)]);
   street(6.6,...points);
   for(const [x,z] of points)if(junctions.includes(x))spine(x,z);
 }
 function avenue(a,b,junctions){
   const xs=new Set(junctions);
   for(let x=a;x<=b;x+=4)xs.add(x);
   xs.add(b);coastal([...xs].sort((a,b)=>a-b),junctions);
 }
 avenue(-583,-231,[-583,-487,-423,-359,-295,-231]);
 street(5.8,[80,80],[80,coastDrive(80)]);
 avenue(80,583,[135,199,263,327,391,455,519,583]);
 for(const [x,z] of edges){
   const lo=Math.min(...z),hi=Math.max(...z);
   if(x===80)continue;
   if(hi>lo)street(4.8,[x,lo],[x,hi]);
 }
 // A walking route connects every gangway to a street across the lawns.
 for(const boat of w.marina.boats){
   const x=boat.x,shore=quay(x);
   const nearest=columns.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);
   const start=nearest.z+80;
   pierPaths.push(path(3.4,[x,start],[x,shore-3]));
   if(x<-231||x>80)crossings.push([x,coastDrive(x),6.6,Math.atan2(coastDrive(x+2)-coastDrive(x-2),4)]);
 }
 // Each park has a loop and a through path, with exits at the parkway or promenade.
 function garden(name,x,z,rx,rz,exits){
   const loop=[];
   for(let k=0;k<=64;k++){
     const a=k*Math.PI/32,r=1+.11*Math.sin(3*a)+.045*Math.sin(5*a);
     loop.push([x+rx*Math.cos(a)*r,z+rz*Math.sin(a)*r]);
   }
   path(2.9,...loop);
   for(const [u,v] of exits)path(3,[x,z],[x*.55+u*.45+Math.sign(v-z)*4,(z+v)/2],[u,v]);
   parks.push({name,x,z,rx,rz});
 }
 garden("西山森林公园",-499,-179,72,30,[[-575,high(-575)],[-477,high(-477)],[-402,high(-402)]]);
 garden("山麓花园",-353,-209,32,10,[[-372,high(-372)],[-321,high(-321)]]);
 garden("东岭公园",453,-197,86,19,[[353,high(353)],[444,high(444)],[535,high(535)]]);
 garden("落日草坪",-267,127,24,26,[[-256,84],[-274,quay(-274)-4]]);
 garden("海风公园",106,120,22,25,[[111,80],[80,146],[111,quay(111)-4]]);
 garden("帆影花园",422,158,24,19,[[418,126],[442,quay(442)-4]]);
 // Short paths run between the northern terraces, aligned with real underpasses.
 for(const {i,x,z} of upper)if(Math.abs(i)>2){
   path(2.6,[x-12,z-131],[x-6,z-106],[x,z-80-setbackAt(i)]);
 }
 // Keep plantings clear of terminals, tower entrances, runners and all paths.
 const segments=[];
 for(const {width,points} of roads.concat(walks))for(let k=1;k<points.length;k++){
   const [x,z]=points[k-1],[u,v]=points[k],dx=u-x,dz=v-z;
   segments.push({x,z,dx,dz,d2:dx*dx+dz*dz,r:width*.5,
     l:Math.min(x,u)-10,h:Math.max(x,u)+10,n:Math.min(z,v)-10,s:Math.max(z,v)+10});
 }
 function clear(x,z,r){
   if(z>quay(x)-8-r||z<ridge(x)+r)return false;
   for(const [u,v,a,b] of lots)if(Math.abs(u-x)<a+r&&Math.abs(v-z)<b+r)return false;
   for(const s of segments){
     if(x<s.l||x>s.h||z<s.n||z>s.s)continue;
     const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.d2||1),0,1);
     if((x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2<(r+s.r)**2)return false;
   }
   return !parks.some(p=>Math.hypot(x-p.x,z-p.z)<6+r);
 }
 const random=randomSequence(730);
 for(const p of parks)for(const side of [-1,1])for(let k=-2;k<=2;k++){
   const x=p.x+k*p.rx*.32,z=p.z+side*p.rz*.68;
   if(clear(x,z,2))seats.push({x,z,side});
 }
 for(let u=-630;u<=630;u+=9)for(let v=-270;v<300;v+=9){
   const x=u+random()*6,z=v+random()*6;
   if(!clear(x,z,3)||seats.some(p=>Math.hypot(p.x-x,p.z-z)<4))continue;
   const lawn=parks.some(p=>((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<.81);
   const grove=.32+.17*Math.sin(.067*x+.093*z)+.16*Math.cos(.09*x-.07*z);
   if(random()<(lawn?.12:grove+.08))trees.push({x,z,h:3.8+random()*5,tall:random()<.38});
 }
 // Small groves frame the park paths; preserve the open central lawns.
 for(const p of parks)for(let k=0;k<150;k++){
   const a=random()*Math.PI*2,r=.55+random()*.73;
   const x=p.x+Math.cos(a)*p.rx*r,z=p.z+Math.sin(a)*p.rz*r;
   if(!clear(x,z,2.15)||seats.some(t=>Math.hypot(t.x-x,t.z-z)<2.7))continue;
   if(trees.every(t=>(t.x-x)**2+(t.z-z)**2>26))
     trees.push({x,z,h:4+random()*3.7,tall:k%5===1});
 }
 return {roads,walks,pierPaths,lots,parks,trees,seats,crossings};
}

// Bake road markings and turf once, so junctions have one surface even from
// very high viewpoints. A smaller chart uses the same geometry for both maps.
function streetCanvas(plan,chart=false){
 const canvas=document.createElement("canvas"),scale=chart?2:3.2;
 canvas.width=1280*scale;canvas.height=640*scale;
 const c=canvas.getContext("2d");
 c.setTransform(scale,0,0,scale,640*scale,320*scale);
 const {roads,walks,lots,trees,parks,crossings}=plan;
 c.lineCap=c.lineJoin="round";
 function disc(x,z,r,col){
   c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();
 }
 function stroke(lines,color,extra=0,width=0){
   c.strokeStyle=color;
   for(const line of lines){
     c.beginPath();c.lineWidth=width||line.width+extra;
     for(const [x,z] of line.points)c.lineTo(x,z);
     c.stroke();
   }
 }
 if(chart){c.fillStyle="rgba(240,247,252,.22)";c.fillRect(-640,-320,1280,640)}else{c.fillStyle="#769459";c.fillRect(-640,-320,1280,640)}
 if(!chart){
   const rand=randomSequence(369);
   for(let i=0;i<5100;i++)disc(rand()*1280-640,rand()*640-320,rand()*14,rand()<.5?"#3c6f4016":"#ded87016");
   for(const p of parks){
     c.save();c.translate(p.x,p.z);c.scale(p.rx,p.rz);
     disc(0,0,.95,"#93ad5b83");c.restore();
   }
 }
 c.fillStyle=chart?"rgba(24,36,45,.15)":"#bac1bf";
 for(const [x,z,a,b] of lots)c.fillRect(x-a-.7,z-b-.7,a*2+1.4,b*2+1.4);
 stroke(walks,chart?"rgba(24,36,45,.19)":"#897856",.44);
 stroke(walks,chart?"rgba(24,36,45,.3)":"#d9c7a3");
 for(const {x,z} of parks){
   disc(x,z,6,chart?"rgba(24,36,45,.13)":"#f3dfb3");
   disc(x,z,5.1,chart?"rgba(24,36,45,.08)":"#b59b7d");
   disc(x,z,4.65,chart?"rgba(24,36,45,.21)":"#e0cdb0");
 }
 if(chart){
   stroke(roads,"rgba(24,36,45,.62)",.45);
   c.globalCompositeOperation="destination-in";c.fillStyle="#000";c.beginPath();
   for(let x=-640;x<=640;x+=2)c.lineTo(x,ridge(x));
   for(let x=640;x>=-640;x-=2)c.lineTo(x,quay(x));
   c.closePath();c.fill();
   return canvas;
 }
 stroke(roads,"#bfbdac",3.3);
 stroke(roads,"#e5e4d7",.62);
 stroke(roads,"#424d58");
 c.setLineDash([2.25,2]);c.lineCap="butt";
 stroke(roads,"#f8efd7",0,.21);
 c.setLineDash([]);
 // Clear striping across intersections, then add marked pedestrian crossings.
 for(const {points,width} of roads){
   for(const [x,z] of [points[0],points.at(-1)])disc(x,z,width*.5,"#424d58");
 }
 for(const [x,z,width,angle=0] of crossings){
   c.save();c.translate(x,z);c.rotate(angle);
   c.fillStyle="#424d58";c.fillRect(-1.45,-width/2,2.9,width);
   c.fillStyle="#f8f5e7";
   const n=Math.floor((width-.9)/1.66);
   for(let k=-n;k<=n;k++)c.fillRect(-1.02,k*.83-.21,2.04,.42);
   c.restore();
 }
 for(const {x,z,h,tall} of trees){
   const r=h*(tall?.29:.55),shade=c.createRadialGradient(x,z,0,x,z,r);
   shade.addColorStop(0,"#152c25a0");shade.addColorStop(1,"#22342d00");disc(x,z,r,shade);
 }
 return canvas;
}

function streetGround(light,w,box,commit){
 const plan=w.streets=streetPlan(w);
 plan.chart=streetCanvas(plan,true);
 const surface=new THREE.CanvasTexture(streetCanvas(plan));
 surface.flipY=false;surface.anisotropy=8;
 const ground=new THREE.ShaderMaterial({
   defines:{STREETS:1},vertexShader:boxVS,fragmentShader:boxFS,
   uniforms:{...light.basic.uniforms,streetImage:{value:surface}}
 });
 for(let x=-656;x<656;x+=2){
   const shore=(quay(x)+quay(x+2))/2;
   box(x+1,-5,(shore-350)/2,2,10,350+shore-.98,0x676f76);
 }
 commit(ground);
 // Slatted timber pavilions alternate with low flower terraces. Both leave
 // the through path open. Their solid surfaces can be vaulted or climbed.
 const random=randomSequence(899);
 for(const [i,{x,z}] of plan.parks.entries()){
   const stone=0xe5deca,bronze=0x574840;
   if(i%2){
     for(const side of [-1,1]){
       for(const u of [-1,1]){
         box(x+side*3,1.54,z+u*2.5,.23,3.08,.23,bronze);
         w.solid(x+side*3,1.54,z+u*2.5,.23,3.08,.23);
       }
       box(x+side*3,3.06,z,.21,.28,6.7,stone);
       box(x+side*3,.27,z,.84,.54,3.6,stone);
       box(x+side*3,.56,z,.88,.075,3.66,0xa27647);
       w.solid(x+side*3,.3,z,.88,.6,3.66,"prop");
     }
     for(let j=-9;j<=9;j++)box(x,3.26,z+j*.35,8.2,.18,.15,j%3?0xc69056:0xaa7546);
     w.solid(x,3.22,z,8.2,.29,6.55);
   }else{
     for(const side of [-1,1]){
       const px=x+3.6*side;
       box(px,.25,z,1.8,.5,4.4,stone);box(px,.54,z,1.5,.16,4.1,0x475f34);
       w.solid(px,.34,z,1.8,.68,4.4,"prop");
       for(let k=0;k<52;k++)box(px+random()*1.34,.65+random()*.16,z+random()*3.9-1.95,.26,.24,.28,
         [0x819b45,0xffbc50,0xfff2cb,0x587044][k%4],random(),random(),random());
     }
   }
 }
 for(const {x,z,side} of plan.seats){
   for(let i=-1;i<=1;i++)box(x,.48,z+i*.21,2.4,.09,.175,0xad8358);
   box(x,.8,z+.29*side,2.4,.36,.085,0xbc9267);
   for(const k of [-1,1])box(x+k*.92,.23,z,.09,.46,.58,0x32404b);
   w.solid(x,.45,z,2.4,.9,.65,"prop");
 }
}
