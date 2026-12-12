// Each landing uses finished terrain in its own face frame. F can take
// storey-relative heights (houses) or world heights (commercial walls).
import {polygon,box} from './mesh.js';
import {FINISH} from './style.js';
import {FADE} from './shell.js';

const walk=/^(path|hard|sidewalk|parking|driveway|gravel|patio)$/;
const lane=/^(parking|hard|driveway|gravel)$/;
const road=/^(driveway|hard|parking)$/;

function point(F,s,d) {
  const [x,,z]=F(s,0,d);
  return [x,z];
}

export function sillAt(grade,s,w,d=.26) {
  const r=Math.max(0,w*.5-.1),mid=grade(s,d);
  // The centre stays within one step of the entry even on a cross slope.
  return Math.min(mid+.095,Math.max(mid,grade(s-r,d),grade(s+r,d)));
}

export function streetSill(sink,F,s,y,w,h,service=false) {
  if (!sink.grade) return {y,h};
  const grade=(t,d)=>{
    const [x,base,z]=F(t,0,d);
    return sink.grade(x,z)-base;
  };
  const delta=sillAt(grade,s,w)+.035-y;
  // Below a common parapet a downhill suite needs its own lintel too.
  // Preserve elevated portals with their own platforms, and headroom.
  const paved=walk.test(sink.ground?.(...point(F,s,.5)));
  // A short metal service frame can move as a unit when the grade
  // climbs toward the wall. Glazed doors must fit below their transom.
  if (service && Math.abs(delta)<.31) return {y:y+delta,h};
  if (Math.abs(delta)>(paved?2.4:.5) || h-delta<1.98) return {y,h};
  return {y:y+delta,h:Math.min(Math.max(3.25,h),h-delta)};
}

// Project short panels only onto continuous paving. Never bridge a strip
// of grass, cross the curb, or stick a bollard in a delivery route.
export function apron(sink,F,s,y,w,kind,suite=null) {
  if (!sink.grade || !sink.ground) return;
  const garage=kind==='garage',dock=kind==='dock',vehicle=garage || dock;
  const half=w/2-(vehicle?.035:.015),n=vehicle?Math.ceil(w/1.28):2,step=2*half/n;
  const allowed=garage?road:dock?lane:walk,reach=garage?.65:dock?2.65:.84;
  const at=(t,d)=>{
    const P=F(t,0,d);
    if (!allowed.test(sink.ground(P[0],P[2]))) return null;
    const g=sink.grade(P[0],P[2])-P[1]+.017;
    return Math.abs(g-y)<.21+d*.16?g:null;
  };
  const start=garage?.035:dock?.055:.205,colour=dock?[.25,.245,.224]:garage?[.43,.40,.36]:[.36,.342,.305];
  const b=sink.near('bldgTrim',FADE.trim);
  for (let i=0;i<n;i++) {
    const l=s-half+step*i,r=l+step-.009;
    const cuts=dock?[start,1.18,reach]:[start,reach];
    let a=start,left=dock?at(l,a):y,right=dock?at(r,a):y;
    if (left==null || right==null) continue;
    for (const d of cuts.slice(1)) {
      const low=at(l,d),high=at(r,d);
      if (low==null || high==null || at((l+r)/2,(a+d)/2)==null) break;
      polygon(b,[F(l,low,d),F(r,high,d),F(r,right,a),F(l,left,a)],colour,null,[suite?-1-suite.id:FINISH.concrete,FADE.trim]);
      a=d;left=low;right=high;
    }
  }
  if (!dock || at(s,.7)==null) return;
  // Steel wear plates wrap the outside of the jambs, clear of the opening.
  for (const k of [-1,1]) {
    const c=s+k*(w/2+.12),g=at(c,.23);
    if (g==null) continue;
    box(b,F,c-.075,c+.075,g,g+.88,.01,.135,[.105,.106,.097],[FINISH.metal,FADE.trim],'bd');
    box(b,F,c-.078,c+.078,g+.63,g+.74,.005,.139,[.78,.45,.06],[FINISH.paint,FADE.trim],'bud');
  }
}
