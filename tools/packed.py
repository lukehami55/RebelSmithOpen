"""Run lengths of a raster as src/core/packed.js reads them: deflated without a header, then base64."""
import base64
import zlib


def pack(runs):
    z = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return base64.b64encode(z.compress(bytes(runs)) + z.flush()).decode()
