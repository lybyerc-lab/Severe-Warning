# Paints assets/art/sky-*.webp: seven skies out of Lincoln's one painting, bent, joined, regraded and given
# their own horizon. The flat colour handed to ground() is the strip under the horizon, and it has to be
# the same colour as `haze` and `low` in that county's plan (Docs/COUNTY_ART_KIT.md).
# Needs: pip install numpy opencv-python-headless. Run: python3 tools/county-art/paint-skies.py
import cv2, numpy as np, os
from pathlib import Path
ART=Path(__file__).resolve().parents[2]/'assets'/'art'
B=cv2.imread(str(ART/'lincoln-sky.webp'),cv2.IMREAD_COLOR).astype(np.float32)/255; h0,w0=B.shape[:2]
W,H=1600,640; HZ=int(H*(1-.059))   # where the ground starts
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); u=xx/W; v=yy/H
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in (5,3,1)],np.float32)
def look(U,V):  # sample the painting above its hills
    V=np.clip(V,0,1)*.905; return cv2.remap(B,(U%1)*(w0-1),V*(h0-1),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def seam(U): return 1-np.abs(((U%2)-1))  # walk there and back so the two ends always meet
def warp(a,b,f,ph,flip=False,lo=.02,hi=.98):
    U=u+ph*.37+a*np.sin(6.283*(u*1+ph))+.5*a*np.sin(6.283*(v*1.3+ph*2)); q=(U*2)%1; d=np.minimum(q,1-q); U=seam(U*2)*(hi-lo)+lo
    if flip: U=1-U
    V=v**f+b*np.sin(6.283*(u*2+ph))*np.sin(np.pi*v); im=look(U,V); t=np.clip((d-.015)/.16,0,1); return im,(t*t*(3-2*t))[...,None]
def join(A,B_,m):  # each covers for the other where it folds
    (a,sa),(b,sb)=A,B_; wa=(1-m)*sa+.02*sa+1e-3; wb=m*sb+.02*sb+1e-3; k=wb/(wa+wb); k=cv2.GaussianBlur(k[...,0],(0,0),9)[...,None]; return a*(1-k)+b*k
def grade(im,stops,keep=.16,gain=1.0,gamma=1.0):
    y=im@np.array([.11,.55,.34],np.float32); y=np.clip((y-.03)/.72*gain,0,1)**gamma
    ts=np.linspace(0,1,len(stops)); C=np.stack([np.interp(y,ts,[s[k] for s in stops]) for k in range(3)],-1).astype(np.float32); return C*(1-keep)+np.clip(im,0,1)*keep
def glow(x,y,rx,ry,p=2): return np.exp(-(((np.minimum(np.abs(u-x),1-np.abs(u-x))/rx)**2+((v-y)/ry)**2)**(p/2))).astype(np.float32)[...,None]
def add(im,col,g): return 1-(1-im)*(1-hexc(col)*g)
def ground(im,far,near,line=None,soft=3):
    t=np.clip((yy-HZ)/(H-HZ),0,1)[...,None]; g=hexc(far)*np.ones_like(t); m=np.clip((yy-HZ+soft)/(2*soft),0,1)[...,None]; im=im*(1-m)+g*m
    if line is not None: im=add(im,line,np.exp(-((yy-HZ+4)/7)**2)[...,None]*.6)
    return im
def rays(im,x,y,col,n=9,seed=3,power=.35):
    r=np.random.default_rng(seed); a=np.arctan2(v-y,(u-x)*W/H); d=np.hypot(v-y,(u-x)*W/H); s=np.zeros_like(u)
    for k in range(n): q=r.uniform(-2.9,-.25); s+=np.exp(-((a-q)/r.uniform(.02,.06))**2)*r.uniform(.4,1)
    return add(im,col,(np.clip(s,0,1)*np.exp(-d*1.7)*power)[...,None])
def rain(im,x0,x1,col,seed=5,power=.28,top=.42):
    r=np.random.default_rng(seed); n=cv2.GaussianBlur(r.random((1,W)).astype(np.float32),(0,0),2.2); n=(n-n.min())/(n.max()-n.min()); n=np.repeat(n,H,0); n=cv2.warpAffine(n,np.float32([[1,-.16,0],[0,1,0]]),(W,H),borderMode=cv2.BORDER_WRAP)
    m=np.clip((u-x0)/.08,0,1)*np.clip((x1-u)/.08,0,1)*np.clip((v-top)/.25,0,1)*(v<.945); return add(im,col,(n*m*power)[...,None])
def save(n,im,q=80):
    im=np.clip(im,0,1); im=cv2.GaussianBlur(im,(0,0),.5); cv2.imwrite(str(ART/f'sky-{n}.webp'),(im*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); return im
S={}
def S_(*h): return [hexc(x) for x in h]
# Prairie: a dust-gold evening under one enormous shelf.
a=warp(.05,.05,.82,.1); b=warp(.09,-.04,1.15,.55,True); m=np.clip((v-.34+.06*np.sin(6.283*u*2))/.22,0,1)[...,None]; im=grade(join(a,b,m),S_('#16222f','#2f4353','#5d6a6b','#a89468','#f0c878','#fff0c0'),.10,1.15,.86)
im=add(im,'#ffcf7a',glow(.62,.93,.34,.24)*.75); im=rays(im,.62,.95,'#ffe2a0'); im=rain(im,.12,.34,'#b9c4c0'); S['prairie']=save('prairie',ground(im,'#a8926a','#6d6448','#ffe2a0'))
# Grain Belt: furnace light through harvest dust.
a=warp(.08,.08,1.25,.33,True); b=warp(.04,-.06,.8,.8); m=np.clip((v-.42+.08*np.sin(6.283*(u*2+.2)))/.3,0,1)[...,None]; im=grade(join(a,b,m),S_('#1a1413','#3a2622','#6b4030','#a8613a','#e89a52','#ffd9a0'),.08,1.12,.9)
im=add(im,'#ff9a48',glow(.30,.95,.30,.30)*.8); im=add(im,'#ffcf8a',glow(.30,.95,.05,.05)*.9); S['grain']=save('grain',ground(im,'#a0744c','#4a382e','#ffb060'))
# State Fair: the last of the pink, and the first stars.
a=warp(.10,.05,.7,.62); b=warp(.05,.07,1.1,.15,True); m=np.clip((v-.5+.07*np.sin(6.283*(u*2+.6)))/.3,0,1)[...,None]; im=grade(join(a,b,m),S_('#120d28','#2b1c4e','#5a3478','#a2508c','#f08a92','#ffd2b0'),.07,1.1,.95)
im=add(im,'#ff8a9a',glow(.55,.96,.42,.22)*.7); im=add(im,'#ffc890',glow(.55,.96,.16,.08)*.7); r=np.random.default_rng(9); st=np.zeros((H,W),np.float32)
for _ in range(260): cv2.circle(st,(int(r.integers(W)),int(r.random()**1.7*H*.5)),0 if r.random()<.75 else 1,float(r.uniform(.35,1)),-1)
im=add(im,'#fff2e0',(cv2.GaussianBlur(st,(0,0),.7)*1.5*(1-np.clip(im.mean(-1)*1.9,0,1)))[...,None]); S['fair']=save('fair',ground(im,'#4d3766','#241a38','#ff9ab0'))
# Bayou: warm rain that has not made up its mind.
a=warp(.06,.06,1.0,.45); b=warp(.12,.03,.9,.05,True); m=np.clip((v-.4+.09*np.sin(6.283*(u*2+.4)))/.34,0,1)[...,None]; im=grade(join(a,b,m),S_('#0e1e20','#203a3a','#446058','#7f9478','#c9cf96','#f4f0c4'),.10,1.1,.9)
im=add(im,'#e8e0a0',glow(.7,.93,.26,.20)*.6); im=rain(im,.05,.42,'#a9c4b4',8,.36,.3); S['bayou']=save('bayou',ground(im,'#6d8a7c','#3f5f58','#e4e2b0'))
# Pelican Key: postcard on the left, problem on the right.
a=warp(.05,.05,.75,.72,True); b=warp(.07,-.05,1.2,.25); m=np.clip((v-.46+.06*np.sin(6.283*(u*2+.9)))/.3,0,1)[...,None]; im=grade(join(a,b,m),S_('#0f2a44','#1f4f70','#4a8ca6','#96c4c4','#ffdcb0','#fff6e0'),.08,1.16,.84)
im=add(im,'#ffc89a',glow(.33,.94,.36,.18)*.75); im=add(im,'#fff0d0',glow(.33,.92,.06,.07)*.85); S['key']=save('key',ground(im,'#79b4bd','#1f6f86','#fff0d8'))
# Port Delta: steel, sodium lamps, and a flare that never goes out.
a=warp(.09,.06,1.1,.9); b=warp(.05,.05,.85,.4,True); m=np.clip((v-.44+.08*np.sin(6.283*(u*2+.1)))/.32,0,1)[...,None]; im=grade(join(a,b,m),S_('#10121f','#232a42','#454f6e','#75809a','#c8a48c','#ffd2a0'),.08,1.08,.95)
im=add(im,'#ff9c50',glow(.45,.97,.44,.12)*.7); im=add(im,'#ffb060',glow(.8,.96,.10,.08)*.6); S['port']=save('port',ground(im,'#3a4660','#1f2a40','#ffb878'))
# Skyline Plaza: the rain has just stopped, the lights have just come on, and the gap at the bottom is closing.
a=warp(.07,.05,.95,.3); b=warp(.06,-.05,1.2,.8,True); m=np.clip((v-.42+.08*np.sin(6.283*(u*2+.7)))/.3,0,1)[...,None]; im=grade(join(a,b,m),S_('#0a1822','#16323f','#2f5a68','#6a949a','#d6b98c','#ffe6b4'),.1)
im=add(im,'#ffb768',glow(.5,.97,.62,.10)*.62); im=add(im,'#ffd9a0',glow(.52,.95,.16,.07)*.7); im=rain(im,.68,.92,'#9fc0c8',11,.3,.34)
# More city than anybody has walked across, going blue with distance.
r=np.random.default_rng(1931)
for lay,(tone,k,lo,hi) in enumerate([('#7d9499',.55,14,58),('#5d7a84',.8,8,36)]):
    sil=np.zeros((H,W),np.float32); x=0
    while x<W:
        w=int(r.integers(7,19)); h=int(lo+(hi-lo)*r.random()**2.2); cv2.rectangle(sil,(x,HZ-h),(x+w-1,HZ+2),1,-1)
        if r.random()<.35: cv2.rectangle(sil,(x+w//3,HZ-h-int(3+h*.22)),(x+w-w//3,HZ-h),1,-1)
        if h>hi*.6 and r.random()<.6: cv2.line(sil,(x+w//2,HZ-h),(x+w//2,HZ-h-int(h*.4)),.8,1)
        x+=w+int(r.integers(0,6))
    sil=cv2.GaussianBlur(sil,(0,0),.7)[...,None]*k; im=im*(1-sil)+hexc(tone)*sil
im=add(im,'#ffb050',glow(.5,1.0,.9,.075)*.4); t=(np.clip((yy-(HZ-46))/46,0,1)**1.4)[...,None]*.94; im=im*(1-t)+hexc('#4f6d72')*t; S['metro']=save('metro',ground(im,'#4f6d72','#2b4048'))
print({k:f"{os.path.getsize(ART/f'sky-{k}.webp')//1024} KB" for k in S})
