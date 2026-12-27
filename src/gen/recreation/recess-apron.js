// Follow a connected expanse of exposed grey ground out from measured
// games. The general hardstand reader masks mapped lawns and cannot use
// a row of recess markings as evidence. Stop at buildings, grass or lots.
import {contour,regionOfMask} from '../ground/contour.js';
import {asphaltLevel} from '../roads/pavement.js';
import {areaOf,boundsOf,cut,depthInside,insideShape,makeFrame,meet,ringArea,shapes} from './geometry.js';

export function pavement(tile,x,z,light) {
  const state=tile.housing?.at?.(x,z)?.state ?? 0;
  const age=asphaltLevel({state,light});
  // School blacktop sees little vehicle wear and very infrequent
  // resurfacing. Bias toward exposed aggregate, never fresh black seal.
  const level=light==null?.48:Math.min(.59,Math.max(.36,age-.05+(light-143)*.001));
  return 'recess@'+Math.round(level*100);
}

// Separable square filters in building coordinates. Close interruptions
// from paint and small shadows, then remove narrow runs onto walks and
// around buildings. Leave the corners to marching squares.
function filter(mask,cols,rows,r,expand) {
  const scratch=new Uint8Array(mask.length);
  function pass(a,b,w,h,dx,dy) {
    for (let i=0;i<h;i++) {
      let sum=0;
      for (let j=-r;j<w;j++) {
        if (j+r<w) sum+=a[i*dy+(j+r)*dx];
        if (j>r) sum-=a[i*dy+(j-r-1)*dx];
        if (j>=0) b[i*dy+j*dx]=expand?sum>0:sum===2*r+1;
      }
    }
  }
  pass(mask,scratch,cols,rows,1,cols);
  pass(scratch,mask,rows,cols,cols,1);
}

export function apron(tile,school,games,blocked) {
  const frame=games[0].frame ?? makeFrame(games[0].x,games[0].z,1,0);
  const [u,v,a,b]=boundsOf(games.map(g=>frame.local(g.x,g.z)));
  const west=Math.floor(u)-68,north=Math.floor(v)-68;
  const cols=Math.ceil(a)+68-west,rows=Math.ceil(b)+68-north;
  const [w,n,e,s]=boundsOf(frame.rect(west,north,west+cols,north+rows));
  const omit=blocked.filter(p=>p.box[0]<e && p.box[2]>w && p.box[1]<s && p.box[3]>n);
  // Keep the games on their side of an adjacent classroom block.
  // A grey strip round its end should not join a separate service yard.
  let left=-Infinity,right=Infinity,top=-Infinity,bottom=Infinity;
  for (const roof of tile.vectors.nearBuildings) {
    if (!omit.includes(roof)) continue;
    const [x,z,l,t]=boundsOf(roof.outer.map(p=>frame.local(...p)));
    if (l-x<9 || t-z<9 || areaOf(roof)<(l-x)*(t-z)*.8) continue;
    if (l>=u && x<=a) {
      if (t<v-2 && t>v-18) top=Math.max(top,t-1);
      if (z>b+2 && z<b+18) bottom=Math.min(bottom,z+1);
    }
    if (t>=v && z<=b) {
      if (l<u-2 && l>u-18) left=Math.max(left,l-1);
      if (x>a+2 && x<a+18) right=Math.min(right,x+1);
    }
  }
  const mask=new Uint8Array(cols*rows),rgb=[],bins=new Uint32Array(256);
  let count=0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    if (west+i<left || west+i>right || north+j<top || north+j>bottom) continue;
    const [x,z]=frame.at(west+i+.5,north+j+.5);
    if (!tile.imagery.color(x,z,rgb)) continue;
    const [r,g,b]=rgb,high=Math.max(r,g,b),light=.3*r+.59*g+.11*b;
    if (light<61 || light>212 || high-Math.min(r,g,b)>high*.22 || g-r>13 ||
        (tile.imagery.ndvi(x,z) ?? 1)>.16) continue;
    if (omit.some(p=>x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insideShape(x,z,p))) continue;
    mask[i+j*cols]=1;
    bins[light|0]++;count++;
  }
  if (!count) return [];
  let light=0,remaining=count/2;
  while (light<255 && (remaining-=bins[light])>0) light++;
  const finish=pavement(tile,games[0].x,games[0].z,light);
  filter(mask,cols,rows,2,true);
  filter(mask,cols,rows,5,false);
  filter(mask,cols,rows,3,true);
  const rings=regionOfMask(contour(mask,cols,rows,west,north,1));
  const out=[];
  const rotate=ring=>ring.map(([x,z])=>frame.at(x,z));
  const islands=shapes(rings).map(q=>({outer:rotate(q.outer),
    holes:q.holes.filter(r=>Math.abs(ringArea(r))>=15).map(rotate)}));
  for (const island of islands) for (const patch of meet(island,school)) {
    for (const q of omit.length?cut(patch,...omit):[patch]) {
      if (areaOf(q)<32 || !games.some(g=>depthInside(g.x,g.z,q)>1)) continue;
      out.push({...q,kind:'playground',finish});
    }
  }
  return out;
}
