"use strict";
// A separate short-range projection keeps the athlete's hands out of walls.
// Build the ribbon from the two transformed edge endpoints over the last
// 145 ms. No geometry or shader materials are allocated during a swing.
function bladeRibbon(stage){
 const N=32,geometry=new THREE.BufferGeometry(),index=[];
 const pos=new THREE.BufferAttribute(new Float32Array(N*6),3).setUsage(THREE.DynamicDrawUsage);
 const uv=new THREE.BufferAttribute(new Float32Array(N*4),2).setUsage(THREE.DynamicDrawUsage);
 for(let i=0;i<N-1;i++){const j=i*2;index.push(j,j+1,j+2,j+2,j+1,j+3)}
 geometry.setIndex(index);geometry.setAttribute("position",pos);geometry.setAttribute("uv",uv);
 const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
   uniforms:{tone:{value:new THREE.Color()}},
   vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform vec3 tone;
   void main(){
     float outer=exp(-abs(st.x-.96)*38.);
     float arc=pow(st.x,2.1)*.73+outer*1.35+.24*exp(-abs(st.x-.67)*64.);
     gl_FragColor=vec4(mix(tone,vec3(1.),outer*.88)*1.42,arc*pow(st.y,1.18));
   }`
 });
 const ribbon=new THREE.Mesh(geometry,material);ribbon.frustumCulled=false;ribbon.visible=false;
 ribbon.renderOrder=3;stage.add(ribbon);
 const points=Array.from({length:N},()=>({a:V(),b:V(),t:0}));
 let cursor=0,length=0,previous=null,last=-1;
 return (weapon,t,active)=>{
   if(weapon!==previous||t<last||t-last>.2){length=cursor=0;previous=weapon}
   last=t;ribbon.visible=false;
   if(!weapon?.userData.edge)return;
   if(active){
     const a=points[cursor];a.t=t;
     weapon.updateWorldMatrix(true,false);
     a.a.copy(weapon.userData.edge[0]).applyMatrix4(weapon.matrixWorld);
     a.b.copy(weapon.userData.edge[1]).applyMatrix4(weapon.matrixWorld);
     length=Math.min(N,length+1);cursor=(cursor+1)%N;
   }
   while(length&&t-points[(cursor-length+N)%N].t>.145)length--;
   if(length<2)return;
   for(let i=0;i<length;i++){
     const q=points[(cursor-length+i+N)%N],y=1-(t-q.t)/.145;
     pos.setXYZ(i*2,q.a.x,q.a.y,q.a.z);pos.setXYZ(i*2+1,q.b.x,q.b.y,q.b.z);
     uv.setXY(i*2,0,y);uv.setXY(i*2+1,1,y);
   }
   pos.needsUpdate=uv.needsUpdate=true;material.uniforms.tone.value.setHex(weapon.userData.flare);
   geometry.setDrawRange(0,6*(length-1));ribbon.visible=true;
 };
}

function makeHands(renderer,cam,worldLight){
 const stage=new THREE.Scene(),view=new THREE.PerspectiveCamera(70,1,.018,4);
 const ambient=new THREE.HemisphereLight(0xe2f5ff,0x788394,1.68);stage.add(ambient);
 const sun=new THREE.DirectionalLight(0xfff3de,2.15);sun.position.set(4,7,-5);stage.add(sun);
 const fabric=new THREE.MeshStandardMaterial({color:0x263340,roughness:smoothArchitecture?.17:.86});
 const rubber=new THREE.MeshStandardMaterial({color:0x111820,roughness:smoothArchitecture?.17:.68});
 const band=new THREE.MeshStandardMaterial({color:0xd94824,roughness:smoothArchitecture?.17:.55});
 const seam=new THREE.MeshStandardMaterial({color:0xc9c5b8,roughness:smoothArchitecture?.17:.7});
 const leather=new THREE.MeshStandardMaterial({color:0x394250,roughness:smoothArchitecture?.17:.57});
 const weave=document.createElement("canvas");weave.width=weave.height=128;
 const ctx=weave.getContext("2d"),rand=randomSequence(790);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const s=Math.round(207+rand()*28+18*Math.cos((x+(y%4<2?0:2))*Math.PI/2));
   ctx.fillStyle="rgb("+s+","+s+","+s+")";ctx.fillRect(x,y,1,1);
 }
 const textile=new THREE.CanvasTexture(weave);
 textile.wrapS=textile.wrapT=THREE.RepeatWrapping;textile.repeat.set(3,2);textile.anisotropy=4;
 for(const mat of [fabric,leather,rubber]){
   mat.map=textile;mat.bumpMap=textile;mat.bumpScale=.00043;
 }
 const ball=new THREE.SphereGeometry(1,16,12);
 // Swept asymmetric cross sections. Rings carry a bend about the local X axis.
 function shell(sections,res=24,power=.84){
   const vertices=[],uv=[],indices=[],g=new THREE.BufferGeometry();
   const signed=x=>Math.sign(x)*Math.pow(Math.abs(x),power);
   sections.forEach(([x,y,z,w,h,a=0],i)=>{
     for(let j=0;j<=res;j++){
       const t=(j%res)*2*Math.PI/res,u=w*signed(Math.cos(t)),v=h*signed(Math.sin(t));
       vertices.push(x+u,y+v*Math.cos(a),z+v*Math.sin(a));
       uv.push(j/res,i/(sections.length-1));
       if(i&&j){
         const k=i*(res+1)+j;
         indices.push(k-res-2,k-res-1,k,k-res-2,k,k-1);
       }
     }
   });
   // Seal both ends, including the morph target, with independent flat normals.
   for(const end of [0,sections.length-1]){
     const offset=vertices.length/3,[x,y,z]=sections[end];
     vertices.push(x,y,z);uv.push(.5,.5);
     for(let j=0;j<res;j++){
       const k=(end*(res+1)+j)*3;
       vertices.push(vertices[k],vertices[k+1],vertices[k+2]);
       uv.push(.5+.5*Math.cos(j*2*Math.PI/res),.5+.5*Math.sin(j*2*Math.PI/res));
       const a=offset+j+1,b=offset+(j+1)%res+1;
       indices.push(offset,end?a:b,end?b:a);
     }
   }
   g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
   g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();return g;
 }
 function add(parent,geometry,material){
   const o=new THREE.Mesh(geometry,material);parent.add(o);return o;
 }
 function piping(parent,points,r,material){
   const path=new THREE.CatmullRomCurve3(points.map(a=>V(...a)));
   return add(parent,new THREE.TubeGeometry(path,points.length*4,r,6,false),material);
 }
 // Build one articulated glove and mirror it. The digits follow three joint arcs.
 const gloveRig=new THREE.Group();
 add(gloveRig,shell([
   [0,0,-.06,.001,.001],[0,.002,-.054,.043,.015],[0,.003,-.044,.053,.022],
   [-.001,.003,-.022,.054,.026],[-.004,.001,.001,.052,.028],
   [-.003,0,.025,.045,.025],[0,-.001,.048,.036,.022],[0,0,.076,.036,.025]
 ]),fabric);
 add(gloveRig,shell([[0,.021,-.048,.035,.002],[0,.022,-.04,.045,.008],
   [0,.024,-.022,.046,.008],[0,.023,.003,.041,.007],[0,.022,.023,.03,.003],
   [0,.021,.027,.025,.001]],20,.64),leather);
 for(const s of [-1,1])piping(gloveRig,[[s*.046,.016,-.041],[s*.043,.022,-.019],
   [s*.036,.024,.002],[s*.023,.024,.024],[s*.024,.02,.047]],.00085,rubber);
 for(let k=0;k<3;k++){
   const z=-.009+k*.007;
   piping(gloveRig,[[.008,.032,z],[.022,.031,z-.003],[.032,.029,z-.008]],.00125,k===0?band:seam);
 }
 for(let j=0;j<4;j++){
   const x=[-.038,-.012,.014,.038][j],len=[.091,.099,.091,.076][j];
   const rootZ=[-.044,-.049,-.045,-.034][j],r=[.0138,.014,.013,.0118][j];
   function digit(closed){
     const rings=[];
     let y=.005,z=rootZ,angle=0;
     for(let k=0;k<=24;k++){
       const f=k/24,arc=u=>.5+.5*Math.tanh(u*22);
       angle=closed?.46+1.22*arc(f-.32)+1.04*arc(f-.68):.12+j*.061+.37*arc(f-.43)+.19*arc(f-.73);
       if(k){y-=Math.sin(angle)*len/24;z-=Math.cos(angle)*len/24}
       const radius=r*(1.04-.24*f)*(k>=21?Math.sqrt(1-((k-21)/3)**2):1)*
         (1+.08*Math.cos(5*Math.PI*f)-(k===10||k===17?.096:0));
       rings.unshift([x+(j-1.5)*f*(closed?.001:.008),y,z,radius,radius*1.04,-angle]);
     }
     return shell(rings,14,.9);
   }
   const open=digit(false),closed=digit(true);
   open.morphAttributes.position=[closed.attributes.position];
   open.morphAttributes.normal=[closed.attributes.normal];
   const finger=add(gloveRig,open,leather);finger.name="digit"+j;
   const pad=add(gloveRig,ball,rubber);
   pad.position.set(x,.021,rootZ+.006);pad.scale.set(r*.95,.009,.016);
   pad.rotation.x=-.24;
 }
 // Opposing thumb, with a separate thenar panel and an offset distal joint.
 const thumb=new THREE.Group();thumb.name="thumb";gloveRig.add(thumb);
 thumb.position.set(-.038,-.006,.012);
 add(thumb,shell([
   [.016,-.041,-.078,.001,.001,-.42],[.012,-.04,-.075,.012,.012,-.58],
   [.004,-.038,-.068,.015,.014,-.59],[-.009,-.035,-.055,.016,.015,-.64],
   [-.017,-.03,-.042,.016,.016,-.6],[-.02,-.019,-.025,.019,.018,-.48],
   [-.014,-.009,-.007,.021,.018,-.38],[.002,0,.01,.02,.016,-.27],
   [.013,0,.019,.009,.012]],18),leather);
 piping(thumb,[[-.031,-.01,-.009],[-.036,-.021,-.032],[-.029,-.034,-.052],[-.014,-.043,-.069]],.00083,rubber);
 const cuff=(from,to,w,h,mat)=>add(gloveRig,shell([
   [0,0,from,w-.003,h-.003],[0,0,from+.002,w,h],
   [0,0,to-.002,w,h],[0,0,to,w-.003,h-.003]],32,.88),mat);
 cuff(.036,.079,.041,.031,rubber);
 cuff(.04,.047,.042,.032,band);
 cuff(.049,.069,.043,.033,leather);
 cuff(.069,.075,.042,.032,fabric);
 const joint=add(gloveRig,ball,rubber);
 joint.position.set(0,0,.066);joint.scale.set(.041,.031,.036);
 for(const s of [-1,1])piping(gloveRig,[[s*.037,.01,.06],[s*.03,.024,.06],[s*.019,.032,.06],[0,.033,.06]],.001,band);
 const hands=[-1,1].map(side=>{
   const palm=new THREE.Group(),rig=gloveRig.clone();
   palm.scale.x=side;palm.add(rig);stage.add(palm);
   palm.userData={rig,thumb:rig.getObjectByName("thumb"),digits:[0,1,2,3].map(j=>rig.getObjectByName("digit"+j))};
   return palm;
 });
 // Weapon coordinates are in hand space. Cache shared models per finish.
 const library=new Map();
 // Brushed metal with a fine, directional roughness map. The city pass
 // supplies screen-space colour, while the key light tracks the world sun.
 const grain=new Uint8Array(128*128*4),noise=randomSequence(2845);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const n=147+42*Math.sin(x*5.8)+noise()*50+16*Math.sin(x*2.3+y*.07);
   grain.set([n,n,n,255],4*(y*128+x));
 }
 const brush=new THREE.DataTexture(grain,128,128);
 brush.wrapS=brush.wrapT=THREE.RepeatWrapping;brush.repeat.set(2,.65);
 brush.needsUpdate=true;
 const paintSpace={value:new THREE.Matrix4()},paintA={value:new THREE.Color()},paintB={value:new THREE.Color()},paintC={value:new THREE.Color()};
 const paintMode={value:0},paintAxis={value:V(0,1,0)};
 const backdrop={value:null},resolution={value:new THREE.Vector2()},available={value:0};
 function finish(color,metalness,roughness,opacity=1){
   const m=new THREE.MeshPhysicalMaterial({color,metalness,roughness:smoothArchitecture?Math.min(roughness,.18):roughness,roughnessMap:smoothArchitecture?null:brush,
     clearcoat:smoothArchitecture?.96:.63,clearcoatRoughness:.13,transparent:opacity<1,opacity,side:THREE.DoubleSide});
   m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,{hwView:backdrop,hwSize:resolution,hwHasView:available});
     Object.assign(shader.uniforms,{paintSpace,paintA,paintB,paintC,paintAxis,paintMode});
     shader.vertexShader=`varying float enamelPos;uniform mat4 paintSpace;uniform vec3 paintAxis;
`+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
       enamelPos=dot((paintSpace*modelMatrix*vec4(transformed,1.)).xyz,paintAxis);`);
     shader.fragmentShader="varying float enamelPos; uniform vec3 paintA,paintB,paintC;uniform float paintMode;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
       #include <color_fragment>
       float enamelT=clamp(enamelPos,0.,1.);
       vec3 enamel=mix(mix(paintA,paintB,smoothstep(0.,.55,enamelT)),paintC,smoothstep(.5,1.,enamelT));
       float coverage=paintMode*smoothstep(.12,.27,roughness)*(1.-smoothstep(.395,.43,roughness));
       diffuseColor.rgb=mix(diffuseColor.rgb,enamel,coverage*.81);
     `);
     shader.fragmentShader="uniform sampler2D hwView; uniform vec2 hwSize; uniform float hwHasView;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 ray=reflect(-normalize(vViewPosition),normal);
       float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
       vec3 sky=mix(vec3(.04,.066,.092),vec3(.54,.74,.92),smoothstep(-.31,.38,ray.y));
       vec2 uv=gl_FragCoord.xy/hwSize;
       vec2 sampleUV=clamp(mix(uv+.034*normal.xy,vec2(.5)+.46*ray.xy,metalnessFactor),.002,.998);
       vec3 bounce=mix(sky,texture2D(hwView,sampleUV).rgb,hwHasView*.78);
       outgoingLight+=enamel*coverage*(.09+.17*edge);
       outgoingLight+=bounce*(.08+.31*metalnessFactor+.27*edge)*(.36+diffuseColor.rgb);
       outgoingLight+=vec3(.72,.87,1.)*pow(max(0.,dot(ray,normalize(vec3(.24,.66,.71)))),48.)*.46;
       #include <opaque_fragment>`);
   };
   return m;
 }
 // Bead-blasted alloy: broad highlights and fixed, object-space grain.
 // Keep the sharp screen reflection used for polished blades off this finish.
 function satinMetal(color,metalness,roughness,tint){
   const m=new THREE.MeshStandardMaterial({color,metalness,roughness:smoothArchitecture?.17:roughness});
   m.customProgramCacheKey=()=>"satin-alloy";
   m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,{paintA,paintMode,tint:{value:tint}});
     shader.vertexShader="varying vec3 alloyPos;\n"+shader.vertexShader.replace("#include <begin_vertex>",
       "#include <begin_vertex>\n alloyPos=position;");
     shader.fragmentShader="varying vec3 alloyPos;uniform vec3 paintA;uniform float paintMode,tint;\n"+
       shader.fragmentShader.replace("#include <color_fragment>",`
         #include <color_fragment>
         vec3 p=fract(floor(alloyPos*1420.)*vec3(.1031,.1030,.0973));
         p+=dot(p,p.yzx+33.33);
         float grain=(fract((p.x+p.y)*p.z)-.5)*(1.-smoothstep(.00045,.002,length(fwidth(alloyPos))));
         diffuseColor.rgb=mix(diffuseColor.rgb,paintA,tint*paintMode)*(.99+.17*grain);
       `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>\n roughnessFactor=${smoothArchitecture ? ".17" : "clamp(roughnessFactor+.085*grain,.4,.84)"};`)
       .replace("#include <opaque_fragment>",`
         float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
         outgoingLight+=diffuseColor.rgb*(.13+.14*rim)+vec3(.026,.033,.041)*rim;
         #include <opaque_fragment>`);
   };
   return m;
 }
 const steel=finish(0xaac2d5,.82,.39),nickel=finish(0xebf6ff,.94,.2),blued=finish(0x40566b,.77,.43);
 const ice=finish(0x74cffe,.21,.21,.49),plasma=finish(0xfa8358,.23,.29,.56);
 const alloys=[finish(0x50697c,.67,.38),steel,finish(0xd8a967,.78,.33),finish(0xda542c,.73,.34)];
 const rim=new THREE.DirectionalLight(0x97dcff,1.45);rim.position.set(-4,1,4);stage.add(rim);
 const inverse=new THREE.Quaternion();
 const warmSun=new THREE.Color(0xffab68),daySun=new THREE.Color(0xfff8ed);
 const trail=bladeRibbon(stage);
 const glow=color=>new THREE.MeshBasicMaterial({color});
 const blue=glow(0x7feaff),hot=glow(0xff6133),jade=glow(0x87ffb5);
 const cube=new THREE.BoxGeometry(),ring=new THREE.TorusGeometry(.018,.0045,7,16);
 function model(item){
   const name=item.name,q=item.quality||0,key=name+q+(item.gradient?"-gradient":"");
   if(library.has(key))return library.get(key);
   const root=new THREE.Group();library.set(key,root);
   const trim=alloys[q],light=name==="霜刃"?blue:name==="虹吸镰"?jade:name==="光刃"?hot:blue;
   function put(x,y,z,w,h,d,mat,spin=0,shape=cube){
     const m=new THREE.Mesh(shape,mat);
     m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=spin;root.add(m);return m;
   }
   const rod=(x,y,w,h,m,a=0)=>put(x,y,0,w,h,w,m,a);
   if(item.eagle){
     // Side-profile extrusions give the slide, receiver and grip separate
     // bevels, with a luminous folding crest keyed to the inspection pose.
     root.position.set(-.014,-.009,-.045);
     const steel=satinMetal(0xa8b1b7,.72,.55,.57);
     const blued=satinMetal(0x485460,.62,.62,.08);
     const gilt=satinMetal(0xe0b068,.76,.46,0),gold=glow(0xffcd59);
     function profile(coords,w,m){
       const sh=new THREE.Shape();
       coords.forEach(([z,h],i)=>i?sh.lineTo(-z,h):sh.moveTo(-z,h));sh.closePath();
       const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelThickness:.003,bevelSize:.003,bevelSegments:2});
       g.translate(0,0,-w/2);g.rotateY(Math.PI/2);
       const part=new THREE.Mesh(g,m);root.add(part);return part;
     }
     profile([[-.051,.08],[.041,.075],[.085,-.103],[.001,-.11]],.05,rubber);
     profile([[-.26,.065],[.046,.065],[.054,.101],[-.28,.101]],.052,blued);
     const slide=profile([[-.293,.109],[.05,.109],[.05,.149],[.028,.159],[-.266,.159],[-.293,.143]],.061,steel);
     for(const s of [-1,1]){
       put(.034*s,.111,-.12,.004,.004,.33,gilt);
       for(let i=0;i<7;i++)put(.034*s,.133,.029-i*.009,.004,.03,.004,blued).rotation.x=-.24;
       for(let i=0;i<3;i++)put(.034*s,.131,-.251+i*.022,.004,.018,.009,blued).rotation.x=-.35;
       put(.035*s,.133,-.11,.003,.019,.055,blued);
       for(const h of [-1,1])put(.037*s,.133,-.11+.009*h,.004,.003,.024,gilt).rotation.x=h*.56;
       for(let i=0;i<7;i++)put(.029*s,-.091+i*.018,.034-i*.004,.005,.006,.063,blued);
       put(.032*s,.092,-.013,.005,.009,.025,gilt);
     }
     put(0,-.109,.043,.064,.014,.095,steel).rotation.x=-.09;
     put(0,.021,-.072,.034,.011,.085,blued);
     put(0,.045,-.111,.036,.058,.009,blued).rotation.x=.14;
     put(0,.051,-.063,.014,.034,.01,gilt).rotation.x=-.35;
     for(let j=0;j<8;j++)put(0,.16,-.233+j*.017,.038,.006,.009,rubber);
     put(0,.106,-.122,.062,.007,.313,rubber);
     put(0,.163,-.268,.009,.016,.02,blued);
     put(0,.17,-.267,.007,.004,.011,gold);
     for(const s of [-1,1])put(.017*s,.164,.021,.014,.018,.018,blued);
     put(0,.132,-.298,.016,.016,.006,rubber,0,ball);
     put(0,.132,-.298,.96,.96,.95,gilt,0,ring);
     const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
     const c=canvas.getContext("2d"),seed=randomSequence(732);
     c.translate(128,128);c.globalCompositeOperation="lighter";
     const plume=c.createRadialGradient(0,0,1,0,0,120);
     for(const [stop,color] of [[0,"#ffffff"],[.13,"#fff6bb"],[.31,"#ffb12a94"],[.69,"#ed540f35"],[1,"#c8300000"]])plume.addColorStop(stop,color);
     c.fillStyle=plume;c.fillRect(-128,-128,256,256);
     for(let j=0;j<44;j++){
       c.rotate(seed()*Math.PI*2);c.beginPath();c.moveTo(2,-3-seed()*12);
       c.lineTo(38+seed()*87,0);c.lineTo(0,4+seed()*8);c.closePath();c.fill();
     }
     const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
     flash.position.set(0,.132,-.366);root.add(flash);
     const crest=new THREE.Group();root.add(crest);crest.position.set(.035,.185,-.13);
     const radiant=new THREE.MeshBasicMaterial({color:0xffc256,transparent:true,depthWrite:false,side:THREE.DoubleSide});
     for(const side of [-1,1])for(let j=0;j<6;j++){
       const feather=new THREE.Shape();
       feather.moveTo(.019,.004);feather.lineTo(.047,.011);
       feather.lineTo(.14-j*.013,.028);feather.lineTo(.091-j*.009,.007);feather.closePath();
       const featherMesh=new THREE.Mesh(new THREE.ShapeGeometry(feather),radiant);
       featherMesh.rotation.z=.36-.20*j;featherMesh.scale.x=side;crest.add(featherMesh);
     }
     crest.rotation.y=-Math.PI/2;
     const seal=new THREE.Mesh(new THREE.TorusGeometry(.029,.0014,6,36),radiant);
     crest.add(seal);
     const mark=new THREE.Mesh(new THREE.OctahedronGeometry(.016),gold);crest.add(mark);
     const sparks=new THREE.BufferGeometry(),dots=[];
     for(let j=0;j<48;j++)dots.push(Math.cos(j*2.4)*(.055+.002*j),Math.sin(j*2.4)*(.032+.0013*j),.011*Math.sin(j));
     sparks.setAttribute("position",new THREE.Float32BufferAttribute(dots,3));
     const motes=new THREE.Points(sparks,new THREE.PointsMaterial({color:0xffde7b,size:.0035,transparent:true,depthWrite:false}));
     crest.add(motes);
     root.userData.animate=(t,dtShot)=>{
       const open=Math.max(0,Math.min(1,(t-.52)/.39,(2.66-t)/.37));
       crest.visible=open>0;crest.scale.set(open,open*(.85+.16*Math.sin(t*8)),open);
       crest.position.y=.184+open*.088;crest.rotation.y=-1.45-.17*Math.sin(t*4);
       mark.rotation.y=t*3;seal.rotation.x=Math.sin(3*t)*.54;radiant.opacity=.93*open;motes.rotation.z=t*1.34;motes.material.opacity=open;
       slide.position.z=.031*Math.max(0,1-dtShot/.14);
       flash.visible=dtShot<.087;
       if(flash.visible){
         flash.scale.setScalar(.29+dtShot*1.16);
         flash.material.rotation=dtShot*18;flash.material.opacity=Math.max(0,1-dtShot/.087);
       }
     };
     return root;
   }
   if(name==="指虎"){
     const alloy=item.gradient?steel:satinMetal(0xe1aa59,.76,.39,0);
     const face=new THREE.Shape();
     face.moveTo(-.089,-.015);
     face.lineTo(-.081,.022);
     for(let i=0;i<4;i++){
       const x=-.06+i*.04;
       face.quadraticCurveTo(x,.038,x+.02,.022);
       const hole=new THREE.Path();hole.absarc(x,.002,.014,.0,2*Math.PI,true);
       face.holes.push(hole);
     }
     face.lineTo(.088,-.015);face.lineTo(.061,-.022);
     face.quadraticCurveTo(0,-.037,-.089,-.015);
     const plate=new THREE.Mesh(new THREE.ExtrudeGeometry(face,{depth:.012,curveSegments:18,
       bevelEnabled:true,bevelSize:.0018,bevelThickness:.002,bevelSegments:3}),[alloy,nickel]);
     plate.rotation.x=-Math.PI/2;plate.position.set(0,.026,-.055);root.add(plate);
     for(let j=0;j<4;j++){
       put(j*.04-.06,.036,-.083,.019,.013,.012,alloy,0,ball);
       put(j*.04-.06,.019,-.057,.013,.023,.015,rubber,0,ball);
     }
     const brace=new THREE.CatmullRomCurve3([V(-.078,.032,-.043),V(-.06,.025,.001),V(0,.034,.023),V(.06,.025,.001),V(.078,.032,-.043)]);
     root.add(new THREE.Mesh(new THREE.TubeGeometry(brace,28,.007,10,false),alloy));
     return root;
   }
   if(name==="拳套"){
     const pores=new Uint8Array(128*128*4);
     for(let i=0;i<pores.length;i+=4){
       const v=100+noise()*154;pores.set([v,v,v,255],i);
     }
     const hide=new THREE.DataTexture(pores,128,128);
     hide.wrapS=hide.wrapT=THREE.RepeatWrapping;hide.repeat.set(4,2);
     hide.magFilter=THREE.LinearFilter;hide.needsUpdate=true;
     const leather=new THREE.MeshStandardMaterial({color:0x962321,roughness:smoothArchitecture?.17:.58,bumpMap:hide,bumpScale:.0012});
     leather.onBeforeCompile=shader=>{
       shader.vertexShader="varying vec3 hideP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n hideP=position;");
       shader.fragmentShader="varying vec3 hideP;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
         #include <color_fragment>
         float h=smoothstep(-.95,.9,hideP.y-.45*hideP.z);
         #ifdef ORANGE_HIDE
           diffuseColor.rgb=mix(vec3(.34,.015,.002),vec3(1.,.24,.012),h);
           float stripe=abs(hideP.z+.17+.45*hideP.x-.17*hideP.x*hideP.x);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.96,.91),1.-smoothstep(.027,.047,min(stripe,abs(stripe-.145))));
         #endif
       `);
     };
     if(item.gradient)leather.defines={ORANGE_HIDE:1};
     const piping=new THREE.MeshStandardMaterial({color:item.gradient?0xfff7eb:0x36141a,roughness:smoothArchitecture?.17:.63});
     put(.005,.008,-.05,.096,.094,.116,leather,0,ball);
     put(-.071,-.032,-.013,.043,.051,.082,leather,.31,ball);
     put(.01,-.03,.031,.083,.074,.077,rubber,0,ball);
     for(const [z,r,length,mat] of [[.066,.077,.081,leather],[.034,.079,.006,piping],[.102,.078,.006,piping]]){
       const cuff=put(.022,-.047,z,r,length,r,mat,0,new THREE.CylinderGeometry(1,.93,1,32));
       cuff.rotation.x=1.05;
     }
     return root;
   }
   if(name==="冲击手套"){
     for(let i=0;i<4;i++)put(i*.029-.043,.018,-.078,.02,.036,.035,steel,0,ball);
     put(0,.046,-.018,.098,.025,.079,trim);
     for(let j=0;j<3;j++)put(.027*j-.027,.062,-.032,.011,.013,.064,blue);
     return root;
   }
   root.position.set(-.025,-.014,-.057);
   const cylinder=new THREE.CylinderGeometry(1,1,1,24);
   const tube=(x,y,z,r,h,mat,rot=0)=>put(x,y,z,r,h,r,mat,rot,cylinder);
   const wood=satinMetal(0x854122,.07,.65,0),brass=satinMetal(0xe3b061,.68,.43,0);
   if(name==="教尺"){
     put(0,.093,0,.052,.474,.011,item.gradient?steel:wood);
     if(item.gradient)for(const s of [-1,1])put(.024*s,.093,0,.003,.474,.013,nickel);
     for(let i=0;i<=45;i++)put(-.02,-.131+i*.01,.006,i%5?.009:.022,.0016,.0015,brass);
     put(.01,.301,0,.27,.27,.27,brass,0,ring);
     return root;
   }
   if(name==="虹吸镰"){
     tube(0,-.018,0,.021,.234,wood);
     tube(0,.101,0,.022,.048,trim);
     for(const y of [-.122,.064,.128])tube(0,y,0,.023,.009,nickel);
     const neck=new THREE.CatmullRomCurve3([V(0,.113,0),V(.018,.19,0),V(.024,.23,0),V(.023,.266,0)]);
     root.add(new THREE.Mesh(new THREE.TubeGeometry(neck,12,.011,10,false),blued));
     const hook=new THREE.Shape();
     hook.moveTo(.045,.249);hook.lineTo(.046,.295);
     hook.bezierCurveTo(-.043,.393,-.26,.354,-.32,.201);
     hook.bezierCurveTo(-.217,.303,-.057,.287,.016,.246);hook.closePath();
     const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(hook,{depth:.009,bevelThickness:.002,bevelSize:.002,bevelSegments:3}),[steel,jade]);
     blade.position.z=-.005;root.add(blade);
     const edge=new THREE.CubicBezierCurve3(V(-.32,.201,0),V(-.217,.303,0),V(-.057,.287,0),V(.016,.246,0));
     root.add(new THREE.Mesh(new THREE.TubeGeometry(edge,26,.0056,7,false),jade));
     for(const h of [.259,.282])put(.023,h,.006,.005,.005,.005,nickel,0,ball);
     root.userData.edge=[V(.023,.248,0),V(-.319,.203,0)];root.userData.flare=0x87ffb5;
     return root;
   }
   if(name==="法槌"){
     tube(0,.058,0,.016,.355,wood);
     for(const h of [-.11,.08,.183])tube(0,h,0,.019,.014,brass);
     const cross=Math.PI/2;
     tube(0,.233,0,.057,.167,wood,cross);
     tube(0,.233,0,.059,.054,brass,cross);
     for(const s of [-1,1]){
       tube(s*.084,.233,0,.063,.023,wood,cross);
       tube(s*.065,.233,0,.059,.006,brass,cross);
     }
     return root;
   }
   if(name==="震荡锤"){
     tube(0,.05,0,.023,.35,blued);
     for(let i=0;i<9;i++)tube(0,.076-i*.021,0,.025,.017,rubber);
     put(0,.251,0,.117,.116,.112,trim);
     for(const s of [-1,1]){
       const spring=[];
       for(let i=0;i<=96;i++){
         const t=i*Math.PI/8;
         spring.push(V(s*(.055+.091*i/96),.251+.041*Math.sin(t),.041*Math.cos(t)));
       }
       root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spring),96,.0055,6,false),nickel));
       tube(.098*s,.251,0,.019,.094,hot,Math.PI/2);
       put(.161*s,.251,0,.037,.141,.13,blued);
       put(.181*s,.251,0,.008,.122,.113,trim);
     }
     return root;
   }
   if(name.includes("鞭")){
     const electric=name==="光鞭",cord=satinMetal(electric?0x163745:0x492e25,.18,.54,0);
     tube(0,0,0,.02,.24,cord);
     for(let j=-5;j<=5;j++)tube(0,.021*j,0,.021,.005,electric?steel:wood);
     for(const s of [-1,1])tube(0,.12*s,0,.024,.024,electric?blue:brass);
     const chain=new THREE.Group();stage.add(chain);chain.visible=false;
     const strands=[],nodes=[],old=[],delta=V(),anchor=V(),up=V(0,1,0);
     for(let j=0;j<=24;j++){
       nodes.push(V());old.push(V());
       if(!j)continue;
       const mat=j%5===0?(electric?blue:brass):cord;
       const link=new THREE.Mesh(cylinder,mat);chain.add(link);strands.push(link);
     }
     root.userData.chain=chain;
     root.userData.flex=(dt,punch,clock)=>{
       anchor.set(0,.125,0).applyMatrix4(root.matrixWorld);
       if(!chain.visible||nodes[0].distanceTo(anchor)>.32){
         nodes.forEach((v,j)=>{v.copy(anchor).add(V(.008*j,-.0011*j*j,-.018*j));old[j].copy(v)});
         chain.visible=true;
       }
       const steps=Math.max(1,Math.ceil(Math.min(.055,dt)*120)),h=Math.min(.055,dt)/steps;
       for(let n=0;n<steps;n++){
         nodes[0].copy(anchor);
         for(let j=1;j<=24;j++){
           const v=nodes[j],kick=punch*(.7+j/18);
           delta.subVectors(v,old[j]).multiplyScalar(Math.exp(-h*3.4));old[j].copy(v);
           v.add(delta);v.y+=(-6+kick*8)*h*h;v.z-=kick*72*h*h;
           v.x+=h*h*(.91*Math.sin(clock*4-j*.15)-kick*21);v.z=Math.min(v.z,-.16);
         }
         // The first links follow the stiff neck before the lash hangs freely.
         for(let j=1;j<=6;j++){
           const v=nodes[j],force=(7-j)*.054;
           v.x+=force*(anchor.x-.0033*j*j-v.x);
           v.y+=force*(anchor.y+.033*j-.002*j*j-v.y);
           v.z+=force*(anchor.z-.012*j-v.z);
         }
         for(let iter=0;iter<9;iter++)for(let j=1;j<=24;j++){
           delta.subVectors(nodes[j],nodes[j-1]);
           const len=delta.length()||1;
           delta.multiplyScalar((len-.034)/len*(j===1?1:.5));
           nodes[j].sub(delta);if(j>1)nodes[j-1].add(delta);
         }
       }
       strands.forEach((m,i)=>{
         delta.subVectors(nodes[i+1],nodes[i]);m.position.copy(nodes[i]).lerp(nodes[i+1],.5);
         const r=.009-i*.00022;m.scale.set(r,delta.length()+.004,r);
         m.quaternion.setFromUnitVectors(up,delta.normalize());
       });
     };
     return root;
   }
   rod(0,0,.034,.225,rubber);
   for(let i=0;i<6;i++)rod(0,-.106+.034*i,.038,.006,i%2?trim:fabric);
   rod(0,.101,.043,.028,trim);
   if(name==="扳手"){
     put(0,.205,0,.044,.212,.021,steel);
     put(0,.191,.013,.019,.148,.007,rubber);
     for(const s of [-1,1])rod(s*.032,.322,.027,.079,steel,s*.48);
     put(.0,.283,.018,1,1,1,trim,0,ring);
   }else if(name==="电弧棍"){
     rod(0,.21,.034,.24,steel);
     for(let j=0;j<5;j++)rod(0,.146+j*.043,.039,.014,blue);
     for(const s of [-1,1])rod(.017*s,.351,.012,.062,trim);
   }else{
     const crystal=name==="霜刃"||name==="脉冲刃",energy=name==="光刃";
     const len=name==="短刃"?.204:name==="虹吸镰"?.225:.355;
     root.userData.edge=[V(-.017,.123,0),V(.013,len+.11,0)];
     root.userData.flare=name==="短刃"?0xe8f3ff:light.color.getHex();
     put(0,.103,0,.103,.018,.043,trim);
     put(0,.11,0,.071,.022,.03,blued);
     // Faceted cutting edge, central fuller and paired retaining screws.
     const shape=new THREE.Shape();
     shape.moveTo(-.025,0);shape.lineTo(-.026,len*.7);shape.quadraticCurveTo(-.021,len*.86,.014,len);
     shape.lineTo(.019,len*.46);shape.lineTo(.025,.032);shape.lineTo(.02,0);shape.closePath();
     const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.007,bevelThickness:.003,bevelSize:.0025,bevelSegments:2}),
       [crystal?ice:energy?plasma:steel,nickel]);
     blade.position.set(0,.11,-.0035);root.add(blade);
     const core=crystal||energy?light:blued;
     put(.008,.11+len*.395,0,.011,len*.79,.017,blued);
     for(const s of [-1,1]){
       put(.006,.11+len*.396,.009*s,.0036,len*.72,.002,core);
       put(-.024,.111+len*.34,.005*s,.0038,len*.68,.003,nickel);
       for(let j=0;j<5;j++)put(-.011,.136+j*.01,.008*s,.012,.002,.002,j===0?light:blued,.32);
       for(const u of [-1,1])put(.04*u,.103,.022*s,.0045,.0045,.0026,nickel,0,ball);
     }
     if(name==="脉冲刃")for(let i=0;i<6;i++)put(.022,.14+i*.034,.007,.018,.017,.017,trim,.55);
     if(name==="霜刃")for(const s of [-1,1])rod(.038*s,.135,.013,.088,nickel,-s*.48);
   }
   if(q>0)for(let j=0;j<q;j++)put(.0,.086-j*.011,.022,.028,.005,.004,q===3?hot:blue);
   return root;
 }
 const sleeveShape=shell([
   [0,0,-.04,.001,.001],[0,0,0,.033,.027],[0,0,.032,.037,.029],[0,0,.065,.039,.032],
   [0,0,.1,.039,.034],[0,0,.17,.041,.034],[0,0,.23,.043,.037],
   [.001,0,.28,.045,.038],[.001,0,.3,.043,.036],[.002,.001,.34,.048,.041],
   [.003,0,.45,.05,.044],[.004,0,.64,.055,.05],[.003,0,.8,.054,.052],[0,0,1,.052,.05]
 ],28,.96);
 const arms=hands.map(()=>{
   const group=new THREE.Group();stage.add(group);add(group,sleeveShape,fabric);
   for(const s of [-1,1])piping(group,[[s*.033,0,.02],[s*.039,.007,.17],
     [s*.046,.009,.35],[s*.055,.01,.66],[s*.05,.009,1]],.00135,leather);
   return group;
 });
 const wrist=V(),elbow=V(),axis=V(0,0,1),line=V();
 function connect(i,swing,lift){
   const palm=hands[i],arm=arms[i],s=i?1:-1;
   palm.updateMatrixWorld(true);
   wrist.set(0,0,.058).applyMatrix4(palm.userData.rig.matrixWorld);
   if(!swing)elbow.set(s*(.316-.04*lift)+.28*(wrist.x-s*.19),-.41+.19*wrist.y,-.012-.05*lift);
   line.subVectors(elbow,wrist);
   arm.position.copy(wrist);
   arm.scale.z=line.length()+.01;
   arm.quaternion.setFromUnitVectors(axis,line.normalize());
 }
 let prev=null,angle=0,pace=0,drift=0,turn=0,nod=0,yaw=0,pitch=0,impact=0;
 let held=null;
 let exertion=0;
 return (run,dt,shake)=>{
   const p=run.p,mode=run.mode?.type,swing=mode==="swing",climb=["ladder","hang","pull","swing"].includes(mode),speed=Math.hypot(p.vx,p.vz);
   const force=climb||mode==="line"?1:mode==="vault"||p.wall?.84:!p.ground?.64:p.slide?.56:clamp((speed-3)/8,0,.67);
   exertion=mix(exertion,force,1-Math.exp(-dt*10));
   const equipped=run.life.gear,show=equipped&&!climb&&mode!=="line"&&mode!=="pull"&&mode!=="hang";
   const weapon=show?model(equipped):null;
   if(held!==weapon){if(held?.userData.chain)held.userData.chain.visible=false;if(held)hands[1].remove(held);if(weapon)hands[1].add(weapon);held=weapon}
   const t=run.inspect?run.time-run.inspect.start:0;
   const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
   const lift=run.inspect?smooth(t/.42)*smooth((3.15-t)/.48):0;
   const flip=smooth((t-.77)/.72)-smooth((t-1.94)/.56);
   const flourish=smooth((t-2.28)/.25)-smooth((t-2.54)/.32);
   const night=worldLight.night.value,wet=worldLight.rain.value;
   ambient.intensity=1.55-.89*night;
   sun.color.copy(daySun).lerp(warmSun,worldLight.warm.value);
   sun.position.copy(worldLight.sun.value).applyQuaternion(inverse.copy(cam.quaternion).invert());
   sun.intensity=(2.8-2.35*night)*(1-.62*wet);
   rim.intensity=1.28+night*.86;
   renderer.getDrawingBufferSize(resolution.value);
   backdrop.value=worldLight.handScene?.value||null;available.value=backdrop.value?1:0;
   view.fov=swing?cam.fov:70;
   view.aspect=innerWidth/innerHeight;view.updateProjectionMatrix();
   const smoothDt=clamp(dt,0,.055),follow=1-Math.exp(-smoothDt*12);
   if(prev!==p){
     prev=p;angle=pace=drift=turn=nod=impact=exertion=0;yaw=p.yaw;pitch=p.pitch;
   }
   const locomotion=p.ground&&!p.slide&&!mode?clamp(speed/9.6,0,1):0;
   pace=mix(pace,locomotion,follow);
   drift=mix(drift,clamp((p.vx*Math.cos(p.yaw)+p.vz*Math.sin(p.yaw))/9.6,-1,1),follow);
   const turnDelta=Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw));
   turn=mix(turn,clamp(turnDelta/Math.max(dt,.008),-4,4),follow);
   nod=mix(nod,clamp((p.pitch-pitch)/Math.max(dt,.008),-3,3),follow);
   yaw=p.yaw;pitch=p.pitch;
   impact=mix(impact,p.land,follow);
   angle+=smoothDt*Math.PI*mix(1.65,3.95,pace)*Math.min(1,pace*5);
   const motion=shake?1:0,cycle=Math.sin(angle),stride=pace*motion;
   const bob=stride*(.009*Math.sin(2*angle-.85)+.003*Math.sin(angle));
   const breathe=motion*.0025*Math.sin(run.time*2.35);
   const rhythm=climb?motion*Math.sin(p.bob*.68):cycle*motion;
   hands.forEach((palm,i)=>{
     const s=i?1:-1,punch=i?Math.sin(Math.min(1,p.hit/.28)*Math.PI):0;
     const {rig,digits,thumb}=palm.userData;
     const armed=i&&show,grasp=armed&&weapon.position.z!==0;
     // Wrap the palm across the handle, keeping the weapon pivot independent.
     rig.rotation.set(grasp?.4:0,grasp?(equipped.eagle?.56:.92):0,grasp?-Math.PI*.5:0,"YXZ");
     if(grasp){
       rig.position.set(0,.026,.054).applyQuaternion(rig.quaternion).add(weapon.position);
       if(equipped.eagle){rig.position.y-=.017;rig.position.z-=.014}
     }else rig.position.set(0,0,0);
     const bend=swing||armed||mode==="line"?1:climb?.12:clamp(.18+pace*.42+punch*.88+.06*rhythm*s,0,1);
     for(let j=0;j<4;j++)digits[j].morphTargetInfluences[0]=
       armed&&equipped.eagle&&!j?.37:clamp(bend+.039*j,0,1);
     thumb.rotation.y=(1-bend)*.48;
     thumb.rotation.x=(1-bend)*.23;
     if(swing){
       const m=run.mode,a=m.a,angle=m.angle*m.direction;
       const hand=run.barPoint(a,angle);
       // The hand camera has the same projection as the city while hanging.
       // Place knuckles on the rendered rail, even when looking backwards.
       const side=(a.axis?Math.cos(p.yaw):Math.sin(p.yaw))>=0?1:-1;
       const offset=s*side*.235;
       palm.position.set(hand.x+(a.axis?offset:0),hand.y-.038,hand.z+(a.axis?0:offset)).applyMatrix4(cam.matrixWorldInverse);
       palm.rotation.set(1.22,a.axis?(side>0?0:Math.PI):(side>0?-Math.PI/2:Math.PI/2),0,"YXZ");
       palm.quaternion.premultiply(inverse);

       // Keep shoulders parallel to the grip axis as the camera turns.
       elbow.set(p.x+(a.axis?offset:0),p.y+1.27,p.z+(a.axis?0:offset)).applyMatrix4(cam.matrixWorldInverse);
       connect(i,true,0);
       return;
     }
     const reach=s*motion*Math.sin(angle-.27);
     const drive=pace*(.52+.48*pace);
     let x=.246-drive*(.017+.045*reach),
       y=-.37+.15*drive+drive*(.075*reach+.012*Math.cos(2*angle)*motion)+bob+breathe,
       z=-.395-drive*(.053+.094*reach);
     if(!p.ground||p.slide){y+=exertion*.105;z-=exertion*.04}
     if(mode==="ladder")y+=s*rhythm*.095;
     if(climb){x=.2;y+=.19*exertion;z=-.405}
     if(mode==="hang"||mode==="pull"){x=.19;z=-.329;y=.045+s*.018*rhythm-(mode==="pull"?run.mode.t*.93:0)}
     if(mode==="line"){x=.12;y=.245;z=-.43}
     if(i&&show){x=.221;y=-.196;z=-.46}
     palm.position.set(s*mix(x,.065,punch),mix(y,-.042,punch),z-punch*.16);
     palm.rotation.set(climb?.5:.32+.14*reach*drive+.12*punch,
       s*(.28+.18*drive*reach-.17*punch),s*(1.03-.14*drive*reach-.46*punch),"YXZ");
     if(!armed&&!climb&&!mode){
       palm.position.x-=motion*(.018*drift+.004*turn);
       palm.position.y-=motion*(.005*nod+.025*impact);
     }
     if(i&&show){
       if(equipped.eagle){
         const dtShot=run.time-(run.life.shot?.time??-10),kick=Math.max(0,1-dtShot/.20);
         palm.position.set(mix(.174,.133,lift),mix(-.212,-.119,lift)+.035*kick,-.409+.052*kick);
         palm.rotation.set(.08+.24*kick+.065*lift*Math.sin(t*4),mix(.24,1.24+.43*flip,lift),-.05+lift*(.22-.47*flip),"YXZ");
         weapon.userData.animate(t,dtShot);return;
       }
       const blade=weapon.userData.edge,glove=weapon.position.z===0;
       const sweep=blade?punch*1.39:punch*.94;
       palm.rotation.set(mix(-.21+punch*.55,-.12+.11*Math.sin(t*3.4),lift),
         mix(-.14,-.07+.38*flip,lift),mix(.19+sweep,glove?.6:.41+.08*Math.cos(t*3.2)+.15*flourish,lift),"YXZ");
       if(glove)palm.rotation.set(.72+.36*lift-.64*punch,-.27+.61*lift,.24+.24*lift,"YXZ");
       if(weapon.userData.flex){palm.position.x-=punch*.22;palm.position.z-=punch*.19;palm.rotation.x-=punch*1.18;palm.rotation.z+=punch*.87}
       if(lift){
         palm.position.lerp(V(glove?.045:.149,glove?-.035:-.116+.012*Math.sin(t*4),glove?-.298:-.38),lift);
       }
       weapon.rotation.y=lift*(glove?0:.15+flip*2.64);
       weapon.rotation.z=lift*(glove?0:.12+.43*flourish);
       if(blade){palm.position.x-=.081*punch;palm.position.y-=.058*punch}
     }
   });

   if(show){
     const right=hands[1],gain=motion*(1-.82*lift)*(equipped.eagle?.65:1);
     right.position.x+=gain*(pace*.012*Math.sin(angle-.32)-.017*drift-.004*turn);
     right.position.y+=gain*(bob-.004*nod-.028*impact-.015*pace)+breathe;
     right.position.z+=gain*(pace*.019*Math.cos(angle)-.01*drift);
     right.rotation.z+=gain*(pace*.046*Math.sin(angle-.44)-.064*drift-.014*turn);
     right.rotation.x+=gain*(pace*.032*Math.sin(2*angle-.61)-.015*nod);
     right.updateMatrixWorld();
     weapon.userData.flex?.(dt,Math.sin(Math.min(1,p.hit/.28)*Math.PI),run.time);
     paintMode.value=equipped.gradient?1:(equipped.colors?.length ? .83 : 0);
     const colors=equipped.colors||[0xffffff];
     paintA.value.setHex(colors[0]);paintB.value.setHex(colors[1]??colors[0]);paintC.value.setHex(colors[2]??colors[0]);
     paintSpace.value.copy(weapon.matrixWorld).invert();
     if(equipped.name==="教尺")paintAxis.value.set(0,3.1,0);
     else if(equipped.eagle)paintAxis.value.set(0,0,-3.6);
     else if(weapon.position.z===0)paintAxis.value.set(0,5,-9);
     else paintAxis.value.set(0,equipped.name==="短刃"?3.3:2.55,0);
   }
   if(!swing)for(let i=0;i<2;i++)connect(i,false,i?lift:0);
   trail(weapon,run.time,p.hit>.097||t>2.25&&t<2.61);
   renderer.autoClear=false;renderer.clearDepth();renderer.render(stage,view);renderer.autoClear=true;
 };
}
