"""Rebuild with Python 3.11, pyshp==2.3.1 and shapely==2.2.0. No runtime dependencies."""
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import shapefile
from shapely import set_precision, union_all
from shapely.affinity import scale
from shapely.geometry import shape


def states(path, digest):
    base = path.split("/")[-1]
    with urlopen(f"https://www2.census.gov/geo/tiger/{path}.zip", timeout=60) as response:
        data = response.read()
    assert hashlib.sha256(data).hexdigest() == digest
    with ZipFile(io.BytesIO(data)) as archive:
        reader = shapefile.Reader(**{ext: io.BytesIO(archive.read(f"{base}.{ext}"))
                                     for ext in ("shp", "shx", "dbf")})
        parts = [shape(r.shape.__geo_interface__) for r in reader.iterShapeRecords()
                 if int(r.record.STATEFP) < 60 and r.record.STUSPS not in ("AK", "HI")]
    assert len(parts) == 49  # Includes DC.
    return scale(union_all(parts), 85, 111, origin=(0, 0))  # Approximate km at mid-latitudes.


land = states("GENZ2023/shp/cb_2023_us_state_5m",
              "0f606018e81fe99a204d08aa7ac1f8d00516143ddc95900b79eeecfee65da8c3")
limits = states("TIGER2023/STATE/tl_2023_us_state",
                "8ded0ef036e205e246ae4b03a66873f7e1eed50285b993702ce5aca674283a2e")
# Allow 1.5 km around generalized shores and islands. Cap the margin at the
# finer state limits plus a little rounding room along international borders.
shore = land.buffer(1.5, quad_segs=3).simplify(.65)
coverage = shore.intersection(limits.simplify(.08).buffer(.28, quad_segs=2)).simplify(.28)
# Snap before encoding so sub-grid slivers cannot collapse into invalid rings.
coverage = set_precision(scale(coverage, 1 / 85, 1 / 111, origin=(0, 0)), .0001)
assert coverage.is_valid


def encode(ring):
    """Delta pairs in ten-thousandths of a degree. Closing point is implicit."""
    a = b = 0
    result = []
    for x, y in ring.coords[:-1]:
        u, v = round(x * 10000), round(y * 10000)
        result.extend([u - a, v - b])
        a, b = u, v
    return result


polygons = [[encode(p.exterior), *map(encode, p.interiors)] for p in coverage.geoms]
output = Path(__file__).resolve().parents[1] / "src/data/lower48.json"
output.write_bytes((json.dumps(polygons, separators=(",", ":")) + "\n").encode())
print(output, output.stat().st_size, "bytes")
