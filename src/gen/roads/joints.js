// Where decks meet the ground. Each deck that ends at an abutment ends along a joint line: square to its approach, or
// along the line through the ends of twin decks that start a little before one another (a skewed bridge). Pavement ends
// and deck begins on that line, at one height: the ground takes the structure's own surface behind it, exactly and not
// through the lattice, and falls away beneath the deck in front of it.
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import * as clip from '../ground/clip.js';

const SKEW=1.15,BESIDE=7,BACK=26,WING=5,EDGE=3,CELL=8;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const unit=(x,z)=>{const l=Math.hypot(x,z) || 1;return [x/l,z/l];};
/** How far a deck's pavement goes on one side (1 right, -1 left): a joined median lies to the left, walks where they are. */
export const wideOf=(e,side)=>e.half+(side>0?e.walks?.right?1.9:0:Math.max(e.middle ?? 0,e.walks?.left?1.9:0));
export const reachOf=e=>e.half+Math.max(e.middle ?? 0,e.walks?1.9:0);

/** Map edge -> {a,b}: joint = {edge,end,x,z, dx,dz into the span, k: metres the line leans into the span per metre to the right, blunt}. */
export function planJoints(structures) {
  const out=new Map(),all=[];
  for (const edge of structures.edges) {
    const ends={a:null,b:null};
    for (const end of ['a','b']) {
      const node=edge[end];
      if (!structures.grounded(node)) continue;
      const pts=end==='a'?edge.points:edge.points.toReversed();
      let i=1;
      while (i<pts.length-1 && Math.hypot(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1])<4) i++;
      const [dx,dz]=unit(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1]),ext=structures.extension(edge,end);
      // Square to the approach, which decks that part at the abutment share.
      let [lx,lz]=[-dz,dx];
      if (ext && !ext.blunt) {
        const q=ext.line.at(Math.min(ext.line.length-1,2)),[ux,uz]=unit(pts[0][0]-q[0],pts[0][1]-q[1]);
        if (ux*dx+uz*dz>.8) [lx,lz]=[-uz,ux];
      }
      const joint={edge,end,x:node.x,z:node.z,dx,dz,lx,lz,k:0,blunt:!ext || ext.blunt,loose:!node.edges.some(({edge:o})=>!o.bridge),node};
      ends[end]=joint;all.push(joint);
    }
    out.set(edge,ends);
  }
  // Twin decks side by side: one line through both ends.
  const best=new Map();
  for (const p of all) for (const q of all) {
    if (p===q || p.node===q.node || (p.edge.level || 1)!==(q.edge.level || 1) || p.edge.foot || q.edge.foot || p.dx*q.dx+p.dz*q.dz<.9) continue;
    const vx=q.x-p.x,vz=q.z-p.z,along=vx*p.dx+vz*p.dz,side=-vx*p.dz+vz*p.dx,room=reachOf(p.edge)+reachOf(q.edge)+(p.edge.oneway && q.edge.oneway?9:3);
    if (Math.abs(side)<4 || Math.abs(side)>room || Math.abs(along)>Math.abs(side)*SKEW) continue;
    const held=best.get(p);
    if (!held || Math.abs(side)<held.d) best.set(p,{q,d:Math.abs(side)});
  }
  for (const [p,{q}] of best) {
    if (best.get(q)?.q!==p) continue;
    [p.lx,p.lz]=unit(q.x-p.x,q.z-p.z);
    p.twin=q;
  }
  // A third deck beside a pair leans as they do.
  for (const [p,{q}] of best) if (!p.twin && q.twin) [p.lx,p.lz]=[q.lx,q.lz];
  for (const p of all) {
    const right=-p.lx*p.dz+p.lz*p.dx;
    const k=Math.abs(right)<.2?0:(p.lx*p.dx+p.lz*p.dz)/right,most=Math.min(SKEW,p.edge.length*.4/Math.max(1,reachOf(p.edge)));
    p.k=Math.max(-most,Math.min(most,k));
  }
  return out;
}

/** Metres past the joint line, into the span, and metres to the right of its middle. */
export const past=(j,x,z)=>{const t=(x-j.x)*j.dx+(z-j.z)*j.dz,o=-(x-j.x)*j.dz+(z-j.z)*j.dx;return t-j.k*o;};
/** Unit normal of the joint line, away from the span. */
export const outward=j=>{const l=Math.hypot(1,j.k);return [-(j.dx+j.k*j.dz)/l,-(j.dz-j.k*j.dx)/l];};
/** A half plane's worth of ground on the approach side of a joint. */
export function behind(j,deep=Math.abs(j.k)*reachOf(j.edge)*2+12,wide=reachOf(j.edge)+6) {
  const at=(o,t)=>[j.x+j.dx*t-j.dz*o,j.z+j.dz*t+j.dx*o];
  return clip.polygonRegion([{outer:[at(-wide,-j.k*wide),at(wide,j.k*wide),at(wide,j.k*wide-deep),at(-wide,-j.k*wide-deep)]}]);
}

/** Pavement between a joint that leans into the span and the end of the mapped approach: [{region,curbed}]. */
export function jointPavement(joints,box) {
  const out=[];
  for (const {a,b} of joints.values()) for (const j of [a,b]) {
    const wide=j?reachOf(j.edge):0,lean=j?Math.abs(j.k)*wide:0;
    if (!j || j.edge.foot || lean<.3 || j.x<box[0]-40 || j.x>box[2]+40 || j.z<box[1]-40 || j.z>box[3]+40) continue;
    const strip=clip.corridor([[j.x-j.dx*.5,j.z-j.dz*.5],[j.x+j.dx*(lean+.5),j.z+j.dz*(lean+.5)]],wide);
    out.push({region:clip.intersect(strip,behind(j,lean*2+8)),curbed:j.edge.curbed});
  }
  return out;
}

/**
 * The ground's share: (x,z,y,plain) -> height. y is what the lattice says; plain leaves out the fall beneath decks (for
 * normals, which must not see it). edges: every street, so that one at another level keeps its own grade.
 */
export function jointGround(structures,joints,edges,box) {
  const near=structures.edges.filter(e=>overlaps(e.box,box,reachOf(e)+BACK));
  if (!near.length) return null;
  const records=new Map(near.map(edge=>{
    const {a,b}=joints.get(edge),wide=reachOf(edge),ends=[a,b].filter(Boolean).map(j=>{
      const kin=o=>o===edge || [o.a,o.b].some(n=>n===j.node || j.node.edges.some(({edge:q})=>!q.bridge && q.length<30 && (q.a===n || q.b===n)));
      return {j,strangers:edges.filter(o=>!o.bridge && o.cls!=='track' && o.service!=='driveway' && !kin(o) && overlaps(o.box,[j.x-30,j.z-30,j.x+30,j.z+30],o.half))};
    });
    // Streets on the ground that run into or along the structure.
    const beside=edges.filter(o=>!o.bridge && o.cls!=='track' && o.service!=='driveway' && overlaps(o.box,edge.box,o.half+edge.half));
    return [edge,{edge,wide,ends,beside}];
  }));
  return (x,z,y,plain=false)=>{
    const list=structures.at(x,z);
    if (!list.length) return y;
    let sum=0,total=0,most=0,cap=Infinity;
    for (const hit of list) {
      const r=records.get(hit.edge);
      if (!r || hit.d>r.wide+BESIDE+1) continue;
      const {edge}=r,wide=wideOf(edge,hit.side),q={s:Math.max(0,Math.min(edge.length,hit.s)),dx:hit.dx,dz:hit.dz},d=hit.d;
      let inside=d<wide && hit.s>-.02 && hit.s<edge.length+.02,room=wide-d,open=null,back=Infinity,far=0;
      for (const e of r.ends) {
        // Which end this is about: the ground behind it, or the first of the span.
        const at=e.j.end==='a'?hit.s:edge.length-hit.s;
        if (at>r.wide*SKEW+WING+2) continue;
        const t=past(e.j,x,z);
        if (t<=0 || at<-r.wide*SKEW) {inside=false;open=e;back=Math.max(1e-3,-t);}
        else {
          if (at<0 && d<wide) inside=true;
          if (t<room) room=t;
          if (t<WING && !open) {open=e;far=t;back=0;}
        }
      }
      if (open && !open.j.loose) {
        const j=open.j,behindIt=back>0,dl=d-wide,wing=behindIt?1:1-smooth(0,inside?2.6:WING,far),deep=j.blunt?10:BACK;
        let w=(1-smooth(1,BESIDE,dl))*wing*(behindIt?1-smooth(deep*.2,deep,back):1);
        if (w>.001) {
          const target=structures.height(edge,x,z),gap=Math.abs(target-y);
          if (gap>.2 && open.strangers.length) {
            let s=1;
            for (const o of open.strangers) {
              if (x<o.box[0]-o.half-5 || x>o.box[2]+o.half+5 || z<o.box[1]-o.half-5 || z>o.box[3]+o.half+5) continue;
              // On the approach's own pavement only another's pavement counts, not its verge.
              const on=project(o.points,x,z).distance;
              s=Math.min(s,dl<.6?smooth(o.half-1,o.half+.6,on):smooth(o.half+1,o.half+4.5,on));
            }
            w*=1-(1-s)*smooth(.2,.8,gap);
          }
          if (w>0) {sum+=target*w;total+=w;most=Math.max(most,w);}
        }
      }
      if (inside) {
        if (!plain) {
          const top=structures.height(edge,x,z),near_=1-smooth(.1,.8,Math.abs(top-y)),level=near_>0 && r.beside.some(o=>{
            if (x<o.box[0]-o.half-2 || x>o.box[2]+o.half+2 || z<o.box[1]-o.half-2 || z>o.box[3]+o.half+2) return false;
            const p=project(o.points,x,z);
            return p.distance<o.half+1.5 && p.s>.1 && p.s<o.length-.1 && Math.abs(p.dx*q.dx+p.dz*q.dz)>.8;
          })?near_:0;
          // Pavement that comes onto the deck from beside it lies at the deck's height, just out of sight.
          if (level) {sum+=top*level;total+=level;most=Math.max(most,level);}
          cap=Math.min(cap,top-.03-(1-level)*.42*Math.min(room,4.5));
        }
      } else if (!edge.foot && d<wide+EDGE && hit.s>0 && hit.s<edge.length && !(open && back>0)) {
        // Pavement that runs along a deck at nearly its height meets its edge.
        const t=structures.height(edge,x,z),w=(1-smooth(.4,EDGE,d-wide))*(1-smooth(.06,.5,Math.abs(t-y)));
        if (w>0) {sum+=t*w;total+=w;most=Math.max(most,w);}
      }
    }
    if (total) y+=(sum/total-y)*most;
    return Math.min(y,cap);
  };
}

/** The height paint of a street lies at: its deck's; near a joint the deck's too, for the line it ends on may lean either way. */
export function surfaceOf(edge,structures,field) {
  if (!structures?.joints) return null;
  // Where decks share pavement, the one that is drawn.
  if (edge.bridge) return (x,z)=>{
    let drawn=edge;
    for (const o of structures.near(x,z,0)) {
      if (o===edge || (o.rank-drawn.rank || o.half-drawn.half || (drawn.id<o.id?-1:1))<=0) continue;
      const q=project(o.points,x,z);
      if (q.distance<o.half && Math.abs(structures.yAt(o,q.s)-structures.height(edge,x,z))<1.3) drawn=o;
    }
    return structures.height(drawn,x,z);
  };
  const near=[];
  for (const n of [edge.a,edge.b]) for (const {edge:o} of n.edges) if (o.bridge) {
    const j=structures.joints.get(o)?.[o.a===n?'a':'b'];
    if (j && !j.blunt) near.push(j);
  }
  if (!near.length) return null;
  return (x,z)=>{
    for (const j of near) if (Math.hypot(x-j.x,z-j.z)<reachOf(j.edge)*1.6+6 && past(j,x,z)>-1.5 && project(j.edge.points,x,z).distance<reachOf(j.edge)+.3) return structures.height(j.edge,x,z);
    return field.base(x,z);
  };
}
