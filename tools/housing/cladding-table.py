# Builds src/gen/buildings/cladding.js: share of each wall material of single-family detached homes by state and era, from
# EIA RECS 2020 public microdata (public domain): https://www.eia.gov/consumption/residential/data/2020/csv/recs2020_public_v7.csv
# States with few samples lean on their census division (30 pseudo-samples). python tools/housing/cladding-table.py recs.csv out.json
import pandas as pd,sys,json
d=pd.read_csv(sys.argv[1],usecols=['state_postal','DIVISION','TYPEHUQ','YEARMADERANGE','WALLTYPE','ROOFTYPE','STORIES','NWEIGHT','PRKGPLC1','SIZEOFGARAGE','CELLAR'])
d=d[d.TYPEHUQ.isin([2])]
M={1:'brick',2:'wood',3:'siding',4:'stucco',5:'siding',6:'stone',7:'block'}
d=d[d.WALLTYPE.isin(M)];d['m']=d.WALLTYPE.map(M)
d['e']=d.YEARMADERANGE.map({1:0,2:1,3:1,4:2,5:2,6:3,7:3,8:4,9:4})
K=['siding','wood','brick','stucco','block','stone']
def dist(g):
  w=g.groupby('m').NWEIGHT.sum().reindex(K,fill_value=0);return w/w.sum() if w.sum() else w
out={};nat=dist(d)
for st,g in d.groupby('state_postal'):
  div=d[d.DIVISION==g.DIVISION.iloc[0]];row=[]
  for e in range(5):
    pd_=dist(div[div.e==e]);n=len(g[g.e==e]);ps=dist(g[g.e==e]) if n else pd_
    p=(ps*n+pd_*30)/(n+30);row.append([int(round(v*100)) for v in p])
  out[st]=row
json.dump(out,open(sys.argv[2],'w'))
for s in ['MN','TX','FL','CA','WA','GA','IL','MA','AZ','CO','PA','OH','NC']: print(s,out[s])
# storeys by era and division, roof
print(d.groupby(['DIVISION','e']).apply(lambda g:(g.STORIES==1).mean()).unstack().round(2))
print(d.groupby('e').apply(lambda g:(g.PRKGPLC1==1).mean()).round(2))
