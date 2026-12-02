import {contains,extent,inside,insidePolygon} from './geography.js';

const signedArea=ring=>ring.reduce((sum,[x,z],i)=>{
  const [a,b]=ring[(i+1)%ring.length];
  return sum+x*b-a*z;
},0);

const clamp=value=>Math.min(1,Math.max(-1,value));

function localField(cells,field,chunk,step,signal) {
  const support=new Set();
  const limits=[Infinity,Infinity,-Infinity,-Infinity];
  for (const {i,j} of cells.values()) {
    limits[0]=Math.min(limits[0],(i-1)*step);
    limits[1]=Math.min(limits[1],(j-1)*step);
    limits[2]=Math.max(limits[2],(i+2)*step);
    limits[3]=Math.max(limits[3],(j+2)*step);
    for (const dz of [-1,0,1]) for (const dx of [-1,0,1]) support.add(`${i+dx},${j+dz}`);
  }
  const pitch=step/3, west=limits[0]-pitch,north=limits[1]-pitch;
  const padded=[chunk[0]-step,chunk[1]-step,chunk[2]+step,chunk[3]+step];
  const inset=[[-pitch,0],[0,-pitch],[pitch,0],[0,pitch]];
  const width=Math.round((limits[2]-limits[0])/pitch)+3,height=Math.round((limits[3]-limits[1])/pitch)+3;
  const values=new Float32Array(width*height).fill(-1), inside=new Uint8Array(values.length);
  for (let row=1;row<height-1;row++) for (let col=1;col<width-1;col++) {
    const x=west+col*pitch,z=north+row*pitch,index=row*width+col;
    if (!support.has(`${Math.floor(x/step)},${Math.floor(z/step)}`) || !contains(padded,x,z) || !insidePolygon(x,z,field) ||
        !inset.every(([dx,dz])=>insidePolygon(x+dx,z+dz,field))) continue;
    inside[index]=1;
    values[index]=clamp(signal(x,z));
  }
  const filtered=new Float32Array(values.length).fill(-1);
  for (let row=1;row<height-1;row++) for (let col=1;col<width-1;col++) {
    const q=row*width+col;
    if (!inside[q]) continue;
    filtered[q]=(4*values[q]+2*(values[q-1]+values[q+1]+values[q-width]+values[q+width])+
      values[q-width-1]+values[q-width+1]+values[q+width-1]+values[q+width+1])/16;
  }
  return {width,height,west,north,pitch,values:filtered};
}

function traceRings({width,height,west,north,pitch,values}) {
  const segments=new Map(), points=new Map();
  const crossing=(a,b)=>{
    const key=a<b?`${a}/${b}`:`${b}/${a}`;
    if (!points.has(key)) {
      const t=values[a]/(values[a]-values[b]);
      const col=a%width*(1-t)+b%width*t,row=Math.floor(a/width)*(1-t)+Math.floor(b/width)*t;
      points.set(key,[west+col*pitch,north+row*pitch]);
    }
    return key;
  };
  const join=(a,b)=>{
    const first=segments.get(a) ?? [], second=segments.get(b) ?? [];
    first.push(b);second.push(a);
    segments.set(a,first);segments.set(b,second);
  };
  for (let row=0;row<height-1;row++) for (let col=0;col<width-1;col++) {
    const q=row*width+col,corners=[q,q+1,q+width+1,q+width],cuts=[];
    for (let side=0;side<4;side++) {
      const a=corners[side],b=corners[(side+1)%4];
      if ((values[a]>0)!==(values[b]>0)) cuts.push(crossing(a,b));
    }
    if (cuts.length===2) join(...cuts);
    if (cuts.length===4) {
      const center=corners.reduce((sum,i)=>sum+values[i],0)>0;
      if (center===(values[q]>0)) {join(cuts[0],cuts[1]);join(cuts[2],cuts[3]);}
      else {join(cuts[0],cuts[3]);join(cuts[1],cuts[2]);}
    }
  }
  const rings=[];
  while (segments.size) {
    const first=segments.keys().next().value, ring=[];
    let current=first, previous;
    do {
      const next=segments.get(current)?.find(key=>key!==previous);
      if (!next) break;
      ring.push(points.get(current));
      segments.delete(current);
      previous=current;current=next;
    } while (current!==first);
    segments.delete(first);
    if (current===first && ring.length>=4) rings.push(ring);
  }
  return rings;
}

function simplify(points,tolerance) {
  if (points.length<3) return points;
  const [x,z]=points[0], [a,b]=points.at(-1), dx=a-x,dz=b-z;
  const squared=dx*dx+dz*dz;
  let furthest=0, error=tolerance*tolerance;
  for (let i=1;i<points.length-1;i++) {
    const [p,q]=points[i];
    const t=Math.min(1,Math.max(0,((p-x)*dx+(q-z)*dz)/(squared || 1)));
    const deviation=(p-x-dx*t)**2+(q-z-dz*t)**2;
    if (deviation>error) {error=deviation;furthest=i;}
  }
  if (!furthest) return [points[0],points.at(-1)];
  return [...simplify(points.slice(0,furthest+1),tolerance).slice(0,-1),...simplify(points.slice(furthest),tolerance)];
}

function smooth(ring,step) {
  const opposite=Math.floor(ring.length/2);
  const first=simplify(ring.slice(0,opposite+1),step*.46).slice(0,-1);
  const second=simplify([...ring.slice(opposite),ring[0]],step*.46).slice(0,-1);
  const corners=[...first,...second];
  if (corners.length<3) return ring;
  const toward=([x,z],[a,b])=>{
    const t=Math.min(.25,step*.28/(Math.hypot(a-x,b-z) || 1));
    return [x+(a-x)*t,z+(b-z)*t];
  };
  return corners.flatMap((p,i)=>[toward(p,corners.at(i-1)),toward(p,corners[(i+1)%corners.length])]);
}

export function traceGroundPolygons(cells,field,chunk,step,signal) {
  if (!cells.size) return [];
  const grid=localField(cells,field,chunk,step,signal);
  const rings=traceRings(grid).map(raw=>({raw,area:Math.abs(signedArea(raw))*.5}))
    .filter(ring=>ring.area>=step*step*2).sort((a,b)=>b.area-a.area);
  const outer=[], classified=[];
  for (const {raw} of rings) {
    const fitted=smooth(raw,grid.pitch);
    const valid=fitted.every(([x,z],i)=>{
      const [a,b]=fitted[(i+1)%fitted.length];
      return insidePolygon(x,z,field) && insidePolygon((x+a)*.5,(z+b)*.5,field);
    });
    const ring=valid?fitted:raw;
    if (!ring.every(([x,z])=>insidePolygon(x,z,field))) continue;
    const nesting=classified.filter(entry=>inside(...ring[0],entry.ring));
    if (nesting.length%2) {
      const host=nesting.at(-1).polygon;
      host?.holes.push(ring);
      classified.push({ring});
    } else {
      const polygon={outer:ring,holes:[],box:extent(ring)};
      outer.push(polygon);
      classified.push({ring,polygon});
    }
  }
  return outer;
}
