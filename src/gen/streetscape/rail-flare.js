import {pointAt,project} from '../../core/line.js';
import {laneOffsets} from '../roads/offsets.js';

const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// Fit a single planted wedge beyond the flush portion of a left pocket.
// The fixed carriageway supplies the datum. Read the colour inside the
// nose and the continuous light rim facing the opening lane, allowing for
// gaps in the rim under trees. Unrelated bright pavement is insufficient.
export function flareProfile(at,photo,width) {
  const rgb=[];
  let first,near,far,widens=false;
  for (let s=2;s<=21;s+=.5) {
    let lo=Infinity,hi=-Infinity,n=0;
    for (let u=.5;u<width-.5;u+=.25) {
      const c=photo.color(...at(s,u),rgb);
      if (!c || c[0]-c[1]<14 || c[0]-c[2]<18) continue;
      n++;lo=Math.min(lo,u);hi=u;
    }
    if (n<5 || hi-lo>n*.3) continue;
    if (!first) {first=s;near=lo;far=hi;}
    if (s-first>=3 && s-first<=6 && Math.abs(lo-near)<1 && hi-far>=.5) {widens=true;break;}
    if (s-first>6) return;
  }
  if (!widens || first<6 || first>16 || near<1 || far-near>2.6) return;
  const light=(s,u,rim=false)=>{
    const c=photo.color(...at(s,u),rgb);
    if (rim && c && c[0]-c[1]>=14 && c[0]-c[2]>=18) return -Infinity;
    return c?(c[0]+2*c[1]+c[2])/4:NaN;
  };
  const left=near-.5,right=far+.5;
  let best;
  for (let length=15;length<=30;length++) {
    let hits=0,score=0;
    for (let k=0;k<20;k++) {
      const s=first+k,u=right+(width-right)*Math.min(1,k/length);
      const rim=Math.max(light(s,u-.25,true),light(s,u,true),light(s,u+.25,true));
      const contrast=rim-light(s,u+1.35);
      if (contrast>16) {hits++;score+=Math.min(55,contrast);}
    }
    if (hits>=12 && (!best || score>best.score)) best={left,right,first,length,score};
  }
  return best;
}

// Only continue across a survey split when the through road is unique.
function next(e,out) {
  const options=e[out?'b':'a'].edges.filter(q=>q.out===out && q.edge.oneway &&
    q.edge.name===e.name && q.edge.cls===e.cls && !q.edge.bridge && !q.edge.tunnel);
  if (options.length===1) return options[0].edge;
}

// Score the diagonal strokes separately from the two longitudinal
// lines. Require an upstream repeat before extending the painted wedge.
export function flareBars(at,photo,width,reach) {
  const rgb=[],hits=[];
  const light=s=>{
    let sum=0;
    for (let i=0;i<10;i++) {
      const u=(.38+.046*i)*width,c=photo.color(...at(s-.7*(u-.38*width),u),rgb);
      if (!c) return NaN;
      sum+=(c[0]*2+c[1])/3;
    }
    return sum/10;
  };
  for (let s=-Math.min(reach-5,20);s<=3;s+=.25) {
    const contrast=light(s)-Math.max(light(s-1),light(s+1));
    if (contrast>8) hits.push({s,contrast});
  }
  let best;
  for (const a of hits) for (const b of hits) {
    if (b.s-a.s<8 || b.s-a.s>15 || Math.abs(b.s)>3 || Math.max(a.contrast,b.contrast)<14) continue;
    const score=a.contrast+b.contrast;
    if (!best || best.score<score) best={a,b,score};
  }
  return best?[best.a.s,best.b.s]:[];
}

export function railFlare(bay,crossings,photo) {
  const twin=bay.pocketTwin;
  if (!twin || !photo?.color || !bay.medianOwnsYellow || !bay.name || !twin.oneway ||
      !bay.turns?.forward?.[0]?.includes('left') || bay.length<12 || twin.medianOwnsYellow) return;
  const feed=next(bay,false);
  if (!feed?.taperB || feed.length<16 || feed.length>32 || feed.lanes[0]+1!==bay.lanes[0]) return;
  const before=next(feed,false);
  if (!before || before.lanes[0]!==feed.lanes[0] || Math.abs(before.half-feed.half)>.25 ||
      before.length+feed.length<48) return;
  const chain=[twin];
  while (chain.length<5 && !crossings.some(c=>c.edge===chain.at(-1))) {
    const e=next(chain.at(-1),true);
    if (!e || e.lanes[0]!==twin.lanes[0] || Math.abs(e.half-twin.half)>.25) return;
    chain.push(e);
  }
  const rail=crossings.find(c=>c.edge===chain.at(-1) && c.at.some(q=>q.track.kind==='light_rail'));
  if (!rail) return;
  // The graph node may be snapped to the wider branch. Measure the
  // actual carriageway, whose through lanes stay on their own axis.
  const p=project(twin.points,...feed.points.at(-1));
  if (!p || p.s<10 || p.s>twin.length-3 || p.side!==-1) return;
  const {dx,dz}=p,width=p.distance-twin.half-feed.half;
  const at=(s,u)=>[p.x+dx*s+dz*(u+twin.half),p.z+dz*s-dx*(u+twin.half)];
  const along=([x,z])=>(x-p.x)*dx+(z-p.z)*dz;
  const track=Math.min(...rail.at.map(q=>along([q.x,q.z])));
  if (width<7 || width>11 || track<50 || track>100) return;
  const axis=chain.flatMap(e=>e.points),opposite=[...before.points,...feed.points.slice(1)];
  for (let s=0;s<=46;s+=2) {
    const [x,z]=at(s,0),a=project(axis,x,z),b=project(opposite,x,z);
    if (!a || !b || a.dx*dx+a.dz*dz<.995 || b.dx*dx+b.dz*dz>-.995 ||
        Math.abs(a.distance-twin.half)>.25 || Math.abs(b.distance-feed.half-width)>.85) return;
  }
  // A road crossing the middle rules out the uninterrupted bed. Side
  // streets and drives ending on the outsides are allowed.
  for (const e of [...chain,before,feed]) for (const node of [e.a,e.b]) {
    if (along([node.x,node.z])<0 || along([node.x,node.z])>46) continue;
    for (const q of node.edges) {
      if (q.edge===feed || q.edge===bay || q.edge===before || chain.includes(q.edge)) continue;
      if (q.edge.bridge || q.edge.tunnel) continue;
      const side=([x,z])=>(x-p.x)*dz-(z-p.z)*dx-twin.half;
      const u=side([node.x,node.z]),v=side(q.edge.points.at(q.out?1:-2));
      if (Math.max(u,v)>0 && Math.min(u,v)<width) return;
    }
  }
  const profile=flareProfile(at,photo,width);
  if (!profile) return;
  const {first,left,right,length}=profile,r=(right-left)/2,mid=(left+right)/2;
  if (r<.8 || right>width-1.5) return;
  const outer=[],back=[];
  for (let i=0;i<=16;i++) {
    const a=i*Math.PI/16;
    outer.push(at(first-r*Math.sin(a),mid-r*Math.cos(a)));
  }
  const end=first+length;
  for (let i=1;i<=length+4;i++) {
    const s=first+i,t=i/length;
    const [x,z]=at(s,0),a=project(axis,x,z),b=project(opposite,x,z);
    const l=left*(1-ease((t-.35)/.65)),h=right+(b.distance-before.half-right)*ease(t);
    outer.push(at(s,h));
    back.push(at(s,l+twin.half-a.distance));
  }
  outer.push(...back.reverse());
  // Share the same near boundary as the entering lane, then fan out
  // alongside the tapered curb. No diagonal back through the warning.
  const offsets=laneOffsets(bay),u0=offsets.forward[0]-offsets.width/2+.35;
  const start=pointAt(bay.points,0),u=(start.x-start.dz*u0-p.x)*dz-(start.z+start.dx*u0-p.z)*dx-twin.half;
  if (u<right+.2 || u>width-.6) return;
  const line=[],bars=[],stripes=flareBars(at,photo,u,Math.min(bay.length,p.s));
  const slash=s=>[at(s+.7*(.38*u+.35),-.35),at(s-.7*.62*u,u)];
  if (stripes.length) {
    line.push(slash(stripes[0])[1]);
    bars.push(...stripes.map(slash));
  } else line.push(at(-5,-.35));
  const target=pointAt(before.points,before.length);
  const offset=before.half-.35;
  const tip=[target.x+target.dz*offset,target.z-target.dx*offset];
  const tipU=(tip[0]-p.x)*dz-(tip[1]-p.z)*dx-twin.half;
  for (let i=0;i<=32;i++) line.push(at(along(tip)*i/32,u+(tipU-u)*ease(i/32)));
  return {outer,fill:'gravel',feed,before,paint:{lines:[line],bars},
    pavement:{outer:[at(1,-.75),at(1,width+1),at(end,width+1),at(end,-.75)]}};
}
