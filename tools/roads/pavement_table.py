"""How often a street is concrete, by state, town or country, and class: counted from the FHWA's Highway Performance Monitoring System
(public domain, https://geo.dot.gov/server/rest/services/Hosted). Prints the rows of src/gen/roads/pavement-table.js.
Run: python3 -I tools/roads/pavement_table.py > rows.txt"""
import concurrent.futures as cf, json, urllib.parse, urllib.request

FIPS = dict(AL=1, AZ=4, AR=5, CA=6, CO=8, CT=9, DE=10, DC=11, FL=12, GA=13, ID=16, IL=17, IN=18, IA=19, KS=20, KY=21, LA=22, ME=23, MD=24, MA=25,
            MI=26, MN=27, MS=28, MO=29, MT=30, NE=31, NV=32, NH=33, NJ=34, NM=35, NY=36, NC=37, ND=38, OH=39, OK=40, OR=41, PA=42, RI=44, SC=45, SD=46,
            TN=47, TX=48, UT=49, VT=50, VA=51, WA=53, WV=54, WI=55, WY=56)
# Surface types of the survey: 3, 4, 5, 9 and 10 are bare concrete; 1 is unpaved and 11 other; the rest wear asphalt.
CONCRETE, SKIP = {3, 4, 5, 9, 10}, {None, 1, 11}
CLASSES = [(1, 2), (2, 3), (3,), (4,), (5, 6), (7,)]  # motorway, trunk, primary, secondary, tertiary, local
STATS = json.dumps([dict(statisticType='count', onStatisticField='objectid', outStatisticFieldName='n'),
                    dict(statisticType='sum', onStatisticField='SHAPE__Length', outStatisticFieldName='len')])


def fetch(state, rural):
    for year in (2022, 2023, 2024, 2020):
        url = f'https://geo.dot.gov/server/rest/services/Hosted/HPMS_FULL_{state}_{year}/FeatureServer/0/query'
        body = urllib.parse.urlencode(dict(where='surface_type is not null and urban_id' + ('=99999' if rural else '<>99999'),
                                           groupByFieldsForStatistics='f_system,surface_type', outStatistics=STATS, f='json')).encode()
        try:
            got = json.load(urllib.request.urlopen(urllib.request.Request(url, body, {'User-Agent': 'open-road-table/1.0'}), timeout=120))
        except OSError:
            continue
        if got.get('features'):
            return state, rural, [f['attributes'] for f in got['features']]
    return state, rural, []


with cf.ThreadPoolExecutor(4) as pool:
    rows = list(pool.map(lambda a: fetch(*a), [(s, r) for s in FIPS for r in (0, 1)]))
seen = {}
for state, rural, features in rows:
    for f in features:
        f = {k.lower(): v for k, v in f.items()}
        if not f['f_system'] or f['surface_type'] in SKIP:
            continue
        c = seen.setdefault((state, rural, int(f['f_system'])), [0, 0, 0])
        c[0] += (f['len'] or 0) * (f['surface_type'] in CONCRETE)
        c[1] += f['len'] or 0
        c[2] += f['n']


def country(rural, k):
    cells = [c for (s, r, g), c in seen.items() if r == rural and g in CLASSES[k]]
    return sum(c[0] / max(c[1], 1e-9) * min(c[2], 3000) for c in cells) / sum(min(c[2], 3000) for c in cells)


nation = [[country(r, k) for k in range(6)] for r in (0, 1)]
for state, fips in FIPS.items():
    out = []
    for r in (0, 1):
        above = None
        for k in range(6):
            cells = [seen[state, r, g] for g in CLASSES[k] if (state, r, g) in seen]
            n, length = sum(c[2] for c in cells), sum(c[1] for c in cells)
            share = sum(c[0] for c in cells) / length if length else 0
            # Few sections surveyed: what the class above says, eased as it eases over the whole country.
            guess = nation[r][k] if above is None else above * min(1, nation[r][k] / max(.01, nation[r][k - 1]))
            above = (share * n + guess * 250) / (n + 250)
            out.append(round(100 * above))
    print(f"  {fips}:[{','.join(map(str, out))}],")
print(f"  0:[{','.join(str(round(100 * v)) for half in nation for v in half)}],")
