from pers import *
def arriero():
    OL,KH,TAN=0x3a3f2a,0x565139,0x8a734a
    def ala(x,y,z):
        r=np.hypot(x,(y+1.5)*.94); an=np.arctan2(y+1.5,x); h=175.6-.02*(r-9)**2*S(np.abs(x),0,6)*-1.3-.35*np.clip(r-10,0,9)*(.75+.25*np.cos(an*2+.4))+.25*np.sin(an*5)
        d=np.maximum(np.abs(z-h)-.42,r-17.2); co=su(eli(x,y,z,(0,-1.8,176),(10.3,11.6,9.6)),99,1); co=np.maximum(co,175-z); co=sm(co,z-183.6+.02*(x*x+y*y)*.5,2.2); co=np.maximum(co,-eli(x,y,z,(0,-1.8,172),(9.2,10.6,9.8)))
        d=su(d,co,1); c=np.maximum(np.abs(np.hypot(x/10.3,(y+1.8)/11.6)-1)*10.5-.5,np.abs(z-177.6)-1.15); return su(d,c,.2)-.18*(noi(x,y,z,6)>.3)*0
    def cal(x,y,z,N):
        g=(np.abs(z-177.6)<1.2)&(np.hypot(x,y+1.8)<12.3); q=np.where(g[:,None],H(0x4a3a22),H(0x4b4c31))*(1+.1*noi(x,y,z,5)[:,None]); r=np.hypot(x,y+1.5); q=q*(1-.18*((r>15.6)&(r<16.1)))[:,None]; return q,np.where(g,LONA,CAMO).astype(float)
    def buf(x,y,z):
        d=99
        for z0,r,a in((152.2,8.6,2.5),(155,7.9,2.2)): 
            an=np.arctan2(y+4.6,x); q=np.hypot(x/1.08,y+4.3)-r; d=np.minimum(d,np.hypot(q,(z-z0-.8*np.sin(an+a)-np.where(y>0,-1.4,.5))*.95)-2.3)
        d=su(d,np.maximum(caja(x,y,z,(2,7.3,148.5),(4.2,1.6,6),1.4,rz=-.1),-99),1.5); return d+.4*(np.abs(noi(x,y,z,6,6,3,7))-.5)
    def cb(x,y,z,N):
        t=(z+.35*x+20*np.arctan2(y+4,x)/6.28*.3)%5.2; q=np.where((t<1)[:,None],H(0xc9b48c),np.where((t<1.7)[:,None],H(0x2a211b),H(0x7c2f1f))); return q*(1+.1*noi(x,y,z,4)[:,None]),None
    P=[cuerpo(OL,KH,CAMO,CAMO,remango=47,tri=4000,c_cu=0x33381f),antebrazos(0xa87852,tat=0x1a2024),*manos(0x6b5b3c,0x3c3020,0xa87852),botas(0x5a4630),cabeza(0xa87852,barba=0x33281f,cejas=0x241a13,arrugas=1,tri=4200,pelo=0x2e231b),
     cab(ala,((-18.5,-20,167),(18.5,17.5,187)),.6,cal,CAMO,900),Parte(buf,((-13,-16,140),(13,13,161)),.6,cb,LANA,520),chaleco(TAN,0x917a50),*cargadores([-7.2,0,7.2],0x7f6a43),cinturon(0x4b4130),pistolera(0x2a241c),
     cajas([((-17,7.5,113),(2.4,3.4,5),.5),((-7.5,14.6,130.5),(3.2,1.3,3.2),0),((17.6,6,112),(2.2,3.6,5.4),-.5),((-18.8,3,99),(2.3,4,4.6),.1),((9,-13.6,99),(4.6,2.3,4.2),0)],0x7c6742,420),
     radio(-11.5,y=13.9),mochila(0x6d5d3c),rodilleras(0x6a5b3d)]; return P
def caleuche():
    AZ,PA=0x363d42,0x2c3236; G=0x24272b
    def pin(x,y,z,ax,q): g=(np.abs(z-164.2+.06*ax*ax*.3)<.28)&(ax<6)&(y>3); return q
    def mas(x,y,z):
        ax=np.abs(x); d=su(eli(x,y,z,(0,2.4,164),(6.9,7.9,6.3)),cap(x,y,z,(0,8.6,169),(0,10.4,166),1.6,2.2),2); d=np.maximum(d,np.maximum(z-168.6+.18*ax,1.5-y)); 
        for k in range(3): d=resta(d,caja(ax,y,z,(3.1,10.2,165-k*1.35),(1.6,2,.28),.1,ry=.2),.15)
        return su(d,cil(ax,y,z,(4.4,6.9,161.2),(5.8,9.4,160.2),1.7,.4),.4)
    P=[cuerpo(AZ,PA,TELA,TELA,tri=4000,c_cu=0x3b4247),*manos(0x3a4048,0x1d1f22),botas(0x1f1d1b),pasamontana(0x15181c,tri=620,ojos=False),casco(0x353d47),correas(),nvg(vid=0x2f8a5c),audifonos(0x1c1f22,0x333b40,True,600,.2,False),
     cab(mas,((-9,0,156),(9,14.5,171)),.42,liso(0x202429),DURO,360),chaleco(0x252a33,0x2a303a,z0=108),*cargadores([-8,-2.7,2.7,8],0x2e3541,w=2.35),cinturon(0x1d1f22,0x3c3f42),pistolera(0x121314),rodilleras(0x2b323c),
     cajas([((0,14.6,132),(6.6,1.3,2.6),0),((-17.5,6,113.5),(2.2,3.6,5.2),.5),((17.5,6,113.5),(2.2,3.6,5.2),-.5),((-19,2,99),(2.3,4.4,5),.1)],0x2b313c,360),
     cajas([((10.3,13.6,137),(.5,.45,4.2),0,.1)],0xe0641c,16,DURO,.35,False),radio(11,y=13.6),mochila(0x232933,h=11),
     cajas([((-23.5,-5.7,153.3),(2.6,2.4,.5),0),((23.5,-5.7,153.3),(2.6,2.4,.5),0)],0x59697a,24,TELA,.5,False)]; return P
def imbunche():
    NE,PA=0x17181a,0x1d1e21; BO=0xc9bda3
    def mas(x,y,z):
        ax=np.abs(x); d=su(eli(x,y,z,(0,0,170.2),(7.9,10.2,9.6)),eli(x,y,z,(0,3,163.2),(5.8,7.8,7)),3); d=su(d,cap(ax,y,z,(1,9.6,173.4),(5.2,7.6,173.2),1.5,1.1),1.2); d=su(d,cap(x,y,z,(0,9.6,173),(0,11.7,165.9),1,1.25),1.2); d=su(d,eli(ax,y,z,(4.9,6.5,166.8),(1.9,2,1.5)),1.5)
        d=resta(d,eli(ax,y,z,(3.2,10.8,170.3),(1.95,3.4,1.35)),.5); d=resta(d,eli(x,y,z,(0,11,162.3),(3.6,2.6,.42)),.3); d=np.maximum(d,np.maximum(1.2-y+.25*np.clip(z-172,0,9)*0,-99))
        for X in(0,1.25,2.5,3.6): d=np.minimum(d,cap(ax,y,z,(X,10.1-.18*X*X,164),(X+.12,9.9-.18*X*X,160.7),.27))
        r=np.hypot(x-.0,z-176.3); an=np.arctan2(z-176.3,x); e=np.abs(((r-an/6.28*.95)%.95)-.47)-.16; d=np.where((r<2.1)&(y>5),d+.22*(e<0),d); return d
    def cm(x,y,z,N):
        ax=np.abs(x); q=H(BO)*(1+.1*noi(x,y,z,4)[:,None]); g=np.abs(noi(x,y,z,7,7,7,9))<.06; q=np.where(g[:,None],q*.45,q); q=mix(q,H(0x3a2f22),np.clip(.55*np.exp(-((ax-3.2)/2.6)**2-((z-170.3)/1.9)**2)+.45*np.exp(-(ax/3.6)**2-((z-162.3)/1.3)**2)+.5*S(3.5-y,0,2),0,1))
        o=(((ax-3.2)/1.75)**2+((z-170.3)/1.2)**2<1)&(y<9.9); q=np.where(o[:,None],H(0x060606),q); 
        s=np.zeros(len(x),bool)
        for X in(0,1.25,2.5,3.6): s|=(np.abs(ax-X-.06)<.3)&(np.abs(z-162.35)<1.8)&(y>9.95-.18*X*X)
        q=np.where(s[:,None],H(0x1a1410),q); r=(ax>4.1)&(ax<5.5)&(z<169)&(z>163.5)&(y>4); q=np.where(r[:,None],H(0x6e1a14),q); return q,None
    def homb(x,y,z):
        ax=np.abs(x); d=caja(ax,y,z,(11,3.2,153.6),(3.6,5.6,.8),.5,rx=-.5,ry=.28); d=su(d,caja(ax,y,z,(11,4.2,154.4),(2.2,2.6,.6),.3,rx=-.5,ry=.28),.2); d=np.minimum(d,np.maximum(np.abs(eli(ax,y,z,(22.5,-5.7,147.3),(8.3,8.3,8.5)))-.55,np.maximum(147.3-z+ (ax-20)*.3,np.maximum(18.5-ax,ax-30)))); return d
    def ch(x,y,z,N): ax=np.abs(x); q=np.where(((ax<15.5)&(z<160))[:,None],H(0xb8b6ae),H(0x22252a)); return q*(1+.09*noi(x,y,z,5)[:,None]),None
    def bufa(x,y,z):
        d=99
        for z0,r in((151.6,8.8),(154.8,8)): q=np.hypot(x/1.08,y+4.4)-r; an=np.arctan2(y+4.6,x); d=np.minimum(d,np.hypot(q,(z-z0-.7*np.sin(an*1+z0))*.9)-2.4)
        return d+.5*(np.abs(noi(x,y,z,7,7,3,7))-.5)
    P=[cuerpo(NE,PA,TELA,TELA,ancho=1.03,tri=3900,ralla=lambda x,y,z,ax,pa,c:np.where(((np.abs(ax-31)<1.5)&((((x*1.2+y*1.6+z)%3)<1.5)))[:,None],H(0xa8801c),c)),*manos(0x1e1f21,0x2c2a27),botas(0x191817),pasamontana(0x121314,tri=420,ojos=False),
     cab(mas,((-9.5,-1,154),(9.5,14.5,181.5)),.36,cm,DURO,1700,.2),audifonos(0x4a463f,0x8d877a,True,700,.5),Parte(bufa,((-13,-16,146),(13,10,160)),.6,liso(0x24211f,.12,4),LANA,420),chaleco(0x1a1b1d,0x1c1d20,ancho=1.03,z0=108),
     Parte(homb,((-31,-16,143),(31,10.5,160)),.55,ch,DURO,520),*cargadores([-9.4,-3.2,3.2,9.4],0x232427,z=111.5,w=2.7),
     cajas([((s*(4.5+i*3),14.9-.12*i*i,129.5-i*.7),(.75,.35,4.3),0,0,s*.35) for s in(-1,1) for i in range(3)],0xa9abad,110,METAL,.4,False),cinturon(0x191a1c,0x9a9a96),pistolera(0x111213),rodilleras(0x3a3a38),
     cajas([((-18.5,4,98),(2.6,4.2,5.2),.2),((18.3,7,100),(2.4,3,4.4),-.4),((-10,-14,99),(4.6,2.2,4.4),0)],0x202124,260),mochila(0x1b1c1e,h=12)]; return P
def camanchaca():
    GR,PA=0x4a4d51,0x3a3b30
    def on(x,y,z,ax,q):
        a=(np.sin(ax*1.5+1.6*noi(x,y,z,9))*.55+z-164.5)%2.3; g=(a<.75)&(z<168.3)&(z>157)&(y>.5); return np.where(g[:,None],H(0xb9bab6),q)
    def gor(x,y,z):
        d=eli(x,y,z,(0,-2.4,172.4),(8.7,10.7,10.6)); d=np.maximum(d,173-z-.22*(y+2)*-1*.5); b=np.maximum(eli(x,y,z,(0,-2.4,172.4),(9.3,11.3,11.6)),np.abs(z-174.7-.11*(y+2))-1.9); d=su(d,b,.3); an=np.arctan2(y+2.4,x); return d+.1*np.cos(an*44)
    P=[cuerpo(GR,PA,LANA,CAMO,grosor=1.06,ancho=1.03,capucha=True,tri=4000,cierre=0x0e0f10,hombro=7.1),*manos(0x4b4f47,0x1c1d1e),botas(0x3d3326),pasamontana(0x17191c,tri=1300,ojos=True,pint=on,piel=0xb08262),
     cab(gor,((-10.5,-15,170),(10.5,10,185)),.5,liso(0x1b1c1f,.1,4),LANA,650),lentes(vid=0x6a3a12,ex=.9),audifonos(0x1f2226,0x454a3e,True,700,.3),chaleco(0x4a4a35,0x50503a,ancho=1.05,gr=2.6),*cargadores([-7.2,0,7.2],0x484834),
     cinturon(0x2a2a24),pistolera(0x17181a),cajas([((-17.6,7.5,113),(2.4,3.4,5),.5),((17.8,6,113),(2.2,3.6,5.4),-.5),((7,15.2,131),(3.4,1.3,3.4),0),((-19,2,99),(2.3,4.4,5),.1)],0x434330,340),radio(-11.5,y=14.4),mochila(0x3d3d2c,h=12)]; return P
def pincoya():
    RO,PA=0x6e352b,0x3a3b3a; PI=0xb98862
    def gor(x,y,z):
        d=eli(x,y,z,(0,-2.6,172.4),(8.9,10.9,11.2)); d=np.maximum(d,172.6-z+.1*(y+2)*-1); b=np.maximum(eli(x,y,z,(0,-2.6,172.4),(9.5,11.5,12)),np.abs(z-174.4-.14*(y+2))-2.1); d=su(d,b,.3); an=np.arctan2(y+2.6,x); d=d+.16*np.cos(an*30)
        return su(d,eli(x,y,z,(0,-4,185.4),(2.9,2.9,2.7))-.25*noi(x,y,z,1.5),.3)
    def cg(x,y,z,N):
        an=np.arctan2(y+2.6,x); t=z-.14*(y+2); q=np.where((t<176.5)[:,None],H(0xcfc3a6),H(0x1f4b52)); zz=np.abs(((an*30/6.283)%1)-.5)*2; g=(np.abs(t-179.3-zz*1.1)<.5); q=np.where(g[:,None],H(0xd8cdb2),q); q=np.where((z>183.6)[:,None],H(0xcfc3a6),q); return q*(1+.08*noi(x,y,z,2)[:,None]),None
    def tr(x,y,z):
        d=99
        for i in range(9): t=i/8; d=su(d,eli(x,y,z,(.55*(-1)**i,-11.4-2.6*np.sin(t*2.2)-.9*t,168-t*25),(2.05-.6*t,1.6,2.1)),.25)
        return d
    P=[cuerpo(RO,PA,TELA,TELA,ancho=.94,grosor=.95,capucha=True,tri=3900,cierre=0xd9a441,hombro=5.9,ralla=lambda x,y,z,ax,pa,c:np.where(((~pa)&((z>143.5)&(ax<30)|(ax>24)&(ax<34)))[:,None],c*np.array([.35,.4,.5])+.004,c)),*manos(0x2c3134,0x8a5a2a,PI),botas(0x4a3322),cabeza(PI,cejas=0x1c1310,ojos=0x2d1c10,fem=1,labios=0x94483f,pelo=0x17100d,tri=2200),
     cab(gor,((-11,-15,170),(11,10,189.5)),.45,cg,LANA,1000),cab(lambda x,y,z:np.maximum(eli(x,y,z,(0,-3,170.5),(8.5,10.3,11.5))-.3*noi(x,y,z,1.6,1.6,9,3),np.maximum(.2*(z-170)+y+1.6+0*x,161-z)),((-10,-15,159),(10,4,183)),.45,liso(0x17100d,.25,1.5),LANA,300),Parte(tr,((-4.5,-19,141),(4.5,-8,171)),.45,liso(0x17100d,.2,2),LANA,300),chaleco(0x45493a,0x4a4e3e,ancho=.95,z0=108,z1=146),*cargadores([-6.6,0,6.6],0x3f4335,z=114.5,hh=5.4,w=2.8),
     cinturon(0x3a2c1c,0x9c7a34,ancho=.95),pistolera(0x2b2118,-1),rodilleras(0x2b2e30),cajas([((16,7.5,115),(2.2,3.2,4.6),-.5),((-16,7.5,115),(2.2,3.2,4.6),.5),((-7,13.9,130),(3,1.2,3),0),((18.2,2,99),(2.2,4.2,4.8),-.1)],0x3c4033,340),radio(-10.6,y=13.4),mochila(0x3a4a4a,h=12,c2=0x7a5836)]; return P
if __name__=='__main__':
    for n in sys.argv[1:]: hornea(n,globals()[n]())
