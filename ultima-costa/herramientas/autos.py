# Autos originales. Ejes: x derecha, y adelante, z arriba (cm). Salida: cuerpo, vidrios y rueda por modelo
from base import *
import struct
PINT,PLAS,GOMA,CROMO,FARO,ROJO,INTE,PATE,VID=range(9)
def conv(y,z,P,k=3.):
    """poligono convexo en (y,z), sentido antihorario"""
    d=None
    for (a,b),(c,e) in zip(P,P[1:]+P[:1]):
        l=np.hypot(c-a,e-b); n=((e-b)/l,-(c-a)/l); q=(y-a)*n[0]+(z-b)*n[1]; d=q if d is None else sm(d,q,k)
    return d
T={
 'camioneta':dict(W=92,yf=262,yr=-262,sol=44,zb=113,zr=180,h0=115,h1=106,w0=116,w1=52,r0=-80,r1=-70,ya=160,yb=-158,R=39,tum=.21,B=14,C=-64,D=None,cama=1,asi=72,ruta=1),
 'cuatro':dict(W=92,yf=232,yr=-230,sol=40,zb=109,zr=174,h0=111,h1=99,w0=100,w1=34,r0=-226,r1=-198,ya=139,yb=-133,R=37,tum=.24,B=6,C=-82,D=-186,cama=0,asi=66,ruta=1),
 'citycar':dict(W=85,yf=198,yr=-196,sol=28,zb=92,zr=149,h0=94,h1=76,w0=92,w1=18,r0=-190,r1=-146,ya=126,yb=-124,R=31,tum=.25,B=-4,C=-98,D=None,cama=0,asi=48,ruta=0),
 'furgon':dict(W=94,yf=234,yr=-240,sol=36,zb=113,zr=200,h0=116,h1=94,w0=158,w1=92,r0=-238,r1=-233,ya=154,yb=-142,R=35,tum=.11,B=34,C=None,D=None,cama=0,asi=76,ruta=0)}
def modelo(nom):
    p=T[nom]; W,yf,yr,sol,zb,zr,ya,yb,R=[p[k] for k in('W','yf','yr','sol','zb','zr','ya','yb','R')]; w0,w1,r0,r1=p['w0'],p['w1'],p['r0'],p['r1']; cama=p['cama']; fu=nom=='furgon'; ci=nom=='citycar'
    zm=(sol+zb)/2
    def lado(ax,y,z):   # costado bajo con hombro y nervio
        w=np.interp(z,[sol-8,sol+6,zm-6,zm+12,zb-9,zb+2],[W-7,W-2.2,W-.6,W,W-.8,W-4.5]); w=w-9*S(y,yf-75,yf)**1.6*1.1-5*S(-y,-yr-60,-yr)**1.5
        return ax-w-.9*np.exp(-((z-(zb-15+.02*y))/2.2)**2)
    def techo_b(ax,y,z):
        h=np.interp(y,[yr,r0-4,w0,yf-40,yf-12,yf],[zb+1.5 if cama else zb-1,zb+1,p['h0'],p['h1']+4,p['h1']-1,p['h1']-7]); return z-h+2.6*(ax/W)**2-1.1*np.exp(-((ax-W*.52)/7)**2)*S(y,w0-10,w0+25)*(y<yf)
    def bajo(x,y,z,rec=True):
        ax=np.abs(x); fr=y-(yf-.0021*ax*ax-.0000012*ax**4*0-5*S(z,zm+8,zb)-3.5*S(-z,-sol-10,-sol)); at=-(y-yr)+.0011*ax*ax*1+2.5*S(z,zm,zb); at=(yr+(.00035 if cama else .0011)*ax*ax+2.5*S(z,zm,zb))-y
        d=sm(lado(ax,y,z),techo_b(ax,y,z),9 if not cama else 7); d=sm(d,fr,11); d=sm(d,at,7); su_=sol+9*S(y,yf-52,yf)+10*S(-y,-yr-60,-yr); d=sm(d,su_-z,4)
        if rec:
            for yc in(ya,yb):
                r=np.sqrt((y-yc)**2+(z-R)**2); arc=R+(5.5 if p['ruta'] else 4)
                d=su(d,np.maximum(np.maximum(np.abs(r-arc-1.9)-2.6,lado(ax,y,z)-1.5),W*.7-ax),1.2)
                d=resta(d,np.maximum(r-arc,W-30-ax),1.)
        return d
    def gh(x,y,z,o=0):   # cabina (convexa)
        ax=np.abs(x); g=ax-(W-6.5-(z-zb)*p['tum']-3*S(y,w1,w0))+.00022*(y-(w0+r0)/2)**2*.5
        n=np.hypot(zr-zb,w0-w1); ws=((y-w0)*(zr-zb)+(z-zb)*(w0-w1))/n+.0019*ax*ax; n2=np.hypot(zr-zb,r1-r0); rw=(-(y-r0)*(zr-zb)+(z-zb)*(r1-r0))/n2+.0011*ax*ax
        t=z-zr+.0011*ax*ax+.00011*(y-(w1+r1)/2)**2; d=sm(g,t,8); d=sm(d,ws,5); d=sm(d,rw,7 if not cama else 5); return sm(d,zb-12-z,1)+o
    zt=zr-(10 if not ci else 9.5); inc=(w0-w1)/(zr-zb); A=lambda z,m=9:w0-(z-zb)*inc-m; Cc=p['C']; z0=zb+2.5; incr=(r1-r0)/(zr-zb)
    V=[[(p['B']+4,z0),(A(z0,24),z0),(A(zt,17),zt),(p['B']+4,zt)]]
    if Cc is not None:
        fin=Cc; V.append([(fin+(0 if p['D'] or cama else 2),z0),(p['B']-4,z0),(p['B']-4,zt),(fin+(0 if p['D'] else 5),zt)])
        if p['D']: V.append([(r0+incr*(z0-zb)+15,z0+2),(Cc-7,z0),(Cc-7,zt),(r0+incr*(zt-zb)+13,zt)])
        if ci: V.append([(Cc-34,z0+6),(Cc-6,z0),(Cc-6,zt-2),(Cc-13,zt-3)])
    def vent(x,y,z,e=0):
        ax=np.abs(x); d=np.full(np.shape(x),99.)
        for P in V: d=np.minimum(d,np.maximum(conv(y,z,P,4),45-ax))
        gw=W-6.5-(z-zb)*p['tum']; f=np.maximum(np.maximum(ax-(gw-9),np.maximum(z0+1-z,z-(zr-12.5-.0011*ax*ax))),(w1+w0)/2-30-y-(z-zb)*0); f=np.maximum(f,w1-10-y); d=np.minimum(d,f)
        b=np.maximum(np.maximum(ax-(gw-(10 if not fu else 14)),np.maximum(z0+(4 if not cama else 2)-z,z-(zr-11))),y-(r1+ (8 if cama else 14))); return np.minimum(d,b)-e
    def casca(x,y,z):
        g=gh(x,y,z); d=np.maximum(g,-(g+4.5)); d=resta(d,vent(x,y,z),.5); return np.maximum(d,zb-13-z)
    ci0,ci1=(r0+8,w0-8)
    def cuerpo(x,y,z):
        ax=np.abs(x); d=bajo(x,y,z); d=resta(d,caja(x,y,z,(0,(ci0+ci1)/2,zb-15+30),(W-13,(ci1-ci0)/2,(zb-sol)/2+24-4),4),1)
        if cama: d=resta(d,caja(x,y,z,(0,(yr+r0)/2-1,zb+10),(W-11,(r0-yr)/2-8,48),3),1.2)
        d=su(d,casca(x,y,z),1.5); return d
    K=lambda c:H(c)
    def partes():
        L=[]; add=lambda f,bb,res,c,m,tri,lod=.16,filt=None: L.append((f,bb,res,(H(c) if isinstance(c,int) else c),m,tri,lod,filt)); E=W+6
        pant=lambda x,y,z,N:(np.where((((np.hypot(y-ya,z-R)<R+6)|(np.hypot(y-yb,z-R)<R+6))&(np.abs(x)<W-1.8)|(z<sol+1)&(N[:,2]<-.6)|(gh(x,y,z)<-3.5)&(z>zb-12)|(z<zb-4)&(np.abs(x)<W-10)&(y<ci1+3)&(y>ci0-3)&(bajo(x,y,z,False)<-4)|cama*((np.abs(x)<W-9)&(y<r0-4)&(y>yr+5)&(z<zb-3)&(z>58)&(bajo(x,y,z,False)<-5)))[:,None],H(0x1a1b1c),1.),None)
        def pin2(x,y,z,N,f=pant):
            c=f(x,y,z,N)[0]; ax=np.abs(x); m=(vent(x,y,z)<2.6)&(z>zb+.5)&(np.abs(N[:,0])>.55)|(np.abs(y-p['B'])<5)&(z>zb+2)&(z<zt+1)&(ax>W*.55)&(np.abs(N[:,0])>.55); c=np.broadcast_to(c,(len(x),3)).copy(); c[m]=H(0x121314); return c,None
        add(cuerpo,((-E,yr-4,sol-6),(E,yf+4,zr+4)),1.5,pin2,PINT,5200 if not cama else 5600,.15)
        # vidrios: solo la cara exterior
        add(lambda x,y,z:np.maximum(np.maximum(gh(x,y,z)+1.5,-gh(x,y,z)-6),np.maximum(vent(x,y,z,-0.0)-2.2,zb-z)),((-W,r0-6,zb-2),(W,w0+6,zr+2)),1.7,0xffffff,VID,620,.3,lambda v:np.abs(gh(v[:,0],v[:,1],v[:,2])+1.5)<.25)
        B=lambda x,y,z:bajo(x,y,z,False); piel=lambda f,e=.5,g=2.5:(lambda x,y,z:(lambda b:np.maximum(np.maximum(b-e,-b-g),f(x,y,z)))(B(x,y,z)))
        zf=p['h1']-15 if not ci else p['h1']-11
        # parrilla, tomas y parachoques
        gr=(zf-3,12.5 if p['ruta'] else 4.2); an=(W-38) if p['ruta'] else 33
        add(piel(lambda x,y,z:np.maximum(caja(x,y,z,(0,yf,gr[0]),(an,30,gr[1]),3.5),-np.where(np.abs(((z-gr[0]+50)%4.4)-2.2)<1.05,-.05,-9)*0-9),.9,3),((-an-3,yf-22,gr[0]-11),(an+3,yf+4,gr[0]+11)),.9,0x0b0c0d,PLAS,420,.2)
        for k in (range(-1,2) if p['ruta'] else [0]): add(piel(lambda x,y,z,k=k:np.maximum(np.abs(x)-an+2+abs(k)*2,np.abs(z-gr[0]-k*gr[1]*.58)-.75),2.1,1),((-an-2,yf-20,gr[0]+k*gr[1]*.58-2),(an+2,yf+5,gr[0]+k*gr[1]*.58+2)),.7,0x9a9ea1 if p['ruta'] else 0x303335,CROMO,120,.3)
        zb2=sol+13; add(piel(lambda x,y,z:np.maximum(np.maximum(z-zb2-3.5,np.hypot(y-ya,z-R)*-1+R+8.2),yf-46-y),2.2 if p['ruta'] else 1.2,3),((-E,yf-50,sol-2),(E,yf+6,zb2+6)),1.25,0x1b1d1f,PLAS,620,.2)
        add(piel(lambda x,y,z:caja(x,y,z,(0,yf,zb2+6.5),(46 if not p['ruta'] else 38,30,3.4),2),.5,2),((-50,yf-22,zb2),(50,yf+4,zb2+12)),.9,0x0a0b0c,PLAS,150,.3)
        add(piel(lambda x,y,z:np.maximum(np.maximum(z-zb2-4,np.hypot(y-yb,z-R)*-1+R+8.2),y-yr-42),2.4,3),((-E,yr-6,sol),(E,yr+46,zb2+7)),1.25,0x9fa3a6 if cama else 0x1b1d1f,CROMO if cama else PLAS,420,.2)
        def por_lado(s):
            # focos delanteros: lente y marco
            hx=W-15 if not fu else W-15; hh=(20,6.4) if p['ruta'] else (20,5.6) if ci else (13,11)
            fo=lambda x,y,z,e=0:caja(s*x,y,z,(hx,yf-8,zf+2.5+ (0 if not fu else 2)),(hh[0]-e,40,hh[1]-e),2.6,ry=.13)
            bbf=((min(s*(hx-24),s*(W+5)),yf-58,zf-15),(max(s*(hx-24),s*(W+5)),yf+4,zf+15))
            add(piel(lambda x,y,z:np.maximum(fo(x,y,z),yf-50-y),.35,2.5),bbf,.85,0x141618,PLAS,200,.3)
            def cf(x,y,z,N,s=s): r=np.hypot((s*x-hx+1),(z-zf-2.5)*1.05); r=np.minimum(r,np.hypot(s*x-hx+hh[0]*.52,(z-zf-1.5)*1.05)); q=np.where((r<hh[1]*.74)[:,None],H(0xf2f4f4),H(0x8f979b)); q=np.where(((r>hh[1]*.74)&(r<hh[1]*.9))[:,None],H(0x2c3033),q); q=np.where((s*x>hx+hh[0]*.72)[:,None],H(0xc46a1c),q); return q,None
            add(piel(lambda x,y,z:np.maximum(fo(x,y,z,1.6),yf-48-y),.95,1.5),bbf,.7,cf,FARO,330,.3)
            if p['ruta']: add(lambda x,y,z:cil(s*x,y,z,(W-27,yf-16,zb2-3),(W-27,yf-5.5,zb2-3),3.6,.8),((min(s*(W-37),s*(W-23)),yf-15,zb2-9),(max(s*(W-37),s*(W-23)),yf-3,zb2+4)),.6,0xdfe3e4,FARO,90,.3)
            # focos traseros
            tz,th=(zb-17,13) if cama or fu else (zb-12,8.5); tw=6.5 if cama or fu else 13
            def ct(x,y,z,N): t=(z-tz)/th; return np.where(((t>-.28)&(t<.12))[:,None],H(0xd8d2cc),np.where((t<=-.28)[:,None],H(0xb06a18),H(0x8c0d0c))),None
            add(piel(lambda x,y,z:np.maximum(caja(s*x,y,z,(W-tw+1.5,yr,tz),(tw,26,th),2),y-yr-14),.8,2),((min(s*(W-tw*2-3),s*(W+4)),yr-4,tz-th-2),(max(s*(W-tw*2-3),s*(W+4)),yr+20,tz+th+2)),.8,ct,ROJO,230,.3)
            # espejos, manillas, pisaderas
            mx_=W+6; my=A(zb+8,16); add(lambda x,y,z:su(caja(s*x,y,z,(mx_+5,my,zb+9),(10 if not fu else 8,4.2,7.5 if not fu else 12),3.2,rz=.15*1),cap(s*x,y,z,(W-9,my+1,zb+3),(mx_,my,zb+6),2.2),2),((min(s*(W-12),s*(W+24)),my-10,zb-3),(max(s*(W-12),s*(W+24)),my+10,zb+24)),.9,0x1a1c1e if p['ruta'] else None,PLAS if p['ruta'] else PINT,210,.35)
            add(lambda x,y,z:caja(s*x,y,z,(mx_+5,my-4.3,zb+9),(8 if not fu else 6.4,.5,5.9 if not fu else 10),1.5,rz=.15),((min(s*(W),s*(W+22)),my-9,zb-3),(max(s*(W),s*(W+22)),my-1,zb+22)),.7,0xaeb8be,CROMO,20,.5)
            for yy in([p['B']+9]+([p['C']+ (14 if cama else 9)] if p['C'] is not None else [])): add(lambda x,y,z,yy=yy:su(caja(s*x,y,z,(W+1.2,yy,zb-13),(1.1,7.5,1.5),1),caja(s*x,y,z,(W-.5,yy,zb-13),(1.5,5,3),1),.3),((min(s*(W-4),s*(W+4)),yy-10,zb-18),(max(s*(W-4),s*(W+4)),yy+10,zb-8)),.75,0x202224 if p['ruta'] else None,PLAS if p['ruta'] else PINT,70,.2)
            # protector lateral negro bajo y aletas
            add(piel(lambda x,y,z:np.maximum(np.maximum(z-sol-8,np.maximum(-np.hypot(y-ya,z-R)+R+8,-np.hypot(y-yb,z-R)+R+8)),np.maximum(np.maximum(y-ya,yb-y),W-12-s*x)),1.1,3),((min(s*(W-14),s*E),yb,sol-3),(max(s*(W-14),s*E),ya,sol+11)),1.1,0x17191a,PLAS,160,.3)
            if p['ruta']:
                for yc in(ya,yb): add(lambda x,y,z,yc=yc:(lambda r,l:np.maximum(np.maximum(np.maximum(np.abs(r-R-8.3)-2.3,np.abs(l-.6)-1.7),sol-3-z),W-14-s*x))(np.hypot(y-yc,z-R),lado(s*x,y,z)),((min(s*(W-14),s*(W+6)),yc-R-13,sol-5),(max(s*(W-14),s*(W+6)),yc+R+13,R+R+13)),1.15,0x17191a,PLAS,330,.25)
            if cama: add(lambda x,y,z:caja(s*x,y,z,(W+1,-8+30,sol-3),(6,78,1.8),1.5),((min(s*(W-7),s*(W+9)),-62,sol-7),(max(s*(W-7),s*(W+9)),106,sol+1)),1.1,0x1a1c1d,PLAS,60,.5)
            if nom=='cuatro': add(lambda x,y,z:np.minimum(cap(s*x,y,z,(W-27,w1-22,zr+3.5),(W-27,r1+12,zr+3.5),1.5),np.minimum(cap(s*x,y,z,(W-27,w1-24,zr-2),(W-27,w1-24,zr+3),1.7),cap(s*x,y,z,(W-27,r1+16,zr-2),(W-27,r1+16,zr+3),1.7))),((min(s*(W-31),s*(W-23)),r1+6,zr-5),(max(s*(W-31),s*(W-23)),w1-14,zr+7)),.9,0x1b1d1f,PLAS,110,.3)
        por_lado(-1); por_lado(1)
        # patentes
        for yy,zz,t in((yf+.4,zb2+1.5,1),(yr-2.2,zb2+2 if cama else zb-26,-1)): add(lambda x,y,z,yy=yy,zz=zz,t=t:caja(x,y,z,(0,yy+(2 if t>0 else -.5),zz),(18,.7,6.5),.6),((-20,yy-3,zz-9),(20,yy+5,zz+9)),.9,lambda x,y,z,N,zz=zz,t=t:(np.stack([np.clip(.5+t*x/36,0,1),np.clip(.5+(z-zz)/13,0,1),np.where(np.abs(N[:,1])>.7,0.,1.)],1),None),PATE,60,.2)
        if fu: add(lambda x,y,z:caja(x,y,z,(0,(r0+r1)/2+1,(zb+zr)/2),(4,3.5,(zr-zb)/2-4),1.5),((-6,r0-5,zb-2),(6,r1+8,zr)),1.,0x17191a,PLAS,40,.5)
        # interior
        am=-37 if W>88 else -34; zs=p['asi']
        def asiento(cx,cy,w=23): return lambda x,y,z:np.minimum(su(caja(x,y,z,(cx,cy,zs-6),(w,24,7),4),caja(x,y,z,(cx,cy-25,zs+24),(w-1,6.5,31),4.5,rx=.2),2),caja(x,y,z,(cx,cy-33,zs+60),(12,4.5,8),3,rx=.12))
        ys=p['B']+6; tap=0x3d3c3a
        for cx in(am,-am): add(asiento(cx,ys),((cx-25,ys-46,zs-16),(cx+25,ys+27,min(zs+72,zr-4))),1.7,tap,INTE,240,.12)
        if Cc is not None and not fu: add(lambda x,y,z:su(caja(x,y,z,(0,ys-82,zs-5),(60,22,7),4),caja(x,y,z,(0,max(ys-106,r0+14),zs+22),(60,6,28),4.5,rx=.18),2),((-64,max(ys-122,r0+2),zs-15),(64,ys-56,zs+56)),2.,tap,INTE,160,.1)
        yd=w0-16; add(lambda x,y,z:su(caja(x,y,z,(0,yd-4,zb-8),(W-14,16,9),5),caja(x,y,z,(am,yd-15,zb),(17,9,5.5),3.5,rx=-.3),3),((-W+12,yd-28,zb-20),(W-12,yd+14,zb+9)),1.6,0x1b1c1d,INTE,300,.2)
        add(lambda x,y,z:caja(x,y,z,(0,ys+4,zs-8),(8,48,8),3),((-10,ys-46,zs-18),(10,ys+54,zs+2)),1.7,0x202122,INTE,60,.1)
        vy,vz=yd-30,zb-2; ca,sa=np.cos(.45),np.sin(.45)
        def vol(x,y,z):
            X=x-am; Y=(y-vy)*ca+(z-vz)*-sa*-1*0+(y-vy)*0; u=(y-vy)*ca-(z-vz)*(-sa)*1; v=-(y-vy)*(-sa)*-1+(z-vz)*ca; u=(y-vy)*ca+(z-vz)*sa; v=-(y-vy)*sa+(z-vz)*ca
            r=np.hypot(X,v); d=np.hypot(r-17.5,u)-1.5; d=np.minimum(d,caja(X,u,v,(0,1,0),(16.5,.9,1.7),.8)); d=np.minimum(d,caja(X,u,v,(0,1,-9),(1.8,.9,8.5),.8)); d=su(d,np.maximum(np.hypot(X,v)-5,np.abs(u)-2.2),1); return np.minimum(d,cap(X,u,v,(0,1,0),(0,26,2),2.4))
        add(vol,((am-20,vy-12,vz-20),(am+20,vy+28,vz+20)),.85,0x121314,INTE,380,.15)
        # bajos: eje y piso, para que no se vea vacío
        add(lambda x,y,z:np.minimum(caja(x,y,z,(0,0,sol-1),(W-26,yf-40,4),3),np.minimum(cap(x,y,z,(-W+20,ya,R),(W-20,ya,R),5),cap(x,y,z,(-W+20,yb,R),(W-20,yb,R),7))),((-W+8,yr+20,sol-16),(W-8,yf-20,sol+10)),3,0x0d0e0f,GOMA,160,.3)
        add(lambda x,y,z:cap(x,y,z,(W-34,yr+22,sol-2),(W-34,yr-1,sol-3),3),((W-39,yr-5,sol-8),(W-29,yr+26,sol+4)),.9,0x75797b,CROMO,50,.2)
        add(lambda x,y,z:np.minimum(cap(x,y,z,(-22,w0+2,p['h0']+2.5),(18,w0-9,zb+12),.7),cap(x,y,z,(18,w0+2,p['h0']+2.5),(54,w0-12,zb+11),.7)),((-26,w0-18,zb-3),(58,w0+8,zb+18)),.8,0x0e0f10,PLAS,60,.2)
        return L
    def cintas():  # uniones de puertas, capó y portalón: cintas oscuras pegadas a la chapa
        L=[]; zl=sol+9
        def corta(yc,z): return R+9.5
        pu=[(w0-9,zl),(w0-10,zb-14),(w0-16,zb+1)]; B0=p['B']; Z=lambda P:L.append(('x',P))
        Z(pu); Z([(B0,zl),(B0,zb+1.5)]); Z([(w0-9,zl),(B0,zl)])
        if Cc is not None:
            yr_=yb+R+11; e=Cc-3; Z([(B0,zl),(max(yr_,e),zl)]); 
            if yr_>e: Z([(yr_,zl),(yr_-3,R+14),(yb+R*.72+6,R+R*.72+9),(min(e,yb+R*.6+6),zb-16),(e,zb+1.5)])
            else: Z([(e,zl),(e,zb+1.5)])
        elif fu: Z([(B0-3,zl),(-96,zl)]); Z([(-96,zl),(-96,zr-24)]); Z([(B0-3,zl+2),(B0-3,zr-24)]); Z([(B0-3,zr-24),(-96,zr-24)]); Z([(-96,zb-8),(yr+16,zb-8)])
        Z([(yf-26,zf_(p)+9),(w0+6,p['h0']-5.5)])
        L.append(('z',[(-W*.72,w0+5),(-W*.77,(w0+yf)/2),(-W*.72,yf-17)])); L.append(('z',[(W*.72,w0+5),(W*.77,(w0+yf)/2),(W*.72,yf-17)])); L.append(('z',[(-W*.72,yf-17),(0,yf-10),(W*.72,yf-17)]))
        b0=sol+21; q=W-15; L.append(('-y',[(-q,b0),(q,b0)])); L.append(('-y',[(-q,b0),(-q,zb-2)])); L.append(('-y',[(q,b0),(q,zb-2)]))
        if fu: L.append(('-y',[(0,b0),(0,zb+1)]))
        return L
    zf_=lambda p:p['h1']-15 if not ci else p['h1']-11
    def cinta(eje,P,an=.55):
        P=np.array(P,float); pts=[]
        for a,b in zip(P[:-1],P[1:]):
            n=max(1,int(np.linalg.norm(b-a)/7)); pts+= [a+(b-a)*i/n for i in range(n)]
        pts.append(P[-1]); pts=np.array(pts); t=np.gradient(pts,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; nn=np.stack([-t[:,1],t[:,0]],1); res=[]
        F=lambda x,y,z:np.minimum(bajo(x,y,z,False),gh(x,y,z))
        for s in((-1,1) if eje=='x' else(1,)):
            v=[]
            for q in(pts-nn*an,pts+nn*an):
                lo=np.zeros(len(q)); 
                def pos(d): return (s*d,q[:,0],q[:,1]) if eje=='x' else (q[:,0],q[:,1],d) if eje=='z' else (q[:,0],-d,q[:,1])
                lo=np.full(len(q),W*.55 if eje=='x' else zb-25. if eje=='z' else -yr-60.); hi=np.full(len(q),W+14. if eje=='x' else zr+20. if eje=='z' else -yr+14.)
                for _ in range(26): m=(lo+hi)/2; i=F(*pos(m))<0; lo=np.where(i,m,lo); hi=np.where(i,hi,m)
                v.append(np.stack(pos(lo+.28),1))
            n=len(pts); V_=np.concatenate(v); N=np.zeros_like(V_); N[:,{'x':0,'z':2,'-y':1}[eje]]=s if eje=='x' else 1 if eje=='z' else -1
            tr=[]
            for i in range(n-1): tr+=[(i,i+1,n+i),(i+1,n+i+1,n+i)]
            tr=np.array(tr); fl=(np.cross(V_[tr[:,1]]-V_[tr[:,0]],V_[tr[:,2]]-V_[tr[:,0]])*N[tr[:,0]]).sum(1)<0; tr[fl]=tr[fl][:,::-1]; res.append((V_,tr,N))
        return res
    return partes(),[c for e,P in cintas() for c in cinta(e,P)]
def rueda(R,an,tipo):
    def g(x,y,z):   # llanta: cara hacia -x
        x=-x; r=np.hypot(y,z); a=np.arctan2(z,y); ll=R*.68; d=np.maximum(np.abs(r-ll+.3)-1.2,np.abs(x)-an+1.4); d=np.minimum(d,np.maximum(r-ll,np.abs(x+an*.1)-1.2)); n=tipo; m=(a%(2*np.pi/n))-np.pi/n; w=np.abs(r*np.sin(m))-(3.1 if n==6 else 2. if n==10 else 3.9)*(.75+.35*r/ll); es=np.maximum(np.maximum(w,np.abs(x-an*.62+.1*(ll-r)*(r/ll))-1.6),r-ll+.5); d=su(d,es,.9)
        d=su(d,np.maximum(r-5,np.abs(x-an*.5)-3.2),.8); return d
    def cg(x,y,z,N): r=np.hypot(y,z); t=(-x<an*.12)&(r<R*.655); return np.where(t[:,None],H(0x0c0d0e),H(0xa9adb0)),np.where(t,PLAS,CROMO).astype(float)
    b=((-an-1.5,-R-1.5,-R-1.5),(an+1,R+1.5,R+1.5)); return [(g,b,.7,cg,CROMO,1200,.12,None)]
def neumatico(R,an,n=30):   # torno con tacos
    P=[(-an+1,R*.66),(-an-.1,R*.78),(-an+.3,R-3),(-an+2.2,R-.5),(-an*.3,R),(an*.3,R),(an-2.2,R-.5),(an-.3,R-3),(an+.1,R*.78),(an-1,R*.66)]; P=np.array(P); k=len(P); V=[];N=[];C=[]
    t=np.gradient(P,axis=0); nn=np.stack([-t[:,1],t[:,0]],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    for i in range(n):
        a=2*np.pi*i/n; c,s_=np.cos(a),np.sin(a)
        for j in range(k): q=P[j]-nn[j]*(.9 if (i+j)%2 and 2<=j<=7 else 0); V.append((q[0],q[1]*c,q[1]*s_)); N.append((nn[j,0],nn[j,1]*c,nn[j,1]*s_)); C.append(.55 if (i+j)%2 and 2<=j<=7 else 1.)
    V,N=np.array(V),np.array(N); tr=[]
    for i in range(n):
        for j in range(k-1): A,B,D,E=i*k+j,i*k+j+1,((i+1)%n)*k+j,((i+1)%n)*k+j+1; tr+=[(A,B,D),(B,E,D)]
    tr=np.array(tr); fl=(np.cross(V[tr[:,1]]-V[tr[:,0]],V[tr[:,2]]-V[tr[:,0]])*N[tr[:,0]]).sum(1)<0; tr[fl]=tr[fl][:,::-1]; return V,tr,N,np.array(C)[:,None]*H(0x1b1c1e)
def sale(nombre,L,cin=()):
    M=[]
    for f,bb,res,c,m,tri,lod,filt in L:
        q=Parte(f,bb,res,(c if callable(c) else (lambda x,y,z,N,c=c:(np.broadcast_to(np.ones(3) if c is None else c,(len(x),3)),None))),m,tri,lod=lod); 
        try: v,t,N=q.malla()
        except ValueError: print(nombre,'vacía',L.index((f,bb,res,c,m,tri,lod,filt)) if 0 else (m,np.round(bb[0]),np.round(bb[1]))); continue
        for _ in range(2):  # ajusta los vértices a la superficie
            e=.12; F=f(*v.T); G=np.stack([f(v[:,0]+e,v[:,1],v[:,2])-f(v[:,0]-e,v[:,1],v[:,2]),f(v[:,0],v[:,1]+e,v[:,2])-f(v[:,0],v[:,1]-e,v[:,2]),f(v[:,0],v[:,1],v[:,2]+e)-f(v[:,0],v[:,1],v[:,2]-e)],1)/(2*e); g=(G*G).sum(1); v=v-np.where(g>.04,np.clip(F/np.maximum(g,.04),-res*.6,res*.6),0)[:,None]*G
        if filt: ok=filt(v); t=t[ok[t].all(1)]
        M.append((q,v,t,N))
    def dist(v,menos=None):
        d=np.full(len(v),99.)
        for p,*_ in M:
            if p is menos or p.mat==VID: continue
            a,b=np.array(p.bb[0])-9,np.array(p.bb[1])+9; q=((v>a)&(v<b)).all(1)
            if q.any(): d[q]=np.minimum(d[q],p.f(v[q,0],v[q,1],v[q,2]))
        return d
    cab=[];buf=[]
    def mete(v,t,N,c,ao,m,tri,lod):
        v2=np.stack([-v[:,0],v[:,2],v[:,1]],1); n2=np.stack([-N[:,0],N[:,2],N[:,1]],1); cab.append(dict(nv=len(v),nt=len(t),tri=tri,lod=lod)); z4=np.zeros((len(v),4))
        for a,T_ in((v2,'f4'),(n2,'f4'),(c,'f4'),(ao,'f4'),(m,'f4'),(z4,'u4'),(z4+.25,'f4'),(t,'u4')): buf.append(np.ascontiguousarray(a).astype(T_).tobytes())
    for p,v,t,N in M:
        hid=dist(v,p)<-.9; t=t[~hid[t].all(1)]
        if not len(t): continue
        ao=np.ones(len(v))
        if p.mat!=VID:
            for h,w in((2.5,.25),(7,.28),(16,.3)): ao-=w*np.clip(1-dist(v+N*h)/h,0,1)
        ao=np.clip(ao,.2,1); c,m=p.col(v[:,0],v[:,1],v[:,2],N); c=np.broadcast_to(c,(len(v),3)); m=np.full(len(v),float(p.mat)) if m is None else m
        if p.mat==PINT and not callable(0): m=np.where((c<.5).all(1),PLAS,m)
        mete(v,t,N,c,ao,m,p.tri,p.lod)
    for q in cin: v,t,N=q[:3]; mete(v,t,N,q[3] if len(q)>3 else np.broadcast_to(H(0x08090a),(len(v),3)),np.ones(len(v)),np.full(len(v),float(GOMA)),len(t),.3 if len(q)>3 else .0)
    open(nombre+'.raw','wb').write(b''.join(buf)); json.dump(cab,open(nombre+'.json','w')); print(nombre,sum(min(c['tri'],c['nt']) for c in cab),flush=True)
if __name__=='__main__':
    n=sys.argv[1]
    if n[0]=='r': R,an,k={'rcamioneta':(39,13,6),'rcuatro':(37,12.5,5),'rcitycar':(31,10,10),'rfurgon':(35,11,7)}[n]; sale(n,rueda(R,an,k),[neumatico(R,an)])
    else: a,c=modelo(n); sale(n,a,c)
