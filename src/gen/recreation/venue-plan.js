import {overlaps} from '../../data/geography.js';
import {area,centroid,inside,edgeDistance} from '../buildings/poly.js';
import {venueRole} from '../../data/venues.js';

const plans=new WeakMap();
const centre=f=>f.point ?? centroid(f.outer);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const within=(f,p)=>inside(...p,f.outer) && !(f.holes ?? []).some(r=>inside(...p,r));
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const NEIGHBOURHOOD=145;

export function planVenues(tile) {
  if (plans.has(tile)) return plans.get(tile);
  const result=[];
  plans.set(tile,result);
  if (!tile.rawHeight) return result;
  const records=tile.vectors.venues ?? [],buildings=tile.vectors.venueBuildings ?? tile.vectors.nearBuildings ?? tile.vectors.buildings ?? [];
  const mapped=records.filter(f=>f.role==='venue' || f.role==='candidate')
    .sort((a,b)=>Number(b.role==='venue')-Number(a.role==='venue') || Number(Boolean(b.outer))-Number(Boolean(a.outer)) || a.id.localeCompare(b.id));
  for (const site of mapped) {
    const anchor=centre(site);
    if (result.some(r=>distance(anchor,r.anchor)<35 || r.site.outer && within(r.site,anchor))) continue;
    const plan=planVenue(tile,site,anchor,records,buildings);
    if (plan) result.push(plan);
  }
  return result;
}

function planVenue(tile,site,anchor,records,buildings) {
  const surface=tile.far ?? tile.rawHeight,ground=(x,z)=>surface(x,z) ?? tile.rawHeight(x,z);
  const near=f=>distance(anchor,centre(f))<=NEIGHBOURHOOD;
  const shell=buildings.filter(b=>!b.part && overlaps(b.box,site.box,NEIGHBOURHOOD));
  const stakes=records.filter(f=>f.role==='stage' && near(f));
  for (const b of shell) {
    if (venueRole({class:b.kind,name:b.name})==='stage') stakes.push({...b,source:'building map'});
    else if (/^(roof|canopy)$/.test(b.kind) && b.area>=65 && b.area<=1800) stakes.push({...b,source:'canopy footprint',inferred:true});
    else if (site.role==='candidate' && site.name && b.name===site.name && b.area>=130 && b.area<=2200 && distance(anchor,centre(b))<35) stakes.push({...b,source:'named venue footprint',inferred:true});
  }
  const stands=records.filter(f=>f.role==='seating' && f.outer && near(f));
  const audience=stands.sort((a,b)=>Math.abs(area(b.outer))-Math.abs(area(a.outer)) || a.id.localeCompare(b.id))[0];
  const enclosure=site.outer?site:(tile.vectors.grounds ?? []).find(g=>g.kind==='stadium' && within(g,anchor) && Math.abs(area(g.outer))<30000);
  const litOpen=(x,z)=>{
    const rgb=tile.imagery?.color(x,z),v=tile.imagery?.ndvi(x,z);
    return rgb && v!=null && v<.22 && rgb[1]-rgb[0]<12 && Math.max(...rgb)>65;
  };
  const candidates=stakes.map(stage=>{
    const p=centre(stage),target=audience?centre(audience):enclosure?centre(enclosure):
      lookUphill(p,ground,litOpen) ?? (site.role==='venue'?anchor:null);
    if (!target) return null;
    const d=distance(p,target),rise=ground(...target)-ground(...p);
    return {stage,p,target,d,rise,score:(stage.inferred?0:4)+limit(rise/8,-2,2)-d/NEIGHBOURHOOD};
  }).filter(c=>c && c.d>=8 && c.d<=110 && (!c.stage.inferred || c.rise>=3 || audience))
    .sort((a,b)=>b.score-a.score || String(a.stage.id).localeCompare(String(b.stage.id)));
  const chosen=candidates[0];
  if (!chosen) return null;
  const {stage,p,target,d,rise}=chosen,ux=(target[0]-p[0])/d,uz=(target[1]-p[1])/d;
  const project=([x,z])=>[(x-p[0])*ux+(z-p[1])*uz,(x-p[0])*uz-(z-p[1])*ux];
  const at=(u,v)=>[p[0]+u*ux+v*uz,p[1]+u*uz-v*ux];
  // A venue-level boundary may contain plazas, offices and rock. Give mapped
  // seating priority. Otherwise use the hard, rising area between stage and audience.
  const rim=audience ?? (enclosure?.outer && Math.abs(area(enclosure.outer))<30000?enclosure:null);
  const stagePoints=stage.outer.map(project),front=Math.max(...stagePoints.map(q=>q[0]))+2;
  const stageHalf=limit(Math.max(...stagePoints.map(q=>Math.abs(q[1]))),6,32);
  const outline=rim?.outer.map(project),end=outline?Math.min(Math.max(...outline.map(q=>q[0])),d*1.8):d*1.65;
  const first=audience?Math.max(front,Math.min(...outline.map(q=>q[0]))):front;
  const last=Math.min(end,first+115),half=audience?Math.min(64,Math.max(...outline.map(q=>Math.abs(q[1])))):Math.min(48,stageHalf*1.85+d*.13);
  if (last-first<8 || half<4) return null;
  const stageY=ground(...p),roof=tile.lidar?.roofs?.[stage.id];
  const clear=(x,z)=>!shell.some(b=>inside(x,z,b.outer) && !b.holes?.some(h=>inside(x,z,h)));
  if (!audience) {
    let hits=0,total=0;
    for (let u=first+2;u<last;u+=5) for (let v=-half*.7;v<=half*.7;v+=5) {
      const q=at(u,v);
      if (rim && !within(rim,q)) continue;
      total++;
      if (litOpen(...q)) hits++;
    }
    if (total<12 || hits<total*(site.role==='candidate'?.6:.48) || rise<2.5 && !rim) return null;
  }
  const seats=[],pitch=1.1;
  const box=outline?rim.box:site.box;
  for (let u=first;u+pitch<last;u+=pitch) {
    const w=audience?half:Math.min(half,stageHalf*1.13+(u-first)*.29);
    const count=Math.max(1,Math.ceil(2*w/3)),duo=[];
    for (let k=0;k<count;k++) {
      const a=-w+k*2*w/count,b=-w+(k+1)*2*w/count,c=(a+b)*.5;
      const bend=v=>audience?0:-.003*v*v;
      const q=(s,v)=>at(s+bend(v),v),corners=[q(u,a),q(u,b),q(u+pitch,b),q(u+pitch,a)];
      const mid=q(u+pitch*.5,c);
      if (rim && !corners.every(p=>within(rim,p)) || !corners.every(p=>clear(...p)) || !clear(...mid)) continue;
      const [h0,h1,h2,h3]=corners.map(p=>ground(...p));
      const riseRow=((h2+h3)-(h0+h1))*.5;
      if (!audience && (riseRow<-.25 || riseRow>.9 || Math.max(Math.abs(h0-h1),Math.abs(h2-h3))>1.35 || !litOpen(...mid))) continue;
      const aisle=Math.abs(c)<2 && !audience;
      duo.push({corners,top:[Math.max(h0,h3)+.14,Math.max(h1,h2)+.14],front:[h0,h1],aisle});
    }
    if (duo.length>=2 || audience) seats.push(...duo);
  }
  if (seats.length<12) return null;
  // A mapped roof or occupied footprint remains the stage's envelope. The
  // venue only makes a stage deck when its mapped platform has no building.
  const hasShell=shell.some(b=>b.id===stage.id || within(b,p) || edgeDistance(...p,b.outer)<3);
  return {id:site.id,site,anchor,stage:{...stage,anchor:p,y:stageY,deck:!hasShell,roof:Boolean(roof),confidence:stage.inferred?.65:.94},
    seating:{pieces:seats,confidence:audience?.95:.72,source:audience?.source ?? 'terrain and imagery'},box};
}

function lookUphill([x,z],height,isOpen) {
  let best=null,high=0;
  const base=height(x,z);
  for (let k=0;k<24;k++) {
    const a=k*Math.PI/12,u=Math.cos(a),v=Math.sin(a),cx=x+u*48,cz=z+v*48,rise=height(cx,cz)-base;
    if (rise<3 || rise>29) continue;
    let open=0,rising=0;
    for (const side of [-14,-7,0,7,14]) for (const run of [20,30,40,50,60]) {
      const px=x+u*run-v*side,pz=z+v*run+u*side;
      if (isOpen(px,pz)) open++;
      const dh=height(px+u*5,pz+v*5)-height(px,pz);
      if (dh>.55 && dh<4) rising++;
    }
    const score=open+rising*.65-Math.abs(rise-14)*.35;
    if (open>=16 && rising>=10 && score>high) {best=[cx,cz];high=score;}
  }
  return best;
}
