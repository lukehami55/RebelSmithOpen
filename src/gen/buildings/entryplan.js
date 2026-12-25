// Front-of-house pieces chosen by the builder's model: cross gables, porches, garage eyebrows.
import {solid} from './roof.js';

const boxOf=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
const at=(run,s,o=0)=>[run.u0+run.ru*s+run.nu*o,run.v0+run.rv*s+run.nv*o];
function growTo(r,side,d) {
  const o=r.slice();
  if (side===0) o[2]+=d;else if (side===1) o[3]+=d;else if (side===2) o[0]-=d;else o[1]-=d;
  return o;
}

/** Cross gables over part of a long plain front, flush with the wall (only where no roof was measured). */
export function addFrontGable(plan,o,list,garage,door) {
  const main=plan.solids[0],front=plan.front,kind=o.model.front;
  const alongFront=front%2===1?'u':'v';
  if (kind==='none' || main.rot || main.axis!==alongFront || plan.solids.some(s=>s.side===front && s.type!=='shed' && !s.low && s.parent===0)) return;
  if (plan.storeys===1.5) return;
  const run=list.find(r=>r.solid===0 && r.len>7.5);
  if (!run) return;
  const depth=(alongFront==='u'?main.rect[3]-main.rect[1]:main.rect[2]-main.rect[0])/2;
  const spots=[];
  if (garage && garage.run===run) spots.push({s:garage.s,w:Math.min(run.len*.6,garage.w+1.1)});
  else spots.push({s:door && door.run===run && o.model.tone%2?door.s:run.len*(o.model.tone%2?.27:.73),w:Math.min(run.len*.42,3.4+o.model.tone%3*.6)});
  if (kind==='double' && run.len>13) spots.push({s:spots[0].s>run.len/2?run.len*.2:run.len*.8,w:Math.min(run.len*.26,3.4)});
  for (const t of spots) {
    const w=Math.max(2.6,t.w),s=Math.max(w/2+.05,Math.min(run.len-w/2-.05,t.s));
    const slope=Math.min(plan.slope*1.12,plan.slope*depth*.94/(w/2));
    const over=[plan.ov,plan.ov,plan.ov,plan.ov];
    over[front]=Math.min(.32,plan.ov);over[(front+2)%4]=0;
    plan.solids.push(solid({rect:boxOf(at(run,s-w/2),at(run,s+w/2,-depth)),eave:main.eave,slope,axis:front%2?'v':'u',type:'gable',over,storeys:main.storeys,decor:true,parent:0,side:front}));
  }
}

/**
 * Dormers in the front slope of an old house: a pair or three on a cape, one broad one over a bungalow or a foursquare. A scan of a point or
 * two a square metre misses the small ones of a cape; the others it would have shown, so a measured roof gets none of those.
 */
export function addDormers(plan,o,random) {
  const main=plan.solids[0],front=plan.front,cape=plan.form==='cape';
  if (main.rot || main.type!=='gable' || !(o.year<1965) || plan.solids.some((s,i)=>i && s.side===front && (s.dormer || s.decor || !s.low && s.walls && s.parent===0))) return;
  if (plan.measured && !cape || !cape && o.year>=1945) return;
  const alongFront=front%2===1?'u':'v',[u0,v0,u1,v1]=main.rect,len=alongFront==='u'?u1-u0:v1-v0,deep=(alongFront==='u'?v1-v0:u1-u0)/2;
  if (main.axis!==alongFront && !main.hipped || len<6.4 || deep<2.6) return;
  const roll=random(),count=cape?(roll<.62?(len>11.5 && roll<.2?3:2):0):roll<(main.hipped?.55:.42)?1:0,w=cape?1.45:main.hipped?1.9:Math.min(3.2,len*.34),tall=1.24,set=.75;
  const slope=cape?.9:.45,eave=main.eave+main.slope*set+tall,rise=main.slope*deep;
  // It has to fit under the ridge.
  if (!count || eave-main.eave+slope*w/2>rise-.08) return;
  const reach=main.hipped?len/2-deep*.55:len/2-1,step=count===3?Math.min(3.4,reach-w/2):Math.min(len*.24,reach-w/2);
  if (reach<w/2) return;
  for (let k=0;k<count;k++) {
    const c=(alongFront==='u'?(u0+u1):(v0+v1))/2+(count===1?0:count===2?(k?step:-step):(k-1)*step),over=[.18,.18,.18,.18];
    over[(front+2)%4]=0;
    const near=[u1,v1,u0,v0][front]-(front<2?set:-set),mid=front%2?(v0+v1)/2:(u0+u1)/2;
    const rect=front%2?[c-w/2,Math.min(near,mid),c+w/2,Math.max(near,mid)]:[Math.min(near,mid),c-w/2,Math.max(near,mid),c+w/2];
    plan.solids.push(solid({rect,eave,slope,axis:front%2?'v':'u',type:'gable',hip:[false,false],over,storeys:main.storeys,decor:true,dormer:true,parent:0,side:front,walls:true}));
  }
}

export function addPorch(plan,o,door) {
  if (!door || door.run.rot) return;
  const run=door.run,[a,b]=door.free,f=plan.front,kind=o.model.porch,n=o.model.tone;
  if (kind==='stoop') return;
  const full=kind==='full',arch=kind==='arch';
  let w=full?Math.min(b-a+.4,9):arch?Math.min(b-a,2.5+n%2*.4):Math.min(b-a,2.4+n%3*.6),depth=full?1.9+n%3*.2:arch?1.5:1.5+n%3*.2;
  if (w<1.7) return;
  const s=full?(a+b)/2:Math.max(a+w/2,Math.min(b-w/2,door.s)),main=plan.solids[run.solid] ?? plan.solids[0],tall=main.eave>3.5;
  const rect=boxOf(at(run,s-w/2),at(run,s+w/2,depth)),back=(f+2)%4,over=[.25,.25,.25,.25],axis=f%2?'v':'u';
  over[back]=0;
  // Never out beyond another wing that already shelters it, and never across a garage door.
  if (plan.solids.some((q,i)=>i!==run.solid && q.walls && rect[0]<q.box[2]-.05 && rect[2]>q.box[0]+.05 && rect[1]<q.box[3]-.05 && rect[3]>q.box[1]+.05)) return;
  const pitch=Math.min(.55,Math.max(.3,plan.slope)),common={axis,over,walls:false,porch:true,parent:run.solid,side:f};
  let roof=null,eave=2.55;
  if (arch) {
    eave=tall?3.05:Math.min(2.95,main.eave+.2);
    roof=solid({...common,rect:growTo(rect,back,tall?.02:1.6),eave,slope:Math.min(.45,pitch),type:'gable',hip:main.hipped?[f===2 || f===3,f===0 || f===1]:[false,false]});
  } else if (!tall) {
    // Under a one-storey eave a porch roof runs up into the main slope.
    eave=Math.max(2.48,main.eave-.2);
    if (kind==='gable') {eave=Math.max(2.48,main.eave-.12);roof=solid({...common,rect:growTo(rect,back,2.2),eave,slope:Math.min(plan.slope*1.05,pitch),type:'gable'});}
    else roof=solid({...common,rect:growTo(rect,back,1.4),eave,slope:.2,type:'shed',rise:back});
  } else if (kind==='gable') roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:pitch,type:'gable'});
  else if (kind==='hip' && !full) roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:.32,axis:f%2?'u':'v',type:'shed',rise:back,hipEnds:true});
  else roof=solid({...common,rect:growTo(rect,back,.02),eave,slope:.28,type:'shed',rise:back});
  if (kind==='hip' && roof.hipEnds) {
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
  plan.solids.push(roof);
  plan.porch={rect,w,depth,full,eave,gable:kind==='gable' || arch,arch,roofed:true,side:f,style:arch?'arch':o.model.post,railed:full && n%2===0};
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
