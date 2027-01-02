/* Autos: mallas propias esculpidas (autos.bin), dibujadas por instancias. La pintura, el polvo, los focos y la nieve van en el sombreador. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
/* medidas en metros: W medio ancho, L medio largo, ca/ct cabina (adelante y atrás), t techo, cap alto del capó, ya/yb ejes, R rueda, as asiento, vo volante */
export const MODA={
 camioneta:{n:'Camioneta',W:.93,L:2.62,cap:1.16,t:1.82,c0:-.8,c1:1.05,ya:1.6,yb:-1.58,R:.39,an:.77,as:[.37,.72,.17],vo:[.37,1.13,.84],vm:31,ac:7.2,gi:.56,ti:.95,ra:1.15,pl:4},
 cuatro:{n:'4x4',W:.93,L:2.32,cap:1.12,t:1.76,c0:-2.1,c1:.9,ya:1.39,yb:-1.33,R:.37,an:.77,as:[.37,.66,.09],vo:[.37,1.09,.68],vm:30,ac:7.4,gi:.58,ti:1,ra:1.1,pl:4},
 citycar:{n:'Auto',W:.86,L:1.98,cap:.95,t:1.5,c0:-1.8,c1:.8,ya:1.26,yb:-1.24,R:.31,an:.735,as:[.34,.48,-.01],vo:[.34,.92,.6],vm:34,ac:7.8,gi:.62,ti:1.1,ra:.7,pl:4},
 furgon:{n:'Furgón',W:.95,L:2.38,cap:1.17,t:2.01,c0:-2.3,c1:1.4,ya:1.54,yb:-1.42,R:.35,an:.8,as:[.37,.76,.37],vo:[.37,1.13,1.26],vm:27,ac:5.6,gi:.52,ti:.9,ra:.75,pl:2}};
export const KA=Object.keys(MODA);
const GEO={};
export async function cargaA(url){
  const r=await fetch(url);if(!r.ok)throw Error('autos '+r.status);
  let b=await r.arrayBuffer();const c=new Uint8Array(b,0,2);if(c[0]===31&&c[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const l=new DataView(b).getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),b0=(4+l+3)&~3;
  for(const k in D)GEO[k]=D[k].map(([nv,ni,o])=>{o+=b0;const sig=n=>{const q=o;o+=(n+3)&~3;return q},p=new Int16Array(b,sig(nv*6),nv*3),n=new Int8Array(b,sig(nv*4),nv*4),c=new Uint8Array(b,sig(nv*4),nv*4);sig(nv*4);sig(nv*4);const i=new Uint16Array(b,sig(ni*2),ni);
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),A=new Float32Array(nv);for(let k=0;k<nv;k++){for(let j=0;j<3;j++){P[k*3+j]=p[k*3+j]/12000;N[k*3+j]=n[k*4+j]/127}A[k]=n[k*4+3]/127}
    const op=[],vi=[];for(let k=0;k<ni;k+=3)(c[i[k]*4+3]>=222?vi:op).push(i[k],i[k+1],i[k+2]);
    const mk=x=>{if(!x.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('ao',new T.BufferAttribute(A,1));g.setAttribute('ex',new T.BufferAttribute(c,4,true));g.setIndex(x);return g};return{op:mk(op),vi:mk(vi)}})}
const RUI=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/* aI: freno, focos, mugre, quemado */
const VERT=s=>s.replace('#include <common>','#include <common>\nattribute float ao;attribute vec4 ex,aI;varying vec3 vB,vNw;flat varying float vK;varying vec4 vE,vI;varying float vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;vE=ex;vK=ex.a;vO=ao;vI=aI;vNw=normal;\n#ifdef USE_INSTANCING\nvNw=mat3(instanceMatrix)*normal;\n#endif');
function matC(fino,uNev){const m=fino?new T.MeshPhysicalMaterial({roughness:.5,metalness:0,clearcoat:1,clearcoatRoughness:.06}):new T.MeshStandardMaterial({roughness:.5,metalness:0});m.customProgramCacheKey=()=>'auto'+(fino?1:0);m.onBeforeCompile=s=>{s.uniforms.uNev=uNev;s.vertexShader=VERT(s.vertexShader);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNev;varying vec3 vB,vNw;flat varying float vK;varying vec4 vE,vI;varying float vO;float rugo,meta,barniz;vec3 luzE;\n'+RUI)
  .replace('#include <color_fragment>',`{vec3 c=pow(vE.rgb,vec3(2.2));int k=int(vK*255./28.+.5);/* borde entre pintura y goma: el triángulo mezcla blanco con negro, se decide por el tono */if(k==1&&c.g>.16)k=0;rugo=.55;meta=0.;barniz=0.;luzE=vec3(0.);float g=n3(vB*4.),f=n3(vB*17.);
   if(k==0){
   #ifdef USE_COLOR
    c*=vColor;
   #endif
    rugo=.34;meta=.18;barniz=1.;}
   else if(k==1)rugo=.62;else if(k==2){rugo=.92;c*=.8+.4*f;}else if(k==3){rugo=.3;meta=.8;}
   else if(k==4){rugo=.12;meta=.35;barniz=1.;luzE=vec3(1.,.9,.72)*c*vI.y*7.;}
   else if(k==5){rugo=.16;barniz=1.;luzE=c*(vI.y*.9+vI.x*6.)*step(c.g*6.,c.r);}
   else if(k==6)rugo=.9;
   else if(k==7){vec2 p=c.xy*2.-1.;rugo=.4;float m=0.;if(c.z<.5){vec2 q=vec2((p.x*.5+.5)*7.4-.7,p.y*.95+.5);float i=floor(q.x);if(i>=0.&&i<6.&&q.y>0.&&q.y<1.){vec2 z=vec2((fract(q.x)-.14)/.72,q.y);if(z.x>0.&&z.x<1.){vec2 w=floor(z*vec2(3.,5.));m=step(.42,h3(vec3(w,i*3.+7.)));if(w.x==0.||w.y==0.&&mod(i,2.)<1.)m=1.;}}}c=mix(vec3(.8,.8,.77),vec3(.02),m);if(max(abs(p.x),abs(p.y)*.9)>.93&&c.z>=0.)c*=.25;}
   /* polvo y barro: más abajo y detrás de las ruedas */
   float al=1.-smoothstep(.25,.95,vB.y+.22*(g-.5)),mu=vI.z*(k==6?0.:clamp(al*(.35+.75*f*g*2.)+.1*g,0.,1.));
   c=mix(c,vec3(.17,.125,.082),mu*.82);rugo=mix(rugo,.95,mu);meta*=1.-mu;barniz*=1.-mu;
   float q=vI.w;if(q>0.){float o=smoothstep(.35,.7,n3(vB*6.+9.));c=mix(c,mix(vec3(.012),vec3(.11,.045,.02),o*.6),q);rugo=mix(rugo,.95,q);meta*=1.-q;barniz*=1.-q;luzE*=1.-q;}
   float ni=uNev*smoothstep(.55,.8,normalize(vNw).y+.15*(g-.5))*step(.5,vB.y)*(k==6||k==2?0.:1.);c=mix(c,vec3(.82,.86,.9),ni);rugo=mix(rugo,.9,ni);meta*=1.-ni;barniz*=1.-ni;
   diffuseColor.rgb=c*mix(.35,1.,vO);}`)
  .replace('#include <roughnessmap_fragment>','/* bordes finos: menos brillo para que no titile */float dn=length(fwidth(normalize(vNormal)));rugo=max(rugo,min(.92,dn*1.7));barniz*=1.-smoothstep(.1,.42,dn);float roughnessFactor=rugo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=meta;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=luzE;')
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=barniz;\n#endif')
  .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(.15,1.,vO);')};return m}
function matV(uNev){const m=new T.MeshStandardMaterial({color:0x0b1113,roughness:.05,metalness:.1,transparent:true,opacity:.42,depthWrite:false,envMapIntensity:1.5});m.customProgramCacheKey=()=>'autoV';m.onBeforeCompile=s=>{s.uniforms.uNev=uNev;s.vertexShader=VERT(s.vertexShader);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec4 vI;').replace('#include <color_fragment>','if(vI.w>.5)discard;').replace('#include <opaque_fragment>',`float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);diffuseColor.a=mix(diffuseColor.a+.12*vI.z,1.,fr*.75);\n#include <opaque_fragment>`)};return m}
/* matriz de la carrocería (su: rebote, pd y rd: cabeceo y balanceo de la suspensión) */
const _e=new T.Euler(0,0,0,'YXZ'),_q=new T.Quaternion(),_v=new T.Vector3(),_u=new T.Vector3(1,1,1);
export const matriz=(c,M)=>M.compose(_v.set(c.x,c.y+c.su,c.z),_q.setFromEuler(_e.set(-c.ps-c.pd,c.a,-c.rs-c.rd)),_u);
/* dibujo: una instancia por auto y cuatro por sus ruedas, con dos niveles de detalle */
export class Flota{
  constructor(esc,L,movil,uNev){this.L=L;this.movil=movil;const mc=matC(!movil,uNev),mv=matV(uNev);this.gr=[];
   const som=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),d=g.createImageData(64,128);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const u=Math.max(0,Math.abs(i-31.5)/32-.52)/.48,v=Math.max(0,Math.abs(j-63.5)/64-.7)/.3,r=Math.min(1,Math.hypot(u,v)),k=1-r;d.data[(j*64+i)*4+3]=255*.74*k*k*(3-2*k)}g.putImageData(d,0,0);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})})(),L.length);som.frustumCulled=false;som.count=0;som.renderOrder=1;esc.add(som);this.som=som;
   for(const k of KA){const n=L.filter(a=>a.k===k).length;if(!n||!GEO[k])continue;const g={k,n,m:[]};for(const l of[0,1]){const q=(geo,mat,n,sb)=>{if(!geo)return null;const aI=new T.InstancedBufferAttribute(new Float32Array(n*4),4),G=geo.clone();G.setAttribute('aI',aI);const m=new T.InstancedMesh(G,mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);if(mat===mc)m.setColorAt(0,new T.Color(1,1,1));m.castShadow=sb&&!movil;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.aI=aI;esc.add(m);return m};
     g.m.push({c:q(GEO[k][l].op,mc,n,1),v:q(GEO[k][l].vi,mv,n,0),r:q(GEO['r'+k][l].op,mc,n*4,1)})}this.gr.push(g)}
   this.a=new T.Matrix4();this.b=new T.Matrix4();this.e=new T.Euler(0,0,0,'YXZ');this.q=new T.Quaternion();this.v=new T.Vector3();this.u=new T.Vector3(1,1,1);this.s=new T.Sphere()}
  pinta(cam,fr,dentro){const{a:A,b:B,e,q,v,u}=this,dl=this.movil?16:34,lim=this.movil?150:320;let ns=0;
   for(const g of this.gr){const N=[0,0];for(const c of this.L){if(c.k!==g.k)continue;const M=MODA[c.k],d=Math.hypot(c.x-cam.x,c.z-cam.z);if(d>lim)continue;this.s.center.set(c.x,c.y+.8,c.z);this.s.radius=d<60&&!this.movil?9:3.2;if(!fr.intersectsSphere(this.s))continue;
     const l=d>dl?1:0,m=g.m[l],i=N[l]++;
     if(d<90){B.compose(v.set(c.x+(c.nx||0)*.05,c.y+.035,c.z+(c.nz||0)*.05),q.setFromEuler(e.set(-c.ps,c.a,-c.rs)),this.u.set(M.W*2.5,1,M.L*2.24));this.som.setMatrixAt(ns++,B);u.set(1,1,1)}
     matriz(c,A);m.c.setMatrixAt(i,A);m.c.setColorAt(i,c.col);m.c.aI.setXYZW(i,c.fre?1:0,c.lz?1:0,c.mug,c.que);if(m.v){m.v.setMatrixAt(i,A);m.v.aI.setXYZW(i,0,0,c.mug,c.que)}
     A.compose(v.set(c.x,c.y,c.z),q.setFromEuler(e.set(-c.ps,c.a,-c.rs)),u);
     for(let w=0;w<4;w++){const s=w&1?-1:1,de=w<2;B.makeRotationFromEuler(e.set(s*c.gir,(de?c.dir:0)+(s>0?0:Math.PI),0)).setPosition(s*M.an,M.R-.01+(c.que?-.06:0),de?M.ya:M.yb);B.premultiply(A);m.r.setMatrixAt(i*4+w,B);m.r.aI.setXYZW(i*4+w,0,0,c.mug,c.que)}}
    g.m.forEach((m,l)=>{for(const[x,n]of[[m.c,N[l]],[m.v,N[l]],[m.r,N[l]*4]])if(x){x.count=n;x.visible=n>0;if(n){x.instanceMatrix.needsUpdate=x.aI.needsUpdate=true;if(x.instanceColor)x.instanceColor.needsUpdate=true}}})}
   this.som.count=ns;this.som.visible=ns>0;if(ns)this.som.instanceMatrix.needsUpdate=true}}
