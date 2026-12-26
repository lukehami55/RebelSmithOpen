// Draws the street map away from the game: fetches open vector tiles, keeps them as paths, and
// answers each view with one north-up picture and the names that fit on it. It needs no finished
// world tile, so the map stands from the first second and at any speed.
import {decodeMvtTile} from '../../data/upstream-geo.js';
import {paintCoverage} from './coverage.js';
import {toGeo,toWorld,withinLower48} from '../../data/geography.js';
import {attachNet,RANK as NET,tileGeo} from '../../data/net.js';
import {MapSource} from '../../data/sources.js';
import {INK} from './map-worker-ink.js';

const TEMPLATE='https://tiles.openfreemap.org/planet',LAYERS=new Set(['water','water_name','waterway','landcover','landuse','park','building','transportation','transportation_name','place','aeroway']);
// A tile is drawn between about 350 and 700 pixels wide.
const ZOOMS=[[.2,14],[.1,13],[.05,12],[.025,11],[.0125,10],[.006,9],[.003,8],[0,7]],KEEP=110;
const RANK={service:0,track:0,minor:1,minor_construction:1,raceway:1,busway:1,tertiary:2,secondary:3,primary:3,trunk:4,motorway:4};
const WIDTH=[2.4,4.5,6,7.5,9]; // metres
let origin=null,epoch=0,template=null,line=false;
// Footprints come from Overture's buildings (the open map lacks many houses), through the world's own network worker when there
// is one, so that what the tiles of the world read is read once.
const overture=new MapSource(()=>{});
const tiles=new Map(),pending=new Map(),views=new Map(),built=new Map();

const zoomOf=scale=>ZOOMS.find(([s])=>scale>=s)[1];
const column=(lon,z)=>(lon+180)/360*2**z,row=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z;};
const latOf=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*180/Math.PI;

async function url(z,x,y) {
  template ??=fetch(TEMPLATE,{signal:AbortSignal.timeout(8000)}).then(r=>r.json()).then(j=>j.tiles[0]).catch(e=>{template=null;throw e;});
  return (await template).replace('{z}',z).replace('{x}',x).replace('{y}',y);
}
async function load(z,x,y) {
  const response=await fetch(await url(z,x,y),{signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  let input=new Uint8Array(await response.arrayBuffer());
  if (input[0]===31 && input[1]===139) input=new Uint8Array(await new Response(new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const layers=decodeMvtTile(input,z,x,y,LAYERS);
  if (z===14) {
    const footprints=await houses(z,x,y);
    if (footprints) layers.building=footprints;
    return {...build(layers,z,x,y),whole:Boolean(footprints)};
  }
  return build(layers,z,x,y);
}
/** The streets within reach of a point, as lines in metres, once their map tiles are here: one answer. */
async function streets({id,x,z,reach}) {
  const half=reach,[n,w]=toGeo(x-half,z-half,origin),[s,e]=toGeo(x+half,z+half,origin),keys=[];
  for (let tx=Math.floor(column(w,14));tx<=Math.floor(column(e,14));tx++) for (let ty=Math.floor(row(n,14));ty<=Math.floor(row(s,14));ty++) keys.push([14,tx,ty]);
  need(keys);
  await Promise.allSettled(keys.map(k=>pending.get(k.join('/'))).filter(Boolean));
  const out=[];
  for (const k of keys) for (const l of tiles.get(k.join('/'))?.lines ?? []) out.push(l);
  postMessage({type:'lines',id,epoch,lines:out});
}
/** Overture's footprints over one map tile, or null where they could not be had (the open map's then stand). */
async function houses(z,x,y) {
  if (!line) return null;
  const [w,s,e,n]=tileGeo(z,x,y),dx=(e-w)*.01,dy=(n-s)*.01;
  try {
    const {tiles}=await overture.theme('buildings',[w+dx,s+dy,e-dx,n-dy],{signal:AbortSignal.timeout(20000),count() {},rank:NET.photo,allow:true});
    return tiles.flatMap(t=>t.building ?? []);
  } catch {return null;}
}
/** One tile as paths in metres from its own corner. */
function build(layers,z,x,y) {
  const [x0,z0]=toWorld(latOf(y,z),x/2**z*360-180,origin),[x1,z1]=toWorld(latOf(y+1,z),(x+1)/2**z*360-180,origin);
  const path=()=>new Path2D(),out={x0,z0,x1,z1,green:path(),park:path(),water:path(),river:path(),building:path(),runway:path(),rail:path(),foot:path(),roads:[],names:[],places:[]};
  const road=(level,k)=>{
    let deck=out.roads.find(d=>d.level===level);
    if (!deck) {deck={level,paths:[]};out.roads.push(deck);}
    return deck.paths[k]??=path();
  };
  const at=p=>{const [a,b]=toWorld(p[0],p[1],origin);return [a-x0,b-z0];};
  const ring=(p,pts)=>{pts.forEach((q,i)=>{const [a,b]=at(q);if (i) p.lineTo(a,b);else p.moveTo(a,b);});p.closePath();};
  const area=(p,f)=>{for (const g of f.geom) {ring(p,g.outer);for (const h of g.holes) ring(p,h);}};
  const line=(p,f)=>{for (const pts of f.geom) pts.forEach((q,i)=>{const [a,b]=at(q);if (i) p.lineTo(a,b);else p.moveTo(a,b);});};
  const each=(name,use)=>{for (const f of layers[name] ?? []) use(f,f.tags);};
  each('landcover',(f,t)=>{if (f.type===3 && /wood|grass/.test(t.class)) area(out.green,f);});
  each('landuse',(f,t)=>{if (f.type===3 && /pitch|park|cemetery|stadium|track|playground/.test(t.class)) area(out.park,f);});
  each('park',f=>{if (f.type===3) area(out.park,f);});
  each('water',f=>{if (f.type===3) area(out.water,f);});
  each('waterway',(f,t)=>{if (f.type===2 && t.brunnel!=='tunnel') line(out.river,f);});
  each('building',f=>{if (f.type===3) area(out.building,f);});
  each('aeroway',f=>{if (f.type===3) area(out.runway,f);else if (f.type===2) line(road(0,0),f);});
  each('transportation',(f,t)=>{
    if (f.type!==2) return;
    if (t.class==='rail' || t.class==='transit') {line(out.rail,f);return;}
    const k=RANK[t.class];
    if (k===undefined) {if (/path/.test(t.class)) line(out.foot,f);return;}
    if (k===0 && /driveway|parking_aisle/.test(t.service ?? '') && z<14) return;
    const level=Number(t.layer) || (t.brunnel==='bridge'?1:t.brunnel==='tunnel'?-1:0);
    line(road(level,k),f);
    // The streets as lines too, for whoever draws them otherwise (the arriving model).
    if (z===14 && !(k===0 && /driveway|parking_aisle/.test(t.service ?? ''))) for (const pts of f.geom) {
      const flat=new Float32Array(pts.length*2);
      pts.forEach((q,i)=>{const [a,b]=toWorld(q[0],q[1],origin);flat[i*2]=a;flat[i*2+1]=b;});
      (out.lines ??=[]).push({k,flat,one:Math.sign(Number(t.oneway) || 0),ramp:Boolean(Number(t.ramp)),level});
    }
  });
  out.roads.sort((a,b)=>a.level-b.level);
  each('transportation_name',(f,t)=>{
    const name=t['name:en'] ?? t.name ?? t.ref,k=RANK[t.class];
    if (!name || k===undefined || f.type!==2) return;
    for (const pts of f.geom) {
      const q=pts.map(p=>toWorld(p[0],p[1],origin));
      const run=straightest(q);
      if (run && withinLower48(...toGeo(run.x,run.z,origin))) out.names.push({t:name,k,...run});
    }
  });
  const anchor=(f,t,c)=>{
    const name=t['name:en'] ?? t.name;
    if (!name || f.type!==1 || !f.geom.length) return;
    const [lat,lon]=f.geom[0],[a,b]=toWorld(lat,lon,origin);
    if (withinLower48(lat,lon)) out.places.push({t:name,c,x:a,z:b});
  };
  each('place',(f,t)=>{if (/^(city|town|village|suburb|neighbourhood)$/.test(t.class)) anchor(f,t,t.class);});
  each('water_name',(f,t)=>anchor(f,t,'water'));
  return out;
}
/** The longest stretch of a street that bends little: where its name can lie. */
function straightest(q) {
  let best=null;
  for (let i=0;i<q.length-1;i++) {
    let j=i+1,len=Math.hypot(q[j][0]-q[i][0],q[j][1]-q[i][1]);
    while (j<q.length-1) {
      const l=Math.hypot(q[j+1][0]-q[j][0],q[j+1][1]-q[j][1]),chord=Math.hypot(q[j+1][0]-q[i][0],q[j+1][1]-q[i][1]);
      if (chord<(len+l)*.975) break;
      len+=l;j++;
    }
    if (!best || len>best.len) best={len,x:(q[i][0]+q[j][0])/2,z:(q[i][1]+q[j][1])/2,a:Math.atan2(q[j][1]-q[i][1],q[j][0]-q[i][0])};
    if (j===q.length-1) break;
  }
  return best;
}

function wanted(v) {
  const z=zoomOf(v.scale),half=v.size/2/v.scale,[n,w]=toGeo(v.x-half,v.z-half,origin),[s,e]=toGeo(v.x+half,v.z+half,origin),keys=[],side=2**z;
  for (let x=Math.floor(column(w,z));x<=Math.floor(column(e,z));x++) for (let y=Math.floor(row(Math.min(85,n),z));y<=Math.floor(row(Math.max(-85,s),z));y++) if (x>=0 && y>=0 && x<side && y<side) keys.push([z,x,y]);
  return keys.length>64?keys.slice(0,64):keys;
}
function need(list) {
  for (const [z,x,y] of list) {
    const key=`${z}/${x}/${y}`,fail=tiles.get(key);
    if (pending.has(key) || fail && !(fail.failed && performance.now()-fail.failed>6000*fail.count)) continue;
    const mine=epoch;
    pending.set(key,load(z,x,y).then(t=>{if (mine===epoch) tiles.set(key,t);},error=>{if (mine===epoch) tiles.set(key,{failed:performance.now(),count:Math.min(8,(fail?.count ?? 0)+1),message:String(error.message ?? error)});}).finally(()=>{
      if (mine!==epoch) return;
      pending.delete(key);
      while (tiles.size>KEEP) tiles.delete(tiles.keys().next().value);
      for (const v of views.values()) if (v.keys?.some(k=>k.join('/')===key)) later(v);
    }));
  }
}
const ready=v=>v.keys.filter(k=>{const t=tiles.get(k.join('/'));return t && !t.failed;}).length;
function later(v) {
  if (v.timer) return;
  // The last tile draws at once; those before it share a picture.
  const full=v.keys.every(k=>tiles.has(k.join('/')));
  v.timer=setTimeout(()=>{v.timer=0;if (views.get(v.id)===v) paint(v);},full?0:260);
}
function paint(v) {
  const done=ready(v),failed=v.keys.filter(k=>tiles.get(k.join('/'))?.failed).length,complete=done+failed===v.keys.length;
  if (!done) {if (complete) postMessage({type:'empty',id:v.id,epoch});return;}
  const canvas=new OffscreenCanvas(v.size,v.size),c=canvas.getContext('2d',{alpha:false}),s=v.scale,px=1/s;
  c.fillStyle=INK.land;c.fillRect(0,0,v.size,v.size);
  c.lineCap='round';c.lineJoin='round';
  const list=v.keys.map(k=>tiles.get(k.join('/'))).filter(t=>t && !t.failed);
  const each=draw=>{for (const t of list) {
    const ox=(t.x0-v.x)*s+v.size/2,oy=(t.z0-v.z)*s+v.size/2;
    c.save();
    // Tiles carry a margin of their neighbours; each draws only its own square.
    c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(Math.floor(ox),Math.floor(oy),Math.ceil(ox+(t.x1-t.x0)*s)-Math.floor(ox),Math.ceil(oy+(t.z1-t.z0)*s)-Math.floor(oy));c.clip();
    c.setTransform(s,0,0,s,ox,oy);
    draw(t);
    c.restore();
  }};
  each(t=>{
    c.fillStyle=INK.green;c.fill(t.green);
    c.fillStyle=INK.park;c.fill(t.park);
    c.fillStyle=INK.runway;c.fill(t.runway);
    c.strokeStyle=INK.water;c.lineWidth=Math.max(3,1.2*px);c.stroke(t.river);
    c.fillStyle=INK.water;c.fill(t.water);
    // Houses come in over a range of scale, never at one step.
    if (s>.2) {c.globalAlpha=Math.min(1,(s-.2)/.12);c.fillStyle=INK.building;c.fill(t.building);if (s>.7) {c.strokeStyle=INK.edge;c.lineWidth=px;c.stroke(t.building);}c.globalAlpha=1;}
  });
  // Buildings of the finished ground, where Overture's footprints could not be had.
  if (s>.22 && !list.every(t=>t.whole)) for (const b of built.values()) {
    const ox=(b.x-v.x)*s+v.size/2,oy=(b.z-v.z)*s+v.size/2;
    if (ox>v.size || oy>v.size || ox<-400*s || oy<-400*s) continue;
    c.setTransform(s,0,0,s,ox,oy);
    c.fillStyle=INK.building;c.fill(b.path);
    if (s>.7) {c.strokeStyle=INK.edge;c.lineWidth=px;c.stroke(b.path);}
    c.setTransform(1,0,0,1,0,0);
  }
  const base=s>.1?0:s>.03?1:s>.008?2:3;
  each(t=>{
    if (s>.45) {c.strokeStyle=INK.path;c.lineWidth=1.2*px;c.setLineDash([4*px,3*px]);c.stroke(t.foot);c.setLineDash([]);}
    c.strokeStyle=INK.rail;c.lineWidth=Math.max(1.6,1.2*px);c.stroke(t.rail);
    // Case each deck separately, so a crossing doesn't read as a junction.
    for (const {level,paths} of t.roads) {
      for (let pass=0;pass<2;pass++) for (let k=base;k<5;k++) {
        if (!paths[k]) continue;
        c.strokeStyle=pass?INK.road[k]:INK.casing;
        c.globalAlpha=!pass?1:level<0?.5:k>=3 && t.roads.length>1?.7:1;
        c.lineWidth=Math.max(WIDTH[k],(.8+k*.8)*px)+(pass?0:level?3.4*px:2*px);
        c.stroke(paths[k]);
      }
    }
  });
  c.save();
  c.setTransform(s,0,0,s,v.size/2-v.x*s,v.size/2-v.z*s);
  paintCoverage(c,origin,s);
  c.restore();
  const half=v.size/2/s,inside=p=>Math.abs(p.x-v.x)<half && Math.abs(p.z-v.z)<half;
  const names=[];
  for (const n of list.flatMap(t=>t.names).filter(n=>inside(n) && n.len*s>26).sort((a,b)=>b.k-a.k || b.len-a.len)) {
    if (names.length>=140) break;
    if (!names.some(o=>o.t===n.t && Math.hypot(o.x-n.x,o.z-n.z)*s<150)) names.push(n);
  }
  const order='city town suburb village neighbourhood water';
  const places=list.flatMap(t=>t.places).filter(inside).sort((a,b)=>order.indexOf(a.c)-order.indexOf(b.c));
  const bitmap=canvas.transferToImageBitmap();
  postMessage({type:'raster',id:v.id,epoch,bitmap,x:v.x,z:v.z,scale:s,size:v.size,complete,names,places},[bitmap]);
}
self.onmessage=({data})=>{
  if (data.type==='net') {attachNet(data.port);line=true;}
  else if (data.type==='lines' && origin && data.epoch===epoch) streets(data);
  else if (data.type==='origin') {
    origin=data.origin;epoch=data.epoch;
    tiles.clear();pending.clear();views.clear();built.clear();
  } else if (data.type==='built' && data.epoch===epoch) {
    if (!data.rings) {built.delete(data.key);return;}
    const path=new Path2D();
    for (const ring of data.rings) {ring.forEach(([x,z],i)=>i?path.lineTo(x-data.x,z-data.z):path.moveTo(x-data.x,z-data.z));path.closePath();}
    built.set(data.key,{path,x:data.x,z:data.z});
    for (const v of views.values()) if (v.scale>.22 && !v.more && !v.keys?.every(k=>tiles.get(k.join('/'))?.whole)) v.more=setTimeout(()=>{v.more=0;if (views.get(v.id)===v) paint(v);},1500);
  } else if (data.type==='view' && origin && data.epoch===epoch) {
    const v={...data,timer:0};
    const old=views.get(v.id);
    if (old?.timer) clearTimeout(old.timer);
    if (old?.more) clearTimeout(old.more);
    views.set(v.id,v);
    v.keys=wanted(v);
    need(v.keys);
    if (ready(v)) {if (v.keys.every(k=>tiles.has(k.join('/')))) paint(v);else later(v);}
  }
};
