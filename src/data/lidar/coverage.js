// Which public 3DEP point-cloud project covers a place. Built by tools/lidar/build-index.mjs.
const MAGIC=0x4c445231;
const BUCKET='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/';

export function decodeIndex(buffer) {
  const bytes=new Uint8Array(buffer);
  let at=0;
  const unsigned=()=>{
    let value=0,scale=1;
    for (;;) {
      const byte=bytes[at++];
      if (byte===undefined) throw new Error('LiDAR index is truncated');
      value+=(byte&127)*scale;
      if (byte<128) return value;
      scale*=128;
    }
  };
  const signed=()=>{const v=unsigned();return v%2?-(v+1)/2:v/2;};
  if (unsigned()!==MAGIC) throw new Error('LiDAR index has the wrong format');
  const perDegree=unsigned(),count=unsigned(),projects=[],decoder=new TextDecoder();
  for (let i=0;i<count;i++) {
    const length=unsigned(),name=decoder.decode(bytes.subarray(at,at+=length));
    const year=unsigned(),density=unsigned()/10,cube=[signed(),signed(),signed(),signed()];
    const span=unsigned(),step=unsigned(),rows=new Map();
    let row=0,column=0,west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for (let r=unsigned();r>0;r--) {
      row+=signed();
      const runs=[];
      for (let k=unsigned();k>0;k--) {
        column+=signed();
        const last=column+unsigned();
        runs.push(column,last);
        west=Math.min(west,column);
        east=Math.max(east,last);
      }
      rows.set(row,runs);
      south=Math.min(south,row);
      north=Math.max(north,row);
    }
    projects.push({name,url:BUCKET+name+'/',year,density,cube,span,step,rows,box:[west,south,east,north]});
  }
  // The builder accepts only Web Mercator (horizontal metres). Native
  // heights, unlike XY, can survive EPT reprojection in feet.
  if (at<bytes.length) for (const p of projects) p.verticalCrs=unsigned();
  // Older indexes end before the packed bits (one per project, low bit first).
  if (at<bytes.length && bytes.length-at<Math.ceil(count/8)) throw new Error('LiDAR index is truncated');
  projects.forEach((p,i)=>{p.verifiedMetres=!!(bytes[at+(i>>3)] & (1<<(i&7)));});
  return {perDegree,projects};
}

export const verticalUnit=crs=>({5703:1,6360:1200/3937,8228:.3048})[crs];

function covers(project,column,row) {
  const [west,south,east,north]=project.box;
  if (column<west || column>east || row<south || row>north) return false;
  const runs=project.rows.get(row);
  if (runs) for (let i=0;i<runs.length;i+=2) if (column>=runs[i] && column<=runs[i+1]) return true;
  return false;
}

// Density matters up to about 8 returns per square metre; after that newer is better.
export const projectScore=({density,year})=>1.6*Math.log2(Math.min(8,Math.max(.5,density)))+.22*((year || 2008)-2008);

/** Projects at a point, best first. */
export function projectsAt(index,lat,lon) {
  const column=Math.floor(lon*index.perDegree),row=Math.floor(lat*index.perDegree);
  return index.projects.filter(p=>covers(p,column,row)).sort((a,b)=>projectScore(b)-projectScore(a) || (a.name<b.name?-1:1));
}
