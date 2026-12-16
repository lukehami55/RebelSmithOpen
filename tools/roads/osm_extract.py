"""Step 1 of the road-attribute build: read a US OpenStreetMap extract once and keep what lanes need.

python -I tools/roads/osm_extract.py IN.osm.pbf OUT.pkl [--index sparse_mem_array]

Keeps, with full geometry (lon/lat x 1e7):
  ways   drivable highways (not driveways or parking aisles) with their lane-relevant tags; every non-service way, tagged or not,
         because the federal inventory (HPMS) is matched to it by geometry later
  islands ways and areas mapped as traffic islands / medians (area:highway, footway=traffic_island)
  nodes  crossings, signals, stops, give-ways, traffic calming, kerbs, level crossings
"""
import pickle, re, sys, time
from array import array

import osmium

DRIVE = {'motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary',
         'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'busway', 'road'}
SKIP_SERVICE = {'driveway', 'parking_aisle', 'drive-through', 'emergency_access'}
WAY_KEY = re.compile(r'^(lanes|turn:lanes|width|est_width|placement|divider|oneway|junction|maxspeed|cycleway|sidewalk|parking|shoulder|'
                     r'bridge|embankment|tunnel|layer|surface|bus:lanes|busway|psv:lanes|hov:lanes|change:lanes|lane_markings|traffic_calming|overtaking|'
                     r'service|highway|median|verge|kerb|dual_carriageway|motorroad)(:|$)')
NOISE = re.compile(r':(surface|smoothness|note|source|lit|name|fixme|description|check_date|start_date|survey|colour|segregated|conditional|restriction|ref|advisory|type|hgv|maxstay|fee|zone|authentication|capacity|disabled|time|access)(:|$)|^(source)')
NODE_KEY = re.compile(r'^(highway|railway|crossing|crossing:markings|crossing:island|crossing:signals|crossing_ref|kerb|traffic_calming|'
                      r'diameter|traffic_signals|traffic_signals:direction|direction|barrier|stop|button_operated|tactile_paving|footway)$')
NODE_WANT = {'highway': {'crossing', 'traffic_signals', 'stop', 'give_way', 'mini_roundabout', 'turning_circle', 'turning_loop', 'traffic_calming'},
             'railway': {'level_crossing', 'crossing'}, 'barrier': {'kerb'}}


def keep_tags(tags, key):
    out = []
    for t in tags:
        k = t.k
        if key.match(k) and not NOISE.search(k):
            out.append((k, t.v))
    out.sort()
    return tuple(out)


def main():
    src, dst = sys.argv[1], sys.argv[2]
    index = sys.argv[sys.argv.index('--index') + 1] if '--index' in sys.argv else 'sparse_mem_array'
    profiles, profile_of = [], {}

    def prof(t):
        i = profile_of.get(t)
        if i is None:
            i = profile_of[t] = len(profiles)
            profiles.append(t)
        return i

    w_id, w_prof, w_off, w_xy = array('q'), array('i'), array('q', [0]), array('i')
    i_id, i_prof, i_off, i_xy = array('q'), array('i'), array('q', [0]), array('i')
    n_id, n_prof, n_xy = array('q'), array('i'), array('i')
    started, seen = time.time(), 0
    fp = (osmium.FileProcessor(src).with_locations(index)
          .with_filter(osmium.filter.KeyFilter('highway', 'railway', 'barrier', 'crossing', 'kerb', 'traffic_calming', 'area:highway', 'footway')))
    for o in fp:
        seen += 1
        if seen % 5_000_000 == 0:
            print(f'{seen:,} objects, {len(w_id):,} ways, {len(n_id):,} nodes, {time.time() - started:.0f} s', flush=True)
        if o.is_node():
            t = o.tags
            if not any(t.get(k) in v for k, v in NODE_WANT.items()) and 'crossing' not in t and 'kerb' not in t and 'traffic_calming' not in t:
                continue
            loc = o.location
            if not loc.valid():
                continue
            n_id.append(o.id)
            n_prof.append(prof(keep_tags(t, NODE_KEY)))
            n_xy.append(loc.x)
            n_xy.append(loc.y)
        elif o.is_way():
            t = o.tags
            hw = t.get('highway')
            island = t.get('area:highway') in ('traffic_island', 'median', 'island') or t.get('footway') == 'traffic_island' or (
                hw == 'traffic_island') or t.get('area:highway') in ('emergency', 'shoulder', 'cycleway', 'footway', 'crossing')
            if hw in DRIVE:
                if hw == 'service' and t.get('service') in SKIP_SERVICE:
                    continue
                tags = keep_tags(t, WAY_KEY)
                if hw == 'service' and len(tags) <= (2 if 'service' in t else 1):
                    continue  # an untagged service road says nothing the map does not
                ids, offs, xy = w_id, w_off, w_xy
                w_prof.append(prof(tags))
            elif island:
                ids, offs, xy = i_id, i_off, i_xy
                i_prof.append(prof(keep_tags(t, re.compile(r'^(area:highway|footway|highway|kerb|barrier|surface|crossing)(:|$)'))))
            else:
                continue
            ids.append(o.id)
            for n in o.nodes:
                loc = n.location
                if loc.valid():
                    xy.append(loc.x)
                    xy.append(loc.y)
            offs.append(len(xy) // 2)
    print(f'done: {len(w_id):,} ways, {len(i_id):,} islands, {len(n_id):,} nodes, {len(profiles):,} tag sets, {time.time() - started:.0f} s', flush=True)
    with open(dst, 'wb') as f:
        pickle.dump({'source': src, 'profiles': profiles, 'ways': (w_id, w_prof, w_off, w_xy), 'islands': (i_id, i_prof, i_off, i_xy),
                     'nodes': (n_id, n_prof, n_xy)}, f, protocol=5)


if __name__ == '__main__':
    main()
