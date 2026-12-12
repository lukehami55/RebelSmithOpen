// Plan: golf courses. Mown surfaces with their own cut and direction, bunkers with lips, tees as boxes, greens with a collar,
// flag and cup, and what stands round them.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {areaOf,centroid,cut,depthInside,grow,insideShape,lineDistance,rectFrame,ringDistance,shapes,yawX,yawZ} from '../recreation/geometry.js';
import {fairwayFinish,turfOutline} from './mowing.js';
import {courseBanks} from './banks.js';
import {soften} from './outline.js';
import {overlaps} from '../../data/geography.js';
import {corridor} from '../ground/clip.js';
import {halfOf} from '../streetscape/walks.js';
import {rangeOf} from '../ranges/plan.js';

const YARD=.9144,COLOURS=[0,5,3,4];
const base=(kind,id,o={})=>({kind,id:String(id),sport:'golf',regions:[],paint:[],pieces:[],fences:[],...o});
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Mowing runs along the long axis, in steps of fifteen degrees. */
const along=f=>{const d=((Math.round(Math.atan2(f.uz,f.ux)*180/Math.PI/15)*15)%180+180)%180;return d;};
const box=(p,m)=>p.box.map((v,i)=>i<2?v-m:v+m);
const inBox=(b,x,z)=>x>b[0] && x<b[2] && z>b[1] && z<b[3];

export function planGolf(obs,tile) {
  if (!obs) return [];
  const out=[],v=tile.vectors,reach=tile.padded.map((q,i)=>i<2?q-30:q+30),near=p=>p.box[0]<reach[2] && p.box[2]>reach[0] && p.box[1]<reach[3] && p.box[3]>reach[1];
  const solid=[...v.nearBuildings,...v.parking,...v.water];
  const free=(x,z,m=1)=>!solid.some(p=>inBox(box(p,m),x,z) && (insideShape(x,z,{outer:p.outer,holes:p.holes ?? []}) || ringDistance(x,z,p.outer)<m)) &&
    !v.roads.some(w=>!w.bridge && inBox(box(w,4),x,z) && lineDistance(x,z,w.points)<3.2+m) && !v.paths.some(w=>!w.bridge && inBox(box(w,3),x,z) && lineDistance(x,z,w.points)<1.4+m);
  const mown=[...obs.fairways,...obs.greens,...obs.tees,...obs.bunkers];
  const clearOf=(x,z,m)=>free(x,z,m) && !obs.bunkers.some(p=>inBox(box(p,m),x,z) && ringDistance(x,z,p.outer)<m);
  const banks=courseBanks(tile,obs);
  function leaveBanks(r,p) {
    const edges=banks.filter(b=>overlaps(b.box,p.box,4)).map(b=>b.shape);
    if (!edges.length) return r;
    const trim=g=>cut(g,...edges).filter(q=>areaOf(q)>.4);
    r.regions=r.regions.flatMap(g=>trim(g).map(q=>({...g,...q})));
    if (r.pads) r.pads=r.pads.flatMap(pad=>trim(pad.outline).map(outline=>({...pad,outline})));
    return r;
  }

  for (const p of obs.bunkers) if (near(p)) {
    const outer=soften(p.outer,p.seen?1:2);
    out.push(base('golf',p.id,{part:'bunker',regions:[{kind:'sandtrap',outer,holes:[],finish:'bunker'}],lips:[outer],pads:[{outline:{outer,holes:[]},lift:-.42,maxSlope:.1,ease:2.2}],rakes:true,
      pieces:areaOf(p)>35?[rake(outer)]:[]}));
  }
  for (const p of obs.greens) if (near(p)) out.push(leaveBanks(green(p),p));
  for (const p of obs.tees) if (near(p)) out.push(...tee(p));
  for (const p of obs.fairways) if (near(p)) {
    const outer=turfOutline(p,tile.imagery,false,tile.rawHeight),shape={outer,holes:p.holes ?? []};
    const r=base('golf',p.id,{part:'fairway',regions:[{kind:'green',...shape,finish:p.seen?'fairway@45':fairwayFinish(outer)}]});
    // A fairway read from the picture is cut off where a tile stops looking, so its stripes may not follow its outline.
    for (const s of grow(shape,1.5)) r.regions.push({kind:'green',...s,finish:'golf-rough'});
    // Recreation surfaces otherwise mask the walks cut by the ground kit.
    // A surveyed cart path crossing the approach keeps its mapped width.
    const paths=v.paths.filter(w=>!w.bridge && overlaps(w.box,p.box,5));
    if (paths.length) {
      const gaps=paths.flatMap(w=>shapes(corridor(w.points,halfOf(w),{cap:'round'})));
      if (gaps.length) r.regions=r.regions.flatMap(g=>cut(g,...gaps).map(q=>({...g,...q})));
    }
    out.push(leaveBanks(r,p));
  }
  for (const {rough,box} of banks) if (rough.length) {
    const gaps=v.paths.filter(w=>!w.bridge && overlaps(w.box,box,5)).flatMap(w=>shapes(corridor(w.points,halfOf(w),{cap:'round'})));
    const regions=rough.flatMap(s=>gaps.length?cut(s,...gaps):[s]).map(s=>({kind:'green',...s,finish:'golf-bank'}));
    out.push(base('golf','bank '+box.join(','),{part:'bank',regions}));
  }
  for (const p of obs.tracks) if (near(p)) out.push(base('golf',p.id,{part:'track',regions:[{kind:'court',outer:p.outer,holes:p.holes,finish:'cartpath'}]}));
  // Driving ranges are the ranges kit's (gen/ranges), which reads the map's own; one handed in here is planned by it too.
  for (const p of obs.ranges) if (near(p) && !(v.golf ?? []).some(q=>q.id===p.id)) out.push(rangeOf(p,tile));
  out.push(clubCarts());
  return out.filter(Boolean);

  function rake(outer) {
    const random=rng(hashPoint(...fixedOf(outer[0][0],outer[0][1],tile.origin),3)),i=Math.floor(random()*outer.length),a=outer[i],b=outer[(i+1)%outer.length],l=far(a,b) || 1,[cx,cz]=centroid(outer);
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,d=Math.hypot(x-cx,z-cz) || 1;
    return {kind:'golf.rake',x:x+(x-cx)/d*.55,z:z+(z-cz)/d*.55,yaw:yawX((b[0]-a[0])/l,(b[1]-a[1])/l),r:0};
  }
  /** Collar, close-mown surface, one hole. */
  function green(p) {
    const outer=turfOutline(p,tile.imagery,true,tile.rawHeight),shape={outer,holes:p.holes ?? []},random=rng(hashPoint(...fixedOf(...centroid(outer),tile.origin),31)),f=rectFrame(outer);
    // Prefer a shared hole number, then the nearest approach reaching the green.
    const approach=obs.fairways.filter(q=>areaOf(q)>250 && (!q.ref || !p.ref || q.ref===p.ref))
      .map(q=>({q,d:insideShape(f.x,f.z,q)?0:ringDistance(f.x,f.z,q.outer)}))
      .filter(o=>o.d<45).sort((a,b)=>(p.ref?Number(!!b.q.ref)-Number(!!a.q.ref):0) || a.d-b.d || areaOf(b.q)-areaOf(a.q))[0]?.q;
    const direction=approach?along(rectFrame(approach.outer)):along(f);
    const r=base('golf',p.id,{part:'green',pads:[{outline:shape,lift:.05,maxSlope:.035,ease:5}],regions:[{kind:'green',...shape,finish:`green@${direction}`}]});
    for (const s of grow(shape,1.1)) r.regions.push({kind:'green',...s,finish:`collar@${direction}`});
    const practice=/practice|putting/i.test(p.name ?? '') || areaOf(shape)>1400 && obs.fairways.every(q=>ringDistance(f.x,f.z,q.outer)>60),holes=practice?Math.min(6,3+Math.floor(areaOf(shape)/300)):1,placed=[];
    for (let k=0;k<60 && placed.length<holes;k++) {
      const [x,z]=f.at((random()*2-1)*f.hu*.6,(random()*2-1)*f.hv*.6);
      if (depthInside(x,z,shape)<Math.min(3.2,f.hv*.5) || placed.some(q=>far(q,[x,z])<4) ||
          banks.some(b=>inBox(box(b,1),x,z) && depthInside(x,z,b.shape)>-1)) continue;
      placed.push([x,z]);
      r.pieces.push({kind:practice?'golf.puttFlag':'sport.flag',x,z,yaw:random()*6.28,variant:COLOURS[Math.floor(random()*3)],r:0});
      r.paint.push({shape:Array.from({length:14},(_,q)=>[x+Math.cos(q/14*6.283)*.054,z+Math.sin(q/14*6.283)*.054]),color:'hole'});
    }
    if (!practice && !p.seen) {
      // Yardage posts stand at the edge of the fairway that leads here.
      const fair=approach;
      if (fair) for (const [yards,variant] of [[100,5],[150,3],[200,0]]) {
        const spot=yardSpot(fair,[f.x,f.z],yards*YARD);
        if (spot && clearOf(...spot,1)) r.pieces.push({kind:'golf.yardPost',x:spot[0],z:spot[1],yaw:0,variant,r:.06,h:1.2});
      }
    }
    return r;
  }
  function yardSpot(fair,c,d) {
    const o=fair.outer;
    let best=null;
    for (let i=0;i<o.length;i++) {
      const a=o[i],b=o[(i+1)%o.length],da=far(a,c)-d,db=far(b,c)-d;
      if (da*db>0 || da===db) continue;
      const t=da/(da-db),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      if (!best || x+z<best[0]+best[1]) best=[x,z];
    }
    return best;
  }
  /** Level boxes a hand above the grass, markers across the line of play. */
  function tee(p) {
    const outer=p.outer.length<8?soften(p.outer,2,.2):p.outer,shape={outer,holes:[]},f=rectFrame(outer),random=rng(hashPoint(...fixedOf(f.x,f.z,tile.origin),37)),list=[];
    if (areaOf(shape)<14) return [];
    const r=base('golf',p.id,{part:'tee',pads:[{outline:shape,lift:.32,maxSlope:.004,ease:2.6}],regions:[{kind:'green',...shape,finish:`tee@${along(f)}`}]});
    // Play goes toward the nearest fairway, or the nearest green on a short hole; otherwise along the box.
    let aim=null,bestD=260;
    for (const q of [...obs.fairways,...obs.greens]) {
      const d=ringDistance(f.x,f.z,q.outer);
      if (d<bestD && !insideShape(f.x,f.z,q) && d>4) {bestD=d;aim=centroid(q.outer);}
    }
    let g=f;
    if (aim) {
      const dx=aim[0]-f.x,dz=aim[1]-f.z;
      let best=-2;
      for (let k=0;k<4;k++) {const q=f.turn(k),c=(q.ux*dx+q.uz*dz)/(Math.hypot(dx,dz) || 1);if (c>best) {best=c;g=q;}}
    }
    const sets=g.hu>11?3:g.hu>6?2:1;
    for (let k=0;k<sets;k++) {
      const u=sets>1?-g.hu*.55+k*g.hu*1.1/(sets-1):g.hu*.1,w=Math.min(2.6,g.hv*.62),variant=[0,3,5][(k+(sets===1?1:0))%3];
      for (const s of [-1,1]) {const [x,z]=g.at(u,s*w);if (depthInside(x,z,shape)>.25) r.pieces.push({kind:'golf.teeMarker',x,z,yaw:yawX(g.ux,g.uz),variant,r:0});}
    }
    // Sign, bench, ball washer and bin on one side; the cart waits by them on some holes.
    const s=random()<.5?-1:1,beside=(u,out)=>g.at(u,s*(g.hv+out));
    const add=(kind,u,o,yaw,extra)=>{const [x,z]=beside(u,o);if (clearOf(x,z,.6) && !mown.some(q=>inBox(q.box,x,z) && insideShape(x,z,q))) r.pieces.push({kind,x,z,yaw,loose:true,...extra});};
    add('golf.teeSign',-g.hu*.6,1.2,yawZ(-g.ux,-g.uz),{box:[.35,.15],h:1.3,variant:9});
    add('golf.ballWasher',-g.hu*.6+1.1,1.1,0,{box:[.15,.15],h:1.1});
    if (random()<.6) add('site.bench',-g.hu*.6-1.9,1.9,yawZ(g.uz*s,-g.ux*s),{variant:9,box:[.9,.3],h:.9});
    if (random()<.5) add('site.bin',-g.hu*.6-3.5,1.7,0,{variant:9,box:[.3,.3],h:.9});
    if (random()<.22) add('golf.cart',0,4.4,yawZ(g.ux,g.uz),{box:[.62,1.2],h:1.8});
    list.push(r);
    return list;
  }
  /** A rank of carts by the clubhouse: the largest building inside a course with a lot beside it. */
  function clubCarts() {
    const r=base('golf',`carts ${tile.key}`,{part:'carts'});
    for (const course of obs.courses) {
      const house=v.nearBuildings.filter(b=>(b.area ?? 0)>350 && inBox(course.box,(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2) && insideShape((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2,course)).sort((a,b)=>b.area-a.area || (a.id<b.id?-1:1))[0];
      if (!house || !v.parking.some(p=>ringDistance((house.box[0]+house.box[2])/2,(house.box[1]+house.box[3])/2,p.outer)<90)) continue;
      const f=rectFrame(house.outer);
      for (const s of [1,-1]) {
        let made=0;
        for (let k=0;k<7;k++) {
          const [x,z]=f.at((k-3)*1.5,s*(f.hv+3.2));
          if (!free(x,z,1.2)) continue;
          r.pieces.push({kind:'golf.cart',x,z,yaw:yawZ(-f.uz*s,f.ux*s),box:[.62,1.2],h:1.8,loose:true});
          made++;
        }
        if (made>2) break;
      }
    }
    return r.pieces.length?r:null;
  }
}
