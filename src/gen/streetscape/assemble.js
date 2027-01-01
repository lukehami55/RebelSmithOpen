import {roadLook} from '../../core/roadlook.js';
import {spaceOf} from '../../world/clearance.js';
import {grow,cut,rectFrame,insideShape,makeFrame,circleRing} from '../recreation/geometry.js';
import {assemble} from '../recreation/assemble.js';
import {lengthOf,pointAt,project,walker} from '../../core/line.js';
import {anchorOf,toAnchor} from '../../core/anchor.js';
import {hashPoint} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {sitesOf} from '../../data/sites.js';
import {neighbours} from '../roads/gores.js';
import {laneOffsets} from '../roads/offsets.js';
import {paintGores} from '../roads/gore-paint.js';
import {Paint,WHITE,YELLOW} from '../roads/markings.js';
import {cycleTracks,paintTracks} from './cycle-tracks.js';
import {schoolLegend,paintSeparators} from './paint.js';
import {railSeparators} from './separators.js';
import {reliefMesh} from './relief.js';
import {islandHeight} from './islands.js';
import {shadePieces,standPieces} from './forms.js';
import {mergePackets} from '../ground/mesh.js';
import {polygonRegion,intersect,fromRing} from '../ground/clip.js';
import {createGrid,fillRegion} from '../ground/raster.js';
import {stripJoints} from './kerb-strip.js';
import {lightness} from '../recreation/palette.js';

export function assembleIsland(i,tile,paint,relief,pieces) {
  const f=rectFrame(i.outer),at=(x,z)=>islandHeight(i,x,z),base=tile.field?.base ?? tile.height;
  const room=tile.regions?.flats?.find(g=>g.kind==='island' && g.finish===i.fill)?.region ?? (tile.regions?[]:null);
  const inner=i.coreRadius?[{outer:circleRing(i.x,i.z,i.coreRadius,48),holes:[]}]:i.apron && !i.paint?grow(i,-i.apron):[];
  const push=(s,finish,radial=false)=>{
    const m=reliefMesh(tile,s,finish,at,1,room,base);
    if (!m) return;
    // The two existing surface coordinates carry a local radius vector
    // for radial concrete joints, continuous even across tile boundaries.
    if (radial) for (let j=0,k=0;j<m.position.length;j+=3,k+=2) {
      m.uv[k]=128+(m.position[j]-i.x)/i.coreRadius;
      m.uv[k+1]=(m.position[j+2]-i.z)/i.coreRadius;
    }
    relief.push(m);
  };
  // Only a roundabout's island is a piece of its own; any other is ground at kerb height (ground/regions.js).
  if (!i.paint && i.form==='roundabout') {
    for (const s of inner.length?inner:[i]) push(s,i.fill);
    if (inner.length) for (const s of cut(i,...inner)) push(s,i.apronFinish ?? 'pavers',i.coreRadius && i.apronFinish==='concrete');
  }
  if (i.paint) {
    const region=polygonRegion([i]);
    for (let u=-f.hu-f.hv;u<f.hu+f.hv;u+=i.pitch) {
      const stripe={outer:[[u-f.hv,-f.hv],[u-f.hv+.26,-f.hv],[u+f.hv+.26,f.hv],[u+f.hv,f.hv]].map(q=>f.at(...q))};
      for (const path of intersect(region,polygonRegion([stripe]))) {
        const pts=fromRing(path),c=pts[0];
        paint.polygon(c,1,0,pts.map(([x,z])=>[x-c[0],z-c[1]]),(i.colour ?? (i.form==='median'?'yellow':'white'))==='yellow'?YELLOW:WHITE);
      }
    }
  }
  if (i.form==='roundabout' && !i.paint && f.hv>3) {
    const arms=new Set();
    for (const e of tile.network?.edges ?? []) if (!e.roundabout && (!e.oneway || e.b?.edges.some(a=>a.edge?.roundabout))) for (const n of e.oneway?[e.b]:[e.a,e.b]) {
      const d=Math.hypot(n.x-i.x,n.z-i.z);
      if (arms.has(n.key) || tile.regions && !n.edges.some(a=>a.edge.roundabout) || n.edges.length<3 || d>f.hu+18 || d<f.hv) continue;
      arms.add(n.key);
      const dx=(n.x-i.x)/d,dz=(n.z-i.z)/d;
      for (let r=d;r>1;r-=.5) {
        const x=i.x+dx*r,z=i.z+dz*r;
        if (!inner.some(s=>insideShape(x,z,s))) continue;
        pieces.push({kind:'street.chevron',x,z,y:base(x,z)+at(x,z),yaw:Math.atan2(dx,dz),r:.07,h:1.8});break;
      }
    }
  }
  // Keep the truck apron clear. Vary the radius of each clump and use the
  // darker, greener patches for the taller foliage.
  if (i.form==='roundabout') {
    if (i.lowBed && inner.length) {
      // Bound the entire clump inside the inscribed bed and below the signs.
      const size=Math.min(1.45,i.lowBed*.68);
      for (let k=0;k<4;k++) {
        const a=k*2.4,d=k?i.lowBed*.46:0,x=i.x+d*Math.cos(a),z=i.z+d*Math.sin(a);
        if (!inner.some(s=>insideShape(x,z,s))) continue;
        const w=size*(k?.8:1),h=k?.75+.1*k:1.24;
        pieces.push({kind:'street.shrub',x,z,y:base(x,z)+at(x,z),yaw:a,sx:w,sy:h,sz:w*.91,r:w*.56,h:h*.64});
      }
      return;
    }
    if (!i.planting || !inner.length || f.hv-i.apron<2) return;
    const size=Math.min(2.1,(f.hv-i.apron)*.36);
    for (let k=0;k<5;k++) {
      const a=k*2.4,r=.22+.15*(k%3),[x,z]=f.at((f.hu-i.apron)*r*Math.cos(a),(f.hv-i.apron)*r*Math.sin(a));
      const c=tile.imagery?.color(x,z);
      if (!c || lightness(c)>132 || !inner.some(s=>insideShape(x,z,s))) continue;
      const h=.86+.19*(k%3),w=size*(.77+.11*(k%3));
      pieces.push({kind:'street.shrub',x,z,y:base(x,z)+at(x,z),yaw:a,sx:w,sy:h,sz:w*.85,r:w*.39,h:h*.64});
    }
    return;
  }
  const count=Math.floor(f.hu*2/3.5);
  if (i.planting && f.hv>1.1) for (let k=0;k<count;k++) {
    const p=f.at(((k+.5)/count-.5)*f.hu*1.65,0);
    const c=tile.imagery?.color(...p);
    if (c && lightness(c)<92 && insideShape(...p,i)) pieces.push({kind:'street.shrub',x:p[0],z:p[1],y:base(...p)+at(...p),r:.3,h:.68});
  }
}
export function calmingSurface(tile,paint,relief,q,{tag,length,width,height}) {
  const f=makeFrame(q.x,q.z,q.dx,q.dz),hu=length/2,hv=width/2,shape={outer:f.rect(-hu,-hv,hu,hv),holes:[]};
  const table=/table|crossing/.test(tag);
  const offset=(x,z)=>{
    const t=Math.min(1,Math.abs(f.local(x,z)[0])/hu);
    return .012+height*(table?Math.min(1,(1-t)/.6):.5+.5*Math.cos(t*Math.PI));
  };
  const m=reliefMesh(tile,shape,'asphalt',offset,Math.min(.5,hu/3));
  if (m) relief.push(m);
  paint.over=(x,z)=>tile.height(x,z)+offset(x,z);
  for (let r=-hv+.55;r<hv-.3;r+=1.1) {
    const stripe=tag==='raised_crossing'?[[-hu*.4,r-.29],[hu*.4,r-.29],[hu*.4,r+.29],[-hu*.4,r+.29]]:[[0,r-.28],[hu*.76,r],[0,r+.28]];
    paint.polygon([q.x,q.z],q.dx,q.dz,stripe,WHITE);
  }
  paint.over=null;
}
export function shoulderRumbles(paint,e,pitch=1.15) {
  const offsets=e.lanes?laneOffsets(e):null;
  const lanes=offsets?[...offsets.forward,...offsets.backward.map(o=>-o)]:[];
  for (const side of offsets?[-1,1]:[1]) {
    const r=(e.half-.42)*side;
    if (offsets && Math.max(...lanes.map(o=>side*o))+offsets.width/2>e.half-.68) continue;
    const along=walker(e.points);
    for (let s=e.trimA+2;s<e.length-e.trimB;s+=pitch) {
      const p=along(s);
      if (paint.covered?.(p.x-p.dz*r,p.z+p.dx*r,p.dx,p.dz,true)) continue;
      paint.polygon([p.x,p.z],p.dx,p.dz,[[-.09,r-.15],[.09,r-.15],[.09,r+.15],[-.09,r+.15]],[.13,.13,.13]);
    }
  }
}

function calms(tile,paint,relief) {
  const calms=[];
  for (const s of sitesOf(tile,'street')) {
    const p=s.point ?? (s.outer && [rectFrame(s.outer).x,rectFrame(s.outer).z]) ?? s.points?.[0];
    if (p) calms.push({p,tag:s.raw?.traffic_calming ?? s.cls});
  }
  for (const e of tile.network.edges) if (e.streetTags?.traffic_calming || e.streetTags?.['crossing:raised']==='yes') {
    const p=pointAt(e.points,e.length/2);
    calms.push({p:[p.x,p.z],tag:e.streetTags['crossing:raised']==='yes'?'raised_crossing':e.streetTags.traffic_calming});
  }
  const existing=[];
  for (const {p,tag} of calms) {
    if (!/^(speed_)?(table|hump|bump|raised_crossing|cushion)$/.test(tag)) continue;
    const hit=tile.network.edges.filter(e=>!e.bridge && overlaps(e.box,[...p,...p],e.half+1)).map(e=>({e,q:project(e.points,...p)})).filter(({e,q})=>q && q.distance<e.half && !e.freeway).sort((a,b)=>a.q.distance-b.q.distance)[0];
    if (!hit || existing.some(q=>Math.hypot(q.x-hit.q.x,q.z-hit.q.z)<4)) continue;
    const {e,q}=hit;
    const length=/table|crossing/.test(tag)?6.8:tag.includes('bump')?1:3.6;
    calmingSurface(tile,paint,relief,q,{tag,length,width:2*e.half-.6,height:.11});
    existing.push(q);
  }
  return existing.length;
}

/** A colour laid over a whole slab shows whole only where the walk is flat, for the walk's own facets cut through it on a bend; and not where another walk runs in. */
function slabLies(tile,p,a,b,pitch) {
  const at=(f,o)=>[p.x+p.dx*f-p.dz*o,p.z+p.dz*f+p.dx*o],y=(f,o)=>tile.field.height(...at(f,o)),f0=-1,f1=pitch+1;
  if (tile.surfaceAt(...at(pitch/2,-a-.6))==='sidewalk' || tile.surfaceAt(...at(pitch/2,b+.6))==='sidewalk') return false;
  const [A,B,C]=[y(f0,-a),y(f1,-a),y(f0,b)];
  for (let i=0;i<=4;i++) for (let j=0;j<=2;j++) if (Math.abs(y(f0+(f1-f0)*i/4,-a+(a+b)*j/2)-(A+(B-A)*i/4+(C-A)*j/2))>.003) return false;
  return true;
}
/**
 * Slabs of other years: a pale one poured last summer, a dark one no machine has washed; and in an old town roots have lifted some a
 * thumb's breadth (the shadow of the step) and grass has found the joint. p: the slab's first joint, q: its far end, a, b: its reach left and right.
 */
function agedSlab(paint,tile,p,q,a,b,pitch) {
  const [u,v]=toAnchor(p.x,p.z,anchorOf(tile.origin)),k=hashPoint(Math.round(u),Math.round(v),431)/4294967296,old=Math.max(0,Math.min(1,(1995-(tile.housing.at(p.x,p.z)?.year ?? 1975))/45));
  const slab=color=>paint.polygon([p.x,p.z],p.dx,p.dz,[[.02,-a],[pitch-.02,-a],[pitch-.02,b],[.02,b]],color);
  const whole=p.dx*q.dx+p.dz*q.dz>.998 && [-a+.05,b-.05].every(o=>tile.surfaceAt(q.x-q.dz*o,q.z+q.dx*o)==='sidewalk');
  if (whole && k<.08+.16*old && slabLies(tile,p,a,b,pitch)) slab(k<.05?[.56,.548,.515]:[.052,.05,.046]);
  if (k>1-.09*old) paint.polygon([p.x,p.z],p.dx,p.dz,[[.012,-a],[.05,-a],[.03,b],[.012,b]],[.07,.066,.06]);
  else if (k>.97-.36*old) {
    const from=-a+(a+b)*.1*(k*97%5),to=Math.min(b,from+(a+b)*(.25+.5*(k*53%1)));
    paint.polygon([p.x,p.z],p.dx,p.dz,[[-.03,from],[.025,from+.05],[.03,to],[-.02,to-.06]],[.13,.17,.07]);
  }
}
export function assembleStreet(tile,plan) {
  const pieces=[],relief=[],meta={},paint=new Paint(tile.bounds,tile.field),space=spaceOf(tile);
  const inLanding=(x,z,r)=>tile.landings?.some(l=>{
    const a=x-l.x,b=z-l.z,s=a*l.ux+b*l.uz;
    return s>=-r && s<=2+r && Math.abs(b*l.ux-a*l.uz)<1.1+r;
  });
  paint.off=(x,z)=>!paint.over && !/^(road|parking|driveway|hard|gravel|dirt|curb|court)$/.test(tile.surfaceAt(x,z));
  for (const o of plan.shade) {
    const f=makeFrame(o.x,o.z,o.ux,o.uz,o.width/2,o.depth/2);
    const shape={x:o.x,z:o.z,ux:o.ux,uz:o.uz,hu:f.hu,hv:f.hv},owner=`shade:${Math.round(o.x)},${Math.round(o.z)}`;
    if (!o.buildingId && f.rect(-f.hu,-f.hv,f.hu,f.hv).some(q=>['road','parking','water','building','driveway'].includes(tile.surfaceAt(...q)))) continue;
    // Equipment may stand in its shade; its posts may not stand in anything.
    if (!o.buildingId && space.standing('shelter',shape,{gap:0,ignore:['play','furniture','field']})) continue;
    space.claim('shelter',shape,{id:owner,owner,y0:2.2,y1:5});
    pieces.push(...shadePieces(o,tile.height(o.x,o.z),tile.height));
  }
  for (const o of plan.stands) {
    const shape={x:o.x,z:o.z,ux:o.ux,uz:o.uz,hu:o.width/2,hv:o.depth/2};
    if (!o.buildingId && space.blocker('play',shape,{on:['ground','court','hard','gravel','dirt','path','sidewalk'],road:.5})) continue;
    space.claim('play',shape,{id:'stand',owner:'stand'});
    pieces.push(...standPieces(o));
  }
  for (const p of tile.vectors.landmarks ?? []) if (p.kind==='information_board' && p.point) {
    const [x,z]=p.point;
    const board={x,z,r:.5};
    if (inLanding(x,z,board.r) || space.blocker('siteSign',board,{road:.3,soft:0,on:['ground','hard','gravel','dirt','path','sidewalk']})) continue;
    space.claim('siteSign',board,{id:'noticeboard'});
    const path=(tile.vectors.paths ?? []).filter(w=>overlaps(w.box,[x,z,x,z],8)).map(w=>project(w.points,x,z)).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
    const yaw=Number.isFinite(p.orientation)?Math.PI-p.orientation*Math.PI/180:path?Math.atan2(path.x-x,path.z-z):0;
    pieces.push({kind:'street.noticeboard',x,z,yaw,box:[.95,.12],h:2});
  }
  for (const i of tile.streetIslands ?? []) {assembleIsland(i,tile,paint,relief,pieces);meta[i.form]=(meta[i.form] ?? 0)+1;}
  paintSeparators(paint,tile.medianPlan?.approaches);
  pieces.push(...railSeparators(tile).filter(p=>!inLanding(p.x,p.z,1)));
  for (const e of tile.network.edges) {
    if (!overlaps(e.box,tile.bounds,e.half+4)) continue;
    for (const band of e.streetBands ?? []) if (band.separator) {
      const curb=/kerb|curb|barrier/.test(band.separator),o=(e.half-(band.inset ?? .12)-band.width-band.buffer/2)*band.side;
      for (let s=e.trimA+3;s<e.length-e.trimB-3;s+=curb?3.1:6) {
        const p=pointAt(e.points,s),x=p.x-p.dz*o,z=p.z+p.dx*o;
        if (tile.surfaceAt(x,z)==='road' && !inLanding(x,z,curb?1:.1)) pieces.push({kind:curb?'street.separator':'street.flexPost',variant:3,x,z,yaw:Math.atan2(-p.dz,p.dx),box:curb?[1,.15]:[.06,.06],h:curb?.14:.84});
      }
    }
    if (e.streetTags?.school_zone==='yes' && e.length>35) {
      const p=pointAt(e.points,e.length*.35),o=e.oneway?0:e.half*.5;
      schoolLegend(paint,{...p,x:p.x-p.dz*o,z:p.z+p.dx*o});
    }
    if (!e.bridge && !e.link && (e.streetTags?.rumble_strip==='yes' || e.freeway || e.rural && e.rank>=6 && e.measured && e.half>5)) {
      paint.covered=neighbours(e,tile.network.edges);shoulderRumbles(paint,e);paint.covered=null;
    }
  }
  // Tooled joints across concrete walks, along them as planned. The normal
  // off-pavement test rejects every walk, so use the walk footprint here.
  const roadOff=paint.off;
  paint.level='walk';
  paint.off=null;
  // Brick and pavers are laid, not poured: nobody cuts joints into them.
  const laid=tile.regions?.laid?.length?createGrid(tile.bounds,1,Uint8Array):null,[west,north]=tile.bounds;
  if (laid) for (const l of tile.regions.laid) fillRegion(laid,l.region,1);
  // A strip paved to the kerb is poured with the walk: its joints go on over it.
  const strips=tile.walkPlan?.pavedVerges ?? [],strip=strips.length?createGrid(tile.bounds,.25,Uint8Array):null;
  if (strip) fillRegion(strip,polygonRegion(strips.map(outer=>({outer}))),1);
  const within=(x,z)=>paint.inside(x,z) && Boolean(strip.data[Math.floor((z-north)*4)*strip.cols+Math.floor((x-west)*4)]) && !laid?.data[Math.floor(z-north)*laid.cols+Math.floor(x-west)],poured=(x,z)=>tile.surfaceAt(x,z)==='sidewalk';
  if (!roadLook('worn')) for (const {points,half,kind,crossing,path} of tile.walkPlan?.lines ?? []) {
    if (kind!=='walk' || crossing || path?.cls==='steps') continue;
    const l=lengthOf(points),along=walker(points),pitch=Math.max(1.5,Math.min(3,2*half));
    for (let s=pitch*.5;s<l;s+=pitch) {
      const p=along(s);
      if (!paint.inside(p.x,p.z) || tile.surfaceAt(p.x,p.z)!=='sidewalk' || inLanding(p.x,p.z,half) || laid?.data[Math.floor(p.z-north)*laid.cols+Math.floor(p.x-west)]) continue;
      let a=half-.09,b=a;
      while (a>.25 && tile.surfaceAt(p.x+p.dz*a,p.z-p.dx*a)!=='sidewalk') a-=.2;
      while (b>.25 && tile.surfaceAt(p.x-p.dz*b,p.z+p.dx*b)!=='sidewalk') b-=.2;
      // Include the softly stained shoulders of a cut so the joint
      // survives beyond the first few panels without a black hairline.
      if (!(a>.25 && b>.25)) continue;
      paint.polygon([p.x,p.z],p.dx,p.dz,[[-.016,-a],[.016,-a],[.016,b],[-.016,b]],[.29,.282,.269]);
      if (strip) stripJoints(paint,p,along(Math.min(l,s+pitch)),half,pitch,within,poured);
      if (tile.housing) agedSlab(paint,tile,p,along(Math.min(l,s+pitch-.02)),a,b,pitch);
    }
  }
  paint.level=null;
  paint.off=roadOff;
  for (const strip of tile.streetTransit ?? []) paint.ribbon(strip.points,0,strip.width,[.50,.13,.09]);
  const tracks=cycleTracks(tile);paintTracks(paint,tracks,tile);
  meta.cycleTrackMarks=tracks.reduce((n,t)=>n+t.marks.length,0);
  meta.goreStripes=paintGores(tile,paint);meta.calming=calms(tile,paint,relief);
  const out=assemble([{kind:'streetscape',id:tile.key,pieces,paint:[],fences:[]}],tile),marks=paint.packet();
  if (relief.length) out.meshes.push(mergePackets(relief));
  if (marks) out.meshes.push(marks);
  // Median bodies whose middle the tile holds, for the audit (tools/look/audit-page.js, E rules).
  const [w,n,e,so]=tile.bounds;
  meta.medians=(tile.medianPlan?.bodies ?? []).filter(b=>{const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;return x>=w && x<e && z>=n && z<so;}).map(b=>({fill:b.fill,ring:b.outer.map(([x,z])=>[Math.round(x*100)/100,Math.round(z*100)/100])}));
  meta.islands=(tile.streetIslands ?? []).filter(i=>i.x>=w && i.x<e && i.z>=n && i.z<so).map(i=>({form:i.form,fill:i.fill,paint:Boolean(i.paint),x:Math.round(i.x),z:Math.round(i.z),ring:i.outer.map(([x,z])=>[Math.round(x*10)/10,Math.round(z*10)/10])}));
  meta.drives=(tile.drivePlan?.drives ?? []).filter(d=>d.x>=w && d.x<e && d.z>=n && d.z<so).map(d=>d.points.map(([x,z])=>[Math.round(x*100)/100,Math.round(z*100)/100]));
  out.meta={...meta,shade:plan.shade.length,stands:plan.stands.length,bands:tile.network.edges.reduce((n,e)=>n+(e.streetBands?.length ?? 0),0)};
  return out;
}
