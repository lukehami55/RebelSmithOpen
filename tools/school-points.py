"""Rebuild the school location index from NCES 2023-24 public-use archives.

Run with Python 3 and a directory containing the four ZIPs listed below.
School identifiers serve only to join grade flags, never as output.
"""
import csv
import io
import math
from collections import defaultdict
from pathlib import Path
import struct
import sys
import zipfile

# https://nces.ed.gov/programs/edge/data/
PUBLIC = "EDGE_GEOCODE_PUBLICSCH_2324.zip"
PRIVATE = "EDGE_GEOCODE_PRIVATESCH_2324.zip"
# https://nces.ed.gov/ccd/Data/zip/
CCD = "ccd_sch_029_2324_w_1a_073124.zip"
# https://nces.ed.gov/surveys/pss/zip/
PSS = "pss2324_pu_csv.zip"


def positions(archive, key):
    with zipfile.ZipFile(archive) as z, z.open(next(f for f in z.namelist() if f.lower().endswith(".dbf"))) as db:
        count, start, size = struct.unpack_from("<IHH", db.read(32), 4)
        header = db.read(start - 32)
        fields = {}
        offset = 1
        for i in range(0, len(header) - 31, 32):
            name = header[i:i+11].split(b"\0")[0].decode("ascii").upper()
            width = header[i+16]
            fields[name] = slice(offset, offset + width)
            offset += width
        columns = [fields[k] for k in (key, "LAT", "LON")]
        for _ in range(count):
            row = db.read(size)
            if row[:1] == b" ":
                yield [row[col].strip().decode("ascii") for col in columns]


def kinds(archive, private):
    result = {}
    with zipfile.ZipFile(archive) as z:
        for name in z.namelist():
            if not name.lower().endswith(".csv"):
                continue
            with z.open(name) as f:
                for row in csv.DictReader(io.TextIOWrapper(f, encoding="latin1")):
                    if private:
                        primary = row["P185"] == "1" or row["P195"] == "1"
                        result[row["PPIN"]] = 1 if primary else {"1": 2, "2": 4, "3": 6}.get(row["LEVEL"], 0)
                    else:
                        primary = any(row[f"G_{i}_OFFERED"] == "Yes" for i in (1, 2, 3))
                        level = row["LEVEL"].lower()
                        result[row["NCESSCH"]] = 1 if primary else {
                            "elementary": 2, "middle": 3, "high": 4, "other": 5
                        }.get(level, 6)
    return result


def build(directory):
    cells = defaultdict(list)
    for private, locations, levels, key in [(False, PUBLIC, CCD, "NCESSCH"), (True, PRIVATE, PSS, "PPIN")]:
        grades = kinds(directory / levels, private)
        for code, lat, lon in positions(directory / locations, key):
            if not lat or not lon:
                continue
            x, y = float(lon), float(lat)
            if not (-180 <= x <= 180 and -90 <= y <= 90 and (x or y)):
                continue
            i, j = math.floor(x), math.floor(y)
            cells[i, j].append((round((x-i)*50000), round((y-j)*50000), grades.get(code, 0) + 8*private))
    index = bytearray(struct.pack("<I", len(cells)))
    data = bytearray()
    for (x, y), points in sorted(cells.items()):
        index.extend(struct.pack("<hhIH", x, y, len(data), len(points)))
        for point in sorted(points):
            data.extend(struct.pack("<HHB", *point))
    print(len(cells), "cells,", len(data)//5, "locations,", len(index)+len(data), "bytes")
    return index + data


if __name__ == "__main__":
    output = Path(__file__).resolve().parents[1] / "public/assets/buildings/schools-2324.bin"
    output.write_bytes(build(Path(sys.argv[1])))
