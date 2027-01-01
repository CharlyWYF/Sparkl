"use strict";
function atmosphere(renderer,scene,cam,uniforms){
 // Linear-depth contact occlusion, glare and a filmic shoulder, after
 // rendering the opaque and transparent geometry at the same resolution.
 const target=new THREE.WebGLRenderTarget(1,1,{depthTexture:new THREE.DepthTexture(1,1),samples:2});
 const stage=new THREE.Scene(),orth=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new THREE.Vector2(),pixel=new THREE.Vector2();
 const contactShadows={value:0};
 const filter=new THREE.ShaderMaterial({
   uniforms:{...uniforms,contactShadows,frame:{value:target.texture},depthImg:{value:target.depthTexture},pixel:{value:pixel}},
   depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 coord;uniform vec2 pixel;
    uniform sampler2D frame,depthImg;uniform float night,rain,smoothArchitecture,contactShadows;
    float depth(vec2 p){return .19/(1.-texture2D(depthImg,p).r*(1.-.19/1650.));}
    vec3 glow(vec2 p){vec3 a=texture2D(frame,p).rgb;if(smoothArchitecture<.5)return max(vec3(0.),a-.61);
      float peak=max(a.r,max(a.g,a.b));
      return a*smoothstep(.87,.998,peak)*.24;}
    void main(){
      vec2 uv=coord;
      vec3 col=texture2D(frame,uv).rgb;
      // A contrast-limited detail pass preserves thin edges at adaptive resolutions.
      vec2 du=vec2(pixel.x,0.),dv=vec2(0.,pixel.y);
      vec3 avg=.25*(texture2D(frame,uv-du).rgb+texture2D(frame,uv+du).rgb+
                      texture2D(frame,uv-dv).rgb+texture2D(frame,uv+dv).rgb);
      col+=clamp((col-avg)*mix(.31,.08,smoothArchitecture),vec3(-.036),vec3(.036));
      float z=contactShadows>.5?depth(uv):1.;
      float ao=0.;
      float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float azimuth=mix(n,.17,smoothArchitecture);
      vec2 dir=vec2(cos(azimuth*6.283),sin(azimuth*6.283));
      vec3 bloom=vec3(0.);
      for(int i=0;i<7;i++){
        float r=float(i+1)*1.36;
        vec2 offset=dir*pixel;
        if(contactShadows>.5){
        float scale=clamp(mix(.045,.028,smoothArchitecture)/(pixel.y*z),1.,23.);
        vec2 shift=offset*scale*r*.16;
        float d=z-depth(uv+shift);
        float inv=z-depth(uv-shift);
        float eps=.002*z+.009;
        ao+=(smoothstep(eps,eps+.035,d)*(1.-smoothstep(mix(.24,.12,smoothArchitecture),mix(1.05,.35,smoothArchitecture),d))+
             smoothstep(eps,eps+.035,inv)*(1.-smoothstep(mix(.24,.12,smoothArchitecture),mix(1.05,.35,smoothArchitecture),inv)))*
             smoothstep(.003,.027,abs(d+inv));
        }
        bloom+=glow(uv+offset*r*(.7+night*1.5+smoothArchitecture*1.45));
        dir=mat2(-.737,.676,-.676,-.737)*dir;
      }
      col*=1.-min(mix(.34,.13,smoothArchitecture),ao*mix(.051,.024,smoothArchitecture));
      col+=bloom*(.024+.17*night+smoothArchitecture*.058*(1.-night));
      col=mix(col,vec3(dot(col,vec3(.22,.70,.08))),.07+.12*rain);
      col=col*col*(3.-2.*col)*.28+col*.72;
      col*=mix(1.035,.98,smoothArchitecture)-mix(.31,.13,smoothArchitecture)*dot(uv-.5,uv-.5);
      col+=(n-.5)*.015*(1.-smoothArchitecture);
      gl_FragColor=vec4(col,1.);
    }`
 });
 stage.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),filter));
 const rainGeo=new THREE.BufferGeometry(),arr=[],rand=randomSequence(73);
 for(let i=0;i<1350;i++){
   const x=rand()*32-16,z=rand()*32-16,y=rand()*20;
   arr.push(x,y,z,x,y,z);
 }
 rainGeo.setAttribute("position",new THREE.Float32BufferAttribute(arr,3));
 const drops=new THREE.LineSegments(rainGeo,new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms,
   vertexShader:`uniform float clock;void main(){
     vec3 p=position;
     float endpoint=float(gl_VertexID%2);
     p.y=mod(position.y-clock*17.,20.)-10.+endpoint*.39;
     p.x+=endpoint*.035;
     p.x+=sin(clock)*.55;
     gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
   }`,
   fragmentShader:`uniform float night;void main(){gl_FragColor=vec4(.73,.84,1.,.22-.08*night);}`
 }));
 drops.frustumCulled=false;drops.visible=false;scene.add(drops);
 const clothMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms,
   vertexShader:`varying vec2 v;varying vec3 wp;uniform float clock;
   void main(){
     v=uv;vec3 p=position;float f=1.-uv.y;
     p.z+=f*(.84*sin(uv.x*10.+clock*2.9+uv.y*5.)+.34*sin(uv.x*23.-clock*3.4)+.14*sin(uv.x*56.-clock*2.)+1.3);
     p.y+=f*.27*sin(uv.x*15.+clock*2.);
     wp=(modelMatrix*vec4(p,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:`varying vec2 v;varying vec3 wp;uniform vec3 sun;uniform float night;
    void main(){
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      vec3 c=mix(vec3(.99,.68,.06),vec3(.87,.46,.014),step(.91,fract(v.x*9.))*.37);
      c*=.58+.45*abs(dot(sun,n));
      if(v.y<.024||v.y>.975)c*=.68;
      gl_FragColor=vec4(c*(1.-night*.65),1.);
    }`
 });
 for(const b of world.buildings)if(b.buildingSite){
   const curtain=new THREE.Mesh(new THREE.PlaneGeometry(14,9.6,64,28),clothMat);
   curtain.rotation.y=-Math.PI/2;curtain.position.set(b.x-11.54,b.h-5,b.z);scene.add(curtain);
 }
 uniforms.handScene={value:null};
 return function finish({post,samples}){
   const usePost=post!=="off";
   contactShadows.value=post==="full"?1:0;
   uniforms.handScene.value=usePost?target.texture:null;
   const p=cam.position,b=world.nearest(p.x,p.z);
   drops.visible=uniforms.rain.value>0&&(Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))>11||p.y>b.h);
   renderer.getDrawingBufferSize(size);
   if(usePost){
     if(target.samples!==samples){target.dispose();target.samples=samples}
     target.setSize(size.x,size.y);pixel.set(1/size.x,1/size.y);renderer.setRenderTarget(target);
   }
   renderer.render(scene,cam);drops.visible=false;
   if(usePost){renderer.setRenderTarget(null);renderer.render(stage,orth)}
 };
}
