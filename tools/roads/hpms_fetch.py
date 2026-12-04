"""Downloads the HPMS 2024 spatial full join (FHWA, public domain) state by state, only what lanes need.

python -I tools/roads/hpms_fetch.py OUTDIR [--states 27,55] [--local]
Writes OUTDIR/hpms-<state>.csv.gz. Rows: every section on F_SYSTEM 1-6, and local roads that say more than "two lanes".
"""
import csv, gzip, io, os, sys, time, urllib.parse, urllib.request

VIEW = '42um-tgh5'  # HPMS Spatial All Sections - 2024 on data.transportation.gov
FIELDS = ('stateid,f_system,facility_type,through_lanes,dir_through_lanes,lane_width,median_type,median_width,shoulder_type,'
          'shoulder_width_r,shoulder_width_l,turn_lanes_l,turn_lanes_r,peak_parking,aadt,dir_factor,speed_limit,access_control,'
          'structure_type,line')
WHERE = ('stateid={s} and (f_system<7 or through_lanes>2 or facility_type=1 or median_type>1 or peak_parking>0 '
         'or turn_lanes_l>1 or turn_lanes_r>1)')
# Local roads that say only "two lanes" are fetched apart (--local): their traffic counts still matter.
LOCAL = 'stateid={s} and f_system=7 and aadt>0 and through_lanes<=2'  # a few overlap the main set: matched alike, harmless
STATES = [s for s in range(1, 57) if s not in (2, 3, 7, 14, 15, 43, 52)]  # lower 48 and DC (FIPS)
PAGE = 50000


def page(state, offset, where=WHERE):
    q = urllib.parse.urlencode({'$select': FIELDS, '$where': where.format(s=state), '$order': ':id', '$limit': PAGE, '$offset': offset})
    url = f'https://data.transportation.gov/resource/{VIEW}.csv?{q}'
    for attempt in range(6):
        try:
            with urllib.request.urlopen(url, timeout=300) as r:
                return r.read().decode('utf-8')
        except Exception as e:  # noqa: BLE001
            print('retry', state, offset, e, flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f'state {state} offset {offset} failed')


def main():
    out = sys.argv[1]
    states = [int(v) for v in sys.argv[sys.argv.index('--states') + 1].split(',')] if '--states' in sys.argv else STATES
    local = '--local' in sys.argv
    os.makedirs(out, exist_ok=True)
    for s in states:
        path = os.path.join(out, f'hpms-{s:02d}{"-local" if local else ""}.csv.gz')
        if os.path.exists(path):
            continue
        rows, offset, header = 0, 0, None
        with gzip.open(path + '.part', 'wt', encoding='utf-8', newline='') as f:
            while True:
                text = page(s, offset, LOCAL if local else WHERE)
                lines = text.splitlines(keepends=True)
                if header is None:
                    header = lines[0]
                    f.write(header)
                body = lines[1:]
                f.writelines(body)
                rows += len(body)
                offset += PAGE
                if len(body) < PAGE:
                    break
        os.replace(path + '.part', path)
        print('state', s, rows, flush=True)


if __name__ == '__main__':
    main()
