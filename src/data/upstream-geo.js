// Adapted from Jerry Xie's World Explorer src/global_tiles.js (MIT, see public/World-Explorer-LICENSE.txt).
import {Layer, tagsOf, textOf} from './mvt-tags.js';

export function computeWorldOrigin(lat, lon, displayName = "Coordinates", streetName = "") {
  const latRad = (lat * Math.PI) / 180.0;
  const mPerDegLat = 111132.92 - 559.82 * Math.cos(2 * latRad) + 1.175 * Math.cos(4 * latRad);
  const mPerDegLon = 111412.84 * Math.cos(latRad) - 93.5 * Math.cos(3 * latRad);
  return {
    centerLat: lat,
    centerLon: lon,
    mPerDegLat: mPerDegLat,
    mPerDegLon: mPerDegLon,
    name: displayName,
    street: streetName,
  };
}

export function latLonToTileXY(lat, lon, z) {
  const n = Math.pow(2, z);
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180.0;
  const x = Math.max(0, Math.min(n - 1, Math.floor(((lon + 180.0) / 360.0) * n)));
  const y = Math.max(
    0,
    Math.min(n - 1, Math.floor(((1.0 - Math.log(Math.tan(latRad) + 1.0 / Math.cos(latRad)) / Math.PI) / 2.0) * n))
  );
  return [x, y];
}

export function tileLocalToLatLon(z, tx, ty, gx, gy, extent = 4096) {
  const n = Math.pow(2, z);
  const lon = ((tx + gx / extent) / n) * 360.0 - 180.0;
  const latRad = Math.atan(Math.sinh(Math.PI * (1.0 - (2.0 * (ty + gy / extent)) / n)));
  const lat = (latRad * 180.0) / Math.PI;
  return [lat, lon];
}


function readVarint(buf, p) {
  let b = buf[p.i++];
  if (b < 0x80) return b;
  let val = b & 0x7f;
  let scale = 128;
  while (p.i < buf.length) {
    b = buf[p.i++];
    val += (b & 0x7f) * scale;
    if (b < 0x80) return val;
    scale *= 128;
  }
  return val || 0;
}

function skipField(buf, p, wire) {
  if (wire === 0) readVarint(buf, p);
  else if (wire === 1) p.i += 8;
  else if (wire === 2) {
    const length = readVarint(buf, p);
    p.i += length;
  }
  else if (wire === 5) p.i += 4;
  else p.i = buf.length;
}

function decodeZigZag(n) {
  return (n >>> 1) ^ -(n & 1);
}

function numbersOf(buf, from, to) {
  const p = { i: from }, out = [];
  while (p.i < to) out.push(readVarint(buf, p));
  return out;
}

// Rows of a tile repeat: their latitudes are worked out once.
const rows = new Map();
function latitudeOf(z, ty, extent) {
  const key = z + '/' + ty + '/' + extent;
  let held = rows.get(key);
  if (!held) {
    if (rows.size > 60) rows.delete(rows.keys().next().value);
    held = new Map();
    rows.set(key, held);
  }
  return gy => {
    let lat = held.get(gy);
    if (lat === undefined) {
      lat = tileLocalToLatLon(z, 0, ty, 0, gy, extent)[0];
      held.set(gy, lat);
    }
    return lat;
  };
}

/** A map feature whose outline is worked out when it is first asked for: most of a tile lies far from where it is read. */
class Feature {
  /** tags: the tag pairs' [from, to) bytes; cmds: the outline's [from, to) bytes, or a list of numbers. */
  constructor(id, type, layer, from, to, cmds, end, place) {
    this.id = id;
    this.type = type;
    this.layer = layer;
    this.from = from;
    this.to = to;
    this.cmds = cmds;
    this.end = end;
    this.place = place;
    this.said = null;
    this.outline = null;
    this.reach = undefined;
    this.notes = undefined;
    this.stable = undefined;
  }
  /** Tags by name, read from the tile when they are asked for. */
  get tags() {
    return this.said ??= new this.layer.Tags(this.layer, this.from, this.to);
  }
  get steps() {
    if (typeof this.cmds !== 'number') return this.cmds;
    const p = { i: this.cmds }, out = [], buf = this.layer.buf;
    while (p.i < this.end) out.push(readVarint(buf, p));
    return out;
  }
  get geom() {
    if (!this.outline) {
      const steps = this.steps, {z, tx, ty, extent} = this.place;
      if (this.reach === undefined) this.reach = reachOf(steps, this.place);
      this.outline = decodeMvtGeometry(steps, this.type, z, tx, ty, extent);
    }
    return this.outline;
  }
  /** [south, west, north, east] degrees, without working out the outline. */
  get geo() {
    if (this.reach === undefined) this.reach = typeof this.cmds === 'number' ? reachIn(this.layer.buf, this.cmds, this.end, this.place) : reachOf(this.cmds, this.place);
    return this.reach;
  }
  /** Tags the source carried inside a tag, read once. */
  get raw() {
    if (this.notes === undefined) this.notes = parsed(this.tags.source_tags);
    return this.notes;
  }
}
function parsed(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {return JSON.parse(value) ?? {};} catch {return {};}
}
function reachOf(cmds, {z, tx, ty, extent}) {
  let cx = 0, cy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < cmds.length;) {
    const head = cmds[i++], cmd = head & 7, count = head >>> 3;
    if (cmd !== 1 && cmd !== 2) continue;
    for (let k = 0; k < count && i + 1 < cmds.length; k++) {
      cx += decodeZigZag(cmds[i++]);
      cy += decodeZigZag(cmds[i++]);
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
    }
  }
  return x0 > x1 ? null : degreesOf(x0, y0, x1, y1, {z, tx, ty, extent});
}
/** The same, from the bytes: asked of every feature of a tile, most of which nothing else is ever asked of. */
function reachIn(buf, from, to, place) {
  let cx = 0, cy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, left = 0, across = true;
  for (let p = from; p < to;) {
    let b = buf[p++], v = b & 127;
    for (let s = 128; b > 127 && p < buf.length; s *= 128) {b = buf[p++];v += (b & 127) * s;}
    if (left === 0) {
      const cmd = v & 7;
      left = cmd === 1 || cmd === 2 ? (v >>> 3) * 2 : 0;
      across = true;
      continue;
    }
    left--;
    if (across) cx += decodeZigZag(v);
    else {
      cy += decodeZigZag(v);
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
    }
    across = !across;
  }
  return x0 > x1 ? null : degreesOf(x0, y0, x1, y1, place);
}
function degreesOf(x0, y0, x1, y1, {z, tx, ty, extent}) {
  const lat = latitudeOf(z, ty, extent), [, west] = tileLocalToLatLon(z, tx, ty, x0, 0, extent), [, east] = tileLocalToLatLon(z, tx, ty, x1, 0, extent);
  return [lat(y1), west, lat(y0), east];
}

function decodeMvtGeometry(geomCmds, ftype, z, tx, ty, extent) {
  const n = Math.pow(2, z), latOf = latitudeOf(z, ty, extent);
  const point = (gx, gy) => [latOf(gy), ((tx + gx / extent) / n) * 360.0 - 180.0];
  let cx = 0;
  let cy = 0;
  let i = 0;
  const rings = [];
  let curRing = null;

  while (i < geomCmds.length) {
    const cmdInt = geomCmds[i++];
    const cmd = cmdInt & 0x7;
    const count = cmdInt >>> 3;
    if (cmd === 1) {
      // MoveTo
      for (let k = 0; k < count && i + 1 < geomCmds.length; k++) {
        cx += decodeZigZag(geomCmds[i++]);
        cy += decodeZigZag(geomCmds[i++]);
        if (curRing && curRing.length > 0) rings.push(curRing);
        curRing = [[cx, cy]];
      }
    } else if (cmd === 2) {
      // LineTo
      if (!curRing) curRing = [];
      for (let k = 0; k < count && i + 1 < geomCmds.length; k++) {
        cx += decodeZigZag(geomCmds[i++]);
        cy += decodeZigZag(geomCmds[i++]);
        curRing.push([cx, cy]);
      }
    } else if (cmd === 7) {
      // ClosePath
      if (curRing && curRing.length >= 3) {
        const first = curRing[0];
        const last = curRing[curRing.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
          curRing.push([first[0], first[1]]);
        }
      }
    }
  }
  if (curRing && curRing.length > 0) rings.push(curRing);

  if (ftype === 1) {
    // POINT
    const pts = [];
    for (const r of rings) {
      for (const [gx, gy] of r) {
        pts.push(point(gx, gy));
      }
    }
    return pts;
  }

  if (ftype === 2) {
    // LINESTRING
    const lines = [];
    for (const r of rings) {
      if (r.length < 2) continue;
      const line = new Array(r.length);
      for (let k = 0; k < r.length; k++) {
        line[k] = point(r[k][0], r[k][1]);
      }
      lines.push(line);
    }
    return lines;
  }

  if (ftype === 3) {
    // POLYGON: classify exterior vs interior hole rings by screen-space signed area
    const polys = [];
    let currentPoly = null;
    for (const r of rings) {
      if (r.length < 3) continue;
      let area2 = 0;
      for (let k = 0; k < r.length; k++) {
        const p1 = r[k];
        const p2 = r[(k + 1) % r.length];
        area2 += p1[0] * p2[1] - p2[0] * p1[1];
      }
      // Remove duplicate closing vertex
      const cleanLen =
        r.length > 3 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]
          ? r.length - 1
          : r.length;
      const latLonRing = new Array(cleanLen);
      for (let k = 0; k < cleanLen; k++) {
        latLonRing[k] = point(r[k][0], r[k][1]);
      }
      if (area2 >= 0 || !currentPoly) {
        currentPoly = { outer: latLonRing, holes: [] };
        polys.push(currentPoly);
      } else {
        currentPoly.holes.push(latLonRing);
      }
    }
    return polys;
  }

  return [];
}

export function decodeMvtTile(arrayBuffer, z, tx, ty, wanted) {
  const buf = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  const layers = {};
  const p = { i: 0 };

  while (p.i < buf.length) {
    const tag = readVarint(buf, p);
    const fn = tag >>> 3;
    const wire = tag & 7;
    if (fn === 3 && wire === 2) {
      const layerLen = readVarint(buf, p);
      const layerEnd = p.i + layerLen;
      let layerName = "";
      let extent = 4096;
      const keys = [];
      const vals = [];
      const rawFeats = [];

      while (p.i < layerEnd) {
        const ltag = readVarint(buf, p);
        const lfn = ltag >>> 3;
        const lwire = ltag & 7;
        if (lfn === 1 && lwire === 2) {
          const slen = readVarint(buf, p);
          layerName = textOf(buf, p.i, p.i + slen);
          p.i += slen;
          if (layerName && !wanted.has(layerName)) {
            p.i = layerEnd;
            break;
          }
        } else if (lfn === 2 && lwire === 2) {
          const flen = readVarint(buf, p);
          rawFeats.push(p.i, p.i + flen);
          p.i += flen;
        } else if (lfn === 3 && lwire === 2) {
          const klen = readVarint(buf, p);
          keys.push(textOf(buf, p.i, p.i + klen));
          p.i += klen;
        } else if (lfn === 4 && lwire === 2) {
          const vlen = readVarint(buf, p);
          const vend = p.i + vlen;
          vals.push(p.i, vend);
          p.i = vend;
        } else if (lfn === 5 && lwire === 0) {
          extent = readVarint(buf, p);
        } else {
          skipField(buf, p, lwire);
        }
      }

      if (!wanted.has(layerName)) {
        p.i = layerEnd;
        continue;
      }

      const decodedFeats = [], place = { z, tx, ty, extent }, layer = new Layer(buf, keys, vals);
      layer.Tags = tagsOf(layerName, layer);
      for (let fIdx = 0; fIdx < rawFeats.length; fIdx += 2) {
        const fp = { i: rawFeats[fIdx] };
        const fend = rawFeats[fIdx + 1];
        let fid = (fIdx >>> 1) + 1;
        let ftype = 0;
        let from = 0, to = 0, cmds = -1, end = -1;

        while (fp.i < fend) {
          const ft = readVarint(buf, fp);
          const ffn = ft >>> 3;
          const fw = ft & 7;
          if (ffn === 1 && fw === 0) {
            fid = readVarint(buf, fp);
          } else if (ffn === 2 && fw === 2) {
            const tlen = readVarint(buf, fp);
            from = fp.i;
            to = fp.i += tlen;
          } else if (ffn === 3 && fw === 0) {
            ftype = readVarint(buf, fp);
          } else if (ffn === 4 && fw === 2) {
            const glen = readVarint(buf, fp);
            if (cmds === -1) {
              cmds = fp.i;
              end = fp.i + glen;
              fp.i = end;
            } else {
              // In more than one piece, which no writer does: kept as numbers.
              if (typeof cmds === 'number') cmds = numbersOf(buf, cmds, end);
              cmds.push(...numbersOf(buf, fp.i, fp.i + glen));
              fp.i += glen;
            }
          } else if (ffn === 4 && fw === 0) {
            if (cmds === -1) cmds = [];
            else if (typeof cmds === 'number') cmds = numbersOf(buf, cmds, end);
            cmds.push(readVarint(buf, fp));
          } else {
            skipField(buf, fp, fw);
          }
        }

        if (ftype > 0 && cmds !== -1 && (typeof cmds !== 'number' || end > cmds)) {
          decodedFeats.push(new Feature(fid, ftype, layer, from, to, cmds, end, place));
        }
      }
      layers[layerName] = decodedFeats;
    } else {
      skipField(buf, p, wire);
    }
  }
  return layers;
}

