/* Imagen final: sombra de contacto (AO), resplandor, rayos de sol y revelado. Niveles: 0 baja (directo), 1 media, 2 alta */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function imagen(ren,esc,cam,movil){
 const gl=ren.getContext(),puede=ren.capabilities.isWebGL2&&!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
 const o2=new T.OrthographicCamera(-1,1,1,-1,0,1),hoja=new T.Scene(),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
 const tri=new T.Mesh(geo);tri.frustumCulled=false;hoja.add(tri);
 const mat=(u,fs,tm=false)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:tm});
 const P={uK:{value:new T.Vector4()},tD:{value:null}}; /* near, far, tan·aspecto, tan */
 const PROF='uniform sampler2D tD;uniform vec4 uK;float lz(vec2 u){float d=texture2D(tD,u).r;return uK.x*uK.y/(uK.y-d*(uK.y-uK.x));}vec3 ps(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uK.zw*z,-z);}';
 const mAO=mat({...P,uPx:{value:new T.Vector2()}},`varying vec2 vU;uniform vec2 uPx;${PROF}
 void main(){vec3 p=ps(vU);float z=-p.z;if(z>90.){gl_FragColor=vec4(1.,z,0.,1.);return;}
  vec3 r=ps(vU+vec2(uPx.x,0.))-p,l=p-ps(vU-vec2(uPx.x,0.)),t=ps(vU+vec2(0.,uPx.y))-p,b=p-ps(vU-vec2(0.,uPx.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float ra=.75,ru=min(ra/(z*uK.w*2.),.16),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;
  for(int i=0;i<12;i++){float q=(float(i)+.5)/12.,a=g+float(i)*2.3999632;vec2 o=vec2(cos(a)*uK.w/uK.z,sin(a))*ru*sqrt(q);vec3 v=ps(vU+o)-p;float d2=dot(v,v);s+=max(0.,dot(v,n)-.012-.0025*z)/(d2+.02)*smoothstep(ra*ra*2.2,ra*ra*.4,d2);}
  float ao=clamp(1.-s*.075,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(45.,90.,z)),z,0.,1.);}`);
 const mBri=mat({tC:{value:null},uPx:{value:new T.Vector2()}},`varying vec2 vU;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0.);float w=0.;for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 c=clamp(texture2D(tC,vU+(vec2(i,j)-.5)*2.*uPx).rgb,0.,12.);float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.75,2.2,l),1.);}`);
 const mDes=mat({tC:{value:null},uD:{value:new T.Vector2()}},`varying vec2 vU;uniform sampler2D tC;uniform vec2 uD;void main(){vec3 s=texture2D(tC,vU).rgb*.1964826;s+=(texture2D(tC,vU+uD*1.4117647).rgb+texture2D(tC,vU-uD*1.4117647).rgb)*.2969069;s+=(texture2D(tC,vU+uD*3.2941176).rgb+texture2D(tC,vU-uD*3.2941176).rgb)*.0944704;s+=(texture2D(tC,vU+uD*5.1764706).rgb+texture2D(tC,vU-uD*5.1764706).rgb)*.0103814;gl_FragColor=vec4(s,1.);}`);
 const mRay=mat({tC:{value:null},tD:P.tD,uS:{value:new T.Vector2()}},`varying vec2 vU;uniform sampler2D tC,tD;uniform vec2 uS;void main(){vec2 d=(uS-vU)/26.*.9;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 p=vU+d*j;vec3 s=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec2 q=clamp(p,0.,1.);s+=clamp(texture2D(tC,q).rgb,0.,3.)*step(.999999,texture2D(tD,q).r)*w;w*=.965;p+=d;}gl_FragColor=vec4(s/18.,1.);}`);
 const F={tC:{value:null},tA:{value:null},tB:{value:null},tB2:{value:null},tR:{value:null},uPx:{value:new T.Vector2()},uAo:{value:0},uRy:{value:0},uRc:{value:new T.Color()},uT:{value:0},uDo:{value:0},uSu:{value:0}};
 const mFin=mat(F,`varying vec2 vU;uniform sampler2D tC,tA,tB,tB2,tR;uniform vec2 uPx;uniform float uAo,uRy,uT,uDo,uSu;uniform vec3 uRc;
 void main(){vec2 e=vU-.5;float r2=dot(e,e);vec3 c=max(texture2D(tC,vU).rgb,0.);
  if(uSu>.01){c=c*.4+.15*(texture2D(tC,vU+e*.02*uSu).rgb+texture2D(tC,vU-e*.02*uSu).rgb+texture2D(tC,vU+e*.035*uSu).rgb+texture2D(tC,vU-e*.035*uSu).rgb);}
  if(uAo>0.){vec4 m=texture2D(tA,vU);float s=m.r,w=1.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;vec4 q=texture2D(tA,vU+vec2(i,j)*uPx*1.5);float k=exp(-abs(q.g-m.g)*6./(.3+m.g*.08));s+=q.r*k;w+=k;}float a=mix(1.,s/w,uAo),l=dot(c,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(.5,2.,l)*.6);c*=mix(vec3(a),vec3(1.),vec3(.12,.07,.0)*(1.-a));}
  c+=texture2D(tB,vU).rgb*.16+texture2D(tB2,vU).rgb*.12;if(uRy>0.)c+=texture2D(tR,vU).rgb*uRc*uRy;
  c*=1.-r2*(.42+uSu*.9);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(l)*vec3(1.03,1.,.97),uDo*.75);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor.rgb+=g*.022*(1.-.6*gl_FragColor.g);
 }`,true);
 let nivel=0,R=null;const tam2=new T.Vector2(),sv=new T.Vector3();
 const suelta=()=>{if(!R)return;for(const k in R)if(R[k]?.dispose){R[k].depthTexture?.dispose();R[k].dispose()}R=null};
 const arma=()=>{suelta();if(!nivel)return;ren.getDrawingBufferSize(tam2);const w=tam2.x,h=tam2.y,t=(d,o={})=>new T.WebGLRenderTarget(Math.max(2,w/d|0),Math.max(2,h/d|0),{type:T.HalfFloatType,depthBuffer:false,...o});
  R={w,h,c:t(1,{depthBuffer:true,samples:movil?2:4}),b:t(4),b1:t(4),d:t(12),d1:t(12)};if(nivel>1){const z=new T.DepthTexture(w,h);z.type=T.UnsignedIntType;R.c.depthTexture=z;R.a=t(2);R.r=t(4)}};
 const pasa=(m,d)=>{tri.material=m;ren.setRenderTarget(d);ren.render(hoja,o2)};
 return{puede,get nivel(){return nivel},pon(n){nivel=puede?n:0;arma()},tam:arma,
  pinta(fx){if(!nivel||!R){ren.render(esc,cam);return}
   ren.setRenderTarget(R.c);ren.render(esc,cam);const C=R.c.texture;
   mBri.uniforms.tC.value=C;mBri.uniforms.uPx.value.set(1/R.w,1/R.h);pasa(mBri,R.b);
   const bl=(a,b)=>{mDes.uniforms.tC.value=a.texture;mDes.uniforms.uD.value.set(1/a.width,0);pasa(mDes,b);mDes.uniforms.tC.value=b.texture;mDes.uniforms.uD.value.set(0,1/a.height);pasa(mDes,a)};
   bl(R.b,R.b1);mDes.uniforms.tC.value=R.b.texture;mDes.uniforms.uD.value.set(0,0);pasa(mDes,R.d);bl(R.d,R.d1);
   F.uAo.value=F.uRy.value=0;
   if(nivel>1){P.tD.value=R.c.depthTexture;const t=Math.tan(cam.fov*Math.PI/360);P.uK.value.set(cam.near,cam.far,t*cam.aspect,t);mAO.uniforms.uPx.value.set(2/R.w,2/R.h);pasa(mAO,R.a);F.tA.value=R.a.texture;F.uAo.value=.9;
    sv.copy(fx.sol).applyQuaternion(cam.quaternion.clone().invert());if(sv.z<-.12&&fx.rayos>0){const x=sv.x/-sv.z/(t*cam.aspect)*.5+.5,y=sv.y/-sv.z/t*.5+.5,f=Math.max(0,1-Math.max(0,Math.abs(x-.5)-.5,Math.abs(y-.5)-.5)/.7);if(f>0){mRay.uniforms.tC.value=C;mRay.uniforms.uS.value.set(x,y);pasa(mRay,R.r);F.tR.value=R.r.texture;F.uRy.value=fx.rayos*f;F.uRc.value.copy(fx.solC)}}}
   F.tC.value=C;F.tB.value=R.b.texture;F.tB2.value=R.d.texture;F.uPx.value.set(2/R.w,2/R.h);F.uT.value=fx.t;F.uDo.value=fx.dolor;F.uSu.value=fx.sup;pasa(mFin,null)}}}
