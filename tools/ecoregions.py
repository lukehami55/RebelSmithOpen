"""Build the lower-48 EPA Level III raster. Run python tools/ecoregions.py [us_eco_l3.zip]
after installing numpy, rasterio, pyproj, shapely>=2 and pyshp==2.3.1.
"""
import base64
import hashlib
import io
import json
from pathlib import Path
import sys
import urllib.request
import zipfile

import numpy as np
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
import shapefile
import shapely

URL = 'https://dmap-prod-oms-edc.s3.us-east-1.amazonaws.com/ORD/Ecoregions/us/us_eco_l3.zip'
SHA = '9a65f63cf10d7386aa0d2b0f39c9d0ac3d51bf742eb59d750abcf65ecc12f633'
WEST, NORTH, SCALE = -126, 51, 64
WIDTH, HEIGHT = 60*SCALE, 28*SCALE


def polygons(data):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        def member(ext):
            return io.BytesIO(archive.read('us_eco_l3.' + ext))
        source = shapefile.Reader(shp=member('shp'), shx=member('shx'), dbf=member('dbf'), encoding='latin1')
        geo = Transformer.from_crs(member('prj').read().decode(), 4326, always_xy=True)
        for record in source.iterShapeRecords():
            polygon = shapely.geometry.shape(record.shape.__geo_interface__)
            yield shapely.transform(polygon, lambda xy: np.column_stack(geo.transform(*xy.T))), int(record.record.US_L3CODE)


def encode(grid):
    # Continuous row-major runs. High bit of the class flags a second length byte.
    flat = grid.ravel()
    runs = np.r_[0, np.flatnonzero(flat[1:] != flat[:-1])+1, flat.size]
    out = bytearray()
    for index, length in zip(runs, np.diff(runs)):
        while length:
            n = min(int(length), 65535)
            out.extend([int(flat[index]) | (128 if n > 255 else 0), n & 255])
            if n > 255:
                out.append(n >> 8)
            length -= n
    return base64.b64encode(out).decode()


if __name__ == '__main__':
    data = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urllib.request.urlopen(URL, timeout=120).read()
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError('EPA source changed. Review projection and class codes before updating SHA.')
    grid = rasterize(polygons(data), out_shape=(HEIGHT, WIDTH), dtype='uint8',
                     transform=from_origin(WEST, NORTH, 1/SCALE, 1/SCALE))
    assert set(np.unique(grid)) == set(range(86))
    payload = dict(west=WEST, north=NORTH, scale=SCALE, width=WIDTH, height=HEIGHT, runs=encode(grid))
    target = Path(__file__).resolve().parents[1] / 'public/assets/ecoregions.json'
    target.write_bytes((json.dumps(payload, separators=(',', ':')) + '\n').encode())
    print(target, target.stat().st_size)
