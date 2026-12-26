// The last look at a street front: a stretch of wall three metres wide and high with nothing in it is what no builder of the last decades
// leaves, beside a garage door, over it or in a wide gable. Whatever took the windows away there (a door that moved, a low roof, a
// neighbour's corner), one is put back where the wall is emptiest.
import {OPEN} from './openings.js';

const STEP=.35,TURN=Array.from({length:12},(_,a)=>[Math.cos(a*Math.PI/6),Math.sin(a*Math.PI/6)]);

/** The spot of a wall farthest from its ends and from all openings: {s,y,r}, or null under r metres. holes: [[s0,s1,y0,y1]...]. */
export function emptiest(face,holes,least=1.4) {
  const q=face.spans,on=(s,y)=>{
    const v=q.find(v=>s>=v.s0-1e-6 && s<=v.s1+1e-6);
    if (!v) return false;
    const k=(s-v.s0)/Math.max(1e-6,v.s1-v.s0);
    return y>=(v.ground?0:v.b0+(v.b1-v.b0)*k) && y<=v.t0+(v.t1-v.t0)*k;
  };
  let best=null;
  for (const v of q) for (let s=v.s0+STEP/2;s<v.s1;s+=STEP) {
    const k=(s-v.s0)/(v.s1-v.s0),top=v.t0+(v.t1-v.t0)*k,low=v.ground?0:v.b0+(v.b1-v.b0)*k;
    for (let y=low+least;y<=top-least;y+=STEP) {
      let r=Math.min(y-low,top-y,2.6);
      for (const h of holes) r=Math.min(r,Math.hypot(Math.max(0,h[0]-s,s-h[1]),Math.max(0,h[2]-y,y-h[3])));
      if (r<least || best && r<=best.r) continue;
      for (const t of [least,1.8,2.2]) if (t<r && TURN.some(([a,b])=>!on(s+a*t,y+b*t))) {r=t===least?0:t===1.8?least:1.8;break;}
      if (r>=least && (!best || r>best.r)) best={s,y,r};
    }
  }
  return best;
}

/**
 * Adds the windows that are missing. holesOf(face): the doors and the like in it; free(window): whether it stands clear of the roofs before
 * it, which may move its sill; win: what the type of the house has (types.js).
 */
export function fillBlank(windows,{faces,solids,front,win,holesOf,free}) {
  for (const face of faces) {
    if (face.side!==front || solids[face.solid].dormer) continue;
    const own=windows.filter(w=>w.face===face),holes=[...holesOf(face),...own.map(w=>[w.s-w.w/2,w.s+w.w/2,w.y,w.y+w.h])];
    for (let n=0;n<4;n++) {
      const at=emptiest(face,holes);
      if (!at) break;
      // In line with the others of its floor where there are any.
      const h=Math.min(win.tall,at.y<2.6?1.5:1.35),row=own.filter(w=>!w.gable && Math.abs(w.y+w.h/2-at.y)<1.1).sort((a,b)=>Math.abs(a.s-at.s)-Math.abs(b.s-at.s))[0],base=at.y<2.4?Math.max(.65,Math.min(at.y-h/2,2.15-h)):at.y-h/2;
      const wide=at.r>2 && !row?win.w*1.82:win.w,w={face,s:at.s,y:row?row.y:base,w:wide,h:row?row.h:h,style:row && row.w<win.w*1.25?row.style:wide>win.w?OPEN.pair:OPEN.hung,role:'front',floor:at.y<2.6?0:1,shutterRoom:-1};
      const clear=q=>holes.every(o=>q.s+q.w/2+.25<o[0] || q.s-q.w/2-.25>o[1] || q.y+q.h+.2<o[2] || q.y-.2>o[3]);
      if (row && !clear(w)) {w.y=base;w.h=h;}
      if (clear(w) && free(w)) {windows.push(w);own.push(w);holes.push([w.s-w.w/2,w.s+w.w/2,w.y,w.y+w.h]);}
      else holes.push([at.s-.7,at.s+.7,at.y-.7,at.y+.7]);
    }
  }
}
