# Paints assets/art/county-trees.webp: juniper, palm, leaning palm, cypress with moss, live oak with moss, pine.
# The order is the order of CTY_TREE in [SW:COUNTY:SHARED], which starts at cell 4; Lincoln's four oaks come first.
# Needs: pip install numpy pillow cairocffi opencv-python-headless. Run: python3 tools/county-art/paint-trees.py
from pathlib import Path
import cairocffi as C, numpy as np, math, random
from PIL import Image
H=640; CELLS=[('juniper',214),('palm',404),('lean',440),('cypress',420),('oak',590),('pine',332)]; W=sum(w for _,w in CELLS)
surf=C.ImageSurface(C.FORMAT_ARGB32,W,H); c=C.Context(surf); L=(-.62,-.78)
def hexc(h): return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
def mix(a,b,t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def ramp(p,t):
    t=max(0,min(.9999,t))*(len(p)-1); i=int(t); return mix(p[i],p[i+1],t-i)
def leaf(x,y,l,w,a,col,al=1):
    c.save(); c.translate(x,y); c.rotate(a); c.move_to(-l/2,0); c.curve_to(-l*.2,-w,l*.25,-w*.9,l/2,0); c.curve_to(l*.25,w*.9,-l*.2,w,-l/2,0); c.set_source_rgba(*col,al); c.fill(); c.restore()
def limb(pts,w0,w1,pal,R,rings=0):
    # tapered, lit from the left
    n=60; P=[]
    for i in range(n+1):
        t=i/n*(len(pts)-1); k=min(int(t),len(pts)-2); u=t-k; p0=pts[max(k-1,0)];p1=pts[k];p2=pts[k+1];p3=pts[min(k+2,len(pts)-1)]
        f=lambda a,b,d,e:.5*((2*b)+(-a+d)*u+(2*a-5*b+4*d-e)*u*u+(-a+3*b-3*d+e)*u**3)
        P.append((f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])))
    for s in range(7):
        q=s/6; c.set_line_cap(C.LINE_CAP_ROUND)
        for i in range(n):
            t=i/n; w=w0+(w1-w0)*t; dx=P[i+1][0]-P[i][0]; dy=P[i+1][1]-P[i][1]; m=math.hypot(dx,dy) or 1; nx,ny=-dy/m,dx/m
            off=(q-.5)*w*(-1 if nx>0 else 1); 
            c.set_source_rgb(*ramp(pal,.05+.95*q)); c.set_line_width(w/5+1); c.move_to(P[i][0]+nx*off*(1 if nx<0 else 1),P[i][1]+ny*off); c.line_to(P[i+1][0]+nx*off,P[i+1][1]+ny*off); c.stroke()
    if rings:
        for i in range(0,n,rings):
            t=i/n; w=w0+(w1-w0)*t; dx=P[i+1][0]-P[i][0]; dy=P[i+1][1]-P[i][1]; m=math.hypot(dx,dy) or 1; nx,ny=-dy/m,dx/m
            c.set_source_rgba(.16,.1,.06,.55); c.set_line_width(2); c.move_to(P[i][0]-nx*w*.5,P[i][1]-ny*w*.5); c.curve_to(P[i][0]-nx*w*.2,P[i][1]-ny*w*.2+w*.18,P[i][0]+nx*w*.2,P[i][1]+ny*w*.2+w*.18,P[i][0]+nx*w*.5,P[i][1]+ny*w*.5); c.stroke()
    return P
def clump(cx,cy,rx,ry,n,pal,l,w,R,droop=.3,spread=1.0,dark=0.0):
    d=[]
    for i in range(n):
        a=R.random()*6.283; r=math.sqrt(R.random()); r=r**.85; x=math.cos(a)*r; y=math.sin(a)*r
        if y>.35: y=.35+(y-.35)*.55
        s=.5+.46*(x*L[0]+y*L[1])+R.gauss(0,.11)-dark; edge=r>.86
        d.append((s+(.05 if edge else 0),cx+x*rx,cy+y*ry,math.atan2(y*ry,x*rx)*spread+R.gauss(0,.7)+droop,R.uniform(.75,1.3)))
    d.sort(key=lambda t:t[0])
    for s,x,y,a,k in d: leaf(x,y,l*k,w*k,a,ramp(pal,s))
def moss(x,y,l,R,pal,n=9):
    for i in range(n):
        q=x+R.gauss(0,5); ln=l*R.uniform(.45,1.1); c.set_source_rgba(*ramp(pal,R.random()),.9); c.set_line_width(R.uniform(1.4,3)); c.move_to(q,y); c.curve_to(q+R.gauss(0,5),y+ln*.35,q+R.gauss(0,6),y+ln*.7,q+R.gauss(0,4),y+ln); c.stroke()
G=lambda *h:[hexc(x) for x in h]
bark=G('#2b1a10','#5d3f26','#a37a4c','#d9b27a'); pbark=G('#3a2a1c','#7a5f42','#b99a70','#e8d2a4'); grey=G('#2e2a24','#645c4e','#a39a84','#d6cdb0')
x0=0
def cell(name,w):
    R=random.Random({'juniper':5,'palm':11,'lean':23,'cypress':31,'oak':47,'pine':59}[name]); cx=x0+w/2; base=H-10
    if name=='juniper':
        limb([(cx,base),(cx-2,base-120)],20,12,bark,R)
        pal=G('#1f4234','#2f5c40','#4b8054','#80aa64','#c6d68a')
        for i in range(30):
            t=i/29; y=base-60-t*520; r=(1-t)**.8*84+10; clump(cx+R.gauss(0,r*.24),y,r,34,int(150+r*3),pal,13,3.4,R,droop=-.9,dark=.06*(1-t))
    elif name in('palm','lean'):
        lean=name=='lean'; top=(cx+(18 if lean else 8),190 if lean else 176); pts=[(cx-(150 if lean else 14),base),(cx-(118 if lean else 12),base-150),(cx-(50 if lean else 2),base-290),top]
        limb(pts,34,17,pbark,R,rings=2)
        pal=G('#1d4a2c','#2f7040','#4f9c46','#94c450','#e4e884'); fr=[]
        for i in range(17):
            a=-math.pi/2+(i-8)/8*2.35+R.gauss(0,.08); fr.append((abs(i-8)/8,a))
        fr.sort(key=lambda t:-t[0])
        for q,a in fr:
            ln=R.uniform(165,200)*(1 if q<.8 else .86); ex=top[0]+math.cos(a)*ln*1.02; ey=top[1]+math.sin(a)*ln*.62+ (q**1.5)*96+18; mx=top[0]+math.cos(a)*ln*.55; my=top[1]+math.sin(a)*ln*.86-22
            prev=None
            for j in range(56):
                t=j/55; x=(1-t)**2*top[0]+2*(1-t)*t*mx+t*t*ex; y=(1-t)**2*top[1]+2*(1-t)*t*my+t*t*ey
                if prev:
                    d=math.atan2(y-prev[1],x-prev[0]); k=math.sin(math.pi*min(1,t*1.04+.08))**.55*46*(1-.25*t)
                    for s in (-1,1):
                        an=d+s*(1.02-.5*t)+(.28*(1 if math.cos(d+s)>0 else -1)); lit=.42-.34*math.sin(an)*1+.28*(-math.cos(d))+R.gauss(0,.08)-(q*.16)
                        leaf(x+math.cos(an)*k*.5,y+math.sin(an)*k*.5+k*.1,k,2.7,an,ramp(pal,lit))
                prev=(x,y)
            c.set_source_rgba(.82,.8,.42,.7); c.set_line_width(2); c.move_to(*top); c.curve_to((top[0]+2*mx)/3,(top[1]+2*my)/3,(ex+2*mx)/3,(ey+2*my)/3,ex,ey); c.stroke()
        for i in range(6): 
            a=R.random()*6.28; g=C.RadialGradient(top[0]+math.cos(a)*13-3,top[1]+12+math.sin(a)*7-3,1,top[0]+math.cos(a)*13,top[1]+12+math.sin(a)*7,10); g.add_color_stop_rgb(0,.78,.6,.32); g.add_color_stop_rgb(1,.28,.17,.08); c.set_source(g); c.arc(top[0]+math.cos(a)*13,top[1]+12+math.sin(a)*7,9,0,7); c.fill()
    elif name=='cypress':
        for s in (-1,-.5,.45,1): limb([(cx+s*48,base+4),(cx+s*22,base-52),(cx+s*7,base-120)],22,14,grey,R)
        limb([(cx,base),(cx-4,base-190),(cx+6,base-380),(cx,110)],46,10,grey,R)
        pal=G('#16301f','#2d5030','#5a7a3a','#93a24c','#d3cf80'); mp=G('#5d6a52','#8c9a78','#c3ccaa')
        br=[]
        for i,(y,l,s) in enumerate([(430,138,-1),(385,150,1),(352,128,-1),(300,140,1),(262,112,-1),(205,116,1),(172,84,-1),(140,70,1)]):
            limb([(cx,y+26),(cx+s*l*.5,y+4),(cx+s*l,y-10)],12,4,grey,R); br.append((y-6,l,s))
        for y,l,s in br:
            for k in (.4,.72,1): clump(cx+s*l*k,y-8+R.gauss(0,5),50,21,330,pal,12,2.7,R,droop=.2)
            for k in (.35,.6,.85,1.05): moss(cx+s*l*k,y+8,R.uniform(40,78),R,mp)
        for k in range(4): clump(cx+(k-1.5)*36,104-abs(k-1.5)*-9,50,28,360,pal,12,2.8,R)
    elif name=='oak':
        limb([(cx-6,base),(cx-2,base-110),(cx,base-200)],62,46,bark,R)
        for s,pts in ((-1,[(0,-150),(-70,-230),(-150,-262),(-235,-250)]),(1,[(0,-150),(70,-240),(150,-280),(230,-262)]),(-1,[(0,-180),(-50,-290),(-95,-370)]),(1,[(0,-180),(48,-300),(100,-385)]),(1,[(0,-190),(4,-330),(0,-430)])):
            limb([(cx+a,base+b) for a,b in pts],34,9,bark,R)
        pal=G('#2c4a2a','#4a6e34','#76963e','#a9b552','#e8da7a'); mp=G('#6a7258','#98a27e','#ccd0ac')
        for x,y,r in [(-215,-262,62),(205,-280,64),(-150,-310,74),(140,-335,76),(-80,-370,78),(75,-398,80),(-5,-440,82),(-110,-430,58),(112,-452,56),(-232,-226,38),(236,-238,38),(0,-345,70),(-45,-300,56),(60,-300,56)]: clump(cx+x,base+y,r*1.12,r*.62,int(r*8),pal,14,4,R)
        for i in range(24): moss(cx+R.uniform(-245,245),base-250+R.uniform(-40,26),R.uniform(40,84),R,mp,8)
    else:
        limb([(cx+8,base),(cx-4,base-240),(cx+8,base-440),(cx,60)],26,9,G('#321b12','#74452c','#b57a4c','#e2ae74'),R)
        pal=G('#234a30','#3a6a3a','#5f9444','#9abb56','#e0e08c')
        for y,l,s in [(338,88,1),(316,112,-1),(284,74,-1),(262,108,1),(238,84,-1),(206,66,1),(188,98,-1),(160,82,1),(138,54,-1),(112,58,1),(95,44,-1)]:
            limb([(cx,y+18),(cx+s*l*.55,y+2),(cx+s*l,y-14)],8,3,bark,R)
            for k in (.5,.85,1.08): clump(cx+s*l*k,y-14*k+R.gauss(0,6),R.uniform(28,42),R.uniform(19,31),230,pal,17,1.7,R,droop=-.5)
        for k in range(3): clump(cx+(k-1)*24,58+abs(k-1)*14,40,26,280,pal,17,1.7,R,droop=-.6)
info=[]
for n,w in CELLS: c.save(); c.rectangle(x0+1,0,w-2,H); c.clip(); cell(n,w); c.restore(); info.append((n,round((x0+1)/W,4),round((x0+w-1)/W,4),w,H)); x0+=w
a=np.frombuffer(surf.get_data(),np.uint8).reshape(H,W,4).copy(); al=a[...,3:4].astype(np.float32)/255; rgb=np.where(al>0,a[...,:3]/np.maximum(al,1e-3),0).clip(0,255)
# spread the leaf colour under the clear pixels so the edges do not go dark when it shrinks
import cv2
m=(a[...,3]>40).astype(np.uint8); fill=rgb.astype(np.float32)*m[...,None]; wt=m.astype(np.float32)
for r in (3,9,27,81):
    b=cv2.blur(fill,(r,r)); q=cv2.blur(wt,(r,r)); z=wt<1e-3; hit=z&(q>1e-3); fill[hit]=b[hit]/q[hit][:,None]; wt[hit]=1
out=np.dstack([np.where(m[...,None]>0,rgb,fill)[...,::-1],a[...,3]]).clip(0,255).astype(np.uint8)
im=Image.fromarray(out,'RGBA'); im.save(Path(__file__).resolve().parents[2]/'assets'/'art'/'county-trees.webp',quality=82,alpha_quality=88,method=6,exact=True)
print(W,H,info)
