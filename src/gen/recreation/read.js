// Read: gathers the mapped recreation features of a tile, joined across map-tile seams, and
// turns each into observations.
import {overlaps} from '../../data/geography.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {areaOf,boundsOf,centroid,insideShape,join,rectFrame} from './geometry.js';
import {readCourts,sportsOf} from './read-courts.js';
import {readDiamond} from './read-diamond.js';
import {FIELD,distinctFields,readCombined,readFields,readTrack} from './read-field.js';
import {findFields} from './find-fields.js';
import {findByGoals,goalPairs} from './find-goals.js';
import {findPlay} from './find-play.js';
import {findBlacktops} from './read-games.js';
import {findCourts} from './find-courts.js';
import {findDiamonds} from './find-diamonds.js';
import {venueClaims} from '../venues/find.js';
import {readGolf} from '../golf/read.js';
import {discCourses} from '../golf/disc.js';
import {readPlayground} from './read-playground.js';
import {readSwimming} from './read-swimming.js';
import {readApron} from './plan-pool.js';
import {fitPools} from './fit-pool.js';
import {fitted} from './fit-outline.js';
import {findRinks,iceGame,looksLikeRink,readRink,rinkSized} from './read-rink.js';

/** The same feature can arrive in pieces, one per map tile. */
export function joinParts(list) {
  const byId=new Map();
  for (const p of list) {const k=`${p.id}:${p.kind}`;if (!byId.has(k)) byId.set(k,[]);byId.get(k).push(p);}
  const out=[];
  for (const parts of byId.values()) {
    if (parts.length===1) {out.push(parts[0]);continue;}
    const merged=join(parts);
    if (merged.length>2) out.push(...parts);
    else for (const m of merged) out.push({...parts[0],outer:m.outer,holes:m.holes,box:boundsOf(m.outer)});
  }
  return out;
}

/** Features with the parts a map tile's border cut off them, wherever those lie. */
function wholeParts(tile,list) {
  const ev=evidenceOf(tile);
  return joinParts(list.flatMap(p=>{
    const s=p.id!=null && p.source!=='open'?ev.shape(p):null;
    return s && s.parts.length>1?s.parts.map(q=>({...p,outer:q.outer,holes:q.holes ?? [],box:boundsOf(q.outer)})):[p];
  }).filter((p,i,all)=>all.findIndex(q=>q.id===p.id && q.kind===p.kind && q.box.every((v,k)=>Math.abs(v-p.box[k])<.5))===i));
}

/** An unlabelled pitch inside a mapped one adds its lines to it or says nothing new. */
export function settleOpen(pitches) {
  const open=pitches.filter(p=>p.source==='open');
  if (!open.length) return pitches;
  const drop=new Set(),extra=new Map();
  for (const p of open) {
    const c=centroid(p.outer),a=areaOf(p),host=pitches.find(q=>q!==p && !drop.has(q) && areaOf(q)>a && insideShape(...c,q));
    if (!host) continue;
    drop.add(p);
    if (/tennis/.test(host.sport) && a>55 && a<110) extra.set(host,'pickleball');
  }
  return pitches.filter(p=>!drop.has(p)).map(p=>extra.has(p) && !/pickleball/.test(p.sport)?{...p,sport:`${p.sport};pickleball`}:p);
}

export function readRecreation(tile) {
  const steps=readSteps(tile);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}
/** The same in pieces: the ground stage yields between them (world/turns.js). */
export function* readSteps(tile) {
  const v=tile.vectors,near=p=>overlaps(p.box,tile.padded),mapped=wholeParts(tile,v.pitches),found=findCourts(tile,mapped);
  yield;
  const seen=[...mapped,...found,...findRinks(tile,[...mapped,...found])];
  yield;
  const every=[...seen,...findDiamonds(tile,seen)];
  yield;
  // What is mapped as one block over a ballpark is its bowl, which the venue kit builds: no roof.
  const bowls=venueClaims(tile),roofs=(v.built ?? v.nearBuildings).filter(b=>b.outer && !bowls.has(b.id) && b.solid!==false && (b.minHeight ?? 0)<2),
    // A pitch with a hall about its size over its middle is indoors or on the roof: nothing of it is at ground. (A stadium's bowl is far larger.)
    indoor=p=>{const [cx,cz]=centroid(p.outer),a=areaOf(p);return roofs.some(b=>{if (!(cx>b.box[0] && cx<b.box[2] && cz>b.box[1] && cz<b.box[3])) return false;const A=areaOf({outer:b.outer,holes:[]});return A>a*.6 && A<a*3 && insideShape(cx,cz,{outer:b.outer,holes:[]});});},
    pitches=every.filter(p=>near(p) && !indoor(p)),out={pads:[],diamonds:[],fields:[],tracks:[],playgrounds:[],pools:[],golf:null,rinks:[],skates:[],minor:[],dogParks:[],splash:[]};
  const rest=[];
  for (const p of settleOpen(pitches)) {
    const tags=sportsOf(p.sport);
    if (tags.some(t=>t==='baseball' || t==='softball')) {
      const obs=areaOf(p)>700 && readDiamond(tile,p);
      if (obs) out.diamonds.push({obs,pitch:p});else out.minor.push({pitch:p,tags});
      // A field laid out over the outfield is mapped as a second sport of one pitch.
    }
    // Hockey on grass the size of a football pitch is field hockey; an unlabelled rounded sheet of rink size is a rink.
    else if (iceGame(tags) && !(tags.includes('hockey') && !rinkSized(rectFrame(p.outer)) && areaOf(p)>2000) || !tags.length && p.source==='open' && looksLikeRink(tile,p)) {const o=readRink(tile,p,tags);if (o) out.rinks.push(o);}
    // A pitch the map gives no game that holds a skinned infield the picture fits well is a ball diamond.
    else if ((!tags.length || tags.includes('multi')) && areaOf(p)>2200 && rectFrame(p.outer).hu<80 && (()=>{const obs=readDiamond(tile,p);if (obs?.sure && obs.score>1.1) {out.diamonds.push({obs,pitch:{...p,sport:'baseball'}});return true;}return false;})()) {}
    else if (tags.some(t=>['skateboard','skateboarding','skatepark'].includes(t))) {if (areaOf(p)>60) out.skates.push(fitted(tile,p,5));}
    else rest.push(p);
  }
  const fieldIds=new Set();
  for (const p of rest) if (p.kind!=='track') for (const f of readFields(tile,p)) {out.fields.push(f);fieldIds.add(String(p.id));}
  const known=new Set(Object.keys(FIELD));
  for (const p of rest) if (p.kind!=='track' && !fieldIds.has(String(p.id))) {const tags=sportsOf(p.sport);if (tags.length && !tags.some(t=>known.has(t))) out.minor.push({pitch:p,tags});}
  yield;
  const diamonds=out.diamonds.map(({pitch})=>rectFrame(pitch.outer));
  // Painted fields outrank ones told by their goals, so where there are goals the paint is looked for as far as they could matter.
  const pairs=goalPairs(tile),painted=findFields(tile,pairs.length?140:undefined);
  out.fields=distinctFields([...out.fields,...painted]);
  out.fields.push(...findByGoals(tile,pairs,[...out.fields.map(f=>f.frame),...diamonds,...every.filter(p=>p.kind!=='track').map(p=>rectFrame(p.outer))]));
  out.fields=out.fields.filter(f=>!f.found || overlaps(boundsOf(f.outer),tile.padded));
  out.fields.push(...readCombined(tile,out.fields));
  // Courts are read with all their neighbours, near or not: a complex has one paint and shares its fences.
  const around=settleOpen(every).filter(p=>p.kind!=='track' && !fieldIds.has(String(p.id)) && overlaps(p.box,tile.bounds.map((q,i)=>i<2?q-150:q+150)) && !sportsOf(p.sport).some(t=>/baseball|softball|skat/.test(t)));
  out.pads=readCourts(tile,around).filter(pad=>overlaps(boundsOf(pad.frame.rect(-pad.frame.hu,-pad.frame.hv,pad.frame.hu,pad.frame.hv)),tile.padded));
  const seenTracks=[];
  // One oval can be mapped twice, and cut where map tiles meet: the largest outline speaks, and what lies on it says nothing more.
  const ovals=[...pitches.filter(q=>q.kind==='track'),...joinParts(v.landmarks.filter(f=>f.kind==='track' && f.outer).map(f=>({...f,holes:f.holes ?? []})))].sort((a,b)=>areaOf({outer:b.outer,holes:[]})-areaOf({outer:a.outer,holes:[]}));
  for (const p of ovals) {
    if (/bmx|motor|horse|cycling|karting/.test(p.sport ?? '')) continue;
    const t=readTrack(tile,p,out.fields);
    if (t && !seenTracks.some(q=>Math.hypot(q.x-t.x,q.z-t.z)<Math.max(20,q.straight+q.outer*.6))) {seenTracks.push(t);out.tracks.push(t);}
  }
  const grounds=wholeParts(tile,v.playgrounds).filter(near);
  for (const p of grounds) {
    if (grounds.some(q=>q!==p && areaOf(q)>areaOf(p) && insideShape(...centroid(p.outer),q))) continue;
    // Keep pad vertices registered with mapped entrances, walks and equipment.
    const obs=readPlayground(tile,p);
    if (obs) (/splash/.test(p.equipment ?? '')?out.splash:out.playgrounds).push(obs);
  }
  const measured=findPlay(tile,[...grounds,...every]);
  out.playgrounds.push(...measured);
  const beds=measured.map(({shape})=>({...shape,box:boundsOf(shape.outer)}));
  out.blacktops=findBlacktops(tile,grounds.concat(beds),every);
  yield;
  const pools=joinParts(v.pools.filter(near)).filter(p=>{
    const area=areaOf(p),[cx,cz]=centroid(p.outer);
    // A blue court seen from above is sometimes mapped as water; a pool inside a building is indoors.
    return area>=6 && area<=4000 && !every.some(q=>q.kind==='pitch' && /tennis|pickleball|basketball|volleyball/.test(q.sport) && insideShape(cx,cz,q)) &&
      !roofs.some(b=>cx>b.box[0] && cx<b.box[2] && cz>b.box[1] && cz<b.box[3] && areaOf({outer:b.outer,holes:[]})>area*1.1 && insideShape(cx,cz,{outer:b.outer,holes:[]}));
  });
  const isPublic=p=>areaOf(p)>95 || besideLargeBuilding(tile,...centroid(p.outer));
  for (const group of fitPools(tile,pools,{isPublic})) for (const p of group.pools) {
    const shape={outer:p.ring,holes:[]};
    out.pools.push({id:p.id,ring:p.ring,isPublic:group.isPublic,group:group.deck || group.pools.length>1?group.id:null,deck:group.deck,seen:p.seen,
      swim:readSwimming(tile,shape),apron:group.deck?{width:0,l:150}:readApron(tile,p.ring)});
  }
  out.golf=readGolf(tile,joinParts);
  out.disc=discCourses(tile,joinParts);
  out.dogParks=joinParts((v.grounds ?? []).filter(p=>p.kind==='dog_park' && near(p)));
  return out;
}

function besideLargeBuilding(tile,x,z) {
  let best=null,reach=45;
  for (const b of tile.vectors.nearBuildings) {
    const d=Math.hypot(Math.max(b.box[0]-x,0,x-b.box[2]),Math.max(b.box[1]-z,0,z-b.box[3]));
    if (d<reach && (b.area ?? 0)>60) {reach=d;best=b;}
  }
  return Boolean(best && (best.area>520 || best.levels>3 || /apartments|hotel|commercial|school/.test(best.class ?? best.kind ?? '')));
}
