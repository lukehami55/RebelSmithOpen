// Which lantern lights which entrance. Worker side: the bulb's place is written to every vertex of the
// house it belongs to, so a destroyed wall takes its light with it.

/** Adds extra.aPorchBulb to packets of houses that have a lantern by a door. */
export function bindPorchLamps(meshes,instances) {
  const lamps=instances.find(p=>p.kind==='bldgLamp'),byHouse=new Map();
  if (!lamps?.count) return;
  const cells=new Map(),key=(x,z)=>Math.floor(x/2)+','+Math.floor(z/2);
  for (let i=0;i<lamps.count;i++) {
    const k=i*12,d=lamps.data;
    if (!d[k+5]) continue;
    const bulb=[d[k]+.15*Math.sin(d[k+3]),d[k+1]-.022,d[k+2]+.15*Math.cos(d[k+3])];
    const cell=key(d[k],d[k+2]);
    if (!cells.has(cell)) cells.set(cell,[]);
    cells.get(cell).push(bulb);
  }
  for (const p of meshes) {
    if (p.material!=='bldgOpening') continue;
    const data=p.extra.aOpen.array;
    for (const part of p.parts ?? []) {
      for (let i=part.start;i<part.start+part.count;i+=6) {
        const k=p.index[i],style=Math.floor(data[k*4+2]/256)%32;
        if (![6,7,16].includes(style)) continue;
        const j=k*3,nx=p.normal[j]/32767,nz=p.normal[j+2]/32767;
        const y=p.position[j+1]-p.uv[k*2+1]+1.75;
        let best=null,dist=.55;
        // The lantern hangs on either side of the door.
        for (const along of [data[k*4]-p.uv[k*2]+.30,-p.uv[k*2]-.30]) {const x=p.position[j]+along*nz,z=p.position[j+2]-along*nx;for (const dx of [-2,0,2]) for (const dz of [-2,0,2]) {
          for (const lamp of cells.get(key(x+dx,z+dz)) ?? []) {
            const d=Math.hypot(x-lamp[0],y-lamp[1],z-lamp[2]);
            if (d<dist) {best=lamp;dist=d;}
          }
        }}
        if (best) {byHouse.set(part.id,best);break;}
      }
    }
  }
  if (!byHouse.size) return;
  for (const p of meshes) {
    if (!['bldgWall','bldgOpening','bldgDetail','bldgTrim'].includes(p.material)) continue;
    const parts=p.parts?.filter(part=>byHouse.has(part.id));
    if (!parts?.length) continue;
    const array=new Float32Array(p.position.length);
    for (const part of parts) {
      const light=byHouse.get(part.id);
      // Avoid TypedArray.set converting the same three-element JS array per index.
      const [x,y,z]=light;
      for (let i=part.start,end=i+part.count;i<end;i++) {
        const j=p.index[i]*3;
        array[j]=x;array[j+1]=y;array[j+2]=z;
      }
    }
    (p.extra ??={}).aPorchBulb={array,itemSize:3};
  }
}
