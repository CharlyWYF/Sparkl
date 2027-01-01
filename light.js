"use strict";
// Use ?original to compare the previous lighting in the same build.
const smoothArchitecture = !new URLSearchParams(location.search).has("original");
// Reserved instance colors identify actual light sources without another batch.
const fixtureSwatches={warm:0xfff8d1,cool:0xe9feff,red:0xff333a,amber:0xffbe41};
const fixtureTint=(kind,original)=>smoothArchitecture?fixtureSwatches[kind]:original;
const V=(...a)=>new THREE.Vector3(...a);
const skyGLSL=`
uniform vec3 sun;
uniform sampler2D grain;
uniform float night,warm,rain,clock;
uniform float smoothArchitecture;
vec3 polishHighlightRollOff(vec3 color){
 float peak=max(color.r,max(color.g,color.b));
 float excess=max(0.,peak-.71);
 float mapped=peak-excess+excess/(1.+3.15*excess);
 return color*(mapped/max(.001,peak));
}
vec3 hazeColor(){
 return mix(mix(vec3(.75,.805,.975),vec3(.99,.68,.46),warm),vec3(.075,.115,.255),night);
}
float noise2(vec2 p){return texture2D(grain,p/256.).r;}
float clouds(vec2 p){
 return noise2(p)*.53+noise2(p*2.1)*.25+noise2(p*4.3)*.13+noise2(p*9.)*.06+noise2(p*21.)*.03;
}
vec3 skyColor(vec3 d){
 float h=max(0.,d.y),q=max(0.,dot(sun,d));
 vec3 c=mix(vec3(.90,.949,.985),vec3(.114,.36,.769),pow(smoothstep(0.,.78,h),.48));
 c+=vec3(.56,.4,.24)*pow(q,8.)+vec3(.39,.45,.51)*pow(q,60.);
 vec2 uv=d.xz/(h+.055)*vec2(3.25,5.)+14.+vec2(.018*clock,0.);
 float vap=clouds(uv+clouds(uv*1.51)*.55);
 float vol=smoothstep(.49-.2*rain,.68-.1*rain,vap);
 c=mix(c,mix(vec3(.995,.56,.27),vec3(.26,.31,.59),smoothstep(.03,.56,h)),warm);
 c=mix(c,vec3(.36,.45,.55),rain*.79);
 c=mix(c,mix(vec3(.12,.17,.34),vec3(.012,.018,.061),smoothstep(0.,.6,h)),night);
 vec3 cloud=mix(vec3(.71,.785,.884),vec3(1.),smoothstep(.33,.75,clouds(uv+sun.xz*.52)));
 cloud=mix(cloud,vec3(1.,.67,.49),warm*.56)*(1.-.49*rain);
 cloud=mix(cloud,vec3(.14,.18,.31),night);
 c=mix(c,cloud,vol*smoothstep(.003,.13,h)*(1.-smoothArchitecture*.88*(1.-rain)*(1.-night)));
 c+=mix(vec3(1.,.895,.76),vec3(.57,.71,1.),night)*(.018/(1.012-q)+smoothstep(.99978,.99994,q))*(1.-.95*rain)*(1.-.8*vol)*(1.-night*.88);
 return c;
}
`;
const boxVS=`
varying vec3 wp,N,tint,localPos,sz;
varying vec4 sunCoord;
uniform mat4 sunVP;
void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 wp=p.xyz;localPos=position;sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 N=normalize(mat3(instanceMatrix)*normal);
 tint=instanceColor;
 sunCoord=sunVP*vec4(wp+N*.065,1.);
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const boxFS=skyGLSL+`
varying vec3 wp,N,tint,localPos,sz;
varying vec4 sunCoord;
uniform sampler2D shade;
uniform float texel;
uniform float wetLevel;
uniform sampler2D windowImage;
uniform sampler2D wallImage;
uniform mat4 wallVP;
uniform vec4 wallPlane;
uniform float wallReflective;
uniform vec4 windowPlane;
uniform mat4 windowVP;
uniform float reflective;
uniform sampler2D borough;
#ifdef STREETS
uniform sampler2D streetImage;
#endif
uniform sampler2D wetImage;
uniform float waterReflection;
uniform mat4 wetVP;
float visibility(){
 vec3 p=sunCoord.xyz*.5+.5;
 if(max(abs(p.x-.5),abs(p.y-.5))>.499)return 1.;
 float z=p.z-.00019;
 vec2 base=floor(p.xy/texel-.5)*texel+.5*texel;
 vec2 f=(p.xy-base)/texel;
 vec4 a=vec4(texture2D(shade,base).x,texture2D(shade,base+vec2(texel,0.)).x,texture2D(shade,base+vec2(0.,texel)).x,texture2D(shade,base+texel).x);
 a=step(vec4(z),a);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
float hash(float n){return fract(sin(n*13.317)*43758.54);}
void main(){
 vec3 toCam=cameraPosition-wp;
 float range=length(toCam);
 vec3 v=normalize(toCam);
 vec3 n=gl_FrontFacing?N:-N;
 float light=max(0.,dot(n,sun));
 vec3 color;float alpha=1.;
 #ifdef WINDOW
 vec3 refl=reflect(-v,n);
 float fres=pow(1.-abs(dot(v,n)),3.);
 vec3 env=mix(vec3(.36,.48,.53),vec3(.75,.89,.99),smoothstep(-.35,.6,refl.y));
 float u=atan(refl.x,refl.z)*17.;
 float r=hash(floor(u));
 float roof=.03+r*r*.36;
 float edge=abs(fract(u)-.5);
 vec2 win=fract(vec2(u*7.,refl.y*75.));
 float b=step(refl.y,roof)*step(edge,.475)*smoothstep(-.65,-.08,refl.y);
 vec3 city=mix(vec3(.19,.33,.43),vec3(.48,.64,.72),r)+step(.89,win.y)*.085+step(.86,win.x)*.04;
 env=mix(env,city,b*.91);
 float frame=1.-smoothstep(.0,.12,min((.5-abs(localPos.y))*sz.y,(.5-abs(localPos.x+localPos.z-sign(localPos.x+localPos.z)*.5))*4.));
 env=mix(env,env*vec3(.12,.17,.34),night);
 vec4 clip=windowVP*vec4(wp,1.);
 vec2 mirrorUV=clip.xy/clip.w*.5+.5;
 float facing=abs(dot(windowPlane,vec4(wp,1.)));
 if(facing<.09&&reflective>.5&&reflective<1.5&&clip.w>0.&&max(abs(mirrorUV.x-.5),abs(mirrorUV.y-.5))<.5){
   vec2 ripple=vec2(noise2(wp.xy*72.),noise2(wp.zy*81.))-.5;
   env=mix(env,texture2D(windowImage,mirrorUV+ripple*.002*rain).rgb,.91);
 }
 color=env*tint+pow(max(0.,dot(refl,sun)),90.)*vec3(1.,.92,.7)*(1.-night);
 color+=smoothArchitecture*(vec3(.28,.36,.55)*fres+vec3(1.,.91,.77)*
    pow(max(0.,dot(refl,sun)),48.)*.7)*(1.-night*.72);
 color*=.93+.07*visibility();
 color*=1.-.15*frame;
 float on=hash(floor((wp.x+wp.z)*.233)+floor(wp.y*.25)*17.);
 float lightBand=smoothstep(.46,.49,fract(wp.y*.25))*step(fract(wp.y*.25),.81);
 float blind=mix(.75+.25*smoothstep(.2,.27,fract(wp.y*4.3)),.94,smoothstep(.04,.17,fwidth(wp.y)));
 color+=night*step(.53,on)*mix(vec3(.44,.62,1.),vec3(1.,.86,.65),step(.78,on))*(.29+.56*smoothstep(2.,34.,range))*(blind+.37*lightBand);
 alpha=clamp(.33+fres*.61+smoothstep(3.,38.,range)*.48,.24,.94);
 #else
 float vis=light>0.?visibility():0.;
 vec3 amb=mix(vec3(.29,.32,.447),vec3(.535,.598,.76),n.y*.5+.5);
 amb*=.77+.23*smoothstep(0.,23.,wp.y);
 vec2 proj=abs(n.y)>.7?wp.xz:vec2(wp.x+wp.z,wp.y);
 float footprint=length(fwidth(proj));
 float grainA=(noise2(proj*72.)-.5)*(1.-smoothstep(.005,.028,footprint));
 float detail=grainA*.08+(noise2(proj*5.)-.5)*.052+(noise2(proj*.7)-.5)*.074;
 detail-=.036*smoothstep(.982,1.,fract(proj.x*.33))*(1.-smoothstep(.025,.12,footprint))*(1.-smoothstep(8.,30.,range));
 vec3 diffuse=tint;
 #ifdef STREETS
 if(n.y>.7)diffuse=texture2D(streetImage,wp.xz/vec2(1280.,640.)+.5).rgb;
 #endif
 float occlusion=1.;
 vec4 cell=texture2D(borough,wp.xz/vec2(1280.,720.)+.5);
 vec2 delta=wp.xz-((cell.xy-.5)*vec2(1280.,720.));
 vec2 block=abs(delta);
 float wallDist=max(block.x,block.y);
 float inside=(1.-smoothstep(10.7,11.3,wallDist))*step(wp.y,cell.z*1020.-.055);
 if(n.y>.7&&wp.y<.21){
  float wall=max(block.x,block.y)-11.;
  occlusion*=.6+.4*smoothstep(0.,2.4,wall);
  if(min(sz.x,sz.z)>100.)detail+=.13*grainA;
 }
 if(n.y>.72&&sz.y<.31&&max(sz.x,sz.z)>6.){
  vec2 tile=abs(fract(proj*.5)-.5);
  detail-=.052*smoothstep(.492,.5,max(tile.x,tile.y))*(1.-smoothstep(.009,.05,footprint))*(1.-smoothstep(9.,38.,range));
  occlusion*=.77+.23*smoothstep(.0,1.1,11.-max(block.x,block.y));
 }
 if(abs(n.y)<.1&&sz.y>1.3){
  float fy=fract((wp.y+.005)/4.);
  occlusion*=.8+.2*smoothstep(0.,.22,min(fy,1.-fy)*1.6);
 }
 vec3 halfV=normalize(sun+v);
 float spec=pow(max(0.,dot(halfV,n)),34.)*.095;
 #ifdef FITTINGS
   // Natural timber, woven upholstery, screen glass and polished hardware.
   if(distance(tint,vec3(.733,.529,.349))<.025){
     detail+=.17*(noise2(proj*vec2(7.,82.)+noise2(proj*3.)*.49)-.5);
     spec*=1.7;
   }else if(distance(tint,vec3(.463,.792,.945))<.04){
     spec*=4.;
     diffuse+=vec3(.23,.32,.33)*(.65+.35*night);
   }else if(abs(tint.r-.86)<.015&&abs(tint.g-.718)<.014){
     spec*=6.;diffuse+=.18*reflect(-v,n).y;
   }else{
     detail+=.036*sin(proj.x*365.)*sin(proj.y*400.)*(1.-smoothstep(.002,.009,length(fwidth(proj))));
   }
 #endif
 vec3 direct=mix(vec3(.79,.72,.615),vec3(1.27,.68,.32),warm)*(1.-rain*.78);
 color=diffuse*(1.+detail)*(amb*occlusion+direct*light*vis)+spec*vis;
 // One coated finish across colored panels, floors and props.
 // The indoor floor shares the existing window reflection pass.
 if(smoothArchitecture>.5){
   float luma=dot(diffuse,vec3(.213,.715,.072));
   vec3 paint=mix(diffuse,vec3(luma),.07);
   float edge=pow(1.-clamp(dot(n,v),0.,1.),4.);
   vec3 reflected=reflect(-v,n);
   float gloss=1.24;
   float sunKey=smoothstep(.025,.55,light)*vis;
   // Grade shadows by direct-light visibility, independently from contact AO.
   float shadowTone=mix(.67,1.,sunKey);
   vec3 fill=mix(vec3(.58,.49,.46),vec3(.60,.68,.81),n.y*.5+.5);
   vec3 finish=paint*(fill*shadowTone+vec3(.57,.52,.45)*sunKey);
   vec3 horizonLight=mix(vec3(.28,.18,.14),vec3(.44,.57,.81),smoothstep(-.10,.51,reflected.y));
   float highlight=pow(max(0.,dot(halfV,n)),43.)*1.48*vis*light;
   finish+=gloss*(horizonLight*(.085+.48*edge)+vec3(1.,.96,.91)*highlight);
   if(reflective>1.5&&n.y>.91&&inside>.3&&abs(wp.y+windowPlane.w)<.13){
     vec4 clip=windowVP*vec4(wp,1.);
     vec2 uv=clip.xy/clip.w*.5+.5;
     if(clip.w>0.&&all(greaterThan(uv,vec2(.012)))&&all(lessThan(uv,vec2(.988)))){
       vec2 spread=vec2(.005,.008);
       vec3 mirrored=.40*texture2D(windowImage,uv).rgb;
       mirrored+=.15*(texture2D(windowImage,uv+vec2(spread.x,0.)).rgb+
                        texture2D(windowImage,uv-vec2(spread.x,0.)).rgb+
                        texture2D(windowImage,uv+vec2(0.,spread.y)).rgb+
                        texture2D(windowImage,uv-vec2(0.,spread.y)).rgb);
       vec2 border=min(uv,1.-uv);
       float coverage=smoothstep(.012,.055,min(border.x,border.y));
       finish=mix(finish,mirrored*vec3(.86,.91,.98),coverage*(.11+.40*edge));
     }
   }
   if(wallReflective>.5&&abs(n.y)<.15&&inside>.2&&dot(n,wallPlane.xyz)>.95&&
      abs(dot(wallPlane,vec4(wp,1.)))<.075){
     vec4 clip=wallVP*vec4(wp,1.);
     vec2 uv=clip.xy/clip.w*.5+.5;
     vec2 border=min(uv,1.-uv);
     if(clip.w>0.&&min(border.x,border.y)>.016){
       vec2 blur=vec2(.008,.012);
       vec3 bounce=texture2D(wallImage,uv).rgb*.4;
       bounce+=.15*(texture2D(wallImage,uv+blur).rgb+texture2D(wallImage,uv-blur).rgb+
                     texture2D(wallImage,uv+vec2(blur.x,-blur.y)).rgb+
                     texture2D(wallImage,uv+vec2(-blur.x,blur.y)).rgb);
       finish=mix(finish,bounce,smoothstep(.016,.09,min(border.x,border.y))*(.08+.32*edge));
     }
   }
   color=mix(color,finish,(1.-night*.23)*(1.-rain*.26));
 }
 color=mix(color,color*vec3(.29,.365,.55),night);
 if(inside>0.){
   // Exact storey planes otherwise alternate between 0 and 1 under interpolation.
   float tile=fract((wp.y+.005)*.25);
   vec2 area=mod(delta+vec2(2.8,3.),vec2(5.6,6.))-vec2(2.8,3.);
   float localLight=.14+.39*exp(-.13*dot(area,area))*(.56+.44*tile);
   color+=diffuse*localLight*vec3(.97,.914,.82)*inside*(.6+night*.58)*mix(1.,.67,smoothArchitecture);
   // A small diffuse lift for room midtones, weighted away from deep black.
   float roomBounce=smoothstep(.10,.55,dot(diffuse,vec3(.213,.715,.072)));
   color+=diffuse*vec3(.059,.061,.068)*inside*roomBounce*smoothArchitecture;
 }
 if(n.y>.75&&rain>.0&&inside<.2){
   vec3 r=reflect(-v,n);
   float wet=.15+.64*smoothstep(.24,.69,noise2(proj*.63));
   color*=1.-.35*wet;
   color+=wet*(.1+.5*pow(1.-abs(dot(n,v)),3.))*hazeColor();
   color+=pow(max(0.,dot(r,sun)),69.)*vis*.62;
   if(wp.y<.25&&wetLevel<0.&&waterReflection>.5){
     vec4 refl=wetVP*vec4(wp,1.);
     vec2 uv=refl.xy/refl.w*.5+.5;
     uv+=vec2(grainA,noise2(proj*17.+clock*3.)-.5)*.013;
     color=mix(color,texture2D(wetImage,uv).rgb,wet*(.16+.39*pow(1.-abs(v.y),2.)));
   }
 }
 if(sz.y>3.6&&abs(n.y)<.1&&distance(tint,vec3(.063,.09,.145))<.014){
    vec3 r=reflect(-v,n);
    float strip=fract((wp.x+wp.z)*.687);
    color=vec3(.014,.023,.044)+vec3(.09,.14,.23)*(.4+.6*smoothstep(-.45,.6,r.y))*(1.-.8*night);
    color+=pow(1.-abs(dot(n,v)),4.)*.22+pow(max(0.,dot(r,sun)),120.)*.76;
    color*=.75+.25*smoothstep(.0,.03,strip);
 }
 if(sz.y>=15.95&&abs(sz.x-22.)<.025&&abs(sz.z-22.)<.025){
   float u=(abs(n.x)>.5?localPos.z:localPos.x)*22.;
   float fy=fract((wp.y+.63)/4.);
   vec3 r=reflect(-v,n);
   float panel=hash(floor(u/4.3+.5)+floor(wp.y/4.)*17.);
   vec3 panes=mix(vec3(.18,.325,.415),vec3(.59,.785,.934),smoothstep(-.68,.35,r.y)+.16*panel);
   vec3 trim=vec3(.94,.965,.98)*(amb+vec3(.61,.53,.43)*light*vis);
   vec3 satinTrim=vec3(.92,.91,.88)*(mix(vec3(.42,.41,.40),vec3(.49,.57,.67),n.y*.5+.5)+vec3(.65,.62,.58)*smoothstep(.03,.64,light)*vis);
   satinTrim+=vec3(1.,.97,.9)*pow(1.-abs(dot(n,v)),4.)*.062;
   trim=mix(trim,satinTrim,smoothArchitecture*(1.-rain*.32));
   color=tint.r<.3?mix(panes*vec3(.14,.16,.21),trim,step(.955,fract(u/4.3+.5))*.68*(1.-smoothstep(.1,.4,footprint))):trim*(.986+.025*panel);
   bool slit=abs(u)<2.12||mod(floor(wp.y*.25),4.)<.5&&abs(u)<6.3;
   if(tint.r>.3&&slit&&fy>.24&&fy<.88)color=mix(vec3(.105,.143,.214),panes,.19);
   if(fy<.166||abs(u)>10.1||n.y>.5)color=trim;
   
   color=mix(color,tint.r<.3?mix(panes*vec3(.14,.16,.21),trim,.18):trim,smoothstep(.65,3.,footprint));
   color*=1.-night*.79;
   if(abs(n.y)<.5&&(slit||tint.r<.3)&&fy>.35&&fy<.91&&fract(u/4.3+.5)<.9&&panel>.6)
     color+=night*mix(vec3(.22,.45,.74),vec3(.95,.73,.5),step(.8,panel));
 }
 color+=max(vec3(0.),diffuse-.985)*.8;
 if(tint.r>.96&&tint.g<.4) color+=vec3(.15,.025,.0)*(1.+night*2.6);
 if(tint.r>.99&&tint.g>.99)color+=(night+.2)*vec3(1.,.93,.81);
 if(tint.b>.998&&tint.g>.85&&tint.r<.9)color+=night*vec3(.31,.73,1.12);
 if(night>0.&&sz.y>=3.66&&sz.y<3.8&&abs(n.y)<.1&&wallDist>10.75){
   float aperture=fract(wp.y*.25);
   float r=hash(floor((wp.x+wp.z)*.211)+floor(wp.y*.25)*13.);
   float row=smoothstep(.715,.76,aperture)*(1.-smoothstep(.785,.82,aperture));
   float reveal=step(.55,r)*smoothstep(14.,62.,range);
   color+=night*reveal*mix(vec3(.39,.62,1.),vec3(1.,.84,.57),step(.86,r))*(row+.13*aperture);
 }
 if(night>.0){
   vec3 lamp=vec3(delta.x-14.7,wp.y-4.8,delta.y-10.);
   color+=vec3(1.,.77,.48)*night*.7*exp(-.031*dot(lamp,lamp));
   float entrance=min(abs(delta.x),abs(delta.y));
   color+=vec3(.58,.75,1.)*night*.62*exp(-.098*(entrance*entrance+pow(abs(wallDist-11.),2.)+pow(abs(wp.y-2.),2.)));
   if(wp.y>cell.z*1020.-.05&&wallDist<11.2)color+=night*diffuse*vec3(.092,.103,.135);
   if(sz.y>15.&&range>155.&&abs(n.y)<.1){
     vec2 lights=vec2((wp.x+wp.z)/2.6,wp.y*.24);
     float pattern=hash(floor(lights.x)*.63+floor(lights.y)*18.);
     if(pattern>.55&&fract(lights.y)<.64&&fract(lights.x)<.79)color+=vec3(.38,.51,.72)*night;
   }
 }
 #endif
 float haze=1.-exp(-range*range*.0000038-range*(.00071+rain*.0016));
 vec3 fog=mix(hazeColor(),vec3(1.,.949,.865),pow(max(0.,dot(-v,sun)),10.)*(1.-night));
 color=mix(color,fog,haze);
 color+=night*vec3(.07,.117,.216)*exp(-abs(wp.y-24.)*.017)*smoothstep(12.,155.,range);
 if(wp.y<wetLevel)color*=vec3(.34,.69,.81);
 if(smoothArchitecture>.5)color=polishHighlightRollOff(color);
 #ifndef WINDOW
 if(smoothArchitecture>.5){
   vec3 emission=vec3(0.);
   if(distance(tint,vec3(255.,248.,209.)/255.)<.002)emission=vec3(1.,.985,.94);
   if(distance(tint,vec3(233.,254.,255.)/255.)<.002)emission=vec3(.92,.99,1.);
   if(distance(tint,vec3(255.,51.,58.)/255.)<.002)emission=vec3(1.,.38,.44);
   if(distance(tint,vec3(255.,190.,65.)/255.)<.002)emission=vec3(1.,.80,.43);
   color=max(color,emission*(1.-.76*haze));
 }
 #endif
 gl_FragColor=vec4(color,alpha);
}`;
function lighting(renderer,scene,cam){
 const sun=V(.69,.76,-.46).normalize();
 const bytes=new Uint8Array(256*256),rand=randomSequence(421);
 for(let i=0;i<bytes.length;i++)bytes[i]=rand()*256;
 const grain=new THREE.DataTexture(bytes,256,256,THREE.RedFormat);
 grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
 grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
 const resolution=Math.min(renderer.capabilities.maxTextureSize,4096);
 const depth=new THREE.WebGLRenderTarget(resolution,resolution);
 depth.depthTexture=new THREE.DepthTexture(resolution,resolution,THREE.UnsignedIntType);
 const sunCam=new THREE.OrthographicCamera(-620,620,535,-535,1,1760);
 sunCam.position.copy(sun).multiplyScalar(860).add(V(0,73,0));sunCam.lookAt(0,73,0);sunCam.updateMatrixWorld();
 const windowTarget=new THREE.WebGLRenderTarget(768,432);
 const wallTarget=new THREE.WebGLRenderTarget(384,216);
 const locations=new Uint8Array(512*512*4);
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   const b=world.nearest(i*2.5-640,j*1.40625-360),k=(j*512+i)*4;
   locations[k]=Math.round((b.x+640)*255/1280);locations[k+1]=Math.round((b.z+360)*255/720);locations[k+2]=b.floors;
 }
 const borough=new THREE.DataTexture(locations,512,512);borough.needsUpdate=true;
 const uniforms={smoothArchitecture:{value:smoothArchitecture?1:0},night:{value:0},warm:{value:0},rain:{value:0},clock:{value:0},
  waterReflection:{value:0},borough:{value:borough},wetImage:{value:null},wetVP:{value:new THREE.Matrix4()},
  wallImage:{value:wallTarget.texture},wallVP:{value:new THREE.Matrix4()},
  wallPlane:{value:new THREE.Vector4()},wallReflective:{value:0},
  windowImage:{value:windowTarget.texture},windowVP:{value:new THREE.Matrix4()},windowPlane:{value:new THREE.Vector4()},reflective:{value:0},
  sun:{value:sun},grain:{value:grain},shade:{value:depth.depthTexture},texel:{value:1/resolution},
  sunVP:{value:new THREE.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)},wetLevel:{value:-8}};
 const basic=new THREE.ShaderMaterial({uniforms,vertexShader:boxVS,fragmentShader:boxFS});
 const glass=new THREE.ShaderMaterial({uniforms,vertexShader:boxVS,fragmentShader:boxFS,defines:{WINDOW:1},transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(850,40,20),new THREE.ShaderMaterial({
   side:THREE.BackSide,depthWrite:false,uniforms,
   vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
   fragmentShader:skyGLSL+`varying vec3 ray;void main(){vec3 color=skyColor(normalize(ray));gl_FragColor=vec4(mix(color,polishHighlightRollOff(color),smoothArchitecture*.67),1.);}`
 }));
 sky.frustumCulled=false;sky.renderOrder=4;scene.add(sky);
 const mirror=new THREE.WebGLRenderTarget(640,360),mirrorCam=new THREE.PerspectiveCamera();
 const reflMatrix=new THREE.Matrix4();
 const water=new THREE.Mesh(new THREE.PlaneGeometry(2500,2500),new THREE.ShaderMaterial({
   uniforms:{...uniforms,t:{value:0},refl:{value:mirror.texture},reflVP:{value:reflMatrix}},side:THREE.DoubleSide,
   vertexShader:`varying vec3 pos;varying vec4 rp;uniform mat4 reflVP;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;rp=reflVP*vec4(pos,1.);gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
   fragmentShader:skyGLSL+`
   varying vec3 pos;varying vec4 rp;uniform float t,waterReflection;uniform sampler2D refl;
   float wave(vec2 uv){
    return noise2(uv*vec2(.48,1.47)+t*.61)*.53+noise2(uv*vec2(1.6,4.)-t*.93)*.31+noise2(uv*vec2(5.,13.)+t*1.1)*.16;
   }
   void main(){
    vec3 eye=normalize(cameraPosition-pos);vec2 uv=pos.xz;
    float h=wave(uv);vec2 dn=vec2(h-wave(uv+vec2(.095,0.)),h-wave(uv+vec2(0.,.095)));
    vec3 n=normalize(vec3(dn.x,1.,dn.y));
    vec3 r=reflect(-eye,n);
    float f=pow(1.-abs(dot(n,eye)),3.);
    vec3 env;
    if(waterReflection>.5){
      vec2 tc=rp.xy/rp.w*.5+.5+dn*.07;
      env=texture2D(refl,tc).rgb;
    }else{
      env=mix(hazeColor(),vec3(.22,.39,.58)*(1.-.85*night),smoothstep(0.,.8,r.y));
    }
    vec3 col=mix((vec3(.018,.214,.27)+h*vec3(.03,.16,.2))*(1.-night*.79),env,.41+.55*f);
    float d=length(cameraPosition-pos);
    col+=vec3(1.,.91,.7)*pow(max(0.,dot(sun,r)),270.)*2.;
    col=mix(col,hazeColor(),smoothstep(135.,790.,d));
    gl_FragColor=vec4(col,1.);
   }`
 }));
 water.rotation.x=-Math.PI/2;scene.add(water);
 const override=new THREE.MeshDepthMaterial();
 function bake(){
   sky.visible=water.visible=false;
   scene.overrideMaterial=override;renderer.setRenderTarget(depth);renderer.render(scene,sunCam);
   scene.overrideMaterial=null;renderer.setRenderTarget(null);sky.visible=water.visible=true;
 }
 const finish=atmosphere(renderer,scene,cam,uniforms);
 let frame=0,solar=-100;
 function setTime(mode,storm,phase){
   const hour=mode==="cycle"?(5+phase*24)%24:({day:12,morning:6.7,dusk:17.65,night:23})[mode];
   const elev=Math.sin((hour-6)*Math.PI/12);
   const night=1-clamp((elev+.21)*4,0,1);
   uniforms.night.value=night;
   uniforms.warm.value=(1-night)*(1-clamp((elev-.03)*1.8,0,1));
   uniforms.rain.value=storm?1:0;
   if(Math.abs(hour-solar)>.14){
     solar=hour;
     sun.set(-Math.cos((hour-8)*Math.PI/12),Math.max(.135,Math.abs(elev)*.85),Math.cos((hour-9)*Math.PI/12)).normalize();
     sunCam.position.copy(sun).multiplyScalar(860).add(V(0,73,0));sunCam.lookAt(0,73,0);sunCam.updateMatrixWorld();
     uniforms.sunVP.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
     if(light.shadows)light.shadows();
   }
 }
 // Reflect the camera across the most prominent nearby curtain wall.
 function windows(){
   const pos=cam.position,dir=cam.getWorldDirection(V());
   let best=-1,normal,point;
   for(const b of world.buildings){
     if(dist(b,pos)>42||pos.y>b.h+8)continue;
     for(const s of [-1,1])for(const axis of [0,1]){
       const n=axis?V(s,0,0):V(0,0,s),a=V(b.x,clamp(pos.y,1,b.h-1),b.z).addScaledVector(n,10.91);
       const vec=a.clone().sub(pos),len=vec.length(),fwd=dir.dot(vec)/len;
       const score=(fwd+.22)*Math.abs(n.dot(dir))/(len+4);
       if(n.dot(vec)<-.07&&score>best){best=score;normal=n;point=a}
     }
   }
   uniforms.reflective.value=0;
   if(best<.004)return;
   captureReflection(normal,point,1,true);
 }
 function captureReflection(normal,point,mode,hideGlass){
   const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,point);
   const wall=mode===3;
   (wall?uniforms.wallPlane:uniforms.windowPlane).value.set(normal.x,normal.y,normal.z,plane.constant);
   mirrorCam.copy(cam);
   mirrorCam.position.addScaledVector(normal,-2*plane.distanceToPoint(cam.position));
   const aim=cam.getWorldDirection(V()).reflect(normal).add(mirrorCam.position);
   mirrorCam.up.copy(V(0,1,0).applyQuaternion(cam.quaternion)).reflect(normal);
   mirrorCam.lookAt(aim);mirrorCam.updateMatrixWorld();
   plane.applyMatrix4(mirrorCam.matrixWorldInverse);
   const c=new THREE.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   const m=mirrorCam.projectionMatrix.elements;
   const q=new THREE.Vector4((Math.sign(c.x)+m[8])/m[0],(Math.sign(c.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
   c.multiplyScalar(2/c.dot(q));m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w;
   (wall?uniforms.wallVP:uniforms.windowVP).value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
   const oldMode=uniforms.reflective.value,oldWall=uniforms.wallReflective.value;
   uniforms.reflective.value=0;
   uniforms.wallReflective.value=0;
   (wall?uniforms.wallImage:uniforms.windowImage).value=null;
   const glassVisible=glass.visible;
   if(hideGlass)glass.visible=false;
   renderer.setRenderTarget(wall?wallTarget:windowTarget);renderer.render(scene,mirrorCam);
   renderer.setRenderTarget(null);
   glass.visible=glassVisible;
   if(wall){
     uniforms.wallImage.value=wallTarget.texture;
     uniforms.reflective.value=oldMode;
     uniforms.wallReflective.value=1;
   }else{
     uniforms.windowImage.value=windowTarget.texture;
     uniforms.reflective.value=mode;
     uniforms.wallReflective.value=oldWall;
   }
 }
 function roomWall(eye){
   const direction=cam.getWorldDirection(V());
   let best=.12,normal,point;
   for(const part of world.around(eye.x,eye.z,7)){
     if((part.type!=="wall"&&part.type!=="concrete")||part.h<1.25||
        eye.y<part.lo||eye.y>part.hi)continue;
     const xFace=part.w<part.d;
     const side=Math.sign(xFace?eye.x-part.x:eye.z-part.z);
     const distance=side*(xFace?eye.x-part.x:eye.z-part.z)-(xFace?part.w:part.d)*.5;
     if(distance<.19||distance>7)continue;
     const n=xFace?V(side,0,0):V(0,0,side);
     const p=V(part.x,eye.y,part.z).addScaledVector(n,(xFace?part.w:part.d)*.5+.004);
     const cross=xFace?Math.abs(eye.z-part.z):Math.abs(eye.x-part.x);
     const width=(xFace?part.d:part.w)*.5;
     if(cross>width+2)continue;
     const score=(.26-.74*direction.dot(n))/(1+distance*.27+Math.max(0,cross-width));
     if(score>best){best=score;normal=n;point=p;}
   }
   if(normal)captureReflection(normal,point,3,false);
   else uniforms.wallReflective.value=0;
 }
 function draw(y,t,options){
   uniforms.clock.value=t;
   uniforms.wetLevel.value=water.position.y=Math.max(-.86,y);water.material.uniforms.t.value=t;
   water.visible=true;
   const visible=water.visible,planeY=water.position.y;
   const indoors=state==="play"&&run.life.room&&cam.position.y>planeY+4;
   const detailed=options.reflections==="all";
   const useWater=options.reflections!=="off";
   const cadence=indoors&&!uniforms.rain.value?12:detailed?3:6;
   const waterPass=useWater&&frame%cadence===0;
   frame++;
   if(!useWater)uniforms.waterReflection.value=0;
   if(!detailed){
     uniforms.reflective.value=0;
     uniforms.wallReflective.value=0;
   }
   if((visible||uniforms.rain.value)&&waterPass){
     mirrorCam.copy(cam);mirrorCam.position.y=2*planeY-cam.position.y;
     const dir=cam.getWorldDirection(V());dir.y*=-1;
     mirrorCam.up.set(0,-1,0);mirrorCam.lookAt(mirrorCam.position.clone().add(dir));mirrorCam.updateMatrixWorld();
     // Oblique near clipping plane at sea level.
     const plane=new THREE.Plane(V(0,1,0),-planeY).applyMatrix4(mirrorCam.matrixWorldInverse);
     const c=new THREE.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
     const m=mirrorCam.projectionMatrix.elements;
     const q=new THREE.Vector4((Math.sign(c.x)+m[8])/m[0],(Math.sign(c.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
     c.multiplyScalar(2/c.dot(q));m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w;
     reflMatrix.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
     uniforms.waterReflection.value=0;
     uniforms.wetImage.value=null;
     water.visible=false;renderer.setRenderTarget(mirror);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);water.visible=visible;
     uniforms.wetVP.value.copy(reflMatrix);uniforms.wetImage.value=mirror.texture;uniforms.waterReflection.value=1;
   }
   // Stagger the planar passes and reuse their original projection matrices.
   const eye=cam.position;
   const building=smoothArchitecture&&detailed?world.nearest(eye.x,eye.z):null;
   const floor=Math.floor(eye.y/4)*4;
   const floorVisible=building&&eye.y>floor+.35&&floor>=0&&floor<building.h&&
     Math.max(Math.abs(eye.x-building.x),Math.abs(eye.z-building.z))<10.7;
   if(!detailed||(uniforms.reflective.value===2&&(!floorVisible||Math.abs(floor+uniforms.windowPlane.value.w)>.08))){
     uniforms.reflective.value=0;
   }
   if(!floorVisible)uniforms.wallReflective.value=0;
   if(detailed&&!waterPass&&frame%3===2){
     if(floorVisible){
       if(frame%9===5&&uniforms.reflective.value===2)roomWall(eye);
       else captureReflection(V(0,1,0),V(0,floor+.025,0),2,false);
     }else windows();
   }
   finish(options);
 }
 return {basic,glass,bake,draw,setTime};
}
