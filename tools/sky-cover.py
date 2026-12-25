#!/usr/bin/env python3
"""How often the sky is clear or cloudy by day, by place and month: python tools/sky-cover.py <work folder>

Writes src/render/sky-cover.js from NOAA's hourly climate normals 1991-2020 (public domain): for a station in every cell of a grid
over the country, the share of hours between 9 and 16 with a clear, few, scattered and broken sky (the rest is overcast)."""
import csv,io,json,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;WORK=Path(sys.argv[1]);URL='https://www.ncei.noaa.gov/data/normals-hourly/1991-2020/'
SKY=['CLR','FEW','SCT','BKN','OVC'];kept=WORK/'clouds.json';have=json.loads(kept.read_text()) if kept.exists() else {}
cells={}
if not have:
    for line in urllib.request.urlopen(URL+'doc/hly_inventory_30yr.txt',timeout=60).read().decode().splitlines():
        try: lat,lon=float(line[12:20]),float(line[21:30])
        except ValueError: continue
        if not (24<lat<49.6 and -125.5<lon<-66): continue
        k=(int(lat/2.6),int(lon/3.4));d=(lat-(k[0]+.5)*2.6)**2+(lon-(k[1]-.5)*3.4)**2
        cells.setdefault(k,[]).append((d,line[:11],lat,lon))
def one(cell):
    for _,name,lat,lon in sorted(cell)[:3]:
        try:
            sums=[[0]*6 for _ in range(12)]
            for row in csv.DictReader(io.TextIOWrapper(urllib.request.urlopen(f'{URL}access/{name}.csv',timeout=120),'utf8')):
                if 'HLY-CLOD-PCTCLR' not in row: break
                v=[float(row[f'HLY-CLOD-PCT{s}']) for s in SKY]
                if not 9<=int(row['hour'])<=16 or min(v)<0: continue
                m=sums[int(row['month'])-1]
                for i in range(5): m[i]+=v[i]
                m[5]+=1
            if min(m[5] for m in sums)>100:
                have[name]=dict(lat=lat,lon=lon,m=[[round(a/m[5],1) for a in m[:5]] for m in sums]);return
        except OSError as e: print(name,e)
with ThreadPoolExecutor(3) as pool: list(pool.map(one,cells.values()))
kept.write_text(json.dumps(have))
D='0123456789abcdefghijklmnopqrstuvwxyz'
rows=[f"  [{v['lat']:.1f},{v['lon']:.1f},'"+''.join(D[min(35,round(s*.35))] for m in v['m'] for s in m[:4])+"']," for _,v in sorted(have.items())]
(ROOT/'src/render/sky-cover.js').write_text("""// Made by tools/sky-cover.py from NOAA's hourly climate normals 1991-2020 (public domain). Do not edit by hand.
// Latitude, longitude, then twelve months of four digits (base 36, 35 = always): how much of the day the sky is clear, has a few
// clouds, scattered clouds, broken cloud. What is left is overcast.
export const COVER=[
"""+'\n'.join(rows)+'\n];\n',newline='\n')
print(len(have),'stations')
