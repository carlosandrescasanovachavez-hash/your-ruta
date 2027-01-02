/* Personajes originales: mallas propias amarradas al mismo esqueleto del soldado. Tela, camuflaje y cuero se dibujan en el sombreador. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
export const PERS={arriero:{n:'Arriero',d:'Baquiano de la cordillera'},caleuche:{n:'Caleuche',d:'Buzo táctico del estuario'},imbunche:{n:'Imbunche',d:'Guardián de la cueva'},camanchaca:{n:'Camanchaca',d:'Explorador de la neblina'},pincoya:{n:'Pincoya',d:'Rastreadora de la costa'},centinela:{n:'Centinela',d:'Armadura completa'}};
export const KP=Object.keys(PERS);
const GEO={};
export async function cargaP(url){
  const r=await fetch(url);if(!r.ok)throw Error('personajes '+r.status);
  let b=await r.arrayBuffer();const c=new Uint8Array(b,0,2);
  if(c[0]===31&&c[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const l=new DataView(b).getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),b0=(4+l+3)&~3;
  for(const k in D)GEO[k]=D[k].map(([nv,ni,o])=>{o+=b0;const sig=n=>{const q=o;o+=(n+3)&~3;return q};const p=new Int16Array(b,sig(nv*6),nv*3),n=new Int8Array(b,sig(nv*4),nv*4),c=new Uint8Array(b,sig(nv*4),nv*4),h=new Uint8Array(b,sig(nv*4),nv*4),w=new Uint8Array(b,sig(nv*4),nv*4),i=new Uint16Array(b,sig(ni*2),ni);
    const g=new T.BufferGeometry(),P=new Float32Array(nv*3),N=new Float32Array(nv*3),A=new Float32Array(nv);for(let k=0;k<nv;k++){for(let j=0;j<3;j++){P[k*3+j]=p[k*3+j]/150;N[k*3+j]=n[k*4+j]/127}A[k]=n[k*4+3]/127}
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('ao',new T.BufferAttribute(A,1));g.setAttribute('ex',new T.BufferAttribute(c,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(h,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));g.setIndex(new T.BufferAttribute(i,1));return g})}
const RUI=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const MAT={};
export function matP(rel){return MAT[rel?1:0]??=(()=>{const m=new T.MeshStandardMaterial({roughness:.85,metalness:0});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao;attribute vec4 ex;varying vec3 vB;varying vec4 vE;varying float vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;vE=ex;vO=ao;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec4 vE;varying float vO;float rugo,meta,alza;\n'+RUI)
  .replace('#include <color_fragment>',`{vec3 c=pow(vE.rgb,vec3(2.2));int k=int(vE.a*255./28.+.5);float ce=1.-smoothstep(.08,.3,length(fwidth(vB)));rugo=.88;meta=0.;alza=0.;
   float g=n3(vB*.55);
   if(k==1){float a=n3(vB*vec3(.17,.17,.3)+3.)*.65+n3(vB*vec3(.42,.42,.7))*.35,b=n3(vB*vec3(.2,.2,.33)+41.)*.6+n3(vB*.55+9.)*.4;c=mix(c,c*.5,smoothstep(.53,.56,a));c=mix(c,c*vec3(1.55,1.42,1.2),smoothstep(.56,.59,b));c=mix(c,c*.32,smoothstep(.63,.655,n3(vB*vec3(.3,.3,.6)+77.)));}
   if(k<=1){float t=sin(vB.x*9.+vB.y*9.)*sin(vB.z*11.);alza=t*.012*ce+g*.05;c*=1.+.07*t*ce;rugo=.93;}
   else if(k==2){float t=sin(vB.z*13.)*.5+sin((vB.x+vB.y)*13.)*.5;alza=t*.018*ce;c*=.93+.1*t*ce+.1*g;rugo=.8;}
   else if(k==3){float t=n3(vB*5.);alza=t*.008*ce;c*=.94+.12*t;rugo=.58;}
   else if(k==4){c*=.9+.2*n3(vB*1.6);c=mix(c,c*1.7+.012,smoothstep(.69,.78,n3(vB*3.1+5.))*.5);rugo=.5+.2*g;meta=.05;}
   else if(k==5){rugo=.34;meta=.75;}
   else if(k==6){rugo=.07;meta=.1;}
   else if(k==7){float t=n3(vB*3.4)*.6+n3(vB*7.)*.4;alza=t*.055*ce;c*=.72+.56*t;rugo=.98;}
   else if(k==8){float t=n3(vB*2.3);alza=t*.05*ce;c*=.8+.4*t;rugo=.62;}
   diffuseColor.rgb*=c*mix(.42,1.,vO);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=rugo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=meta;');
  if(rel)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);vec3 gr=sign(d)*(dFdx(alza)*r1+dFdy(alza)*r2)*.01*3.;normal=normalize(max(abs(d),1e-9)*normal+gr);}`);
  };m.customProgramCacheKey=()=>'pers'+(rel?1:0);return m})()}
/* viste un clon del soldado: devuelve {pon(k), lod(lejos)} */
export function viste(g,rel,sombra){let base,vis;g.traverse(o=>{if(o.isSkinnedMesh){if(/visor/i.test(o.name))vis=o;else base=o}});const mk=()=>{const m=new T.SkinnedMesh(base.geometry,matP(rel));m.bind(base.skeleton,base.bindMatrix);m.castShadow=sombra;m.receiveShadow=true;m.frustumCulled=false;m.visible=false;base.parent.add(m);return m};const A=mk(),B=mk();
  return{k:'centinela',lejos:false,tono(c){A.material=B.material=c===0xffffff?matP(rel):Object.assign(matP(rel).clone(),{onBeforeCompile:matP(rel).onBeforeCompile,customProgramCacheKey:matP(rel).customProgramCacheKey,color:new T.Color(c)})},
    pon(k){if(!GEO[k])k='centinela';this.k=k;if(GEO[k]){A.geometry=GEO[k][0];B.geometry=GEO[k][1]}this.lod(this.lejos)},lod(l){this.lejos=l;const p=this.k!=='centinela';base.visible=vis.visible=!p;A.visible=p&&!l;B.visible=p&&l}}}
