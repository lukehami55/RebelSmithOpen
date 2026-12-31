# Builds public/assets/buildings/homes.bin: per census block group (lower 48) its centre, state FIPS, median year built, the
# spread between the quartiles of year built, and what the detached homes of a place like it are made of: the shares of brick
# (stone too) and of stucco (block too), of one-storey homes and of split levels. Inputs, all public domain, in the working directory:
#   bg.txt     https://www2.census.gov/geo/docs/reference/cenpop2020/blkgrp/CenPop2020_Mean_BG.txt
#   b25034.dat https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/acsdt5y2022-b25034.dat
#   b25035.dat https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/acsdt5y2022-b25035.dat
#   recs.csv   https://www.eia.gov/consumption/residential/data/2020/csv/recs2020_public_v7.csv (EIA RECS 2020 microdata)
#   normals.json: [[station, lat, lon, elevation, heating, cooling degree days], ...] from NOAA's climate normals 1991-2020,
#              https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/archive/ (ANN-HTDD-NORMAL, ANN-CLDD-NORMAL)
# python tools/housing/homes-table.py public/assets/buildings/homes.bin
# RECS names only the state of a home, but also its climate, its years and whether it stands in a town. The survey's homes of
# the state are weighted by how like the block group's their climate and years are, so Chicago's brick is not all of Illinois'.
# Left-out survey homes: log loss .651 by state and era alone, .622 so (8 folds).
# Layout: "HOM1", rows, cols, south, west (int16), then (rows*cols+1) uint32 record offsets by one-degree cell, then 10-byte
# records: lat, lon fraction of the cell (uint16/65536), state FIPS, year-1800, spread (years), brick share, stucco share (/255),
# one-storey share (/15, high four bits) with split-level share (/60, low four).
# The game reads "HOM2": the same with the ages of the halls of universities behind it, which tools/housing/halls/table.py adds.
import json,struct,sys,numpy as np
# B25034 bins: 2020+,2010-19,2000-09,1990-99,1980-89,1970-79,1960-69,1950-59,1940-49,<1940 (E002..E011)
mid=[2021,2014,2004,1994,1984,1974,1964,1954,1944,1925]
def load(path):
  out={}
  with open(path) as f:
    head=f.readline().strip().split('|')
    for line in f:
      p=line.rstrip('\n').split('|');g=p[0]
      if g.startswith('1500000US') or g.startswith('1400000US'): out[g]=p
  return head,out
_,dist=load('b25034.dat');_,med=load('b25035.dat')
def stats(gid):
  p=dist.get(gid)
  if not p: return None
  try: n=[float(p[3+2*i]) for i in range(10)]
  except: return None
  tot=sum(n)
  if tot<15: return None
  order=sorted(range(10),key=lambda i:mid[i]);cum=0;q={}
  for i in order:
    cum+=n[i]/tot
    for k in (.25,.5,.75):
      if k not in q and cum>=k: q[k]=mid[i]
  m=med.get(gid);mm=None
  try: mm=int(m[1]) if m and int(m[1])>1800 else None
  except: pass
  return (mm or q[.5]),q[.75]-q[.25]
# The ACS of 2022 files Connecticut under its planning regions, the 2020 centres under its counties: tract and group numbers match.
moved={}
for g in dist:
  if g.startswith('1500000US09') or g.startswith('1400000US09'):
    k=g[:11]+g[14:];moved[k]=None if k in moved else g
rows=[];miss=0
for line in open('bg.txt',encoding='utf-8-sig').readlines()[1:]:
  st,co,tr,bg,pop,lat,lon=line.strip().split(',')
  if st in ('02','15','72') : continue
  s=stats(f'1500000US{st}{co}{tr}{bg}') or stats(f'1400000US{st}{co}{tr}') or st=='09' and (stats(moved.get(f'1500000US09{tr}{bg}')) or stats(moved.get(f'1400000US09{tr}')))
  if not s: miss+=1;continue
  rows.append((float(lat),float(lon),int(st),s[0],s[1],int(pop)))
print(len(rows),miss)
import pandas as pd
from scipy.spatial import cKDTree
d=pd.read_csv('recs.csv',usecols=['STATE_FIPS','DIVISION','TYPEHUQ','YEARMADERANGE','WALLTYPE','NWEIGHT','UATYP10','STORIES','HDD30YR_PUB','CDD30YR_PUB'])
d=d[(d.TYPEHUQ==2)&d.WALLTYPE.isin([1,2,3,4,5,6,7])]
wall=np.eye(3)[d.WALLTYPE.map({1:1,2:0,3:0,4:2,5:0,6:1,7:2})];form=np.eye(3)[d.STORIES.map({1:0,2:1,3:1,4:1,5:2}).fillna(1).astype(int)]
era=d.YEARMADERANGE.map({1:0,2:1,3:1,4:2,5:2,6:3,7:3,8:4,9:4}).to_numpy();state=d.STATE_FIPS.to_numpy();div=d.DIVISION.astype('category').cat.codes.to_numpy()
hdd=d.HDD30YR_PUB.to_numpy(float);cdd=d.CDD30YR_PUB.to_numpy(float);town=(d.UATYP10=='U').to_numpy();weight=(d.NWEIGHT/d.NWEIGHT.mean()).to_numpy();division=dict(zip(state,div))
A=np.array(rows,float);flat=lambda la,lo:np.c_[lo*np.cos(np.radians(la))*111.32,la*111.]
xy=flat(A[:,0],A[:,1]);tree=cKDTree(xy);near=np.array([A[k,5].sum() for k in tree.query_ball_point(xy,1.5)]);metro=np.array([A[k,5].sum() for k in tree.query_ball_point(xy,40)])
N=np.array([r[1:] for r in json.load(open('normals.json'))]);far,at=cKDTree(flat(N[:,0],N[:,1])).query(xy,k=6);w=1/(far+3)**2;w/=w.sum(1,keepdims=True);H=(w*N[at,3]).sum(1);K=(w*N[at,4]).sum(1)
bin_=lambda y:0 if y<1950 else 1 if y<1970 else 2 if y<1990 else 3 if y<2010 else 4
memo={}
def like(i):
  st,e,u=int(A[i,2]),bin_(A[i,3]),bool(near[i]>7000 or near[i]>3500 and metro[i]>4e5)
  key=(st,e,u,round(H[i]/60),round(K[i]/60))
  if key not in memo:
    v=weight*np.where(state==st,1,np.where(div==division[st],.1,0))*np.where(era==e,1,np.where(abs(era-e)==1,.2,0))*np.where(town==u,1,.25)
    v=v*(.04+.96*np.exp(-.5*((hdd-key[3]*60)/450)**2-.5*((cdd-key[4]*60)/320)**2))
    p,q=v@wall,v@form;memo[key]=(p+.02*p.sum())/(p.sum()*1.06),q/q.sum()
  return memo[key]
S0,W0,R,C=24,-125,26,60
cells=[[] for _ in range(R*C)]
for i,(la,lo,st,y,sp,_) in enumerate(rows):
  j,k=int(la-S0),int(lo-W0)
  if 0<=j<R and 0<=k<C: cells[j*C+k].append((la,lo,st,y,sp,*like(i)))
body=b'';off=[]
for c in cells:
  off.append(len(body)//10)
  for la,lo,st,y,sp,p,q in c:
    body+=struct.pack('<HHBBBBBB',min(65535,int((la-int(la))*65536)),min(65535,int((lo-np.floor(lo))*65536)),st,max(0,min(254,y-1800)),min(255,sp),
      round(p[1]*255),round(p[2]*255),round(q[0]*15)<<4|min(15,round(q[2]*60)))
off.append(len(body)//10)
head=struct.pack('<4sHHhh',b'HOM1',R,C,S0,W0)+struct.pack(f'<{len(off)}I',*off)
open(sys.argv[1],'wb').write(head+body)
print(len(head),len(body),len(memo))
