"""Downloads what the federal inventory (FHWA HPMS 2024 Spatial All Sections, public domain) says of pavement: what it is made of, when it
was last built or improved, how rough and cracked it is. State by state, about 40 minutes, 0.9 GB gz. tools/roads/pave.py packs it.

python -I tools/roads/pave_fetch.py OUTDIR [--states 27,55]      writes OUTDIR/<fips>.csv.gz; a state that is there already is left
"""
import concurrent.futures, gzip, os, sys, time, urllib.parse, urllib.request

VIEW = 'https://data.transportation.gov/resource/42um-tgh5.csv'
FIELDS = 'f_system,surface_type,year_last_improvement,year_last_construction,iri,cracking_percent,line'
SAID = ' and (surface_type is not null or year_last_improvement is not null or iri is not null)'
STATES = [s for s in range(1, 57) if s not in (2, 3, 7, 14, 15, 43, 52)]  # lower 48 and DC (FIPS)
PAGE = 50000


def page(where, more):
    q = urllib.parse.urlencode({'$select': FIELDS, '$where': where, **more})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(f'{VIEW}?{q}', timeout=900) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            print('retry', where, more, e, flush=True)
            time.sleep(4 * (attempt + 1))
    raise RuntimeError(f'{where} {more} failed')


def pages(state):
    if state == 48:
        # Texas is too long to be sifted and ordered at the other end within its time limit: one piece for each class of road, unordered.
        for system in range(1, 8):
            yield page(f'stateid=48 and f_system={system}' + (' and surface_type is not null' if system > 2 else ''), {'$limit': 1500000})
        return
    offset = 0
    while True:
        body = page(f'stateid={state}{SAID}', {'$order': ':id', '$limit': PAGE, '$offset': offset})
        yield body
        if body.count(b'\n') - 1 < PAGE:
            return
        offset += PAGE


def fetch(out, state):
    path = os.path.join(out, f'{state:02d}.csv.gz')
    if os.path.exists(path):
        return
    with gzip.open(path + '.part', 'wb', compresslevel=3) as f:
        for i, body in enumerate(pages(state)):
            f.write(body[body.index(b'\n') + 1:] if i else body)
    os.replace(path + '.part', path)
    print(state, 'done', flush=True)


if __name__ == '__main__':
    folder = sys.argv[1]
    os.makedirs(folder, exist_ok=True)
    states = [int(v) for v in sys.argv[sys.argv.index('--states') + 1].split(',')] if '--states' in sys.argv else STATES
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda s: fetch(folder, s), states))
