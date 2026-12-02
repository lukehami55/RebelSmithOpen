import {contains,insidePolygon,surfaceHeight} from './geography.js';
import {clipRing,hash} from './mesh.js';

const mix=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
const wooden=(feature,width)=>/^(wood|wooden|wood_planks|boards|planks|timber)$/.test(feature.surface ?? '') ||
  !feature.surface && feature.kind!=='footbridge' && width<=4.6;

export function deckThickness(feature) {
  return feature.height>=.12 && feature.height<=.55 ? feature.height : .24;
}

export function deckCrossSections(points,width) {
  const center=[];
  for (const p of points) {
    if (!center.length || Math.hypot(p[0]-center.at(-1)[0],p[1]-center.at(-1)[1])>=.045) center.push(p);
  }
  if (center.length<2) return null;
  const directions=center.slice(1).map(([x,z],i)=>{
    const [u,v]=center[i],length=Math.hypot(x-u,z-v);
    return {x:(x-u)/length,z:(z-v)/length,length};
  });
  const sections=[];
  let distance=0;
  for (const [i,p] of center.entries()) {
    const a=directions[i-1] ?? directions[0],b=directions[i] ?? directions.at(-1);
    const dot=a.x*b.x+a.z*b.z;
    if (dot<-.77) return null;
    const bend=Math.sqrt(1+dot);
    const scale=Math.min(width/(2*(1+dot)),width*.85/(bend*Math.SQRT2));
    // At short corners keep the shared section inside the adjacent spans.
    const longitudinal=Math.abs(a.x*(a.z+b.z)-a.z*(a.x+b.x))*scale;
    const limit=.46*Math.min(a.length,b.length);
    const adjusted=longitudinal>limit?scale*limit/longitudinal:scale;
    const dx=-(a.z+b.z)*adjusted,dz=(a.x+b.x)*adjusted;
    sections.push({point:p,left:[p[0]+dx,p[1]+dz],right:[p[0]-dx,p[1]-dz],distance});
    distance+=b.length;
  }
  return sections;
}

function appendFace(buffer,vertices,bounds,tint) {
  const face=vertices.every(([x,,z])=>contains(bounds,x,z))?vertices:
    clipRing(vertices.map(([x,y,z])=>[x,z,y]),bounds).map(([x,z,y])=>[x,y,z]);
  for (let i=1;i<face.length-1;i++) buffer.triangle(face[0],face[i],face[i+1],tint);
  return Math.max(0,face.length-2);
}

function spanLimits(a,b,bounds) {
  let left=0,right=1;
  for (const [axis,min,max] of [[0,bounds[0],bounds[2]],[2,bounds[1],bounds[3]]]) {
    const d=b[axis]-a[axis];
    if (Math.abs(d)<1e-8) {
      if (a[axis]<min || a[axis]>=max) return null;
      continue;
    }
    const u=(min-a[axis])/d,v=(max-a[axis])/d;
    left=Math.max(left,Math.min(u,v));right=Math.min(right,Math.max(u,v));
  }
  return left<right?[mix(a,b,left),mix(a,b,right)]:null;
}

function appendRim(buffer,a,b,bounds,tint,thickness) {
  const clipped=spanLimits(a,b,bounds);
  if (!clipped) return;
  const [p,q]=clipped;
  buffer.quad(p,[p[0],p[1]-thickness,p[2]],[q[0],q[1]-thickness,q[2]],q,tint);
}

function deckSupport(terrain,feature,topAt,waterAt,thickness,addSupport) {
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  return (x,z,angle,width,length,deckHeight=topAt(x,z))=>{
    if (!contains(terrain.bounds,x,z)) return null;
    const top=deckHeight-thickness+.035;
    const water=waterAt(x,z);
    if (feature.floating && Number.isFinite(water)) {
      const bottom=Math.min(top-.16,water-.27);
      addSupport('float',x,z,top,bottom,Math.min(.52,width*.24),length,angle);
      return 'floats';
    }
    const bottom=Math.min(top-.11,ground(x,z)-.092,Number.isFinite(water)?water-.49:Infinity);
    addSupport('pile',x,z,top,bottom,Math.min(.17,Math.max(.065,width*.064)),length,angle);
    return 'piles';
  };
}

export function appendLinearDeck(buffer,feature,terrain,{width,topAt,approach,tint,addSupport,waterAt}) {
  const sections=deckCrossSections(feature.points,width);
  if (!sections) return null;
  const thickness=deckThickness(feature), rim=tint.clone().multiplyScalar(.73);
  const bed=tint.clone().multiplyScalar(.45), plank=wooden(feature,width), nominal=.235;
  const stats={piles:0,floats:0,timber:plank};
  const supportAt=deckSupport(terrain,feature,topAt,waterAt,thickness,addSupport);
  const bounds=terrain.bounds;
  const top=([x,z])=>[x,topAt(x,z),z];
  let emitted=0;
  for (let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i];
    const length=b.distance-a.distance;
    const divisions=Math.ceil(length/1.65);
    const boundaries=Array.from({length:divisions+1},(_,j)=>j/divisions);
    const hinge=(approach?.hingeDistance-a.distance)/length;
    if (hinge>0 && hinge<1) boundaries.push(hinge);
    boundaries.sort((a,b)=>a-b);
    const section=t=>{
      const [x,z]=mix(a.left,b.left,t),[u,v]=mix(a.right,b.right,t);
      if (!approach) return [top([x,z]),top([u,v])];
      const y=approach.levelAt(a.distance+length*t);
      return [[x,y,z],[u,y,v]];
    };
    const slope=Math.atan2(b.point[1]-a.point[1],b.point[0]-a.point[0]);
    for (let j=1;j<boundaries.length;j++) {
      const entry=boundaries[j-1],exit=boundaries[j];
      if (exit-entry<1e-7) continue;
      const [l0,r0]=section(entry),[l1,r1]=section(exit);
      const course=(u,v,tint,drop=0)=>{
        const point=([x,y,z])=>[x,y-drop,z];
        const p=mix(l0,l1,u),q=mix(l0,l1,v),r=mix(r0,r1,v),s=mix(r0,r1,u);
        emitted+=appendFace(buffer,[p,q,r,s].map(point),bounds,tint);
      };
      if (plank) {
        const run=(exit-entry)*length;
        const boards=Math.max(1,Math.round(run/nominal)),gap=Math.min(.055,.011*boards/run);
        for (let k=0;k<boards;k++) {
          const light=.84+.24*hash(a.distance+entry+k*.95);
          const start=k/boards,end=(k+1-gap)/boards,next=(k+1)/boards;
          course(start,end,tint.clone().multiplyScalar(light));
          course(end,next,bed,.008);
        }
      } else course(0,1,tint);
      appendFace(buffer,[r0,r1,l1,l0].map(([x,y,z])=>[x,y-thickness,z]),bounds,bed);
      appendRim(buffer,l0,l1,bounds,rim,thickness);
      appendRim(buffer,r1,r0,bounds,rim,thickness);
      if (i===1 && j===1) appendRim(buffer,r0,l0,bounds,rim,thickness);
      if (i===sections.length-1 && j===boundaries.length-1) appendRim(buffer,l1,r1,bounds,rim,thickness);
    }
    const series=Math.max(1,Math.ceil(length/4.6));
    for (let j=0;j<series;j++) {
      const t=(j+.5)/series;
      const index=boundaries.findIndex(fraction=>fraction>t);
      const start=boundaries[index-1],end=boundaries[index],u=(t-start)/(end-start);
      const endPort=section(end);
      const [left,right]=section(start).map((position,i)=>mix(position,endPort[i],u));
      const span=length/series;
      const placements=[];
      for (const across of width>=1.35?[.18,.82]:[.5]) {
        const [x,y,z]=mix(left,right,across);
        const support=supportAt(x,z,slope,width,Math.min(1.85,span*.62),y);
        if (support) {
          stats[support]++;
          if (support==='piles') placements.push([x,y,z]);
        }
      }
      if (placements.length===2 && Math.abs(placements[1][1]-placements[0][1])<.11) {
        const [a,b]=placements;
        const [x,y,z]=mix(a,b,.5);
        const top=Math.min(a[1],b[1])-thickness+.033;
        const angle=Math.atan2(b[2]-a[2],b[0]-a[0]);
        addSupport('beam',x,z,top,top-.13,.17,Math.hypot(b[0]-a[0],b[2]-a[2])+.19,angle);
      }
    }
  }
  return emitted?stats:null;
}

export function appendAreaDeckSupports(feature,terrain,{topAt,waterAt,addSupport}) {
  const [w,n,e,s]=feature.box;
  const stats={piles:0,floats:0};
  const place=deckSupport(terrain,feature,topAt,waterAt,deckThickness(feature),addSupport);
  const dx=e-w,dz=s-n,width=Math.min(dx,dz);
  const axis=dx>=dz?0:Math.PI/2;
  const columns=Math.min(20,Math.max(1,Math.round(dx/4.15)));
  const rows=Math.min(20,Math.max(1,Math.round(dz/4.15)));
  for (let j=0;j<rows;j++) for (let i=0;i<columns;i++) {
    const x=w+(i+.5)*dx/columns,z=n+(j+.5)*dz/rows;
    const clearance=feature.floating?.67:.22;
    if (![0,-clearance,clearance].every(u=>[0,-clearance,clearance].every(v=>insidePolygon(x+u,z+v,feature)))) continue;
    const support=place(x,z,axis,width,1.17);
    if (support) stats[support]++;
  }
  return stats;
}
