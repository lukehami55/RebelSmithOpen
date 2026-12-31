// LAZ node -> typed arrays, with the laz-perf WASM decoder (Apache-2.0, pinned 0.0.7).

/** In the worker: loadLaz(() => import('laz-perf/lib/worker/laz-perf.js'), wasmUrl). */
export async function loadLaz(importer,wasmUrl) {
  const module=await importer();
  let create=module;
  while (create && typeof create!=='function') create=create.default ?? create.createLazPerf;
  const options=wasmUrl?{locateFile:()=>wasmUrl}:{};
  const laz=await create(options);
  return buffer=>decodeLaz(laz,buffer);
}

/**
 * {count, x0,y0,z0, dx,dy,dz (Float32 offsets in file units), cls, rn, nr, flags, it (strength), line (of flight, its low byte)}. Withheld points are dropped.
 * flags bit 0: synthetic or key point, bit 1: overlap.
 */
export function decodeLaz(laz,buffer) {
  const view=new DataView(buffer),bytes=new Uint8Array(buffer);
  if (view.getUint32(0,true)!==0x4653414c) throw new Error('Not a LAS file');
  const sx=view.getFloat64(131,true),sy=view.getFloat64(139,true),sz=view.getFloat64(147,true);
  const ox=view.getFloat64(155,true),oy=view.getFloat64(163,true),oz=view.getFloat64(171,true);
  const x0=view.getFloat64(187,true),y0=view.getFloat64(203,true),z0=view.getFloat64(219,true);
  const source=laz._malloc(bytes.length);
  laz.HEAPU8.set(bytes,source);
  const zip=new laz.LASZip();
  let record=0;
  try {
    zip.open(source,bytes.length);
    const count=zip.getCount(),length=zip.getPointLength(),format=zip.getPointFormat()&63;
    record=laz._malloc(length+8);
    const out={count:0,x0,y0,z0,dx:new Float32Array(count),dy:new Float32Array(count),dz:new Float32Array(count),
      cls:new Uint8Array(count),rn:new Uint8Array(count),nr:new Uint8Array(count),flags:new Uint8Array(count),it:new Uint16Array(count),line:new Uint8Array(count)};
    const modern=format>=6,at=record>>2;
    let n=0;
    for (let i=0;i<count;i++) {
      zip.getPoint(record);
      const ints=laz.HEAP32,octets=laz.HEAPU8,returns=octets[record+14],third=octets[record+15];
      let cls,withheld,flags;
      if (modern) {
        cls=octets[record+16];
        withheld=third&4;
        flags=Number((third&3)>0)|(third&8?2:0);
        out.rn[n]=returns&15;
        out.nr[n]=returns>>4;
      } else {
        cls=third&31;
        withheld=third&128;
        flags=Number((third&96)>0)|(cls===12?2:0);
        out.rn[n]=returns&7;
        out.nr[n]=returns>>3&7;
      }
      if (withheld) continue;
      out.cls[n]=cls;
      out.flags[n]=flags;
      out.it[n]=octets[record+12]|octets[record+13]<<8;
      out.line[n]=octets[record+(modern?20:18)];
      out.dx[n]=ints[at]*sx+ox-x0;
      out.dy[n]=ints[at+1]*sy+oy-y0;
      out.dz[n]=ints[at+2]*sz+oz-z0;
      n++;
    }
    out.count=n;
    return out;
  } finally {
    zip.delete();
    if (record) laz._free(record);
    laz._free(source);
  }
}
