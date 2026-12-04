// Solved rows to stalls: which way each row is nosed in, where it may run on past what was seen of it, and what must lie
// beside it. Everything offered here keeps its row's own pitch and phase.
import {Bins} from './stalls.js';

const DEPTH=5.5,FURTHER=14;

/** Stalls of rows: [{..stall, row, k}] and how each row would continue: row.at(k) -> stall. */
export function layRows(rows,field) {
  const out=[],heads=new Bins(16);
  for (const r of rows) for (let k=0;k<r.count;k+=2) heads.add({x:r.x+r.ux*at(r,k),z:r.z+r.uz*at(r,k),r});
  for (const r of rows) {
    r.face=r.side || facing(r,field,heads);
    // Slanted stalls lie along their own lines.
    const k=1/Math.hypot(1,r.shear),fx=(r.ux*r.shear-r.uz)*k*r.face,fz=(r.uz*r.shear+r.ux)*k*r.face,angled=Math.abs(r.shear)>.2;
    r.stall=n=>{const s=at(r,n);return {x:r.x+r.ux*s,z:r.z+r.uz*s,fx,fz,ux:r.ux,uz:r.uz,pitch:r.pitch,depth:r.depth ?? (angled?DEPTH+.3:DEPTH),angled,row:r,k:n};};
    for (let k=0;k<r.count;k++) out.push({...r.stall(k),score:2+Math.min(.9,r.score)+Math.min(.09,r.weight*.02)+(r.aisle!=null && !r.inferred?.6:0),seen:true});
  }
  return out;
}
const at=(r,k)=>(k+.5-r.count/2)*r.pitch;

/** +1 when the noses point along the row's left (-uz,ux): where the aisle is not. */
function facing(r,field,heads) {
  let lean=0;
  for (let k=0;k<r.count;k++) {
    const s=at(r,k),x=r.x+r.ux*s,z=r.z+r.uz*s;
    for (const side of [1,-1]) for (const d of [1,2.2,3.4,4.6]) lean-=side*field.hard(x-r.uz*side*(DEPTH/2+d),z+r.ux*side*(DEPTH/2+d));
    for (const q of heads.near(x,z,9)) {
      if (q.r===r || Math.abs(q.r.ux*r.ux+q.r.uz*r.uz)<.96) continue;
      const dx=q.x-x,dz=q.z-z,u=dx*r.ux+dz*r.uz,v=-dx*r.uz+dz*r.ux;
      // Another row right behind: noses meet.
      if (Math.abs(u)<4 && Math.abs(v)>4.4 && Math.abs(v)<8.2) lean+=1.6*Math.sign(v);
    }
  }
  return lean>=0?1:-1;
}

/**
 * Carries rows on to where they must end. fits(stall): pavement under it and an aisle before it; solid(x,z): lot pavement;
 * seen(stall): the picture shows a line or a car there. Offers through offer(stall).
 */
export function extendRows(rows,{fits,solid,seen,offer,free}) {
  for (const r of rows) for (const dir of [1,-1]) {
    // How far pavement runs on past the end, all across the row.
    const end=r.stall(dir>0?r.count-1:0),clear=d=>[-.42,0,.42].every(f=>solid(end.x+end.ux*dir*(r.pitch/2+d)+end.fx*DEPTH*f,end.z+end.uz*dir*(r.pitch/2+d)+end.fz*DEPTH*f));
    let run=0;
    while (run<FURTHER*r.pitch && clear(run+.5)) run+=.5;
    // A lane could cross here unless the pavement soon ends.
    const sure=run<5.8?Math.floor((run+.35)/r.pitch):0;
    // Rows alongside say how far the module goes.
    const until=Math.max(0,...rows.filter(q=>q!==r && q.count>5 && Math.abs(q.ux*r.ux+q.uz*r.uz)>.994).map(q=>{
      const dx=q.x-r.x,dz=q.z-r.z,u=(dx*r.ux+dz*r.uz)*dir,v=Math.abs(-dx*r.uz+dz*r.ux),half=q.count*q.pitch/2;
      return v>3.5 && v<27 && u-half<r.count*r.pitch/2 && u+half>0?Math.round((u+half-r.count*r.pitch/2)/r.pitch):0;
    }));
    let empty=0,hold=[];
    for (let n=1;n<=FURTHER;n++) {
      const p=r.stall(dir>0?r.count-1+n:-n);
      if (!fits(p) || !free(p)) break;
      const known=seen(p,r);
      if (n<=sure || n<=until || known) {
        for (const q of hold) offer(q);
        hold=[];empty=0;
        offer({...p,score:known?.75:.55,seen:known});
      } else {
        hold.push({...p,score:.5,seen:false});
        // One or two stalls without a sign of them lie between ones that show.
        if (++empty>2) break;
      }
    }
  }
}

/** The other half of a module: where there is room for noses to meet and an aisle beyond. */
export function pairRows(rows,{fits,solid,free,offer,seen}) {
  for (const r of rows) {
    if (r.double || r.shear) continue;
    const list=[];
    for (let k=0;k<r.count;k++) {
      const p=r.stall(k),q={...p,x:p.x+p.fx*DEPTH,z:p.z+p.fz*DEPTH,fx:-p.fx,fz:-p.fz};
      const aisle=[.8,2.4,4.2,5.6].every(d=>solid(q.x-q.fx*(DEPTH/2+d),q.z-q.fz*(DEPTH/2+d)));
      if (aisle && fits(q) && free(q)) list.push(q);
    }
    // All of it or most of it: a stray half module means something else stands there. A row read along an aisle has had the
    // ground behind it read too: its other half must show.
    const shown=r.aisle==null || list.filter(q=>seen(q,r)).length>=list.length*.3;
    if (list.length>=4 && list.length>r.count*.6 && shown) for (const q of list) offer({...q,score:.52,seen:false,row:null});
  }
}
