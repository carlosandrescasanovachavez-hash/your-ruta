from base import *
TELA,CAMO,LONA,PIEL,DURO,METAL,VIDRIO,LANA,CUERO=range(9)
def liso(c,var=.06,l=9): 
    c=H(c) if isinstance(c,int) else c
    return lambda x,y,z,N:(c*(1+var*noi(x,y,z,l)[:,None]),None)
def pliegues(x,y,z,a=1.0):
    ax=np.abs(x); f=0
    r=lambda n:(1-np.minimum(np.abs(n)*1.35,1))**1.4
    br=S(ax,18,25)*S(z,134,140); co=np.exp(-((ax-44)/9)**2); 
    f=f+br*(.45+.8*co)*(r(noi(x,y,z,7.5,14,14,1))-.45)
    le=1-S(z,92,98); kn=np.exp(-((z-57)/11)**2); to=np.exp(-((z-24)/8)**2); ing=np.exp(-((z-90)/9)**2)
    f=f+le*(.35+.55*kn+1.1*to+.5*ing)*(r(noi(x,y,z,15,15,8,2))-.45)
    tr=(1-br)*(1-le); f=f+tr*.55*(r(noi(x,y,z,16,16,10,3))-.45)
    return f*a
# ---------- miembros con forma: deltoide, biceps, codo, antebrazo; muslo, rodilla, gemelo
def brazoA(ax,y,z,h,b,g=1.):
    zc=np.interp(ax,[15,44,67],[146.6,147.9,147.9]); R=np.interp(ax,[12,19,25,34,40,45,51,57,b],[h*.9,h,h*.93,h*.8,h*.7,4.75*g,4.75*g,4.35*g,3.75*g])
    R=R+.35*np.exp(-((ax-32)/6)**2)*S(z-zc,-1,4); q=np.sqrt((y+5.65)**2+((z-zc)*.97)**2)-R
    return np.maximum(q*.93,np.maximum(11-ax,ax-b-1))
def piernaA(ax,y,z,k=1.,g=1.):
    zs=[13,18,26,36,45,52,58,66,80,95]; cx=np.interp(z,[13,58,95],[9.9,9.7,9.5]); cy=np.interp(z,zs,[-2.6,-2.6,-2.5,-2.3,-1.4,0,1.6,1.5,.6,0]); R=np.interp(z,zs,[6.4,6.3,5.9,6.7,6.9,6.5,6.7,7.6,9.2*k,10*k])*g
    return np.maximum((np.sqrt((ax-cx)**2+((y-cy)*.95)**2)-R)*.93,np.maximum(13-z,z-98))
# ---------- cuerpo
def cuerpo(c_ch,c_pa,mat=CAMO,mp=None,ancho=1.,grosor=1.,puno=66.5,bolsillos=True,falda=92,capucha=False,tri=3600,ralla=None,cierre=None,cuello=True,c_cu=None,hombro=6.7,remango=None):
    mp=mat if mp is None else mp; AW=np.array((15,16.2,15.6,14.6,15.3,16.8,17.4,15.2,9.5,7))*ancho; AD=np.array((10.2,11.4,10.9,10.6,11,12,12,10.4,8,6.6))*grosor
    def f(x,y,z):
        ax=np.abs(x); w=pliegues(x,y,z)
        t=torso(x,y,z,AW,AD); t=sm(t,falda-z,1.2); t=sm(t,z-153.5,2)
        b=brazoA(ax,y,z,hombro,puno-1.5,grosor); b=su(b,cap(ax,y,z,(puno-5,-5.7,147.9),(puno-3,-5.7,147.9),4.25*grosor,4.1*grosor),.7); b=sm(b,ax-puno,.8)
        if remango: b=np.where(ax>remango,99,su(sm(b,ax-remango+.6,.5),np.maximum(cap(ax,y,z,(remango-4,-5.7,147.9),(remango-1,-5.7,147.9),5.7*grosor),np.abs(ax-remango+2.5)-2.6),.8))
        s=su(t,b,5)
        pe=eli(x,y,z,(0,-.2,97),(15.6*ancho,10.9,11)); l=piernaA(ax,y,z,ancho,grosor**.5); l=su(l,eli(ax,y,z,(9.8,-2,20),(7.3,7.5,4)),1.6); l=sm(l,np.where(z<90,.9-ax,.9-ax-(z-90)*.6),1.5); p=su(pe,l,4); p=sm(p,15.5-z,.8)
        if bolsillos:
            p=su(p,caja(ax,y,z,(17.6*ancho,.4,74),(1.6,5.8,7.5),1.3,ry=-.05),.8); p=su(p,caja(ax,y,z,(18.3*ancho,.4,79.8),(1.7,6.1,2.1),.9,ry=-.05),.3)
        d=su(s,p,.7)
        if cuello: d=su(d,np.maximum(np.maximum(eli(x,y,z,(0,-5,154),(8.3,8.2,7.6)),-eli(x,y,z,(0,-4.6,157.5),(6.8,6.8,9))),np.maximum(150-z,z-158.5)),.8)
        if capucha: d=su(d,np.maximum(eli(x,y,z,(0,-10.2,153),(11.5,7.5,6.5)),-eli(x,y,z,(0,-6,160),(7.6,7.6,9))),2)
        return d-w*(.8+.5*np.exp(-((ax-44)/7)**2))
    cc,cp=H(c_ch),H(c_pa); cu=H(c_cu) if c_cu else cc*.9
    def col(x,y,z,N):
        ax=np.abs(x); pa=(z<falda+.3)&(ax<30)|(z<falda+4)&(torso(x,y,z,AW,AD)<-1.2); n=noi(x,y,z,12)
        c=np.where(pa[:,None],cp,cc)*(1+.07*n[:,None]); m=np.where(pa,mp,mat).astype(float)
        c=np.where(((z>153)&(ax<9))[:,None],cu,c); c=np.where(((ax>puno-3.4)&(z>120))[:,None],c*.72,c)
        if cierre: c=np.where(((ax<.75)&(y>0)&(z>falda)&(z<157))[:,None],H(cierre),c)
        if ralla: c=ralla(x,y,z,ax,pa,c)
        su_=1-S(z,14,46); c=c*(1-.35*su_*np.clip(.5+.5*n,0,1))[:,None]+H(0x6b5a42)*(.22*su_*np.clip(.5+.5*n,0,1))[:,None]
        return c,m
    return Parte(f,((-73,-22,13),(73,22,162)),.95,col,mat,tri)
def antebrazos(c=0xb98a68,a=43,tri=260,tat=None):
    f=lambda x,y,z:su(cap(np.abs(x),y*1.06+.34,z,(a,-5.7,147.9),(52,-5.7,147.9),4.0,4.35),cap(np.abs(x),y,z*1.08-11.83,(52,-5.7,147.9),(69,-5.7,147.9),4.25,2.75),2.5)
    k=H(c)
    def col(x,y,z,N):
        q=k*(1+.05*noi(x,y,z,6)[:,None]); 
        if tat: q=np.where((np.abs(noi(x,y,z,7,7,7,5))<.22)[:,None]&(x<0)[:,None],H(tat)*.6+q*.25,q)
        return q,None
    return Parte(f,((-71,-12,141),(71,1,154)),.7,col,PIEL,tri)
def botas(c,suela=0x17150f,tri=620,alto=25):
    def f(x,y,z):
        ax=np.abs(x); u=ax-9.9-np.clip(y+3,0,30)*.13
        d=cap(ax,y,z,(9.8,-2.6,13),(9.8,-2.2,alto-3),5.6,6.3); d=sm(d,z-alto,.8)
        d=su(d,cap(u,y,z,(0,-3,6.4),(0,7,5),5,4.6),3); d=su(d,eli(u,y,z,(0,12.5,4.2),(5,7.6,4.3)),2.5); d=su(d,cap(u,y,z,(0,-5.6,5),(0,-4.5,11),4.6,4.9),2)
        d=sm(d,1.4-z,.5)
        so=caja(u,y,z,(0,3.2,1.5),(5.1,14.6,1.5),.7); so=np.maximum(so,np.sqrt((u/5.4)**2+((y-3.2)/16)**4)*5-5); so=resta(so,np.maximum(np.abs(((y+40)%2.6)-1.3)-.45,z-.7),.1)
        co=np.maximum(np.abs(((z-8+ (y-6)*.0)%1.9)-.95)-.45,np.maximum(np.abs(u)-2.7,2-y)); d=d-.35*(co<0)*(z>7.5)
        return su(d,so,.4)
    k,s=H(c),H(suela)
    def col(x,y,z,N): 
        b=np.clip(1-z/16,0,1); q=k*(1+.1*noi(x,y,z,5)[:,None]); q=mix(q,H(0x6b5a42),b*.45); return np.where((z<3)[:,None],s,q),None
    return Parte(f,((-22,-12,-.6),(22,23,alto+1)),.7,col,CUERO,tri)
DED=[('I',-2.9,82.3,90.6,1.12),('M',-5.8,82.2,91.4,1.15),('A',-8.9,80.9,89.6,1.1),('P',-11.4,79.4,86.6,.98)]
def manos(c,c2=None,dedos=None,tri=1500,piel=False):
    def f(x,y,z):
        ax=np.abs(x); d=su(caja(ax,y,z,(75.6,-6.6,147.9),(5.6,4.5,1.75),1.5),cap(ax,y,z,(66,-5.7,147.9),(70.5,-5.9,147.9),3.6,3.3),2.2)
        d=su(d,eli(ax,y,z,(73.5,-3.6,146.6),(4.4,2.8,2.4)),1)
        q=99
        for _,Y,a,b,r in DED: q=np.minimum(q,cap(ax,y,z,(a-3,(Y+6.6)*.85-6.6,147.9),(b,Y,147.3),r+.18,r-.12))
        q=np.minimum(q,su(cap(ax,y,z,(72.3,-3.6,146),(75.6,-1.6,144.4),1.5,1.35),cap(ax,y,z,(75.6,-1.6,144.4),(79.6,.4,142.2),1.3,1.1),.5))
        d=su(d,q,.75)
        if not piel: d=su(d,np.maximum(cap(ax,y,z,(64.5,-5.7,147.9),(69,-5.7,147.9),4.1,3.7),np.abs(ax-67)-2.4),.3); d=su(d,caja(ax,y,z,(80.3,-6.7,149.6),(1.5,4.6,.7),.6),.4)
        return d
    k=H(c); k2=H(c2) if c2 else k*.6
    def col(x,y,z,N):
        ax=np.abs(x); q=np.broadcast_to(k,(len(x),3)).copy(); m=np.full(len(x),float(PIEL if piel else TELA))
        if not piel:
            g=((z>149.4)&(ax>78)&(ax<82.5))|(N[:,2]<-.35)&(ax>70)|(ax<69.3)&(ax>65); q=np.where(g[:,None],k2,q); m=np.where(g,CUERO,m)
            if dedos: d=(ax>84.2)|(y>-1.3)&(ax>76.8); q=np.where(d[:,None],H(dedos),q); m=np.where(d,PIEL,m)
        return q*(1+.05*noi(x,y,z,5)[:,None]),m
    return Parte(f,((-93,-14,139),(-63.5,3,153)),.5,col,TELA,tri//2,'mano',.2),Parte(f,((63.5,-14,139),(93,3,153)),.5,col,TELA,tri//2,'mano',.2)
# ---------- cabeza
def cara_sdf(x,y,z,fem=0):
    ax=np.abs(x); g=1-.05*fem
    d=su(eli(x,y,z,(0,-2.3,172.6),(7.7*g,9.7,8.6)),eli(x,y,z,(0,1.9,164.6),(5.9*g,7.1,7.4)),3.5)
    d=su(d,cap(ax,y,z,(1.6,7.2,173),(4.6,5.7,172.9),1.3,1.0),1.3); d=su(d,eli(ax,y,z,(4.2*g,5.0,167.6),(2.1,2,1.9)),3)
    d=resta(d,eli(ax,y,z,(3.1,9.1,170.7),(2,1.9,1.35)),1.3)
    n=su(cap(x,y,z,(0,8.1,171.6),(0,10.5-.4*fem,167),.85,1.25),eli(ax,y,z,(1.15,8.9,166.5),(1.05,1.15,.85)),.7); d=su(d,n,.9)
    d=su(d,eli(x,y,z,(0,7.9,163.6),(2.5,1.25,.62)),.5); d=su(d,eli(x,y,z,(0,7.9,162.5),(2.1,1.35,.7)),.5); d=resta(d,eli(x,y,z,(0,9.5,163.02),(2.5,1.2,.13)),.25)
    d=su(d,eli(x,y,z,(0,6.9,159.6),(2.5-.5*fem,2.1,1.7)),1.6)
    d=su(d,eli(ax,y,z,(7.5*g,-1.8,169),(1.0,2,3.1)),.5); d=resta(d,eli(ax,y,z,(8.5*g,-1.3,169.2),(.7,1.1,1.9)),.4)
    d=su(d,cap(x,y,z,(0,-5.2,148),(0,-3.6,160),6.3-.9*fem,5.9-.8*fem),2.5)
    o=np.sqrt((ax-3.15)**2+(y-6.4)**2+(z-170.6)**2); pa=np.maximum(o-1.5,-np.maximum(np.abs(z-170.5-.06*(ax-3.1))-.56+.1*(ax-3.1)**2,6.2-y)); return np.minimum(su(d,pa,.35),o-1.28)
def cabeza(piel=0xb98a68,barba=None,cejas=0x2a1d14,ojos=0x3b2a1a,tri=1800,fem=0,labios=0x8a4f42,arrugas=0,barba_t=1,lod=.16,pelo=None):
    def f(x,y,z):
        d=cara_sdf(x,y,z,fem)
        if arrugas: d=d+.12*arrugas*S(z,172.5,174)*S(y,3,6)*np.cos(z*4.2)
        if barba:
            ax=np.abs(x); m=S(165.4+np.clip(ax-3.2,0,9)*.95-z,-.4,.8)*S(y+ (ax>5)*1.2,-2.5,1.0)*(z>155)
            bo=np.exp(-((ax/2.5)**2+((z-163.1)/.75)**2)**2); m=m*(1-bo)*(1-S(ax,6,7.1)*S(z,163,165)); d=d-m*barba_t*(.5+.16*noi(x,y,z,2.2,2.2,5,4)+.75*np.clip(162-z,0,3)/3)
        return d
    k=H(piel)
    def col(x,y,z,N):
        ax=np.abs(x); q=k*(1+.05*noi(x,y,z,3.5)[:,None]); q=mix(q,k*np.array([1.18,.78,.72]),.55*np.exp(-(((ax-4.6)/2.2)**2+((z-166.6)/2)**2))*(y>2)+.5*np.exp(-((ax/1.6)**2+((z-166.6)/1.3)**2))*(y>8))
        m=np.full(len(x),float(PIEL)); r=np.sqrt((ax-3.15)**2+(y-6.4)**2+(z-170.6)**2); o=(r<1.36)&(y>6.7)&(np.abs(z-170.5-.06*(ax-3.1))<.66)
        q=mix(q,k*.45,.6*np.exp(-(((ax-3.1)/1.9)**2+((z-170.8)/1.25)**2)**2)*(y>4)*(~o))
        q=np.where(o[:,None],H(0xa59d92),q); ir=np.hypot(ax-3.15,z-170.6); q=np.where((o&(ir<.66))[:,None],H(ojos),q); q=np.where((o&(ir<.34))[:,None],H(0x050505),q); m=np.where(o,VIDRIO,m)
        q=mix(q,H(labios),.75*np.exp(-((ax/2.3)**2+((z-163)/.95)**2)**3)*(y>6.5))
        ce=np.exp(-((z-(173+.25*np.minimum(ax-2.5,1.2)))/.55)**4)*S(ax,.9,1.5)*(1-S(ax,4.8,5.6))*(y>3); q=mix(q,H(cejas),.9*ce)
        if barba:
            b=S(165.5+np.clip(ax-3.2,0,9)*.95-z,-.5,.9)*S(y+(ax>5)*1.2,-2.6,.6)*(z>154.5)*(1-S(ax,6.6,7.4)*S(z,164,166))*(1-np.exp(-((ax/2.4)**2+((z-163.05)/.7)**2)**2)); b=b*(1-.75*S(155.5-z,-2,1)); bb=H(barba); q=mix(q,bb*(1+.35*noi(x,y,z,.9,.9,4,6)[:,None]),b*.95); m=np.where(b>.5,LANA,m)
        if pelo is not None: 
            h=np.maximum(S(z,174.,175.),S(-y-1.2+.25*(z-170),0,1)*S(z+.5*y,154,156.5))*(~((ax>7.2)&(z<172.4)&(y>-4.2))); q=mix(q,H(pelo)*(1+.3*noi(x,y,z,1,1,5,8)[:,None]),h); m=np.where(h>.5,LANA,m)
        return q,m
    return Parte(f,((-9.8,-14,149),(9.8,13,183)),.34,col,PIEL,tri,'auto',lod)
def pasamontana(c,tri=500,ojos=True,piel=0xa67a5c,pint=None,lod=.3,mat=TELA,z0=147.5):
    """tela pegada a la cabeza, con abertura de ojos pintada"""
    def f(x,y,z):
        d=su(eli(x,y,z,(0,-2.3,172.6),(8.1,10.1,9)),eli(x,y,z,(0,1.7,164.8),(6.5,7.6,8)),3.5); d=su(d,cap(x,y,z,(0,8.2,171),(0,10,166.6),1.3,1.7),2); d=resta(d,eli(np.abs(x),y,z,(3.2,10.2,170.8),(2.1,2,1.4)),1.2)
        d=su(d,cap(x,y,z,(0,-5.2,148),(0,-3.6,160),7,6.5),2.5); return d-.22*(1-np.minimum(np.abs(noi(x,y,z,9,9,4,3))*1.6,1))*(1-S(z,160,166))
    k=H(c)
    def col(x,y,z,N):
        q=k*(1+.07*noi(x,y,z,5)[:,None]); m=np.full(len(x),float(mat)); ax=np.abs(x)
        if ojos:
            o=(((ax-3.1)/2.5)**2+((z-170.8)/1.35)**2<1)&(y>4); q=np.where(o[:,None],H(piel)*.5,q); e=(((ax-3.1)/1.15)**2+((z-170.7)/.62)**2<1)&(y>4); q=np.where(e[:,None],H(0xb9b2a6),q); p=(((ax-3.1)/.55)**2+((z-170.7)/.55)**2<1)&(y>4); q=np.where(p[:,None],H(0x120c08),q); m=np.where(o,PIEL,m)
        if pint: q=pint(x,y,z,ax,q)
        return q,m
    return Parte(f,((-9.5,-14,z0),(9.5,13.5,183.5)),.45,col,mat,tri,'auto',lod)
def cab(f,bb,res,col,mat,tri,lod=.25): return Parte(f,bb,res,col,mat,tri,'cab',lod)
def casco(c,tri=900,riel=0x17181a):
    def f(x,y,z):
        ax=np.abs(x); d=eli(x,y,z,(0,-2.4,172.3),(10.3,12.1,12)); co=168.2+4.6*S(y,-3,6)-1.6*S(ax,6,9.5)*(1-S(y,1,5))+2.2*S(-y,5,11)*0
        co=co+3.4*np.exp(-(((y+.6)/3.3)**4))*S(ax,7,9); d=sm(d,co-z,.5); d=resta(d,eli(x,y,z,(0,-2.4,172),(9.3,11.1,10.9)),.3)
        d=su(d,caja(ax,y,z,(10.1,-2.6,173.2),(.75,5.4,1.1),.4,ry=.1),.25); d=su(d,caja(x,y,z,(0,9.2,177.4),(2.1,1,2.3),.5,rx=.42),.3)
        d=su(d,caja(x,y,z,(0,-12.6,175),(3,1.4,2.6),.7,rx=-.3),.4); d=su(d,caja(ax,y,z,(4.6,-1,183.2),(2.1,3.4,.5),.3,ry=-.42),.3)
        return d
    k,r=H(c),H(riel)
    def col(x,y,z,N):
        ax=np.abs(x); q=k*(1+.08*noi(x,y,z,7)[:,None]); m=np.full(len(x),float(DURO)); g=(ax>9.95)&(np.abs(z-173.2)<1.7)&(np.abs(y+2.6)<6.2)|(y>7.6)&(ax<2.5)&(z>175)|(y<-11.2)&(ax<3.5)&(z>172); q=np.where(g[:,None],r,q)
        v=(np.abs(ax-4.6)<2.1)&(np.abs(y+1)<3.5)&(z>181); q=np.where(v[:,None],k*.55,q); m=np.where(v,LANA,m); return q,m
    return cab(f,((-12.5,-16,165),(12.5,12.5,185.5)),.5,col,DURO,tri)
def correas(c=0x1b1c1e,tri=150):
    f=lambda x,y,z:np.maximum(np.minimum(cap(np.abs(x),y,z,(8.1,-.6,169.8),(6.1,2.9,161.5),.8),cap(np.abs(x),y,z,(6.1,2.9,161.5),(0,4.2,157.6),.8)),-99)
    return cab(f,((-10,-4,155),(10,7,172)),.5,liso(c),LONA,tri)
def nvg(c=0x1a1c1e,vid=0x1f5a3a,tri=620,z0=171.6,y0=10.2):
    def f(x,y,z):
        ax=np.abs(x); d=99
        for X,a in((1.95,0),(5.1,.5)):
            dx=np.array([np.sin(a),np.cos(a),0]); o=np.array([X,y0,z0]); d=np.minimum(d,cil(ax,y,z,o-dx*1.2,o+dx*5.6,1.55,.25)); d=np.minimum(d,cil(ax,y,z,o+dx*3.6,o+dx*6.2,1.8,.25)); d=resta(d,cil(ax,y,z,o+dx*5.7,o+dx*7,1.35,.1),.1)
        d=su(d,caja(x,y,z,(0,y0+1.2,z0+1.5),(5.4,1.2,.7),.4),.4); d=su(d,caja(x,y,z,(0,y0+.3,z0+3.6),(1.2,1,2.8),.4,rx=.25),.4); return d
    k,v=H(c),H(vid)
    def col(x,y,z,N):
        ax=np.abs(x); q=np.broadcast_to(k,(len(x),3)).copy(); m=np.full(len(x),float(DURO)); g=(y>y0+4)&(N[:,1]>.8)&((np.hypot(ax-1.95,z-z0)<1.32)|(ax>5.5)&(np.hypot((ax-7.9)*.9,z-z0)<1.35)); q=np.where(g[:,None],v,q); return q,np.where(g,VIDRIO,m)
    return cab(f,((-11,5,167),(11,18.5,179.5)),.42,col,DURO,tri,.2)
def audifonos(c=0x23262a,c2=0x3c4238,mic=True,tri=700,ex=0,banda=True):
    def f(x,y,z):
        ax=np.abs(x); d=su(caja(ax,y,z,(9.3+ex,-1.9,169.2),(1.7,3.2,4.2),1.5),caja(ax,y,z,(10.5+ex,-1.9,169.2),(1.1,2.5,3.2),.9),.3); d=su(d,caja(ax,y,z,(8+ex,-1.9,169.2),(.9,3.6,4.6),.9),.2)
        if banda: d=np.minimum(d,np.maximum(np.abs(np.sqrt((x/(10.3+ex))**2+((z-171.5)/(12.1+ex))**2)-1)*10.5-.55,np.maximum(np.abs(y+1.9)-1.25,171-z)))
        if mic: d=np.minimum(d,np.minimum(cap(x,y,z,(9.9+ex,.5,166.5),(7,7.6,161.9),.38),cap(x,y,z,(7,7.6,161.9),(3.4,10.4,162),.38,.8)))
        return d
    a,b=H(c),H(c2)
    def col(x,y,z,N): ax=np.abs(x); return np.where(((ax>10+ex)&(z<174))[:,None],b,a)*(1+.05*noi(x,y,z,4)[:,None]),None
    return cab(f,((-13.5,-7,158),(13.5,12.5,186)),.45,col,DURO,tri)
def lentes(c=0x131416,vid=0x5a2f0c,tri=300,ex=0):
    def L(ax,y,z): return np.maximum(np.maximum(np.abs(np.sqrt((ax/8.4)**2+((y-1)/(9.1+ex))**2)-1)*8-.32,np.abs(z-170.8+.05*(ax-4))-(1.75-.07*np.clip(ax-1,0,9)+.0*ax)),np.maximum(3-y,-(np.hypot(ax,(z-168.9)*1.1)-1.35)))
    def f(x,y,z): ax=np.abs(x); return np.minimum(L(ax,y,z),caja(ax,y,z,(8.1,1.4,171.5),(.35,4,.5),.25))
    a,v=H(c),H(vid)
    def col(x,y,z,N): ax=np.abs(x); g=(y>3.4)&(ax>.9)&(z<172.1); return np.where(g[:,None],v,a),np.where(g,VIDRIO,DURO).astype(float)
    return cab(f,((-9.5,-4,166),(9.5,12.5,174.5)),.33,col,DURO,tri,.3)
# ---------- equipo
def chaleco(c,c_pl=None,tri=1300,z0=109,z1=147.5,gr=2.4,hombreras=None,ancho=1.,cintas=True,esp=True,parche=None,mat=LONA,c_h=None):
    AW=np.array((15,16.2,15.6,14.6,15.3,16.8,17.4,15.2,9.5,7))*ancho; AD=(10.2,11.4,10.9,10.6,11,12,12,10.4,8,6.6)
    def f(x,y,z):
        ax=np.abs(x); t=torso(x,y,z,AW,AD)-gr; t=np.maximum(t,np.maximum(z0-z,z-(z0+13)))
        p=caja(x,y,z,(0,11.2,(z0+z1)/2+1),(13.2,2.8,(z1-z0)/2-1),1.5,rx=.05); p=np.maximum(p,(ax*.62+(z-z1+1)*.78)-8.9)
        b=caja(x,y,z,(0,-14.2,(z0+z1)/2+2),(12.6,2.3,(z1-z0)/2),1.4,rx=-.03); b=np.maximum(b,(ax*.62+(z-z1-1)*.78)-8.4)
        d=su(su(t,p,1.2),b,1.2)
        hb=su(torso(x,y,z,AW,AD),brazo(ax,y,z),5); h=np.maximum(np.maximum(np.maximum(hb-1.7,-hb-.8),np.abs(ax-11+.22*np.clip(z-148,0,9))-3.6),140-z); d=su(d,h,1)
        if cintas: w=(np.abs(((z-z0)%5)-2.5)<1.25)&(z<z1-4); d=d-.16*w
        return d
    k=H(c); kp=H(c_pl) if c_pl else k; kh=H(c_h) if c_h else k*.9
    def col(x,y,z,N):
        ax=np.abs(x); w=(np.abs(((z-z0)%5)-2.5)<1.25)&(z<z1-4); q=np.where((np.abs(y)>10.4)[:,None]&(z<z1)[:,None],kp,k)*(1+.07*noi(x,y,z,8)[:,None]); q=np.where(w[:,None],q*.8,q); q=np.where(((z>z1-2)&(ax>6))[:,None],kh,q)
        if parche is not None: g=(ax<4.2)&(np.abs(z-z1+6.8)<2.2)&(y>12); q=np.where(g[:,None],parche(x,z-z1+6.8),q)
        return q,None
    return Parte(f,((-22,-19,z0-1.5),(22,17,159)),.8,col,mat,tri)
def cajas(L,c,tri,mat=LONA,res=.6,tapa=True,c_t=None,lod=.3):
    """bolsillos y fundas: (centro, mitades, giro z[, rx])"""
    bb=(np.min([np.array(l[0])-np.max(l[1])*1.2-1 for l in L],0),np.max([np.array(l[0])+np.max(l[1])*1.2+1 for l in L],0))
    def f(x,y,z):
        d=99
        for l in L:
            C,h,rz=l[0],l[1],l[2] if len(l)>2 else 0; rx=l[3] if len(l)>3 else 0; ry=l[4] if len(l)>4 else 0; d=np.minimum(d,caja(x,y,z,C,h,min(.9,min(h)*.8),rz=rz,rx=rx,ry=ry))
            if tapa: d=np.minimum(d,caja(x,y,z,(C[0],C[1],C[2]+h[2]*.62),(h[0]+.25,h[1]+.28,h[2]*.36),.5,rz=rz,rx=rx,ry=ry))
        return d
    k=H(c); kt=H(c_t) if c_t else k*.86
    def col(x,y,z,N):
        t=np.zeros(len(x),bool)
        for l in L: t|=(np.abs(z-l[0][2]-l[1][2]*.62)<l[1][2]*.36)&(np.hypot(x-l[0][0],y-l[0][1])<max(l[1][0],l[1][1])*1.5)
        return np.where((t&tapa)[:,None],kt,k)*(1+.07*noi(x,y,z,5)[:,None]),None
    return Parte(f,bb,res,col,mat,tri,'auto',lod)
def cargadores(xs,c,z=114.5,y=15.6,hh=6.2,tri=None,mag=0x16181a,w=3.05):
    P=[((x,y-abs(x)*abs(x)*.012,z),(w,1.9,hh),-x*.012) for x in xs]; M=[((x+e,y-abs(x)*abs(x)*.012,z+hh+.8),(w*.42,1.0,2.2),-x*.012) for x in xs for e in(-w*.48,w*.48)]
    return [cajas(P,c,tri or 90*len(xs)),cajas(M,mag,30*len(xs)*2//2,DURO,.5,False,lod=.2)]
def cinturon(c,heb=0x6d6f6c,z=100,ancho=1.,tri=300):
    AW=np.array((15,16.2,15.6,14.6,15.3,16.8,17.4,15.2,9.5,7))*ancho
    def f(x,y,z2): d=np.maximum(np.maximum(su(torso(x,y,z2,AW),eli(x,y,z2,(0,-.2,97),(15.6*ancho,10.9,11)),4)-1.7,np.abs(z2-z)-2.1),-su(torso(x,y,z2,AW),eli(x,y,z2,(0,-.2,97),(15.6*ancho,10.9,11)),4)-1); return su(d,caja(x,y,z2,(0,13.2,z),(2.6,.8,2.3),.4),.2)
    k,h=H(c),H(heb)
    def col(x,y,z2,N): g=(np.abs(x)<2.7)&(y>12.7); return np.where(g[:,None],h,k),np.where(g,METAL,LONA).astype(float)
    return Parte(f,((-21,-15,z-3.5),(21,16,z+3.5)),.7,col,LONA,tri)
def pistolera(c=0x1c1e20,lado=1,tri=420,mat=DURO):
    def f(x,y,z):
        u=x*lado; d=caja(u,y,z,(20.8,1.2,79),(1.7,3,8),1,rx=.05); d=su(d,caja(u,y,z,(21.2,-.6,88.5),(1.3,2,3.6),.6,rx=-.35),.3); d=su(d,caja(u,y,z,(19.1,0,82),(.9,5,7),.6),.3)
        a=np.sqrt((u-9.7)**2+(y-.6)**2); b=piernaA(np.abs(u),y,z); 
        for zc in(85.5,76): d=np.minimum(d,np.maximum(np.maximum(np.abs(b-.75)-.55,np.abs(z-zc)-1.35),1.1-u))
        return np.minimum(d,np.maximum(caja(u,y,z,(19.3,1.5,94),(.6,2,7),.3),-99))
    k=H(c)
    def col(x,y,z,N): u=x*lado; g=(u>20.5); return np.where(g[:,None],k,k*1.15+.004),np.where(g,mat,LONA).astype(float)
    return Parte(f,((-25,-13,66),(25,13,102)) ,.7,col,DURO,tri)
def rodilleras(c,tri=420,c2=0x1b1c1e):
    def f(x,y,z):
        ax=np.abs(x); d=eli(ax,y,z,(9.8,5.6,57.5),(5.3,4.4,7.6)); d=np.maximum(d,3.4-y); d=su(d,caja(ax,y,z,(9.8,9.6,57.8),(2.3,.9,3.4),.8,rx=-.0),.6)
        b=piernaA(ax,y,z); 
        for zc in(62.5,52): d=np.minimum(d,np.maximum(np.maximum(np.abs(b-.9)-.6,np.abs(z-zc)-1.1),1.1-ax))
        return d
    k,k2=H(c),H(c2)
    def col(x,y,z,N): g=y>5; return np.where(g[:,None],k,k2)*(1+.08*noi(x,y,z,4)[:,None]),np.where(g,DURO,LONA).astype(float)
    return Parte(f,((-20,-11,48),(20,14,67)),.7,col,DURO,tri)
def mochila(c,tri=420,h=12,gr=3,z=128,c2=None):
    def f(x,y,z2): 
        d=caja(x,y,z2,(0,-17.6,z),(9.6,gr,h),1.8); d=su(d,caja(x,y,z2,(0,-17.9-gr,z-3.5),(7.2,1.2,h*.5),1),.5); d=su(d,caja(x,y,z2,(0,-17.6,z+h-1.4),(9.9,gr+.35,2.6),1.2),.3); return d-.12*noi(x,y,z2,7)
    return Parte(f,((-12,-24,z-h-2),(12,-12.5,z+h+3)),.8,(lambda k,k2:lambda x,y,z2,N:(np.where((z2>z+h-3.6)[:,None],k2,k)*(1+.08*noi(x,y,z2,7)[:,None]),None))(H(c),H(c2) if c2 else H(c)*.8),LONA,tri)
def radio(x0=-11,c=0x1a1c1c,z=136,y=13.6,tri=170,ant=True):
    def f(x,y2,z2): d=caja(x,y2,z2,(x0,y,z),(1.9,1.5,4.6),.5); return np.minimum(d,cap(x,y2,z2,(x0-.9*np.sign(x0)*-1,y,z+4),(x0*1.06,y-1.5,z+18),.5,.3)) if ant else d
    return Parte(f,((x0-4,y-4.5,z-6),(x0+4,y+3,z+20)),.5,liso(c),DURO,tri)
