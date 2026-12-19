"use strict";
// The open port-side step is the landing volume used by Run.step.
function rescueFlight(scene,light){
 const craft=new THREE.Group();scene.add(craft);craft.visible=false;
 const paint=new Map(),hull=0xf1f4ed,trim=0x182833,red=0xff4816,glass=0x214559;
 const cube=new THREE.BoxGeometry(),oval=new THREE.SphereGeometry(1,24,14);
 // Reflect the skyline and a soft sky band across each curved canopy.
 const canopy=new THREE.ShaderMaterial({
   uniforms:{night:light.basic.uniforms.night},
   vertexShader:`varying vec3 n,v;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     n=normalMatrix*normal;v=p.xyz;gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`varying vec3 n,v;uniform float night;
   void main(){
     vec3 eye=normalize(v),N=normalize(n);
     vec3 r=(vec4(reflect(eye,N),0.)*viewMatrix).xyz;
     float rim=pow(1.-abs(dot(eye,N)),3.);
     vec3 c=mix(vec3(.026,.068,.103),vec3(.3,.58,.73),smoothstep(-.06,.61,r.y));
     c+=vec3(.32,.27,.16)*exp(-38.*abs(r.y-.045));
     gl_FragColor=vec4(c*(1.-.65*night)+.28*rim,1.);
   }`
 });
 paint.set(glass,canopy);paint.set(0x234452,canopy);
 function piece(group,g,x,y,z,l,h,d,color,angle=0){
   if(!paint.has(color))paint.set(color,new THREE.ShaderMaterial({
     uniforms:{sun:light.basic.uniforms.sun,night:light.basic.uniforms.night,rain:light.basic.uniforms.rain,
       paintColor:{value:V((color>>16)/255,(color>>8&255)/255,(color&255)/255)},
       lamp:{value:color===0xffe488||color===0x38ffb5?1:0}},
     vertexShader:canopy.vertexShader,
     fragmentShader:`varying vec3 n,v;
       uniform vec3 paintColor,sun;
       uniform float night,rain,lamp;
       void main(){
         vec3 N=normalize(n),eye=normalize(-v);
         vec3 L=normalize(mat3(viewMatrix)*sun);
         float up=(vec4(N,0.)*viewMatrix).y;
         float direct=max(dot(N,L),0.)*(1.-rain*.74);
         float spec=pow(max(0.,dot(N,normalize(L+eye))),46.);
         float edge=pow(1.-max(0.,dot(N,eye)),4.);
         vec3 base=paintColor*(vec3(.65,.71,.79)+.23*up+vec3(.69,.6,.48)*direct);
         base+=vec3(.45,.56,.68)*(.16*edge+.47*spec);
         gl_FragColor=vec4(mix(base*(1.-night*.65),paintColor*1.5,lamp),1.);
       }`
   }));
   const o=new THREE.Mesh(g,paint.get(color));
   o.scale.set(l,h,d);o.position.set(x,y,z);o.rotation.x=angle;
   group.add(o);return o;
 }
 const medical=new THREE.Group();craft.add(medical);const step=new THREE.Group();craft.add(step);
 let parent=step;
 const box=(...a)=>piece(parent,cube,...a);
 const body=(...a)=>piece(parent,oval,...a);
 box(.86,-.145,0,5.55,.27,4.8,trim);
 for(let i=0;i<12;i++)box(-1.92,.012,-2.2+i*.4,.16,.022,.23,0xffe488);
 for(let i=0;i<17;i++)box(-.32,.008,-2.25+i*.28,2.9,.016,.024,0x89989e);
 parent=medical;
 body(2.92,1.25,0,1.58,1.39,3.94,hull);
 body(2.92,1.43,-2.28,1.51,1.25,1.92,glass);
 body(2.92,.67,-2.28,1.44,.65,1.89,red);
 box(2.92,.32,0,3.17,.4,4.9,red);
 body(2.92,2.64,.39,.92,.52,2.24,trim);
 box(2.92,2.03,5.82,.55,.56,7.92,hull,-.16);
 box(2.92,3.33,9.27,.24,2.72,.82,red,.35);
 box(2.92,2.57,7.56,3.82,.14,.72,red);
 for(const i of [-1,1]){
   const x=2.92+i*1.5;
   box(x,1.45,.22,.2,1.8,3.1,trim);
   box(x+i*.11,1.48,.22,.065,1.45,2.62,glass);
   for(const z of [-1.29,1.55]){
     box(x+i*.18,1.37,z,.12,1.95,.13,hull);
     box(x,-.42,z,.14,1.5,.13,trim);
   }
   box(x,-1.14,0,.16,.15,5.92,trim);
   box(x,-.98,-3.12,.16,.15,.62,trim,.54);
   body(2.92+i*.62,2.52,.54,.56,.54,1.7,red);
   body(2.92+i*.62,2.59,2,.34,.31,.42,trim);
   box(x,2.4,.29,.25,.19,3.2,red);
   box(x,1.51,.42,.32,1.62,.1,hull);
 }
 box(1.16,1.22,0,.08,1.36,1.65,trim);
 box(1.1,1.28,0,.04,.88,.25,red);box(1.08,1.28,0,.04,.25,.9,red);
 box(2.92,3.18,0,.2,.87,.2,trim);
 const rotor=new THREE.Group(),tail=new THREE.Group();
 rotor.position.set(2.92,3.61,0);tail.position.set(2.62,3.34,9.4);medical.add(rotor,tail);
 for(let i=0;i<4;i++){
   const arm=new THREE.Group();arm.rotation.y=i*Math.PI/2;rotor.add(arm);
   piece(arm,cube,3.46,0,0,6.82,.065,.21,trim);
   piece(arm,cube,6.78,.006,0,.34,.07,.235,0xffe488);
 }
 for(let j=0;j<3;j++)piece(tail,cube,0,0,0,.07,.14,2.12,trim,j*Math.PI/3);
 const flash=body(2.92,4.74,9.81,.115,.11,.14,0xffe488);
 // Sections are fuselage stations [longitudinal position, height, half beam, half height].
 function shell(group,sections,color){
   const points=[],idx=[],N=8;
   sections.forEach(([z,y,w,h],j)=>{
     for(let i=0;i<N;i++){
       const theta=(i+.5)*2*Math.PI/N;
       points.push(w*Math.cos(theta),y+h*Math.sin(theta),z);
       if(j){
         const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N;
         idx.push(a,b,a+N,b,b+N,a+N);
       }
     }
   });
   const g=new THREE.BufferGeometry();
   g.setAttribute("position",new THREE.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();
   return piece(group,g,0,0,0,1,1,1,color);
 }
 function fin(group,outline,color,thick=.11){
   const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
   const geo=new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false});
   return piece(group,geo,0,0,0,1,1,1,color,-Math.PI/2);
 }
 function spar(group,a,b,r,c){
   const d=b.clone().sub(a),p=b.clone().lerp(a,.5);
   const m=piece(group,cube,p.x,p.y,p.z,r,r,d.length(),c);
   m.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());return m;
 }
 const olive=0x475142,graphite=0x293334,sky=0x234452,steel=0x85919b,amber=0xffe488;
 const wheel=new THREE.CylinderGeometry(1,1,1,16);
 function helicopter(small){
   const o=new THREE.Group(),top=new THREE.Group(),rear=new THREE.Group();
   const b=(...v)=>piece(o,cube,...v),bulb=(...v)=>piece(o,oval,...v);
   const color=small?0x207d92:olive;
   if(small){
     // Two-seat bubble cabin, aft fairing, tubular skids and a two-blade rotor.
     bulb(0,1.01,.15,1.06,1.03,2.22,color);
     bulb(0,1.21,-.92,1.01,.92,1.32,sky);
     bulb(0,.6,-1.01,1.01,.51,1.25,hull);
     bulb(0,1.86,.59,.55,.45,1.32,hull);
     spar(o,V(0,1.06,-2.21),V(0,2.06,-.92),.07,hull);
     shell(o,[[1,1.12,.55,.54],[2,1.24,.29,.29],[5.85,1.69,.1,.14]],hull);
     b(0,2,5.78,.125,1.72,.45,color,.34);
     b(0,1.64,4.81,2.17,.085,.41,color);
     for(const s of [-1,1]){
       b(s*.91,-.6,0,.094,.1,3.85,trim);
       b(s*.91,-.5,-2.06,.094,.1,.45,trim,.47);
       for(const z of [-.87,.87])spar(o,V(.46*s,.44,z),V(.91*s,-.59,z),.078,steel);
       b(s*.987,1.25,-.09,.085,.81,1.05,sky);
       b(s*1.025,1.24,-.46,.043,1.47,.053,hull);
     }
     top.position.set(0,2.55,0);rear.position.set(-.16,1.91,5.78);
   }else{
     // Stepped tandem canopy, chin optics, paired turboshaft nacelles and mast radar.
     shell(o,[[-5.85,.83,.1,.13],[-5,.88,.69,.61],[-3.3,1,.98,.88],[-.4,1.34,1.17,1.28],[2.1,1.49,.95,1.03],[3.36,1.57,.49,.52],[9.1,2.21,.16,.23]],olive);
     shell(o,[[-5.09,1.22,.46,.13],[-4,1.76,.78,.56],[-2.85,1.93,.86,.58],[-2.38,2.03,.83,.58],[-1.58,2.26,.83,.69],[-.44,2.28,.82,.66],[.18,2.14,.6,.19]],sky);
     for(const [z,y] of [[-4,2.27],[-2.7,2.54],[-1.58,2.91],[-.45,2.91]]){
       b(0,y,z,1.45,.09,.099,graphite);
       for(const s of [-1,1])spar(o,V(.69*s,y,z),V(.86*s,1.42,z-.2),.087,graphite);
     }
     b(0,2.13,-3.4,1.49,.15,1.36,olive,-.17);
     b(0,2.93,-.99,1.43,.095,1.22,olive);
     b(0,3.08,8.86,.3,3.34,1.08,olive,.43);
     fin(o,[[-2.5,9],[-2.27,8.21],[0,7.98],[2.27,8.21],[2.5,9]],olive).position.y=2.17;
     bulb(0,.78,-5.47,.52,.51,.48,graphite);
     bulb(.16,.89,-5.9,.185,.16,.089,sky);
     bulb(-.19,.68,-5.86,.128,.125,.105,amber);
     b(0,.04,-2.89,.36,.39,.98,graphite);
     b(.015,-.09,-4.07,.116,.124,1.74,trim,.07);
     for(const s of [-1,1]){
       const x=1.18*s;
       bulb(x,2.1,.67,.64,.63,2.19,olive);
       bulb(x,2.12,-.98,.55,.48,.55,graphite);
       bulb(x,2.12,-1.44,.39,.36,.11,0x0b1113);
       b(x,2.19,2.58,.93,.59,1,graphite,-.19);
       for(let j=0;j<5;j++)b(x,2.24+j*.075,3.06,.87,.036,.08,trim);
       bulb(.96*s,1.01,-2.19,.34,.45,2.34,olive);
       fin(o,[[s*.7,-.78],[s*3.95,-.19],[s*3.95,.63],[s*.7,.91]],olive,.17).position.y=1.32;
       for(const d of [2.15,3.26]){
         b(s*d,1.12,.05,.18,.54,.6,olive);
         bulb(s*d,.9,-.09,.26,.26,1.15,graphite);
         bulb(s*d,.9,-1.16,.22,.22,.14,trim);
       }
       spar(o,V(.69*s,.85,-1.73),V(1.45*s,-.52,-1.97),.146,steel);
       const tire=piece(o,wheel,1.45*s,-.51,-1.97,.4,.29,.4,trim);tire.rotation.z=Math.PI/2;
       bulb(1.6*s,-.51,-1.97,.054,.19,.19,steel);
       bulb(s*3.93,1.45,.13,.071,.074,.12,s>0?0x38ffb5:red);
     }
     spar(o,V(0,2,8.4),V(0,.1,8.86),.128,steel);
     bulb(0,.12,8.86,.14,.26,.26,trim);
     top.position.set(0,3.58,0);rear.position.set(-.24,4.14,9.28);
     b(0,3.86,0,.39,.7,.38,trim);
     bulb(0,4.27,0,.89,.31,.89,graphite);
     bulb(0,4.37,0,.875,.21,.875,olive);
   }
   b(0,top.position.y-.43,0,.18,.93,.19,steel);
   o.add(top,rear);
   const radius=small?4.32:7.78;
   for(let j=0;j<(small?2:4);j++){
     const arm=new THREE.Group();top.add(arm);arm.rotation.y=j*(small?Math.PI:Math.PI/2);
     piece(arm,cube,radius/2,0,0,radius,.057,.245,trim);
     piece(arm,cube,radius-.22,.006,0,.38,.067,.26,small?amber:steel);
   }
   for(let i=0;i<2;i++)piece(rear,cube,0,0,0,.068,.127,small?1.45:2.76,trim,i*1.49);
   const lamp=bulb(0,small?2.84:4.72,small?6.01:9.55,.09,.085,.1,amber);
   return {o,top,rear,lamp};
 }
 function jet(){
   const o=new THREE.Group();
   shell(o,[[-7,0,.012,.012],[-3.5,.04,.7,.55],[.3,.13,1.19,.85],[4.7,.26,1.07,.53],[5.71,.27,.87,.37]],steel);
   piece(o,oval,0,.74,-2.12,.54,.48,1.59,sky);
   for(const s of [-1,1]){
     fin(o,[[0,-3.46],[s*5.95,2.16],[s*5.81,3.24],[0,2.93]],steel,.18);
     fin(o,[[0,3],[s*3.55,5.73],[s*3.47,6.28],[0,5.66]],graphite).position.y=.33;
     const rudder=fin(o,[[0,1.97],[2.44,4.55],[2.41,5.62],[0,5.31]],graphite);
     rudder.rotation.order="ZXY";rudder.rotation.z=Math.PI/2-s*.31;rudder.position.set(s*.86,.34,0);
     piece(o,oval,s*.66,.16,5.32,.49,.49,.96,trim);
     piece(o,oval,s*.66,.16,6.32,.29,.29,1.04,amber);
     const trail=new THREE.Mesh(cube,vapor);
     trail.scale.set(.087,.056,23);trail.position.set(s*5.73,.12,14.6);o.add(trail);
   }
   scene.add(o);o.visible=false;return o;
 }
 const vapor=new THREE.MeshBasicMaterial({color:0xe1f4ff,transparent:true,opacity:.32,depthWrite:false});
 const scout=helicopter(true),apache=helicopter(false);
 const models=[scout,{o:medical,top:rotor,rear:tail,lamp:flash},apache];
 for(const model of models){if(model.o!==medical){craft.add(model.o);model.o.position.x=2.92}}
 const wingmen=[helicopter(false),helicopter(false)],fighters=[jet(),jet()];
 for(const wing of wingmen){scene.add(wing.o);wing.o.visible=false}
 // Faint swept arcs keep the rotor legible between blade samples.
 const blur=new THREE.MeshBasicMaterial({color:0x253641,transparent:true,opacity:.105,side:THREE.DoubleSide,depthWrite:false});
 for(const m of [...models,...wingmen]){
   const radius=m===scout?4.32:m.o===medical?6.9:7.78;
   const sweep=new THREE.RingGeometry(.8,radius,18,1,0,.51);
   for(let k=0;k<(m===scout?2:4);k++){
     const arc=new THREE.Mesh(sweep,blur);
     arc.rotation.set(-Math.PI/2,k*(m===scout?Math.PI:Math.PI/2),0,"YXZ");m.top.add(arc);
   }
 }
 function spin(m,t){
   m.top.rotation.y=t*27;m.rear.rotation.x=t*38;m.lamp.visible=t%1<.36;
 }
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return (run,cam)=>{
   const a=run.rescue;craft.visible=!!a;
   const tier=run.rescueTier,t=run.extraction,parade=tier===3&&!!t;
   for(const wing of wingmen)wing.o.visible=parade;
   for(const fighter of fighters)fighter.visible=parade;
   if(!a)return;
   const stow=ease(t/.85);
   step.scale.set(1-stow*.95,1,1-stow*.72);step.position.x=2.78*stow;step.visible=stow<1;
   const lead=models[Math.min(tier,2)];
   for(const m of models)m.o.visible=m===lead;
   const s=Math.max(0,t-.58),time=run.time+t;
   spin(lead,time);
   craft.position.set(a.x+1.35*s*s,a.y+.06*Math.sin(time*2)+.87*s*s,a.z-.84*s*s);
   craft.rotation.z=-.13*Math.min(1,s);craft.rotation.x=-.06*Math.min(1,s);
   if(!t)return;
   const {x,y,z}=craft.position;
   const pull=ease((t-.45)/3.6),wide=parade?pull:0;
   // Start tight on the canopy, then pull back while shortening the lens.
   // The long-lens push at the end holds the lead ship against the skyline.
   const close=ease(t/1.18),reveal=ease((t-1.03)/2.17),finish=ease((t-3.82)/1.38);
   const aspect=Math.min(1,cam.aspect/1.62);
   const r=((tier===0?10.7:15.6)+pull*8.6+wide*20+finish*6)/aspect;
   const orbit=1.11-.31*close-.68*reveal-.26*finish;
   cam.fov=51-9*close+reveal*(parade?22:13)-finish*9;
   cam.updateProjectionMatrix();
   cam.position.set(x+2.92+Math.sin(orbit)*r,y+3.3+pull*2.8,z-Math.cos(orbit)*r);
   cam.lookAt(x+2.92,y+1.43+wide*4,z+1.25*(1-pull));
   cam.rotateZ(-.025*Math.sin(Math.PI*reveal));
   cam.updateMatrixWorld();
   if(parade)for(let i=0;i<2;i++){
     const sign=i?1:-1,wing=wingmen[i],fighter=fighters[i];
     const approach=1-ease(t/3.4);
     // The inner escort rounds the south corner before closing in.
     const spread=18+approach*13;
     wing.o.position.set(x+2.92+sign*spread,y+3+i*2+approach*9,
       z+11+approach*28+(i?0:24*(1-ease((t-3.5)/1.45))));
     wing.o.rotation.set(-.12,-sign*.16,sign*(.08+approach*.21));spin(wing,time+i*.37);
     const pass=t-3.18-i*.32;
     fighter.position.set(Math.max(a.x+4,x+3+sign*8+pass*7),y+12+i*3+pass*1.8,z-pass*61);
     fighter.rotation.set(.038,-.11,sign*.22);
   }
 };
}
