# Road attributes (static, national)

What the game knows of a street beyond its line (lanes, turn lanes, widths, walks, bike lanes, parking, shoulders, medians, traffic,
crossings, traffic islands) is read from our own files in `public/assets/roads/osm-YYMMDD/`, built offline from two national sources:

| Source | What | Licence |
|---|---|---|
| OpenStreetMap, Geofabrik US extract (`us-YYMMDD.osm.pbf`, ~12 GB) | lane-relevant tags of every drivable way (`lanes*`, `turn:lanes*`, `width`, `placement*`, `divider`, `oneway`, `junction`, `maxspeed`, `cycleway*`, `sidewalk*`, `parking*`, `shoulder*`, `busway*`, `bus:lanes*`, `lane_markings`, `bridge`, `layer`, `surface`); crossing / signal / stop / give-way / traffic-calming / kerb / level-crossing nodes with their tags; traffic-island ways and `area:highway` outlines | ODbL 1.0: commercial use allowed with attribution (`public/ATTRIBUTION.txt`); the extracted database is shared under ODbL (this folder is the recipe) |
| FHWA HPMS 2024, "HPMS Spatial All Sections" (data.transportation.gov `42um-tgh5`) | through lanes, AADT, direction factor, lane width, median type and width, shoulder type and widths, turn-lane codes, peak parking, speed limit, access control, structure | U.S. public domain |

The game joins a street to its OSM way by the way id Overture carries (`sources[].record_id`); HPMS is matched to OSM ways
here, offline, by geometry (samples every 30 m, within 12 m, or 35 m for a carriageway of a road HPMS draws as one line;
heading within 25 degrees; functional system compatible with the OSM class). A way that crosses several HPMS sections keeps
runs (chord ends + section), and the game takes the run nearest the middle of the stretch it reads.

## Files

`manifest.json` (shards present, sizes, dates) and one `7-<x>-<y>.rfx` per web-mercator z7 shard holding 32 x 32 z12 buckets
(about 6.9 km at 45 N): `'RFX1'`, u32 zoom info, 1024 x (u32 offset, u32 length) row-major, then one gzip'd JSON per bucket.
The game reads one 256-byte index row and one bucket by HTTP range (`src/data/road-facts.js`, through `data/net.js`, kept).
A bucket holds every kept way within 30 m of it, so a street reads only the bucket under the middle of its reading stretch.
Speed, bridge and layer come from Overture. Keep OSM surface detail even when Overture generalises it to "paved".
The extractor also retains tunnel and embankment on drivable ways, turning circle/loop diameters and tactile paving
on surveyed crossings. AADT keeps two significant digits. Outputs are sorted and gzip'd with mtime 0.

## Rebuild for a new OSM date

```
python -m venv work/p4-roaddata/venv
work/p4-roaddata/venv/Scripts/python -m pip install osmium shapely pyproj numpy
mkdir -p ../roaddata-raw/osm ../roaddata-raw/hpms
curl -L -o ../roaddata-raw/osm/us.osm.pbf https://download.geofabrik.de/north-america/us-latest.osm.pbf
python -I tools/roads/hpms_fetch.py ../roaddata-raw/hpms            # ~1.3 GB gz, about an hour (Socrata, per state)
python -I tools/roads/osm_extract.py ../roaddata-raw/osm/us.osm.pbf ../roaddata-raw/osm/us.pkl   # ~30 GB RAM (sparse_mem_array), ~30 min
python -I tools/roads/pack.py ../roaddata-raw/osm/us.pkl ../roaddata-raw/hpms public/assets/roads/osm-YYMMDD --osm-date YYYY-MM-DD
```

Every build goes in a NEW folder (`osm-YYMMDD`, the extract's date): set `VERSION` in `src/data/road-facts.js` to it and delete
the old folder. Never overwrite a published folder: `data/net.js` keeps byte ranges of these files for good, so old index rows
would meet new buckets. Delete the raw downloads after (`../roaddata-raw`).
For a quick look at one place, add `--bbox w,s,e,n` to `pack.py` and run `osm_extract.py` on a state extract.

## Refresh road detail without repeating the HPMS match

The partial build uses the national RFX1 pack from 2026-12-03 as its base. It adds detail from Geofabrik US
state extracts dated 2026-12-15. Use the same dated files and Python and zlib versions for byte comparisons.
The example uses Bash in an activated venv with the dependencies above. Start with empty output directories.

```bash
set -eu
mkdir -p work/detail work/pbf work/base
git archive 32fc555 public/assets/roads/osm-261203 | tar -x -C work/base
for state in connecticut delaware indiana iowa kansas massachusetts new-hampshire rhode-island vermont
do
  curl -fL -o "work/pbf/$state.osm.pbf" "https://download.geofabrik.de/north-america/us/$state/$state-261215.osm.pbf"
  python -I tools/roads/osm_extract.py "work/pbf/$state.osm.pbf" "work/pbf/$state.pkl"
  python -I tools/roads/pack.py "work/pbf/$state.pkl" --details-only "work/detail/$state" --osm-date 2026-12-15
done
python -I tools/roads/pack.py --merge-details work/base/public/assets/roads/osm-261203 work/merged work/detail/*
python -B tools/roads/test_road_details.py
```

The intermediate detail packs contain no federal data and cannot be deployed alone. The merge retains old
ways, islands, tag profiles and HPMS assignments, including section runs. It joins by way ID within each bucket
and by quantised position and highway type for nodes, since RFX1 stores no node ID. A moved node can therefore
remain at its old position too. Missing tags or deleted features in the newer source do not erase earlier facts.
Shared state edges are merged in sorted region order. The manifest records both dates and the state list.
Unchanged buckets retain their original compressed bytes. There is no extra request per tile.

For a complete national refresh use the US extract and HPMS procedure above, with a pinned download date.
Use a new folder and update VERSION even if the underlying federal inventory has not changed.

## Pavement (what a street is made of, and since when)

A set of files of its own, tied to no OSM way: the game takes the word of the inventory's line beside a street
(`src/data/pave-facts.js`). It needs nothing but Python.

```bash
python -I tools/roads/pave_fetch.py ../roaddata-raw/pave
python -I tools/roads/pave.py ../roaddata-raw/pave public/assets/roads/pavement-2024-YYMMDD
```

A new build goes in a new folder; set `PAVE_VERSION` to it. Only about a third of the country's streets have an entry:
states must report the great roads and a sample of the rest, and some report all.
