// Where a crosswalk lands, as a piece (MUTCD 3C; PROWAG R304-R305; AASHTO 4.17.3): the crosswalk, its curb ramps and the walks meet.
// At each end of a crossing, where its line leaves the pavement (past a corner's flare as the paint is), a landing as wide as the crosswalk
// stands behind the kerb. Landings that face each other across one refuge or corner, with no pavement between, are joined: a passage
// through the refuge, cut at grade, or the corner's own walk. A landing with no walk under it is joined to the nearest walk or path.
import {pointAt,project} from '../../core/line.js';
import {extent,inside} from '../../data/geography.js';
import {Outline} from '../ground/drives/apron.js';
import {cornerLanding,turnLanding} from './turn-landing.js';
import {openBars} from './read-crossing.js';
import * as clip from '../ground/clip.js';

const WIDTH=3.05,PAD=1.5,PAIR=26,REACH=14,BEYOND=9;

/** The across-the-street frame of a crossing line (crossings.js crossingLines): P(r) on its middle, r metres to the right of the street. */
const frameOf=c=>{const k=c.k ?? 0,nx=-c.dz+c.dx*k,nz=c.dx+c.dz*k;return [r=>[c.x+nx*r,c.z+nz*r],Math.hypot(nx,nz),nx,nz];};

// Where opposing carriageways meet the same junction, a crossing over an open
// median mouth has one pair of ramps and a single stripe pattern. Keep separate
// crossings wherever the centre actually contains a kerb or a refuge.
function joinCarriageways(lines,outline,imagery) {
  const used=new Set(),out=[];
  for (const a of lines) {
    if (used.has(a)) continue;
    let line=a;
    if (a.arm && a.edge.oneway && !a.edge.link && !a.edge.bridge) for (const b of lines) {
      if (!b.arm || b.cluster!==a.cluster || used.has(b) || a.arm.out===b.arm.out || !b.edge.oneway || b.edge.link || b.edge.bridge ||
          a.edge===b.edge || a.dx*b.dx+a.dz*b.dz<.9) continue;
      // Unequal lane counts can put one stop line on a flared turn bay. Do
      // not replace those independently fitted bearings with their bisector.
      if (a.edge.lanes?.[0]!==b.edge.lanes?.[0]) continue;
      const vx=a.dx+b.dx,vz=a.dz+b.dz,L=Math.hypot(vx,vz),dx=vx/L,dz=vz/L;
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      const r=(b.z-a.z)*dx-(b.x-a.x)*dz,d=Math.abs(r);
      if (d<3 || d>4+a.edge.half+b.edge.half || Math.abs((b.x-a.x)*dx+(b.z-a.z)*dz)>WIDTH/2) continue;
      // Both arms must already describe the same crossing, including its bearing.
      if ([a,b].some(c=>Math.abs((x-c.x)*c.dx+(z-c.z)*c.dz-(c.k ?? 0)*((z-c.z)*c.dx-(x-c.x)*c.dz))>.25)) continue;
      const A=[a.x,a.z],B=[b.x,b.z];
      if (outline.enter(A,B) || outline.enter(B,A)) continue;
      const [l,h]=r>0?[a,b]:[b,a],arms=[l.arm,h.arm];
      // The nearest end of the inbound stop bar limits the width of the band.
      const arm=arms.find(q=>!q.out);
      let width=2.75;
      if (arm.bar!=null) {
        const c=arm===a.arm?a:b,p=pointAt(arm.edge.points,arm.edge.length-arm.bar);
        const slope=(arm.k ?? 0)*(dx*c.dx+dz*c.dz)+dz*c.dx-dx*c.dz;
        const room=(p.x-x)*dx+(p.z-z)*dz-Math.abs(slope)*arm.edge.half-1.22;
        if (room<1) continue;
        width=Math.min(width,2*room);
      }
      line={x,z,dx,dz,k:0,left:d/2+l.left,right:d/2+h.right,edge:a.edge,arms,width};
      // Survey before local island kerbs trim the span differently on adjacent tiles.
      const at=(f,r)=>[x+dx*f-dz*r,z+dz*f+dx*r];
      const read=openBars(imagery,at,-line.left+.4,line.right-.4);
      if (read) {line.pitch=read.pitch;line.width=Math.min(width,read.width);}
      used.add(b);
      break;
    }
    used.add(a);
    out.push(line);
  }
  return out;
}

/**
 * lines: crossing lines; pavement: the streets' region (islands already cut out); islands: the tile's street islands; walks: the walk
 * plan's lines. Where imagery supports an attached trail, update its points in the plan before ground surfaces are cut.
 * -> {landings:[{x,z,ux,uz,line}], walks:[region], islands (with passages cut through), cuts:[region]}
 */
export function planLandings(lines,pavement,islands,walks,imagery) {
  if (!lines.length || !pavement.length) return {landings:[],walks:[],islands,cuts:[]};
  // Overlapping pavement pieces can leave hairline holes. A crack is not a receiving kerb.
  const outline=new Outline(clip.dropSmall(pavement,.1)),landings=[];
  lines=joinCarriageways(lines,outline,imagery);
  for (const c of lines) {
    if (c.edge?.bridge) continue;
    const [P,nl,nx,nz]=frameOf(c);
    for (const side of [-1,1]) {
      const r0=side>0?c.right:-c.left;
      // Coming back from beyond the kerb, the last place the line comes onto the pavement before its end: the crosswalk's end, past any
      // flare (not the far side of a refuge or of another carriageway beyond it).
      const exit=(from,to)=>{
        let hit=null;
        for (let n=0;n<6;n++) {
          const h=outline.enter(from,to);
          if (!h) break;
          hit=h;
          from=[h.x+(to[0]-h.x)*.02,h.z+(to[1]-h.z)*.02];
        }
        return hit;
      };
      // An island can take part of a one-way road's nominal shoulder. Cast
      // into the lane so we cannot jump across a refuge to the far side of a slip.
      const to=P(c.arms?0:c.edge?.oneway?r0*.5:r0-side*.5/nl);
      let hit=exit(P(r0+side*BEYOND/nl),to),ux=nx/nl*side,uz=nz/nl*side;
      // At a flare the crossing axis can run down the next carriageway. Fan to a
      // receiving walk within the corner instead. An internal joint between two
      // continuous pavement sections has no kerb and needs no landing.
      if (!hit) {
        const [x,z]=P(r0);
        let best=REACH;
        for (const w of walks) {
          if (w.crossing) continue;
          const q=project(w.points,x,z);
          if (!q || q.distance>=best || (q.x-x)*ux+(q.z-z)*uz<.5) continue;
          const h=exit([q.x,q.z],to);
          if (h) {best=q.distance;hit=h;}
        }
        if (!hit) continue;
        const d=Math.hypot(hit.x-to[0],hit.z-to[1]);
        if (d>.1) {ux=(hit.x-to[0])/d;uz=(hit.z-to[1])/d;}
      }
      const {x,z}=hit;
      // The outer kerb can lie inside the nominal shoulder at a corner island.
      if (c.arms) {
        const name=side>0?'right':'left';
        c[name]=Math.abs((z-c.z)*c.dx-(x-c.x)*c.dz);
        // A corner can flare well past the travelled width. Record the
        // local kerb separately so an extra bar never rephases the run.
        if (c.span && c[name]>c.span[name]) {
          c.span.flare??={};
          c.span.flare[name]=Math.min(c[name],c.span[name]+4);
        }
      }
      landings.push({x,z,ux,uz,line:c,hit});
    }
  }
  const pads=[],links=[],paired=new Set(),corners=new Set();
  const onIsland=l=>islands.some(i=>inside(l.x+l.ux*.4,l.z+l.uz*.4,i.outer));
  // Pairs: landings of two crossings facing one another (a refuge between two crosswalks, a corner between two) with no pavement between.
  for (let i=0;i<landings.length;i++) for (let j=i+1;j<landings.length;j++) {
    const a=landings[i],b=landings[j];
    if (a.line===b.line) continue;
    const d=Math.hypot(b.x-a.x,b.z-a.z);
    if (d>PAIR || d<.5) continue;
    const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d;
    if (dx*a.ux+dz*a.uz<.1 || dx*b.ux+dz*b.uz>-.1) continue;
    const A=[a.x+a.ux*.6,a.z+a.uz*.6],B=[b.x+b.ux*.6,b.z+b.uz*.6];
    if (outline.enter(A,B) || outline.enter(B,A)) continue;
    const corner=d<10 && !onIsland(a) && !onIsland(b) &&
      (cornerLanding(a,b,walks,outline,WIDTH) || cornerLanding(b,a,walks,outline,WIDTH));
    if (corner) {
      pads.push(corner);
      corners.add(a);corners.add(b);
    } else links.push(clip.corridor([A,B],WIDTH/2-.25,{cap:'round'}));
    paired.add(a);paired.add(b);
  }
  // Connect to the nearest reachable walk. A nearer line across a slip lane cannot receive this landing.
  for (const l of landings) {
    if (corners.has(l)) continue;
    const slip=l.line.edge?.link && !onIsland(l);
    const turn=slip && turnLanding(l,walks,outline,WIDTH,imagery);
    if (turn) {pads.push(turn);continue;}
    const E=[l.x+l.ux*PAD,l.z+l.uz*PAD];
    let best=null;
    for (const w of walks) {
      if (w.crossing || w.points.length<2) continue;
      const q=project(w.points,...E);
      if (!q || q.distance>REACH || (q.x-l.x)*l.ux+(q.z-l.z)*l.uz<-1) continue;
      if ((!best || q.distance<best.q.distance) && !outline.enter(E,[q.x,q.z])) best={q,w};
    }
    // A mapped crossing already supplies its own end. Without a receiving
    // path or a second crossing, don't add an isolated slab on the lawn.
    if (slip && !best && !paired.has(l) && !walks.some(w=>w.crossing && project(w.points,l.x,l.z)?.distance<w.half+1.2)) continue;
    pads.push(clip.corridor([[l.x-l.ux*.3,l.z-l.uz*.3],E],WIDTH/2));
    // If a ramp almost meets a parallel walk, close the thin wedge
    // across its full throat. Require continuous walk beyond both sides
    // and no intervening kerb, preserving real verges and path ends.
    if (best && Math.abs(best.q.distance-best.w.half)<.4 &&
        Math.abs(best.q.dx*l.ux+best.q.dz*l.uz)<.3) {
      const {w}=best,h=WIDTH/2;
      const lip=[-h,h].map(d=>[E[0]-d*l.uz,E[1]+d*l.ux]);
      const join=lip.map(p=>project(w.points,...p));
      if (join.every((v,i)=>v.distance<w.half+.55 && !outline.enter(lip[i],[v.x,v.z])) &&
          Math.abs(join[0].s-join[1].s)>WIDTH-.35) {
        links.push(clip.polygonRegion([{outer:[...lip,...join.reverse().map(v=>[v.x,v.z])]}]));
        continue;
      }
    }
    if (!best || best.q.distance<best.w.half) continue;
    const Q=[best.q.x,best.q.z];
    links.push(clip.corridor([E,Q],.9,{cap:'round'}));
  }
  const walk=links.length || pads.length?clip.union(...pads,...links):[];
  // A single crossing can span an entire refuge. Its interior is part of the passage too,
  // even when there are no separate approach arms ending on the island.
  const passages=lines.filter(c=>!c.edge?.bridge).map(c=>{
    const [P]=frameOf(c);
    return clip.corridor([P(-c.left),P(c.right)],WIDTH/2-.25);
  });
  const route=clip.union(walk,...passages);
  // A refuge the landings' passage runs through is cut at grade: what is left either side stays the island it was.
  const out=[],cuts=[];
  for (const island of islands) {
    if (island.paint || island.form==='roundabout' || !route.length) {out.push(island);continue;}
    const region=clip.polygonRegion([island]),cut=clip.intersect(region,route);
    if (!cut.length || clip.areaOf(cut)<1) {out.push(island);continue;}
    cuts.push(cut);
    for (const p of clip.toPolygons(clip.subtract(region,cut))) {
      // A small wedge between adjacent cut-throughs belongs to their shared floor.
      if (clip.areaOf([p.outer])<1.5 || !clip.offset([p.outer],-.65).length) {
        cuts.push([p.outer,...p.holes]);
        continue;
      }
      const outer=clip.fromRing(p.outer),box=extent(outer);
      out.push({...island,outer,box,x:(box[0]+box[2])/2,z:(box[1]+box[3])/2,holes:p.holes.map(clip.fromRing)});
    }
  }
  // The shared corner fits the crossing axes. The ramp itself faces
  // the local kerb on a return, so its full throat reaches the walk.
  for (const l of landings) {
    const [tx,tz]=outline.along(l.x,l.z,l.hit.tx,l.hit.tz,1.2);
    if (l.ux*tz-l.uz*tx<.94) {l.ux=tz;l.uz=-tx;}
    delete l.hit;
  }
  return {landings,walks:walk.length?[walk,...cuts]:cuts,islands:out,cuts};
}
