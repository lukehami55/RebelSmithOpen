# Builds public/assets/buildings/era.bin: per census block group (lower 48) its centre, state FIPS, median year built and the
# spread between the quartiles of year built. Inputs (public domain, US Census Bureau), in the working directory:
#   bg.txt     https://www2.census.gov/geo/docs/reference/cenpop2020/blkgrp/CenPop2020_Mean_BG.txt
#   b25034.dat https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/acsdt5y2022-b25034.dat
#   b25035.dat https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/acsdt5y2022-b25035.dat
# python tools/housing/era-table.py public/assets/buildings/era.bin
# Layout: "ERA1", rows, cols, south, west (int16), then (rows*cols+1) uint32 record offsets by one-degree cell, then 7-byte
# records: lat, lon fraction of the cell (uint16/65536), state FIPS, year-1800, spread (years).
import struct,sys,numpy as np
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
rows=[];miss=0
for line in open('bg.txt',encoding='utf-8-sig').readlines()[1:]:
  st,co,tr,bg,pop,lat,lon=line.strip().split(',')
  if st in ('02','15','72') : continue
  s=stats(f'1500000US{st}{co}{tr}{bg}') or stats(f'1400000US{st}{co}{tr}')
  if not s: miss+=1;continue
  rows.append((float(lat),float(lon),int(st),s[0],s[1]))
print(len(rows),miss)
S0,W0,R,C=24,-125,26,60
cells=[[] for _ in range(R*C)]
for la,lo,st,y,sp in rows:
  j,i=int(la-S0),int(lo-W0)
  if 0<=j<R and 0<=i<C: cells[j*C+i].append((la,lo,st,y,sp))
body=b'';off=[]
for c in cells:
  off.append(len(body)//7)
  for la,lo,st,y,sp in c:
    body+=struct.pack('<HHBBB',min(65535,int((la-int(la))*65536)),min(65535,int((lo-np.floor(lo))*65536)),st,max(0,min(254,y-1800)),min(255,sp))
off.append(len(body)//7)
head=struct.pack('<4sHHhh',b'ERA1',R,C,S0,W0)+struct.pack(f'<{len(off)}I',*off)
open(sys.argv[1],'wb').write(head+body)
print(len(head),len(body))
