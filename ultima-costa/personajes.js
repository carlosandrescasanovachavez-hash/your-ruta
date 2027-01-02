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
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao;attribute vec4 ex;varying vec3 vB;flat varying float vK;varying vec4 vE;varying float vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;vE=ex;vK=ex.a;vO=ao;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;flat varying float vK;varying vec4 vE;varying float vO;float rugo,meta,alza;\n'+RUI)
  .replace('#include <color_fragment>',`{vec3 c=pow(vE.rgb,vec3(2.2));int k=int(vK*255./28.+.5);float ce=1.-smoothstep(.05,.2,length(fwidth(vB)));rugo=.88;meta=0.;alza=0.;
   float g=n3(vB*.55);
   if(k==1){float a=n3(vB*vec3(.17,.17,.3)+3.)*.65+n3(vB*vec3(.42,.42,.7))*.35,b=n3(vB*vec3(.2,.2,.33)+41.)*.6+n3(vB*.55+9.)*.4;c=mix(c,c*.5,smoothstep(.53,.56,a));c=mix(c,c*vec3(1.55,1.42,1.2),smoothstep(.56,.59,b));c=mix(c,c*.32,smoothstep(.63,.655,n3(vB*vec3(.3,.3,.6)+77.)));}
   /* ropa: arrugas que corren a lo ancho del brazo y de la pierna, más marcadas en codos, rodillas y cintura; costuras y desgaste */
   float ax=abs(vB.x);if(k<=1){float br=smoothstep(21.,27.,ax)*step(130.,vB.z);vec3 q=vB*mix(vec3(.085,.085,.2),vec3(.21,.1,.1),br);q+=(n3(vB*.09)-.5)*1.6;float a=n3(q),b=n3(q*2.3+17.);a=1.-abs(a*2.-1.);b=1.-abs(b*2.-1.);a*=a;b*=b;
    float ju=.34+.9*br*exp(-pow((ax-44.)/8.,2.))+(1.-br)*(.85*exp(-pow((vB.z-57.)/9.,2.))+exp(-pow((vB.z-23.)/8.,2.))+.7*exp(-pow((vB.z-88.)/8.,2.))+.5*exp(-pow((vB.z-110.)/8.,2.)));ju=min(ju,1.);float ar=(a*.75+b*.35)*ju;alza+=ar*.42;c*=mix(.74,1.12,smoothstep(.02,.6,ar+(1.-ju)*.3));
    float co=br>.5?abs(vB.z-147.5+.03*(ax-40.))+step(vB.y,-5.7)*9.:vB.z<92.?abs(vB.y+.4)+step(ax,9.)*9.:9.;float cs=(1.-smoothstep(.1,.32,co))*ce;alza-=cs*.1;c*=1.-.35*cs;c*=1.-.2*(1.-smoothstep(.0,.16,abs(co-.55)))*ce*step(.5,fract((br>.5?ax:vB.z)*1.6));
    float de=(1.-br)*exp(-pow((vB.z-56.)/8.,2.))*smoothstep(1.,6.,vB.y)*(.5+n3(vB*.5));c=mix(c,c*1.35+.012,de*.5);float l=dot(c,vec3(.3,.5,.2));c=mix(vec3(l),c,.86);}
   if(k<=1){float t=sin(vB.x*9.+vB.y*9.)*sin(vB.z*11.);alza+=t*.012*ce+g*.05;c*=1.+.07*t*ce;rugo=.93;}
   else if(k==2){float t=sin(vB.z*13.)*.5+sin((vB.x+vB.y)*13.)*.5;alza=t*.018*ce;c*=.9+.1*t*ce+.16*g;rugo=.86;/* cintas cosidas del chaleco */float f2=1.-smoothstep(.25,.9,length(fwidth(vB))),zz=fract(vB.z/2.7),ci=smoothstep(.0,.1,zz)*(1.-smoothstep(.55,.66,zz))*step(104.,vB.z)*step(vB.z,142.);alza+=ci*.07*f2;c*=mix(1.,mix(.84,1.06,ci),f2);float pu=step(.5,fract(ax/3.8+.5))*ci;c*=1.-.12*f2*(1.-smoothstep(.02,.09,abs(fract(ax/3.8)-.5)))*ci;}
   else if(k==3){float t=n3(vB*6.),m=n3(vB*.7+3.),p=n3(vB*13.);alza=(t*.02+p*.012)*ce;c*=.9+.13*t+.1*m;c=mix(c,c*vec3(1.16,.84,.78),smoothstep(.5,.8,m)*.45);c*=mix(vec3(.74,.45,.38),vec3(1.),smoothstep(.35,.95,vO));if(vB.y>5.&&vB.z>168.&&vB.z<173.){float z=vB.z-170.5-.06*(ax-3.1),h=.6-.1*(ax-3.1)*(ax-3.1),d=abs(z-h);c*=1.-.8*(1.-smoothstep(.04,.2,d))*step(abs(ax-3.15),1.75);c*=1.-.3*(1.-smoothstep(.05,.3,abs(z-h-.42)))*step(abs(ax-3.2),1.7);}rugo=.5+.16*p;}
   else if(k==4){c*=.9+.2*n3(vB*1.6);c=mix(c,c*1.7+.012,smoothstep(.69,.78,n3(vB*3.1+5.))*.5);rugo=.5+.2*g;meta=.05;}
   else if(k==5){rugo=.34;meta=.75;}
   else if(k==6){rugo=.07;meta=.1;
    /* ojos dibujados: blanco con sombra del párpado, iris con borde y pupila */
    vec3 o=vec3(ax-3.15,vB.y-6.4,vB.z-170.55);if(length(o)<1.42&&vB.y>6.4){float r=length(o.xz),a=atan(o.z,o.x);vec3 w=mix(vec3(.5,.45,.41),vec3(.42,.24,.2),smoothstep(.7,1.35,abs(o.x)));vec3 ir=mix(vec3(.16,.075,.03),vec3(.05,.022,.01),smoothstep(.36,.6,r))*(.75+.5*n3(vec3(a*5.,r*2.,1.)));c=mix(ir,w,smoothstep(.56,.64,r));c=mix(vec3(.004),c,smoothstep(.22,.27,r));c*=mix(1.,.35,smoothstep(.05,.55,o.z));rugo=.12;meta=0.;}}
   else if(k==7){float t=n3(vB*3.4)*.6+n3(vB*7.)*.4;alza=t*.055*ce;c*=.72+.56*t;rugo=.98;}
   else if(k==8){float t=n3(vB*2.3);alza=t*.05*ce;c*=.8+.4*t;rugo=.62;}
   diffuseColor.rgb*=c*mix(.42,1.,vO);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=rugo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=meta;');
  if(rel)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);vec3 gr=sign(d)*(dFdx(alza)*r1+dFdy(alza)*r2)*.01*3.;normal=normalize(max(abs(d),1e-9)*normal+gr);}`);
  };m.customProgramCacheKey=()=>'pers'+(rel?1:0);return m})()}
/* viste un clon del soldado: devuelve {pon(k), lod(lejos)} */
export function viste(g,rel,sombra){let base,vis;g.traverse(o=>{if(o.isSkinnedMesh){if(/visor/i.test(o.name))vis=o;else base=o}});const mk=()=>{const m=new T.SkinnedMesh(base.geometry,matP(rel));m.bind(base.skeleton,base.bindMatrix);m.castShadow=sombra;m.receiveShadow=true;m.frustumCulled=false;m.visible=false;base.parent.add(m);return m};const A=mk(),B=mk();/* el relieve va siempre de cerca; de lejos, solo en computador */A.material=matP(true);
  return{k:'centinela',lejos:false,tono(c){for(const[m,r]of[[A,true],[B,rel]]){const q=matP(r);m.material=c===0xffffff?q:Object.assign(q.clone(),{onBeforeCompile:q.onBeforeCompile,customProgramCacheKey:q.customProgramCacheKey,color:new T.Color(c)})}},
    pon(k){if(!GEO[k])k='centinela';this.k=k;if(GEO[k]){A.geometry=GEO[k][0];B.geometry=GEO[k][1]}this.lod(this.lejos)},lod(l){this.lejos=l;const p=this.k!=='centinela';base.visible=vis.visible=!p;A.visible=p&&!l;B.visible=p&&l}}}
