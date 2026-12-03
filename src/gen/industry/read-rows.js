import {deliveryRows} from './delivery.js';
import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {insideShape,rectFrame,ringDistance,lineDistance} from '../recreation/geometry.js';
import {colourClass} from '../recreation/palette.js';
import {Bins} from '../ground/lots/stalls.js';
import {localRoofs} from './local-roofs.js';
import {yellowBays} from './bus-rows.js';
import {hasTrailerWidth,readBody} from './body.js';
import {extendRow} from './row-profile.js';
import {blobs} from './blobs.js';

const near=(q,x,z,r)=>q.box && x>=q.box[0]-r && z>=q.box[1]-r && x<=q.box[2]+r && z<=q.box[3]+r;
const named=q=>[q.name,q.cls,q.category,q.raw?.industrial,q.raw?.landuse,q.raw?.amenity].join(' ').toLowerCase();
const contextKind=q=>{
  const s=named(q);
  if (/boat.*storage|boat.?yard|marine storage|dry.?stack/.test(s)) return 'boat';
  if (/\brv\b|recreational.vehicle|caravan.*storage/.test(s)) return 'rv';
  if (/school|schoolyard/.test(s+' '+q.kind)) return 'school';
  if (/container|intermodal|cargo terminal|logistics park/.test(s)) return 'container';
  if (/delivery|fulfillment|courier|parcel|distribution/.test(s)) return 'delivery';
  if (q.kind==='depot' || /bus depot|bus garage|bus station|bus_depot/.test(s)) return 'bus';
  return 'truck';
};
function contexts(tile) {
  const list=[];
  for (const q of [...sitesOf(tile,'industrial','depot','railyard','marina'),...(tile.vectors.grounds ?? []).filter(q=>/school/.test(q.kind))]) {
    if (q.kind==='marina' && contextKind(q)!=='boat') continue;
    if (q.kind==='railyard' && contextKind(q)!=='container' || /lumber|sawmill|pipe yard|timber yard/.test(named(q))) continue;
    if (q.outer || q.point) list.push({q,kind:contextKind(q),reach:q.outer?0:45});
  }
  for (const p of tile.vectors.places ?? []) if (/boat.*storage|\brv\b|recreational.vehicle|bus depot|bus garage|school.bus|school district.*transport|boat.?yard|dry.?stack|fulfillment|distribution center|delivery station|intermodal/.test(named(p))) {
    list.push({q:{...p,box:[p.x,p.z,p.x,p.z],point:[p.x,p.z]},kind:contextKind(p),reach:155});
  }
  for (const q of [...(tile.vectors.parking ?? []),...(tile.vectors.nearBuildings ?? [])]) {
    if (/delivery station|delivery depot|parcel distribution|fulfillment center/.test(named(q)) && q.outer)
      list.push({q,kind:'delivery',reach:145});
    if (/bus (?:depot|garage|storage)|school bus|bus barn|bus parking|boat.*storage|rv.*storage/.test(named(q)))
      list.push({q,kind:contextKind(q),reach:q.kind==='parking'?0:95});
  }
  // Both neighbours of a seam know the mapped footprint; the finished building plan may be owned by only one.
  for (const b of tile.vectors.nearBuildings ?? []) {
    const [w,n,e,s]=b.box,area=(e-w)*(s-n);
    if (area<850 || (b.height ?? 0)>19 || (b.levels ?? 0)>3) continue;
    if (!/warehouse|industrial|retail|supermarket/.test(b.kind ?? '') && (b.kind || area<4200)) continue;
    list.push({q:b,kind:'dock',reach:/warehouse|industrial/.test(b.kind ?? '')?46:20});
  }
  const freight=list.filter(c=>c.q.outer && (c.q.kind==='industrial' || /warehouse/.test(c.q.kind)));
  for (const q of tile.vectors.parking ?? []) {
    if (!q.outer || !overlaps(q.box,tile.bounds,32) || !freight.some(c=>overlaps(c.q.box,q.box,155) &&
      q.outer.some(([x,z])=>insideShape(x,z,c.q) || ringDistance(x,z,c.q.outer)<155))) continue;
    list.push({q,kind:'truck',reach:0});
  }
  return list.filter(({q,reach})=>overlaps(q.box,tile.bounds,reach+30));
}
const roof=(c)=>{
  const [r,g,b]=c,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  if (lo>147 && hi-lo<68) return 1;
  if (r>154 && g>106 && b<.77*g && g>.66*r) return 4;
  if (r>95 && r>1.15*g && r>1.21*b) return 2;
  if (b>80 && b>1.14*r && b>g*1.045) return 3;
  if (g>81 && g>r*1.14 && g>b*1.06) return 5;
  return 0;
};
const light=c=>c?(c[0]+c[1]+c[2])/3:0;

export function readRows(tile) {
  const im=tile.imagery,contextsHere=contexts(tile);
  if (!im || !contextsHere.length) return [];
  const works=sitesOf(tile,'quarry','wastewater').filter(q=>q.outer && overlaps(q.box,tile.bounds));
  if (works.length && !contextsHere.some(c=>!['truck','dock'].includes(c.kind))) {
    const [w,n,e,s]=tile.bounds,pts=[[w+12,n+12],[e-12,n+12],[w+12,s-12],[e-12,s-12],[(w+e)/2,(n+s)/2]];
    if (pts.filter(([x,z])=>works.some(q=>insideShape(x,z,q))).length>=2 || works.length>=6) return [];
  }
  // Dense rail ladders have their own roof reader. Only an independently mapped
  // road fleet, dock or parking apron justifies looking for road vehicles here.
  if ((tile.vectors.rails ?? []).filter(r=>overlaps(r.box,tile.bounds,4)).length>=6 &&
      !contextsHere.some(c=>c.kind!=='truck') && !(tile.vectors.parking ?? []).some(q=>overlaps(q.box,tile.bounds))) return [];
  const area=tile.bounds.map((v,i)=>v+(i<2?-33:33));
  const boxes=contextsHere.map(({q,reach})=>q.box.map((v,i)=>v+(i<2?-reach:reach)));
  const box=area.map((v,i)=>i<2?Math.max(v,Math.min(...boxes.map(b=>b[i]))-16):Math.min(v,Math.max(...boxes.map(b=>b[i]))+16));
  const depots=contextsHere.filter(c=>c.kind==='delivery' && c.q.outer && c.reach>=100);
  if (depots.length) return deliveryRows(tile,depots,box);
  // Only pavement with plausible roof-sized colour changes seeds a fine scan.
  // Keep the coarse mask on a world grid so clipped windows share the same verdict.
  const step=24,w=Math.floor(box[0]/step),n=Math.floor(box[1]/step),nx=Math.ceil(box[2]/step)-w+1,nz=Math.ceil(box[3]/step)-n+1;
  const nearbyRoofs=(tile.vectors.nearBuildings ?? []).filter(b=>overlaps(b.box,box,24));
  const railLines=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,box,8));
  const mask=new Uint8Array(nx*nz),rgb=[0,0,0];
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const x=(w+i)*step,z=(n+j)*step;
    if (nearbyRoofs.some(b=>x>=b.box[0] && z>=b.box[1] && x+step<=b.box[2] && z+step<=b.box[3] &&
      [[1,1],[step-1,1],[1,step-1],[step-1,step-1]].every(([u,v])=>insideShape(x+u,z+v,b)))) continue;
    if (!boxes.some(b=>x+step+8>b[0] && x-8<b[2] && z+step+8>b[1] && z-8<b[3])) continue;
    // A classification ladder has ballast and roof stripes but no road fleet.
    // Skip its interior cells; retain mapped vehicle depots and parking aprons.
    if (railLines.length>=6 && contextsHere.every(c=>['truck','dock'].includes(c.kind)) &&
      !tile.vectors.parking?.some(q=>near(q,x+12,z+12,12)) &&
      railLines.some(r=>near(r,x+12,z+12,3) && lineDistance(x+12,z+12,r.points)<7)) continue;
    let hard=0,contrast=0,prev=-1;
    for (let v=2;v<24;v+=5) for (let u=2;u<24;u+=5) {
      const c=im.color(x+u,z+v,rgb);if (!c) continue;
      const l=(c[0]+2*c[1]+c[2])/4;
      if (l>52 && (im.ndvi?.(x+u,z+v) ?? 0)<.22) hard++;
      if (prev>=0 && Math.abs(l-prev)>19) contrast++;
      prev=l;
    }
    if (hard>=5 && contrast>=2) mask[j*nx+i]=1;
  }
  if (!mask.includes(1)) return [];
  const active=(x,z)=>mask[(Math.floor(z/step)-n)*nx+Math.floor(x/step)-w];
  const objects=blobs(im,box,1,3,roof,{min:10,max:88,active}),items=[],bins=new Bins(16);
  const enoughRoofs=objects.filter(o=>o.w>1.6 && o.w<4 && o.l>=6 && o.l<18 && o.fill>.62).length>=6;
  if ((!enoughRoofs || contextsHere.some(c=>c.kind==='dock' && c.q.kind==='warehouse')) &&
    contextsHere.some(c=>c.kind!=='dock' || c.q.kind==='warehouse')) objects.push(...localRoofs(im,box,active));
  const buildings=(tile.vectors.nearBuildings ?? []).filter(b=>overlaps(b.box,box,10));
  const rails=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,box,3));
  for (const p of objects) {
    if (p.w<1.55 || p.w>4.5 || p.l<5.2 || p.l>18.4 || p.fill<.56 || p.l/p.w<(p.l<8?2.2:2.35)) continue;
    const {x,z,dx,dz}=p;
    if ((im.ndvi?.(x,z) ?? 0)>.28 || buildings.some(b=>near(b,x,z,0) && insideShape(x,z,b)) ||
      rails.some(r=>near(r,x,z,3) && lineDistance(x,z,r.points)<2.8)) continue;
    const hits=contextsHere.filter(({q,reach})=>near(q,x,z,reach) && (q.outer?insideShape(x,z,q) || reach && ringDistance(x,z,q.outer)<reach:Math.hypot(x-q.point[0],z-q.point[1])<=reach));
    if (!hits.length) continue;
    const ctx=hits.find(h=>!['dock','truck'].includes(h.kind)) ?? hits[0];
    const c=im.color(x,z),flanks=[-1,1].map(s=>im.color(x-dz*s*2.05,z+dx*s*2.05));
    if (!c || flanks.some(v=>!v) || Math.max(...flanks.map(v=>Math.max(...v.map((b,i)=>Math.abs(b-c[i])))))<29) continue;
    const colour=colourClass(c),school=ctx.kind==='school';
    const kind=school || ctx.kind==='bus'?p.l>=8 && p.l<14?(school || colour==='yellow'?'schoolBus':'transitBus'):null:
      ctx.kind==='boat' || ctx.kind==='rv'?ctx.kind:
      ctx.kind==='delivery' && p.l>=5.4 && p.l<7.8?'cargoVan':
      ctx.kind==='container' && (p.l<7.7 || p.l>=10 && p.l<14.2)?'container':
      p.l>=10.8?'trailer':null;
    if (kind==='boat' && (tile.vectors.water ?? []).some(q=>near(q,x,z,0) && insideShape(x,z,q))) continue;
    if (!kind || school && ![1,4].includes(p.type)) continue;
    const darker=Math.min(...flanks.map(light)),stack=kind==='container' && darker<44 && light(c)>110 &&
      [-1,1].some(s=>[2,3.2,4.3].every(d=>light(im.color(x-dz*s*d,z+dx*s*d))<52))?2:1;
    // At a loading wall orient the rear doors toward it.
    const dock=hits.find(h=>h.kind==='dock');
    if (dock && ringDistance(x+dx*p.l/2,z+dz*p.l/2,dock.q.outer)<ringDistance(x-dx*p.l/2,z-dz*p.l/2,dock.q.outer)) p.yaw+=Math.PI;
    const v={...p,kind,colour,stack,site:ctx.q.id,dock:Boolean(dock),confidence:Math.min(.98,p.fill*.55+.40)};
    let duplicate=false;
    for (const q of bins.near(x,z,3)) if (Math.hypot(x-q.x,z-q.z)<1.7) {duplicate=true;break;}
    if (!duplicate) {items.push(v);bins.add(v);}
  }
  const occupied=(x,z)=>{for (const q of bins.near(x,z,6)) if (Math.abs((x-q.x)*q.dx+(z-q.z)*q.dz)<5 &&
    Math.abs((z-q.z)*q.dx-(x-q.x)*q.dz)<1.9) return true;return false;};
  for (const seed of items.slice()) {
    if (seed.kind==='container' && tile.industryTerminals?.length) continue;
    const short=['cargoVan','boat','rv','container'].includes(seed.kind);
    const extra=extendRow(im,seed,{min:short?5.4:9.7,max:18.2},(x,z)=>!occupied(x,z) &&
      !buildings.some(b=>near(b,x,z,0) && insideShape(x,z,b)) && !rails.some(r=>near(r,x,z,3) && lineDistance(x,z,r.points)<2.8));
    for (const o of extra) if (!occupied(o.x,o.z)) {
      const v={...seed,...o,colour:colourClass(im.color(o.x,o.z)),confidence:.80};items.push(v);bins.add(v);
    }
  }
  const kept=items.filter(p=>{
    const gaps=[];
    for (const o of bins.near(p.x,p.z,16)) {
      if (o===p || o.kind!==p.kind || Math.abs(p.dx*o.dx+p.dz*o.dz)<.965 || Math.abs(o.l-p.l)>3.5) continue;
      const x=o.x-p.x,z=o.z-p.z,across=Math.abs(x*p.dz-z*p.dx);
      if (across>=2.55 && across<14 && Math.abs(x*p.dx+z*p.dz)<Math.min(6.5,2.5+across*.44)) gaps.push(across);
    }
    p.pitch=Math.min(...gaps);
    return gaps.length>=2 || p.dock && p.kind==='trailer' && gaps.length && p.l>=12;
  });
  if (kept.some(p=>p.kind==='schoolBus')) kept.push(...yellowBays(im,kept,(x,z)=>!buildings.some(b=>near(b,x,z,0) && insideShape(x,z,b))));
  const spaced=[],taken=new Bins(14),parking=tile.vectors.parking ?? [];
  const docks=contextsHere.filter(c=>c.kind==='dock').map(c=>rectFrame(c.q.outer));
  for (const p of kept.sort((a,b)=>b.confidence-a.confidence || a.x-b.x || a.z-b.z)) {
    let conflict=false;
    for (const q of taken.near(p.x,p.z,18)) {
      const u=q.x-p.x,v=q.z-p.z;
      if (Math.abs(u*p.dx+v*p.dz)<(q.l+p.l)*.45 && Math.abs(v*p.dx-u*p.dz)<2.52) {conflict=true;break;}
    }
    if (conflict || p.kind==='trailer' && !hasTrailerWidth(im,p)) continue;
    // Beyond both ends of a loading wall there is no dock face. A separate mapped
    // parking apron can still support a genuine drop row there.
    if (p.kind==='trailer' && p.dock && docks.some(f=>{
      const [u,v]=f.local(p.x,p.z),a=Math.abs(u)-f.hu,b=Math.abs(v)-f.hv;
      return a>2.4 && b>2.4 && Math.hypot(a,b)<26;
    }) && !parking.some(q=>q.outer && near(q,p.x,p.z,0) && insideShape(p.x,p.z,q))) continue;
    spaced.push(p);taken.add(p);
    readBody(im,p);
    if (!p.dock || p.kind!=='trailer') continue;
    // Survey roof pixels may overhang a mapped wall. Keep the rear seal just outside it.
    const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
    for (let d=0;d<=1.8;d+=.3) {
      const x=p.x+dx*(d-p.l/2-.16),z=p.z+dz*(d-p.l/2-.16);
      const atWall=[-1.26,0,1.26].some(v=>buildings.some(b=>near(b,x+dz*v,z-dx*v,0) && insideShape(x+dz*v,z-dx*v,b)));
      if (!atWall) {p.x+=dx*d;p.z+=dz*d;break;}
    }
  }
  return spaced;
}
