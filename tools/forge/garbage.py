# garbage.py : a rear-loading garbage truck of our own, from flat, bent and lofted sheets: a low cab-forward cab, a ribbed load body and a hopper with its cylinders.
# Sizes are the mean of what several makers publish for a 25-yard body on three axles; no maker's face. -> triangles and materials for lifted.py. Metres, z forward, x left.
import numpy as np,msh
M=lambda k:msh.MATS.index(k)
class Kit:
    def __init__(s): s.T=[];s.Q=[]
    def tri(s,a,b,c,m,l=0):
        t=np.array([a,b,c],float)
        if np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))>1e-8: s.T.append(t);s.Q.append(M(m)+32*l)
    def quad(s,a,b,c,d,m,l=0): s.tri(a,b,c,m,l);s.tri(a,c,d,m,l)
    def box(s,a,b,m,l=0):
        (x0,y0,z0),(x1,y1,z1)=[[f(p,q) for p,q in zip(a,b)] for f in (min,max)]
        for p in ([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],[(x0,y0,z1),(x0,y1,z1),(x0,y1,z0),(x0,y0,z0)],[(x0,y1,z0),(x0,y1,z1),(x1,y1,z1),(x1,y1,z0)],[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)],[(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[(x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)]): s.quad(*p,m,l)
    def grid(s,R,m,l=0): # rows of points, wound so that the first row's run crossed with the way to the next looks out
        R=np.array(R,float)
        for A,B in zip(R,R[1:]):
            for i in range(len(A)-1): s.quad(A[i],A[i+1],B[i+1],B[i],m,l)
    def tube(s,a,b,r,m,n=10,r2=None,caps=True):
        a,b=np.array(a,float),np.array(b,float);w=(b-a)/np.linalg.norm(b-a);u=np.cross(w,[0,1,0] if abs(w[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);v=np.cross(w,u);t=np.linspace(0,2*np.pi,n+1);r2=r if r2 is None else r2
        A=[a+r*(np.cos(q)*u+np.sin(q)*v) for q in t];B=[b+r2*(np.cos(q)*u+np.sin(q)*v) for q in t];s.grid([A,B],m)
        if caps:
            for i in range(n): s.tri(a,A[i+1],A[i],m);s.tri(b,B[i],B[i+1],m)
    def sheet(s,P,x0,x1,m): # a run of (z,y) drawn out across the truck; looks to the left hand of its run seen from +x
        s.grid([[(x1,y,z) for z,y in P],[(x0,y,z) for z,y in P]],m)
    def slab(s,P,x0,x1,m,edge=None): # a convex or star-shaped outline (z,y), anticlockwise seen from +x (z to the left), with its thickness; P[0] sees all of it
        for i in range(1,len(P)-1): a,b,c=P[0],P[i],P[i+1];s.tri((x1,a[1],a[0]),(x1,b[1],b[0]),(x1,c[1],c[0]),m);s.tri((x0,a[1],a[0]),(x0,c[1],c[0]),(x0,b[1],b[0]),m)
        s.grid([[(x0,y,z) for z,y in [*P,P[0]]],[(x1,y,z) for z,y in [*P,P[0]]]],edge or m)
AX=[2.45,-2.45];R=.52
def cab(k):
    Y=np.array([1.12,1.3,1.55,1.9,2.3,2.62,2.74,2.83,2.89,2.93]);ZF=np.interp(Y,[1.12,1.55,2.62,2.74,2.83,2.89,2.93],[3.93,3.92,3.72,3.67,3.58,3.45,3.25]);HW=np.interp(Y,[1.12,1.55,2.62,2.74,2.83,2.89,2.93],[1.19,1.2,1.13,1.11,1.06,.98,.86]);ZB=np.interp(Y,[1.12,2.74,2.83,2.89,2.93],[1.74,1.76,1.8,1.88,2.0]);r=.16;bow=.05
    f=lambda A:(lambda y:float(np.interp(y,Y,A)));zf,hw,zb=f(ZF),f(HW),f(ZB)
    def at(y,u,o=0.): # u: 0..1 up the left side, 1..2 round the corner, 2..3 to the middle; o: how far off the sheet
        w,c,b=hw(y),zf(y)-bow,zb(y)
        if u<=1: return np.array([w+o,y,b+(c-r-b)*u])
        if u<=2: t=(u-1)*np.pi/2;return np.array([w-r+(r+o)*np.cos(t),y,c-r+(r+o)*np.sin(t)])
        x=(w-r)*(3-u);return np.array([x,y,c+bow*(1-(3-u)**2)+o])
    def patch(y0,y1,u0,u1,m,o,ny=3,nu=4,l=0):
        for s in (1,-1):
            G=[[at(y,u,o)*[s,1,1] for u in np.linspace(u0,u1,nu+1)] for y in np.linspace(y0,y1,ny+1)];k.grid(G if s<0 else G[::-1],m,l)
    U=[0,.5,1,*np.linspace(1,2,6)[1:],2.25,2.5,2.75,3]
    for s in (1,-1):
        G=[[at(y,u)*[s,1,1] for u in U] for y in Y];k.grid(G if s<0 else G[::-1],'boxWhite')
        for a,b in zip(Y,Y[1:]): q=[(s*hw(a),a,zb(a)),(s*hw(b),b,zb(b)),(0,b,zb(b)),(0,a,zb(a))];k.quad(*(q if s<0 else q[::-1]),'boxWhite')
        top=[at(Y[-1],u)*[s,1,1] for u in U];c=(0,Y[-1]+.015,2.6)
        for a,b in zip(top,top[1:]): k.tri(*((c,b,a) if s<0 else (c,a,b)),'boxWhite')
        a,b=(0,Y[-1],zb(Y[-1])),top[0];k.tri(*((c,b,a) if s<0 else (c,a,b)),'boxWhite')
    u=lambda z,y:(z-zb(y))/(zf(y)-bow-r-zb(y)) # where on the side a place along the truck is
    # Glass in black gaskets, lying on the sheet: a screen that wraps into the corners, door windows with a dropped front corner, small quarter panes behind.
    patch(1.50,2.66,1.62,3,'black',.004,6,10);patch(1.56,2.60,1.74,3,'glass',.008,6,10)
    def window(z0,z1,y0,y1,drop,m,o,n=5):
        for s in (1,-1):
            lo=[y0 if z0+(z1-z0)*i/n<z1-.42 else y0-drop*min(1,(z0+(z1-z0)*i/n-(z1-.42))/.14) for i in range(n+1)];G=[]
            for j in range(5): G.append([at(lo[i]+(y1-lo[i])*j/4,u(z0+(z1-z0)*i/n,lo[i]+(y1-lo[i])*j/4),o)*[s,1,1] for i in range(n+1)])
            k.grid(G if s<0 else G[::-1],m)
    window(2.60,3.56,1.62,2.60,.22,'black',.004,8);window(2.65,3.52,1.67,2.55,.2,'glass',.008,8);window(1.98,2.46,1.72,2.58,0,'black',.004,2);window(2.02,2.42,1.76,2.54,0,'glass',.008,2)
    for z in (2.53,3.62): # the door's shut lines
        for s in (1,-1): G=[[at(y,u(z+d,y),.003)*[s,1,1] for d in (-.006,.006)] for y in np.linspace(1.14,2.68,6)];k.grid(G if s<0 else G[::-1],'dark')
    for s in (1,-1):
        k.box((s*1.19,1.40,2.62),(s*1.235,1.445,2.80),'black') # handle
        k.tube((s*1.235,1.35,2.47),(s*1.235,2.35,2.47),.014,'black',6) # grab rail
        # Mirrors on their arms, before the corner
        k.tube((s*1.14,2.55,3.62),(s*1.40,2.50,3.86),.014,'black',5);k.tube((s*1.17,1.62,3.72),(s*1.40,1.66,3.86),.014,'black',5)
        k.box((s*1.29,1.72,3.82),(s*1.52,2.30,3.93),'black');k.quad(*[(s*x,y,3.815) for x,y in ([(1.31,1.74),(1.31,2.28),(1.50,2.28),(1.50,1.74)] if s<0 else [(1.50,1.74),(1.50,2.28),(1.31,2.28),(1.31,1.74)])],'chrome')
        # Below the floor, before the wheel: the step well, the corner of the nose.
        k.box((s*.62,.50,3.02),(s*1.185,1.125,3.80),'boxWhite');k.box((s*1.188,.56,3.10),(s*1.192,.86,3.56),'black');k.box((s*.9,.60,3.12),(s*1.21,.63,3.54),'alloy');k.box((s*.9,.88,3.12),(s*1.20,.905,3.54),'alloy')
        # The arch over the front wheel
        t=np.radians(np.linspace(-2,182,17));P=[(AX[0]+.605*np.cos(q),R+.605*np.sin(q)) for q in t];O=[(AX[0]+.66*np.cos(q),R+.66*np.sin(q)) for q in t];x0,x1=s*.78,s*1.235
        for A,B,C,D in zip(P,P[1:],O,O[1:]):
            q=[(x1,A[1],A[0]),(x1,C[1],C[0]),(x1,D[1],D[0]),(x1,B[1],B[0])];k.quad(*(q if s<0 else q[::-1]),'black')
            q=[(x0,C[1],C[0]),(x1,C[1],C[0]),(x1,D[1],D[0]),(x0,D[1],D[0])];k.quad(*(q if s>0 else q[::-1])[::-1],'black')
            q=[(x0,A[1],A[0]),(x1,A[1],A[0]),(x1,B[1],B[0]),(x0,B[1],B[0])];k.quad(*(q if s>0 else q[::-1]),'under')
    # The nose under the screen: a dark grille panel, lamps in the ends of the bumper.
    k.box((-1.02,.62,3.60),(1.02,1.125,3.86),'boxWhite');patch(1.13,1.42,2.42,3,'black',.006,2,4)
    k.box((-.70,.74,3.86),(.70,1.10,3.885),'black')
    for i in range(5): y=.775+i*.066;k.box((-.67,y,3.885),(.67,y+.03,3.90),'dark')
    B=[(3.80,.40),(3.93,.42),(3.985,.50),(3.985,.66),(3.95,.73),(3.80,.74)];k.slab(B[::-1],-1.0,1.0,'black')
    for s in (1,-1):
        E=[(1.0,3.985),(1.12,3.95),(1.21,3.86),(1.23,3.70)] # the bumper's ends, bent back
        for (xa,za),(xb,zb_) in zip(E,E[1:]):
            q=[(s*xa,.42,za),(s*xb,.42,zb_),(s*xb,.72,zb_),(s*xa,.72,za)];k.quad(*(q if s>0 else q[::-1]),'black');q=[(s*xa,.72,za),(s*xb,.72,zb_),(s*1.0,.735,3.72)];k.tri(*(q if s>0 else q[::-1]),'black')
        x0,x1=.735,1.03;k.box((s*x0,.80,3.80),(s*(x1+.14),1.08,3.895),'black')
        k.quad(*[(s*x,y,3.90) for x,y in ([(x0+.02,.83),(x1,.83),(x1,1.05),(x0+.02,1.05)] if s>0 else [(x1,.83),(x0+.02,.83),(x0+.02,1.05),(x1,1.05)])],'lamp',1)
        k.quad(*[(s*x,y,3.90) for x,y in ([(x1+.015,.83),(x1+.12,.83),(x1+.12,1.05),(x1+.015,1.05)] if s>0 else [(x1+.12,.83),(x1+.015,.83),(x1+.015,1.05),(x1+.12,1.05)])],'amber',3 if s>0 else 4)
        k.tube((s*.10,1.50,3.935),(s*.86,1.62,3.915),.011,'black',5);k.tube((s*.16,1.52,3.94),(s*.62,1.60,3.93),.016,'black',5) # wipers at rest
    for x in (-.8,-.2,0,.2,.8): k.box((x-.045,2.80,3.56),(x+.045,2.85,3.64),'amber',6)
    k.box((-.5,2.93,2.2),(.5,3.08,2.95),'boxWhite');k.tube((.0,2.94,3.12),(.0,3.06,3.12),.07,'amber',10,.055)
def load(k):
    # The body: its sides bent in at the top, ribs outside, a skirt rail; what stands before it.
    w=1.20;P=[(w,1.12),(w+.015,1.6),(w+.02,2.2),(w,2.85),(w-.05,3.08),(w-.16,3.25),(w-.34,3.34),(.45,3.385),(0,3.40)];z0,z1=-3.42,1.52
    for s in (1,-1):
        Z=np.linspace(z0,z1,5);G=[[(s*x,y,z) for z in Z] for x,y in P];k.grid(G if s<0 else G[::-1],'paint')
        for (xa,ya),(xb,yb) in zip(P,P[1:]):
            q=[(s*xa,ya,z1),(s*xb,yb,z1),(0,yb,z1),(0,ya,z1)];k.quad(*(q if s>0 else q[::-1]),'paint')
        for z in np.linspace(z0+.10,z1-.06,9): # ribs up the side and over the shoulder
            O=[(s*(x+.055*(1 if y<3 else .8)),y+(.05 if y>3 else 0)) for x,y in P[:-1]];I=[(s*x,y) for x,y in P[:-1]];a,b=z-.045,z+.045
            G=[[(x,y,a) for x,y in O],[(x,y,b) for x,y in O]];k.grid(G if s>0 else G[::-1],'paint')
            for q,flip in ((a,s<0),(b,s>0)):
                for i in range(len(O)-1): e=[(*O[i],q),(*O[i+1],q),(*I[i+1],q),(*I[i],q)];k.quad(*(e if flip else e[::-1]),'paint')
        k.box((s*1.0,1.02,z0),(s*(w+.06),1.16,z1),'dark')
        for z in (z0+.3,(z0+z1)/2,z1-.3): k.box((s*(w+.055),1.06,z-.05),(s*(w+.078),1.115,z+.05),'red' if z<-3 else 'amber',6)
    k.quad((-w,1.12,z1),(w,1.12,z1),(w,1.02,z1),(-w,1.02,z1),'dark')
    # Behind the cab: air cleaner, exhaust, the pump's box; under the floor frame, tank, boxes and flaps.
    k.box((-1.02,.98,1.56),(.50,2.45,1.72),'dark');k.tube((.86,1.05,1.63),(.86,2.55,1.63),.095,'alloy',12);k.tube((.86,2.55,1.63),(.86,3.32,1.63),.052,'chrome',10)
    for s in (1,-1): k.box((s*.36,.62,-4.5),(s*.46,1.02,3.3),'under');k.box((s*.72,.28,-3.76),(s*1.20,1.02,-3.735),'black');k.box((s*.72,.30,-1.13),(s*1.20,1.02,-1.11),'black')
    k.box((-1.16,1.0,-3.7),(1.16,1.03,1.5),'under')
    k.tube((.86,.74,.15),(.86,.74,1.45),.29,'alloy',18);[k.tube((.86,.74,z),(.86,.74,z+.05),.297,'dark',18,caps=False) for z in (.42,1.12)]
    k.box((-1.16,.48,.35),(-.62,.98,1.40),'black');k.box((-1.17,.52,.42),(-1.16,.94,.86),'dark');k.box((-1.17,.52,.90),(-1.16,.94,1.34),'dark')
    for z in AX[1:]: # the tandem's guards
        for s in (1,-1): k.box((s*.70,1.085,z-1.28),(s*1.2,1.11,z+1.28),'black')
def hopper(k):
    # Two cheeks and, between them, the roof, the bowl the bags fall into and the plate that sweeps them forward.
    C=[(-3.44,1.02),(-3.44,3.38),(-3.95,3.33),(-4.42,3.02),(-4.80,2.45),(-4.98,1.95),(-5.36,1.22),(-5.40,1.05),(-5.26,.76),(-4.86,.60),(-4.30,.62),(-3.80,.82)]
    for s in (1,-1):
        a,b=sorted((s*1.10,s*1.245));c=(-4.2,1.9);n=len(C)
        for i in range(n):
            p,q=C[i],C[(i+1)%n]
            for x,f in ((b,1),(a,0)): t=[(x,c[1],c[0]),(x,p[1],p[0]),(x,q[1],q[0])];k.tri(*(t if f else t[::-1]),'paint')
        k.grid([[(b,y,z) for z,y in [*C,C[0]]],[(a,y,z) for z,y in [*C,C[0]]]],'paint')
        e=s*1.245
        for (za,ya),(zb,yb) in zip(C[2:7],C[3:8]): # the cheek's stiffened edge
            d=np.array([zb-za,yb-ya]);d=np.array([-d[1],d[0]])/np.linalg.norm(d)*-.10;t=[(e+s*.03,ya,za),(e+s*.03,yb,zb),(e+s*.03,yb+d[1],zb+d[0]),(e+s*.03,ya+d[1],za+d[0])];m=np.cross(np.subtract(t[1],t[0]),np.subtract(t[2],t[0]))[0]*s;k.quad(*(t if m>0 else t[::-1]),'paint')
            u=[(e,yb+d[1],zb+d[0]),(e,ya+d[1],za+d[0]),(e+s*.03,ya+d[1],za+d[0]),(e+s*.03,yb+d[1],zb+d[0])];k.quad(*u,'paint');k.quad(*u[::-1],'paint')
        # The lifting cylinder and the packing cylinder outside, in their brackets
        k.box((e,2.98,-3.62),(e+s*.10,3.16,-3.46),'dark');k.tube((e+s*.055,3.06,-3.54),(e+s*.055,2.0,-3.98),.048,'black',10);k.tube((e+s*.055,2.0,-3.98),(e+s*.055,1.46,-4.20),.026,'chrome',8);k.box((e,1.36,-4.30),(e+s*.10,1.50,-4.12),'dark')
        # Lamps in a steel frame at the foot of the cheek, the high ones above, a step and a rail for the crew
        for y0,y1,m,l in ((1.60,1.74,'red',2),(1.44,1.58,'amber',3 if s>0 else 4),(1.28,1.42,'lamp',5)):
            z=np.interp(y0,[1.22,1.95],[-5.36,-4.98])-.03;x0,x1=sorted((s*1.11,s*1.235));k.box((x0-.008,y0-.012,z-.01),(x1+.008,y1+.012,z+.12),'black');k.quad((x1,y0,z-.012),(x0,y0,z-.012),(x0,y1,z-.012),(x1,y1,z-.012),m,l)
        k.box((s*1.12,3.06,-4.42),(s*1.22,3.16,-4.36),'red',6);k.box((s*.98,3.33,-3.92),(s*1.08,3.42,-3.80),'amber',6)
        k.box((s*.80,.54,-5.36),(s*1.24,.575,-5.00),'dark');[k.box((s*q,.575,-5.10),(s*(q+.05),.80,-5.04),'dark') for q in (.84,1.15)]
        k.tube((s*1.30,1.75,-4.80),(s*1.30,2.55,-4.52),.016,'alloy',6);k.box((s*1.24,1.74,-4.82),(s*1.31,1.77,-4.78),'alloy');k.box((s*1.24,2.53,-4.54),(s*1.31,2.56,-4.50),'alloy')
    x=1.10
    k.sheet([(-3.44,3.38),(-3.95,3.33),(-4.42,3.02),(-4.80,2.45)],-x,x,'paint');k.sheet([(-4.80,2.45),(-4.72,2.36)],-x,x,'dark') # the roof and its lip
    k.sheet([(-5.36,1.22),(-5.40,1.05),(-5.26,.76),(-4.86,.60),(-4.30,.62),(-3.80,.82),(-3.44,1.02)],-x,x,'paint') # the bowl from outside
    k.sheet([(-4.72,2.36),(-4.30,2.30),(-4.12,1.72),(-4.18,1.30),(-4.42,.98),(-4.78,.88),(-5.10,.98),(-5.30,1.20),(-5.36,1.22)][::1],-x,x,'under') # and from inside
    k.box((-x,1.36,-4.56),(x,2.34,-4.44),'dark');[k.box((q-.03,1.38,-4.60),(q+.03,2.30,-4.56),'dark') for q in (-.8,-.27,.27,.8)] # the sweep plate with its ribs
    for i in range(12): a=-1.08+i*.18;k.quad((a+.18,1.08,-5.408),(a,1.08,-5.408),(a,1.20,-5.375),(a+.18,1.20,-5.375),'red' if i%2 else 'white') # the striped sill
    for q in (-.55,.55): k.box((q-.24,.80,-5.46),(q+.24,1.02,-5.36),'dark');k.box((q-.20,1.02,-5.48),(q+.20,1.06,-5.38),'alloy') # cart lifters
    k.box((-.17,.66,-5.33),(.17,.80,-5.29),'dark')
def garbage():
    k=Kit();cab(k);load(k);hopper(k);return np.array(k.T),np.array(k.Q),dict(axles=AX,R=R,track=2.08)
