// Runways and taxiways as whole lines. Map tiles cut them, and what is painted on one is measured from its true ends.
import {extent,geoBounds,overlaps,toWorld} from './geography.js';

const metres=v=>{const n=parseFloat(v);return Number.isFinite(n)?n*(/ft|feet|'/.test(v)?.3048:1):0;};
export const airwayOf=(f,kind,tags,points,box)=>({id:f.tags.id ?? f.id,kind,points,box,width:metres(tags.width),surface:f.tags.surface ?? tags.surface ?? '',ref:tags.ref ?? '',
  lit:tags.lit ?? '',lights:tags['lighting:colour'] ?? '',marks:tags.markings ?? '',approach:tags.approach ?? '',threshold:metres(tags.displaced_threshold),stopway:metres(tags.stopway)});

/** Joins pieces of one line end to end; they overlap where map tiles meet. Null where they do not make one line. */
export function joinPieces(pieces) {
  const left=pieces.map(p=>p.slice()).sort((a,b)=>a[0][0]-b[0][0] || a[0][1]-b[0][1]);
  let line=left.shift();
  const at=(list,q)=>{
    // Where a point lies along a line: [segment, distance from it].
    let best=[-1,Infinity];
    for (let i=1;i<list.length;i++) {
      const [ax,az]=list[i-1],dx=list[i][0]-ax,dz=list[i][1]-az,t=Math.max(0,Math.min(1,((q[0]-ax)*dx+(q[1]-az)*dz)/(dx*dx+dz*dz || 1))),d=Math.hypot(q[0]-ax-dx*t,q[1]-az-dz*t);
      if (d<best[1]) best=[i,d];
    }
    return best;
  };
  while (left.length) {
    let joined=false;
    for (let k=0;k<left.length && !joined;k++) for (const piece of [left[k],left[k].toReversed()]) for (const flip of [false,true]) {
      const base=flip?line.toReversed():line,[i,d]=at(piece,base.at(-1));
      if (d>1.5) continue;
      const n=base.length,ux=base[n-1][0]-base[n-2][0],uz=base[n-1][1]-base[n-2][1];
      if (ux*(piece[i][0]-piece[i-1][0])+uz*(piece[i][1]-piece[i-1][1])<=0) continue;
      line=[...base,...piece.slice(i)];
      left.splice(k,1);joined=true;
      break;
    }
    if (!joined) return null;
  }
  return line;
}

/** Every airway that touches `padded` as the whole line its map tiles hold between them. */
export async function wholeAirways(source,list,padded,origin,context) {
  if (!list.length) return list;
  const ids=new Set(list.map(a=>String(a.id))),pieces=new Map([...ids].map(id=>[id,new Map()])),kept=new Map(list.map(a=>[String(a.id),a])),seen=new Set();
  let boxes=list.map(a=>a.box);
  for (let round=0;round<4 && boxes.length;round++) {
    const box=boxes.reduce((b,q)=>[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])],[Infinity,Infinity,-Infinity,-Infinity]).map((v,k)=>k<2?v-2:v+2);
    const {tiles}=await source.theme('base',geoBounds(box,origin),context);
    boxes=[];
    for (const tile of tiles) {
      const name=tile.address.join('/');
      if (seen.has(name)) continue;
      seen.add(name);
      for (const f of tile.infrastructure ?? []) {
        if (f.type!==2 || !ids.has(String(f.tags.id ?? f.id))) continue;
        const held=pieces.get(String(f.tags.id ?? f.id));
        f.geom.forEach((line,k)=>{const points=line.map(([lat,lon])=>toWorld(lat,lon,origin));held.set(`${name}/${k}`,points);boxes.push(extent(points));});
      }
    }
  }
  return [...ids].sort().flatMap(id=>{
    const parts=[...pieces.get(id).values()],line=parts.length>1?joinPieces(parts):parts[0];
    if (!line) return list.filter(a=>String(a.id)===id);
    // The same way round, whichever tile the pieces were read from.
    const [a,b]=[line[0],line.at(-1)],points=a[0]>b[0]+.01 || Math.abs(a[0]-b[0])<=.01 && a[1]>b[1]?line.toReversed():line,box=extent(points);
    return overlaps(box,padded,40)?[{...kept.get(id),points,box}]:[];
  });
}
