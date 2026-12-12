/* ContaVisión Salmonídeos · CONTEO CLÁSICO (procesamiento de imagen, SIN inteligencia artificial)
 *
 * Copia aislada del método de peces de ContaVisión General (escena «Fondo liso», presets Alevines/Salmones),
 * tomada del commit 79e1a31. Se COPIÓ en vez de compartirse a propósito: así, mejorar el conteo de peces aquí
 * no cambia el conteo de piedras u objetos en General, y un cambio en General no altera este módulo.
 *
 * Cómo funciona (resumen):
 *  1. Separa los peces del fondo: por TONO si el agua es de color (piscina azul, estanque verde), o por lo
 *     oscuro respecto del fondo local si la bandeja es clara. El umbral se elige donde la cuenta es estable.
 *  2. Agrupa los píxeles en manchas. Una mancha puede ser un pez o varios encimados.
 *  3. Estima cuántos peces hay en cada mancha: superficie comparada con sus vecinas, forma (grosor, «cintura»
 *     entre dos lomos) y la parte más oscura (ojos).
 *  4. Pone un punto por pez estimado: en la cabeza si se distingue; si no, repartidos en la mancha.
 *
 * LÍMITE IMPORTANTE: en un grupo encimado los puntos se ubican en posiciones ESTIMADAS. No son detecciones
 * individuales reales; por eso cada punto lleva el tamaño de su grupo (n) para poder distinguirlos.
 *
 * Funciona igual en el hilo principal o en un Web Worker (no usa el DOM).
 */
export const METODO = Object.freeze({
  id: 'clasico', nombre: 'Conteo clásico', version: '1.0',
  tipo: 'Procesamiento de imagen (sin IA)', origen: 'ContaVisión General, método de peces (commit 79e1a31)'
});

/* borde: % de la foto que no se cuenta en cada orilla (con recorte se usa 0) · limpieza: apertura morfológica
   deteccion: 'auto' | 'dark' | 'light' · sensibilidad: corre el umbral (0 = normal)
   refFrac: tamaño de un pez aprendido (fracción del área) · fishK / fishEl: calibración con un conteo a mano */
export const OPCIONES = Object.freeze({ borde: 3, limpieza: 1, deteccion: 'auto', sensibilidad: 0, refFrac: null, fishK: null, fishEl: null });

const BG_T = 0.30, CH_K = 2.2;

/* ---------- utilidades ---------- */
function median(a){ if(!a.length) return 0; const b=[...a].sort((x,y)=>x-y), m=b.length>>1; return b.length%2?b[m]:(b[m-1]+b[m])/2; }
function quant(a,t){ if(!a.length) return 0; const b=[...a].sort((x,y)=>x-y); return b[Math.min(b.length-1,Math.max(0,Math.round((b.length-1)*t)))]; }
function wmed(a){ const s=[...a].sort((x,y)=>x-y), T=s.reduce((x,y)=>x+y,0); let c=0; for(const v of s){ c+=v; if(c>=T/2) return v; } return 0; }
function otsu(hist, total){
  let sum=0; for(let i=0;i<256;i++) sum+=i*hist[i];
  let sumB=0,wB=0,best=-1,t=128,mB=0,mF=0;
  for(let i=0;i<256;i++){
    wB+=hist[i]; if(!wB) continue;
    const wF=total-wB; if(!wF) break;
    sumB+=i*hist[i];
    const a=sumB/wB, b=(sum-sumB)/wF, v=wB*wF*(a-b)*(a-b);
    if(v>best){best=v;t=i;mB=a;mF=b;}
  }
  let low=0; for(let i=0;i<=t;i++) low+=hist[i];
  return {t, mB, mF, fracLow: low/total};
}
function boxBlur(a, w, h, r){
  if(r<1) return a;
  const t=new Uint8ClampedArray(w*h), o=new Uint8ClampedArray(w*h), d=2*r+1;
  for(let y=0;y<h;y++){
    const row=y*w; let acc=0;
    for(let x=-r;x<=r;x++) acc+=a[row+Math.min(w-1,Math.max(0,x))];
    for(let x=0;x<w;x++){ t[row+x]=acc/d; acc+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)]; }
  }
  for(let x=0;x<w;x++){
    let acc=0;
    for(let y=-r;y<=r;y++) acc+=t[Math.min(h-1,Math.max(0,y))*w+x];
    for(let y=0;y<h;y++){ o[y*w+x]=acc/d; acc+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]; }
  }
  return o;
}
function morph(m, w, h, k, isErode){
  let a=m;
  for(let it=0;it<k;it++){
    const t=new Uint8Array(w*h), o=new Uint8Array(w*h);
    for(let y=0;y<h;y++){ const r=y*w;
      for(let x=0;x<w;x++){ const i=r+x;
        const l=x>0?a[i-1]:(isErode?0:a[i]), rr=x<w-1?a[i+1]:(isErode?0:a[i]);
        t[i]=isErode?(a[i]&l&rr):(a[i]|l|rr); }}
    for(let y=0;y<h;y++){ const r=y*w;
      for(let x=0;x<w;x++){ const i=r+x;
        const u=y>0?t[i-w]:(isErode?0:t[i]), dn=y<h-1?t[i+w]:(isErode?0:t[i]);
        o[i]=isErode?(t[i]&u&dn):(t[i]|u|dn); }}
    a=o;
  }
  return a;
}
function labelBlobs(m, w, h){
  const lab=new Int32Array(w*h), stack=new Int32Array(w*h), blobs=[];
  let id=0;
  for(let i=0;i<w*h;i++){
    if(!m[i]||lab[i]) continue;
    id++; let sp=0; stack[sp++]=i; lab[i]=id;
    let area=0,sx=0,sy=0,x0=w,x1=0,y0=h,y1=0;
    while(sp){
      const p=stack[--sp], x=p%w, y=(p/w)|0;
      area++; sx+=x; sy+=y;
      if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      for(let dy=-1;dy<=1;dy++){ const ny=y+dy; if(ny<0||ny>=h) continue;
        for(let dx=-1;dx<=1;dx++){ const nx=x+dx; if(nx<0||nx>=w) continue;
          const q=ny*w+nx; if(m[q]&&!lab[q]){ lab[q]=id; stack[sp++]=q; } } }
    }
    blobs.push({id,area,cx:sx/area,cy:sy/area,x0,x1,y0,y1});
  }
  return {lab, blobs, n:id};
}

/* ---------- separar del fondo ---------- */
/* Fondo local: compensa iluminación desigual. Puntaje 0..255 de cuánto se diferencia cada píxel del fondo. */
function bgScore(d,w,h,info,det){
  const N=w*h, g=new Uint8ClampedArray(N);
  for(let i=0,j=0;i<N;i++,j+=4) g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  let dark=det!=='light';
  if(det==='auto'){ const hist=new Uint32Array(256); for(let i=0;i<N;i++) hist[g[i]]++; dark=otsu(hist,N).fracLow<0.5; }
  info.dark=dark;
  const f=Math.max(1,Math.round(Math.max(w,h)/200)), gx=Math.ceil(w/f), gy=Math.ceil(h/f), G=gx*gy;
  const ch=[new Float32Array(G),new Float32Array(G),new Float32Array(G),new Float32Array(G)], cn=new Float32Array(G);
  for(let y=0;y<h;y++){ const cy=(y/f)|0; for(let x=0;x<w;x++){ const c=cy*gx+((x/f)|0), i=y*w+x, j=i*4;
    ch[0][c]+=g[i]; ch[1][c]+=d[j]; ch[2][c]+=d[j+1]; ch[3][c]+=d[j+2]; cn[c]++; } }
  for(const A of ch) for(let c=0;c<G;c++) A[c]/=cn[c];
  const rad=Math.max(2,Math.round(Math.max(gx,gy)*0.09));
  const filt=(A,isMax)=>{ const T=new Float32Array(G), O=new Float32Array(G);
    for(let y=0;y<gy;y++) for(let x=0;x<gx;x++){ let v=A[y*gx+x];
      for(let k=Math.max(0,x-rad);k<=Math.min(gx-1,x+rad);k++){ const q=A[y*gx+k]; if(isMax? q>v : q<v) v=q; } T[y*gx+x]=v; }
    for(let y=0;y<gy;y++) for(let x=0;x<gx;x++){ let v=T[y*gx+x];
      for(let k=Math.max(0,y-rad);k<=Math.min(gy-1,y+rad);k++){ const q=T[k*gx+x]; if(isMax? q>v : q<v) v=q; } O[y*gx+x]=v; }
    return O; };
  const sm=(A)=>{ const r=Math.max(1,rad>>1), T=new Float32Array(G), O=new Float32Array(G);
    for(let y=0;y<gy;y++) for(let x=0;x<gx;x++){ let s=0,n=0; for(let k=Math.max(0,x-r);k<=Math.min(gx-1,x+r);k++){ s+=A[y*gx+k]; n++; } T[y*gx+x]=s/n; }
    for(let y=0;y<gy;y++) for(let x=0;x<gx;x++){ let s=0,n=0; for(let k=Math.max(0,y-r);k<=Math.min(gy-1,y+r);k++){ s+=T[k*gx+x]; n++; } O[y*gx+x]=s/n; }
    return O; };
  const [cG,cR,cGg,cB]=ch.map(A=>sm(filt(filt(A,dark),!dark)));
  const cs=f, out=new Uint8ClampedArray(N);
  for(let y=0;y<h;y++){
    let fy=(y+.5)/cs-.5; fy=Math.max(0,Math.min(gy-1,fy)); const y0=Math.floor(fy), y1=Math.min(gy-1,y0+1), ty=fy-y0;
    for(let x=0;x<w;x++){
      let fx=(x+.5)/cs-.5; fx=Math.max(0,Math.min(gx-1,fx)); const x0=Math.floor(fx), x1=Math.min(gx-1,x0+1), tx=fx-x0;
      const a=y0*gx+x0,b=y0*gx+x1,c=y1*gx+x0,e=y1*gx+x1;
      const bl=(A)=>(A[a]*(1-tx)+A[b]*tx)*(1-ty)+(A[c]*(1-tx)+A[e]*tx)*ty;
      const i=y*w+x, j=i*4;
      const nG=g[i]/Math.max(1,bl(cG)), diff=dark?1-nG:nG-1;
      const rn=d[j]/Math.max(1,bl(cR)), gn=d[j+1]/Math.max(1,bl(cGg)), bn=d[j+2]/Math.max(1,bl(cB));
      const chv=Math.max(rn,gn,bn)-Math.min(rn,gn,bn);
      out[i]=Math.max(diff,CH_K*chv)*255;
    }
  }
  return boxBlur(out,w,h,Math.max(1,Math.round(w/400)));
}
/* Agua de color: los peces se separan por su TONO, opuesto al del agua (reflejos, sombras y juntas conservan
   el tono del agua). null si el fondo no tiene un color marcado. */
function waterScore(d,w,h,X0,X1,Y0,Y1){
  const oa=[], ob=[], mx=[], step=Math.max(1,Math.round(Math.sqrt((X1-X0)*(Y1-Y0)/40000)));
  for(let y=Y0;y<Y1;y+=step) for(let x=X0;x<X1;x+=step){ const j=(y*w+x)*4; oa.push(d[j]-d[j+2]); ob.push(d[j+1]-(d[j]+d[j+2])/2); mx.push(Math.max(d[j],d[j+1],d[j+2])); }
  const a0=median(oa), b0=median(ob), st=Math.hypot(a0,b0);
  if(st<16 || st<.18*median(mx)) return null;
  const ux=-a0/st, uy=-b0/st, N=w*h, v=new Uint8ClampedArray(N);
  for(let i=0,j=0;i<N;i++,j+=4) v[i]=128+(d[j]-d[j+2])*ux+(d[j+1]-(d[j]+d[j+2])/2)*uy;
  return {v:boxBlur(v,w,h,Math.max(1,Math.round(w/500))), st};
}

/* ---------- cuántos peces hay en una mancha ---------- */
function blobDist(lab,W,b){
  const bw=b.x1-b.x0+3, bh=b.y1-b.y0+3, D=new Float32Array(bw*bh), INF=1e9; let mx=0;
  for(let y=0;y<bh;y++) for(let x=0;x<bw;x++){
    const gx=b.x0+x-1, gy=b.y0+y-1, inside=gx>=b.x0&&gx<=b.x1&&gy>=b.y0&&gy<=b.y1&&lab[gy*W+gx]===b.id;
    D[y*bw+x]=inside?INF:0; }
  for(let y=1;y<bh;y++) for(let x=1;x<bw-1;x++){ const i=y*bw+x; if(!D[i]) continue;
    D[i]=Math.min(D[i],D[i-1]+1,D[i-bw]+1,D[i-bw-1]+1.414,D[i-bw+1]+1.414); }
  for(let y=bh-2;y>=0;y--) for(let x=bw-2;x>0;x--){ const i=y*bw+x; if(!D[i]) continue;
    D[i]=Math.min(D[i],D[i+1]+1,D[i+bw]+1,D[i+bw+1]+1.414,D[i+bw-1]+1.414); if(D[i]>mx) mx=D[i]; }
  return {D,bw,bh,mx};
}
function blobShape(lab,W,b){
  let n=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
  for(let y=b.y0;y<=b.y1;y++) for(let x=b.x0;x<=b.x1;x++) if(lab[y*W+x]===b.id){ n++; sx+=x; sy+=y; sxx+=x*x; syy+=y*y; sxy+=x*y; }
  const mx=sx/n, my=sy/n, cxx=sxx/n-mx*mx, cyy=syy/n-my*my, cxy=sxy/n-mx*my;
  const tr=cxx+cyy, q=Math.sqrt(Math.max(0,tr*tr/4-(cxx*cyy-cxy*cxy))), l1=tr/2+q, l2=Math.max(0,tr/2-q);
  const th=.5*Math.atan2(2*cxy,cxx-cyy), ux=Math.cos(th), uy=Math.sin(th), pu=new Float32Array(n), pv=new Float32Array(n);
  let k=0; for(let y=b.y0;y<=b.y1;y++) for(let x=b.x0;x<=b.x1;x++) if(lab[y*W+x]===b.id){ pu[k]=(x-mx)*ux+(y-my)*uy; pv[k]=-(x-mx)*uy+(y-my)*ux; k++; }
  pu.sort(); pv.sort(); const at=(a,t)=>a[Math.floor((a.length-1)*t)];
  const a0=at(pu,.01), len=Math.max(1,at(pu,.99)-a0), wid=Math.max(1,at(pv,.99)-at(pv,.01));
  const NB=24, pr=new Float32Array(NB); for(let i=0;i<n;i++){ const j=Math.floor((pu[i]-a0)/len*NB); if(j>=0&&j<NB) pr[j]++; }
  const sm=pr.map((v,i)=>(2*v+(pr[i-1]||v)+(pr[i+1]||v))/4);
  let i1=0; for(let i=1;i<NB;i++) if(sm[i]>sm[i1]) i1=i;
  let h2=0;
  for(let j=2;j<NB-2;j++){ if(Math.abs(j-i1)<7 || sm[j]<.55*sm[i1] || sm[j]<sm[j-1] || sm[j]<sm[j+1]) continue;
    let dip=1e9; for(let q2=Math.min(i1,j);q2<=Math.max(i1,j);q2++) dip=Math.min(dip,sm[q2]);
    let ext=0; for(let q2=j-4;q2<=j+4;q2++) if(q2>=0&&q2<NB&&sm[q2]>=.6*sm[j]) ext++;
    const r=dip/Math.min(sm[i1],sm[j]); if(r<=.72 && ext>=6) h2=Math.max(h2,1-r); }
  return {el:Math.sqrt(l2/(l1||1)), len, k:b.area/(len*len), fill:b.area/(len*wid), h2, ang:th};
}
function countEyes(d,lab,W,b,T,len){
  const bw=b.x1-b.x0+1, bh=b.y1-b.y0+1, m=new Uint8Array(bw*bh), st=[], C=[];
  for(let y=0;y<bh;y++) for(let x=0;x<bw;x++){ const i=(b.y0+y)*W+b.x0+x, j=i*4;
    if(lab[i]===b.id && ((d[j]*77+d[j+1]*150+d[j+2]*29)>>8)<=T) m[y*bw+x]=1; }
  const amax=Math.max(6,.012*len*len);
  for(let i=0;i<m.length;i++){ if(m[i]!==1) continue;
    let a=0,sx=0,sy=0,x0=1e9,x1=-1,y0=1e9,y1=-1; st.push(i); m[i]=2;
    while(st.length){ const p=st.pop(), x=p%bw, y=(p/bw)|0; a++; sx+=x; sy+=y; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const xx=x+dx, yy=y+dy; if(xx<0||yy<0||xx>=bw||yy>=bh) continue; const q=yy*bw+xx; if(m[q]===1){ m[q]=2; st.push(q); } } }
    const ww=x1-x0+1, hh=y1-y0+1;
    if(a>=3 && a<=amax && Math.max(ww,hh)<=2.6*Math.min(ww,hh) && a>=.45*ww*hh) C.push({x:sx/a,y:sy/a,a});
  }
  const keep=[]; for(const c of C.sort((p,q)=>q.a-p.a)) if(keep.every(k=>Math.hypot(k.x-c.x,k.y-c.y)>.1*len)) keep.push(c);
  return keep.length;
}
function fishShapeEst(b,t){
  const big=b.area>=.45*b.medA, thick= big && b.el<=.6 && b.eR>=t && (b.fill>=.55 || b.tq>=1.3);
  const chain= b.area>=.8*b.medA && b.el<=.45 && b.kq<=.8;
  let e=1; if(thick) e=Math.max(2,Math.round(b.kq)); if(chain) e=Math.max(e,2);
  if(b.h2>=.3) e=Math.max(e,2);
  e=Math.max(e,b.cs,b.cores||1);
  let sure= e>1 && (b.eR>=t*1.12 || b.kq<=.72 || b.cs>=2 || (b.cores||1)>=2 || b.h2>=.3);
  const near= big && b.el<=.6 && ((b.eR>=t*.88 && (b.fill>=.55 || b.tq>=1.15)) || (b.kq<=.86 && b.area>=.7*b.medA));
  if(b.eyes!=null){
    if(e===1 && near && b.eyes>=2 && b.eyes<=3){ e=2; sure=true; }
    else if(e===2 && !sure && b.eyes===1) e=1;
    else if(e>=2 && b.eyes>=2 && b.eyes<=e) sure=true;
  }
  return {e, lo: e>1 ? (sure?Math.max(2,e-(e>2?1:0)):1) : 1, hi: e>1 ? e+(b.kq>e+.35?1:0) : (near || (b.eyes>=2&&b.eyes<=3) ? 2 : 1)};
}
function blobCores(B,lo,peak){
  const {D,bw,bh}=B, seen=new Uint8Array(D.length), st=[]; let n=0;
  for(let i=0;i<D.length;i++){
    if(seen[i]||D[i]<lo) continue;
    let top=0, sz=0; st.push(i); seen[i]=1;
    while(st.length){ const p=st.pop(), x=p%bw, y=(p/bw)|0; sz++; if(D[p]>top) top=D[p];
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const xx=x+dx, yy=y+dy; if(xx<0||yy<0||xx>=bw||yy>=bh) continue;
        const q=yy*bw+xx; if(!seen[q]&&D[q]>=lo){ seen[q]=1; st.push(q); } } }
    if(top>=peak && sz>=3) n++;
  }
  return Math.max(1,n);
}
/* Dónde va el punto de cada pez: en la cabeza (lo más oscuro), separando un punto por pez; si no alcanzan,
   la mancha se reparte en partes iguales (k-medias). */
function blobPoints(d,lab,W,b,est){
  const P=[]; for(let y=b.y0;y<=b.y1;y++) for(let x=b.x0;x<=b.x1;x++) if(lab[y*W+x]===b.id) P.push(x,y);
  const n=P.length>>1; if(!n) return [[b.cx,b.cy]];
  const Y=new Float32Array(n), ord=new Uint32Array(n);
  for(let i=0;i<n;i++){ const x=P[2*i], y=P[2*i+1]; let s=0,c=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const q=((y+dy)*W+x+dx)*4; if(q>=0&&q<d.length){ s+=d[q]*77+d[q+1]*150+d[q+2]*29; c++; } }
    Y[i]=s/c; ord[i]=i; }
  ord.sort((a,c)=>Y[a]-Y[c]);
  const sep=Math.max(3,.32*Math.sqrt(6*b.area/est)), out=[];
  for(let k=0;k<n && out.length<est;k++){ const i=ord[k], x=P[2*i], y=P[2*i+1];
    if(Y[i]>Y[ord[0]]+60*256) break;
    if(out.every(p=>(p[0]-x)**2+(p[1]-y)**2>=sep*sep)) out.push([x,y]); }
  if(out.length===est) return out;
  let C=[]; for(let k=0;k<est;k++){ const i=Math.floor((k+.5)/est*n); C.push([P[2*i],P[2*i+1]]); }
  const step=Math.max(1,Math.floor(n/1500));
  for(let it=0;it<8;it++){ const S2=C.map(()=>[0,0,0]);
    for(let i=0;i<n;i+=step){ const x=P[2*i], y=P[2*i+1]; let bk=0,bd=1e18; for(let k=0;k<est;k++){ const dd=(C[k][0]-x)**2+(C[k][1]-y)**2; if(dd<bd){bd=dd;bk=k;} } S2[bk][0]+=x; S2[bk][1]+=y; S2[bk][2]++; }
    C=C.map((c,k)=>S2[k][2]?[S2[k][0]/S2[k][2],S2[k][1]/S2[k][2]]:c); }
  return C;
}

/* ---------- conteo ----------
   img: {width, height, data: RGBA}. Devuelve:
   puntos: [{x, y, g, n}] en píxeles de img, en orden de lectura (g = mancha, n = peces en esa mancha)
   grupos: [{g, cx, cy, area, n, lo, hi, x0, y0, x1, y1}] · rango: {lo, hi} · info: cómo se separó (agua, umbral…) */
export function contarClasico(img, opciones={}){
  const o={...OPCIONES, ...opciones}, t0=Date.now();
  const w=img.width, h=img.height, d=img.data, N=w*h;
  const bx=Math.round(w*o.borde/100), by=Math.round(h*o.borde/100);
  const X0=bx, X1=w-bx, Y0=by, Y1=h-by, roiA=Math.max(1,(X1-X0)*(Y1-Y0));
  const scale=Math.max(1, Math.round(w/400));
  const mask=new Uint8Array(N), info={};
  const segment=(mk,water=info.water)=>{
    let m=mk;
    const k=Math.min(1,o.limpieza);   // los alevines son delgados: limpieza mínima para no borrarlos
    if(k>0){ m=morph(m,w,h,k,true); m=morph(m,w,h,k,false); }
    if(scale>1){ m=morph(m,w,h,1,false); m=morph(m,w,h,1,true); }   // une cabeza y cola separadas
    const L=labelBlobs(m,w,h);
    const minA=Math.max(4,N*2e-5), maxA=0.35*roiA;
    const valid=L.blobs.filter(b=>b.area>=minA && b.area<=maxA);
    const giant=L.blobs.reduce((a,b)=>a+(b.area>maxA?b.area:0),0)/roiA;
    const ref0=o.refFrac? o.refFrac*N : water ? wmed(valid.map(b=>b.area))*.6 : median(valid.map(b=>b.area));
    const dust=water?.25:.07;   // descarta motitas mucho más chicas que un pez típico
    for(let i=valid.length-1;i>=0;i--) if(valid[i].area<dust*ref0) valid.splice(i,1);
    return {L,valid,ref0,giant};
  };
  // umbral estable: se prueban 9 umbrales y se elige el del tramo donde la cuenta casi no cambia
  const pickThr=(sc,base,step,tag)=>{
    const C=[];
    for(let j=-4;j<=4;j++){ const t=Math.round(base+step*j); if(t<1||t>254) continue;
      const mk=new Uint8Array(N); for(let y=Y0;y<Y1;y++) for(let x=X0;x<X1;x++){ const i=y*w+x; if(sc[i]>=t) mk[i]=1; }
      C.push({t,n:segment(mk,tag[0]==='w').valid.length}); }
    let best=null;
    for(let i=1;i<C.length-1;i++){
      const v=(Math.abs(C[i+1].n-C[i].n)+Math.abs(C[i].n-C[i-1].n))/Math.max(1,C[i].n), dd=v+Math.abs(C[i].t-base)/step*.012;
      if(!best||dd<best.d) best={t:C[i].t,d:dd}; }
    const t=best?best.t:base; info.thrScan=C.map(c=>c.t+':'+c.n).join(' '); info.thr=t;
    return t;
  };
  let wat= o.deteccion==='auto'||o.deteccion==='dark' ? waterScore(d,w,h,X0,X1,Y0,Y1) : null;
  if(wat){
    const t0w=pickThr(wat.v,Math.round(128-.2*wat.st),Math.max(1,.05*wat.st),'w'+o.deteccion);
    const thr=Math.round(t0w-o.sensibilidad*.03*wat.st/9); let on=0;
    for(let y=Y0;y<Y1;y++) for(let x=X0;x<X1;x++){ const i=y*w+x; if(wat.v[i]>=thr){ mask[i]=1; on++; } }
    if(on<roiA*.002 || on>roiA*.4){ mask.fill(0); wat=null; }   // no hay peces de otro tono: se usa lo oscuro
    else info.water=true;
  }
  if(!wat){
    const sc=bgScore(d,w,h,info,o.deteccion);
    const tb=pickThr(sc,Math.round(BG_T*255),9,'b'+o.deteccion);
    const thr=Math.min(230,Math.max(12,Math.round(tb-o.sensibilidad*.3)));
    let on=0;
    for(let y=Y0;y<Y1;y++) for(let x=X0;x<X1;x++){ const i=y*w+x; if(sc[i]>=thr){ mask[i]=1; on++; } }
    if(on<roiA*0.0005) info.poco_contraste=true;
  }
  const {L,valid}=segment(mask);

  let ref=o.refFrac ? o.refFrac*N : (median(valid.map(b=>b.area))||1);
  // tamaños muy dispares (de costado, unos más cerca): manda la forma; parejos (bandeja): manda la superficie
  let fishVar=false, topView=!!info.water;
  if(valid.length>=3 && !info.water){
    const as=valid.map(b=>b.area).sort((a,c)=>a-c), p70=as[Math.min(as.length-1,Math.floor((as.length-1)*.7+.5))];
    const low=as.filter(a=>a<=p70), mu=low.reduce((a,c)=>a+c,0)/low.length, cv=Math.sqrt(low.reduce((a,c)=>a+(c-mu)**2,0)/low.length)/mu;
    fishVar=cv>.25;
    if(fishVar && valid.length>=4){
      for(const b of valid) b.ang=blobShape(L.lab,w,b).ang;
      const horiz=valid.filter(b=>Math.abs(Math.sin(b.ang))<.42).length/valid.length;
      if(horiz<.7){ fishVar=false; topView=true; info.vista_superior_dispar=true; }
    }
    info.tamanos_dispares=fishVar;
    if(!o.refFrac && fishVar) ref=p70;
  }
  // desde arriba con tamaños dispares: cada mancha se compara con sus vecinas más cercanas
  if(topView && valid.length>=4 && !o.refFrac){
    const mA=wmed(valid.map(b=>b.area))*.6, whole=valid.filter(q=>q.area>=.5*mA);
    for(const b of valid){
      const nb=whole.filter(q=>q!==b).map(q=>[(q.cx-b.cx)**2+(q.cy-b.cy)**2,q.area]).sort((p,q)=>p[0]-q[0]).slice(0,8).map(q=>q[1]);
      b.refL=nb.length>=3?quant(nb,.4):mA; }
    const Bs=valid.map(b=>(b.B=blobDist(L.lab,w,b)).mx), tD=median(Bs);
    for(const b of valid){ b.cores=blobCores(b.B,.6*tD,.85*tD); b.cs=blobCores(b.B,.5*b.B.mx,.8*b.B.mx); delete b.B;
      const sh=blobShape(L.lab,w,b); b.el=sh.el; b.fill=sh.fill; }
    const el0=quant(valid.map(b=>b.el),.35)||1; for(const b of valid) b.eR=b.el/el0;
  }
  if(valid.length>=3 && !topView){
    const Bs=valid.map(b=>(b.B=blobDist(L.lab,w,b)).mx), tD=median(Bs);
    for(const b of valid){ b.cores=blobCores(b.B,.6*tD,.85*tD); b.cs=blobCores(b.B,.5*b.B.mx,.8*b.B.mx); b.mx=b.B.mx; delete b.B; }
    if(fishVar){
      for(const b of valid){ const sh=blobShape(L.lab,w,b); b.el=sh.el; b.fill=sh.fill; b.k=sh.k; b.th=b.mx/sh.len; b.h2=sh.h2; b.len=sh.len; }
      const el0=quant(valid.map(b=>b.el),.35)||1, k0=quant(valid.map(b=>b.k),.35)||1, th0=median(valid.map(b=>b.th))||1, medA=median(valid.map(b=>b.area));
      for(const b of valid){ b.eR=b.el/el0; b.kq=b.k/k0; b.tq=b.th/th0; b.medA=medA; }
    }
  }
  // la parte más oscura de cada pez (los ojos) casi no se tapa en un grupo encimado → segunda estimación
  let dk=null, refDk=0;
  if(valid.length>=3){
    const need=new Uint8Array(L.n+1); for(const b of valid) need[b.id]=1;
    const lab=L.lab, hf=new Uint32Array(256), hb=new Uint32Array(256); let nf=0, nb=0;
    for(let i=0,j=0;i<N;i++,j+=4){ const Yv=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8; if(need[lab[i]]){ hf[Yv]++; nf++; } else if(!lab[i]){ hb[Yv]++; nb++; } }
    const pct=(hh,n,q)=>{ let a=0; for(let v=0;v<256;v++){ a+=hh[v]; if(a>=n*q) return v; } return 255; };
    const Te=pct(hf,nf,.08), bgY=pct(hb,nb,.5);
    if(Te<=bgY*.45){
      dk=new Float64Array(L.n+1);
      for(let i=0,j=0;i<N;i++,j+=4) if(need[lab[i]] && ((d[j]*77+d[j+1]*150+d[j+2]*29)>>8)<=Te) dk[lab[i]]++;
      refDk=median(valid.filter(b=>b.area>ref*.7 && b.area<ref*1.3).map(b=>dk[b.id]).filter(v=>v>0));
      if(refDk<12) dk=null;
    }
    if(fishVar){
      const Tq=pct(hf,nf,.015);
      if(Tq<=bgY*.35) for(const b of valid) b.eyes=countEyes(d,lab,w,b,Tq+4,b.len);
    }
  }
  for(const b of valid){
    b.rel=b.area/(b.refL||ref);
    b.est=1; b.lo=b.hi=1;
    const c=o.fishK||1, ra=b.rel, re= dk&&refDk&&ra>=1.15 ? dk[b.id]/refDk : 0, co=b.cores||1;
    if(fishVar){ const r=fishShapeEst(b,o.fishEl||1.3); b.est=r.e; b.lo=r.lo; b.hi=r.hi; }
    else if(b.refL){
      if(ra<1.2) b.cs=1;
      const rc=ra*c, thick=b.eR>=1.35 || b.fill<.5, neck=b.cs>=2;
      const cross=b.eR>=2 && rc>=1.1;
      b.est=Math.max(1, b.cs, rc>=1.55&&thick || cross ? Math.max(2,Math.round(rc/1.1)) : 1);
      b.lo= b.est>1 && !neck && !cross && rc<2.4 ? 1 : b.est;
      b.hi= b.est>1 ? Math.max(b.est,Math.round(rc*1.15)) : (rc>=1.6 && (b.eR>=1.25 || b.fill<.5)) || (b.eR>=1.6 && rc>=.85) ? 2 : 1;
    }
    else b.est=Math.max(1, co, ra>=1.45?Math.max(2,Math.round(ra*c)):1, re>=1.6?Math.round(re):1);
    if(b.est>1 && !fishVar && !b.refL){ const unc=o.fishK?1.15:1.35;
      b.lo=Math.max(2,Math.min(b.est,Math.round(Math.min(ra*c,re||ra*c)/1.15)));
      b.hi=Math.max(b.est,Math.round(Math.max(ra*c,re)*unc)); }
  }
  // orden de lectura: por filas de arriba a abajo y de izquierda a derecha
  const rowTol=Math.max(4,1.2*Math.sqrt(ref/Math.PI));
  valid.sort((a,c)=>a.cy-c.cy);
  let row=0, rowY=-1e9; for(const b of valid){ if(b.cy-rowY>rowTol){ row++; rowY=b.cy; } b.row=row; }
  valid.sort((a,c)=>a.row-c.row || a.cx-c.cx);
  const puntos=[], grupos=[];
  valid.forEach((b,gi)=>{
    for(const [x,y] of blobPoints(d,L.lab,w,b,b.est)) puntos.push({x,y,g:gi,n:b.est});
    grupos.push({g:gi,cx:b.cx,cy:b.cy,area:b.area,n:b.est,lo:b.lo,hi:b.hi,x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1});
  });
  const rango={lo:valid.reduce((a,b)=>a+b.lo,0), hi:valid.reduce((a,b)=>a+b.hi,0)};
  info.manchas=valid.length; info.grupos=valid.filter(b=>b.est>1).length;
  return {metodo:METODO, opciones:o, ancho:w, alto:h, puntos, grupos, rango, info, ms:Date.now()-t0};
}
