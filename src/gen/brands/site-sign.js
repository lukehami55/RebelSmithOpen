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
import {fillShops,soloTrade} from '../buildings/shop-trades.js';
import {hashString} from '../../core/rng.js';
import {frame as makeFrame} from '../buildings/poly.js';

const INK='#1f2022',PALE='#e9e6de';
const line=t=>{
  const r=t.brand?recipeById(t.brand):null;
  return r?{brand:r.id,text:r.text || t.text,ink:r.ink,panel:r.panel ?? r.panel2 ?? '#33363a'}:{text:t.text,ink:INK,panel:PALE};
};

/** What the sign says: lines, the top one largest; or null. */
export function siteLines(p) {
  const biz=p.biz;
  if (p.kind==='strip' && !p.brand && !p.wharf) return stripLines(p);
  if (!biz && /^(pad|retail|bigbox)$/.test(p.kind) && !p.b.name) {const t=soloTrade(p);return t && hashString(`sign ${p.id}`)%3?[line(t)]:null;}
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
  else if (list.length>4 && !list.some(t=>t?.brand) && hashString(`head ${p.id}`)%5<2) lines.set('',{text:'SHOPPING CENTER',ink:PALE,panel:HEADS[hashString(p.id)%HEADS.length]});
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

const BACKS=[5,6.2,7.4,8.6,10,11.5,13.5,16,19],ALONG=[0,1,-1,2,-2,3,-3,4,-4,5,-5];
const at=(road,ux,uz,size,back,k,dir,scale)=>{
  const x=road.x-ux*back+road.tx*k*4,z=road.z-uz*back+road.tz*k*4;
  return {x,z,dir,scale,shape:{x,z,ux:dir[0],uz:dir[1],hu:size.hu,hv:size.hv},foot:{x,z,ux:dir[0],uz:dir[1],hu:size.foot,hv:size.hv},size};
};
/**
 * One spot along a street. A pylon's faces look up and down the street, at the traffic both ways: it is moved along and back, then made
 * smaller, before it is ever turned edge-on. A monument stands low by the walk and is read from the street it fronts: at each spot it is
 * tried facing the street first, then facing traffic, then smaller.
 */
function* tries(road,ux,uz,form,lines,price) {
  const across=[-road.tz,road.tx],along=[road.tx,road.tz];
  const sizes=new Map([1,.8,.64].map(k=>[k,signSize(form,lines,k,price)]));
  if (form==='pylon') {
    for (const dir of [across,along]) for (const scale of dir===across?[1,.8,.64]:[.8,.64]) for (const back of BACKS) for (const k of ALONG) yield at(road,ux,uz,sizes.get(scale),back,k,dir,scale);
    return;
  }
  // The cabinet's long axis runs parallel to the frontage on a low monument.
  const directions=form==='monument'?[along,across]:[across,along];
  for (const scale of [1,.8,.64]) for (const back of BACKS) for (const k of ALONG) for (const dir of directions) yield at(road,ux,uz,sizes.get(scale),back,k,dir,scale);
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
  return dx*dx+dz*dz<14*14 && dx*dirX+dz*dirZ>.8*Math.hypot(dx,dz);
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

/** Every sign of the tile. Signs of buildings next door are claimed too, so both tiles know what stands by the seam. */
export function placeSiteSigns(sink,plan,tile,ctx) {
  const space=spaceOf(tile),[w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,spots=[];
  for (const p of plan.buildings.toSorted((a,b)=>String(a.id)<String(b.id)?-1:1)) {
    if (p.b.part || p.apron || p.f.area<110 || p.kind==='canopy' || p.kind==='mainstreet' || !(p.biz || SIGNED.test(p.kind)) || (p.b.height ?? 0)>40) continue;
    const lines=siteLines(p);
    if (!lines) continue;
    const r=p.biz?.anchor?.brand?recipeById(p.biz.anchor.brand):null,[cx,cz]=p.center,size=Math.max(p.f.len,20)/2;
    const near=ctx.roadsNear(cx,cz,size+85);
    const road=near.filter(q=>q.road.cls!=='service' && q.weight>=.35 && q.d>size*.4).sort((a,b)=>a.d/a.weight-b.d/b.weight)[0];
    if (!road) continue;
    const l=Math.hypot(road.x-cx,road.z-cz) || 1,ux=(road.x-cx)/l,uz=(road.z-cz)/l,wanted=r?.site ?? (lines.length>2 || p.kind==='bigbox'?'pylon':'monument');
    const form=wanted==='pylon' && road.weight<.5 && lines.length<2?'monument':wanted;
    if (closeShop(p,road,form,lines)) continue;
    const access=road.d>size+18 && (lines.length>1 || p.kind==='bigbox')?drivewayFront(road,near,ux,uz):null;
    for (const t of tries(access ?? road,ux,uz,form,lines,p.biz?.fuel)) {
      if (access && Math.abs((t.x-access.x)*road.tx+(t.z-access.z)*road.tz)<6+t.size.hu) continue;
      if (blocksEntry(p.door,t) || !space.known(t.x,t.z) || tile.surfaceAt(t.x,t.z)!=='ground') continue;
      // Only the foot need be on open ground under a raised cabinet, but nothing of it hangs over the street or a walk.
      if (space.surface('siteSign',t.shape) || space.standing('siteSign',t.shape,{gap:.5,y1:t.size.top,ignore:['tree']})) continue;
      if ([...ctx.nearBuildings(t.x,t.z,t.size.hu+6)].some(b=>t.x>b.box[0]-3-t.size.hu && t.x<b.box[2]+3+t.size.hu && t.z>b.box[1]-3-t.size.hu && t.z<b.box[3]+3+t.size.hu && b.area>30)) continue;
      const heights=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>tile.height(t.x+t.dir[0]*t.size.hu*a-t.dir[1]*t.size.hv*b,t.z+t.dir[1]*t.size.hu*a+t.dir[0]*t.size.hv*b));
      if (Math.max(...heights)-Math.min(...heights)>.45) continue;
      if (spots.some(q=>Math.hypot(q[0]-t.x,q[1]-t.z)<22)) break;
      spots.push([t.x,t.z]);
      const id=`b:sign-${p.id}`;
      space.claim('siteSign',t.shape,{id,owner:id,y1:t.size.top});
      if (own(t.x,t.z)) {
        sink.own(id,'metal');
        siteSign(sink,{x:t.x,z:t.z,ground:Math.min(...heights)+.03,dir:t.dir},form,lines,{price:p.biz?.fuel?prices(tile.region,p.id):false,seed:p.seed,fit:t.scale});
        sink.own('');
      }
      break;
    }
  }
}
