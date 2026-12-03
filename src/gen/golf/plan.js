// Plan: golf courses. Mown surfaces with their own cut and direction, bunkers with lips, tees as boxes, greens with a collar,
// flag and cup, and what stands round them.
import {hashPoint,rng} from '../../core/rng.js';
import {areaOf,centroid,depthInside,grow,insideShape,lineDistance,rectFrame,ringDistance,yawX,yawZ} from '../recreation/geometry.js';
import {soften} from './outline.js';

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

  for (const p of obs.bunkers) if (near(p)) {
    const outer=soften(p.outer,p.seen?1:2);
    out.push(base('golf',p.id,{part:'bunker',regions:[{kind:'sandtrap',outer,holes:[],finish:'bunker'}],lips:[outer],pads:[{outline:{outer,holes:[]},lift:-.42,maxSlope:.1,ease:2.2}],rakes:true,
      pieces:areaOf(p)>35?[rake(outer)]:[]}));
  }
  for (const p of obs.greens) if (near(p)) out.push(green(p));
  for (const p of obs.tees) if (near(p)) out.push(...tee(p));
  for (const p of obs.fairways) if (near(p)) {
    const outer=soften(p.outer,p.seen?0:2,-.2),shape={outer,holes:(p.holes ?? []).map(h=>soften(h,1))},f=rectFrame(outer);
    const r=base('golf',p.id,{part:'fairway',regions:[{kind:'green',...shape,finish:`fairway@${p.seen?45:along(f)}`}]});
    // A fairway read from the picture is cut off where a tile stops looking, so its stripes may not follow its outline.
    for (const s of grow({outer,holes:[]},1.5)) r.regions.push({kind:'green',...s,finish:'semi'});
    out.push(r);
  }
  for (const p of obs.tracks) if (near(p)) out.push(base('golf',p.id,{part:'track',regions:[{kind:'court',outer:p.outer,holes:p.holes,finish:'cartpath'}]}));
  for (const p of obs.ranges) if (near(p)) out.push(range(p));
  out.push(clubCarts());
  return out.filter(Boolean);

  function rake(outer) {
    const random=rng(hashPoint(outer[0][0],outer[0][1],3)),i=Math.floor(random()*outer.length),a=outer[i],b=outer[(i+1)%outer.length],l=far(a,b) || 1,[cx,cz]=centroid(outer);
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,d=Math.hypot(x-cx,z-cz) || 1;
    return {kind:'golf.rake',x:x+(x-cx)/d*.55,z:z+(z-cz)/d*.55,yaw:yawX((b[0]-a[0])/l,(b[1]-a[1])/l),r:0};
  }
  /** Collar, close-mown surface, one hole. */
  function green(p) {
    const outer=soften(p.outer,p.seen?0:2),shape={outer,holes:[]},random=rng(hashPoint(...centroid(outer),31)),f=rectFrame(outer);
    const r=base('golf',p.id,{part:'green',pads:[{outline:shape,lift:.05,maxSlope:.035,ease:5}],regions:[{kind:'green',...shape,finish:`green@${along(f)}`}]});
    for (const s of grow(shape,1.1)) r.regions.push({kind:'green',...s,finish:`collar@${along(f)}`});
    const practice=/practice|putting/i.test(p.name ?? '') || areaOf(shape)>1400 && obs.fairways.every(q=>ringDistance(f.x,f.z,q.outer)>60),holes=practice?Math.min(6,3+Math.floor(areaOf(shape)/300)):1,placed=[];
    for (let k=0;k<60 && placed.length<holes;k++) {
      const [x,z]=f.at((random()*2-1)*f.hu*.6,(random()*2-1)*f.hv*.6);
      if (depthInside(x,z,shape)<Math.min(3.2,f.hv*.5) || placed.some(q=>far(q,[x,z])<4)) continue;
      placed.push([x,z]);
      r.pieces.push({kind:practice?'golf.puttFlag':'sport.flag',x,z,yaw:random()*6.28,variant:COLOURS[Math.floor(random()*3)],r:0});
      r.paint.push({shape:Array.from({length:14},(_,q)=>[x+Math.cos(q/14*6.283)*.054,z+Math.sin(q/14*6.283)*.054]),color:'hole'});
    }
    if (!practice && !p.seen) {
      // Yardage posts stand at the edge of the fairway that leads here.
      const fair=obs.fairways.filter(q=>ringDistance(f.x,f.z,q.outer)<45 || insideShape(f.x,f.z,q))[0];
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
    const outer=p.outer.length<8?soften(p.outer,2,.2):p.outer,shape={outer,holes:[]},f=rectFrame(outer),random=rng(hashPoint(f.x,f.z,37)),list=[];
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
  /** A mat row at the club end, target greens and distance boards. */
  function range(p) {
    const f0=rectFrame(p.outer),shape={outer:p.outer,holes:p.holes ?? []},random=rng(hashPoint(f0.x,f0.z,43));
    if (f0.hu<40) return null;
    const r=base('golf',p.id,{part:'range',regions:[{kind:'green',...shape,finish:`fairway@${along(f0)}`}]});
    // Balls are hit away from whichever end has a lot or a clubhouse behind it.
    const near=u=>{const [x,z]=f0.at(u*(f0.hu+14),0);return solid.filter(q=>(q.area ?? 100)>60).reduce((d,q)=>Math.min(d,ringDistance(x,z,q.outer)),999);};
    const f=near(1)<near(-1)?f0.turn(2):f0,bays=Math.min(34,Math.floor((f.hv*2-4)/3)),u0=-f.hu+3.4;
    for (let k=0;k<bays;k++) {
      const v=(k-(bays-1)/2)*3,[x,z]=f.at(u0,v);
      if (depthInside(x,z,shape)<.6) continue;
      r.regions.unshift({kind:'court',outer:f.rect(u0-.75,v-.75,u0+.75,v+.75),holes:[],finish:'turf-green'});
      if (k%2===0) {const [a,b]=f.at(u0-.9,v+1.5);r.pieces.push({kind:'golf.bagStand',x:a,z:b,yaw:yawZ(f.ux,f.uz),r:.15,h:.9});}
    }
    const line=f.rect(u0-2.2,-bays*1.5-1,u0+1.6,bays*1.5+1);
    r.regions.splice(r.regions.length-1,0,{kind:'court',outer:line,holes:[],finish:'concrete'});
    for (const yards of [50,75,100,125,150,175,200,250]) {
      const u=u0+yards*YARD;
      if (u>f.hu-10) break;
      const v=(random()*2-1)*f.hv*.55,[x,z]=f.at(u,v);
      if (depthInside(x,z,shape)<9) continue;
      if (yards%50===0) {
        const ring=Array.from({length:22},(_,k)=>{const a=k/22*Math.PI*2;return [x+Math.cos(a)*(6+Math.cos(a*2+random()*.1)*.8),z+Math.sin(a)*5.2];});
        r.regions.unshift({kind:'green',outer:ring,holes:[],finish:'green@0'});
        r.pieces.push({kind:'sport.flag',x,z,yaw:random()*6,variant:COLOURS[(yards/50)%3],r:0});
      }
      const [a,b]=f.at(u,v+(v>0?-9:9));
      r.pieces.push({kind:`golf.yardBoard${yards}`,x:a,z:b,yaw:yawZ(-f.ux,-f.uz),box:[.6,.1],h:1.4});
    }
    return r;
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
