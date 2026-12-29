import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

const PAVED=['sidewalk','hard','patio'];
const front=(x,z,ux,uz,s,d)=>[x+ux*s-uz*d,z+uz*s+ux*d];

// Protect the paths people actually follow, in addition to retaining a
// continuous 1.9 m strip alongside the group. A court or parking surface
// isn't evidence for a pedestrian terrace. line: how near the middle of a
// mapped walk may pass; where the strip up to the wall is known to be free
// it only has to miss the piece.
function available(put,x,z,ux,uz,hu,hv,out,line=.95) {
  const {tile,space}=put;
  if (!space.known(x,z) || !PAVED.includes(tile.surfaceAt(x,z))) return false;
  const r=Math.hypot(hu,hv);
  for (const l of tile.landings ?? []) {
    const dx=x-l.x,dz=z-l.z,s=dx*l.ux+dz*l.uz;
    if (s> -r && s<2.6+r && Math.abs(dz*l.ux-dx*l.uz)<1.35+r) return false;
  }
  for (const stop of tile.walkPlan?.pads ?? []) {
    if (stop.sign && Math.hypot(x-stop.sign.x,z-stop.sign.z)<10+r) return false;
  }
  for (const p of tile.vectors?.paths ?? []) {
    if (p.bridge || p.tunnel || !p.points || p.box && !overlaps(p.box,[x,z,x,z],r+2)) continue;
    const q=project(p.read ?? p.points,x,z);
    if (!q) continue;
    const u=q.x-x,v=q.z-z;
    if (Math.abs(u*ux+v*uz)<hu+line && Math.abs(v*ux-u*uz)<hv+line) return false;
  }
  const [cx,cz]=front(x,z,ux,uz,0,out*(hv+1));
  const corridor={x:cx,z:cz,ux,uz,hu:hu+.5,hv:.95};
  if (space.blocker('furniture',corridor,{on:[...PAVED,'path'],road:0,y1:2.1})) return false;
  const h=tile.height(x,z);
  return [-hu,hu].every(a=>[-hv,hv].every(b=>Math.abs(tile.height(...front(x,z,ux,uz,a,b))-h)<.065));
}

// A mapped capacity counts bicycles, not steel hoops. On a wide
// paved apron, fit a row perpendicular to the kerb, two bikes per
// hoop. Where the row cannot fit, retain the original single stand.
export function rackGroup(put,x,z,yaw,capacity) {
  if (!(capacity>2)) return false;
  const ux=Math.cos(yaw),uz=-Math.sin(yaw),pitch=1.12,angle=yaw+Math.PI/2;
  for (let n=Math.min(6,Math.ceil(capacity/2));n>=2;n--) {
    const hu=n*pitch/2;
    if (!available(put,x,z,ux,uz,hu,1,-1) && !available(put,x,z,ux,uz,hu,1,1)) continue;
    const row=Array.from({length:n},(_,i)=>front(x,z,ux,uz,pitch*(i-(n-1)*.5),0));
    if (!row.every(([a,b])=>put.own(a,b) && put.fits('bikerack',a,b,angle,{on:PAVED}))) continue;
    for (const at of row) put.place('bikerack',at,angle,{},.2,1);
    return true;
  }
  return false;
}

// Keep a surveyed hydrant in the furnishing strip on a paved block
// when a continuous walk remains behind it. Inferred ones stay on turf.
export function hydrantOnWalk(put,x,z,yaw) {
  return put.tile.surfaceAt(x,z)==='sidewalk' &&
    available(put,x,z,Math.cos(yaw),-Math.sin(yaw),.38,.3,-1) &&
    put.fits('hydrant',x,z,yaw,{on:PAVED,soft:0}) &&
    put.place('hydrant',[x,z],yaw,{},.16,.8);
}

export function sidewalkGroups(put) {
  const {tile}=put;
  let count=0;
  for (const p of tile.buildingPlan?.buildings ?? []) {
    if (!p.dining) continue;
    for (const {x,z,ux,uz} of p.dining) {
      const yaw=Math.atan2(-uz,ux);
      if (!put.clear(x,z,1.65) || !available(put,x,z,ux,uz,1.03,.47,1) ||
          !put.fits('cafe',x,z,yaw,{on:PAVED})) continue;
      if (put.place('cafe',[x,z],yaw,{},0)) {
        const h=tile.height(x,z);
        put.colliders.push({kind:'furniture',type:'prism',y0:h-.09,y1:h+.87,instance:{kind:'cafe'},
          ring:[[-1,-.39],[1,-.39],[1,.39],[-1,.39]].map(([a,b])=>front(x,z,ux,uz,a,b))});
        count++;
      }
    }
  }
  // A short curbside rest area only at a busy, wide landing. Face the
  // bench inward and fit both items before committing either one.
  for (const l of tile.landings ?? []) {
    if (!(l.line?.edge?.density>2.5) || !l.line.edge.curbed) continue;
    const ux=l.uz,uz=-l.ux,yaw=Math.atan2(-uz,ux);
    for (const side of [1,-1]) {
      const [x,z]=front(l.x,l.z,ux,uz,side*4.85,1.02);
      if (!put.clear(x,z,3.2) || !available(put,x,z,ux,uz,1.67,.45,1)) continue;
      const seat=front(x,z,ux,uz,-side*.54,0),bin=front(x,z,ux,uz,side*1.11,0);
      if (!put.fits('bench',...seat,yaw,{on:PAVED}) || !put.fits('bin',...bin,yaw,{on:PAVED})) continue;
      put.place('bench',seat,yaw,{},.4,1);
      put.place('bin',bin,yaw,{},.3,1);
      break;
    }
  }
  return count;
}

const SHOPS=/^(mainstreet|retail|strip|pad)$/;
// Of eight places on a shop street two stay empty; a news box is rare by now.
const WALK=['bench','bin','planter','','bikerack','planter','bench','bin','','planter','bikerack','bench','','bin','newspaper','planter'];
/**
 * What stands at the kerb of a shop street: (p on the road's middle line, half the road, side, n) places one piece or none. Only before shops whose
 * walk is wide enough to leave 1.9 m between the piece and their wall, and of no kind that the map knows about here already.
 */
export function shopStreet(put) {
  const {tile,rows}=put,shops=(tile.buildingPlan?.buildings ?? []).filter(b=>SHOPS.test(b.kind) && b.b?.box),known=new Map();
  for (const kind of ['bench','bin','planter','bikerack']) {const d=rows.kinds.get(kind) ?? [];known.set(kind,Array.from({length:d.length/12},(_,i)=>[d[i*12],d[i*12+2]]));}
  return (p,half,side,n)=>{
    const kind=WALK[n%WALK.length],rx=-p.dz*side,rz=p.dx*side,off=kind==='planter'?1.3:.95,x=p.x+rx*(half+off),z=p.z+rz*(half+off);
    if (!kind || tile.surfaceAt(x,z)!=='sidewalk' || known.get(kind)?.some(q=>Math.hypot(q[0]-x,q[1]-z)<70) || !put.clear(x,z,3)) return false;
    let wall=null;
    for (let o=2.8;o<7.5 && !wall;o+=.4) {const at=[x+rx*(o-off),z+rz*(o-off)],on=tile.surfaceAt(...at);if (on==='building') wall=[o,...at];else if (!PAVED.includes(on)) return false;}
    if (!(wall?.[0]>=off+2.4) || !shops.some(({b:{box}})=>wall[1]>box[0]-.6 && wall[1]<box[2]+.6 && wall[2]>box[1]-.6 && wall[2]<box[3]+.6)) return false;
    // A seat looks at the shops, not at the bumpers.
    const yaw=Math.atan2(rx,rz),foot=kind==='bikerack'?yaw+Math.PI/2:yaw,[hu,hv]={bench:[.92,.38],bikerack:[.4,.4]}[kind] ?? [.5,.4];
    return available(put,x,z,Math.cos(yaw),-Math.sin(yaw),hu,hv,1,.3) && put.fits(kind,x,z,foot,{on:PAVED}) && put.place(kind,[x,z],foot,{},kind==='bikerack'?.2:.3,1);
  };
}
/** The board an eating house sets out beside its door, close to the wall. */
export function menuBoards(put) {
  let count=0;
  for (const p of put.tile.buildingPlan?.buildings ?? []) {
    const d=p.door;
    if (!d?.dirX && !d?.dirZ || !SHOPS.test(p.kind) || p.dining?.length || !p.biz?.tenants?.some(t=>t.food) || p.seed%3===0) continue;
    const yaw=Math.atan2(d.dirX,d.dirZ),ux=Math.cos(yaw),uz=-Math.sin(yaw);
    for (const s of [1.45,-1.45,2,-2,2.6,-2.6]) {
      const [x,z]=front(d.x,d.z,ux,uz,p.seed&1?s:-s,.5);
      if (!put.clear(x,z,1.2) || !available(put,x,z,ux,uz,.33,.3,1,.3) || !put.fits('board.menu',x,z,yaw,{on:PAVED})) continue;
      if (put.place('board.menu',[x,z],yaw,{variant:p.seed%3},.28,1)) count++;
      break;
    }
  }
  return count;
}
