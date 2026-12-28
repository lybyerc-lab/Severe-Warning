# Sculpts one continuous cow as a distance field, meshes it, unwraps it and paints it.
# python3 tools/asset-pipeline/sculpt-cow.py <repo root> <bold .ttf for the ear tag>
# Needs numpy scipy scikit-image xatlas fast-simplification pillow. Writes assets/art/cow-*.webp and the mesh block in the game.
import numpy as np, json, sys, base64
from skimage.measure import marching_cubes
import fast_simplification, xatlas
from PIL import Image, ImageDraw, ImageFont
from scipy.spatial import cKDTree
L=np.linalg.norm
def V(*a): return np.array(a,float)
def ell(p,c,r,R=None):
    q=p-V(*c)
    if R is not None: q=q@R
    r=V(*r); k0=L(q/r,axis=-1); k1=L(q/(r*r),axis=-1)+1e-9
    return k0*(k0-1)/k1
def cone(p,a,b,ra,rb):
    a=V(*a);b=V(*b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return L(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def rot(ax,ay,az):
    cx,sx,cy,sy,cz,sz=np.cos(ax),np.sin(ax),np.cos(ay),np.sin(ay),np.cos(az),np.sin(az)
    return V([1,0,0],[0,cx,-sx],[0,sx,cx])@V([cy,0,sy],[0,1,0],[-sy,0,cy])@V([cz,-sz,0],[sz,cz,0],[0,0,1])
EAR=rot(.0,.35,-.22)
HC=V(0,1.0,1.45); HS=1.17
EYE=rot(-.10,.36,0)
SIT=False                                    # the passenger: the same head on a cow who has taken a seat
def headspace(P): return V(0,1.2,1.74)+(P-V(0,1.46,.08))/.8 if SIT else HC+(P-HC)/HS
def parts(P):
    p=headspace(P); a=p; sg=0; p=p.copy(); p[...,0]=np.abs(p[...,0]); o={}
    c=ell(p,(0,1.20,1.74),(.62,.60,.57)); c=smin(c,ell(p,(.28,1.04,1.95),(.31,.28,.30)),.2)
    m=smin(ell(p,(0,.89,2.22),(.49,.33,.37)),ell(p,(.2,.89,2.28),(.30,.28,.34)),.2)
    m=smax(m,-ell(p,(.215,1.02,2.675),(.11,.08,.075),rot(0,0,.35)),.16)
    e=ell(p,(.94,1.42,1.60),(.41,.215,.10),EAR); e=smax(e,-ell(p,(.97,1.415,1.73),(.31,.145,.10),EAR),.05)
    hr=ell(p,(.30,1.70,1.62),(.12,.1,.12))
    q=V(.30,1.62,1.62); prev=q
    for i in range(1,7):
        t=i/6; nx=V(.30+.24*np.sin(t*1.9),1.62+.46*t,1.62+.10*t*t); hr=smin(hr,cone(p,prev,nx,.12*(1-(t-1/6))**.8+.022,.12*(1-t)**.8+.022),.03); prev=nx
    t=1e9
    for x,y,z,x2,y2,z2,r in ((0,1.76,1.78,.04,1.80,2.20,.14),(-.14,1.77,1.72,-.23,1.84,2.07,.12),(.15,1.78,1.70,.27,1.88,2.00,.12),(0,1.8,1.6,-.03,1.99,1.88,.14)):
        t=smin(t,cone(a,(x,y,z),(x2,y2,z2),r,.05),.06)
    o=dict(m=m,ear=e,earin=ell(p,(.97,1.415,1.70),(.30,.14,.13),EAR),eye=ell(p,(.285,1.32,2.17),(.185,.235,.155),EYE),horn=hr,tuft=t); hs=.8 if SIT else HS; o={k:v*hs for k,v in o.items()}; c=c*hs
    if SIT: return seated(P,c,o)
    p=P.copy(); s=np.where(p[...,0]<0,-1.,1.); p[...,0]=np.abs(p[...,0])
    b=ell(p,(0,.60,.62),(.75,.78,.78)); b=smin(b,ell(p,(0,.50,-.18),(.90,.78,1.0)),.45); b=smin(b,ell(p,(0,.66,-.98),(.72,.72,.70)),.45)
    b=smin(b,ell(p,(.2,1.05,-.98),(.34,.24,.4)),.3)
    b=smin(b,cone(p,(0,.78,.9),(0,1.08,1.55),.56,.44),.45)
    f=smin(cone(p,(.40,.42,.82),(.43,-.12,.84),.34,.20),cone(p,(.43,-.12,.84),(.43,-.56,.86),.20,.165),.12)
    h=smin(ell(p,(.42,.36,-.95),(.34,.52,.46)),cone(p,(.44,.0,-1.0),(.45,-.24,-1.10),.26,.185),.2); h=smin(h,cone(p,(.45,-.24,-1.10),(.45,-.56,-1.0),.185,.165),.12)
    b=smin(b,f,.28); b=smin(b,h,.3)
    a=P; b=smin(b,c,.24); o['skin']=smin(smin(b,o['m'],.09),o['ear'],.09); o['m']=o['m']-b
    hf=9
    for z,q in ((.88,1),(-.98,1)):
        k=cone(p,(.44,-.60,z),(.445,-.82,z+.05),.185,.225); k=smax(k,-(p[...,1]+.885),.05); k=smax(k,-cone(p,(.445,-.95,z+.33),(.445,-.60,z+.24),.03,.02),.04); hf=np.minimum(hf,k)
    o['hoof']=hf
    tl=smin(cone(a,(0,1.10,-1.5),(.02,1.10,-1.76),.10,.075),cone(a,(.02,1.10,-1.76),(.05,.88,-1.95),.075,.062),.08); tl=smin(tl,cone(a,(.05,.88,-1.95),(.10,.25,-1.97),.062,.05),.08)
    o['skin']=smin(o['skin'],tl,.07)
    o['brush']=smin(cone(a,(.10,.22,-1.95),(.11,.02,-1.97),.07,.135),cone(a,(.11,.02,-1.97),(.12,-.22,-1.93),.135,.03),.05)
    return o
def seated(P,c,o):
    p=P.copy(); p[...,0]=np.abs(p[...,0])
    b=smin(ell(p,(0,.46,0),(.56,.62,.48)),cone(p,(0,.8,0),(0,1.2,.03),.36,.32),.3)
    b=smin(b,cone(p,(.36,.80,.12),(.66,1.00,.50),.17,.13),.12); b=smin(b,cone(p,(.27,.08,.16),(.30,-.34,.38),.22,.16),.14)
    b=smin(b,c,.12); o['skin']=smin(smin(b,o['m'],.07),o['ear'],.07); o['m']=o['m']-b
    o['hoof']=np.minimum(cone(p,(.68,1.04,.55),(.72,1.16,.62),.145,.17),cone(p,(.30,-.38,.40),(.31,-.50,.45),.165,.20)); o['brush']=np.full(o['m'].shape,9.)
    return o
def sdf(P):
    o=parts(P); d=o['skin']
    for k,s in (('eye',.02),('horn',.03),('tuft',.03),('hoof',.03),('brush',.03)): d=smin(d,o[k],s)
    return d
def chunk(f,P,n=200000): return np.concatenate([f(P[i:i+n]) for i in range(0,len(P),n)])
def grad(P,e=.004):
    g=np.stack([chunk(sdf,P+d*e)-chunk(sdf,P-d*e) for d in np.eye(3)],-1); return g/(L(g,axis=1,keepdims=True)+1e-9)
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def step(d,w=.008): return np.clip(.5-d/(2*w),0,1)[...,None]
LOOKS={
 'holstein':dict(ink='#2a262d',coat='#fff6e6',spots=[(.75,1.0,.35,.62),(.9,.55,.02,.36),(-.8,.95,-.55,.6),(-.85,.5,-.2,.34),(.55,1.05,-1.25,.5),(.8,.55,-1.2,.3),(-.75,.9,.95,.40),(-.55,.1,-1.35,.3)],face=2),
 'brown':dict(ink='#8a4a22',coat='#fff1da',spots=[(.7,1.1,-.35,.68),(.9,.5,-.75,.36),(-.75,1.0,.35,.58),(-.9,.5,.7,.34),(-.6,1.0,-1.2,.5),(.7,.6,1.0,.36)],face=2),
 'cow17':dict(ink='#2a262d',coat='#fff6e6',spots=[(-.55,1.2,.30,.60),(-.9,.6,.05,.42),(.8,1.05,-.25,.62),(.9,.5,-.55,.36),(-.65,1.0,-1.25,.46),(.6,1.0,.95,.34),(.55,.2,-1.3,.3)],face=2),
 'patch':dict(ink='#2c272e',coat='#fff6e6',spots=[(-.7,1.1,-.1,.72),(-.9,.45,-.45,.36),(.75,.95,-.95,.60),(.9,.45,-.7,.33),(.75,.9,.72,.42)],face=1)}
def paint(P,N,look,smile=False):
    o=parts(P); q=LOOKS[look]; ink=hexc(q['ink']); coat=hexc(q['coat']); ax=np.abs(P[:,0]); x,y,z=P.T
    Q=headspace(P); hx=np.abs(Q[:,0]); X,Y,Z=Q.T; w=.05*np.sin(5.1*x+3.3*y+1)+.05*np.sin(4.3*z-2.7*y)+.03*np.sin(8*z+6*x)
    s=np.full(len(P),9.)
    for a,b,c,r in q['spots']: s=smin(s,L((P-V(a,b,c))*V(.9,1,1),axis=1)-r,.22)
    body=s+w if SIT else np.maximum(s+w,z-1.28)
    blaze=.115+.10*np.clip((1.75-Y)/.7,0,1)**2+.02*np.sin(6*Y)
    f=blaze-hx if q['face']==2 else blaze-X
    eyeRing=ell(np.stack([hx,Y,Z],1),(.285,1.32,2.17),(.23,.285,.22),EYE); f=smin(f,np.where((hx==X)|(q['face']==2),eyeRing,9.),.05); f=np.maximum(f,1.34-Z+.14*np.sin(4*Y)); f=smax(f,1.02+.05*np.sin(7*X)-Y,.1)
    col=coat+(ink-coat)*step(np.minimum(body,f))
    col=col+(ink-col)*step(o['ear']-.035,.02)
    pink=hexc('#ff9f90'); col=col+(pink-col)*step(o['m']-.004,.02)
    col=col+(hexc('#fb9388')-col)*step(np.maximum(o['earin'],-(N[:,2]-.15)*.2),.012)
    # nostrils, smile
    no=ell(np.stack([hx,Y,Z],1),(.215,1.02,2.60),(.085,.055,.2),rot(0,0,.35)); col=col+(hexc('#a34a4e')-col)*step(no,.012)*(Z>2.3)[:,None]
    if SIT or smile:
        cr=np.sqrt((Y-.755-.62*hx**2)**2+np.maximum(hx-.31,0)**2); col=col+(hexc('#8f4147')-col)*step(cr-.02,.01)*((Z>2.2)&(o['m']<.02))[:,None]
    for sx in (1,-1):                              # a little blush, a few freckles
        for a,b in ((.36,.93),(.42,.87),(.395,.99)): col=col+(hexc('#c86f68')-col)*step(np.hypot(X-sx*a,Y-b)-.012,.006)*(Z>2.2)[:,None]
    nb=lambda k:o[k]<np.minimum(o['skin'],.02)+.004
    horn=hexc('#f6e3b8')+(hexc('#a98458')-hexc('#f6e3b8'))*np.clip((Y-1.84)/.26,0,1)[:,None]**1.5; col=np.where(nb('horn')[:,None],horn,col)
    col=np.where(nb('tuft')[:,None],ink*1.0,col); col=np.where(nb('brush')[:,None],ink,col)
    col=np.where(nb('hoof')[:,None],hexc('#4a3d42'),col)
    # eyes: white, big dark iris with a warm rim, two highlights, a lid line
    R=EYE
    e=nb('eye'); u=(np.stack([hx,Y,Z],1)-V(.285,1.32,2.17))@R; ux,uy=u[:,0],u[:,1]; 
    E=np.repeat(hexc('#fffdf6')[None],len(P),0)
    ix,iy=ux+.022,uy+.012
    r=np.hypot(ix/.128,iy/.172); warm=hexc('#6b3f22')*(1+.9*np.clip(-iy/.15,0,1))[:,None]
    E=E+(hexc('#1b1216')-E)*step((r-1)*.1,.006); E=E+(warm-E)*step((r-.86)*.1,.006); E=E+(hexc('#120c10')-E)*step((np.hypot(ix/.084,iy/.115)-1)*.08,.012)
    gx=ix*np.sign(X) # the light comes from one side, so both highlights sit on the same side
    E=E+(1-E)*step(np.hypot(gx+.042,(iy-.075)/1.15)-.046,.005); E=E+(1-E)*.75*step(np.hypot(gx-.045,iy+.08)-.022,.005)
    lid=.212-1.5*ux**2-uy; E=E+(hexc('#1d161b')-E)*step(lid,.008)
    col=np.where(e[:,None],E,col)
    # soft shading: how closed-in is this spot
    ao=np.ones(len(P))
    for d,k in ((.05,.5),(.12,.55),(.25,.5),(.45,.35)): ao-=k*np.clip(d-chunk(sdf,P+N*d),0,None)/d*.55
    ao=np.clip(ao,.35,1); ao=np.where(e,np.maximum(ao,.93),ao)[:,None]
    shade=1-(1-ao)*V(.75,.9,.85)
    under=(.90+.10*np.clip((y+.5)/1.2,0,1))[:,None]
    return np.clip(col*shade*under,0,1)
H=.028
def field():
    lo,hi=((-1.2,-.85,-.7),(1.2,2.45,1.15)) if SIT else ((-1.6,-1.0,-2.2),(1.6,2.45,3.05))
    ax=[np.arange(a,b,H*(.8 if SIT else 1)) for a,b in zip(lo,hi)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); sh=G.shape[:3]; F=chunk(sdf,G.reshape(-1,3)).reshape(sh)
    v,f,_,_=marching_cubes(F,0,spacing=(ax[0][1]-ax[0][0],)*3); return v+V(*lo),f
def reduce(a,b,n):
    a,b=a.astype('f4'),b.astype('i4')
    for agg in (3,5,7,9):                       # one gentle pass can stall short of the target
        if len(b)>n*1.03: a,b=fast_simplification.simplify(a,b,target_count=n,agg=agg)
    assert len(b)<=n*1.1,('stalled at',len(b)); return a,b
def lod(v,f,n):
    # more facets where people look: the head is thinned out at a bigger scale than the rest
    c=V(0,1.1,1.75); k=1+(0 if SIT else 1.3)*np.clip((v[:,2]-1.75)/.3,0,1); big=c+(v-c)*k[:,None]
    a,b=reduce(big,f,n); a=v[cKDTree(big).query(a)[1]].astype(float)
    for _ in range(4): a-=grad(a)*chunk(sdf,a)[:,None]*.8
    t=a[b]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
    if np.sum(nn*grad(t.mean(1)))<0: b=b[:,::-1]
    return a,b
def unwrap(v,f,size):
    n=grad(v); at=xatlas.Atlas(); at.add_mesh(v.astype('f4'),f.astype('u4'),n.astype('f4'))
    c=xatlas.ChartOptions(); c.max_iterations=4; c.normal_seam_weight=.5; c.max_cost=6
    p=xatlas.PackOptions(); p.resolution=size; p.padding=3; p.bilinear=True
    at.generate(c,p); m,i,uv=at[0]; return v[m],n[m],i.astype(int),uv
def bake(v,f,uv,size,looks,smile=False):
    # raster every triangle into the sheet: which point of the cow is each pixel
    pos=np.zeros((size,size,3)); own=np.zeros((size,size),bool); used=own.copy(); px=uv*size
    for t in f:
        a,b,c=px[t]; lo=np.floor(np.min((a,b,c),0)-1.5).astype(int).clip(0,size-1); hi=np.ceil(np.max((a,b,c),0)+1.5).astype(int).clip(0,size-1)
        X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d; w0=1-w1-w2
        m=np.minimum(np.minimum(w0,w1),w2); inside=m>=-1e-6; yy,xx=Y.astype(int),X.astype(int)
        put=inside|((m*np.sqrt(abs(d))>-2.2)&~own[yy,xx])
        q=w0[...,None]*v[t[0]]+w1[...,None]*v[t[1]]+w2[...,None]*v[t[2]]
        pos[yy[put],xx[put]]=q[put]; used[yy[put],xx[put]]=True; own[yy[inside],xx[inside]]=True
    P=pos[used]
    for _ in range(3): P=P-grad(P)*chunk(sdf,P)[:,None]*.8
    N=grad(P); out={}
    for k in looks:
        im=np.ones((size,size,3))*hexc('#8c7f78'); im[used]=paint(P,N,k,smile); out[k]=(im*255).astype('u1')
    return out
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def bones(v):
    """How much each point follows the body (0), the four legs (1-4), the four shins (5-8), the head (9) and the tail (10)."""
    x,y,z=v.T; w=np.zeros((len(v),11)); 
    head=ss(-.05,.42,(y-.85)*.42+(z-1.15)*.9)*(z>.9); tail=ss(-1.60,-1.80,z)
    for k,(sx,f) in enumerate(((-1,1),(1,1),(-1,-1),(1,-1))):
        hz=.85 if f>0 else -1.0; r=np.hypot(x-sx*.44,(z-hz)*.85)
        near=np.where(y<-.45,(x*sx>0)*((z>-.08)==(f>0)),(1-ss(.30,.56,r))*ss(.0,.2,x*sx)); L=ss(.66,.0,y)*near*(1-tail); shin=ss(.04,-.26,y)
        w[:,1+k]=L*(1-shin); w[:,5+k]=L*shin
    w*=(1-head)[:,None]; w[:,9]=head; w[:,10]=tail; w[:,0]=np.clip(1-w[:,1:].sum(1),0,1); return w/w.sum(1,keepdims=True)
def front(X,Y,lift):
    """The point of her face straight behind (X,Y), given in the head's own measure."""
    P=np.stack([X*HS,HC[1]+(Y-HC[1])*HS,np.full(len(X),3.2)],1)
    for _ in range(60): P[:,2]-=np.clip(chunk(sdf,P),0,.2)*.7
    N=grad(P); return P+N*lift,N
def smile(dark):
    X=np.linspace(-.37,.37,17); mid=.755+.62*X**2; t=.017*np.sqrt(np.clip(1-(np.abs(X)/.385)**4,0,1))+.002
    a,n=front(X,mid+t,.008); b,m=front(X,mid-t,.008); v=np.concatenate([a,b]); k=len(X)
    f=np.array([q for i in range(k-1) for q in ((i,i+k,i+1),(i+1,i+k,i+k+1))]); return v,np.concatenate([n,m]),f,np.tile(dark,(len(v),1))
def pack(v,n,f,uv,w):
    top=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,top,1); q=np.round(q/q.sum(1,keepdims=True)*255); q[:,0]+=255-q.sum(1); top=np.where(q>0,top,0)
    raw=np.round(v*1e4).astype('<i2').tobytes()+np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes()+f.astype('<u2').tobytes()+np.round(n*127).astype('i1').tobytes()+top.astype('u1').tobytes()+q.astype('u1').tobytes()
    return [len(v),len(f),base64.b64encode(raw).decode()]
# The sheet, 1536 by 1024: the close-up cow, then the herd's, the far-away one, the passenger, and what Cow 17 wears.
W_,H_=1536,1024
AT=dict(near=(0,0,1024),herd=(1024,0,512),far=(1024,512,256),ride=(1280,512,256)); TAG=(1024,768,200,256); SW={'smile':(1290,800,'#8f4147'),'red':(1290,860,'#d3271c'),'gold':(1290,920,'#ffb728'),'dark':(1290,980,'#7a3a12')}
def onsheet(uv,box): return np.stack([(box[0]+uv[:,0]*box[2])/W_,1-(box[1]+uv[:,1]*box[2])/H_],1)
def swatch(k): return V((SW[k][0]+20)/W_,1-(SW[k][1]+20)/H_)
def dress():
    """Collar, bell and ear tag."""
    out=[]; ax=V(0,.42,.907)
    def add(v,n,f,uv,w): out.append((v,n,f,uv,w))
    axs=[np.arange(a,b,.022) for a,b in ((-1.1,1.1),(-.1,1.9),(.4,2.0))]; G=np.stack(np.meshgrid(*axs,indexing='ij'),-1); P=G.reshape(-1,3)
    band=lambda P:smax(chunk(sdf,P)-.05,np.abs((P-V(0,.80,1.12))@ax)-.085,.05)
    v,f,_,_=marching_cubes(band(P).reshape(G.shape[:3]),0,spacing=(.022,)*3); v=v+V(-1.1,-.1,.4); v,f=reduce(v,f,900); v=v.astype(float)
    n=np.stack([band(v+d*.01)-band(v-d*.01) for d in np.eye(3)],-1); n/=L(n,axis=1,keepdims=True)
    t=v[f]
    if np.sum(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])*n[f].mean(1))<0: f=f[:,::-1]
    # what is inside her nobody sees
    keep=(chunk(sdf,v)[f].max(1)>.02); f=f[keep]; u,i=np.unique(f,return_inverse=True); add(v[u],n[u],i.reshape(-1,3),np.tile(swatch('red'),(len(u),1)),bones(v[u]))
    low=v[np.argmin(v[:,1]-.4*v[:,2])]
    def lathe(c,prof,k,seg=12):
        a=np.linspace(0,2*np.pi,seg,endpoint=False); v=np.array([(np.cos(t)*r,y,np.sin(t)*r) for r,y in prof for t in a])+c; e=len(prof)
        f=np.array([q for j in range(e-1) for i in range(seg) for q in ((j*seg+i,(j+1)*seg+i,j*seg+(i+1)%seg),(j*seg+(i+1)%seg,(j+1)*seg+i,(j+1)*seg+(i+1)%seg))]); n=np.zeros_like(v); t=v[f]; g=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
        if np.sum(g*(t.mean(1)-c)*V(1,.2,1))<0: f=f[:,::-1]; g=-g
        for i in range(3): np.add.at(n,f[:,i],g)
        n/=L(n,axis=1,keepdims=True)+1e-9; add(v,n,f,np.tile(swatch(k),(len(v),1)),np.tile(bones(low[None]),(len(v),1)))
    c=low+V(0,-.02,.05); lathe(c,[(.03,.03),(.09,.0),(.13,-.09),(.15,-.2),(.20,-.27),(.17,-.275)],'gold'); lathe(c+V(0,-.30,0),[(.01,.06),(.065,.0),(.01,-.06)],'dark',8)
    # the tag, on the camera's side
    x,y,w,h=TAG
    for sx in (-1,):
        q=[V(sx*1.02,1.26,1.72),V(sx*1.30,1.26,1.72),V(sx*1.30,.90,1.76),V(sx*1.02,.90,1.76)]; q=[HC+(p-HC)*HS for p in q]; q=sorted(q[:2],key=lambda p:p[0])+sorted(q[2:],key=lambda p:-p[0]); v=np.array(q)
        uv=V([x/W_,1-y/H_],[(x+w)/W_,1-y/H_],[(x+w)/W_,1-(y+h)/H_],[x/W_,1-(y+h)/H_])
        # both faces, the back one a little behind and the right way round to read
        for back in (0,1): add(v-V(0,0,.03*back),np.tile(V(0,0,-1. if back else 1.),(4,1)),np.array([[0,1,2],[0,2,3]] if back else [[0,2,1],[0,3,2]]),uv[[1,0,3,2]] if back else uv,np.eye(11)[[9]*4])
    o=[[],[],[],[],[]]; base=0
    for v,n,f,uv,w in out:
        for k,q in enumerate((v,n,f+base,uv,w)): o[k].append(q)
        base+=len(v)
    return pack(*[np.concatenate(q) for q in o][:2],np.concatenate(o[2]),np.concatenate(o[3]),np.concatenate(o[4]))
def job(a):
    global SIT
    k,n,size,px=a; SIT=k=='ride'; v,f=field(); v,f=lod(v,f,n); v,nn,f,uv=unwrap(v,f,size); box=AT[k]
    ims={} if '--shape' in sys.argv else bake(v,f,uv,size,LOOKS,k=='far'); w=np.eye(11)[[0]*len(v)] if SIT else bones(v); uv=onsheet(uv,box); body=len(f)
    if k in('near','herd'):
        a,b,c,d=smile(swatch('smile')); f=np.concatenate([f,c+len(v)]); v=np.concatenate([v,a]); nn=np.concatenate([nn,b]); uv=np.concatenate([uv,d]); w=np.concatenate([w,np.eye(11)[[9]*len(a)]])
    return k,[*pack(v,nn,f,uv,w),body],ims
def other(k):
    global SIT
    SIT=False                                # this worker may have just finished the passenger
    if k=='dress': return k,dress()
    X,Y=np.meshgrid(np.linspace(-.46,.46,9),np.linspace(.60,1.0,9)); v,n=front(X.ravel(),Y.ravel(),.022); return k,[v.round(3).ravel().tolist(),n.round(2).ravel().tolist()]
if __name__=='__main__':
    from multiprocessing import Pool
    root=sys.argv[1]
    with Pool(4) as p:
        A=p.map_async(job,[('near',5200,1024,0),('herd',2400,512,0),('far',500,256,0),('ride',700,256,0)],1); B=p.map_async(other,['dress','mouth'],1); A=A.get(); B=dict(B.get())
    M={k:m for k,m,_ in A}; M['dress']=B['dress']
    for k,m in M.items(): print(k,'verts',m[0],'tris',m[1])
    for look in [] if '--shape' in sys.argv else LOOKS:      # --shape: the mesh and its bones only, the paint stays
        im=Image.new('RGB',(W_,H_),'#8c7f78')
        for k,_,ims in A: im.paste(Image.fromarray(ims[look]),AT[k][:2])
        d=ImageDraw.Draw(im)
        for x,y,c in SW.values(): d.rectangle((x-4,y-4,x+44,y+44),fill=c)
        x,y,w,h=TAG; d.rectangle((x,y,x+w,y+h-1),fill='#ffd23a'); d.rectangle((x+6,y+6,x+w-7,y+h-8),outline='#b98a12',width=5); d.ellipse((x+w/2-13,y+18,x+w/2+13,y+44),fill='#7a5a10')
        d.text((x+w/2,y+150),'17',font=ImageFont.truetype(sys.argv[2],150),fill='#241d24',anchor='mm')
        im.save(f'{root}/assets/art/cow-{look}.webp',quality=86,method=6)
    block='const COW_SHAPE='+json.dumps(M,separators=(',',':')).replace('],"','],\n "')+',\n COW_MOUTH='+json.dumps(B['mouth'],separators=(',',':'))+';\n'
    F=root+'/MechanicsLab/SevereWeather_Warning.html'; t=open(F,encoding='utf8',newline='').read(); a='// [SW:COWS:SHAPE:BEGIN]\n'; z='// [SW:COWS:SHAPE:END]\n'
    assert t.count(a)==1 and t.count(z)==1; i=t.index(a)+len(a); open(F,'w',encoding='utf8',newline='').write(t[:i]+block+t[t.index(z):]); print('mesh block',len(block))
