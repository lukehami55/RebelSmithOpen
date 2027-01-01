// The sign by the road: one for a lone business, one for a centre. It stands on open ground between the
// building and its street, its whole slab clear of curb, walk and drives, turned and sized to fit the strip
// it has; and only where there is a name to put on it.
import {recipeById} from './catalogue.js';
import {siteSign,signSize} from './pieces.js';
import {ownName} from '../buildings/signs.js';
import {spaceOf} from '../../world/clearance.js';
import {prices} from '../buildings/fuel.js';
import {ringEdges} from '../buildings/flat.js';
import {mainFront} from '../buildings/frontage.js';
import {shopBays,tenantsOn} from '../buildings/shopfront.js';
import {fillShops} from '../buildings/shop-trades.js';
import {hashString} from '../../core/rng.js';
import {edgeDistance,frame as makeFrame} from '../buildings/poly.js';

const INK='#1f2022',PALE='#e9e6de';
const line=t=>{
  const r=t.brand?recipeById(t.brand):null;
  return r?{brand:r.id,text:r.text || t.text,ink:r.ink,panel:r.panel ?? r.panel2 ?? '#33363a'}:{text:t.text,ink:INK,panel:PALE};
};

/** What the sign says: lines, the top one largest; or null. */
export function siteLines(p) {
  const biz=p.biz;
  if (p.kind==='strip' && !p.brand && !p.wharf) return stripLines(p);
  if (!biz) return p.kind==='school' || p.kind==='civic' || p.kind==='church'?named(p):null;
  const labelled=(biz.tenants ?? []).filter(t=>t.text || t.brand);
  if (biz.centre) return [{text:biz.centre,ink:PALE,panel:'#3a3f46'},...labelled.slice(0,4).map(line)];
  if (p.kind==='strip' && biz.tenants?.length>1) {
    const tenants=biz.anchor?[biz.anchor,...biz.tenants]:biz.tenants;
    const lines=new Map();
    for (const t of tenants) {
      const q=line(t);
      if (q.text) lines.set(q.text.toLowerCase(),q);
      if (lines.size===5) break;
    }
    if (lines.size) return [...lines.values()];
  }
  if (biz.anchor?.text || biz.anchor?.brand) return [line(biz.anchor)];
  if (labelled.length>2) return labelled.slice(0,5).map(line);
  return named(p);
}
/** What the tenants of a row put on the sign by its road: the centre's name where one is known, then the shops as they stand on its wall. */
function stripLines(recipe) {
  const p=!recipe.reg || recipe.reg.frame?recipe:{...recipe,reg:{...recipe.reg,frame:makeFrame(recipe.reg.cx,recipe.reg.cz,recipe.reg.angle)}};
  const edges=p.reg?ringEdges(p.reg.ring,p):[],e=p.reg && mainFront(edges),biz=p.biz,list=biz?[biz.anchor,...biz.tenants ?? []].filter(t=>t?.text || t?.brand):[];
  if (e?.len>=15 && !p.parts) {
    const bays=shopBays(p,e,edges,true);
    list.push(...fillShops(p,e,bays,new Map(tenantsOn(p,e,edges,bays.length,bays).map(q=>[q.i,q.item]))).values());
  }
  const lines=new Map(),mapped=ownNameOf(p),head=biz?.centre || (list.length>2?mapped:'');
  if (head) lines.set(head.toLowerCase(),{text:head,ink:PALE,panel:HEADS[hashString(p.id)%HEADS.length]});
  for (const t of list) {
    if (lines.size===5) break;
    if (!t) continue;
    const q=line(t);
    if (q.text && !lines.has(q.text.toLowerCase())) lines.set(q.text.toLowerCase(),q);
  }
  return lines.size?[...lines.values()]:named(p);
}
const HEADS=['#3a3f46','#5a2a2c','#22405e','#2a4a38','#6a4a2c','#1f2022'];
const ownNameOf=p=>p.biz?.anchor?.text?'':ownName(p);
function named(p) {
  const text=ownName(p);
  return text?[{text,ink:PALE,panel:'#3a3f46'}]:null;
}
const SIGNED=/^(strip|retail|bigbox|pad|fuel|hotel|civic|church|school|office|apartment|highrise|medical|warehouse|industrial)$/;

const BACKS=[1.6,2.8,4,5.4,7,9,11.5,14.5,18];
/** Spots along the street: from before the door outwards, at most a little past the ends of the building. */
const along=half=>{const n=Math.max(4,Math.min(10,Math.ceil((half+14)/4))),out=[0];for (let k=1;k<=n;k++) out.push(k,-k);return out;};
const at=(road,ux,uz,size,back,k,dir,scale)=>{
  const x=road.x-ux*back+road.tx*k*4,z=road.z-uz*back+road.tz*k*4;
  return {x,z,back,dir,scale,shape:{x,z,ux:dir[0],uz:dir[1],hu:size.hu,hv:size.hv},foot:{x,z,ux:dir[0],uz:dir[1],hu:size.foot,hv:Math.max(size.hv,.45)},size};
};
/**
 * One spot along a street. A pylon's faces look up and down the street, at the traffic both ways: it is moved along and back, then made
 * smaller, before it is ever turned edge-on. A monument stands low by the walk and is read from the street it fronts: at each spot it is
 * tried facing the street first, then facing traffic, then smaller. edge: from the middle of the street to its kerb.
 */
function* tries(road,ux,uz,form,lines,price,edge,half) {
  const across=[-road.tz,road.tx],down=[road.tx,road.tz],ks=along(half);
  const sizes=new Map([1,.8,.64].map(k=>[k,signSize(form,lines,k,price)]));
  if (form!=='monument') {
    for (const dir of [across,down]) for (const scale of dir===across?[1,.8,.64]:[.8,.64]) for (const back of BACKS) for (const k of ks) yield at(road,ux,uz,sizes.get(scale),edge+back,k,dir,scale);
    return;
  }
  // The cabinet's long axis runs parallel to the frontage on a low monument.
  const directions=[down,across];
  for (const scale of [1,.8,.64]) for (const back of BACKS) for (const k of ks) for (const dir of directions) yield at(road,ux,uz,sizes.get(scale),edge+back,k,dir,scale);
}
/** From the middle of the street to where its pavement ends on this side. */
function kerbOf(tile,road,ux,uz) {
  let edge=0;
  for (let d=1;d<=21;d+=.5) if (tile.surfaceAt(road.x-ux*d,road.z-uz*d)==='road') edge=d;else if (edge && d>edge+3) break;
  return edge || 3.5;
}
const FIRM=/^(ground|hard|gravel|dirt)$/;
/**
 * What a sign would stand on here, or ''. Mostly that is open ground; where a car park reaches to the walk or the street the pole stands on a
 * block of concrete at the edge of the lot, and never in the way in.
 */
function footing(tile,t,ux,uz,ctx,lane) {
  const on=tile.surfaceAt(t.x,t.z);
  if (FIRM.test(on)) return 'ground';
  if (on!=='parking' || ctx.roadsNear(t.x,t.z,4.2+t.size.foot).some(q=>q.road.cls==='service')) return '';
  // The lanes of a shopping mall run through its paving without a kerb of their own.
  if (lane<2) return 'lot';
  for (let d=.6;d<=2.6;d+=.5) {
    const s=tile.surfaceAt(t.x+ux*d,t.z+uz*d);
    if (s==='parking') continue;
    return FIRM.test(s) || /^(sidewalk|curb|road)$/.test(s)?'lot':'';
  }
  return '';
}
/** Whether another building stands nearer to a spot past the ends of ours: the ground before it is not ours. */
function others(p,t,ctx) {
  const gap=b=>Math.max(0,b[0]-t.x,t.x-b[2],b[1]-t.z,t.z-b[3]),mine=gap(p.b.box);
  return [...ctx.nearBuildings(t.x,t.z,mine)].some(b=>b.id!==p.b.id && b.area>90 && gap(b.box)<mine-2);
}

// A front door can face open ground with no mapped path. Keep the whole
// cabinet clear of the approach, including when the shop is oblique.
function blocksEntry(door,t) {
  if (!door) return false;
  const {dirX:dx,dirZ:dz}=door,x=t.x-door.x,z=t.z-door.z;
  const forward=x*dx+z*dz;
  if (!(forward>0 && forward<24)) return false;
  const [u,v]=t.dir,r=t.size.hu*Math.abs(u*dz-v*dx)+t.size.hv*Math.abs(u*dx+v*dz);
  return Math.abs(x*dz-z*dx)<r+Math.max(1.45,(door.width ?? 0)/2+.35);
}

// The frontage and tenant are available on both sides of a tile boundary.
// The owning tile alone has the actual wall mesh, so avoid testing sink.signs.
export function closeShop(p,road,form,lines) {
  if (form!=='monument' || !/^(retail|strip|pad)$/.test(p.kind) || p.biz?.fuel ||
    !p.biz?.anchor?.text || p.biz.tenants?.length>1 || lines.length!==1 || !p.door ||
    /service|repair|car_wash|fuel|bank|pharmacy/.test(p.biz.anchor.place?.category ?? '')) return false;
  const {x,z,dirX,dirZ}=p.door,dx=road.x-x,dz=road.z-z;
  return dx*dx+dz*dz<11*11 && dx*dirX+dz*dirZ>.8*Math.hypot(dx,dz);
}

// Prefer the frontage beside a mapped access throat for recessed shops.
// A road on the far side of the street cannot nominate the sign position.
function drivewayFront(road,near,ux,uz) {
  let best=36,hit;
  for (const q of near) {
    const r=q.road;
    if (r.cls!=='service' || r.bridge || r.tunnel || r.service==='alley' || r.points?.length<2) continue;
    for (const k of [0,-1]) {
      const [x,z]=r.points.at(k),[a,b]=r.points.at(k===0?1:-2);
      const dx=x-road.x,dz=z-road.z,u=dx*road.tx+dz*road.tz;
      if (Math.abs(u)>=best || Math.abs(dx*road.tz-dz*road.tx)>2 || (x-a)*ux+(z-b)*uz<2) continue;
      best=Math.abs(u);hit={...road,x,z};
    }
  }
  return hit;
}

const HIGH=['ground','hard','gravel','dirt','parking'];
/** A business on a main road outside the old centre, or one that sells from its lot, mostly raises its name on a pole. */
const roadside=(p,road)=>/^(retail|pad|strip|hotel|warehouse)$/.test(p.kind) && (p.premises==='dealer' || road.weight>=1.1 && hashString(`pole ${p.id}`)%5<3);

/** Every sign by the road that the tile has the street for. */
export function placeSiteSigns(sink,plan,tile,ctx) {
  const space=spaceOf(tile),[w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,spots=[];
  for (const p of plan.buildings.toSorted((a,b)=>String(a.id)<String(b.id)?-1:1)) {
    if (p.b.part || p.f.area<110 || p.kind==='canopy' || p.kind==='mainstreet' || !(p.biz || SIGNED.test(p.kind)) || (p.b.height ?? 0)>40) continue;
    const lines=siteLines(p);
    if (!lines) continue;
    const r=p.biz?.anchor?.brand?recipeById(p.biz.anchor.brand):null,[cx,cz]=p.center,size=Math.max(p.f.len,20)/2;
    const near=ctx.roadsNear(cx,cz,size+85);
    const nearest=list=>list.filter(q=>q.d>size*.4).sort((a,b)=>a.d/a.weight-b.d/b.weight)[0];
    // On the ring road of a shopping mall a restaurant has its sign at that road.
    const road=nearest(near.filter(q=>q.road.cls!=='service' && q.weight>=.35)) ?? nearest(near.filter(q=>q.road.cls==='service' && !q.road.service));
    if (!road || p.apron && p.reg && edgeDistance(road.x,road.z,p.reg.ring)<13) continue;
    // One tile alone settles it, the one that has the street before the building: its neighbour does not know the same ground.
    if (!own(road.x,road.z)) continue;
    const l=Math.hypot(road.x-cx,road.z-cz) || 1,ux=(road.x-cx)/l,uz=(road.z-cz)/l,wanted=r?.site ?? (lines.length>2 || p.kind==='bigbox' || roadside(p,road)?'pylon':'monument');
    const form=wanted==='pylon' && road.weight<.5 && lines.length<2?'monument':wanted;
    if (closeShop(p,road,form,lines)) continue;
    const access=road.d>size+18 && (lines.length>1 || p.kind==='bigbox')?drivewayFront(road,near,ux,uz):null,by=access ?? road,edge=kerbOf(tile,by,ux,uz);
    // A low or a framed sign needs more ground than a pole: where there is none for it a pole is tried. The spots by the seam come last.
    search: for (const inner of [true,false]) for (const shape of /^(retail|strip|bigbox|pad|hotel|warehouse)$/.test(p.kind)?[form,'pole']:[form]) for (const t of tries(by,ux,uz,shape,lines,p.biz?.fuel,edge,size)) {
      if (own(t.x,t.z)!==inner || !space.known(t.x,t.z) || access && Math.abs((t.x-access.x)*road.tx+(t.z-access.z)*road.tz)<6+t.size.hu) continue;
      if (blocksEntry(p.door,t)) continue;
      const foot=footing(tile,t,ux,uz,ctx,road.road.cls==='service'?t.back-edge:9);
      if (!foot || foot==='lot' && (shape==='monument' || t.size.framed)) continue;
      // Only the foot need be on open ground under a raised cabinet, but nothing of it hangs over the street or a walk.
      const raised=shape!=='monument' && !t.size.framed;
      if (space.surface('siteSign',t.shape,raised?{on:HIGH,soft:.1}:undefined) || space.standing('siteSign',raised?t.foot:t.shape,{gap:.5,y1:t.size.top,ignore:['tree']}) ||
          raised && space.standing('siteSign',t.shape,{gap:.3,y0:t.size.base-.4,y1:t.size.top,ignore:['tree','stall','stand','car','island']})) continue;
      if ([...ctx.nearBuildings(t.x,t.z,t.size.hu+6)].some(b=>t.x>b.box[0]-3-t.size.hu && t.x<b.box[2]+3+t.size.hu && t.z>b.box[1]-3-t.size.hu && t.z<b.box[3]+3+t.size.hu && b.area>30)) continue;
      const base=raised?t.foot:t.shape,heights=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>tile.height(t.x+t.dir[0]*base.hu*a-t.dir[1]*base.hv*b,t.z+t.dir[1]*base.hu*a+t.dir[0]*base.hv*b));
      if (Math.max(...heights)-Math.min(...heights)>.7) continue;
      if (spots.some(q=>Math.hypot(q[0]-t.x,q[1]-t.z)<14) || others(p,t,ctx)) continue;
      spots.push([t.x,t.z]);
      const id=`b:sign-${p.id}`;
      space.claim('siteSign',t.shape,{id,owner:id,y1:t.size.top}).foot=base; // what of it stands on the ground
      sink.own(id,'metal');
      siteSign(sink,{x:t.x,z:t.z,ground:Math.min(...heights)+.03,dir:t.dir},shape,lines,{price:p.biz?.fuel?prices(tile.region,p.id):false,seed:p.seed,fit:t.scale,block:foot==='lot'});
      sink.own('');
      break search;
    }
  }
}
