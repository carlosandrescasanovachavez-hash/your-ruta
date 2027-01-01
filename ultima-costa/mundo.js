import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import {Tree} from './arbol.js';
const $=i=>document.getElementById(i), {sin,cos,PI,min,max,abs,hypot,floor,sqrt,atan2,exp}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647}, rr=(a,b)=>a+(b-a)*R(), pick=a=>a[floor(R()*a.length)];
const movil=matchMedia('(pointer:coarse)').matches;
const paso=async(t,p)=>{$('est').setAttribute('aria-label',t);$('bar').firstChild.style.width=p+'%';await new Promise(r=>setTimeout(r,20))};

/* ───── Archivos: relieve medido (Terrain Tiles), imagen Sentinel-2 (EOX) y texturas ───── */
let hechos=0;const ARCH=['d/cerca.png','d/lejos.png','d/n_cerca.jpg','d/n_lejos.jpg','d/sat_cerca.jpg','d/sat_lejos.jpg','tx/pasto.jpg','tx/ripio.jpg','tx/tierra.jpg','tx/agua.jpg','tx/h_coi.png','tx/h_pin.png','tx/h_ala.png','tx/c_oak.jpg','tx/cn_oak.jpg','tx/c_pine.jpg','tx/cn_pine.jpg'];
const IMG={};await Promise.all(ARCH.map(async a=>{const i=new Image();i.src=a;await i.decode();IMG[a]=i;$('bar').firstChild.style.width=(++hechos/ARCH.length*30)+'%'}));
const pix=(a,w,h)=>{const c=document.createElement('canvas');c.width=w||IMG[a].width;c.height=h||IMG[a].height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(IMG[a],0,0,c.width,c.height);return g.getImageData(0,0,c.width,c.height).data};
const foto=(a,srgb=1,rep=0)=>{const t=new T.Texture(IMG[a]);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;if(!rep)t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=8;t.needsUpdate=true;return t};
const DEM={};for(const[k,x,z,m]of[['cerca',-9434.753,-13092.937,28.626335],['lejos',-24077.123,-27735.308,57.25267]]){const p=pix('d/'+k+'.png'),w=IMG['d/'+k+'.png'].width,h=p.length/4/w,a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=(p[i*4]*256+p[i*4+1])/20-200;DEM[k]={a,w,h,x,z,m}}
const lee=(D,x,z)=>{const u=clamp((x-D.x)/D.m,0,D.w-1.001),v=clamp((z-D.z)/D.m,0,D.h-1.001),i=u|0,j=v|0,f=u-i,g=v-j,o=j*D.w+i,a=D.a;return (a[o]*(1-f)+a[o+1]*f)*(1-g)+(a[o+D.w]*(1-f)+a[o+D.w+1]*f)*g};
const dem=(x,z)=>abs(x)<8800&&abs(z)<8600?lee(DEM.cerca,x,z):lee(DEM.lejos,x,z);
const demS=(x,z)=>{let t=0;for(const[u,v,w]of[[0,0,2],[22,0,1],[-22,0,1],[0,22,1],[0,-22,1],[16,16,1],[-16,16,1],[16,-16,1],[-16,-16,1]])t+=max(1,lee(DEM.cerca,x+u,z+v))*w;return t/10};
const satP=pix('d/sat_cerca.jpg',1024,1024),satL=(x,z)=>{const i=clamp((x+7624)/16675*1024|0,0,1023),j=clamp((z+8312)/16699*1024|0,0,1023),o=(j*1024+i)*4;return[satP[o]/255,satP[o+1]/255,satP[o+2]/255]};
/* ───── Plano: píxeles del mapa OSM (zoom 17) → metros; x = este, z = sur, origen en la iglesia ───── */
const P=(x,y)=>[(x-500)*.94,(y-530)*.94], PP=s=>s.trim().split(/\s+/).map(q=>P(...q.split(',').map(Number)));
const CALLES=[
 {n:'Avenida Cochamó',w:8,m:'asf',p:PP('395,-60 428,50 458,128 480,186 497,228 508,248 524,265 556,278 700,320 858,362 1000,398 1120,440 1333,505'),v:1,dens:.85},
 {n:'Calle Catedral',w:8.6,m:'horm',p:PP('556,278 532,345 512,415 498,470 478,540 462,604'),v:1,dens:.72},
 {n:'Costanera Arturo Prat',w:7,m:'horm',p:PP('300,572 325,586 352,597 400,603 462,605 548,607'),dens:1,lado:-1},
 {n:'Juan Jesús Molina',w:6.4,m:'horm',p:PP('352,597 361,570 371,552 415,559 467,569'),v:1,dens:1},
 {n:'La Paz',w:5,m:'rip',p:PP('491,499 420,483 335,458 240,440'),dens:.3},
 {n:'Teniente Merino',w:5.4,m:'rip',p:PP('530,362 640,392 700,408 775,422 785,400 808,380 850,362'),dens:.7},
 {n:'Pasaje Posta',w:4.6,m:'rip',p:PP('656,396 632,472'),dens:0},
 {n:'Calle Doña Ana',w:5,m:'rip',p:PP('575,40 568,110 598,152 578,215 556,278'),dens:.8},
 {n:'Pedro Pablo Rojas',w:5.4,m:'rip',p:PP('598,152 700,182 815,208 890,228'),dens:.9},
 {n:'Pasaje interior',w:4.6,m:'rip',p:PP('570,240 640,246 700,255 738,277 760,272 768,250 778,198'),dens:.6},
 {n:'Calle 1',w:5,m:'rip',p:PP('815,208 782,340'),dens:.9},
 {n:'Moisés Morales',w:5,m:'rip',p:PP('890,228 855,360'),dens:.9},
 {n:'Camino Justo Donoso',w:4.4,m:'rip',p:PP('890,228 960,150 1010,95 1075,85'),dens:.5},
 {n:'Sendero costero',w:2.6,m:'rip',p:PP('300,572 268,546 185,508'),dens:0}];
const segd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/L,0,1),px=a[0]+dx*t-x,pz=a[1]+dz*t-z;return [hypot(px,pz),t,dx*(z-a[1])-dz*(x-a[0])]};
const polyd=(x,z,p)=>{let m=1e9;for(let i=1;i<p.length;i++){const d=segd(x,z,p[i-1],p[i])[0];if(d<m)m=d}return m};
const calleD=(x,z,ex)=>{let b=null,m=1e9;for(const c of CALLES){if(c===ex)continue;const d=polyd(x,z,c.p)-c.w/2;if(d<m){m=d;b=c}}return [m,b]};
const dentro=(x,z,p)=>{let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
const ESTE=[[-350,-14000],[-150,-4000],[-170,-2200],...PP('242,-793 122,-313 82,27 -18,187 -86,427 -40,470 0,475 65,465 130,515 200,530 260,562 300,588 350,609 420,615 470,617 550,619 563,642 590,640 620,607 650,587 700,564 760,547 830,554 900,580 935,612 962,660 990,662 1060,627 1110,592 1160,577 1250,582 1333,577 1500,640 1662,767 1902,927 2002,1087 2722,1127 2962,1607 2602,1887 2602,2167'),[1900,3000],[1300,4200],[300,5300],[-700,5900],[-900,7500],[-1500,14000],[14000,14000],[14000,-14000]];
const E2=[...ESTE,ESTE[0]];
/* ruido y relieve */
const hs=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295};
const vn=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hs(i,j),hs(i+1,j),u),mix(hs(i,j+1),hs(i+1,j+1),u),v)};
const fbm=(x,y,o=4)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};
const cres=(x,y)=>{let a=.55,s=0,w=1;for(let i=0;i<6;i++){let n=1-abs(2*vn(x,y)-1);n*=n*w;w=clamp(n*1.6,0,1);s+=a*n;x=x*2.07+31;y=y*2.07+7;a*=.5}return s};
const PRAT=CALLES[2].p;
const EST={c:P(1058,360),a:.307,w:114,h:62};
const loc=(o,x,z)=>{const dx=x-o.c[0],dz=z-o.c[1];return[dx*cos(o.a)+dz*sin(o.a),-dx*sin(o.a)+dz*cos(o.a)]};
const costa=(x,z)=>{const d=polyd(x,z,E2);return dentro(x,z,ESTE)?[d,1]:[-d,0]};
const X0=-440,X1=800,Z0=-560,Z1=220,DG=3.1;
const perfil=d=>d<=0?max(-14,d*.1-.05):d<5?.3*d:d<10?mix(1.5,3.2,ss(5,10,d)):3.2+(d-10)*.145;
function HP(x,z){ /* pueblo: orilla a escala + relieve medido */
  const d=costa(x,z)[0];let h=perfil(d);if(d>12)h=mix(h,max(demS(x,z),3.4),ss(14,95,d));
  if(z>20&&z<110&&x>-215&&x<70){let b=[1e9],s=0;for(let i=1;i<PRAT.length;i++){const k=segd(x,z,PRAT[i-1],PRAT[i]);if(k[0]<b[0])b=k}
    s=b[2]>0?b[0]:-b[0];const k=1-ss(44,58,x);if(b[0]<24&&x<58){if(s<7.1)h=mix(h,s>-7?3.2:mix(max(h,3.2),3.2,ss(-21,-7,s)),k);else h=mix(h,min(h,d>0?min(2.2,.45*d+.1):h),k)}}
  if(x>440&&x<610&&z>-240&&z<-80){const[u,v]=loc(EST,x,z),k=(1-ss(56,76,abs(u)))*(1-ss(30,46,abs(v)));h=mix(h,EST.y,k)}
  return h}
EST.y=demS(...EST.c);
function H(x,z){const q=max(X0-x,x-X1,Z0-z,z-Z1);if(q<=0)return HP(x,z);if(q>260)return dem(x,z);return mix(HP(x,z),dem(x,z),ss(0,260,q))}

/* ───── Render ───── */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
let pr=min(devicePixelRatio||1,movil?1.6:1.75);ren.setPixelRatio(pr);
ren.toneMapping=T.AgXToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.type=T.PCFSoftShadowMap;
T.ShaderChunk.fog_fragment='#ifdef USE_FOG\nfloat fogFactor=1.-exp(-fogDensity*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif';
T.ShaderChunk.tonemapping_fragment='#if defined( TONE_MAPPING )\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);{vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.2126,.7152,.0722));q=mix(vec3(l),q,1.28);gl_FragColor.rgb=pow(max(q,0.),vec3(1.32))*1.17;}\n#endif';
const esc=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.3,62000);cam.rotation.order='YXZ';
esc.fog=new T.FogExp2(0x9fc0d8,.00002);
const sol=new T.DirectionalLight(0xffffff,3);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.bias=-.0004;sol.shadow.normalBias=.06;esc.add(sol,sol.target);
const hemi=new T.HemisphereLight(0xbcd9f2,0x59603f,.6);esc.add(hemi);for(const l of[sol,hemi])l.layers.enable(1);

await paso('Pintando tejuelas, zinc y piedra…',12);
/* ───── Texturas en canvas (sin fotos) ───── */
const lienzo=(s,f)=>{const c=document.createElement('canvas');c.width=c.height=s;f(c.getContext('2d'),s);return c};
const gris=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`;
const grano=(g,s,n,a,b,t=1.6)=>{for(let i=0;i<n;i++){g.fillStyle=gris(rr(a,b),rr(.05,.3));g.fillRect(R()*s,R()*s,rr(.5,t),rr(.5,t))}};
const TEX={},SUELO={ao:{value:null},mk:{value:null},ht:{value:null}};
const RUI=`float rh(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}float rf(vec3 p){return rn(p)*.6+rn(p*2.3+11.)*.4;}\n`;
const tex=(k,s,tile,f,bump=0,op={})=>{const t=new T.CanvasTexture(lienzo(s,f));t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.repeat.set(1/tile,1/(op.tv||tile));
  const b=bump?t.clone():null;if(b)b.colorSpace=T.NoColorSpace;
  const M=TEX[k]=new T.MeshStandardMaterial({map:t,bumpMap:b,bumpScale:bump,vertexColors:true,roughness:op.r??.9,metalness:op.me??0,envMapIntensity:(op.e??.55)*1.6});
  const vj={tej:.34,tec:.5,tab:.26,tron:.25,zin:.42,mad:.3,pie:.3,hor:.22,asf:.25,rip:.25}[k];if(vj){const piso=/hor|asf|rip/.test(k);M.customProgramCacheKey=()=>'env'+k;M.onBeforeCompile=s=>{s.uniforms.uSA=SUELO.ao;s.vertexShader='varying vec3 vWp;varying vec3 vWn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;vWn=normal;');
   s.fragmentShader='uniform sampler2D uSA;varying vec3 vWp;varying vec3 vWn;'+RUI+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {float a=rf(vWp*.33),b=rf(vWp*vec3(1.9,.35,1.9)+7.),c=rf(vWp*2.6+3.);diffuseColor.rgb*=1.+${vj.toFixed(2)}*(a*1.1+b*.9-1.);
   ${k==='tec'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.17,.07),smoothstep(.5,.8,a*.55+c*.5)*.55);':''}${k==='zin'?'float ox=smoothstep(.56,.8,a*.6+b*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.085,.035),ox*.42*step(.2,vWn.y));':''}
   ${piso?'diffuseColor.rgb*=mix(.38,1.,texture2D(uSA,(vWp.xz-vec2(-440.,-560.))/vec2(1240.,780.)).r);':''}}`)}}
  return t};
const tejuela=(g,s,red,F=12,C=13)=>{g.fillStyle='#1d1916';g.fillRect(0,0,s,s);const h=s/F,w=s/C;
  for(let r=F;r>=-1;r--)for(let c=-1;c<=C;c++){const cc=(c+C)%C,q=(r+F)%F,x=(c+(r&1?.5:0))*w+(hs(cc*3,q)-.5)*3,y=r*h+(hs(cc,q*5)-.5)*h*.16,l=hs(cc*7+1,q*13+3),v=142+l*84,cal=hs(cc+40,q)*.12;
    const a=x+1.4,b=x+w-1.4,t=y-h*.8,e=y+h,col=k=>`rgb(${v*k|0},${v*k*(.985-cal*.35)|0},${v*k*(.965-cal)|0})`;
    const gr=g.createLinearGradient(0,t,0,e);gr.addColorStop(0,col(.35));gr.addColorStop(.45,col(.55));gr.addColorStop(.56,col(.98));gr.addColorStop(.9,col(1.05));gr.addColorStop(1,col(.62));
    g.save();g.beginPath();if(red){g.moveTo(a,t);g.lineTo(a,e-w*.34);g.bezierCurveTo(a,e-w*.05,x+w*.3,e,x+w/2,e);g.bezierCurveTo(x+w*.7,e,b,e-w*.05,b,e-w*.34);g.lineTo(b,t)}else{g.rect(a,t,b-a,e-t-hs(cc,q)*s/110)}g.closePath();
    g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=s/130;g.shadowOffsetY=s/170;g.fillStyle=gr;g.fill();g.shadowColor='transparent';g.clip();
    for(let k=0;k<26;k++){const u=a+hs(cc*9+k,q*3)*(b-a),o=hs(k,cc+q*7);g.strokeStyle=o<.55?`rgba(35,26,18,${.06+.2*o})`:`rgba(255,246,226,${.05+.12*(o-.5)})`;g.lineWidth=.6+1.6*hs(k+3,cc);g.beginPath();g.moveTo(u,t);g.bezierCurveTo(u+2,y,u-2,y+h*.5,u+(hs(k,q)-.5)*5,e);g.stroke()}
    if(hs(cc+9,q+2)>.8){g.fillStyle='rgba(20,14,10,.5)';const u=a+(b-a)*hs(q,cc);g.fillRect(u,e-h*.55,1.6,h*.6)}g.restore()}
  grano(g,s,s*9,20,240)};
const GT=movil?512:1024;
tex('tej',GT,1.75,(g,s)=>tejuela(g,s,true),2.2);
tex('tec',GT,2.1,(g,s)=>tejuela(g,s,false),2.4);
tex('tron',512,1.5,(g,s)=>{const n=9,h=s/n;for(let i=0;i<n;i++){const v=150+hs(i,5)*60;for(let y=0;y<h;y++){const q=sin(PI*(y+.5)/h),k=.22+.86*Math.pow(q,.7);g.fillStyle=`rgb(${v*k|0},${v*k*.97|0},${v*k*.93|0})`;g.fillRect(0,i*h+y,s,1.1)}for(let k=0;k<16;k++){g.strokeStyle=`rgba(40,22,10,${.07+.12*hs(k,i)})`;g.lineWidth=1+hs(i,k);const y=i*h+h*(.2+.6*hs(k,i+3));g.beginPath();g.moveTo(0,y);g.bezierCurveTo(s*.3,y+4,s*.7,y-4,s,y);g.stroke()}for(let k=0;k<3;k++){g.fillStyle='rgba(30,16,8,.55)';g.beginPath();g.ellipse(hs(i,k+11)*s,i*h+h*(.35+.3*hs(k,i)),5,3.4,0,0,7);g.fill()}}grano(g,s,4000,30,230)},2.4);
tex('tab',512,2.2,(g,s)=>{const n=12,h=s/n;for(let i=0;i<n;i++){const v=205+hs(i,3)*40,q=g.createLinearGradient(0,i*h,0,i*h+h);q.addColorStop(0,gris(v*.55));q.addColorStop(.1,gris(v*.93));q.addColorStop(.85,gris(v));q.addColorStop(1,gris(v*.7));g.fillStyle=q;g.fillRect(0,i*h,s,h);g.fillStyle=gris(90,.35);g.fillRect(hs(i,9)*s,i*h,1.5,h)}grano(g,s,5000,60,250)},1);
tex('mad',256,1,(g,s)=>{g.fillStyle='#c9c2b8';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){g.fillStyle=gris(rr(40,230),.16);g.fillRect(R()*s,0,rr(.6,3),s)}grano(g,s,1500,30,230)},.8);
tex('zin',256,.9,(g,s)=>{const n=8;for(let x=0;x<s;x++){const v=185+55*sin(x/s*n*2*PI);g.fillStyle=gris(v);g.fillRect(x,0,1,s)}for(let i=0;i<60;i++){g.fillStyle=`rgba(120,80,50,${rr(.02,.1)})`;g.fillRect(R()*s,R()*s,rr(1,7),rr(20,120))}},1.4,{r:.52,me:.25,tv:4,e:.8});
tex('hor',512,4,(g,s)=>{g.fillStyle='#c6c3bb';g.fillRect(0,0,s,s);for(let i=0;i<80;i++){const q=g.createRadialGradient(0,0,0,0,0,rr(20,90));const o=R()<.5?'255,255,250':'90,86,78';q.addColorStop(0,`rgba(${o},.09)`);q.addColorStop(1,`rgba(${o},0)`);g.save();g.translate(R()*s,R()*s);g.fillStyle=q;g.fillRect(-90,-90,180,180);g.restore()}grano(g,s,22000,70,250,2);g.fillStyle='rgba(60,56,50,.75)';g.fillRect(0,0,s,3);g.fillRect(0,0,2.5,s);g.strokeStyle='rgba(60,55,50,.35)';g.lineWidth=1;for(let i=0;i<3;i++){let x=R()*s,y=R()*s;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++)g.lineTo(x+=rr(-20,28),y+=rr(-12,28));g.stroke()}},.5);
tex('asf',512,3.2,(g,s)=>{g.fillStyle='#8d8d8b';g.fillRect(0,0,s,s);grano(g,s,42000,20,225,2.2)},.5);
const ripio=(g,s)=>{g.fillStyle='#8f8879';g.fillRect(0,0,s,s);for(let i=0;i<5200;i++){const v=rr(95,215);g.fillStyle=`rgba(${v|0},${v*.97|0},${v*.9|0},.8)`;g.beginPath();g.ellipse(R()*s,R()*s,rr(1,4.2),rr(1,3.2),R()*3,0,7);g.fill()}grano(g,s,12000,30,230,2)};
tex('rip',512,2.6,(g,s)=>g.drawImage(IMG['tx/ripio.jpg'],0,0,s,s),1.6);
tex('pie',512,1.5,(g,s)=>{const n=9,im=g.createImageData(s,s),d=im.data,C=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)C.push([(i+.5+(hs(i,j)-.5)*.72)/n,(j+.5+(hs(j+30,i)-.5)*.72)/n,hs(i+5,j+70),hs(i+80,j)]);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const u=x/s,v=y/s,ci=u*n|0,cj=v*n|0;let a=9,b=9,k=0,ox=0,oy=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const e=((cj+q+n)%n)*n+(ci+p+n)%n,c=C[e];let dx=c[0]-u,dy=c[1]-v;dx-=Math.round(dx);dy-=Math.round(dy);const t=hypot(dx,dy*1.12)*n;if(t<a){b=a;a=t;k=e;ox=dx;oy=dy}else if(t<b)b=t}
  const c=C[k],e=ss(.03,.2,b-a),br=vn(x/9,y/9)*.5+vn(x/3,y/3)*.3+vn(x/40,y/40)*.3,l=(108+c[2]*92)*(.72+.42*br)*(.82+.22*ss(-.07,.07,oy+ox*.5)),o=(y*s+x)*4,w=c[3]<.3?[1,.96,.86]:c[3]<.55?[.97,.97,.98]:[1,.985,.94],mo=84+30*br;for(let t=0;t<3;t++)d[o+t]=mix(mo*[1,.97,.9][t],l*w[t],e);d[o+3]=255}g.putImageData(im,0,0)},3.2);
tex('lis',64,1,(g,s)=>{g.fillStyle='#fff';g.fillRect(0,0,s,s)},0,{r:.75});
tex('met',64,1,(g,s)=>{g.fillStyle='#fff';g.fillRect(0,0,s,s)},0,{r:.3,me:.35,e:1});
tex('vid',256,1,(g,s)=>{const q=g.createLinearGradient(0,0,0,s);q.addColorStop(0,'#30414b');q.addColorStop(1,'#10161a');g.fillStyle=q;g.fillRect(0,0,s,s);for(const e of[0,1])for(let i=0;i<9;i++){g.fillStyle=gris(150+((i*53)%70),.75);const x=i*7;g.fillRect(e?s-x-7:x,0,7,s)}},0,{r:.08,me:.1,e:1.25});
const alfaTex=(s,f,base)=>{const c=lienzo(s,f),d=c.getContext('2d').getImageData(0,0,s,s),a=d.data;for(let i=0;i<a.length;i+=4)if(a[i+3]<12){a[i]=base[0];a[i+1]=base[1];a[i+2]=base[2];a[i+3]=0}
  const t=new T.DataTexture(new Uint8Array(a.buffer),s,s,T.RGBAFormat);t.flipY=true;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};
const uNocV={value:0},LUM=[];TEX.vid.customProgramCacheKey=()=>'vidnoc';TEX.vid.onBeforeCompile=s=>{s.uniforms.uNoc=uNocV;s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;');
 s.fragmentShader='uniform float uNoc;varying vec3 vWp;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`if(uNoc>0.){float fa=step(.5,vColor.r)*step(vColor.b,.8)*step(.9,vColor.r);vec3 ce=floor(vWp/vec3(11.,40.,11.));float h=fract(sin(dot(ce.xz,vec2(127.1,311.7)))*43758.5);float on=step(.62,h)*step(.5,vColor.r)*(1.-fa);totalEmissiveRadiance+=uNoc*(vec3(1.,.62,.27)*on*(.25+texture2D(map,vMapUv).g*1.3)*(.55+h*.5)+vec3(1.,.72,.4)*fa*5.);}`)};
/* ───── Fusionador: agrupa geometría por material y sector ───── */
const lotes=new Map(),col=new T.Color(),v3=new T.Vector3(),n3=new T.Matrix3(),mt=new T.Matrix4(),m2=new T.Matrix4();
function mete(k,c,pos,nor,uv,idx,M){const key=k+'|'+floor(M.elements[12]/140)+'|'+floor(M.elements[14]/140);let L=lotes.get(key);if(!L)lotes.set(key,L={k,p:[],n:[],u:[],c:[],i:[]});
  const b=L.p.length/3;n3.getNormalMatrix(M);col.set(c);for(let i=0;i<pos.length;i+=3){v3.set(pos[i],pos[i+1],pos[i+2]).applyMatrix4(M);L.p.push(v3.x,v3.y,v3.z);v3.set(nor[i],nor[i+1],nor[i+2]).applyMatrix3(n3).normalize();L.n.push(v3.x,v3.y,v3.z);L.c.push(col.r,col.g,col.b)}
  for(const q of uv)L.u.push(q);for(const q of idx)L.i.push(q+b)}
const eu=new T.Euler(),I4=new T.Matrix4();
const M4=(x,y,z,rx=0,ry=0,rz=0,par)=>{const m=new T.Matrix4().makeRotationFromEuler(eu.set(rx,ry,rz,'YXZ')).setPosition(x,y,z);return par?m.premultiply(par):m};
function caja(k,c,M,w,h,d,x,y,z,rx=0,ry=0,rz=0){const a=w/2,b=h/2,e=d/2,p=[],n=[],u=[],q=[];
  const f=(A,B,C,D,N,U,V)=>{const o=p.length/3;p.push(...A,...B,...C,...D);for(let i=0;i<4;i++)n.push(...N);u.push(0,0,U,0,U,V,0,V);q.push(o,o+1,o+2,o,o+2,o+3)};
  f([-a,-b,e],[a,-b,e],[a,b,e],[-a,b,e],[0,0,1],w,h);f([a,-b,-e],[-a,-b,-e],[-a,b,-e],[a,b,-e],[0,0,-1],w,h);
  f([a,-b,e],[a,-b,-e],[a,b,-e],[a,b,e],[1,0,0],d,h);f([-a,-b,-e],[-a,-b,e],[-a,b,e],[-a,b,-e],[-1,0,0],d,h);
  f([-a,b,e],[a,b,e],[a,b,-e],[-a,b,-e],[0,1,0],w,d);f([-a,-b,-e],[a,-b,-e],[a,-b,e],[-a,-b,e],[0,-1,0],w,d);
  mete(k,c,p,n,u,q,M4(x,y,z,rx,ry,rz,M))}
function geo(k,c,M,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,us=1,vs=1){const u=g.attributes.uv?Array.from(g.attributes.uv.array):[];for(let i=0;i<u.length;i+=2){u[i]*=us;u[i+1]*=vs}
  const n=g.attributes.position.count,ix=g.index?g.index.array:Array.from({length:n},(_,i)=>i);mete(k,c,g.attributes.position.array,g.attributes.normal.array,u,ix,M4(x,y,z,rx,ry,rz,M))}
const cil=(k,c,M,r1,r2,h,x,y,z,s=8,rx=0,ry=0,rz=0)=>geo(k,c,M,new T.CylinderGeometry(r1,r2,h,s),x,y,z,rx,ry,rz,2*PI*max(r1,r2),h);
const tri=(k,c,M,w,h,d,x,y,z,ry=0)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();geo(k,c,M,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),x,y,z,0,ry,0)};
const arcoS=(w,h)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,PI,false);s.lineTo(-w/2,0);return s};

for(const[k,v]of Object.entries({tej:1.7,tec:1.5,tron:1.9,tab:1.35,mad:1.9,pie:2.1,hor:1.2,rip:1.15,asf:1.5,zin:1.35}))TEX[k].color.setScalar(v);
/* ───── Terreno ───── */
await paso('Levantando el terreno y la cordillera…',24);
const nx=floor((X1-X0)/DG),nz=floor((Z1-Z0)/DG),HT=new Float32Array((nx+1)*(nz+1));
const matT=new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.35,map:foto('tx/pasto.jpg',1,1)});
{const gr=foto('tx/ripio.jpg',1,1),ti=foto('tx/tierra.jpg',1,1);
 matT.onBeforeCompile=s=>{s.uniforms.uG={value:gr};s.uniforms.uE={value:ti};s.uniforms.uS1={value:foto('d/sat_cerca.jpg')};s.uniforms.uSA=SUELO.ao;s.vertexShader='attribute float aB;varying float vB;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aB;vWp=position;');
  s.fragmentShader='uniform sampler2D uG,uE,uSA,uS1;varying float vB;varying vec3 vWp;'+RUI+s.fragmentShader.replace('#include <map_fragment>',`vec2 q=vWp.xz;float n1=rf(vec3(q*.11,1.)),n2=rf(vec3(q*.9,5.));vec3 g1=texture2D(map,q*.31).rgb,g2=texture2D(map,q.yx*.083+.37).rgb;vec3 ga=mix(g1,g2,.42)*1.12;
   ga*=vec3(.92,1.,.9);ga=mix(ga,ga*vec3(1.28,1.12,.75),smoothstep(.5,.8,n1)*.65);ga*=.78+.45*n2;vec3 sa=texture2D(uS1,vec2((q.x+7624.)/16675.,1.-(q.y+8312.)/16699.)).rgb;ga*=mix(vec3(1.),clamp(sa/vec3(.06,.085,.05),.45,1.5),.55);vec3 gb=texture2D(uG,q*.47).rgb*1.05;vec3 ge=texture2D(uE,q*.4).rgb*.8;ga=mix(ga,ge,smoothstep(.66,.8,n1*.6+n2*.45)*.55);
   float k=smoothstep(.32,.68,vB+(n2-.5)*.6);diffuseColor.rgb*=mix(ga,gb,k)*mix(.34,1.,texture2D(uSA,(q-vec2(-440.,-560.))/vec2(1240.,780.)).r);`)}}
{const p=[],c=[],b=[],ix=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=X0+i*DG,z=Z0+j*DG;let y=H(x,z);const[rd,ca]=calleD(x,z),d=costa(x,z)[0];
   p.push(x,y-(rd<3.4?.17:0),z);HT[j*(nx+1)+i]=y-(rd<3.4?.17:0);const s=clamp(1-ss(3,8,d+2.6*fbm(x/6,z/6)),0,1);b.push(max(s,ca.m==='rip'?1-ss(.2,2.6,rd):rd<1?.4:0));const m=d<.5?.5:1;c.push(m,m*.98,m*.94);
   if(i<nx&&j<nz){const o=j*(nx+1)+i;ix.push(o,o+nx+1,o+1,o+1,o+nx+1,o+nx+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('aB',new T.Float32BufferAttribute(b,1));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();
 const m=new T.Mesh(g,matT);m.receiveShadow=true;esc.add(m);SUELO.ht.value=new T.DataTexture(HT,nx+1,nz+1,T.RedFormat,T.FloatType);SUELO.ht.value.needsUpdate=true}
await paso('Modelando la cordillera…',46);
const anillos=(na,r0,r1,nr,f)=>{const p=[],ex=[],ix=[];for(let j=0;j<=nr;j++){const r=r0*Math.pow(r1/r0,j/nr);for(let i=0;i<=na;i++){const a=i/na*2*PI,x=cos(a)*r+60,z=sin(a)*r,q=f(x,z);p.push(x,q.y,z);ex.push(q.e||0);if(i<na&&j<nr){const o=j*(na+1)+i;ix.push(o,o+1,o+na+1,o+1,o+na+2,o+na+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ex',new T.Float32BufferAttribute(ex,1));g.setIndex(ix);return g};
const matL=new T.MeshStandardMaterial({roughness:1,envMapIntensity:.45}),uLj={uS1:{value:foto('d/sat_cerca.jpg')},uS2:{value:foto('d/sat_lejos.jpg')},uN1:{value:foto('d/n_cerca.jpg',0)},uN2:{value:foto('d/n_lejos.jpg',0)},uGr:{value:foto('tx/pasto.jpg',1,1)}};
matL.onBeforeCompile=s=>{Object.assign(s.uniforms,uLj);s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;');
 s.fragmentShader='uniform sampler2D uS1,uS2,uN1,uN2,uGr;varying vec3 vWp;'+RUI+s.fragmentShader.replace('#include <map_fragment>',`vec2 q=vWp.xz;float cd=length(cameraPosition-vWp);vec2 a1=vec2((q.x+7624.)/16675.,1.-(q.y+8312.)/16699.),a2=vec2((q.x+32636.)/60028.,1.-(q.y+27236.)/66792.);vec2 bd=min(a1,1.-a1);float k1=smoothstep(.0,.05,min(bd.x,bd.y));
  vec3 c=mix(texture2D(uS2,a2).rgb,texture2D(uS1,clamp(a1,0.,1.)).rgb,k1);float lu=dot(c,vec3(.33));
  float fo=1.-smoothstep(.05,.13,lu);float de=1.-smoothstep(900.,5200.,cd);
  float n=rn(vec3(q*.09,1.)),m=rn(vec3(q*.021,4.)),n3=rn(vec3(q*.3,8.));c*=1.55;c=mix(c,c*vec3(1.1,1.02,.78),.7);
  c*=mix(1.,(.45+.75*n+.3*n3)*(.8+.4*m),fo*(.35+.65*de));c=mix(c,c*(.55+texture2D(uGr,q*.05).g*1.6),(1.-fo)*de*.7);
  float al=vWp.y+(rn(vec3(q*.004,2.))-.5)*420.+(rn(vec3(q*.02,3.))-.5)*160.;vec2 b1=vec2((q.x+9434.7)/21985.,1.-(q.y+13092.9)/21985.),b2=vec2((q.x+24077.)/43970.,1.-(q.y+27735.)/58627.);vec2 b3=min(b1,1.-b1);vec3 N1=mix(texture2D(uN2,b2).rgb,texture2D(uN1,clamp(b1,0.,1.)).rgb,smoothstep(0.,.05,min(b3.x,b3.y)));vec3 gN=normalize(vec3((N1.x-.5)*2.,N1.y,(N1.z-.5)*2.));
  gN=normalize(gN+vec3(n-.5,0.,n3-.5)*.75*fo*de);
  float ni=smoothstep(1180.,1400.,al)*smoothstep(.38,.62,gN.y);c=mix(c,vec3(.84,.88,.94),ni);diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};
{const q=movil?1.35:1,NV=[[30*q,3000,X0+30,X1-30,Z0+30,Z1-30],[78*q,9000,-2900,2900,-2900,2900],[185*q,30000,-8700,8700,-8700,8700]];for(const[h,R0,a0,a1,b0,b1]of NV){const xa=max(-R0,-24000),xb=min(R0,19700),za=max(-R0,-27600),zb=min(R0,30700),K=4;
  for(let ky=0;ky<K;ky++)for(let kx=0;kx<K;kx++){const cx0=mix(xa,xb,kx/K),cx1=mix(xa,xb,(kx+1)/K),cz0=mix(za,zb,ky/K),cz1=mix(za,zb,(ky+1)/K);if(cx0>a0&&cx1<a1&&cz0>b0&&cz1<b1)continue;const mxx=Math.ceil((cx1-cx0)/h),mzz=Math.ceil((cz1-cz0)/h),p=[],ix=[];
   for(let j=0;j<=mzz;j++)for(let i=0;i<=mxx;i++){const x=mix(cx0,cx1,i/mxx),z=mix(cz0,cz1,j/mzz),de=x>a0&&x<a1&&z>b0&&z<b1;let y=H(x,z);const t=max(a0-x,x-a1,b0-z,z-b1);if(de)y-=h>100?260:h>50?90:34;else if(t<h*1.5)y-=h*.03;p.push(x,y,z);if(i<mxx&&j<mzz){const o=j*(mxx+1)+i;ix.push(o,o+mxx+1,o+1,o+1,o+mxx+1,o+mxx+2)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,matL);m.layers.enable(1);esc.add(m)}}}

/* ───── Agua y cielo ───── */
const CIELO=`vec3 cielo(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uCen,pow(h,.48));float s=max(dot(d,uSol),0.);vec3 o=c+uSolC*(pow(s,350.)*.5+pow(s,9.)*.10+smoothstep(.99985,.99992,s)*6.*(1.-uNoc));if(uNoc>0.){vec3 g=d*190.,i=floor(g);float r=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.5),e=length(fract(g)-.5);o+=step(.988,r)*smoothstep(.32,.05,e)*(.25+3.*fract(r*917.))*vec3(.75,.85,1.)*.35*smoothstep(.02,.25,d.y)*uNoc;o+=vec3(1.,.97,.88)*smoothstep(.99945,.9996,s)*1.7*uNoc;}return o;}`;
const U={uNoc:{value:0},uHor:{value:new T.Color()},uCen:{value:new T.Color()},uSolC:{value:new T.Color()},uSol:{value:new T.Vector3()},uT:{value:0},uNub:{value:.5},uNubC:{value:new T.Color()},uNie:{value:new T.Color()},uDen:{value:.00002},uAg:{value:new T.Color()},uEnv:{value:null},uWn:{value:foto('tx/agua.jpg',0,1)}};
const NZ=`float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*nn(p);p=p*2.03+7.;a*=.5;}return s;}`;
const cieloM=new T.Mesh(new T.SphereGeometry(50000,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 uHor,uCen,uSolC,uSol,uNubC;uniform float uT,uNub,uNoc;varying vec3 vD;${NZ}${CIELO}
 void main(){vec3 d=normalize(vD);vec3 c=cielo(d);if(d.y>.004){vec2 p=d.xz/(d.y+.16)*1.25;float w=fb(p*.8+3.);vec2 q=p+w*.55+uT*.0025;float n=fb(q*1.15),m=fb(q*3.6+9.),z=fb(q*1.15+normalize(uSol.xz+.001)*.16);float de=n*.78+m*.34;float k=smoothstep(1.02-uNub,1.3-uNub,de)*smoothstep(.004,.1,d.y);float so=clamp((de-(z*.78+m*.3))*3.2+.62,.0,1.);vec3 nc=mix(mix(uCen,uNubC,.55)*.72,uNubC*1.06,so)+uSolC*pow(max(dot(d,uSol),0.),8.)*.25;c=mix(c,nc,k*.94);float ci=smoothstep(.52,.82,fb(vec2(p.x*.5+p.y*.25,p.y*2.4)+20.))*.3*smoothstep(.1,.4,d.y);c=mix(c,uNubC,ci*(1.-k));}
 if(d.y<0.)c=mix(c*.8,vec3(.10,.11,.09)*(uSolC+.15),smoothstep(0.,-.12,d.y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));cieloM.frustumCulled=false;cieloM.renderOrder=-5;cieloM.layers.enable(1);esc.add(cieloM);
const agua=new T.Mesh(anillos(220,4,46000,130,(x,z)=>({y:0,e:hypot(x,z)<900?clamp(-H(x,z),0,20):20})),new T.ShaderMaterial({transparent:true,uniforms:U,vertexShader:'attribute float ex;varying vec3 vW;varying float vE;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vE=ex;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
 fragmentShader:`uniform vec3 uHor,uCen,uSolC,uSol,uNie,uAg,uNubC;uniform float uT,uDen,uNub;uniform samplerCube uEnv;uniform sampler2D uWn;varying vec3 vW;varying float vE;${NZ}
 void main(){vec3 V=cameraPosition-vW;float L=length(V);V/=L;vec2 p=vW.xz;
 vec3 a=texture2D(uWn,p/5.3+uT*vec2(.021,.013)).rbg+texture2D(uWn,p/11.7-uT*vec2(.014,-.019)).rbg+texture2D(uWn,p/37.+uT*vec2(.008,.006)).rbg+texture2D(uWn,p/131.-uT*vec2(.003,.004)).rbg-2.;
 float ra=nn(p*.006+uT*.02);float fu=mix(.30,.07,smoothstep(20.,1800.,L))*(.55+.9*ra);vec3 N=normalize(vec3(a.x*fu,1.,a.z*fu));
 float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=min(F,.86);vec3 r=reflect(-V,N);r.y=abs(r.y)+.012;vec3 s=textureCube(uEnv,r,1.2).rgb;
 float pr=exp(-vE*.5);vec3 w=mix(uAg,vec3(.10,.17,.12),pr*.6)*(uSolC*.75+.2);w*=.8+.5*nn(p*.011+4.);vec3 c=mix(w,s,F);c+=uSolC*pow(max(dot(r,uSol),0.),260.)*(1.4+2.*ra)*F*3.;
 float es=smoothstep(.34,.0,vE+.12*sin(uT*.9+p.x*.2)+.2*nn(p*1.6+uT*.3)+.16*nn(p*6.)-.05);c=mix(c,uNubC*.85,es*.6);
 float f=1.-exp(-uDen*L);c=mix(c,uNie,f);gl_FragColor=vec4(c,mix(.99,.5,pr*(1.-es)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));agua.position.y=.02;esc.add(agua);

/* ───── Calles ───── */
await paso('Trazando las calles…',48);
const cinta=(k,c,pts,o1,o2,alto,op={})=>{ /* cinta que sigue el terreno entre desplazamientos o1..o2 */
  const q=[];let acc=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.ceil(L/2.4));for(let j=(i>1?1:0);j<=n;j++)q.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),acc+L*j/n])
    acc+=L}
  const nc=op.nc||max(1,Math.ceil(abs(o2-o1)/2.2));let pr=null;
  for(let i=0;i<q.length;i++){const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,f=[];
    for(let j=0;j<=nc;j++){const o=mix(o1,o2,j/nc),x=q[i][0]+nx*o,z=q[i][1]+nz*o;f.push([x,H(x,z)+alto,z,o,q[i][2]])}
    const cx=f[nc>>1][0],cz=f[nc>>1][2],ok=!op.ex||calleD(cx,cz,op.ex)[0]>.3;
    if(pr&&ok&&pr.ok)for(let j=0;j<nc;j++){const A=pr[j],B=pr[j+1],C=f[j+1],D=f[j],o=[];for(const s of[A,B,C,D])o.push(s[0]-A[0],s[1],s[2]-A[2]);
      const e1=new T.Vector3(D[0]-A[0],D[1]-A[1],D[2]-A[2]),e2=new T.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),N=e1.cross(e2).normalize();const fl=N.y<0;if(fl)N.negate();
      mete(k,c,o,[N.x,N.y,N.z,N.x,N.y,N.z,N.x,N.y,N.z,N.x,N.y,N.z],[A[3],A[4],B[3],B[4],C[3],C[4],D[3],D[4]],fl?[0,1,2,0,2,3]:[0,2,1,0,3,2],M4(A[0],0,A[2]));
      if(op.canto&&(j===0||j===nc-1)){const[u,w]=j===0?[A,D]:[B,C];for(const s of nc===1?[[A,D],[B,C]]:[[u,w]]){const[g1,g2]=s;mete(k,0xb9b4a8,[0,g1[1],0,g2[0]-g1[0],g2[1],g2[2]-g1[2],g2[0]-g1[0],g2[1]-.22,g2[2]-g1[2],0,g1[1]-.22,0],[nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz],[0,0,2,0,2,.2,0,.2],[0,1,2,0,2,3,0,2,1,0,3,2],M4(g1[0],0,g1[2]))}}}
    f.ok=ok;pr=f}};
CALLES.forEach((c,i)=>{const t={asf:['asf',0x6f7072],horm:['hor',0xc9c6b9],rip:['rip',0xb5ab98]}[c.m],al=c.m==='rip'?.03:.05+.006*(4-min(i,4));cinta(t[0],t[1],c.p,-c.w/2,c.w/2,al);
  if(c.v&&c.w>6)for(const s of[-1,1])cinta('hor',0xb5b2a6,c.p,s*c.w/2,s*(c.w/2+1.7),.16,{ex:c,canto:1});
  if(c.m==='asf'){for(const s of[-1,1])cinta('lis',0xe8e6df,c.p,s*(c.w/2-.35),s*(c.w/2-.23),.085,{nc:1});cinta('lis',0xd9b02c,c.p,-.07,.07,.085,{nc:1})}});
/* Costanera: vereda de 3 m, franja táctil, muro de piedra y faroles */
const CO=PRAT.slice(2),wP=3.5;cinta('hor',0xaba599,CO,wP,wP+3.3,.16,{canto:1});cinta('lis',0xcdb06a,CO,wP+1.35,wP+1.75,.175,{nc:1});cinta('lis',0xe2b21e,CO,wP-.02,wP+.16,.178,{nc:1});cinta('lis',0xd9a818,CO,wP-.05,wP-.02,.1,{nc:1,canto:1});
{let k=0;for(let i=1;i<CO.length;i++){const a=CO[i-1],b=CO[i],L=hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;for(let t=1;t<L;t+=2.05){const x=a[0]+dx*t-dz*(wP+1.65),z=a[1]+dz*t+dx*(wP+1.65);caja('hor',0x86503f,M4(x,H(x,z)+.158,z,0,-atan2(dz,dx)),.34,.02,3.2,0,0,0)}}}
const alo=(p,paso2,f,i0=0)=>{let r=i0;for(let i=1,ac=0;i<p.length;i++){const a=p[i-1],b=p[i],L=hypot(b[0]-a[0],b[1]-a[1]);while(r<=ac+L){const t=(r-ac)/L,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;f(mix(a[0],b[0],t),mix(a[1],b[1],t),-dz,dx,atan2(dx,dz),r);r+=paso2}ac+=L}};
const choques=[];const choca=(x,z,a,hw,hd,t=6,k='')=>choques.push({x,z,c:cos(a),s:sin(a),hw,hd,r:hypot(hw,hd),t,k});
let ult=null;alo(CO,2.9,(x,z,nx,nz,a,r)=>{const o=wP+3.55,X=x+nx*o,Z=z+nz*o,M=M4(X,3.2,Z,0,a);
  caja('pie',0xc6c2b8,M,.66,2.5,.8,0,-.55,0,0,hs(r,1)*.3-.15,0);caja('hor',0xb9b5aa,M,.6,.14,.74,0,.76,0);
  if(ult){const mx=(X+ult[0])/2,mz=(Z+ult[1])/2,L=hypot(X-ult[0],Z-ult[1]),q=atan2(X-ult[0],Z-ult[1]),N=M4(mx,3.2,mz,0,q);caja('pie',0xa9a69d,N,.42,2.3,L,0,-1.05,0);caja('mad',0x7d3b22,N,.12,.2,L-.4,0,.42,0);choca(mx,mz,q,.3,L/2,3.95,'muro')}ult=[X,Z]});
const farol=(x,z,h=5)=>{const y=H(x,z),M=M4(x,y,z,0,rr(-.1,.1));geo('pie',0xbab7ad,M,new T.CylinderGeometry(.4,.58,.6,12),0,.3,0,0,0,0,3,.7);for(let i=0;i<34;i++){const a=i*2.4,y=.06+(i%4)*.15,q=.6-y*.28;geo('pie',pick([0xf0ede4,0xd9d5ca,0xc7c3b8,0xe6dfd0]),M,new T.IcosahedronGeometry(.095,1),cos(a)*q,y,sin(a)*q,0,0,0,.3,.3)}geo('hor',0xd8d4ca,M,new T.CylinderGeometry(.38,.42,.06,12),0,.62,0);caja('mad',0x6e3222,M,.3,h,.3,0,h/2+.3,0);
  for(const s of[-1,1])for(const t of[-1,1])caja('met',0x2c2f30,M,.03,.62,.03,s*.14,h+.72,t*.14,t*.2,0,-s*.2);geo('vid',0xfff2cf,M,new T.CylinderGeometry(.2,.1,.5,4),0,h+.72,0,0,PI/4);geo('met',0xd9dcda,M,new T.CylinderGeometry(.22,.36,.14,8),0,h+1.1,0);geo('met',0xc9cdcb,M,new T.SphereGeometry(.22,10,5,0,7,0,1.5),0,h+1.14,0);LUM.push([x,y+h+.6,z]);choca(x,z,0,.4,.4,y+5.6,'poste')};
alo(CO,15,(x,z,nx,nz)=>farol(x+nx*(wP+.45),z+nz*(wP+.45)),5);
/* refugio de la costanera */
function refugio(x,z,a){const M=M4(x,3.36,z,0,a);for(const i of[-3,0,3])for(const s of[-1.15,1.15])caja('mad',0x5f4630,M,.2,2.5,.2,i,1.25,s);for(const s of[-1,1])caja('tec',0x6d5b4a,M,7.4,.1,2.1,0,2.98,s*.82,s*.62);tri('mad',0x6b503a,M,2.6,.95,.1,-3.4,2.45,0,PI/2);tri('mad',0x6b503a,M,2.6,.95,.1,3.3,2.45,0,PI/2);caja('mad',0x8a6a48,M,5.4,.08,.45,0,.5,1);for(const i of[-2.3,2.3])caja('mad',0x5f4630,M,.12,.5,.4,i,.25,1)}
alo(CO,500,(x,z,nx,nz,a)=>refugio(x+nx*(wP+1.95),z+nz*(wP+1.95),a-PI/2),62);

/* ───── Iglesia María Inmaculada: según fotografías (frente de tejuela clara nueva, costados rojizos, torre octogonal en tres cuerpos) ───── */
await paso('Clavando las tejuelas de la iglesia…',60);
const IG=P(503,531),IGa=-PI/2-.05; /* fachada (+z local) mira al poniente, hacia Calle Catedral */
{const y=max(H(IG[0]-15,IG[1]-5),H(IG[0]-15,IG[1]+5))+.5,M=M4(IG[0],y,IG[1],0,IGa),W=11.4,D=28,h=5.1,rh=6.1,CL=0xd9b67e,LA=0x7a5f50,GR=0xa39c94,MC=0x8a7f70,VI=0xc2ccc8,MU2=0x77704f;
 caja('pie',0x9b978e,M,W-.1,3.4,D-.2,0,-1.72,0);
 caja('tej',LA,M,W,h,D-.2,0,h/2,-.1);caja('tej',CL,M,W,h,.22,0,h/2,D/2);tri('tej',CL,M,W,rh,.22,0,h,D/2-.11);tri('tej',LA,M,W,rh,.2,0,h,-D/2);
 for(const s of[-1,1]){caja('mad',0x6c5a49,M,.16,h,.1,s*(W/2-.03),h/2,D/2+.1);caja('tec',0x6d6a5c,M,.5,.3,D+.5,s*(W/2+.2),h-.12,0)}
 const pa=atan2(rh,W/2),lo=hypot(W/2,rh)+.5;for(const s of[-1,1]){caja('tec',0x77746c,M,lo,.17,D+.5,s*(W/4+.12),h+rh/2-.13,0,0,0,-s*pa);caja('mad',0x5f4f40,M,lo,.2,.08,s*(W/4+.12),h+rh/2-.1,D/2+.27,0,0,-s*pa)}
 caja('tec',0x6a6a50,M,.42,.12,D+.5,0,h+rh+.08,0);
 /* ventana de medio punto con abanico y palillaje */
 const arcoV=(m,w,hh,x,yy,z,ry=0,n=3)=>{const N=M4(x,yy,z,0,ry,0,m),f=arcoS(w+.24,hh+.18);f.holes.push(new T.Path(arcoS(w,hh).getPoints(14).map(p=>new T.Vector2(p.x,p.y+.06))));geo('mad',MC,N,new T.ExtrudeGeometry(f,{depth:.1,bevelEnabled:false}),0,-.1,0,0,0,0,3,3);geo('vid',VI,N,new T.ShapeGeometry(arcoS(w,hh),10),0,0,.03,0,0,0,1/w,1/hh);const q=hh-w/2;caja('lis',MC,N,.045,hh-.05,.05,0,hh/2,.06);for(let i=1;i<=n;i++)caja('lis',MC,N,w,.045,.05,0,q*i/n,.06);for(const a of[PI/4,3*PI/4])caja('lis',MC,N,w/2,.035,.05,cos(a)*w/4,q+sin(a)*w/4,.06,0,0,a);caja('mad',MC,N,w+.42,.09,.2,0,-.12,.08)};
 for(const s of[-1,1]){arcoV(M,1,2.35,s*3.35,1.45,D/2+.11,0,3);arcoV(M,.82,2.05,s*1.12,5.55,D/2+.11,0,3);
  for(let i=0;i<5;i++){const N=M4(s*(W/2+.02),2.6,-10.6+i*4.7,0,s*PI/2,0,M);geo('vid',VI,N,new T.PlaneGeometry(1.1,1.7),0,0,.03);for(const e of[-1,1]){caja('lis',0xd8d2c4,N,.11,1.92,.1,e*.6,0,.04);caja('lis',0xd8d2c4,N,1.3,.11,.1,0,e*.9,.04)}for(const e of[-.18,.18])caja('lis',0xd8d2c4,N,.04,1.7,.05,e,0,.06);for(const e of[-.42,0,.42])caja('lis',0xd8d2c4,N,1.1,.04,.05,0,e,.06)}}
 /* puerta de dos hojas y alero curvo de listones */
 {const N=M4(0,0,D/2+.12,0,0,0,M);geo('mad',0x8a4c26,N,new T.ShapeGeometry(arcoS(1.62,2.95)),0,.04,.03);const f=arcoS(1.95,3.14);f.holes.push(new T.Path(arcoS(1.6,2.94).getPoints(14)));geo('mad',0x6a4128,N,new T.ExtrudeGeometry(f,{depth:.14,bevelEnabled:false}),0,0,0,0,0,0,2,2);caja('lis',0x1d120a,N,.03,2.85,.03,0,1.45,.05);
  for(const s of[-1,1]){for(const[q,hh]of[[.5,.7],[1.42,.85],[2.25,.45]]){caja('mad',0x6f3a1c,N,.52,hh,.04,s*.4,q,.05);caja('mad',0x9a5a30,N,.36,hh-.18,.04,s*.4,q,.075)}caja('met',0xb59a5a,N,.05,.16,.05,s*.1,1.25,.1);caja('mad',0x57402c,N,.09,.09,1.25,s*1.02,2.55,.5,-.72)}
  for(let i=0;i<=16;i++){const a=PI*i/16;caja('mad',i&1?0x5b4836:0x6b5642,N,.235,.05,1.25,cos(a)*1.16,2.5+sin(a)*1.16,.72,0,0,a+PI/2)}
  for(const z of[.14,1.3]){const q=new T.Shape();q.absarc(0,0,1.15,0,PI);q.holes.push(new T.Path().absarc(0,0,1.02,0,PI));geo('mad',0x4b3a2b,N,new T.ExtrudeGeometry(q,{depth:.06,bevelEnabled:false}),0,2.5,z)}}
 /* gradas, plataforma con franjas de ladrillo */
 caja('hor',0xb8b3a8,M,9.5,.5,3.3,0,-.5,D/2+1.75);for(let i=-4;i<=4;i++)caja('hor',0x9a5242,M,.16,.02,3.3,i*1.1,-.242,D/2+1.75);for(let i=0;i<2;i++)caja('hor',0xa8a399,M,2.9+i*.55,.17,.75+i*.35,0,-.085-i*.17,D/2+.5+i*.17);
 /* torre */
 const TZ=D/2-1.75,oc=(r1,r2,a,yy,k,c)=>geo(k,c,M,new T.CylinderGeometry(r1,r2,a,8,1).toNonIndexed(),0,yy,TZ,0,PI/8,0,r2*6.1,a),Y=h+rh;
 const ocp=(r1,r2,a,yy,k,c)=>{const g=new T.CylinderGeometry(r1,r2,a,8,1).toNonIndexed();g.computeVertexNormals();geo(k,c,M,g,0,yy,TZ,0,PI/8,0,r2*6.1,a)};
 caja('tej',CL,M,2.15,3.5,.24,0,Y-.35,D/2);ocp(1.72,1.84,5,Y-.95,'tej',GR);arcoV(M,.72,1.8,0,Y-1.35,D/2+.12,0,3);
 const falda=(r1,r2,yy)=>{ocp(r1,r2,.42,yy,'tec',MU2);ocp(r2,r2-.04,.12,yy-.26,'tec',0x5d5846)};
 falda(1.5,2.02,Y+1.75);ocp(1.34,1.45,2.25,Y+3,'tej',GR);falda(1.2,1.66,Y+4.25);ocp(1.05,1.15,1.95,Y+5.4,'tej',GR);falda(.98,1.36,Y+6.5);ocp(.02,1.2,2.05,Y+7.65,'tec',0x6d684c);
 for(let i=0;i<4;i++){const a=i*PI/2;for(const[q,yy,w,hh]of[[1.3,Y+2.2,.55,1.4],[1.03,Y+4.75,.42,1.15]]){if(i===0&&yy>Y+4){const N=M4(sin(a)*q,yy+.75,TZ+cos(a)*q,0,a,0,M);geo('mad',0x77706a,N,new T.CylinderGeometry(.34,.34,.08,18),0,0,0,PI/2);geo('tej',GR,N,new T.CircleGeometry(.28,18),0,0,.05);continue}const N=M4(sin(a)*q,yy,TZ+cos(a)*q,0,a,0,M);geo('mad',0x6d665c,N,new T.ExtrudeGeometry(arcoS(w+.18,hh+.13),{depth:.05,bevelEnabled:false}),0,-.05,-.03);geo('lis',0x14120f,N,new T.ShapeGeometry(arcoS(w,hh)),0,0,.03);for(let b=0;b<8;b++)caja('mad',0x5a534a,N,w*.94,.05,.09,0,.08+b*(hh-w*.4)/8,.04,.55)}}

 choca(IG[0],IG[1],IGa,W/2+.1,D/2+.15,y+h+rh+.12,'casa');choques.at(-1).te={sp:W,ln:D,h0:y+h,rh,gf:1};
 for(const s of[-1,1]){caja('mad',0x6d4a30,M,1.8,.08,.42,s*3.3,.16,D/2+.6);caja('mad',0x6d4a30,M,1.8,.32,.05,s*3.3,.5,D/2+.4);for(const q of[-.7,.7])caja('mad',0x4d3626,M,.08,.5,.38,s*3.3+q,-.08,D/2+.58)}}

/* ───── Casas ───── */
await paso('Construyendo las casas…',66);
const ventana=(M,w,h,x,y,z,ry,c=0xf1eee6)=>{const N=M4(x,y,z,0,ry,0,M);geo('vid',0xffffff,N,new T.PlaneGeometry(w,h),0,0,.03);for(const s of[-1,1]){caja('lis',c,N,.1,h+.2,.1,s*(w/2+.04),0,.03);caja('lis',c,N,w+.18,.1,.1,0,s*(h/2+.04),.03)}caja('lis',c,N,.05,h,.06,0,0,.04);caja('lis',c,N,w,.045,.06,0,h*.18,.04);caja('lis',c,N,w+.34,.06,.2,0,-h/2-.1,.07)};
const PAL=[0x9a9087,0x8d8379,0xa39a8f,0xb7ab98,0xc4ad62,0x86463a,0x8397a0,0xe2ddd0,0x7f9382,0xd5cab2,0xa06b46,0x8b979a,0xdfe2de,0x7c5340,0xa9b7a8,0xcfc4ae,0x6f665c],TCH=[0x8a3a30,0xb4babc,0xa9aeb0,0x7e3a32,0x5b6870,0xc1c5c5,0x5b7060,0x9aa0a2,0xa8adae,0x8d8f8e];
function casa(o){const{x,z,a,w,d,pis=1,gf=R()<.5,c=pick(PAL),t=pick(['tej','tej','tej','tab','tab','tab','zin','tron']),tc=pick(TCH),pi=rr(.55,.85)}=o;
  const cs=[[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]].map(([u,v])=>H(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a))),y=max(...cs)+.35,bj=y-min(...cs),h=2.55*pis+.15,M=M4(x,y,z,0,a),mc=pick([0xeeebe2,0xeeebe2,0xe0d9ca,0x5d4330,0x6a4436]);
  caja(R()<.5?'hor':'pie',0xa5a198,M,w+.12,bj+.6,d+.12,0,-(bj+.6)/2+.02,0);caja(t,c,M,w,h,d,0,h/2,0);
  const sp=gf?w:d,ln=gf?d:w,N=gf?M:M4(0,0,0,0,PI/2,0,M),rh=sp/2*pi,g=atan2(rh,sp/2),lo=hypot(sp/2,rh)+.62,rk=(o.tj??R()<.26)?'tec':'zin',tec=rk==='tec'?0x6f665d:tc;
  tri(t==='zin'?'tab':t,c,N,sp,rh,.14,0,h,ln/2-.14);tri(t,c,N,sp,rh,.14,0,h,-ln/2);
  for(const s of[-1,1]){const ox=s*(sp/4+.22*cos(g)),oy=h+rh/2-.22*sin(g)+.07;caja(rk,tec,N,lo,.07,ln+1,ox,oy,0,0,0,-s*g);for(const e of[-1,1])caja('lis',mc,N,lo,.17,.05,ox,oy-.06,e*(ln/2+.5),0,0,-s*g);caja('lis',0xdcdcd8,N,.11,.1,ln+1,s*(sp/2+.5*cos(g)+.06),h-.5*sin(g)+.02,0)}
  caja('met',tec,N,.28,.06,ln+1,0,h+rh+.1,0);
  for(const u of[-1,1])for(const v of[-1,1])caja('lis',mc,M,.13,h,.13,u*w/2,h/2,v*d/2);
  const n=max(2,Math.round(w/2.6)),pt=o.pt??floor(R()*n);for(let p=0;p<pis;p++)for(let i=0;i<n;i++){const X=-w/2+w*(i+.5)/n,Y=p*2.55+1.45;if(!p&&i===pt){caja('mad',pick([0x7a4a2c,0x6b2f22,0xe9e5da,0x35546b]),M,.92,2.05,.08,X,1.05,d/2+.02);caja('lis',mc,M,1.14,.1,.12,X,2.14,d/2+.03);for(const s of[-1,1])caja('lis',mc,M,.1,2.15,.12,X+s*.52,1.07,d/2+.03);for(let s=0;s<Math.ceil((bj+.35)/.18);s++)caja('mad',0x8d7b66,M,1.3,.17,.32,X,-.1-s*.18,d/2+.2+s*.3);if(R()<.55){caja('zin',tec,M,1.9,.05,1.1,X,2.5,d/2+.5,.22)}}else ventana(M,rr(.95,1.35),1.1,X,Y,d/2,0,mc)}
  for(const s of[-1,1])for(let p=0;p<pis;p++)for(let i=0;i<2;i++)if(R()<.8)ventana(M,1,1,s*w/2,p*2.55+1.45,-d/4+i*d/2,s*PI/2,mc);ventana(M,1.1,1,w*.2,1.45,-d/2,PI,mc);
  if(gf&&rh>1.9)ventana(M,.8,.8,0,h+rh*.36,d/2,0,mc);
  const cx=rr(-.3,.3)*sp,ch=h+rh*(1-abs(cx)/(sp/2));cil('met',0x9a9d9e,N,.09,.09,1.6,cx,ch+.6,rr(-.3,.3)*ln,8);geo('met',0x777a7b,N,new T.ConeGeometry(.2,.16,8),cx,ch+1.48,0);
  if(R()<.3){geo('met',0xd5d8d9,M,new T.SphereGeometry(.36,12,6,0,7,0,.9),w/2-.5,h-.2,d/2+.4,-1.1,0,0)}
  if(o.alero||R()<.22){caja('zin',tec,M,w,.06,2.2,0,2.55,d/2+1,.13);for(let i=0;i<4;i++)caja('mad',0x7b6248,M,.13,2.6+bj,.13,-w/2+.2+i*(w-.4)/3,1.2-bj/2,d/2+1.95)}
  if(o.sg)letrero(M,o.sg,0,pis>1?2.75:2.95,d/2+(o.alero?2.15:.12),min(w*.75,4.6));
  if(R()<.45){for(let i=0;i<26;i++){const r=floor(i/7);cil('mad',pick([0x9a7350,0x84603f,0xb08a62]),M,.11,.11,.5,w/2+.5,.0-bj+.4+r*.2,-d/2+.5+(i%7)*.22+(r&1)*.1,6,0,0,PI/2)}}
  choca(x,z,a,w/2+.08,d/2+.1,y+h+rh+.12,'casa');choques.at(-1).te={sp,ln,h0:y+h,rh,gf}}
const letTex={};function letrero(M,t,x,y,z,w,c1='#23414c',c2='#f4ecd6',al=.62){const k=t+c1;let m=letTex[k];if(!m){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle=c1;g.fillRect(0,0,512,96);g.strokeStyle=c2;g.lineWidth=4;g.strokeRect(7,7,498,82);g.fillStyle=c2;g.textAlign='center';g.textBaseline='middle';let f=54;do g.font=`700 ${f--}px Rokkitt,Georgia,serif`;while(g.measureText(t).width>470);g.fillText(t,256,50);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;m=letTex[k]=new T.MeshStandardMaterial({map:q,roughness:.8})}
  const e=new T.Mesh(new T.BoxGeometry(w,al*w/4.2*1.15+.12,.07),m);e.applyMatrix4(M4(x,y,z,0,0,0,M));e.castShadow=true;esc.add(e)}
const PLAZA=PP('531,368 655,400 638,445 590,432 566,512 488,518'),VED=[PLAZA,PP('470,508 560,508 560,590 470,590'),PP('596,300 690,322 668,392 588,366'),PP('680,340 725,352 715,382 675,372'),PP('975,290 1150,290 1140,440 975,400'),PP('592,452 626,460 618,510 580,500'),PP('900,288 1000,305 975,378 895,360'),PP('735,335 775,342 765,385 735,375'),PP('780,405 840,410 830,455 775,450')];
const libre=(x,z,w,d,a,r,s=1.3)=>{for(const[u,v]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,.5],[0,-.5]]){const X=x+u*w*cos(a)+v*d*sin(a),Z=z-u*w*sin(a)+v*d*cos(a);if(calleD(X,Z)[0]<2.2||costa(X,Z)[0]<12||VED.some(p=>dentro(X,Z,p)))return false}
  return!choques.some(c=>hypot(c.x-x,c.z-z)<min(c.hw,c.hd)+min(w,d)/2+s||hypot(c.x-x,c.z-z)<(c.r+hypot(w,d)/2)*.8)};
sd=20011;
/* casas de referencia */
const fija=(px,py,ca,o)=>{const[x,z]=P(px,py);let b=[1e9];for(let i=1;i<ca.p.length;i++){const s=segd(x,z,ca.p[i-1],ca.p[i]);if(s[0]<b[0]){const A=ca.p[i-1],B=ca.p[i];b=[s[0],mix(A[0],B[0],s[1]),mix(A[1],B[1],s[1])]}}casa({x,z,a:atan2(b[1]-x,b[2]-z),...o})};
fija(481,456,CALLES[1],{w:10,d:8,sg:'Restaurant',c:0xe2ddd0,t:'tej',alero:1,tj:1,pi:.55});fija(473,480,CALLES[1],{w:9,d:8,sg:'Minimarket',c:0xa06b46,t:'tab',tc:0x8a3a30,tj:0});
fija(461,520,CALLES[1],{w:9,d:9,pis:2,gf:false,c:0x9a9087,t:'tej',sg:'Cafetería',tj:1});fija(443,586,CALLES[1],{w:9,d:8,pis:2,c:0xc4ad62,t:'tej',gf:true});
fija(396,586,CALLES[2],{w:12,d:8,sg:'Hostería',pis:2,c:0x7c5340,t:'tej',alero:1,tc:0x5b6870,tj:0});fija(426,588,CALLES[2],{w:10,d:8,sg:'Artesanía',c:0x8397a0,t:'tab',alero:1});
fija(488,584,CALLES[2],{w:9,d:8,c:0xdfe2de,t:'tab',tc:0x8a3a30,tj:0});fija(520,586,CALLES[2],{w:11,d:8,pis:2,c:0x86463a,t:'tab',gf:true});fija(326,556,CALLES[3],{w:9,d:8,c:0x86463a,t:'tab',gf:true,pi:.8});
/* Costanera poniente según fotografía: El Faro, Supermercado Rosita y Capitanía */
const frente=(px,py)=>{const[x,z]=P(px,py);let b=[1e9];for(let i=1;i<PRAT.length;i++){const k=segd(x,z,PRAT[i-1],PRAT[i]);if(k[0]<b[0])b=[k[0],mix(PRAT[i-1][0],PRAT[i][0],k[1]),mix(PRAT[i-1][1],PRAT[i][1],k[1])]}return[x,z,atan2(b[1]-x,b[2]-z)]};
{const[x,z,a]=frente(371.5,585.5),w=11.5,d=9,y=H(x,z)+.45,M=M4(x,y,z,0,a),RO=0x8f4a2c,OS=0x4d2415,h1=2.9,h2=2.7,h=h1+h2,rh=2.6;caja('hor',0x8f8b82,M,w+.2,2,d+.2,0,-.98,0);caja('tron',RO,M,w,h,d,0,h/2,0);tri('tron',RO,M,w,rh,.2,0,h,d/2-.2);tri('tron',RO,M,w,rh,.2,0,h,-d/2);
 const g=atan2(rh,w/2),lo=hypot(w/2,rh)+1;for(const s of[-1,1]){caja('zin',0x5b5f60,M,lo,.1,d+2.4,s*(w/4+.3),h+rh/2-.05,.3,0,0,-s*g);for(const e of[-1,1])caja('mad',OS,M,lo,.28,.1,s*(w/4+.3),h+rh/2-.12,.3+e*(d/2+1.15),0,0,-s*g);for(let i=0;i<5;i++)caja('mad',OS,M,.16,.16,1.1,s*(1+i*1.15),h+rh*(1-(1+i*1.15)/(w/2))-.18,d/2+.45)}
 const vt=(w2,h2b,X,Y,Z,ry=0)=>{const N=M4(X,Y,Z,0,ry,0,M);geo('vid',0xffffff,N,new T.PlaneGeometry(w2,h2b),0,0,.03,0,0,0,.45,.45);for(const e of[-1,1]){caja('mad',OS,N,.16,h2b+.3,.16,e*(w2/2+.05),0,.04);caja('mad',OS,N,w2+.3,.16,.16,0,e*(h2b/2+.05),.04)}};
 for(const X of[-4.3,-1.5,4.2])vt(1.9,1.75,X,1.5,d/2);caja('mad',0x3b1c10,M,1.1,2.2,.1,1.5,1.1,d/2+.03);vt(.9,1.6,2.6,1.4,d/2);
 for(const X of[-3.9,-1.3,1.3,3.9])vt(2.3,2.1,X,h1+1.35,d/2);for(const s of[-1,1]){const q=new T.Shape();q.moveTo(s*.12,0);q.lineTo(s*3.6,0);q.lineTo(s*.12,1.62);q.closePath();geo('vid',0xffffff,M,new T.ShapeGeometry(q),0,h+.28,d/2+.03,0,0,0,.4,.4);caja('mad',OS,M,hypot(3.5,1.62)+.3,.16,.16,s*1.86,h+1.12,d/2+.05,0,0,-s*atan2(1.62,3.5))}caja('mad',OS,M,.2,2.1,.2,0,h+.95,d/2+.05);caja('mad',OS,M,w+.3,.24,.3,0,h+.1,d/2+.05);caja('mad',OS,M,w+.3,.26,.34,0,h1,d/2+.08);
 for(const s of[-1,1])for(const Z of[-2.4,2])vt(2,1.7,s*w/2,h1+1.3,Z,s*PI/2);caja('mad',OS,M,w,.08,1.4,0,h1-.15,d/2+.75);for(const X of[-5.5,-1.9,1.9,5.5])cil('mad',0x7a3a20,M,.13,.15,3.1,X,1.35,d/2+1.3,10);
 letrero(M,'Restaurante',-2.3,h1+.05,d/2+1.5,4.6,'#14364a','#f4ecd6',.62);letrero(M,'Provisiones',2.9,2.35,d/2+1.48,3.4,'#2b1a12','#f4ecd6',.55);for(let i=0;i<20;i++)caja('met',0x17191a,M,.03,1,.03,-5.5+i*.3,.2,d/2+1.65);caja('met',0x17191a,M,5.8,.04,.04,-2.65,.7,d/2+1.65);choca(x,z,a,w/2+.1,d/2+.15,y+h+rh+.12,'casa');choques.at(-1).te={sp:w,ln:d,h0:y+h,rh,gf:1}}
{const[x,z,a]=frente(340.5,580);casa({x,z,a,w:9.5,d:7.5,pis:2,gf:true,c:0x6e2a28,t:'tab',tc:0x9c2f28,pi:.85,tj:0,sg:'Supermercado',pt:2});const y=H(x,z)+.5,M=M4(x,y,z,0,a);caja('zin',0xa33a30,M,10.4,.06,2.4,0,2.65,7.5/2+1.1,.16);for(let i=0;i<9;i++)caja('lis',i&1?0xf2efe8:0xb5302a,M,1.15,.32,.03,-4.6+i*1.15,2.28,7.5/2+2.3);for(const X of[-5,-1.7,1.7,5])caja('mad',0xe7e2d6,M,.12,2.5,.12,X,1.1,7.5/2+2.15)}
{const[x,z,a]=frente(303,561);casa({x,z,a:a+.2,w:8.5,d:6,pis:1,gf:false,c:0xf1f2ef,t:'tab',tc:0xd9dcdb,pi:.28,tj:0,sg:'Puerto'});const y=H(x,z)+.55,M=M4(x,y,z,0,a+.2);for(const s of[-1,1])caja('lis',0x1f62a8,M,9.6,.2,.05,0,2.62,s*3.52)}
/* edificios públicos */
function publico(px,py,a,w,d,pis,c,tc,sg,sc){const[x,z]=P(px,py);casa({x,z,a,w,d,pis,gf:false,c,t:'tab',tc,pi:.5,sg,pt:floor(w/5)})}
publico(634,324,PI-.3,46,12,2,0xe8e4d4,0x4c5f8a,'Bodega central');publico(612,350,PI-.3,15,20,1,0xdcd8c8,0x4c5f8a);publico(650,361,PI-.3,24,12,1,0xe4dfd0,0x4c5f8a);publico(806,430,PI-.3,34,20,1,0xe9e6dc,0xa5392c);publico(790,352,PI/2-.3,10,8,1,0xdedad0,0xb0402f);
publico(606,482,-PI/2-.27,20,11,1,0xf0f2f0,0x8d2f26,'Enfermería');publico(946,344,PI*0-.3,16,9,1,0x4f6a52,0xe0e2e0,'Cuartel');publico(912,302,-PI/2-.27,12,10,1,0xa9322a,0xc8cccc,'Garaje');
publico(540,398,-PI/2-.27,8,6.5,1,0x9a9087,0x7e2b24,'Refugio');
const MUR=[P(374,559.2),P(412,565.2)];
/* muro con mural en la esquina de J. J. Molina (composición propia) */
{const a=MUR[0],b=MUR[1],L=hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,c=document.createElement('canvas');c.width=2048;c.height=128;const g=c.getContext('2d');g.fillStyle='#d9a441';g.fillRect(0,0,2048,128);const q=['#1f6f8b','#e2e7df','#c4512f','#2f7d5b','#16384a','#efc35a'];for(let i=0;i<60;i++){g.fillStyle=q[i%6];g.beginPath();const x=i*36+rr(-20,20);if(i%3)g.ellipse(x,rr(30,120),rr(30,90),rr(10,40),rr(-.6,.6),0,7);else{g.moveTo(x-80,128);g.lineTo(x,rr(5,50));g.lineTo(x+90,128)}g.fill()}for(let i=0;i<14;i++){g.fillStyle='#f4f1e6';const x=rr(60,1980),y=rr(40,95);g.beginPath();g.ellipse(x,y,26,8,0,0,7);g.fill();g.beginPath();g.moveTo(x-22,y);g.lineTo(x-40,y-11);g.lineTo(x-40,y+11);g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const e=new T.Mesh(new T.BoxGeometry(L,1.5,.2),new T.MeshStandardMaterial({map:t,roughness:.9}));e.position.set(mx,max(H(...a),H(...b))+.35,mz);e.rotation.y=-atan2(b[1]-a[1],b[0]-a[0]);e.castShadow=e.receiveShadow=true;esc.add(e);choca(mx,mz,e.rotation.y,L/2,.2,e.position.y+.75,'muro')}

/* relleno a lo largo de las calles */
const jard=[];for(const c of CALLES){if(!c.dens)continue;for(const s of c.lado?[c.lado]:[-1,1])alo(c.p,c.dens>.95?4:6,(x,z,nx,nz)=>{if(R()>c.dens)return;const w=rr(7,11),d=rr(6.5,9),o=c.w/2+(c.v?2:0)+rr(3.2,7)+d/2,X=x+nx*s*o,Z=z+nz*s*o,a=atan2(-nx*s,-nz*s);if(X<-190&&Z>-60)return;if(!libre(X,Z,w,d,a,0))return;
   const lj=hypot(X,Z)<170;casa({x:X,z:Z,a,w,d,pis:R()<(lj?.45:.25)?2:1,sg:R()<.07?pick(['Cabañas','Almacén','Artesanía','Kuchen y café','Cabalgatas']):0});jard.push([X,Z,a,w,d])},rr(6,14))}
/* segunda línea de casas */
for(let i=0;i<150;i++){const x=rr(-170,420),z=rr(-330,40),w=rr(6,9),d=rr(6,8),[rd,c]=calleD(x,z);if(rd<16||rd>42)continue;const a=rr(-.1,.1)+.28+floor(R()*4)*PI/2;if(libre(x,z,w,d,a,0,7)){casa({x,z,a,w,d});jard.push([x,z,a,w,d])}}
/* cercos de tabla */
function cerco(ax,az,bx,bz,c){const L=hypot(bx-ax,bz-az),n=floor(L/.19),a=atan2(bx-ax,bz-az);if(n<2)return;for(let i=0;i<=n;i++){const t=i/n,x=mix(ax,bx,t),z=mix(az,bz,t);if(calleD(x,z)[0]<.25||segd(x,z,...MUR)[0]<1.3)continue;const y=H(x,z),h=rr(.98,1.16);caja('mad',c,M4(x,y,z,0,a),.025,h,.12,0,h/2,0,0,0,rr(-.04,.04));if(i%12===0)caja('mad',0x5a4938,M4(x,y,z,0,a),.11,1.15,.11,-.08,.55,0)}
  const s=max(1,floor(L/4));for(let i=0;i<s;i++){const p=[mix(ax,bx,i/s),mix(az,bz,i/s)],q=[mix(ax,bx,(i+1)/s),mix(az,bz,(i+1)/s)],y1=H(...p),y2=H(...q),l=L/s;if(calleD((p[0]+q[0])/2,(p[1]+q[1])/2)[0]<.25)continue;for(const k of[.32,.85])caja('mad',0x6b5945,M4((p[0]+q[0])/2,(y1+y2)/2+k,(p[1]+q[1])/2,0,a),.05,.07,hypot(l,y2-y1),-.05,0,0,-atan2(y2-y1,l))}
  choca((ax+bx)/2,(az+bz)/2,a,.12,L/2,H((ax+bx)/2,(az+bz)/2)+1.1,'cerco')}
for(const[x,z,a,w,d]of jard){if(R()<.3)continue;const q=(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)],f=d/2+rr(2.2,3),l=w/2+rr(.9,1.8),c=pick([0x8d8171,0x77695a,0x9b8f7f,0x6f6458,0xcfc9ba]);const g=rr(-.3,.3)*w;cerco(...q(-l,f),...q(g-.7,f),c);cerco(...q(g+.7,f),...q(l,f),c);if(R()<.7)cerco(...q(l,f),...q(l,-d/2),c);if(R()<.7)cerco(...q(-l,f),...q(-l,-d/2),c)}
{const M=M4(...(p=>[p[0],H(...p),p[1]])(P(478,517)),0,IGa);for(const s of[-1,1]){const a=P(487.2,s<0?523.4:539.4),b=P(487,s<0?512:556);cerco(...a,...b,0xc9642c)}}
/* escaleras de mano apoyadas en el alero: por ellas se sube a cualquier techo */
for(const c of choques){const t=c.te;if(!t)continue;const G=(u,v)=>[c.x+u*c.c+v*c.s,c.z-u*c.s+v*c.c],b=t.sp/2;let hecho=0;for(const[s,w]of[[1,-.34],[-1,-.34],[1,.34],[-1,.34],[-1,0],[1,0]]){const q=(o)=>t.gf?G(s*(b+o),w*t.ln):G(w*t.ln,s*(b+o)),[x,z]=q(1.5),[xa,za]=q(.68);if(calleD(x,z)[0]<.4||choques.some(k=>{if(k===c)return false;const u=(x-k.x)*k.c-(z-k.z)*k.s,v=(x-k.x)*k.s+(z-k.z)*k.c;return abs(u)<k.hw+.65&&abs(v)<k.hd+.65}))continue;
  const y=H(x,z)+.05,ya=t.h0+.55,L=hypot(ya-y,.82),nx=(c.x-x),[x2,z2]=q(0),dx=(x2-x)/1.5,dz=(z2-z)/1.5,ry=atan2(dx,dz),inc=atan2(.82,ya-y),M=M4((x+xa)/2,(y+ya)/2,(z+za)/2,0,ry,0),N=M4(0,0,0,inc,0,0,M);for(const e of[-1,1])caja('mad',0xa9824f,N,.055,L,.08,e*.23,0,0);for(let i=0;i<L/.3-1;i++)caja('mad',0xb8935f,N,.46,.035,.04,0,-L/2+.3+i*.3,0);c.esc={x,z,dx,dz};hecho=1;break}}
sd=30011;/* ───── Plaza, estadio, mobiliario ───── */
await paso('Armando la plaza, el muelle y las lanchas…',76);
const sobre=(k,c,pts,al)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));let g=new T.ShapeGeometry(s);const i=g.index.array,p=g.attributes.position.array;/* subdivide */let t=[];for(let q=0;q<i.length;q+=3)t.push([0,1,2].map(e=>[p[i[q+e]*3],p[i[q+e]*3+1]]));for(let n=0;n<4;n++){const o=[];for(const[a,b,d]of t){const m=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],ab=m(a,b),bd=m(b,d),da=m(d,a);if(hypot(a[0]-b[0],a[1]-b[1])+hypot(b[0]-d[0],b[1]-d[1])<7)o.push([a,b,d]);else o.push([a,ab,da],[ab,b,bd],[da,bd,d],[ab,bd,da])}t=o}
  for(const f of t){const P3=[],U2=[],N=[];for(const q of f){P3.push(q[0],H(q[0],-q[1])+al,-q[1]);U2.push(q[0],q[1]);N.push(0,1,0)}mete(k,c,P3,N,U2,[0,1,2],I4)}};
for(const s of['531,372 541,388 556,432 580,440 585,410','497,505 540,500 556,432','541,388 600,402 650,412'])cinta('rip',0xc4b296,PP(s),-1.5,1.5,.09);
sobre('rip',0xc4b296,Array.from({length:18},(_,i)=>{const c=P(552,452),a=i/18*2*PI;return[c[0]+cos(a)*9,c[1]+sin(a)*9]}),.1);
const banca=(x,z,a)=>{const M=M4(x,H(x,z),z,0,a);for(let i=0;i<4;i++)caja('mad',0x9a5b34,M,1.9,.05,.11,0,.47,-.2+i*.13);for(let i=0;i<3;i++)caja('mad',0x9a5b34,M,1.9,.1,.05,0,.62+i*.14,-.27-i*.03);for(const s of[-.75,.75]){caja('met',0x26292a,M,.05,.47,.05,s,.22,.2);caja('met',0x26292a,M,.05,1.05,.05,s,.5,-.27,-.08);caja('met',0x26292a,M,.05,.05,.5,s,.43,-.03)}choca(x,z,a,1,.35,H(x,z)+.55,'banca')};
const luz=(x,z,h=6)=>{const M=M4(x,H(x,z),z);cil('met',0x8f979b,M,.05,.08,h,0,h/2,0,8);geo('met',0x6d757a,M,new T.CylinderGeometry(.42,.34,.1,16),0,h+.25,0);cil('met',0x6d757a,M,.16,.05,.25,0,h+.08,0)};
{const c=P(552,452);for(let i=0;i<7;i++){const a=i/7*2*PI+.3;banca(c[0]+cos(a)*8,c[1]+sin(a)*8,-a-PI/2)}for(const q of['536,404','575,418','545,470','512,492','610,418','564,495'])luz(...PP(q)[0]);
 const M=M4(c[0],H(...c),c[1]);geo('pie',0xaaa69c,M,new T.CylinderGeometry(1.9,2,.5,20),0,.25,0,0,0,0,12,.5);geo('hor',0xb5b1a6,M,new T.CylinderGeometry(2.05,2.05,.09,24),0,.52,0);geo('lis',0x3a2c20,M,new T.CylinderGeometry(1.75,1.75,.06,20),0,.56,0);choca(c[0],c[1],0,1.6,1.6,H(...c)+.6,'muro');
 /* juegos */const j=P(618,414),Q=M4(j[0],H(...j),j[1],0,.3);for(const s of[-2,2])for(const t of[-.7,.7])cil('met',0xb8432f,Q,.05,.05,2.5,s,1.2,t,6,t*.45);cil('met',0xb8432f,Q,.05,.05,4,0,2.35,0,6,0,0,PI/2);for(const s of[-.9,.9]){caja('mad',0x35546b,Q,.5,.05,.25,s,.55,0);for(const t of[-.22,.22])cil('met',0x999999,Q,.012,.012,1.8,s+t,1.45,0,4)}
 /* asta con bandera */}
let bandera;{const b=P(500,486),M=M4(b[0],H(...b),b[1]);cil('met',0xe5e7e6,M,.05,.07,8.5,0,4.2,0,8);const t=new T.CanvasTexture(lienzo(128,(g,s)=>{g.fillStyle='#e8651f';g.fillRect(0,0,s,s);g.fillStyle='#14303a';g.fillRect(0,s*.38,s,s*.24);}));t.colorSpace=T.SRGBColorSpace;
 bandera=new T.Mesh(new T.PlaneGeometry(2.1,1.4,16,4),new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.8}));bandera.geometry.translate(1.05,0,0);bandera.position.set(b[0]+.06,H(...b)+7.6,b[1]);bandera.castShadow=true;bandera.userData.p=bandera.geometry.attributes.position.array.slice();esc.add(bandera)}
/* estadio */{const y=EST.y,M=M4(EST.c[0],y,EST.c[1],0,-EST.a);caja('lis',0x5f8f3a,M,100,.06,54,0,.04,0);for(let i=0;i<10;i+=2)caja('lis',0x6b9c43,M,10,.02,54,-45+i*10,.075,0);const l=(w,d,x,z)=>caja('lis',0xf4f4ee,M,w,.02,d,x,.095,z);l(96,.12,0,-25);l(96,.12,0,25);l(.12,50,-48,0);l(.12,50,48,0);l(.12,50,0,0);geo('lis',0xf4f4ee,M,new T.RingGeometry(8.9,9.05,40),0,.11,0,-PI/2);for(const s of[-1,1]){l(.12,30,s*33,0);l(15,.12,s*40.5,-15);l(15,.12,s*40.5,15);for(const q of[-3.6,3.6])cil('lis',0xffffff,M,.06,.06,2.4,s*48,1.2,q);cil('lis',0xffffff,M,.06,.06,7.2,s*48,2.4,0,8,PI/2)}
 for(let i=0;i<5;i++)caja('hor',0xb5b1a8,M,40,.4,.8,0,.2+i*.4,-29-i*.8);for(const u of[-54,54])for(let i=0;i<14;i++)cil('met',0x9aa0a2,M,.04,.04,2.2,u,1.1,-28+i*4.3,6);for(let i=0;i<28;i++)cil('met',0x9aa0a2,M,.04,.04,2.2,-54+i*4,1.1,29,6);caja('met',0x9aa0a2,M,108,.05,.05,0,2.2,29);for(const u of[-54,54])caja('met',0x9aa0a2,M,.05,.05,56,u,2.2,0);
 /* multicancha */const m=P(700,360),N=M4(m[0],H(...m)+.25,m[1],0,-.28);caja('lis',0x2f7d6b,N,30,.5,17,0,-.15,0);for(const[w,d,x,z]of[[28,.1,0,-7.5],[28,.1,0,7.5],[.1,15,-14,0],[.1,15,14,0],[.1,15,0,0]])caja('lis',0xffffff,N,w,.02,d,x,.11,z)}
/* mirador */{const p=P(752,362),M=M4(p[0],H(...p)+.9,p[1],0,-.28);caja('mad',0xa07a52,M,7,.16,5,0,0,0);for(const u of[-3.3,3.3])for(const v of[-2.3,2.3])caja('mad',0x6b4e34,M,.2,3,.2,u,-1,v);for(const k of[.5,1]){caja('mad',0x7f6042,M,7,.09,.09,0,k,2.4);for(const s of[-1,1])caja('mad',0x7f6042,M,.09,.09,5,s*3.4,k,0)}}
/* muelle */const MU=[P(323,592),P(293,652)],ML=hypot(MU[1][0]-MU[0][0],MU[1][1]-MU[0][1]),MA=atan2(MU[1][0]-MU[0][0],MU[1][1]-MU[0][1]);
const mueY=(x,z)=>{const k=segd(x,z,...MU);const o=(x-MU[0][0])*cos(MA)-(z-MU[0][1])*sin(MA),l=(x-MU[0][0])*sin(MA)+(z-MU[0][1])*cos(MA);return abs(o)<2.05&&l>-3&&l<ML-.5?mix(3.3,1.5,clamp(l/ML,0,1)):null};
{const mx=(MU[0][0]+MU[1][0])/2,mz=(MU[0][1]+MU[1][1])/2,M=M4(mx,2.4,mz,0,MA).multiply(new T.Matrix4().makeRotationX(atan2(1.8,ML)));caja('hor',0xb9b5aa,M,4.6,.4,ML+4,0,-.2,-1);for(const s of[-1,1])caja('hor',0xa29e94,M,.25,.3,ML,s*2.15,.1,0);
 for(let i=0;i<9;i++)for(const s of[-1.7,1.7])cil('hor',0x8d897f,M,.2,.2,6,s,-3.2,-ML/2+4+i*(ML-6)/8,8);for(let i=0;i<7;i++){const q=-ML/2+4+i*(ML-7)/6;cil('met',0x343a3d,M,.13,.16,.5,1.8,.4,q,8);geo('lis',0x17191a,M,new T.TorusGeometry(.36,.13,6,14),-2.4,-.35,q,0,PI/2)}const L=M4(0,0,ML/2-1,0,0,0,M);cil('met',0xe9e6dc,L,.06,.08,4,-1.8,2,0);geo('lis',0xc8262c,L,new T.CylinderGeometry(.2,.2,.4,10),-1.8,4.1,0)}
/* rocas de la orilla */for(let i=0;i<230;i++){const x=rr(-330,230),z=rr(0,125),d=costa(x,z)[0];if(d>-2.5&&d<4&&mueY(x,z)==null){const s=R()<.15?rr(.7,1.5):rr(.2,.6);geo('pie',pick([0xa9a59a,0x8f8c84,0xc4bfb2]),M4(x,H(x,z),z,R(),R()*6,R()),new T.IcosahedronGeometry(s,1),0,0,0,0,0,0,2*s,2*s)}}

/* lanchas */const botes=[];function lancha(px,py,a,c,l=6,cab=0){const[x,z]=P(px,py),g=new T.Group();const n=14,p=[],ix=[],w=l*.17;for(let i=0;i<=n;i++){const t=i/n,X=(t-.5)*l,b=w*Math.pow(1-Math.pow(max(0,(t-.35)/.65),2.2),.75)*(t<.05?.92:1),sh=.55+.35*t*t;for(const[q,y]of[[-b,sh],[-b*.8,.05],[0,-.25+.3*t*t*t],[b*.8,.05],[b,sh]])p.push(q,y,X)}for(let i=0;i<n;i++)for(let j=0;j<4;j++){const o=i*5+j;ix.push(o,o+5,o+1,o+1,o+5,o+6)}
  const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setIndex(ix);h.computeVertexNormals();const ms=(c,r=.5)=>new T.MeshStandardMaterial({color:c,roughness:r,side:T.DoubleSide}),H1=new T.Mesh(h,ms(c)),b=(w,h,d,x,y,z,m)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);e.castShadow=true;g.add(e)},md=ms(0x9b7448,.9),bl=ms(0xf0efe8);H1.castShadow=true;g.add(H1);b(w*1.5,.05,l*.8,0,.12,-l*.07,md);for(const q of[-.3,0,.22])b(w*1.8,.06,.3,0,.45,q*l,md);b(.35,.7,.35,0,.65,-l/2-.1,ms(0x22282b));if(cab){b(w*1.35,1.5,l*.27,0,1.1,l*.08,bl);b(w*1.5,.1,l*.33,0,1.9,l*.08,ms(c));b(w*1.38,.5,l*.2,0,1.4,l*.1,ms(0x1b2a30,.1));b(.05,1.8,.05,0,2.7,l*.05,bl)}
  g.position.set(x,0,z);g.rotation.y=a;g.userData={f:R()*6,a};botes.push(g);esc.add(g)}
lancha(312,655,2.7,0xe9e4d4,8,1);lancha(283,640,-.4,0x2f6f9a,7.5,1);lancha(275,612,1,0xd9a326,5.5);lancha(345,640,1.9,0xd23f2c,5.6);lancha(372,656,2.1,0xf1f0ea,6);lancha(405,668,1.7,0x2f7d5b,5.5);lancha(430,650,1.9,0xefc12e,5.2);lancha(250,690,.6,0xffffff,9,1);lancha(470,690,2.3,0x3b8ac0,6);lancha(520,720,1.2,0xb8432f,8,1);lancha(640,660,2,0xf1f0ea,6);lancha(360,740,.9,0x35546b,9,1);
/* autos: carrocería por secciones */
const loft=(k,c,M,st)=>{const p=[],ix=[],n=14;for(const[z,w,y0,y1,wt]of st){const m=(y0+y1)/2;for(const[a,b]of[[0,y0],[w*.8,y0],[w*.97,y0+(m-y0)*.35],[w,m],[w*.985,y1-(y1-m)*.45],[w*.93,y1-(y1-m)*.12],[wt*.86,y1],[0,y1+.012]])p.push(a,b,z);for(const[a,b]of[[wt*.86,y1],[w*.93,y1-(y1-m)*.12],[w*.985,y1-(y1-m)*.45],[w,m],[w*.97,y0+(m-y0)*.35],[w*.8,y0]])p.push(-a,b,z)}
  for(let i=0;i<st.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}for(const[o,f]of[[0,1],[(st.length-1)*n,0]])for(let j=1;j<n-1;j++)f?ix.push(o,o+j+1,o+j):ix.push(o,o+j,o+j+1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2).fill(.5),2));g.setIndex(ix);g.computeVertexNormals();geo(k,c,M,g)};
function auto(x,z,a,c,tipo){const y=H(x,z)+.05,hf=H(x+sin(a)*1.4,z+cos(a)*1.4),hb=H(x-sin(a)*1.4,z-cos(a)*1.4),M=M4(x,y,z,-atan2(hf-hb,2.8),a),L=tipo?2.55:2.15,N=0x14171a;
  if(tipo){loft('met',c,M,[[-L,.82,.42,.98,.8],[-L+.12,.9,.36,1.06,.86],[-.3,.92,.34,1.07,.88],[.9,.92,.34,1.06,.88],[1.35,.91,.34,1.03,.84],[L-.45,.88,.36,.97,.78],[L-.08,.8,.4,.86,.7],[L,.72,.46,.76,.64]]);loft('vid',0x9fb0b6,M,[[-.42,.8,1.02,1.1,.78],[-.3,.78,1.02,1.66,.66],[.55,.78,1.02,1.7,.66],[.72,.78,1.02,1.62,.64],[1.38,.8,1.0,1.06,.72]]);loft('met',c,M,[[-.4,.62,1.62,1.68,.6],[-.28,.7,1.62,1.74,.66],[.5,.7,1.64,1.76,.66],[.74,.6,1.6,1.68,.56]]);caja('lis',N,M,1.5,.03,2.05,0,1.09,-1.42);for(const s of[-1,1])caja('met',c,M,.1,.16,2.1,s*.84,1.1,-1.45);caja('met',c,M,1.6,.16,.08,0,1.1,-L+.08);for(const s of[-1,1])caja('met',c,M,.07,.72,.09,s*.74,1.35,.12,0,0,s*.14)}
  else{loft('met',c,M,[[-L,.78,.44,.9,.74],[-L+.1,.86,.36,1.0,.82],[-1.2,.89,.34,1.04,.84],[.7,.89,.34,1.03,.84],[1.1,.88,.34,1.0,.8],[L-.4,.85,.36,.93,.74],[L-.07,.77,.4,.83,.68],[L,.7,.46,.74,.62]]);loft('vid',0x9fb0b6,M,[[-L+.14,.74,.98,1.06,.72],[-1.72,.76,.98,1.52,.64],[-1.1,.77,.98,1.6,.65],[.3,.77,.98,1.58,.64],[1.14,.79,.96,1.02,.7]]);loft('met',c,M,[[-1.86,.6,1.48,1.54,.58],[-1.7,.68,1.5,1.61,.64],[-1,.69,1.54,1.66,.65],[.2,.68,1.54,1.65,.64],[.42,.58,1.5,1.58,.55]]);for(const s of[-1,1])for(const q of[-1.02,-.22])caja('met',c,M,.06,.62,.1,s*.725,1.27,q,0,0,s*.17)}
  for(const s of[-1,1]){for(const q of[-L*.61,L*.61]){cil('lis',0x08090a,M,.41,.41,.08,s*.86,.37,q,20,0,0,PI/2);cil('lis',0x1b1d1f,M,.345,.345,.2,s*.83,.345,q,20,0,0,PI/2);cil('met',0xb4b8ba,M,.22,.22,.21,s*.835,.345,q,14,0,0,PI/2);for(let i=0;i<5;i++)caja('met',0x6c7073,M,.215,.05,.4,s*.836,.345,q,i*PI/5);cil('met',0x8d9193,M,.06,.06,.225,s*.84,.345,q,8,0,0,PI/2)}
   caja('met',0xf3f1e6,M,.34,.13,.14,s*.56,.72,L-.1,0,s*.35);caja('lis',0x9a1712,M,.12,.3,.1,s*.76,.82,-L+.03);caja('met',c,M,.2,.13,.1,s*.98,1.06,.86);caja('met',0x8a8f91,M,.02,.03,.16,s*.9,.9,.1);caja('met',0x8a8f91,M,.02,.03,.16,s*.9,.9,-.7);caja('lis',N,M,.03,.1,2.3,s*.885,.42,0)}
  caja('lis',N,M,1.15,.17,.05,0,.6,L);caja('met',0xc9cdce,M,.9,.02,.06,0,.6,L+.01);caja('lis',N,M,1.5,.14,.08,0,.45,L-.03);caja('lis',N,M,1.55,.16,.08,0,.47,-L+.01);for(const e of[-1,1])caja('lis',0xf4f4f0,M,.46,.12,.02,0,.47,e*(L+.05));choca(x,z,a,.93,L,y+1.45,'auto')}
const CC=[0xdfe0dd,0xaab0b2,0x7a1e22,0x1d2225,0x2f4a66,0x5d6366,0xe4e4e0,0x2b4034,0x3a3d3f];
const esta=(c,s,i0,n,p)=>{let k=0;alo(c.p,p,(x,z,nx,nz,a)=>{if(k++>=n||R()<.2)return;const o=c.w/2-1.15,X=x+nx*s*o,Z=z+nz*s*o;if(calleD(X,Z,c)[0]<3)return;auto(X,Z,a+(R()<.5?PI:0),pick(CC),R()<.45)},i0)};
esta(CALLES[1],1,150,9,7);esta(CALLES[1],-1,60,2,60);esta(CALLES[2],-1,95,5,12);esta(CALLES[0],1,330,8,34);esta(CALLES[3],-1,62,2,14);esta(CALLES[8],1,40,5,45);esta(CALLES[0],-1,500,4,50);
/* postes y cables */
const cab=[];function postes(c,s,p,i0){let u=null;alo(c.p,p,(x,z,nx,nz,a)=>{let o=c.w/2+(c.v?1.35:1.5),X=x+nx*s*o,Z=z+nz*s*o;if(calleD(X,Z,c)[0]<1)return;const y=H(X,Z),M=M4(X,y,Z,0,a);cil('hor',0xa9a69d,M,.1,.17,8.6,0,4.3,0,8);caja('mad',0x6a5a48,M,1.9,.1,.1,0,8.1,0);caja('met',0x88908f,M,.05,.05,1.5,0,7.1,0);for(const q of[-.8,0,.8])cil('lis',0xe8e2d2,M,.04,.06,.16,q,8.24,0,6);
   caja('met',0x8c9496,M,1.7,.06,.06,-s*.85,7.45,0,0,0,-s*.2);caja('met',0xc9cdcc,M,.55,.12,.24,-s*1.8,7.65,0);caja('vid',0xfff2cf,M,.44,.03,.17,-s*1.8,7.58,0);{const q=new T.Vector3(-s*1.8,7.4,0).applyMatrix4(M);LUM.push([q.x,q.y,q.z])}choca(X,Z,0,.17,.17,y+8.5,'poste');const q=[-.8,0,.8].map(k=>new T.Vector3(X+cos(a)*k,y+8.3,Z-sin(a)*k));q.push(new T.Vector3(X,y+6.9,Z));if(u)for(let i=0;i<4;i++)for(let t=0;t<12;t++)for(const e of[t/12,(t+1)/12]){const v=u[i].clone().lerp(q[i],e);v.y-=4*e*(1-e)*(i>2?1:.65);cab.push(v.x,v.y,v.z)}u=q},i0)}
postes(CALLES[1],1,33,14);postes(CALLES[0],-1,38,60);postes(CALLES[2],-1,30,8);postes(CALLES[8],-1,38,12);postes(CALLES[3],1,30,40);postes(CALLES[4],1,36,10);postes(CALLES[5],-1,36,12);
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(cab,3));const m=new T.LineSegments(g,new T.LineBasicMaterial({color:0x1b1f22,transparent:true,opacity:.75}));esc.add(m)}
{const[x,z]=P(338,604),M=M4(x,3.3,z,0,-2.9);for(const s of[-1.2,1.2])caja('mad',0x6b4e34,M,.16,2.4,.16,s,1.2,0);letrero(M,'Última Costa',0,2,0,3.2,'#7a3522','#f6ead0',.9)}

/* ───── Vegetación ───── */
await paso('Plantando coihues, arrayanes y nalcas…',82);
const uAmb={value:new T.Color(.3,.34,.36)},viento={value:0},uCm={value:new T.Vector3()};
/* máscaras del suelo: sombra de contacto y pasto */
{const lz=(e)=>{const c=document.createElement('canvas');c.width=1240*e;c.height=780*e;const g=c.getContext('2d');g.scale(e,e);g.translate(440,560);g.lineCap=g.lineJoin='round';return[c,g]};
 const[a,ga]=lz(1);ga.fillStyle='#fff';ga.fillRect(-440,-560,1240,780);SUELO.g=ga;ga.shadowColor='rgba(0,0,0,.95)';ga.fillStyle='rgba(0,0,0,.8)';for(const c of choques){if(c.hw<.3&&c.hd<.3)continue;ga.save();ga.translate(c.x,c.z);ga.rotate(-atan2(c.s,c.c));ga.shadowBlur=c.hw>2&&c.hd>2?6:2.2;const k=c.hw>.9?.25:0;ga.fillRect(-c.hw+k,-c.hd+k,2*(c.hw-k),2*(c.hd-k));ga.restore()}ga.shadowBlur=0;
 const[m,gm]=lz(movil?1.5:2);gm.fillStyle='#fff';gm.fillRect(-440,-560,1240,780);gm.fillStyle='#484848';gm.beginPath();PLAZA.forEach(p=>gm.lineTo(...p));gm.fill();gm.save();gm.translate(...EST.c);gm.rotate(EST.a);gm.fillStyle='#000';gm.fillRect(-52,-29,104,58);gm.restore();
 const tr=(p,w)=>{gm.lineWidth=w;gm.beginPath();p.forEach(q=>gm.lineTo(...q));gm.stroke()};gm.strokeStyle='#000';for(const c of CALLES)tr(c.p,c.w+(c.v?4:c.m==='rip'?.1:.6));tr(CO,15.4);gm.strokeStyle='#000';tr(ESTE.slice(3,-5),11);for(const q of['531,372 541,388 556,432 580,440 585,410','497,505 540,500 556,432','541,388 600,402 650,412'])tr(PP(q),3.1);gm.fillStyle='#000';gm.beginPath();gm.arc(...P(552,452),9.1,0,7);gm.fill();for(const c of choques)if(c.hw>1.2||c.hd>1.2){gm.save();gm.translate(c.x,c.z);gm.rotate(-atan2(c.s,c.c));const e=c.hw>1?0:-.1;gm.fillRect(-c.hw-e,-c.hd-e,2*(c.hw+e),2*(c.hd+e));gm.restore()}{const q=P(486,531);gm.fillRect(q[0]-5,q[1]-7,8,14)}
 for(const[k,c]of[['ao',a],['mk',m]]){const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.NoColorSpace;t.anisotropy=4;if(k==='mk'){t.generateMipmaps=false;t.minFilter=T.LinearFilter}SUELO[k].value=t}}
const sombraA=(x,z,r,o)=>{const g=SUELO.g,q=g.createRadialGradient(x,z,0,x,z,r);q.addColorStop(0,`rgba(0,0,0,${o})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,z-r,2*r,2*r)};
/* especies: geometría ramificada con hojas fotográficas; a lo lejos, su propia imagen */
const BR={oak:[.25,1],pine:[.5,1]},cor={};for(const k in BR){const c=foto(`tx/c_${k}.jpg`,1,1),n=foto(`tx/cn_${k}.jpg`,0,1);cor[k]=new T.MeshStandardMaterial({map:c,normalMap:n,roughness:1,envMapIntensity:.4})}
const ESP={
 coi:{h:9.5,hoja:'coi',cz:'oak',tinte:0xc4cc9e,n:movil?12:30,o:{seed:36330,type:'deciduous',branch:{levels:3,angle:{1:52,2:70,3:58},children:{0:7,1:4,2:3},force:{direction:{x:0,y:1,z:0},strength:-.03},gnarliness:{0:.05,1:.22,2:.2,3:.09},length:{0:36,1:22,2:9.5,3:4.6},radius:{0:1.5,1:.63,2:.7,3:.7},sections:{0:7,1:5,2:3,3:2},segments:{0:7,1:4,2:3,3:3},start:{1:.28,2:.3,3:0},taper:{0:.7,1:.7,2:.7,3:.7},twist:{0:.09,1:-.07,2:0,3:0}},leaves:{type:'ash',billboard:'double',angle:55,count:7,start:0,size:4.3,sizeVariance:.6}}},
 arr:{h:5.5,hoja:'coi',cz:'oak',tinte:0xaebf86,n:movil?8:18,o:{seed:4551,type:'deciduous',branch:{levels:3,angle:{1:34,2:48,3:50},children:{0:6,1:4,2:3},force:{direction:{x:0,y:1,z:0},strength:.01},gnarliness:{0:.14,1:.2,2:.2,3:.1},length:{0:9,1:19,2:10,3:5},radius:{0:1.1,1:.7,2:.7,3:.7},sections:{0:4,1:5,2:3,3:2},segments:{0:6,1:4,2:3,3:3},start:{1:.1,2:.2,3:0},taper:{0:.5,1:.7,2:.7,3:.7},twist:{0:.1,1:0,2:0,3:0}},leaves:{type:'ash',billboard:'double',angle:50,count:7,start:0,size:3.7,sizeVariance:.6}}},
 ala:{h:14,hoja:'ala',cz:'oak',tinte:0xcfd6a8,n:movil?4:10,o:{seed:18020,type:'deciduous',branch:{levels:2,angle:{1:24,2:28,3:7},children:{0:34,1:3,2:3},force:{direction:{x:0,y:1,z:0},strength:.03},gnarliness:{0:.03,1:.1,2:.12,3:.02},length:{0:52,1:11,2:5,3:1},radius:{0:.9,1:.35,2:.6,3:.7},sections:{0:8,1:4,2:2,3:2},segments:{0:6,1:3,2:3,3:3},start:{1:.12,2:.2,3:0},taper:{0:.75,1:.6,2:.7,3:.7},twist:{0:0,1:0,2:0,3:0}},leaves:{type:'aspen',billboard:'double',angle:34,count:7,start:.1,size:3.6,sizeVariance:.5}}},
 pin:{h:13,hoja:'pin',cz:'pine',tinte:0xd6dcb8,n:movil?7:16,o:{seed:13977,type:'evergreen',branch:{levels:1,angle:{1:104,2:16,3:60},children:{0:70,1:3,2:5},force:{direction:{x:0,y:1,z:0},strength:-.003},gnarliness:{0:.03,1:.08,2:0,3:0},length:{0:50,1:21,2:14,3:1},radius:{0:1.05,1:.3,2:.7,3:.7},sections:{0:8,1:3,2:3,3:2},segments:{0:7,1:3,2:3,3:3},start:{1:.1,2:.14,3:.3},taper:{0:.7,1:.7,2:.7,3:.7},twist:{0:0,1:0,2:0,3:0}},leaves:{type:'pine',billboard:'double',angle:45,count:13,start:.05,size:3.3,sizeVariance:.25}}},
 cip:{h:8.2,hoja:'pin',cz:'pine',tinte:0xc6d79a,n:2,ov:1,o:{seed:331,type:'evergreen',branch:{levels:1,angle:{1:42,2:16,3:60},children:{0:150,1:3,2:5},force:{direction:{x:0,y:1,z:0},strength:.02},gnarliness:{0:.01,1:.05,2:0,3:0},length:{0:44,1:17,2:14,3:1},radius:{0:2,1:.16,2:.7,3:.7},sections:{0:5,1:3,2:3,3:2},segments:{0:8,1:3,2:3,3:3},start:{1:.08,2:.14,3:.3},taper:{0:.7,1:.7,2:.7,3:.7},twist:{0:0,1:0,2:0,3:0}},leaves:{type:'pine',billboard:'double',angle:24,count:12,start:.1,size:3.1,sizeVariance:.3}}},
 mat:{h:1.5,hoja:'coi',cz:'oak',tinte:0xbcc894,n:movil?26:60,o:{seed:45590,type:'deciduous',branch:{levels:2,angle:{1:42,2:55,3:60},children:{0:9,1:4,2:2},force:{direction:{x:0,y:1,z:0},strength:.01},gnarliness:{0:.11,1:.12,2:.1,3:.09},length:{0:1,1:11,2:6,3:4},radius:{0:.5,1:.8,2:.7,3:.7},sections:{0:2,1:3,2:2,3:2},segments:{0:3,1:3,2:3,3:3},start:{1:0,2:.2,3:0},taper:{0:.7,1:.7,2:.7,3:.7},twist:{0:.3,1:0,2:0,3:0}},leaves:{type:'ash',billboard:'double',angle:55,count:7,start:0,size:4.2,sizeVariance:.6}}}};
const hojaF={};for(const k of['coi','pin','ala']){const t=foto(`tx/h_${k}.png`,1,0);hojaF[k]=t}
const vMec=`#ifdef USE_INSTANCING\n float fa=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;float am=.0035*position.y*position.y*.12+.02*uv.y;transformed.x+=sin(uV*1.3+fa+position.y*.5)*am;transformed.z+=cos(uV*1.7+fa+position.x)*am*.8;\n#endif`;
const bake=new T.WebGLRenderTarget(4,4);const TIP={};
for(const k in ESP){const E=ESP[k],ar=new Tree();ar.loadFromJson({...E.o,trellis:{enabled:false},bark:{type:'oak',tint:0xffffff,flatShading:false,textured:true,textureScale:{x:1,y:1}}});const gt=ar.branchesMesh.geometry,gh=ar.leavesMesh.geometry;gh.computeBoundingBox();const bb=gh.boundingBox,e=E.h/bb.max.y;gt.scale(e,e,e);gh.scale(e,e,e);gh.computeBoundingBox();
 {const p=gh.attributes.position,n=gh.attributes.normal,c=new Float32Array(p.count*3),B=gh.boundingBox,cy=(B.min.y+B.max.y)/2,ry=(B.max.y-B.min.y)/2,rx=max(B.max.x,-B.min.x,B.max.z,-B.min.z);for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=x/rx,v=(y-cy)/ry,w=z/rx,l=hypot(u,v,w);const q=mix(.4,1,ss(.15,.85,l))*mix(.72,1.08,(v+1)/2);c[i*3]=c[i*3+1]=c[i*3+2]=q;v3.set(u,v*.8+.35,w).normalize();const N=new T.Vector3(n.getX(i),n.getY(i),n.getZ(i));if(N.dot(v3)<0)N.negate();N.lerp(v3,.72).normalize();n.setXYZ(i,N.x,N.y,N.z)}gh.setAttribute('color',new T.BufferAttribute(c,3))}
 const cb=BR[E.cz];{const u=gt.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*(E.h>8?2:1),gt.attributes.position.getY(i)*.7)}
 const mh=new T.MeshLambertMaterial({map:hojaF[E.hoja],alphaTest:.38,side:T.DoubleSide,vertexColors:true,color:new T.Color(E.tinte).multiplyScalar(.98)});mh.onBeforeCompile=s=>{s.uniforms.uV=viento;s.uniforms.uSo=U.uSol;s.uniforms.uSc=U.uSolC;s.uniforms.uAmb=uAmb;s.vertexShader='uniform float uV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vMec);s.fragmentShader='uniform vec3 uSo,uSc,uAmb;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uAmb+diffuseColor.rgb*vec3(1.1,1.15,.5)*uSc*(.03+.22*pow(max(dot(normalize(-vViewPosition),normalize((viewMatrix*vec4(uSo,0.)).xyz)),0.),3.));')};
 /* retrato para la distancia */
 const B=new T.Box3().setFromBufferAttribute(gh.attributes.position).union(new T.Box3().setFromBufferAttribute(gt.attributes.position)),rw=max(B.max.x,-B.min.x,B.max.z,-B.min.z)*1.02,hh=B.max.y*1.02,S=E.h>3?512:256,rt=new T.WebGLRenderTarget(S,S,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4});
 const es=new T.Scene(),o1=new T.Mesh(gh,new T.MeshBasicMaterial({map:hojaF[E.hoja],alphaTest:.38,side:T.DoubleSide,vertexColors:true,color:mh.color})),o2=new T.Mesh(gt,new T.MeshBasicMaterial({map:cor[E.cz].map,color:0x8a8a8a}));es.add(o1,o2);const oc2=new T.OrthographicCamera(-rw,rw,hh,0,-40,40);oc2.position.set(0,0,10);ren.setRenderTarget(rt);ren.setClearColor(0,0);ren.clear();ren.render(es,oc2);ren.setRenderTarget(null);ren.setClearColor(0,1);
 TIP[k]={...E,gt,gh,mh,rt:rt.texture,rw,hh,L:[],uR:{value:0}}}
const pon=(k,x,z,s,c,op=.5)=>{TIP[k].L.push([x,H(x,z)-.08,z,s,R()*7,c]);if(x>X0&&x<X1&&z>Z0&&z<Z1)sombraA(x,z,(k==='mat'?1.5:TIP[k].rw*.95)*s,op)};
const verdes=[0xdde6d2,0xc9d6b6,0xb9c9a4,0xd8d9b4,0xc0cdb4,0xaabb95],lib2=(x,z,m=1)=>polyd(x,z,CO)>8.6+m&&hypot(x-MU[0][0],z-MU[0][1])>13&&calleD(x,z)[0]>m&&costa(x,z)[0]>6&&!choques.some(c=>{const u=(x-c.x)*c.c-(z-c.z)*c.s,v=(x-c.x)*c.s+(z-c.z)*c.c;return abs(u)<c.hw+m&&abs(v)<c.hd+m});
const canchas=(x,z)=>{const[u,v]=loc(EST,x,z);return abs(u)<58&&abs(v)<36||hypot(x-188,z+160)<19};
const enIgl=(x,z)=>x>-38&&x<-12&&z>-14&&z<16;
for(let i=0;i<6;i++){const c=P(552,452),a=i;pon('mat',c[0]+cos(a)*.9,c[1]+sin(a)*.9,.5,i&1?0xffb8d4:0xdde6d2,.1);const l=TIP.mat.L;l[l.length-1][1]+=.6}
pon('cip',...P(486.4,546.5),1,0xffffff,.75); /* el ciprés ovalado junto a la iglesia */
sd=40009;for(const q of['596,414','520,455','560,425','512,478','572,470','640,425','527,395'])pon(R()<.5?'coi':'arr',...PP(q)[0],rr(.6,.9),pick(verdes));
pon('ala',...P(514,517),.8,0xffffff);pon('pin',...P(528,513),.75,0xffffff);pon('pin',...P(540,520),.95,0xffffff);pon('coi',...P(532,548),1,0xffffff);pon('arr',...P(520,548),1,0xffffff);
const BOS=[PP('65,440 180,432 270,490 292,535 250,552 120,500'),PP('640,-20 940,-20 905,130 880,185 790,130 690,90'),PP('1170,-40 1290,-40 1300,210 1210,290 1165,200'),PP('90,-100 330,-100 360,200 330,330 60,420 0,300')];
for(const b of BOS){const xs=b.map(p=>p[0]),zs=b.map(p=>p[1]),A=(max(...xs)-min(...xs))*(max(...zs)-min(...zs));for(let i=0;i<A/80;i++){const x=rr(min(...xs),max(...xs)),z=rr(min(...zs),max(...zs));if(dentro(x,z,b)&&lib2(x,z,3)&&!canchas(x,z)){const t=R();pon(t<.68?'coi':t<.88?'arr':'pin',x,z,rr(.85,1.6),pick(verdes))}}}
for(let i=0,n=0;i<4000&&n<430;i++){sd=50021+i*104729%1000003;const x=rr(-250,770),z=rr(-480,95);if(lib2(x,z,2.4)&&!canchas(x,z)&&!enIgl(x,z)&&!dentro(x,z,PLAZA)&&!VED.slice(2).some(v=>dentro(x,z,v))){const q=satL(x,z),os=q[1]<.33;if(!os&&R()>.28)continue;n++;const t=R();pon(t<.5?'coi':t<.8?'arr':t<.93?'pin':'ala',x,z,rr(.5,1.15),pick(verdes))}}
sd=60013;for(let i=0,n=0;i<9000&&n<(movil?900:1400);i++){const x=rr(-240,560),z=rr(-340,110),d=costa(x,z)[0],[rd]=calleD(x,z);if(rd<1.2||d<1.8||canchas(x,z)||enIgl(x,z)||dentro(x,z,PLAZA)||polyd(x,z,CO)<7.7)continue;const or=d<8;if(!or&&(rd>26||!choques.some(c=>c.hw>2&&hypot(c.x-x,c.z-z)<c.r+2.5)))continue;if(!or&&!lib2(x,z,.35))continue;n++;const fl=!or&&R()<.2;pon('mat',x,z,rr(.45,1.15),fl?pick([0xe8c8ff,0xffb8d4,0xc4ccff,0xfff0b0]):pick(verdes),.45)}
SUELO.ao.value.needsUpdate=true;
for(const k of['coi','arr','ala','pin','cip'])for(const[x,y,z,s]of TIP[k].L){if(x<X0||x>X1||z<Z0||z>Z1)continue;choques.push({x,z,c:1,s:0,hw:.24*s+.06,hd:.24*s+.06,r:.5,t:y+(k==='arr'?2:4)*s,k:'arbol'})}
/* bosque de las laderas donde la imagen satelital es oscura */
const LL=[];for(let i=0;i<60000&&LL.length<(movil?6000:16000);i++){const a=R()*2*PI,q=mix(260,3600,Math.pow(R(),1.3)),x=cos(a)*q+120,z=sin(a)*q-60;if(x>X0+10&&x<X1-10&&z>Z0+10&&z<Z1-10)continue;const y=H(x,z);if(y<2.5)continue;const c=satL(x,z);if(c[1]>.34&&R()>.06)continue;LL.push([x,y-.6,z,rr(.9,1.9),0,0xffffff])}
const impG=()=>{const g=new T.PlaneGeometry(2,1);g.translate(0,.5,0);return g};
const impM=(t,uR,sat)=>{const m=new T.MeshLambertMaterial({map:t.rt,alphaTest:.34});m.customProgramCacheKey=()=>'imp'+t.rw.toFixed(3)+t.hh.toFixed(3)+!!sat;m.onBeforeCompile=s=>{s.uniforms.uR=uR;s.uniforms.uAmb=uAmb;s.fragmentShader='uniform vec3 uAmb;\n'+s.fragmentShader.replace('#include <map_fragment>',sat?'vec4 tx=texture2D(map,vMapUv);tx.rgb/=max(tx.a,.02);diffuseColor=vec4(vec3(clamp(tx.g/.042,.4,1.75)),tx.a);':'vec4 tx=texture2D(map,vMapUv);tx.rgb/=max(tx.a,.02);diffuseColor*=tx;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uAmb;');s.uniforms.uCm=uCm;s.vertexShader='uniform float uR;uniform vec3 uCm;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 ip=instanceMatrix[3].xyz;float ie=length(instanceMatrix[1].xyz);vec2 dd=uCm.xz-ip.xz;float dl=length(dd);dd/=max(dl,.01);vec3 objectNormal=normalize(vec3(dd.x*.55+position.x*dd.y*.7,.75,dd.y*.55-position.x*dd.x*.7));')
   .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalMatrix*objectNormal;').replace('#include <begin_vertex>',`float oc=step(uR,dl);vec3 pl=vec3(dd.y*position.x,0.,-dd.x*position.x)*${t.rw.toFixed(3)}*ie;float gi=step(.5,fract(ip.x*3.7+ip.z))*2.-1.;pl.xz*=gi;pl.y=position.y*${t.hh.toFixed(3)}*ie;vec3 transformed=(ip+pl)*oc;`)
   .replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(transformed,1.);if(oc<.5)mvPosition=vec4(0.,0.,10.,1.);gl_Position=projectionMatrix*mvPosition;')
   .replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(transformed,1.);')};return m};
{const q=new T.Object3D(),cc=new T.Color();const llena=(m,L,i,e)=>{const[x,y,z,s,a,c]=L;q.position.set(x,y,z);q.rotation.set(0,a,0);q.scale.setScalar(s);q.updateMatrix();m.setMatrixAt(i,q.matrix);e&&m.setColorAt(i,cc.set(c))};
 for(const k in TIP){const t=TIP[k];t.q=llena;t.far=new T.InstancedMesh(impG(),impM(t,t.uR),t.L.length);t.L.forEach((l,i)=>llena(t.far,l,i,1));t.far.frustumCulled=false;t.far.receiveShadow=false;esc.add(t.far);t.n=min(t.n,t.L.length);
  t.nh=new T.InstancedMesh(t.gh,t.mh,t.n);t.nt=new T.InstancedMesh(t.gt,cor[t.cz],t.n);for(const m of[t.nh,t.nt]){m.frustumCulled=false;m.castShadow=!(k==='mat'&&movil);m.receiveShadow=m===t.nt;esc.add(m)}t.nh.setColorAt(0,cc.set(0xffffff))}
 const c=TIP.coi,f=new T.InstancedMesh(impG(),impM(c,{value:0},1),LL.length);LL.forEach((l,i)=>{llena(f,l,i);const q=satL(l[0],l[2]);cc.setRGB(q[0]*1.05,q[1],q[2]*.72,T.SRGBColorSpace).multiplyScalar(rr(.8,1.3));cc.r+=.006;cc.g+=.009;cc.b+=.003;f.setColorAt(i,cc)});f.frustumCulled=false;esc.add(f)}
function cercanos(x,z,aire){for(const k in TIP){const t=TIP[k];if(aire){t.uR.value=0;t.nh.count=t.nt.count=0;continue}const o=t.L.map((l,i)=>[(l[0]-x)**2+(l[2]-z)**2,i]).sort((a,b)=>a[0]-b[0]);const n=t.n,tope=k==='mat'?26:70;let m=0;while(m<n&&o[m][0]<tope*tope)m++;t.uR.value=m<t.L.length?sqrt(o[min(m,t.L.length-1)][0])-.01:1e6;for(let i=0;i<m;i++){t.q(t.nh,t.L[o[i][1]],i,1);t.q(t.nt,t.L[o[i][1]],i)}t.nh.count=t.nt.count=m;t.nh.instanceMatrix.needsUpdate=t.nt.instanceMatrix.needsUpdate=true;t.nh.instanceColor.needsUpdate=true}ren.shadowMap.needsUpdate=true}
/* helechos y nalcas */
{const tH=new T.CanvasTexture(lienzo(256,(g,s)=>{g.translate(s/2,s);g.strokeStyle='#5d7a2c';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,-s*.98);g.stroke();for(let i=0;i<30;i++){const y=-s*(.05+.92*i/30),l=s*.45*sin(PI*(.12+.86*(1-i/30)))*(.5+.5*(1-i/30)+.2);for(const e of[-1,1]){g.save();g.translate(0,y);g.rotate(e*1.15);const n=11;for(let j=0;j<n;j++){const v=.75+.35*R();g.fillStyle=`rgb(${118*v|0},${158*v|0},${52*v|0})`;g.beginPath();g.ellipse((j&1?1:-1)*3,-l*(j+.6)/n,4.3*(1-j/n*.7),6.4*(1-j/n*.5),e*.5,0,7);g.fill()}g.restore()}}}));
 const tN=new T.CanvasTexture(lienzo(256,(g,s)=>{g.translate(s/2,s*.56);const n=90;g.beginPath();for(let i=0;i<=n;i++){const a=-PI/2+.22+i/n*(2*PI-.44)+PI,r=s*.42*(.8+.17*abs(sin(i/n*PI*7))+.05*sin(i*2.1));g.lineTo(cos(a+PI/2*0)*r,sin(a)*r)}g.lineTo(0,0);g.closePath();const q=g.createRadialGradient(0,0,8,0,0,s*.46);q.addColorStop(0,'#8fa657');q.addColorStop(.7,'#56763a');q.addColorStop(1,'#48652f');g.fillStyle=q;g.fill();g.lineWidth=2.6;g.strokeStyle='rgba(190,205,130,.75)';for(let i=0;i<7;i++){const a=PI/2+.5+i*(2*PI-1)/6;g.beginPath();g.moveTo(0,0);g.lineTo(cos(a)*s*.38,sin(a)*s*.38);g.stroke();for(const e of[-.35,.35]){g.lineWidth=1.3;g.beginPath();g.moveTo(cos(a)*s*.17,sin(a)*s*.17);g.lineTo(cos(a+e)*s*.34,sin(a+e)*s*.34);g.stroke()}g.lineWidth=2.6}}));
 for(const t of[tH,tN]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 const ma=t=>{const m=new T.MeshLambertMaterial({map:t,alphaTest:.45,side:T.DoubleSide});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};
 const tira=(L,n=5)=>{const p=[],no=[],u=[],ix=[];for(const[a,l,w,al,ca]of L){const o=p.length/3;for(let i=0;i<=n;i++){const t=i/n,r=l*(.15*t+.85*t*t*.6+.4*t),y=al*sin(t*PI*.62)-ca*t*t;for(const e of[-1,1]){const W=w*e/2;p.push(cos(a)*r-sin(a)*W,y,sin(a)*r+cos(a)*W);no.push(cos(a)*.35,.9,sin(a)*.35);u.push((e+1)/2,t)}if(i<n){const q=o+i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
 const hel=tira(Array.from({length:9},(_,i)=>[i*.7+R()*.3,rr(.75,1),.34,rr(.5,.75),.25]));
 const nal=(()=>{const p=[],no=[],u=[],ix=[];for(let i=0;i<6;i++){const a=i*1.05+R()*.4,d=rr(.35,.75),y=rr(.7,1.25),w=rr(.55,.8),ti=.5;const o=p.length/3;const C=[cos(a)*d,y,sin(a)*d];p.push(...C);no.push(0,1,0);u.push(.5,.44);for(let j=0;j<=12;j++){const b=j/12*2*PI,X=cos(b)*w,Y=sin(b)*w;p.push(C[0]+X*cos(a)*.92-Y*sin(a),C[1]-X*ti+.16,C[2]+X*sin(a)*.92+Y*cos(a));no.push(cos(a)*.4,.9,sin(a)*.4);u.push(.5+sin(b)*.49,.44+cos(b)*.49);if(j)ix.push(o,o+j,o+j+1)}const q=p.length/3;for(const[x,yy,z]of[[0,0,0],C])for(const e of[-.025,.025]){p.push(x-sin(a)*e,yy,z+cos(a)*e);no.push(cos(a),.3,sin(a));u.push(.5,.5)}ix.push(q,q+1,q+2,q+1,q+3,q+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g})();
 const o=new T.Object3D(),cc=new T.Color();for(const[g,t,n,f]of[[hel,tH,520,0],[nal,tN,150,1]]){const P0=[];for(let i=0;i<14000&&P0.length<n;i++){const x=rr(-330,330),z=rr(-300,110),[rd]=calleD(x,z),d=costa(x,z)[0];if(rd<.7||rd>14||d<3.2||polyd(x,z,CO)<7.8||enIgl(x,z)||canchas(x,z)||dentro(x,z,PLAZA)||!lib2(x,z,.3)&&d>6)continue;if(f&&d>26&&R()>.25)continue;if(fbm(x/14,z/14)<.46)continue;P0.push([x,z])}const m=new T.InstancedMesh(g,ma(t),P0.length);P0.forEach(([x,z],i)=>{o.position.set(x,H(x,z)-.03,z);o.rotation.set(rr(-.1,.1),R()*7,0);o.scale.setScalar(rr(.7,1.35));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,cc.setHSL(rr(.19,.28),rr(.1,.3),rr(.5,.75)).multiplyScalar(1.05))});m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;esc.add(m)}}
/* pasto hoja por hoja alrededor de quien camina */
let pastoM;{const LG=movil?30:42,N=movil?11000:34000,p=[],no=[],c=[],ix=[];for(let b=0;b<5;b++){const a=R()*7,x=rr(-.09,.09),z=rr(-.09,.09),h=rr(.13,.3),w=rr(.008,.014),l=rr(.03,.12),o=p.length/3,dx=cos(a),dz=sin(a);for(const[t,k]of[[0,1],[.55,.75]])for(const e of[-1,1]){p.push(x-dz*w*e*k+dx*l*t*t,h*t,z+dx*w*e*k+dz*l*t*t);no.push(dx*.25,.95,dz*.25);c.push(.42+.5*t,.42+.5*t,.42+.5*t)}p.push(x+dx*l,h,z+dz*l);no.push(dx*.25,.95,dz*.25);c.push(1.15,1.15,1.1);ix.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);const d=new Float32Array(N*4);for(let i=0;i<N;i++){d[i*4]=R()*LG;d[i*4+1]=R()*LG;d[i*4+2]=R()*6.28;d[i*4+3]=R()}g.setAttribute('aD',new T.InstancedBufferAttribute(d,4));g.instanceCount=N;
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uV:viento,uCm,uHt:SUELO.ht,uMk:SUELO.mk});s.vertexShader='attribute vec4 aD;uniform vec3 uCm;uniform float uV;uniform sampler2D uHt,uMk;varying float vK;'+RUI+`float alt(vec2 w){vec2 q=(w-vec2(${X0}.,${Z0}.))/${DG};vec2 i=floor(q),f=q-i;ivec2 o=ivec2(i);float a=texelFetch(uHt,o,0).r,b=texelFetch(uHt,o+ivec2(1,0),0).r,c=texelFetch(uHt,o+ivec2(0,1),0).r,d=texelFetch(uHt,o+ivec2(1,1),0).r;return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}\n`+s.vertexShader.replace('#include <begin_vertex>',`vec2 w=aD.xy+${LG}.*floor((uCm.xz-aD.xy)/${LG}.+.5);float ds=length(w-uCm.xz)/${(LG/2).toFixed(1)};vec2 uvm=(w-vec2(${X0}.,${Z0}.))/vec2(1240.,780.);float mk=texture2D(uMk,uvm).r;float n=rf(vec3(w*.16,2.));float e=step(.16,mk)*(mk<.6?.38:mix(.55,1.75,n*n*1.3))*(.65+.7*aD.w)*smoothstep(1.,.72,ds);if(mk>.6&&mk<.98)e*=.5;
   float cs=cos(aD.z),sn=sin(aD.z);vec3 b=position*vec3(1.25,1.,1.25);b.xz=mat2(cs,sn,-sn,cs)*b.xz;b.y*=e;b.xz*=.5+.6*e;float vi=(sin(uV*1.7+w.x*.35+w.y*.22)+.5*sin(uV*3.9+w.x*1.1))*.05*b.y*3.;b.x+=vi;b.z+=vi*.5;vec3 transformed=vec3(w.x+b.x,alt(w)+b.y-.015,w.y+b.z);if(e<.02)transformed.y-=50.;vK=rf(vec3(w*.11,1.))+.3*aD.w;`);
   s.fragmentShader='varying float vK;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.145,.21,.068),vec3(.30,.295,.14),smoothstep(.5,1.05,vK));').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 pastoM=new T.Mesh(g,m);pastoM.frustumCulled=false;pastoM.receiveShadow=true;esc.add(pastoM)}
/* boyas de cultivo de choritos en la bahía */
{const g=new T.SphereGeometry(.42,8,6),m=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.6}),420),o=new T.Object3D(),cc=new T.Color();let i=0;for(let f=0;f<6;f++)for(let k=0;k<70;k++){o.position.set(330+k*4.6+rr(-.5,.5),.1,330+f*26+rr(-.8,.8)+k*.5);o.scale.setScalar(rr(.8,1.15));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i++,cc.set(k%23===0?0xe2662c:0xe9e9e4))}m.frustumCulled=false;esc.add(m)}
/* gaviotas */const gav=[];for(let i=0;i<9;i++){const g=new T.Group(),m=new T.MeshStandardMaterial({color:0xf3f3ef,side:T.DoubleSide}),m2=new T.MeshStandardMaterial({color:0x9ea4a8,side:T.DoubleSide});const b=new T.Mesh(new T.SphereGeometry(.13,8,6),m);b.scale.z=2.6;g.add(b);for(const s of[-1,1]){const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute([0,0,.18,0,0,-.16,s*.7,.06,-.08,s*.66,.06,.1],3));w.setIndex([0,1,2,0,2,3]);w.computeVertexNormals();const e=new T.Mesh(w,m2);e.userData.s=s;g.add(e)}g.userData={r:rr(14,55),c:P(rr(290,520),rr(610,680)),y:rr(8,24),v:rr(.16,.32)*(R()<.5?-1:1),f:R()*6};gav.push(g);esc.add(g)}
/* volcar lotes */
for(const L of lotes.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(L.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.u,2));g.setAttribute('color',new T.Float32BufferAttribute(L.c,3));g.setIndex(L.i);const m=new T.Mesh(g,TEX[L.k]);m.castShadow=!['asf','rip'].includes(L.k);m.receiveShadow=true;esc.add(m)}lotes.clear();
/* lluvia: gotas fijas en el mundo alrededor de la cámara */let lluvia;{const n=movil?2600:5200,p=[],b=[];for(let i=0;i<n;i++){const x=rr(0,26),y=rr(0,15),z=rr(0,26);p.push(x,0,z,x+.05,-.46,z+.02);b.push(y,y)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('by',new T.Float32BufferAttribute(b,1));
 const m=new T.LineBasicMaterial({color:0xc9d6de,transparent:true,opacity:.24,fog:false,depthWrite:false});m.onBeforeCompile=s=>{s.uniforms.uV=viento;s.uniforms.uCm=uCm;s.vertexShader='attribute float by;uniform float uV;uniform vec3 uCm;\n'+s.vertexShader.replace('#include <begin_vertex>',`float vl=8.5+fract(by*7.3)*2.;vec3 ba=vec3(position.x,mod(by-uV*vl-uCm.y,15.)-6.5,position.z);vec2 c0=position.xz-vec2(.05,.02)*step(position.y,-.1);vec2 q=mod(c0-uCm.xz,26.)-13.;vec3 transformed=vec3(uCm.x+q.x,uCm.y+ba.y+position.y,uCm.z+q.y)+vec3(.05,0.,.02)*step(position.y,-.1);`)};
 lluvia=new T.LineSegments(g,m);lluvia.frustumCulled=false;lluvia.visible=false;esc.add(lluvia)}

/* ───── Momento del día ───── */
await paso('Encendiendo el cielo…',95);
/* charcos de luz bajo faroles y postes: multiplican lo que hay debajo, como luz de verdad */
const charcos=(()=>{const t=new T.CanvasTexture(lienzo(128,(g,s)=>{const q=g.createRadialGradient(64,64,0,64,64,63);for(let i=0;i<=12;i++){const k=i/12;q.addColorStop(k,gris(255*Math.pow(1-k,2.1)))}g.fillStyle=q;g.fillRect(0,0,s,s)})),m=new T.InstancedMesh(new T.PlaneGeometry(1,1,1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:t,color:new T.Color(13,8.6,4.2),transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),LUM.length),o=new T.Object3D(),n=new T.Vector3(),up=new T.Vector3(0,1,0);
 LUM.forEach(([x,y,z],i)=>{const e=2.5;n.set(H(x-e,z)-H(x+e,z),2*e,H(x,z-e)-H(x,z+e)).normalize();o.quaternion.setFromUnitVectors(up,n);o.position.set(x,H(x,z)+.24,z);o.scale.setScalar(y-H(x,z)>6.5?19:13);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;m.renderOrder=2;m.visible=false;esc.add(m);return m})();
const MOM={ama:{t:'Amanecer',s:[.86,.25,-.36],cs:0xffcfa2,is:3.2,hor:0xf2cdb2,cen:0x4f7fb5,nub:.47,nc:0xffe0cc,nie:0xc4b8b8,den:.00006,hi:.42,ex:1.12,ag:0x1b4a56,gc:0xb4c4de,am:[.34,.33,.36],hz:.0042,key:.2,hu:[.8,.64,.55]},
 dia:{t:'Día',s:[-.62,.66,-.42],cs:0xfff0dc,is:3.9,hor:0xa6c8e0,cen:0x1f5ca8,nub:.5,nc:0xffffff,nie:0x8fb2d2,den:.0000175,hi:.75,ex:1.0,ag:0x0f4a55,gc:0xbcd9f2,hz:.0007,key:.25,hu:[.95,.92,.88]},
 tar:{t:'Atardecer',s:[-.93,.24,-.2],cs:0xffbd8c,is:3.5,hor:0xe9bb9c,cen:0x35588f,nub:.53,nc:0xffd9c0,nie:0xb9a3a2,den:.000024,hi:.3,ex:1.05,ag:0x123f4c,gc:0xa9b6da,am:[.34,.27,.27],hz:.0026,key:.2,hu:[.78,.52,.4]},
 llu:{t:'Llovizna',s:[-.3,.9,-.3],cs:0xdfe8ee,is:.75,hor:0xb3bfc6,cen:0x8b9ba6,nub:1.02,nc:0xb6c0c6,nie:0xa9b6bd,den:.0011,hi:.85,ex:1.28,ag:0x27474c,gc:0xc9d5dc,vis:.8,moj:1,am:[.5,.54,.55],hz:.002,key:.2,hu:[.62,.66,.69]},
 nib:{t:'Niebla',s:[-.5,.5,-.45],cs:0xf3ead9,is:1.05,hor:0xb9c2c5,cen:0xa3b0b7,nub:1.0,nc:0xc3cacc,nie:0xb4bec2,den:.0085,hi:.9,ex:1.25,ag:0x3a5458,gc:0xcfd8db,vis:.55,moj:.5,am:[.5,.54,.55],hz:.004,key:.2,hu:[.62,.66,.69]},
 noc:{t:'Noche',s:[-.45,.62,-.5],cs:0xa9bddf,is:1.4,hor:0x2e2f39,cen:0x10121b,nub:.5,nc:0x343c4e,nie:0x20232d,den:.0004,hi:.42,ex:1.85,ag:0x050b11,gc:0x8fa3c8,am:[.1,.12,.16],hz:.0012,key:.03,hu:[.1,.12,.17],vis:.6,noc:1}};
const pm=new T.PMREMGenerator(ren),cuboT=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cubo=new T.CubeCamera(2,62000,cuboT);cubo.position.set(-20,26,120);cubo.layers.set(1);cubo.children.forEach(c=>c.layers.set(1));let env,momento;
function pone(k){momento=k;const m=MOM[k];U.uSol.value.set(...m.s).normalize();U.uSolC.value.set(m.cs).multiplyScalar(m.is/3.2);U.uHor.value.set(m.hor);U.uCen.value.set(m.cen);U.uNub.value=m.nub;U.uNubC.value.set(m.nc).multiplyScalar(k==='dia'?1.15:1);U.uNie.value.set(m.nie);U.uDen.value=m.den;U.uAg.value.set(m.ag);esc.fog.color.set(m.nie);esc.fog.density=m.den;
  sol.color.set(m.cs);sol.intensity=m.is;hemi.intensity=m.hi;hemi.color.set(m.gc);ren.toneMappingExposure=m.ex*1.15;lluvia.visible=k==='llu';uAmb.value.setRGB(...(m.am||[.34,.4,.42]));U.uNoc.value=uNocV.value=m.noc?1:0;charcos.visible=!!m.noc;{const w=m.moj||0;TEX.hor.roughness=.9-.5*w;TEX.asf.roughness=.9-.62*w;TEX.rip.roughness=.9-.35*w;TEX.tec.roughness=.9-.4*w;TEX.zin.roughness=.52-.25*w;TEX.hor.color.setScalar(1.2*(1-.38*w));TEX.asf.color.setScalar(1.5*(1-.42*w));TEX.rip.color.setScalar(1.15*(1-.3*w));matT.color.setScalar(1-.22*w)}
  cieloM.position.set(0,0,0);const v=[agua.visible,esc.environment];esc.environment=null;cubo.update(ren,esc);U.uEnv.value=cuboT.texture;const n=pm.fromCubemap(cuboT.texture);env?.dispose();env=n;esc.environment=n.texture;
  sombra.x=1e9}
const sombra={x:1e9,z:0,r:0},cerc={x:1e9,z:0,a:false};


const alt=(x,z)=>{const u=(x-X0)/DG,v=(z-Z0)/DG;if(u<0||v<0||u>=nx||v>=nz)return dem(x,z);const i=u|0,j=v|0,f=u-i,g=v-j,o=j*(nx+1)+i,a=HT[o],b=HT[o+1],c=HT[o+nx+1],d=HT[o+nx+2];return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)};
const suelo=(x,z)=>{const m=mueY(x,z);if(m!=null)return m;let y=H(x,z);const[rd,c]=calleD(x,z);if(rd<0)y+=.06;else if(c.v&&rd<1.7||c===CALLES[2]&&rd<3.4)y+=.16;return y};
const clima=()=>({k:momento,vis:1,moj:0,...MOM[momento]});
export {MOM,clima,ren,esc,cam,H,alt,suelo,calleD,costa,mueY,choques,CALLES,P,PP,ESTE,PLAZA,BOS,MU,TIP,U,uCm,viento,sol,pone,cercanos,sombra,cerc,pastoM,botes,gav,bandera,lluvia,LUM,charcos,cieloM,TEX,movil,paso,jard,X0,X1,Z0,Z1,foto,dentro,polyd,env,hs};
