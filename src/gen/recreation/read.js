// Read: gathers the mapped recreation features of a tile, joined across map-tile seams, and
// turns each into observations.
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,centroid,insideShape,join} from './geometry.js';
import {readCourts,sportsOf} from './read-courts.js';
import {readDiamond} from './read-diamond.js';
import {FIELD,distinctFields,readCombined,readFields,readTrack} from './read-field.js';
import {findFields} from './find-fields.js';
import {readGolf} from '../golf/read.js';
import {discCourses} from '../golf/disc.js';
import {readPlayground} from './read-playground.js';
import {readSwimming} from './read-swimming.js';
import {readApron} from './plan-pool.js';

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
  const v=tile.vectors,near=p=>overlaps(p.box,tile.padded),pitches=joinParts(v.pitches.filter(near)),out={pads:[],diamonds:[],fields:[],tracks:[],playgrounds:[],pools:[],golf:null,rinks:[],skates:[],minor:[],dogParks:[],splash:[]};
  const rest=[];
  for (const p of settleOpen(pitches)) {
    const tags=sportsOf(p.sport);
    if (tags.some(t=>t==='baseball' || t==='softball')) {
      const obs=areaOf(p)>700 && readDiamond(tile,p);
      if (obs) out.diamonds.push({obs,pitch:p});else out.minor.push({pitch:p,tags});
      // A field laid out over the outfield is mapped as a second sport of one pitch.
    }
    else if (tags.some(t=>/skating|hockey/.test(t) && t!=='field_hockey')) {if (areaOf(p)>250) out.rinks.push(p);}
    else if (tags.some(t=>['skateboard','skateboarding','skatepark'].includes(t))) {if (areaOf(p)>60) out.skates.push(p);}
    else rest.push(p);
  }
  const fieldIds=new Set();
  for (const p of rest) if (p.kind!=='track') for (const f of readFields(tile,p)) {out.fields.push(f);fieldIds.add(String(p.id));}
  const known=new Set(Object.keys(FIELD));
  for (const p of rest) if (p.kind!=='track' && !fieldIds.has(String(p.id))) {const tags=sportsOf(p.sport);if (tags.length && !tags.some(t=>known.has(t))) out.minor.push({pitch:p,tags});}
  out.fields=distinctFields([...out.fields,...findFields(tile)]);
  out.fields.push(...readCombined(tile,out.fields));
  out.pads=readCourts(tile,rest.filter(p=>p.kind!=='track' && !fieldIds.has(String(p.id))));
  const seenTracks=[];
  for (const p of [...pitches.filter(q=>q.kind==='track'),...v.landmarks.filter(f=>f.kind==='track' && f.outer)]) {
    if (/bmx|motor|horse|cycling|karting/.test(p.sport ?? '')) continue;
    const t=readTrack(tile,p,out.fields);
    if (t && !seenTracks.some(q=>Math.hypot(q.x-t.x,q.z-t.z)<20)) {seenTracks.push(t);out.tracks.push(t);}
  }
  const grounds=joinParts(v.playgrounds.filter(near));
  for (const p of grounds) {
    if (grounds.some(q=>q!==p && areaOf(q)>areaOf(p) && insideShape(...centroid(p.outer),q))) continue;
    const obs=readPlayground(tile,p);
    if (obs) (/splash/.test(p.equipment ?? '')?out.splash:out.playgrounds).push(obs);
  }
  for (const p of joinParts(v.pools.filter(near))) {
    const area=areaOf(p),[cx,cz]=centroid(p.outer);
    if (area<6 || area>4000) continue;
    out.pools.push({id:p.id,ring:p.outer,isPublic:area>95 || besideLargeBuilding(tile,cx,cz),swim:readSwimming(tile,p),apron:readApron(tile,p.outer)});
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
