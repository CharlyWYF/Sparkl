"use strict";
// Fictional tenants. Keep the brand identity shared by the directory,
// exterior signage, electronic panels and streamed storeys.
const sectors=[
 ["医药","PHARMA",0x00a69c,"生命科学","分子展厅"],
 ["金融","CAPITAL",0x2353ae,"资产管理","交易大厅"],
 ["教育","ACADEMY",0xf49727,"教育咨询","阶梯教室"],
 ["电商","MARKET",0xed562f,"云商","样品仓"],
 ["建筑","ARCHITECTS",0x2292bc,"建筑事务所","沙盘厅"],
 ["律所","LEGAL",0x99643a,"律师事务所","档案室"],
 ["互联网","NETWORKS",0x6154c6,"云计算","数据中心"],
 ["汽车","MOTORS",0xe63842,"汽车设计","概念车展厅"]
];
const names=[
 ["LYVORA","黎沃"],["MERIDIA","衡川"],["BRIGHTREE","明棠"],["JETCART","捷舟"],
 ["FOLDLINE","折线"],["WESTMERE","西沅"],["NIMBUS IX","云屿"],["RAEVEN","锐文"],
 ["VIRENNE","维恩"],["CRESSA","嘉澜"],["HAVENIQ","海问"],["ORDEO","奥递"],
 ["VANTEL","凡图"],["SABLE & CO","玄石"],["AETHERN","以太港"],["LYNXA","凌夏"],
 ["ORISYN","欧瑞"],["KIRINDA","麒达"],["LUMENN","朗晨"],["CORALIN","珊海"],
 ["MASSFORM","体构"],["PENNOR","平诺"],["TESSERA","格数"],["AVELTA","越驰"],
 ["CYLORA","西珞"],["WINDROW","风序"],["AXENT","轴心"],["VERLO","维陆"],
 ["LARCH","落叶松"],["HOLTEN","皓庭"],["SENSA","森数"],["TALERA","塔乐"]
];
const hexColor=n=>"#"+n.toString(16).padStart(6,"0");
function assignCompanies(ranking){
 let n=0;
 for(const b of ranking){
   if(b.use!==1)continue;
   const id=n++,k=id%8,seq=Math.floor(id/names.length);
   const [name,zh]=names[id%names.length];
   const owner=b.owner={id,k,name:seq?name+" "+seq:name,zh:zh+sectors[k][0]+(seq?" "+seq:""),color:sectors[k][2]};
   b.leases=Array.from({length:b.floors},(_,f)=>{
     if(f<4||f>=b.floors-2||f%6<3)return owner;
     const band=Math.floor(f/6);
     const t=(k+1+(band+id)%7)%8;
     const [en,cn]=names[(id*7+band*3+11)%names.length];
     return {k:t,name:en+" "+sectors[t][1],zh:cn+sectors[t][3],color:sectors[t][2]};
   });
   b.accent=owner.color;
   b.adSide=(b.zone===4&&(b.j>0||b.index===60))?1:2;
 }
}
function officeSuite(b,f,plan,{item,table,chair,pc,art,door,wallX,wallZ,variant,dz}){
 const firm=b.leases[f],{k,color}=firm;
 const dark=0x1a2f42,metal=0x849bab,white=0xf2f4f2,oak=0xbb8759;
 plan.name=firm.zh+" · "+(f?sectors[k][4]:"接待厅");
 const split=5.66+dz;
 door(-10.84,-.12,split,-2.46,["记录室","会议室","教研室","订单室","评审室","会客室","运维室","设计室"][k]);
 wallZ(-.12,split,10.86);
 table(-5.54,8.36,4.46,1.1,k===5?oak:white,.78,true);
 for(const s of [-1,1])for(let j=-1;j<=1;j++)chair(-5.54+j*1.42,8.36+s*1.04,s,color);
 art(-6,split+.15,3.23,color);
 if(f){
   table(-5.33,3,4.34,1.03,k===5?oak:dark,.78,true);
   pc(-6.4,3,1);pc(-4.18,3,1);
 }
 item(5.9,.02,6.65,8.4,.03,7.31,color);
 item(6.12,3.53,5.64,6.27,.095,.22,fixtureTint("warm",0xfffff3));
 const X=5.84+dz*.6;
 if(k===0){
   // Display instruments and an architectural double helix.
   table(5.2,5.25,2.12,2.12,white,.32);
   plan.helix=true;
   for(let j=0;j<3;j++){
     const x=3.4+j*2.42;
     table(x,9.36,2.07,1.23,white,.97);
     item(x,1.44,9.37,1.66,.94,.96,metal);
     item(x,1.63,8.86,1.19,.36,.066,0x76caf1);
     item(x+.44,1.19,8.85,.17,.12,.062,color);
     item(x-.3,1.19,8.85,.79,.11,.062,dark);
   }
   wallZ(9.09,3,7.84,color);
   for(let j=0;j<7;j++)item(8.83,1.52,3.45+j*.62,.47,2.86,.45,j%2?white:metal);
 }else if(k===1){
   for(let j=0;j<2;j++){
     const z=3.41+j*3.96;
     table(X,z,6.5,1.27,white,.78,true);
     for(let u=-1;u<=1;u++){
       const screen=pc(X+u*1.79,z-.21,1),start=plan.items.length;
       item(X+u*1.79,1.98,z-.21,1.56,.68,.09,dark);
       for(let a=0;a<9;a++)item(X+u*1.79+(a-4)*.154,1.98,z-.15,.082,.17+.29*Math.abs(Math.sin(a+u+f)),.027,a%3?0x4ac590:0xf27749);
       for(const part of plan.items.slice(start)){part.owner=screen;screen.visual.push(part)}
     }
   }
 }else if(k===2){
   wallX(1.94,9.95,9.65,color);
   item(5.93,1.96,9.54,5.76,2.27,.057,white);
   for(let j=0;j<3;j++){
     const z=3.6+1.86*j,h=(2-j)*.17;
     table(5.75,z,6.7,.57,oak,.77+h);
     for(let u=-2;u<=2;u++){chair(5.75+u*1.32,z-.65,-1,color);item(5.75+u*1.32,.825+h,z,.47,.035,.36,white)}
   }
 }else if(k===3||k===6){
   for(let t=0;t<3;t++)for(let j=0;j<4;j++){
     const x=3.47+t*2.93,z=3.54+j*1.69;
     if(k===6){
       table(x,z,1.11,1.47,dark,2.74);
       for(let m=0;m<9;m++){
         item(x-.575,.37+m*.26,z,.05,.14,1.24,metal);
         item(x-.611,.37+m*.26,z+.47,.03,.06,.17,m%2?0x66ffc0:0x98d9ff);
       }
     }else{
       item(x,1.56,z,.099,3.09,.091,color);
       for(let m=0;m<3;m++){
         item(x,.38+m*.93,z,.96,.095,1.7,metal);
         item(x,.74+m*.93,z,.83,.63,1.26,0xc59261);
         item(x-.43,.76+m*.93,z,.027,.26,.46,white);
       }
     }
   }
 }else if(k===4){
   table(6,5.95,5.55,4.37,white,.89);
   for(let z=-2;z<=2;z++)for(let x=-3;x<=3;x++){
     const h=.16+1.83*Math.abs(Math.cos(x*5.36+z+f))**6;
     item(6+x*.73,.94+h*.5,6+z*.77,.51,h,.61,(x+z)%4?white:color);
   }
   wallX(2.28,9.68,9.62,dark);art(5.86,9.46,5.08,color,-1);
 }else if(k===5){
   table(X,4.78,4.89,1.4,oak);
   for(const s of [-1,1])for(let j=-1;j<=1;j++)chair(X+j*1.45,4.78+s*1.26,s,dark);
   for(let j=0;j<4;j++){
     const x=3.18+1.88*j;
     item(x,1.64,9.3,1.82,3.28,.75,oak);
     for(let t=0;t<5;t++)for(let u=0;u<6;u++)item(x-.68+.27*u,.46+t*.56,8.91,.23,.41,.12,[dark,0x7f2f26,0x396466][(u+j+t)%3]);
   }
 }else{
   table(5.89,6,5.87,3.16,dark,.29);
   item(5.89,.96,6,4.43,.74,1.94,color);
   item(5.89,1.54,6,2.78,.73,1.75,0x294457);
   item(5.89,1.95,6,2.98,.11,1.87,color);
   for(const s of [-1,1]){
     item(5.89+1.64*s,1.49,6,.88,.075,1.77,0x678797,-s*.86);
     item(5.89+2.23*s,1.04,6,.059,.14,1.52,fixtureTint("cool",0xffffee));
   }
   plan.car=true;
 }
}

// A floor directory on the core wall. Reuse one texture as the player
// moves instead of allocating an atlas for thousands of room signs.
function directory(scene){
 const c=document.createElement("canvas");c.width=1024;c.height=256;
 const ctx=c.getContext("2d"),map=new THREE.CanvasTexture(c);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(4.56,1.14),new THREE.MeshBasicMaterial({map}));
 scene.add(panel);
 let token;
 return (b,f)=>{
   panel.visible=!!b.leases?.[f];
   if(!panel.visible)return;
   const company=b.leases[f],key=b.index+"/"+f;
   if(key===token)return;
   token=key;
   panel.position.set(b.x-3.56,f*4+1.87,b.z-1.865);
   const ink=hexColor(company.color);
   ctx.fillStyle="#132437";ctx.fillRect(0,0,1024,256);
   ctx.fillStyle=ink;ctx.fillRect(0,0,203,256);
   ctx.fillStyle="#fff";ctx.font="bold 95px Arial";ctx.fillText(String(f+1).padStart(2,"0"),40,162);
   ctx.font="bold 67px Arial";ctx.fillText(company.name,242,92,733);
   ctx.font="bold 35px Microsoft YaHei";ctx.fillText(company.zh+"    /    "+(b.plans[f].name.split(" · ").pop()),246,157,740);
   ctx.fillStyle="#b2c9d9";ctx.font="bold 24px Arial";ctx.fillText(b.owner.name+"   /   "+sectors[b.owner.k][1]+"     •     "+(f+1)+"F",246,217,738);
   map.needsUpdate=true;
 };
}
