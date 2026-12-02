const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

export function rectangularRoof(footprint) {
  const {outer,holes}=footprint;
  if (outer.length!==4 || holes.length) return null;
  const primary=length(outer[0],outer[1])>=length(outer[1],outer[2])?0:1;
  const first=primary+Number(footprint.roofOrientation==='across');
  const [a,b,c,d]=Array.from({length:4},(_,i)=>outer[(i+first)%4]);
  const span=length(a,b),width=length(b,c);
  if (Math.min(span,width)<3 || Math.max(span,width)/Math.min(span,width)>4) return null;
  const perpendicular=Math.abs((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(span*width);
  if (perpendicular>.18 || Math.abs(length(c,d)-span)>span*.17 || Math.abs(length(d,a)-width)>width*.17) return null;
  return {a,b,c,d,span,width};
}

function roofFrame(outer) {
  let best;
  for (const [i,[x,z]] of outer.entries()) {
    const [a,b]=outer[(i+1)%outer.length], span=Math.hypot(a-x,b-z);
    if (span<2) continue;
    const ux=(a-x)/span,uz=(b-z)/span;
    const u=outer.map(([x,z])=>x*ux+z*uz),v=outer.map(([x,z])=>-x*uz+z*ux);
    const length=Math.max(...u)-Math.min(...u),depth=Math.max(...v)-Math.min(...v);
    const area=length*depth;
    if (!best || best.area>area+.001) {
      best={axis:length>=depth?[-uz,ux]:[ux,uz],length:Math.max(length,depth),width:Math.min(length,depth),area};
    }
  }
  return best;
}

// The tag specifies the roof family. The footprint determines its envelope,
// while the ridge inset and the relative slopes are representative.
export function mappedRoofProfile(footprint,area,height,peak) {
  const {roofShape,outer,roofOrientation,roofHeight}=footprint;
  if (!['gabled','saltbox','skillion'].includes(roofShape) || outer.length<4 || outer.length>32 ||
      height<2.4 || area<24) return null;
  const frame=roofFrame(outer);
  if (!frame || frame.width<2.6 || frame.length>frame.width*5 || area<frame.area*.56) return null;
  let [x,z]=frame.axis;
  if (roofOrientation==='across') [x,z]=[-z,x];
  if (x<-.001 || Math.abs(x)<.001 && z<0) {x=-x;z=-z;}
  const project=([u,v])=>u*x+v*z;
  const samples=outer.map(project),start=Math.min(...samples),width=Math.max(...samples)-start;
  const across=point=>(project(point)-start)/width;
  const estimate=Math.min(width*.23,height*.39,3.9);
  const pitch=Math.min(roofHeight || estimate,height*.63,18);
  const eaves=peak-pitch;
  const ridge=roofShape==='saltbox'?.35:roofShape==='gabled'?.5:null;
  const left=roofShape==='saltbox'?.23:0;
  const level=point=>{
    const t=across(point);
    const relative=ridge===null?t:t<=ridge?left+(1-left)*t/ridge:(1-t)/(1-ridge);
    return eaves+relative*pitch;
  };
  return {eaves,level,crossing:ridge===null?null:point=>across(point)-ridge};
}

export function roofSplit(points,crossing,sign) {
  if (!crossing) return points;
  const result=[];
  let a=points.at(-1), da=crossing(a)*sign;
  for (const b of points) {
    const db=crossing(b)*sign;
    if ((da>0 && db<0) || (da<0 && db>0)) result.push(mix(a,b,da/(da-db)));
    if (db>=0) result.push(b);
    a=b;da=db;
  }
  return result;
}

export function edgeRidge(start,end,crossing) {
  if (!crossing) return null;
  const a=crossing(start),b=crossing(end);
  return a*b<0?mix(start,end,a/(a-b)):null;
}

export function roofOverhang(corners,lip) {
  const winding=Math.sign(corners.reduce((sum,[x,z],i)=>{
    const [a,b]=corners[(i+1)%corners.length];
    return sum+x*b-a*z;
  },0));
  const normals=corners.map(([x,z],i)=>{
    const [a,b]=corners[(i+1)%corners.length],span=Math.hypot(a-x,b-z);
    return [winding*(b-z)/span,-winding*(a-x)/span];
  });
  return corners.map(([x,z],i)=>{
    const [a,b]=normals[(i+corners.length-1)%corners.length],[c,d]=normals[i];
    const scale=lip/Math.max(.55,1+a*c+b*d);
    return [x+(a+c)*scale,z+(b+d)*scale];
  });
}
