#!/usr/bin/env python3
"""Fits the film curve (src/render/camera-look.js FILM) to street photographs: python tools/film-fit.py <frames folder> <photos folder> <ids,comma> [test ids]

A frame is the light of one view before the curve, <id>-*.after (half floats, RGBA, bottom row first) with its <id>-*.json (size,
exposure), taken at the photograph's own spot, hour and kind of weather. What is compared is how much of the picture is how light and
how strongly coloured, sky and land apart: the things in the two pictures never match, their spread of tones should."""
import sys,json
from pathlib import Path
import numpy as np, cv2
from scipy.optimize import minimize
LUM=np.array([.2126,.7152,.0722]);SRGB=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.power(np.maximum(v,1e-9),1/2.4)-.055)
def film(c,exposure,p):
 gain,power,middle,white,mix,colour=p;hold=.5
 c=np.maximum(c*exposure*gain,0);c=c+(c.mean(-1,keepdims=True)-c)*mix*3
 q=c**power;m=middle**power;f=lambda q:q*(1+m/white**power)/(q+m);top=np.maximum(c.max(-1,keepdims=True),1e-5);t=f(top**power)
 x=np.clip((t-.8)/.25,0,1);c=f(q)+(c*t/top-f(q))*hold*(1-x*x*(3-2*x))
 l=(c@LUM)[...,None];return np.clip(l+(c-l)*colour*(1+3*mix),0,1)
def lab(rgb): return cv2.cvtColor(rgb.astype(np.float32),cv2.COLOR_RGB2LAB)
def sky_of(L,b,G):
 m=((G<2.2)&(L>48)&(b<14)).astype(np.uint8);m[m.shape[0]*6//10:]=0;_,l=cv2.connectedComponents(m);top=set(np.unique(l[0]))-{0};return np.isin(l,list(top))
Q=np.array([3,8,15,25,40,55,70,82,91,97])
def spread(v,sky):
 L,a,b=v[...,0],v[...,1],v[...,2];C=np.hypot(a,b);land=~sky;o=[]
 o+=list(np.percentile(L[land],Q));o+=[C[land].mean()*1.5,np.percentile(C[land],90)*.8]
 o+=list(np.percentile(L[sky],[15,50,85])*1.) if sky.sum()>120 else [np.nan]*3
 return np.array(o)
W,H=240,135
def load(frames,photos,i):
 f=next(Path(frames).glob(f'{i}-*weather*.after'));meta=json.loads(next(Path(frames).glob(f'{i}-new.json')).read_text())['weatherDump']
 c=np.frombuffer(f.read_bytes(),np.float16).reshape(meta['h'],meta['w'],4)[::-1,:,:3].astype(np.float32)
 d=np.frombuffer(f.with_suffix('.depth').read_bytes(),np.float32).reshape(meta['h'],meta['w'])[::-1]
 c=cv2.resize(np.minimum(c,40),(W,H),interpolation=cv2.INTER_AREA);sky=cv2.resize((d>=1).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)>.7
 r=cv2.resize(cv2.imread(str(Path(photos)/f'{i}.jpg')),(W,H),interpolation=cv2.INTER_AREA)[...,::-1]/255.;v=lab(r);g=cv2.GaussianBlur(v[...,0],(0,0),1)
 G=np.hypot(cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1))/8
 return c,meta['exposure'],sky,spread(v,sky_of(v[...,0],v[...,2],G))
def show(p,S):
 return np.array([spread(lab(SRGB(film(c,e,p))),sky)-t for c,e,sky,t in S])
def loss(p,S):
 if min(p[:4])<=0 or p[4]<0: return 1e9
 d=show(p,S);w=np.array([1]*10+[.7,.7]+[1.3]*3);m=np.nanmean(d,0)
 # the common error counts most: single places differ by what stands in them
 return np.nansum(w*m*m)+.15*np.nansum(w*np.nanmean(np.abs(d),0)**2)+3e4*(p[4]-.02)**2
if __name__=='__main__':
 frames,photos,ids=sys.argv[1:4];S=[load(frames,photos,i) for i in ids.split(',')];T=[load(frames,photos,i) for i in sys.argv[4].split(',')] if len(sys.argv)>4 else S
 p0=[1.2,1.6,.52,8,.02,1.02]
 r=minimize(loss,p0,args=(S,),method='Nelder-Mead',options=dict(maxiter=260,xatol=1e-3,fatol=1e-2));np.set_printoptions(precision=1,suppress=True,linewidth=200)
 for n,p in (('start',p0),('fit',r.x)):
  print(n,np.round(p,3),'loss',round(loss(p,S),1),'others',round(loss(p,T),1));print('  mean error',np.nanmean(show(p,S),0),'\n  others    ',np.nanmean(show(p,T),0))
 print('columns: land lightness at',Q,', mean and strong colour, sky lightness 15 50 85')
