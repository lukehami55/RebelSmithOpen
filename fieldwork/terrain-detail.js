// Every detail level retains all perimeter vertices, so adjoining chunks can
// use different triangle counts without opening a gap at their shared edge.
const cachedBands=new Map();

export function terrainIndexBands(side) {
  const known=cachedBands.get(side);
  if (known) return known;
  const edge=side-1, indices=[], ranges=[];
  const emit=(i,j,step)=>{
    const a=j*side+i, b=a+step, c=a+step*side, d=c+step;
    indices.push(a,c,b,b,c,d);
  };
  for (const step of [1,2,4]) {
    if (step>1 && (edge%step || edge<4*step)) continue;
    const start=indices.length, offset=step===1?0:step;
    for (let j=offset;j<edge-offset;j+=step) for (let i=offset;i<edge-offset;i+=step) emit(i,j,step);
    if (offset) {
      const rotations=[
        (x,y)=>[x,y],(x,y)=>[edge-y,x],(x,y)=>[edge-x,edge-y],(x,y)=>[y,edge-x],
      ];
      for (const rotate of rotations) {
        const index=(x,y)=>{const [i,j]=rotate(x,y);return j*side+i;};
        for (let i=step;i<edge-step;i+=step) {
          const inner=index(i,step), innerEnd=index(i+step,step);
          const first=i===step?0:i, last=i+step===edge-step?edge:i+step;
          for (let u=first;u<last;u++) indices.push(inner,index(u+1,0),index(u,0));
          indices.push(inner,innerEnd,index(last,0));
        }
      }
    }
    ranges.push({start,count:indices.length-start});
  }
  const data=side*side>65535?Uint32Array:Uint16Array;
  const result={indices:new data(indices),ranges};
  cachedBands.set(side,result);
  return result;
}

function terrainContacts(terrain,features) {
  const {bounds:[west,north,east,south],side}=terrain,edge=side-1;
  const dx=(east-west)/edge,dz=(south-north)/edge;
  const cells=new Uint8Array(edge*edge);
  function mark([w,n,e,s],margin,priority) {
    const left=Math.max(0,Math.floor((w-west-margin)/dx)),right=Math.min(edge-1,Math.floor((e-west+margin)/dx));
    const top=Math.max(0,Math.floor((n-north-margin)/dz)),bottom=Math.min(edge-1,Math.floor((s-north+margin)/dz));
    for (let z=top;z<=bottom;z++) for (let x=left;x<=right;x++) {
      const i=z*edge+x;
      cells[i]=Math.max(cells[i],priority);
    }
  }
  function markStrip(points,margin,priority) {
    if (!points?.length) return;
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[a,b]=points[i];
      mark([Math.min(x,a),Math.min(z,b),Math.max(x,a),Math.max(z,b)],margin,priority);
    }
  }
  for (const f of features.buildings ?? []) {
    if (!f.towerReplacement && !(f.minHeight>.2)) mark(f.box,1,1);
  }
  for (const f of [...(features.parking ?? []),...(features.courts ?? []),...(features.landmarks ?? [])]) {
    if (f.profile==='deck' || f.profile==='barrier') {
      const points=f.points ?? (f.outer && [...f.outer,f.outer[0]]);
      if (points) markStrip(points,Math.max(1.5,(f.width ?? 2.5)*.5),2);
    } else if (f.outer) mark(f.box,.75,2);
    else if (f.point) mark(f.box,1.25,1);
  }
  for (const road of features.roads ?? []) {
    if (!road.bridge) markStrip(road.stations ?? road.points,(road.width ?? 5)*.5+3.5,2);
  }
  for (const water of features.water ?? []) {
    for (const ring of [water.outer,...(water.holes ?? [])]) markStrip([...ring,ring[0]],3,2);
  }
  for (const ground of features.naturalGround ?? []) {
    for (const ring of [ground.outer,...(ground.holes ?? [])]) markStrip([...ring,ring[0]],1,3);
  }
  return cells;
}

function simplifiedTerrain(terrain,contacts,step) {
  const {side,heights}=terrain,edge=side-1;
  const owners=new Int32Array(edge*edge),blocks=[];
  // Foundations extend below the DEM. Thin surface meshes such as pavement,
  // playground finishes and the water edge need a much tighter tolerance.
  const limits=[step===2?.30:.72,.28,.035];
  function fits(x,z,size) {
    const a=heights[z*side+x],b=heights[z*side+x+size];
    const c=heights[(z+size)*side+x],d=heights[(z+size)*side+x+size];
    const dx=(b-a+d-c)/(2*size),dz=(c-a+d-b)/(2*size);
    let low=0,high=0,priority=0;
    for (let row=z;row<z+size;row++) for (let col=x;col<x+size;col++) {
      priority=Math.max(priority,contacts[row*edge+col]);
    }
    if (priority===3) return false;
    const limit=limits[priority];
    for (let row=0;row<=size;row++) for (let col=0;col<=size;col++) {
      const relief=heights[(z+row)*side+x+col]-(a+dx*col+dz*row);
      low=Math.min(low,relief);high=Math.max(high,relief);
      if (high-low>limit) return false;
    }
    // Every stitched triangle interpolates residuals from the same range.
    // Its deviation from the full DEM mesh stays within high minus low.
    return true;
  }
  function divide(x,z,size) {
    if (size>1 && !fits(x,z,size)) {
      const half=size/2;
      divide(x,z,half);divide(x+half,z,half);
      divide(x,z+half,half);divide(x+half,z+half,half);
      return;
    }
    const owner=blocks.length;
    blocks.push({x,z,size});
    for (let i=z;i<z+size;i++) owners.fill(owner,i*edge+x,i*edge+x+size);
  }
  for (let z=0;z<edge;z+=step) for (let x=0;x<edge;x+=step) divide(x,z,step);
  const triangles=[];
  const id=(x,z)=>z*side+x;
  const owner=(x,z)=>owners[z*edge+x];
  for (const {x,z,size} of blocks) {
    const a=id(x,z),b=id(x+size,z),c=id(x,z+size),d=id(x+size,z+size);
    if (size===1) {
      triangles.push(a,c,b,b,c,d);
      continue;
    }
    const ring=[a];
    // Keep every perimeter vertex and match changes of block ownership on
    // interior edges. A fine block and its neighbor emit the same edge chain.
    for (let i=1;i<size;i++) if (!x || owner(x-1,z+i-1)!==owner(x-1,z+i)) ring.push(id(x,z+i));
    ring.push(c);
    for (let i=1;i<size;i++) if (z+size===edge || owner(x+i-1,z+size)!==owner(x+i,z+size)) ring.push(id(x+i,z+size));
    ring.push(d);
    for (let i=size-1;i>0;i--) if (x+size===edge || owner(x+size,z+i-1)!==owner(x+size,z+i)) ring.push(id(x+size,z+i));
    ring.push(b);
    for (let i=size-1;i>0;i--) if (!z || owner(x+i-1,z-1)!==owner(x+i,z-1)) ring.push(id(x+i,z));
    if (ring.length===4) triangles.push(a,c,b,b,c,d);
    else {
      const center=id(x+size/2,z+size/2);
      for (let i=0;i<ring.length;i++) triangles.push(center,ring[i],ring[(i+1)%ring.length]);
    }
  }
  return triangles;
}

export function adaptiveTerrainIndexBands(terrain,features={}) {
  const {side}=terrain,edge=side-1;
  const base=terrainIndexBands(side);
  const [near]=base.ranges;
  if (edge<16 || edge%4) return {indices:base.indices.slice(0,near.count),ranges:[near]};
  const contacts=terrainContacts(terrain,features);
  const bands=[base.indices.subarray(0,near.count),simplifiedTerrain(terrain,contacts,2),simplifiedTerrain(terrain,contacts,4)];
  const data=side*side>65535?Uint32Array:Uint16Array;
  const ranges=[],unique=[];
  let length=0;
  for (const band of bands) {
    const previous=ranges.at(-1);
    // A separate index range costs memory even while another range draws.
    // Keep the more detailed range when simplification buys little.
    if (previous && band.length>=previous.count*.94) {
      ranges.push(previous);
      continue;
    }
    const range={start:length,count:band.length};
    unique.push({band,range});
    ranges.push(range);
    length+=band.length;
  }
  const indices=new data(length);
  for (const {band,range} of unique) indices.set(band,range.start);
  return {indices,ranges};
}

export function setTerrainDetail(mesh,distance,loadFactor) {
  const detail=mesh.userData.terrainDetail;
  if (!detail || detail.ranges.length===1) return;
  const near=200*loadFactor+(detail.level===0?28:0);
  const middle=395*loadFactor+(detail.level===1?36:0);
  const target=distance<near?0:distance<middle?1:detail.ranges.length-1;
  if (target===detail.level) return;
  detail.level=target;
  const {start,count}=detail.ranges[target];
  mesh.geometry.setDrawRange(start,count);
}
