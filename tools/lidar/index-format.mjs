// Writer for public/assets/lidar/index.bin. The reader is src/data/lidar/coverage.js.
export const CELL=1/32;
export const MAGIC=0x4c445231;

/** Collection year from a project name: the first plain year, else the two digits of a fiscal-year suffix. */
export function parseYear(name) {
  const plain=name.replace(/_LAS_\d{4}$/,'').match(/(?:^|[^0-9])((?:19|20)\d\d)(?![0-9])/);
  if (plain) return Number(plain[1]);
  const fiscal=name.match(/_[A-Z](\d\d)(?:_|$)/);
  return fiscal?2000+Number(fiscal[1]):0;
}

/** Cells whose centre, or any boundary vertex, falls in the polygons: [{row, runs:[[first,last]...]}], plus area in m2. */
export function polygonCells(polygons) {
  const rows=new Map();
  let area=0;
  const mark=(row,first,last)=>{
    if (!rows.has(row)) rows.set(row,[]);
    rows.get(row).push([first,last]);
  };
  for (const rings of polygons) {
    let south=Infinity,north=-Infinity;
    rings.forEach((ring,index)=>{
      let sum=0;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [x,y]=ring[i],[px,py]=ring[j];
        sum+=(px-x)*(py+y)/2;
        south=Math.min(south,y);
        north=Math.max(north,y);
        mark(Math.floor(y/CELL),Math.floor(x/CELL),Math.floor(x/CELL));
      }
      area+=(index?-1:1)*Math.abs(sum)*111320**2*Math.cos((south+north)/2*Math.PI/180);
    });
    for (let row=Math.floor(south/CELL);row<=Math.floor(north/CELL);row++) {
      const y=(row+.5)*CELL,cuts=[];
      for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [x,ay]=ring[i],[px,by]=ring[j];
        if ((ay>y)!==(by>y)) cuts.push(x+(y-ay)/(by-ay)*(px-x));
      }
      cuts.sort((a,b)=>a-b);
      for (let i=0;i+1<cuts.length;i+=2) {
        const first=Math.ceil(cuts[i]/CELL-.5),last=Math.floor(cuts[i+1]/CELL-.5);
        if (first<=last) mark(row,first,last);
      }
    }
  }
  return {area,rows:[...rows].sort((a,b)=>a[0]-b[0]).map(([row,list])=>{
    list.sort((a,b)=>a[0]-b[0]);
    const runs=[];
    for (const [first,last] of list) {
      const previous=runs.at(-1);
      if (previous && first<=previous[1]+1) previous[1]=Math.max(previous[1],last);
      else runs.push([first,last]);
    }
    return {row,runs};
  })};
}

export function encodeIndex(projects) {
  const out=[];
  const unsigned=value=>{
    for (;value>=128;value=Math.floor(value/128)) out.push(value%128+128);
    out.push(value);
  };
  const signed=value=>unsigned(value<0?-value*2-1:value*2);
  unsigned(MAGIC);
  unsigned(Math.round(1/CELL));
  unsigned(projects.length);
  for (const {name,year,density,cube,span,step,rows} of projects) {
    const label=new TextEncoder().encode(name);
    unsigned(label.length);
    out.push(...label);
    unsigned(year);
    unsigned(Math.round(density*10));
    cube.forEach(signed);
    unsigned(span);
    unsigned(step);
    unsigned(rows instanceof Map?rows.size:rows.length);
    let previousRow=0,previousColumn=0;
    for (const item of rows) {
      const {row,runs}=rows instanceof Map?{row:item[0],runs:intervals(item[1])}:item;
      signed(row-previousRow);
      previousRow=row;
      unsigned(runs.length);
      for (const [first,last] of runs) {
        signed(first-previousColumn);
        unsigned(last-first);
        previousColumn=first;
      }
    }
  }
  // Optional trailer, so a cached reader and a new index (or vice versa) still work.
  for (const project of projects) unsigned(project.verticalCrs ?? 0);
  const flags=new Uint8Array(Math.ceil(projects.length/8));
  projects.forEach((p,i)=>{if (p.verifiedMetres) flags[i>>3]|=1<<(i&7);});
  out.push(...flags);
  return Uint8Array.from(out);
}

function intervals(flat) {
  const runs=[];
  for (let i=0;i<flat.length;i+=2) runs.push([flat[i],flat[i+1]]);
  return runs;
}
