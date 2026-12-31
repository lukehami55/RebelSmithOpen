// Front-of-house pieces chosen by the builder's model: cross gables, porches, garage eyebrows.
import {solid,slopeOver,within} from './roof.js';
import {WALL} from './style.js';

const boxOf=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
const at=(run,s,o=0)=>[run.u0+run.ru*s+run.nu*o,run.v0+run.rv*s+run.nv*o];
function growTo(r,side,d) {
  const o=r.slice();
  if (side===0) o[2]+=d;else if (side===1) o[3]+=d;else if (side===2) o[0]-=d;else o[1]-=d;
  return o;
}

/** Metres a side of a rectangle reaches out toward the street. */
const reachOf=(r,front)=>[r[2],r[3],-r[0],-r[1]][front];
const lateral=(r,front)=>front%2?[r[0],r[2]]:[r[1],r[3]];
/** The rectangle between two reaches and two ends, seen from the street side. */
const strip=(front,r0,r1,a,b)=>{const o=front<2?[r0,r1]:[-r1,-r0];return front%2?[a,o[0],b,o[1]]:[o[0],a,o[1],b];};

/**
 * Gables on a long front whose roof no survey saw. Their kind is the type's: one steep one (Tudor, Queen Anne), a small one (the forties),
 * one over the garage and one beside it (the eighties), several of different widths (since 2000).
 */
export function addFrontGable(plan,o,list,garage,door) {
  const main=plan.solids[0],front=plan.front,kind=o.look?.type && o.look.win?o.look.gables ?? 'none':o.model.front;
  const alongFront=front%2===1?'u':'v';
  if (kind==='none' || main.rot || main.axis!==alongFront && !(o.look?.front && main.hipped) || plan.solids.some(s=>s.side===front && s.type!=='shed' && !s.low && s.parent===0)) return;
  if (plan.storeys===1.5 && kind!=='entry') return;
  const run=kind==='entry'?door?.run.solid===0 && door.run.len>5.5 && door.run:list.find(r=>r.solid===0 && r.len>(kind==='steep'?6.6:7.5));
  if (!run) return;
  // Over the end of a hipped roof a gable runs back as far as that slope goes.
  const own=main.lift && slopeOver(main,front),depth=own?own.deep:(main.axis==='u'?main.rect[3]-main.rect[1]:main.rect[2]-main.rect[0])/2,tone=o.model.tone,spots=[];
  // Away from the door, on the wider half of the wall.
  const free=door && door.run===run?(door.s>run.len/2?.27:.73):tone%2?.27:.73;
  if (kind==='entry') spots.push({s:door.s,w:2.7,slope:1.5});
  else if (kind==='steep') spots.push({s:run.len*free,w:Math.max(3,Math.min(5.4,run.len*.45)),slope:Math.max(1.15,plan.slope*1.2)});
  // The wide one over the hall of a long front, as high as the main ridge nearly.
  else if (kind==='centre') spots.push({s:door && door.run===run && Math.abs(door.s-run.len/2)<run.len*.2?door.s:run.len/2,w:Math.min(6.4,Math.max(3.6,run.len*(.3+tone%3*.06))),slope:Math.max(plan.slope,.62)});
  else if (kind==='small') spots.push({s:run.len*free,w:Math.min(4.2,run.len*.36)});
  else {
    if (garage && garage.run===run) spots.push({s:garage.s,w:o.look?.front?Math.min(run.len*.66,garage.w+1.1+tone%3*.7):Math.min(run.len*.6,garage.w+1.1)});
    else spots.push({s:door && door.run===run && tone%2?door.s:run.len*(tone%2?.27:.73),w:Math.min(run.len*.5,4.2+tone%3*.6)});
    const other=spots[0].s>run.len/2?.2:.8,w=kind==='several'?3+tone%2*.7:3.2;
    if ((kind==='double' || kind==='several') && run.len>11 && Math.abs(run.len*other-spots[0].s)>(w+spots[0].w)/2+.3) spots.push({s:run.len*other,w});
    // A narrower gable before a wide one: the fashion of the years since 2000.
    if (kind==='several' && spots[0].w>4.6 && !o.look?.front) spots.push({s:spots[0].s,w:spots[0].w*.58,nest:.42});
  }
  for (const t of spots) {
    const w=Math.max(2.6,t.w),s=Math.max(w/2+.05,Math.min(run.len-w/2-.05,t.s));
    const slope=Math.min(t.slope ?? plan.slope*1.12,plan.slope*depth*.94/(w/2));
    const over=[plan.ov,plan.ov,plan.ov,plan.ov];
    over[front]=Math.min(.32,plan.ov);over[(front+2)%4]=0;
    plan.solids.push(solid({rect:boxOf(at(run,s-w/2,t.nest ?? 0),at(run,s+w/2,-depth)),eave:(own?own.eave:main.eave)-(t.nest?.28:0),slope,axis:front%2?'v':'u',type:'gable',over,storeys:main.storeys,decor:true,parent:0,side:front}));
  }
}

/**
 * Dormers in the front slope, as the type has them: the hip dormer of a foursquare, the wide one over a bungalow's porch, the pair of a cape.
 * A scan of a point or two a square metre misses the small ones; a wide one it would have shown, so a measured roof gets none of those.
 */
export function addDormers(plan,o,random) {
  const main=plan.solids[0],front=plan.front,want=o.look?.dormer;
  if (!want?.n || main.rot || main.type!=='gable' || plan.solids.some((s,i)=>i && s.side===front && (s.dormer || s.decor || !s.low && s.walls && s.parent===0))) return;
  const alongFront=front%2===1?'u':'v',[u0,v0,u1,v1]=main.span,len=alongFront==='u'?u1-u0:v1-v0,{deep,eave:foot}=main.lift?slopeOver(main,front):{deep:(alongFront==='u'?v1-v0:u1-u0)/2,eave:main.eave};
  if (main.axis!==alongFront && !main.hipped || len<6 || deep<2.4) return;
  let {n:count}=want;
  const rise=main.slope*(main.axis===alongFront?deep:Math.min(deep,len/2)),tall=want.kind==='shed'?1.05:1.2,set=.7,slope=want.kind==='shed'?.16:want.kind==='hip'?.5:want.w<1.8?.9:.55;
  let w=Math.min(want.w,plan.measured?2.3:9,len*.4);
  if (count>1 && len<8.2) count=random()<.5?1:0;
  const eave=foot+main.slope*set+tall,top=eave+slope*(want.kind==='shed'?deep-set:w/2)-foot;
  // It has to fit under the ridge.
  if (!count || top>rise-.08 && !(want.kind==='hip' && (w=Math.min(w,1.9)) && eave+slope*w/2-foot<rise-.05)) return;
  const reach=main.hipped?len/2-(set+tall/main.slope)*.8:len/2-1,step=count===3?Math.min(3.4,reach-w/2):Math.min(len*.25,reach-w/2);
  if (reach<w/2) return;
  for (let k=0;k<count;k++) {
    const c=(alongFront==='u'?(u0+u1):(v0+v1))/2+(count===1?0:count===2?(k?step:-step):(k-1)*step),over=[.22,.22,.22,.22],back=(front+2)%4;
    over[back]=0;
    const near=reachOf(main.span,front)-set,mid=near-deep+set,hip=want.kind==='hip'?[front>1,front<2]:[false,false];
    plan.solids.push(solid({rect:strip(front,mid,near,c-w/2,c+w/2),eave,slope,axis:front%2?'v':'u',type:want.kind==='shed'?'shed':'gable',rise:want.kind==='shed'?back:null,hip,hipped:want.kind==='hip',over,storeys:main.storeys,decor:true,dormer:true,parent:0,side:front,walls:true}));
  }
}

const OLD=1946;
/** The door goes back with the wall it is in. */
function setBack(plan,d) {
  const {door}=plan;
  door.u-=door.nu*d;door.v-=door.nv*d;
}
const ROOMS=6;
/** Square metres under solid i behind the wall at `wall` over which no other walled mass stands. */
function roomsBehind(solids,i,f,wall) {
  const [u0,v0,u1,v1]=solids[i].rect,step=.5,near=(u,v)=>[u,v,-u,-v][f]<wall;let n=0;
  for (let u=u0+step/2;u<u1;u+=step) for (let v=v0+step/2;v<v1;v+=step) if (near(u,v) && !solids.some((t,j)=>j!==i && t.walls && !t.dormer && within(t,u,v,.05))) n++;
  return n*step*step;
}
/**
 * A low roof before the front wall is a porch where the house is old or the piece small and before the door: outlines are drawn round
 * the roofs, porch and all. It stands open on its posts, under the roof the survey measured.
 */
export function openPorch(plan,o,door) {
  const f=plan.front,{solids}=plan,old=o.year<OLD,all=lateral(o.reg.box,f),W=all[1]-all[0],at0=f%2?plan.door.u:plan.door.v;
  let best=null;
  solids.forEach((s,i)=>{
    if (!i || !s.walls || s.decor || s.dormer || s.rot || s.eave>3.75 || plan.garage?.solid===i) return;
    const [a,b]=lateral(s.rect,f),R=reachOf(s.rect,f),w=b-a;
    if (w<1.8) return;
    let wall=-Infinity,behind=-1;
    solids.forEach((t,j)=>{
      if (j===i || !t.walls || t.dormer || t.rot) return;
      const [c,e]=lateral(t.rect,f),r=reachOf(t.rect,f);
      if (Math.min(b,e)-Math.max(a,c)>w*.7 && r<R-1 && r>wall) {wall=r;behind=j;}
    });
    const depth=R-wall;
    if (behind<0 || depth>(old?3.5:2.6) || solids[behind].eave<s.eave-.3) return;
    // Nor has it rooms of its own behind that wall: it would be left standing on posts without them.
    if (roomsBehind(solids,i,f,wall)>ROOMS) return;
    // Nothing else stands in it or before it.
    if (solids.some((t,j)=>j!==i && t.walls && !t.dormer && reachOf(t.rect,f)>wall+.4 && Math.min(b,lateral(t.rect,f)[1])-Math.max(a,lateral(t.rect,f)[0])>.4)) return;
    const off=Math.max(0,a+.7-at0,at0-b+.7);
    // Since about 1980 a low roof as deep as a chair and a way past it, before the front door, is a porch however wide it is.
    if (old?off>2.6:o.year>=1978?off>1.3 || depth<1:off>.1 || w>Math.max(4.6,W*.5)) return;
    if (!best || w>best.w) best={i,a,b,w,R,wall,depth,behind,off};
  });
  if (!best) return false;
  const {i,a,b,w,R,wall,depth,behind}=best,s=solids[i],{door:d}=plan,over=s.over.map(v=>Math.min(v,.3)),look=o.look?.porch;
  over[(f+2)%4]=0;
  solids[i]=solid({...s,walls:false,porch:true,found:true,parent:behind,side:f,over,joins:[]});
  const c=Math.max(a+.7,Math.min(b-.7,at0)),r=f<2?wall:-wall;
  if (f%2) {d.u=c;d.v=r;} else {d.u=r;d.v=c;}
  d.solid=behind;
  plan.porch={rect:strip(f,wall,R,a,b),w,depth,full:w>W*.6,eave:s.eave,gable:s.type==='gable' && (s.axis==='v')===(f%2===1),arch:false,roofed:true,side:f,style:postOf(o,look),railed:look?.rail ?? (o.year<1980 && w>3.4),found:true};
  return true;
}
/** A stucco house of the last decades stands its porch on stucco posts, never on timber ones. */
const postOf=(o,look)=>o.style?.code===WALL.stucco && o.year>=1978?'stucco':look?.post ?? (o.year<OLD?o.model.post:'box');

/** A porch under the main roof, as bungalows and cottages have it: the wall stands back, the roof stays where it is. */
function recessPorch(plan,o,door) {
  const look=o.look?.porch,f=plan.front,{run}=door;
  if (!look?.inset || run.rot || plan.garage?.solid===run.solid || run.len<4.4) return false;
  const [a,b]=f%2?[run.u0,run.u0+run.ru*run.len]:[run.v0,run.v0+run.rv*run.len],lo=Math.min(a,b),hi=Math.max(a,b),R=(f<2?1:-1)*(f%2?run.v0:run.u0);
  const under=plan.solids.filter(s=>s.walls && !s.dormer && !s.rot && Math.abs(reachOf(s.rect,f)-R)<.2 && Math.min(hi,lateral(s.rect,f)[1])-Math.max(lo,lateral(s.rect,f)[0])>.3);
  if (!under.length || under.some(s=>s.eave>3.8 || s.type==='flat') || !under.some(s=>!s.decor)) return false;
  const deep=Math.min(...under.filter(s=>!s.decor).map(s=>(f%2?s.rect[3]-s.rect[1]:s.rect[2]-s.rect[0])));
  if (deep<7) return false;
  const d=Math.min(look.depth,deep*.24),k=f;
  plan.solids=plan.solids.map(s=>{
    if (!under.includes(s)) return s;
    const rect=s.rect.slice(),inset=[0,0,0,0];
    inset[k]=d;
    if (k<2) rect[k+2]-=d;else rect[k-2]+=d;
    return solid({...s,rect,inset});
  });
  setBack(plan,d);
  const eave=Math.max(2.3,Math.min(...under.map(s=>s.eave)));
  plan.porch={rect:strip(f,R-d,R,lo,hi),w:hi-lo,depth:d,full:true,eave,beam:eave-.04,gable:false,arch:false,roofed:true,inset:true,side:f,style:postOf(o,look),railed:look.rail};
  return true;
}

export function addPorch(plan,o,door) {
  if (!door || door.run.rot) return;
  if (plan.measured && o.kind!=='mobilehome' && !o.noPorch && openPorch(plan,o,door)) return;
  if (recessPorch(plan,o,door)) return;
  const look=o.look?.win?o.look.porch:null,run=door.run,f=plan.front,kind=look?.kind==='portico'?'gable':look?.kind ?? o.model.porch,n=o.model.tone;
  let [a,b]=door.free;
  if (kind==='stoop') return;
  // A bay keeps its own end of the front.
  if (plan.bay && plan.bay.run===run) {if (plan.bay.s>door.s) b=Math.min(b,plan.bay.s-plan.bay.w/2-.15);else a=Math.max(a,plan.bay.s+plan.bay.w/2+.15);}
  const full=kind==='full',arch=kind==='arch',portico=look?.kind==='portico';
  let w=full?Math.min(b-a+(plan.bay?0:.4),look?11:9):arch?Math.min(b-a,2.5+n%2*.4):portico?Math.min(b-a,2.2+n%2*.4):look?.wide?Math.max(2.6,Math.min(b-a,run.len*look.wide)):Math.min(b-a,2.4+n%3*.6),depth=look?.depth ?? (full?1.9+n%3*.2:arch?1.5:1.5+n%3*.2);
  if (w<1.7) return;
  const s=full?(a+b)/2:Math.max(a+w/2,Math.min(b-w/2,door.s)),main=plan.solids[run.solid] ?? plan.solids[0],tall=main.eave>3.5;
  const rect=boxOf(at(run,s-w/2),at(run,s+w/2,depth)),back=(f+2)%4,over=[.25,.25,.25,.25],axis=f%2?'v':'u';
  over[back]=0;
  // Never out beyond another wing that already shelters it, and never across a garage door.
  if (plan.solids.some((q,i)=>i!==run.solid && q.walls && rect[0]<q.box[2]-.05 && rect[2]>q.box[0]+.05 && rect[1]<q.box[3]-.05 && rect[3]>q.box[1]+.05)) return;
  // The arched entries of the south-west and Florida stand higher than the eave beside them, where the survey has not seen it level.
  const lofty=arch && look?.lofty && !(plan.measured && plan.dotted && !main.pop);
  const pitch=Math.min(.55,Math.max(.3,plan.slope)),common={axis,over,walls:false,porch:true,parent:run.solid,side:f};
  const porch={rect,w,depth,full,gable:kind==='gable' && look?.gable!==false || arch,arch,roofed:true,side:f,style:arch?'arch':postOf(o,look),railed:look?Boolean(look.rail):full && n%2===0};
  // Two floors of porches, or one with a balcony on it: the front of a house for two families.
  if (full && look?.balcony && main.eave>5) {
    const eave=Math.min(main.eave-.25,5.2),deck=2.62;
    if (look.double) plan.solids.push(solid({...common,rect:growTo(rect,back,.02),eave,slope:.2,type:'shed',rise:back,over:[.3,.3,.3,.3].map((v,k)=>k===back?0:v)}));
    plan.porch={...porch,eave:look.double?eave:deck,deck,double:Boolean(look.double),roofed:true,balcony:true};
    return;
  }
  let roof=null,eave=2.55;
  const gable=porch.gable && !arch,hip=look?Boolean(look.hip) && !gable:kind==='hip' && !full;
  if (arch) {
    eave=tall?(lofty && main.eave>4.6?Math.min(3.95,main.eave-.5):3.05):Math.min(lofty?3.4:2.95,main.eave+(lofty?.5:.2));
    roof=solid({...common,rect:growTo(rect,back,tall?.02:1.6),eave,slope:Math.min(.45,pitch),type:'gable',hip:main.hipped && !(lofty && n%2)?[f===2 || f===3,f===0 || f===1]:[false,false]});
  } else if (!tall) {
    // Under a one-storey eave a porch roof runs up into the main slope.
    eave=Math.max(2.48,main.eave-.2);
    if (gable) {eave=Math.max(2.48,main.eave-.12);roof=solid({...common,rect:growTo(rect,back,2.2),eave,slope:Math.min(plan.slope*1.05,pitch),type:'gable'});}
    else roof=solid({...common,rect:growTo(rect,back,1.4),eave,slope:.2,type:'shed',rise:back});
  } else if (gable) roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:pitch,type:'gable'});
  else if (hip) roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:.34,axis:f%2?'u':'v',type:'shed',rise:back,hipEnds:true});
  else roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:.28,type:'shed',rise:back});
  if (roof.hipEnds) {
    // A hipped shed: the two ends slope as well.
    const s0=roof.slope,r=roof.rect,ends=f%2?[[s0,0,eave-s0*r[0]],[-s0,0,eave+s0*r[2]]]:[[0,s0,eave-s0*r[1]],[0,-s0,eave+s0*r[3]]];
    roof.planes.push(...ends);
  }
  if (!tall && !main.rot && main.type==='gable' && main.axis!==axis && !main.hipped) {
    // In a low cross gable the valley runs back as far as the point
    // where the two ridges meet. A fixed two metres can leave a step.
    const span=rect[f%2?2:3]-rect[f%2?0:1],max=(main.rect[2+f%2]-main.rect[f%2])/2;
    const rise=roof.type==='gable'?roof.slope*span/2:roof.slope*depth;
    const rate=main.slope-(roof.type==='shed'?roof.slope:0);
    const run=(roof.eave+rise-main.eave)/rate;
    if (rate>.02 && run>.02 && run<=max) roof=solid({...roof,rect:growTo(rect,back,run)});
  }
  // A round portico has no slopes: porch.js bends its roof over the arch. Under a low eave it would have to run into the main roof.
  if (portico && gable && tall && o.look.vault==='round') roof.round=true;
  plan.solids.push(roof);
  plan.porch={...porch,eave};
}

/** Where a bay stands on the front: at the end away from the door, or in the middle of the widest free wall. Off garages and porches. */
export function addBay(plan,o,door) {
  const look=o.look?.bay;
  if (!look || !door || door.run.rot || !plan.solids[door.run.solid]) return;
  const {run}=door,w=Math.min(look.w,run.len*.42);
  if (plan.garage?.solid===run.solid || w<2.1) return;
  const far=door.s>run.len/2?-1:1,room=far>0?run.len-door.s-.9:door.s-.9;
  if (room<w+.5) return;
  const s=look.at==='end'?(far>0?run.len-w/2-.45:w/2+.45):far>0?run.len-room/2:room/2;
  const eave=plan.solids[run.solid].eave;
  plan.bay={run,s,w,depth:look.storeys>1?.85:.75,storeys:look.storeys>1 && eave>5?2:1,side:run.side,u:run.u0+run.ru*s,v:run.v0+run.rv*s,nu:run.nu,nv:run.nv};
}

/** A shallow roof over the garage doors of a two-storey front. */
export function addBrow(plan,o,garage) {
  if (!garage || !o.model.brow || garage.run.rot || plan.storeys<2) return;
  const s=plan.solids[garage.run.solid];
  if (!s || s.eave<4.6) return;
  const f=plan.front,back=(f+2)%4,over=[.12,.12,.12,.12],run=garage.run;
  over[back]=0;
  const half=Math.min(garage.w/2+.5,garage.s,run.len-garage.s);
  plan.solids.push(solid({rect:growTo(boxOf(at(run,garage.s-half),at(run,garage.s+half,.65)),back,.02),eave:2.62,slope:.5,axis:f%2?'v':'u',type:'shed',rise:back,over,walls:false,brow:true,parent:run.solid,side:f}));
  plan.brow=true;
}
