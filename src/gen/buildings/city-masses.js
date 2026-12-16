// OpenMapTiles groups many outlines into a single feature at z13, often
// without render_height. Read z14 only over concentrations of large roofs.
import {latLonToTileXY} from '../../data/upstream-geo.js';
import {contains,extent,insidePolygon,toGeo,toWorld} from '../../data/geography.js';
import {area} from './poly.js';

const CELL=1024,LIMIT=48;
export function heightOf(tags,use) {
  const h=parseFloat(tags.height) || parseFloat(tags.render_height);
  const levels=parseFloat(tags['building:levels'] ?? tags.num_floors ?? tags.levels);
  if (h>0) return h;
  if (levels>0) return levels*3.5;
  return ({commercial:18,retail:8,industrial:10,residential:6})[use] ?? 7;
}

function read(tile,origin,bounds) {
  const project=ring=>ring.map(([a,b])=>toWorld(a,b,origin)),out=[];
  let zones;
  function landUse(x,z) {
    zones??=(tile.landuse ?? []).filter(f=>f.type===3 && /^(commercial|industrial|retail|residential)$/.test(f.tags.class))
      .flatMap(f=>f.geom.map(p=>({kind:f.tags.class,outer:project(p.outer),holes:p.holes.map(project)})));
    return zones.find(p=>insidePolygon(x,z,p))?.kind;
  }
  for (const f of tile.building ?? []) {
    if (f.type!==3 || f.tags.hide_3d || f.tags.location==='underground') continue;
    for (const p of f.geom) {
      const outer=project(p.outer),a=Math.abs(area(outer));
      if (a<100) continue;
      const box=extent(outer),x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
      if (!contains(bounds,x,z)) continue;
      const child=latLonToTileXY(...toGeo(x,z,origin),14);
      // Each vector tile carries a buffer of its neighbours' footprints.
      const [zoom,tx,tz]=tile.address;
      if ((child[0]>>(14-zoom))!==tx || (child[1]>>(14-zoom))!==tz) continue;
      const t=f.tags,h=heightOf(t,t.render_height || t.height?null:landUse(x,z));
      const foot=Number(t.render_min_height ?? t.min_height) || 0;
      if (h<=foot || h<12 && a<1100 || h<8 && a<2700) continue;
      out.push({outer,box,area:a,height:h,foot,kind:'city',child:child.join(','),cell:Math.floor(x/CELL)+','+Math.floor(z/CELL)});
    }
  }
  return out;
}

export async function cityMasses(map,[w,s,e,n],bounds,origin,context) {
  const [x0,y0]=latLonToTileXY(n,w,13),[x1,y1]=latLonToTileXY(s,e,13);
  const jobs=[],get=(z,x,y)=>map.tile('open',z,x,y,context).catch(error=>{
    context.signal.throwIfAborted();
    if (!context.allow) throw error;
    return null;
  });
  for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) jobs.push(get(13,x,y));
  const coarse=new Map();
  for (const tile of await Promise.all(jobs)) if (tile) for (const b of read(tile,origin,bounds)) {
    if (!coarse.has(b.child)) coarse.set(b.child,[]);
    coarse.get(b.child).push(b);
  }
  const lists=await Promise.all([...coarse].map(async([key,list])=>{
    if (list.length<32) return list;
    const fine=await get(14,...key.split(',').map(Number));
    return fine?read(fine,origin,bounds):list;
  }));
  const bins=new Map();
  for (const list of lists) for (const b of list) {
    if (!bins.has(b.cell)) bins.set(b.cell,[]);
    bins.get(b.cell).push(b);
  }
  const score=b=>Math.sqrt(Math.min(b.area,3600))*b.height;
  return [...bins.values()].flatMap(list=>list.sort((a,b)=>score(b)-score(a)).slice(0,LIMIT));
}

// OpenFreeMap z13 leaves out most small houses. The same Overture archive
// used nearby has individual footprints at this zoom. Keep one representative
// per 42.7 m square (24 across a 1,024 m patch), without displacing the city skyline's tall-building budget.
export async function lowHouses(map,geo,bounds,origin,context,heightAt) {
  const {tiles}=await map.theme('buildings',geo,{...context,maxZoom:13});
  const slots=new Map();
  for (const tile of tiles) {
    const [zoom,tx,ty]=tile.address;
    for (const f of tile.building ?? []) {
      const t=f.tags;
      if (f.type!==3 || t.height>10 || t.num_floors>3 || t.min_height>0 ||
          /^(commercial|industrial|retail|garage|shed|roof|carport)$/.test(t.class ?? t.subtype)) continue;
      for (const p of f.geom) {
        if (p.holes.length || p.outer.length<3) continue;
        const outer=p.outer.map(([a,b])=>toWorld(a,b,origin)),a=Math.abs(area(outer));
        if (a<80 || a>420) continue;
        const [w,n,e,s]=extent(outer),x=(w+e)/2,z=(n+s)/2;
        if (!contains(bounds,x,z)) continue;
        const [cx,cy]=latLonToTileXY(...toGeo(x,z,origin),zoom);
        if (cx!==tx || cy!==ty) continue;
        const key=Math.floor(x*24/CELL)+','+Math.floor(z*24/CELL);
        const score=Math.abs(220-a),prev=slots.get(key);
        if (prev && (prev.score<score || prev.score===score && (prev.x<x || prev.x===x && prev.z<=z))) continue;
        let length=0,dx=0,dz=0;
        for (let i=0;i<outer.length;i++) {
          const [u,v]=outer[i],[r,q]=outer[(i+1)%outer.length],d=Math.hypot(r-u,q-v);
          if (d>length) {length=d;dx=(r-u)/d;dz=(q-v)/d;}
        }
        const long=Math.max(Math.sqrt(a),length);
        if (long>2*Math.sqrt(a)) continue;
        slots.set(key,{x,z,score,shape:[x,heightAt(x,z),z,dx,dz,long/2,a/(2*long),Math.max(3,Math.min(8,Number(t.height) || 5.4))]});
      }
    }
  }
  const out=new Float32Array(slots.size*8);
  let i=0;
  for (const b of slots.values()) {out.set(b.shape,i);i+=8;}
  return out;
}
