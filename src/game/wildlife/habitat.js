// What lives where: answers from the world's own tiles. Pure apart from the world it is given.
export const TILE=256;

/** How many of each kind a place wants nearby. place: see survey(). Pure. */
export function census({trees,buildings,lawn,rough,paved,water,night,day,east,arid,warm,snow=0,tempC=22,dawn=false},scale=1) {
  const n=v=>Math.max(0,Math.round(v*scale)),suburb=buildings>4,wild=buildings<3,park=trees>25 && buildings<14;
  const insects=Math.max(0,Math.min(1,(tempC-10)/8))*(1-snow);
  const twilight=Math.max(0,1-Math.abs(night-.42)/.42);
  return {
    squirrel:arid?0:n(day*(trees>8?(park?6:suburb?4:3):0)),
    rabbit:n((suburb || rough>.12) && (lawn>.12 || rough>.2 || arid)?1.5+twilight*2:0),
    deer:n(!arid && wild && trees>70 && rough+lawn>.1 && paved<.35?1.1+twilight*2.6:0),
    songbird:n((day+(dawn?.48:.12)*twilight)*(lawn>.1 || trees>8?10:rough>.12?5:1)),
    pigeon:n(day*(paved>.34 && buildings>6?9:0)),
    gull:n(day*(water>.05 && !arid?4:0)),
    duck:n(water>.03?Math.min(6,2+water*12)+twilight:0),
    goose:n(day*(water>.03 && lawn>.15 && !warm?4:0)),
    butterfly:n(day*insects*(arid?3:rough>.08?10:lawn>.15?6:0)),
    firefly:east && !arid?insects*Math.min(1,(lawn+rough)*2.2):0,
  };
}

/** Coarse picture of the ground round a point, cheap enough to take every few seconds. */
export function survey(world,x,z) {
  let lawn=0,rough=0,paved=0,water=0,all=0,trees=0,buildings=0;
  for (let k=0;k<40;k++) {
    const a=k*2.39996,r=10+58*Math.sqrt((k+.5)/40),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,g=world.groundAt(px,pz);
    if (!g || g.provisional) continue;
    all++;
    const wet=world.waterAt?.(px,pz);
    if (wet || g.surface==='water') {
      if (!wet?.pool && wet?.kind!=='pool' && (wet?.ice ?? 0)<.02 && (wet?.depth ?? 1)>.15) water++;
      continue;
    }
    if (g.surface!=='ground') {paved++;continue;}
    const c=world.coverAt?.(px,pz)?.class;
    if (c===2 || c===3 || c===5 || c===7) rough++;else if (c===1 || c===6 || c===8) lawn++;
  }
  for (const tile of tilesNear(world,x,z,80)) {
    const list=treesOf(tile);
    for (let k=0;k<list.length;k+=4) if (Math.hypot(list[k]-x,list[k+1]-z)<75) trees++;
    for (const ring of tile.map?.buildings ?? []) if (ring?.[0] && Math.hypot(ring[0][0]-x,ring[0][1]-z)<90) buildings++;
  }
  const s=Math.max(1,all);
  return {lawn:lawn/s,rough:rough/s,paved:paved/s,water:water/s,trees,buildings};
}

export function* tilesNear(world,x,z,r) {
  for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) {
    const t=world.tiles?.get?.(`${tx},${tz}`);
    if (t) yield t;
  }
}

const TREE=/^veg:(maple|oak|elm|linden|birch|cottonwood|ornamental|liveoak|pine|redoak|pinoak|ash|locust|pear|sycamore|redmaple|silvermaple|whitepine|ponderosa|sweetgum)$/;
const HEIGHT={maple:13,oak:14,elm:15,linden:12,birch:11,cottonwood:19,ornamental:6,liveoak:11,pine:17,redoak:17,pinoak:15,ash:14,locust:13,pear:9,sycamore:20,redmaple:14,silvermaple:17,whitepine:20,ponderosa:21,sweetgum:16};
const CLIMB=new WeakMap(),WIRES=new WeakMap();
/** Climbable trees of a tile: [x,z,height,trunk radius, ...]. */
export function treesOf(tile) {
  if (CLIMB.has(tile)) return CLIMB.get(tile);
  const out=[];
  for (const p of tile.instances ?? []) {
    const form=TREE.exec(p.kind)?.[1];
    if (!form || !p.data) continue;
    for (let k=0;k<p.count;k++) {
      const o=k*12,h=HEIGHT[form]*p.data[o+5];
      if (h>5) out.push(p.data[o],p.data[o+2],h,Math.max(.07,Math.min(.75,h*.0155*(.6+.2*(p.data[o+4]+p.data[o+6])))));
    }
  }
  const list=Float32Array.from(out);
  CLIMB.set(tile,list);
  return list;
}
/** Overhead spans of a tile: [x,y,z,yaw,rise,length, ...]. */
export function wiresOf(tile) {
  if (WIRES.has(tile)) return WIRES.get(tile);
  const out=[];
  for (const p of tile.instances ?? []) if (p.kind==='wire' && p.data) for (let k=0;k<p.count;k++) {
    const o=k*12;
    out.push(p.data[o],p.data[o+1],p.data[o+2],p.data[o+3],p.data[o+5],p.data[o+6]);
  }
  const list=Float32Array.from(out);
  WIRES.set(tile,list);
  return list;
}

/** Nearest climbable tree within reach: {x,z,h,r} or null. */
export function treeNear(world,x,z,reach) {
  let best=null,d=reach;
  for (const tile of tilesNear(world,x,z,reach)) {
    const t=treesOf(tile);
    for (let k=0;k<t.length;k+=4) {
      const q=Math.hypot(t[k]-x,t[k+1]-z);
      if (q<d) {d=q;best={x:t[k],z:t[k+1],h:t[k+2],r:t[k+3]};}
    }
  }
  return best;
}
/** A point on a wire near here, or null. f, g, k: random 0..1. */
export function wireNear(world,x,z,reach,f,g) {
  for (const tile of tilesNear(world,x,z,reach)) {
    const w=wiresOf(tile);
    if (!w.length) continue;
    const start=Math.floor(f*w.length/6);
    for (let q=0;q<w.length/6;q++) {
      const o=((start+q)%(w.length/6))*6,t=.12+.76*g,yaw=w[o+3],side=[-1.1,-.45,1.1][Math.floor(f*997)%3],len=w[o+5]*t;
      const px=w[o]+Math.sin(yaw)*len+Math.cos(yaw)*side,pz=w[o+2]+Math.cos(yaw)*len-Math.sin(yaw)*side;
      if (Math.hypot(px-x,pz-z)<reach) return {x:px,y:w[o+1]+w[o+4]*t-3*t*(1-t)+.015,z:pz,yaw:yaw+Math.PI/2};
    }
  }
  return null;
}
