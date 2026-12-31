// Design of one house relative to its own floor (y=0): wings, roof pieces, garage
// and entry. Needs no terrain. Measured roofs choose the pieces where they are trusted.
import {solid,ridgeOf,SIDE,within,mappedForm,mappedProfile} from './roof.js';
import {decompose} from './wings.js';
import {wallFaces,runs} from './faces.js';
import {nearestOnLine,inside,area} from './poly.js';
import {fitRoofs} from './rooffit.js';
import {closeEnds} from './roofends.js';
import {addBay,addBrow,addDormers,addFrontGable,addPorch} from './entryplan.js';
import {composeFront} from './newfront.js';
import {readEvidence} from '../ground/evidence.js';
import {approach,bayCentre,singleLane} from './frontage.js';
import {rng} from '../../core/rng.js';
import {beside} from './claims.js';

export const STOREY=2.74;
export const eaveFor=storeys=>storeys===1?2.74:storeys===1.5?4.08:storeys===2.5?6.3:storeys*STOREY+.14;
export const storeysFor=(eave,slab=false)=>eave<(slab?4.7:3.5)?1:eave<4.75?1.5:eave<6.75?2:eave<7.7?2.5:Math.min(4,Math.round((eave-.1)/2.85));
/** Height of a finished floor over its own door grade. */
export const floorLift=slab=>slab?.14:.34;

/** Floors of one mass. attic: rooms in a steep roof, lit where its gable ends are tall enough. */
export function floorsFor(storeys,attic=false) {
  if (attic) return [{y:0,sill:.78,head:2.1},{y:2.62,sill:.6,head:1.85,attic:true}];
  if (storeys===1.5) return [{y:0,sill:.45,head:1.2,short:true},{y:1.3,sill:.95,head:2.25}];
  const out=[];
  for (let k=0;k<Math.floor(storeys);k++) out.push({y:k*STOREY,sill:.78,head:2.1});
  return out;
}

/** Facade runs on the street side, outermost first: {side,u0,v0 (left end),ru,rv,nu,nv,len,reach,solid,rot}. */
export function frontRuns(flat,front) {
  const out=[];
  for (const face of wallFaces(flat)) {
    if (face.side!==front) continue;
    const l=face.line,[fu,fv]=SIDE[front];
    for (const r of runs(face)) {
      if (r.s1-r.s0<1.2) continue;
      const mid=(r.s0+r.s1)/2;
      out.push({side:front,solid:face.solid,u0:l.u+l.ru*r.s0,v0:l.v+l.rv*r.s0,ru:l.ru,rv:l.rv,nu:l.nu,nv:l.nv,len:r.s1-r.s0,
        reach:(l.u+l.ru*mid)*fu+(l.v+l.rv*mid)*fv,rot:flat[face.solid].rot});
    }
  }
  return out.sort((a,b)=>b.reach-a.reach);
}

/** 0..1: how much the ground in front of a stretch of wall looks like a driveway. */
function pavedInFront(tile,f,run,s0,s1,drives) {
  const evidence=tile.imagery?.color?readEvidence(tile):null;
  let n=0,hard=0,known=0;
  for (let o=1.5;o<11;o+=1.6) for (let k=0;k<4;k++) {
    const s=s0+(s1-s0)*(k+.5)/4,[x,z]=f.world(run.u0+run.ru*s+run.nu*o,run.v0+run.rv*s+run.nv*o);
    n++;
    if (drives.some(d=>{const h=nearestOnLine(x,z,d.points);return h && h.d<2.2;})) {hard++;known++;continue;}
    if (!evidence) continue;
    known++;
    hard+=evidence.paved(x,z);
  }
  return known>n*.5?hard/known:.35;
}

export function chooseGarage(list,{tile,f,area,old,hasDetached,drives,random,hint,year=1975,row=false}) {
  if (area<(old?185:row?48:year>=1985?90:112) || hasDetached && area<230) return null;
  // Before cars there was no garage in the house; a drive goes by it to the yard.
  if (year<1928 && !(hint?.strong && area>260)) return null;
  let best=null;
  const reachMax=list[0]?.reach ?? 0,total=list.reduce((s,r)=>s+r.len,0);
  for (const run of list) {
    if (run.len<3.5) continue;
    const h=hint?.strong?approach(hint,...f.world(run.u0,run.v0),...f.dir(run.nu,run.nv)):null;
    const late=year>=1985 && !row,two=run.len>=6 && area>(late?105:138),three=run.len>=10.2 && area>265 && total>run.len+3.5;
    const split=two && random()<(late?.24:.16),lone=!list.some(q=>q!==run && q.len>=2.1);
    // Four in five homes built since the eighties have a garage for two cars or more (Census Bureau, Characteristics of New Housing).
    const single=h && (singleLane(hint) && !(late && two) || lone && run.len<(late?7.3:7.8));
    const pair=split && (!h || run.len>=(lone?8.6:6.7));
    const doors=single?[2.74]:three && (!h || hint.house>=7.6)?[4.88,2.6]:pair?[2.6,2.6]:two?[4.88]:[2.74];
    const w=doors.reduce((s,d)=>s+d,0)+(doors.length-1)*.5;
    if (total-w<2.2 || run.len<w+.8) continue;
    const wing=run.len<w+3.4,at=h && bayCentre(run.len,w,h.s,lone);
    if (h && at===null) continue;
    for (const c of at!==null?[at]:wing?[run.len/2]:[.75+w/2,run.len-.75-w/2]) {
      const [gx,gz]=f.world(run.u0+run.ru*c,run.v0+run.rv*c);
      const off=h?Math.hypot(c-h.s,(h.out-2)*.7):hint?.strong?Math.hypot(gx-hint.x,gz-hint.z):0;
      const paved=hint?.strong?Math.max(.22,1-off/9):pavedInFront(tile,f,run,c-w/2,c+w/2,drives);
      // Keep the same draw per end so fitting a bay doesn't reroll the roof.
      const tie=h && !wing?Math.max(random(),random()):random();
      const score=paved*(hint?.strong?4.5:3)+(wing && reachMax-run.reach<3?1.1:0)+(reachMax-run.reach<.5?.35:-.1*(reachMax-run.reach))+(two?.4:0)+tie*.3+(h?.dot ?? 0);
      if (!best || score>best.score) best={score,run,s:c,w,doors,paved,wing,off};
    }
  }
  // A mapped or seen drive that does not reach the door means the door is elsewhere or not there: never a door onto the lawn.
  // Since the eighties nine homes in ten have one; where nothing is known of a drive the odds say there is.
  if (!best || best.paved<(year>=1985 && !row && !drives.length && !hint?.strong && !hasDetached?.06:.22) && (best.score<1.6 || drives.length || hint?.strong)) return null;
  // The drive goes round to a side or the back: so does the door.
  if (hint?.strong && best.off>8.5) {const [dx,dz]=f.dir(best.run.nu,best.run.nv);if (dx*hint.nx+dz*hint.nz<.35) return {round:true};}
  return best;
}

export function chooseDoor(list,garage,{old,symmetric,random,year=1975,tall=false,centre=false}) {
  let best=null;
  for (const run of list) {
    // The narrow front bump of an old house is its porch, and the door is behind it.
    const porch=old && list.some(q=>q!==run && run.reach-q.reach>1 && run.reach-q.reach<3.5) && run.len>1.9?.7:0;
    // Centre doors came with the colonial revival; the narrow houses before it had theirs at one side.
    const centred=tall && year>1916 && (year<1988 || centre) && !(garage && garage.run===run) && run.len>8 && run.len<15.5,sided=old && !centred && run.len>5.5 && run.len<11.5;
    const parts=garage && garage.run===run?[[.3,garage.s-garage.w/2-.55],[garage.s+garage.w/2+.55,run.len-.3]]:[[.3,run.len-.3]];
    for (const [a,b] of parts) {
      const len=b-a;
      if (len<1.5) continue;
      // The entry sits beside the garage, or in the middle of a symmetric front.
      const beside=garage?[a+.9+Math.min(.5,len*.1),b-.9-Math.min(.5,len*.1)]:[a+1.2,b-1.2,(a+b)/2];
      for (const s of symmetric || len<3.4?[(a+b)/2]:[...beside,(a+b)/2]) {
        if (s<a+.65 || s>b-.65) continue;
        let score=Math.min(len,7)*.12+random()*.12-(run.rot?.2:0)+porch+(centred && Math.abs(s-run.len/2)<.6?.8:0)-(sided && Math.abs(s-run.len/2)<run.len*.17?.35:0);
        if (garage) {
          const gx=garage.run.u0+garage.run.ru*garage.s,gz=garage.run.v0+garage.run.rv*garage.s;
          const d=Math.hypot(run.u0+run.ru*s-gx,run.v0+run.rv*s-gz);
          score-=Math.abs(d-(garage.w/2+2.2))*.09;
        } else score-=Math.abs(s-run.len/2)*(symmetric?.2:old?.02:.06)+.08*((list[0].reach-run.reach)>4);
        if (!best || score>best.score) best={score,run,s,free:[a,b]};
      }
    }
  }
  return best;
}
/**
 * An opening chosen on the outline, moved onto the wall that stands there now: the survey may have set the front back from the line that
 * was drawn round a porch or an eave. point: {run, s}; half: half its width. false where no wall within reach has room.
 */
function hang(walls,point,half) {
  const {run,s}=point,u=run.u0+run.ru*s,v=run.v0+run.rv*s;
  let best=null;
  for (const r of walls) {
    const {l}=r;
    if (l.nu*run.nu+l.nv*run.nv<.9 || r.s1-r.s0<half*2+.2) continue;
    const out=(u-l.u)*l.nu+(v-l.v)*l.nv,at=(u-l.u)*l.ru+(v-l.v)*l.rv,c=Math.max(r.s0+half+.1,Math.min(r.s1-half-.1,at)),off=Math.abs(out)+Math.abs(c-at)*1.3;
    if (off<3.4 && (!best || off<best.off)) best={off,c,r,l,solid:r.solid};
  }
  if (!best) return false;
  const {l,r,c,solid:i}=best,len=r.s1-r.s0,u0=l.u+l.ru*r.s0,v0=l.v+l.rv*r.s0,[fu,fv]=SIDE[run.side];
  point.run={...run,solid:i,u0,v0,ru:l.ru,rv:l.rv,nu:l.nu,nv:l.nv,len,reach:(u0+l.ru*len/2)*fu+(v0+l.rv*len/2)*fv};point.s=c-r.s0;
  if (point.free) point.free=[.3,len-.3];
  return true;
}
export const anchor=(run,s)=>({side:run.side,u:run.u0+run.ru*s,v:run.v0+run.rv*s,nu:run.nu,nv:run.nv});

/** Stretches of wall down to the ground that lie in one plane, whichever roofs they carry: [{l (line), s0, s1, solid}]. */
function stretches(faces) {
  const out=[];
  for (const f of faces) {
    const l=f.line,own=out.find(w=>w[0].l.nu*l.nu+w[0].l.nv*l.nv>.99 && Math.abs((l.u-w[0].l.u)*l.nu+(l.v-w[0].l.v)*l.nv)<.03),t=own?(l.u-own[0].l.u)*l.ru+(l.v-own[0].l.v)*l.rv:0,list=runs(f).map(r=>({l:own?own[0].l:l,s0:r.s0+t,s1:r.s1+t,solid:f.solid,most:r.s1-r.s0}));
    if (own) own.push(...list);else if (list.length) out.push(list);
  }
  return out.flatMap(w=>w.sort((a,b)=>a.s0-b.s0).reduce((o,r)=>{
    const last=o.at(-1);
    if (last && r.s0-last.s1<.06) {last.s1=Math.max(last.s1,r.s1);if (r.most>last.most) {last.most=r.most;last.solid=r.solid;}} else o.push(r);
    return o;
  },[]));
}
/** Whether a wall stands at an anchor, as wide as the opening. */
const standing=(walls,a,half)=>walls.some(({l,s0,s1})=>{
  const s=(a.u-l.u)*l.ru+(a.v-l.v)*l.rv;
  return l.nu*a.nu+l.nv*a.nv>.9 && Math.abs((a.u-l.u)*l.nu+(a.v-l.v)*l.nv)<.1 && s-half>s0-.05 && s+half<s1+.05;
});
/** The run of a front nearest to a spot of the plan, and where on it that is. */
function doorNear(list,[u,v]) {
  let best=null;
  for (const run of list) {
    if (run.len<1.5) continue;
    const s=Math.max(.65,Math.min(run.len-.65,(u-run.u0)*run.ru+(v-run.v0)*run.rv)),d=Math.hypot(run.u0+run.ru*s-u,run.v0+run.rv*s-v);
    if (!best || d<best.d-.01) best={d,run,s,free:[.3,run.len-.3]};
  }
  return best;
}
/** The garage door in the side or back wall that the drive runs up to: a drive never ends at a blank wall. */
function garageAside(runsOn,o,random) {
  const [u,v]=o.f.localDir(o.hint.nx,o.hint.nz),g=chooseGarage(runsOn(Math.abs(u)>Math.abs(v)?u>0?0:2:v>0?1:3),{...o,random});
  return g && !g.round?g:null;
}
/**
 * Garage and door of a house front. Drives and walks are laid to them from every tile that sees the house, so they are chosen from what all
 * of these have (outline, drives, the map) and on random streams of their own: never from the roof one tile has measured.
 * o: as for designHouse, with seed (the house's), tall (the map says two floors) and entry (u, v of a door that is settled already).
 */
export function chooseEntry(list,o,runsOn=null) {
  const own=salt=>rng(((o.seed ?? 0)^salt)>>>0),found=o.noGarage?null:chooseGarage(list,{...o,random:own(0x6a09)}),garage=found?.round?null:found,random=own(0xbb67),symmetric=!garage && Boolean(o.tall) && random()<.6;
  return {garage,aside:found?.round && o.year>=1955 && !o.row && runsOn?garageAside(runsOn,o,own(0x6a09)):null,symmetric,door:o.entry && doorNear(list,o.entry) || chooseDoor(list,garage,{old:o.old,symmetric,random,year:o.year,tall:Boolean(o.tall),centre:Boolean(o.look?.centre)})};
}
const wingsOf=({reg,skew})=>{const dec=skew ?? (reg.orthogonal?decompose(reg.local):null);return dec && dec.coverage>=(skew?.88:.95)?dec.wings:null;};
const flatRuns=wings=>{const flat=wings.map(w=>solid({rect:w.rect,rot:w.rot,eave:3,type:'flat'}));return side=>frontRuns(flat,side);};
/** The same for a house that is not built from wings (a flat roof): {door, garage} as anchors, or null. */
export function entryOf(o) {
  const wings=wingsOf(o),runsOn=wings && flatRuns(wings),list=runsOn?.(o.front);
  if (!list?.length) return null;
  const {garage,aside,door}=chooseEntry(list,o,runsOn),g=garage ?? aside;
  return door && {door:anchor(door.run,door.s),garage:g && {...anchor(g.run,g.s),w:g.w}};
}

/**
 * o: {reg, f (frame), front, massing, district, model, style, area, random, tile, old, hasDetached, drives, obs, lift, skew}
 * -> design, or null when the outline gives no wings.
 */
export function designHouse(o) {
  const {front,massing,district,random,area,old,obs}=o,wings=wingsOf(o);
  if (!wings) return null;
  const runsOn=flatRuns(wings),list=runsOn(front);
  if (!list.length) return null;
  // garage: in the front. aside: in another wall, where the front is composed as if there were none.
  const entry=chooseEntry(list,o,runsOn),{symmetric}=entry;
  // Heights over the floor rather than over the ground.
  const seen=obs?.good?{...obs,eave:obs.eave-o.lift,ridge:obs.ridge-o.lift,planes:obs.planes.map(p=>({...p,c:p.c-o.lift})),dots:obs.dots?.map(([u,v,y])=>[u,v,y-o.lift])}:null;
  let {storeys}=massing;
  const m=wings[0].rect,W=m[2]-m[0],D=m[3]-m[1],short=Math.min(W,D),ratio=Math.max(W,D)/short;
  const alongFront=front%2===1?'u':'v',across=alongFront==='u'?'v':'u',longAxis=W>=D?'u':'v';
  let axis=seen?.axis ?? (ratio>1.16?longAxis:old && area<150?across:alongFront);
  // A roof no survey saw is most likely that of the houses about it.
  const {like}=o,odds=like?like.hip**2/(like.hip**2+(1-like.hip)**2):district.hip;
  if (!seen && like && like.across!==null && Math.abs(like.across-.5)>.15) axis=like.across>.5?across:alongFront;
  let hipped=random()<odds && massing.form!=='cape';
  let slope=(like?.slope ?? district.pitch)*(.94+Math.round(random()*3)*.05);
  // Rooms in the roof need the height for them.
  const attic=massing.form==='cape',maxRise=attic?4.1:storeys<=1?3.1:3.5;
  if (attic) slope=Math.max(slope,.72);
  // The type of the house has its own roof, where nobody measured or mapped one.
  const own=!seen && !mappedForm(o.b) && o.look?.roof;
  if (own) {
    hipped=own.hip;slope=like?.slope?(like.slope+own.slope)/2:own.slope*(.94+(slope*100%7)/50);
    if (own.across!==null) axis=own.across?across:alongFront;
  }
  slope=Math.min(slope,maxRise/((own?(axis==='u'?D:W):short)/2));
  if (o.style.roofCode===1) slope=Math.min(slope,.42);
  if (seen && seen.pitch>7) slope=Math.max(.1,Math.min(1.5,Math.round(Math.tan(seen.pitch*Math.PI/180)*24)/24));
  const form=!seen && mappedForm(o.b);
  const profile=form && mappedProfile(o.b,form,o.f,wings[0],slope,maxRise);
  if (profile) ({axis,hipped,slope}=profile);
  let eave=eaveFor(storeys);
  const ov=o.look?.over ?? district.over;
  if (seen) eave=Math.max(2.2,seen.eave+slope*Math.min(.6,ov)*.5);
  else if (massing.mapped) {
    const now=eave+slope*short/2*.45;
    eave+=Math.max(-.12,Math.min(.35,(massing.mapped-now)*.5));
  }
  const solids=[finish(solid({rect:m.slice(),rot:wings[0].rot,eave,slope,axis,type:profile?.type ?? 'gable',
    rise:profile?.rise,hip:hipped?[true,true]:[false,false],hipped,storeys,main:true}))];
  if (profile && o.b.height>0) {
    // A mapped total height includes the roof. Do not lower a wall
    // through the top floor if its stated height contradicts its count.
    const target=o.b.height-o.lift-(ridgeOf(solids[0])-eave);
    if (target>=Math.max(2.45,eaveFor(storeys)-.45) && target<=eaveFor(storeys)+1.25) {
      eave=target;
      solids[0]=solid({...solids[0],eave});
    }
  }
  function finish(s) {
    // A ridge end that meets its other half (joins) is a plain end: no hip, no overhang.
    if (s.joins?.length && s.type==='gable' && s.hip) {
      const ends=s.axis==='u'?[2,0]:[3,1],hip=s.hip.map((h,k)=>h && !s.joins.includes(ends[k]));
      s={...s,hip,hipped:hip[0] || hip[1]};
    }
    // Overhangs follow the piece: eaves overhang more than rakes; ends buried in a parent have none.
    const r=s.hipped?ov:Math.min(ov,o.look?.rake ?? (o.look?.brackets?.62:.32)),over=s.type==='shed'?[ov,ov,ov,ov]:s.type==='flat'?[.2,.2,.2,.2]:s.axis==='u'?[r,ov,r,ov]:[ov,r,ov,r];
    if (s.type!=='shed' && s.hip) {
      const [a,b]=s.axis==='u'?[2,0]:[3,1];
      if (s.hip[0]) over[a]=ov;if (s.hip[1]) over[b]=ov;
    }
    if (s.buried!==undefined && s.buried!==null) over[s.buried]=0;
    for (const j of s.joins ?? []) over[j]=0;
    if (s.type==='shed' && s.buried!==undefined && s.buried!==null) for (const q of [(s.buried+1)%4,(s.buried+3)%4]) over[q]=Math.min(.25,ov);
    return solid({...s,over});
  }
  const gWing=(entry.garage ?? entry.aside)?.run.solid ?? -1;
  wings.slice(1).forEach((w,i)=>{
    const k=i+1,p=w.parent>=0?solids[w.parent]:null;
    if (form==='flat') {
      solids.push(finish(solid({rect:w.rect.slice(),rot:w.rot,eave,slope:0,axis,type:'flat',storeys,parent:w.parent,side:w.side})));
      return;
    }
    if (w.rot || p?.rot) {
      const cw=w.rect[2]-w.rect[0],cd=w.rect[3]-w.rect[1],st=p?.storeys ?? storeys,span=Math.min(cw,cd);
      solids.push(finish(solid({rect:w.rect.slice(),rot:w.rot,eave:p?.eave ?? eave,slope:Math.min(slope,(ridgeOf(solids[0])-eave)/(span/2)),axis:cw>=cd?'u':'v',type:'gable',
        hip:hipped?[true,true]:[false,false],hipped,storeys:st,parent:w.parent,side:w.side,buried:p?(w.side+2)%4:null})));
      return;
    }
    const c=w.core,cw=c[2]-c[0],cd=c[3]-c[1],share=cw*cd/area;
    const side=w.side ?? 0,normalU=side%2===0,depth=normalU?cw:cd,width=normalU?cd:cw;
    let low=false;
    if (p && p.storeys>=1.5) low=p.storeys>2 && share<.4 || k===gWing && random()<.82 || share<.16 && (side+2)%4===front || share<.09 || p.low;
    if (p && p.low) low=true;
    const st=low?1:p?p.storeys:storeys,e=low?Math.min(eaveFor(1),p?p.eave:9):p?p.eave:eave;
    let rect=c.slice(),s=slope,ax,type='gable',hip=false,rise=null;
    if (!p) {ax=cw>=cd?'u':'v';hip=hipped;}
    else {
      const cross=p.axis==='u'?!normalU:normalU,parentRise=ridgeOf(p)-p.eave;
      if (cross) {
        ax=normalU?'u':'v';
        const rises=s*width/2;
        // Since the eighties the garage that stands before a house has had its own gable to the street.
        const showy=side===front && depth>.9 && /several|double/.test(o.look?.gables ?? '');
        if (!showy && low && (depth<2.6 || width>depth*2.4 && width>7) || !low && depth<1.1 && width>7.5) {
          type='shed';rise=(side+2)%4;
          s=low?Math.min(.3,(p.eave-e-.35)/Math.max(.8,depth)):Math.min(slope,.5/depth);
        } else {
          hip=hipped && random()<.7 || p.hipped && k===gWing;
          if (!low && rises>parentRise*.97) s=Math.max(slope*.62,parentRise*.97/(width/2));
          if (low) s=Math.min(s,Math.max(.22,(p.eave-e+parentRise*.3)/(width/2)));
        }
      } else {
        ax=p.axis;
        hip=p.hipped || hipped;
        if (!low && s*width/2>parentRise) s=parentRise/(width/2);
        if (depth<1.2 && width<6) {type='shed';rise=(side+2)%4;s=.3;}
      }
      const ext=low || type==='shed'?.02:cross?(normalU?p.rect[2]-p.rect[0]:p.rect[3]-p.rect[1])/2:p.hipped?width/2+.1:.02;
      const back=(side+2)%4;
      if (back===0) rect[2]=Math.min(p.rect[2],rect[2]+ext);
      else if (back===1) rect[3]=Math.min(p.rect[3],rect[3]+ext);
      else if (back===2) rect[0]=Math.max(p.rect[0],rect[0]-ext);
      else rect[1]=Math.max(p.rect[1],rect[1]-ext);
    }
    const hips=hip && type==='gable'?[true,true]:[false,false];
    if (hip && p) {
      // The end buried in the parent stays a plain ridge.
      const back=(side+2)%4;
      if (ax==='u' && back%2===0 || ax==='v' && back%2===1) hips[back===0 || back===1?1:0]=false;
    }
    solids.push(finish(solid({rect,eave:e,slope:s,axis:ax,type,hip:hips,hipped:hip,rise,storeys:st,low,parent:w.parent,side,buried:p?(side+2)%4:null})));
  });
  // Floors of one measured piece. The form of the house was read from its whole roof; an eave alone cannot tell a tall one-floor
  // wall from a low one of two.
  const floorsUnder=e=>{
    const n=storeysFor(e,o.slab),{form}=massing;
    // No one-floor wall stands as high as the eave of a second floor: that piece has two, whatever the rest of the roof said.
    return !form?n:form==='ranch' || form==='cape'?(e>4.7?2:1):form==='split'?(e<3.45?1:e<5?1.5:2):e<4.3?1:Math.max(2,n);
  };
  let pieces=solids,fit=null;
  if (seen && seen.planes.length) {
    fit=fitRoofs(solids,seen,finish,o.year>=1980 && !profile?front:null,profile?null:front,nextDoor(o));
    if (fit) {
      pieces=fit.solids;
      for (const [i,s] of pieces.entries()) {
        const st=s.dormer?s.storeys:floorsUnder(s.eave);
        pieces[i]=solid({...s,storeys:st,low:i>0 && !s.decor && st<floorsUnder(pieces[0].eave)});
      }
      storeys=pieces[0].storeys;eave=pieces[0].eave;slope=pieces[0].slope;
    }
  }
  // A roof nobody measured obeys the same grammar.
  if (!fit) pieces=closeEnds(solids,[],solids,[slope],nextDoor(o)).map(s=>solids.includes(s)?s:finish(solid({...s,hipped:Boolean(s.hip?.[0] || s.hip?.[1])})));
  // A fit may split a garage from the main block or merge two wings.
  // Keep the surveyed driveway and walk positions, but attach their roofs
  // to the new wall that actually carries each opening.
  const main=pieces[0];
  let {door,garage,aside}=entry;
  if (fit) {
    const walls=stretches(wallFaces(pieces));
    for (const point of [door,garage,aside]) if (point) {
      const run=point.run,at=anchor(run,point.s);
      const index=pieces.findIndex(s=>s.walls && !s.decor &&
        within(s,at.u-at.nu*.09,at.v-at.nv*.09,.035) &&
        !within(s,at.u+at.nu*.12,at.v+at.nv*.12));
      if (index>=0) point.run={...run,solid:index};
      const half=point===door?.6:point.w/2;
      if (index>=0 && standing(walls,at,half) || hang(walls,point,half)) continue;
      // Too narrow for two cars: for one.
      if (point!==door && point.w>3) {point.w=2.74;point.doors=[2.74];if (hang(walls,point,1.37)) continue;}
      point.lost=true;
    }
    if (garage?.lost) garage=null;
    if (aside?.lost) aside=null;
    // The door keeps clear of the garage it now shares a wall with.
    if (door && garage && door.run.solid===garage.run.solid && Math.abs(door.run.u0-garage.run.u0)+Math.abs(door.run.v0-garage.run.v0)<.05) {
      const m=garage.w/2+.55,left=[.3,garage.s-m],right=[garage.s+m,door.run.len-.3],side=door.s<garage.s?left[1]-left[0]>1.3?left:right:right[1]-right[0]>1.3?right:left;
      if (side[1]-side[0]>1.3) {door.free=side;door.s=Math.max(side[0]+.65,Math.min(side[1]-.65,door.s));}
    }
  }
  const plan={solids:pieces,eave,slope,front,storeys,form:massing.form,axis:main.axis,hipped:main.hipped,symmetric,ov,measured:Boolean(fit),fit:fit && {before:fit.before,after:fit.after,shift:fit.shift},dotted:(seen?.dots?.length ?? 0)>area*.8};
  const openings=()=>{
    const g=garage ?? aside;
    plan.garage=g?{...anchor(g.run,g.s),w:g.w,doors:g.doors,solid:g.run.solid,run:g.run.len}:null;
    plan.door=door?{...anchor(door.run,door.s),free:door.free,runLen:door.run.len,s:door.s,solid:door.run.solid}:null;
  };
  openings();
  if (!fit && !profile) addFrontGable(plan,o,list,garage,door);
  // A Tudor has a steep gable to the street. Where the survey found none it is the small one over the door, too narrow for its returns.
  else if (o.look?.type==='tudor') addFrontGable(plan,{...o,look:{...o.look,gables:'entry'}},list,garage,door);
  if (o.look?.front && !profile && !o.row) {composeFront(plan,o.look,garage,door,rng(((o.seed ?? 0)^0x4f1d)>>>0));openings();}
  apart(garage);
  if (!profile) addDormers(plan,o,rng(((o.seed ?? 0)^0x3c6e)>>>0));
  addBay(plan,o,door);
  addPorch(plan,o,door);
  addBrow(plan,o,garage);
  return plan;

  /** Whatever moved them: a door and a garage door that came to stand on one wall keep apart (claims.js). */
  function apart(g) {
    const r=door?.run;
    if (!g || !r || g.run.nu*r.nu+g.run.nv*r.nv<.95) return;
    const u=g.run.u0+g.run.ru*g.s-r.u0,v=g.run.v0+g.run.rv*g.s-r.v0;
    if (Math.abs(u*r.nu+v*r.nv)>.4) return;
    const at=u*r.ru+v*r.rv,e=beside(0,r.len,{s:at,w:g.w},door.s);
    if (e.s===door.s && e.garage?.s===at) return;
    door.s=e.s;
    if (!e.garage) garage=null;
    else {g.s+=e.garage.s-at;if (e.garage.w<g.w) {g.w=e.garage.w;g.doors=[g.w];}}
    openings();
  }
}

/** (u,v) -> does another house stand there (a garage or a shed is lower than any ridge). Asked for few roofs, so what is near is gathered on the first call. */
function nextDoor({tile,b,f}) {
  let near=null;
  return (u,v)=>{
    const [x,z]=f.world(u,v);
    near??=(tile?.vectors.nearBuildings ?? tile?.vectors.buildings ?? []).filter(q=>q.id!==b.id && q.outer && q.outer.some(p=>Math.hypot(p[0]-f.cx,p[1]-f.cz)<40) && Math.abs(area(q.outer))>60);
    return near.some(q=>inside(x,z,q.outer));
  };
}

/** A row of attached units behind one roof: door and garage per unit, cross gables in rhythm. */
export function designTownhouse(o) {
  const plan=designHouse({...o,noGarage:true,noPorch:true,old:false,massing:{...o.massing,mapped:0}});
  if (!plan) return null;
  plan.solids=plan.solids.filter(s=>(!s.decor || plan.measured) && !s.porch);
  plan.porch=null;plan.doors=[];plan.garages=[];
  const {random,district,front}=o,main=plan.solids[0],flat=plan.solids.filter(s=>s.walls && !s.decor).map(s=>solid({rect:s.rect,rot:s.rot,eave:3,type:'flat'}));
  const list=frontRuns(flat,front).filter(r=>r.len>4.6),own=random(),two=o.town?o.town.wide:own<.5 && district.era!=='old',withGarage=random()<(o.town?.garage ?? .72);
  plan.units=[];plan.hood=o.town?.hood ?? null;
  const alongFront=front%2===1?'u':'v',depth=(alongFront==='u'?main.rect[3]-main.rect[1]:main.rect[2]-main.rect[0])/2;
  let k=0;
  for (const run of list) {
    const n=Math.max(1,Math.round(run.len/7.2)),w=run.len/n;
    for (let i=0;i<n;i++,k++) {
      plan.units.push({a:anchor(run,w*i),b:anchor(run,w*(i+1)),k});
      const flip=i%2===1,gw=two && w>7.6?4.88:2.74,s0=w*i,off=Math.max(.8,(w-gw-.45)/2);
      const gs=flip?s0+w-.45-gw/2:s0+.45+gw/2,ds=withGarage?(flip?s0+off:s0+w-off):s0+(flip?w-1.3:1.3);
      const e=beside(s0,s0+w,withGarage && w>gw+1.9?{s:gs,w:gw}:null,ds),G=e.garage;
      if (G) plan.garages.push({...anchor(run,G.s),w:G.w,doors:[G.w],solid:run.solid,run:w});
      plan.doors.push({...anchor(run,e.s),free:[s0,s0+w],runLen:2,s:e.s,solid:run.solid});
      if (!plan.measured && !mappedForm(o.b) && run.solid===0 && main.axis===alongFront && (i+k)%2===0 && plan.storeys>1) {
        const gable=Math.min(w*.86,5.2),c=s0+w/2,slope=Math.min(plan.slope*1.1,plan.slope*depth*.9/(gable/2));
        const a=[run.u0+run.ru*(c-gable/2),run.v0+run.rv*(c-gable/2)],b=[run.u0+run.ru*(c+gable/2)-run.nu*depth,run.v0+run.rv*(c+gable/2)-run.nv*depth];
        const over=[.3,.3,.3,.3];
        over[(front+2)%4]=0;
        plan.solids.push(solid({rect:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],eave:main.eave,slope,
          axis:front%2?'v':'u',type:'gable',over,storeys:main.storeys,decor:true,parent:0,side:front}));
      }
    }
  }
  plan.door=plan.doors[0] ?? null;plan.garage=plan.garages[0] ?? null;
  return plan;
}
export {SIDE,within};
