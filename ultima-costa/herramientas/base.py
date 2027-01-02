import numpy as np, json, sys
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
rng=np.random.default_rng(5)
B=json.load(open('esqueleto.json')); BN=[b[0] for b in B['bones']]; BI={n:i for i,n in enumerate(BN)}
_n=gaussian_filter(rng.standard_normal((64,64,64)),1.6,mode='wrap'); _n/=_n.std()
def noi(x,y,z,lx,ly=None,lz=None,o=0):
    ly=ly or lx; lz=lz or lx; k=5.0
    c=np.stack([np.ravel(np.broadcast_to(x,x.shape))/lx*k+o*7.3,np.ravel(y)/ly*k+o*3.1,np.ravel(z)/lz*k+o*11.7])
    return map_coordinates(_n,c,order=1,mode='grid-wrap').reshape(x.shape)
S=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def sm(a,b,k): return -su(-a,-b,k)   # interseccion suave
def resta(a,b,k=.4): return sm(a,-b,k)
def cap(x,y,z,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=np.array(a,float); b=np.array(b,float); d=b-a; L=d@d
    t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/L,0,1)
    return np.sqrt((x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def eli(x,y,z,c,r):
    q=np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2); g=np.sqrt(((x-c[0])/r[0]**2)**2+((y-c[1])/r[1]**2)**2+((z-c[2])/r[2]**2)**2)+1e-6
    return q*(q-1)/g
def caja(x,y,z,c,h,r=.5,rx=0,ry=0,rz=0):
    X,Y,Z=x-c[0],y-c[1],z-c[2]
    if rz: X,Y=X*np.cos(rz)+Y*np.sin(rz),-X*np.sin(rz)+Y*np.cos(rz)
    if rx: Y,Z=Y*np.cos(rx)+Z*np.sin(rx),-Y*np.sin(rx)+Z*np.cos(rx)
    if ry: X,Z=X*np.cos(ry)+Z*np.sin(ry),-X*np.sin(ry)+Z*np.cos(ry)
    a,b,c2=np.abs(X)-h[0]+r,np.abs(Y)-h[1]+r,np.abs(Z)-h[2]+r
    return np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2+np.maximum(c2,0)**2)+np.minimum(np.maximum(a,np.maximum(b,c2)),0)-r
def cil(x,y,z,a,b,r,rd=.3):
    a=np.array(a,float); b=np.array(b,float); d=b-a; L=np.linalg.norm(d); d/=L
    t=(x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2]; q=np.sqrt(np.maximum((x-a[0])**2+(y-a[1])**2+(z-a[2])**2-t*t,0))-r+rd; w=np.abs(t-L/2)-L/2+rd
    return np.sqrt(np.maximum(q,0)**2+np.maximum(w,0)**2)+np.minimum(np.maximum(q,w),0)-rd
# ---- torso por secciones
ZT=[86,96,104,113,122,131,139,146,151,156]
def torso(x,y,z,AW=(15,16.2,15.4,14.3,15.3,17,17.8,15.5,9.5,7),AD=(10,11.2,10.6,10.2,10.8,11.9,12,10.6,8,6.8),CY=(0,.3,0,-.6,-1.2,-1.8,-2.4,-3.6,-5,-5.3),p=2.5):
    a=np.interp(z,ZT,AW); b=np.interp(z,ZT,AD); c=np.interp(z,ZT,CY)
    q=(np.abs(x/a)**p+np.abs((y-c)/b)**p)**(1/p)
    return (q-1)*np.minimum(a,b)*.95
def brazo(ax,y,z,r0=7.4,r1=6,r2=4.8,a=15,b=67):
    return su(cap(ax,y,z,(a,-5.6,146.6),(44,-5.7,147.9),r0,r1),cap(ax,y,z,(44,-5.7,147.9),(b,-5.7,147.9),r1,r2),2)
def pierna(ax,y,z,r0=10.3,r1=7.8,r2=6.6,zb=12):
    return su(cap(ax,y,z,(9.6,.2,95),(9.8,1.8,57.5),r0,r1),cap(ax,y,z,(9.8,1.8,57.5),(9.8,-2.4,zb+r2),r1,r2),3)
# ---- pesos
def pesos(x,y,z,modo='auto'):
    n=len(x); W=np.zeros((n,len(BN)))
    if modo=='cab': W[:,BI['Head']]=1; return W
    ax=np.abs(x); R=x>0
    ar=np.maximum(S(ax,19,25)*S(z,122,134),S(ax,13,21)*S(z,134,141)); cl=S(ax,5,14)*S(z,138,147)*(1-ar)*.75
    def lado(w,nm):
        W[:,BI['Right'+nm]]+=w*R; W[:,BI['Left'+nm]]+=w*~R
    fo=S(ax,39.5,48.5); ha=S(ax,66,70)
    lado(ar*(1-fo),'Arm'); lado(ar*fo*(1-ha),'ForeArm'); m=ar*ha
    if modo=='mano':
        dd={'Thumb':['Thumb1','Thumb2','Thumb3'],'Index':['Index1','Index2','Index3'],'Middle':['Middle1','Middle2','Middle3'],'Ring':['Ring1','Ring2','Ring3'],'Pinky':['Pinky1','Pinky2']}
        P={'Index':-2.9,'Middle':-5.8,'Ring':-8.9,'Pinky':-11.4}; J={'Index':(82.3,86,88.7),'Middle':(82.2,85.8,88.5),'Ring':(80.9,83.8,86),'Pinky':(79.4,81.5)}
        for s,M in(('Right',R),('Left',~R)):
            pd=(y>-2.6)&(z<146.2)&(ax<82.5)|(y>-1.0)
            f=np.stack([np.abs(y-P[k]) for k in P]); wi=f.argmin(0)
            for k,nm in enumerate(P):
                q=M&~pd&(wi==k); j=J[nm]; base=m*q; t=S(ax,j[0]-1.3,j[0]+1.3); t2=S(ax,j[1]-.9,j[1]+.9); t3=S(ax,j[2]-.9,j[2]+.9) if len(j)>2 else 0*ax
                W[:,BI[s+'Hand']]+=base*(1-t); W[:,BI[s+'Hand'+nm+'1']]+=base*t*(1-t2); W[:,BI[s+'Hand'+nm+'2']]+=base*t2*(1-t3)
                if len(j)>2: W[:,BI[s+'Hand'+nm+'3']]+=base*t3
            q=M&pd; t=S(ax,71.5,74); t2=S(ax,75,77); W[:,BI[s+'Hand']]+=m*q*(1-t); W[:,BI[s+'HandThumb1']]+=m*q*t*(1-t2); W[:,BI[s+'HandThumb2']]+=m*q*t2
    else: lado(m,'Hand')
    lado(cl,'Shoulder'); r=1-ar-cl
    le=1-S(z,90,105); an_=np.interp(z,[80,96],[.5,4]); c=S(x/an_,-1,1); kn=1-S(z,52.5,62); an=1-S(z,10,17); to=S(y,9.5,14)*(z<11)
    for s,w in(('Right',c),('Left',1-c)):
        w=w*le*r; W[:,BI[s+'UpLeg']]+=w*(1-kn); W[:,BI[s+'Leg']]+=w*kn*(1-an); W[:,BI[s+'Foot']]+=w*kn*an*(1-to); W[:,BI[s+'ToeBase']]+=w*kn*an*to
    r=r*(1-le); C=[('Hips',0),('Spine',S(z,106,116)),('Spine1',S(z,118,128)),('Spine2',S(z,130,141)),('Neck',S(z,151.5,156)*(ax<9)),('Head',S(z,157,160)*(ax<9))]
    for i,(nm,t) in enumerate(C):
        nx=C[i+1][1] if i+1<len(C) else 0; a=1 if i==0 else t; W[:,BI[nm]]+=r*a*(1-nx)
    return W
class Parte:
    def __init__(s,f,bb,res,col,mat,tri,w='auto',lod=.27,sim=False): s.f,s.bb,s.res,s.col,s.mat,s.tri,s.w,s.lod=f,bb,res,col,mat,tri,w,lod
    def malla(s):
        a,b=np.array(s.bb[0],float),np.array(s.bb[1],float); n=np.ceil((b-a)/s.res).astype(int)+1
        g=[a[i]+np.arange(n[i])*s.res for i in range(3)]; X,Y,Z=np.meshgrid(*g,indexing='ij'); F=s.f(X,Y,Z).astype(np.float32)
        F[[0,-1]]=np.maximum(F[[0,-1]],.5);F[:,[0,-1]]=np.maximum(F[:,[0,-1]],.5);F[:,:,[0,-1]]=np.maximum(F[:,:,[0,-1]],.5)
        v,t,_,_=marching_cubes(F,0,spacing=(s.res,)*3); v=v+a; e=s.res*.7
        f=lambda d:s.f(v[:,0]+d[0],v[:,1]+d[1],v[:,2]+d[2])
        N=np.stack([f((e,0,0))-f((-e,0,0)),f((0,e,0))-f((0,-e,0)),f((0,0,e))-f((0,0,-e))],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        # orientacion de los triangulos segun la normal
        A,Bb,C=v[t[:,0]],v[t[:,1]],v[t[:,2]]; fl=(np.cross(Bb-A,C-A)*N[t[:,0]]).sum(1)<0; t[fl]=t[fl][:,::-1]
        return v,t,N
def hornea(nombre,partes):
    import os,struct
    M=[(p,*p.malla()) for p in partes]; cab=[]; buf=[]
    def dist(v,menos=None):
        d=np.full(len(v),99.)
        for p in partes:
            if p is menos: continue
            a,b=np.array(p.bb[0])-9,np.array(p.bb[1])+9; q=((v>a)&(v<b)).all(1)
            if q.any(): d[q]=np.minimum(d[q],p.f(v[q,0],v[q,1],v[q,2]))
        return d
    for p,v,t,N in M:
        hid=dist(v,p)<-.55; t=t[~hid[t].all(1)]
        ao=np.ones(len(v)); k=.0
        for h,w in((1.2,.3),(3,.3),(6.5,.28)): ao-=w*np.clip(1-dist(v+N*h)/h,0,1)
        ao=np.clip(ao,.25,1); c,m=p.col(v[:,0],v[:,1],v[:,2],N); c=np.broadcast_to(c,(len(v),3)).copy(); m=np.broadcast_to(m if m is not None else p.mat,(len(v),))
        W=pesos(v[:,0],v[:,1],v[:,2],p.w); o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True)
        cab.append(dict(nv=len(v),nt=len(t),tri=p.tri,lod=p.lod))
        for a,T in((v,'f4'),(N,'f4'),(c,'f4'),(ao,'f4'),(m,'f4'),(o,'u4'),(w,'f4'),(t,'u4')): buf.append(np.ascontiguousarray(a).astype(T).tobytes())
    open(f'{nombre}.raw','wb').write(b''.join(buf)); json.dump(cab,open(f'{nombre}.json','w')); print(nombre,[(c['nt'],c['tri']) for c in cab],flush=True)
def H(h): return (np.array([h>>16&255,h>>8&255,h&255])/255.)**2.2
def mix(a,b,t): t=np.asarray(t)[:,None]; return a*(1-t)+b*t
