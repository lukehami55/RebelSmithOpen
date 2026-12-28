import {fold,sameBusiness,unfit} from '../brands/names.js';
import {tenant} from '../brands/match.js';
import {inside,edgeDistance} from './poly.js';
import {ringEdges} from './flat.js';

function contains(b,p) {
  const [w,n,e,s]=b.box;
  return p.x>=w && p.x<=e && p.z>=n && p.z<=s && inside(p.x,p.z,b.outer) && !b.holes?.some(h=>inside(p.x,p.z,h));
}

// An independent pin can order known shops on the same wall. Recover a
// missing shop only if the first map did not assign it to another roof.
export function confirmShops(plans,places,points) {
  if (!points?.length || !places?.length) return;
  const assigned=new Map(),shops=[];
  for (const p of plans) {
    for (const t of p.biz?.tenants ?? []) assigned.set(t.place?.id,p);
    if (p.owned && !p.b.part && !p.brand && !p.biz?.fuel && !p.wharf && /^(strip|retail|mainstreet)$/.test(p.kind)) shops.push(p);
  }
  if (!shops.length) return;
  const byName=new Map();
  for (const q of places) {
    if (q.confidence<.7 || unfit(q) ||
        !/(^|_)(store|shop|restaurant|cafe|food|bakery|salon|barber|market|boutique|florist|spa|pharmacy|post_office|massage_therapy|laundromat)($|_)/.test(q.category)) continue;
    const key=fold(q.name);
    if (key.length<4) continue;
    if (!byName.has(key)) byName.set(key,[]);
    byName.get(key).push(q);
  }
  if (!byName.size) return;
  const paired=new Map();
  for (const m of points) {
    const matches=byName.get(fold(m.name))?.filter(q=>Math.hypot(q.x-m.x,q.z-m.z)<=85);
    if (matches?.length!==1) continue;
    const q=matches[0],prev=paired.get(q);
    if (!paired.has(q)) paired.set(q,m);
    else if (prev && Math.hypot(prev.x-m.x,prev.z-m.z)>2) paired.set(q,null);
  }
  for (const [q,m] of paired) {
    if (!m) continue;
    const owner=assigned.get(q.id);
    if (owner && !contains(owner.b,m)) continue;
    const hosts=shops.filter(p=>contains(p.b,m));
    if (hosts.length!==1) continue;
    const p=hosts[0];
    if (owner && owner!==p || edgeDistance(q.x,q.z,p.b.outer)>40 ||
        plans.some(o=>o!==p && !o.b.part && (contains(o.b,q) || contains(o.b,m)))) continue;
    const t=tenant(q);
    if (!t.text || !owner && [...p.biz?.tenants ?? [],...p.confirmed ?? []].some(a=>sameBusiness(a.place,q) || a.text===t.text)) continue;
    let closest=null,least=Infinity,next=Infinity;
    for (const e of ringEdges(p.reg.ring,p)) {
      if (e.role!=='front' || e.len<4.2) continue;
      const dx=m.x-e.b[0],dz=m.z-e.b[1],s=dx*e.rx+dz*e.rz,d=Math.abs(dx*e.nx+dz*e.nz);
      if (s<0 || s>e.len || d>32) continue;
      if (d<least) {next=least;least=d;closest=e;}
      else next=Math.min(next,d);
    }
    if (!closest || next-least<=.75) continue;
    if (owner) (p.shopOrder ??=[]).push({id:q.id,x:m.x,z:m.z,edge:closest.i});
    else (p.confirmed ??=[]).push({...t,x:m.x,z:m.z,edge:closest.i});
  }
}
