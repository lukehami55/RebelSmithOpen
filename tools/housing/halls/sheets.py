# The list of old sheets by eighth of a degree: scan, scale, box, years of map, field check, photographs, corrections and print.
import csv,zipfile,io,json,collections,re
z=zipfile.ZipFile('topo.zip');f=io.TextIOWrapper(z.open('historicaltopo.csv'),encoding='utf8',errors='replace')
Y=lambda s:int(s) if re.match(r'^(18|19|20)\d\d$',s or '') else None
cells=collections.defaultdict(list);n=0;sc=collections.Counter()
for r in csv.DictReader(f):
    try: S=int(r['map_scale'])
    except: continue
    if S>62500 or not r['geotiff_url']: continue
    w,e,no,so=(float(r[k]) for k in('westbc','eastbc','northbc','southbc'))
    base=[Y(r[k]) for k in('field_check_year','aerial_photo_year','survey_year','date_on_map','imprint_year')]
    d=Y(r['date_on_map']);rec=[int(r['scan_id']),S,round(w,4),round(so,4),round(e,4),round(no,4),d,base[0],base[1],Y(r['photo_revision_year']),Y(r['photo_inspection_year']),base[4],Y(r['edit_year']),r['geotiff_url'][len('https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/'):]]
    if not d or d<1938 or d>2006: continue
    n+=1;sc[S]+=1
    for i in range(int((w+180)*8+.01),int((e+180)*8-.01)+1):
        for j in range(int(so*8+.01),int(no*8-.01)+1): cells[f'{i},{j}'].append(rec)
json.dump(cells,open('sheets.json','w'));print(n,len(cells),sc)
