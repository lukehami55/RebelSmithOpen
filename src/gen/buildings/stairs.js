// One flight of steps down from a landing to the ground in front of it, in a face frame F(s,y,o) (s along the wall, o out).
// Concrete is poured solid and stands on a footing below grade. Timber is built: cut stringers, treads with a nosing, open or
// closed risers, a pad at the foot, and guards whose posts, rails and balusters meet. Every tread is a step a walker can climb.
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,scale} from './style.js';
import {mat} from './house-joinery.js';

export const RISE=.18,RUN=.28,MAX_RISE=.196;

/**
 * Rises and runs that land on the ground: from (landing top) to to(o) (grade at offset o). n treads below the landing,
 * n+1 equal rises. -> {n,rise,run,end (o of the foot),foot (grade there)}. Pure.
 */
export function layFlight(from,to,start,run=RUN) {
  // Sample the actual foot of every candidate. Iterating the estimated
  // count can oscillate across an uphill break or miss a downhill step.
  let n=0,foot=to(start);
  while (n<20 && from-foot>(n+1)*MAX_RISE) foot=to(start+(++n)*run);
  const rise=Math.max(0,(from-foot)/(n+1));
  return {n,rise,run,end:start+n*run,foot};
}

/**
 * o: {F,s,half,from,to,start,colour,rail,finish,matAt,open,railColour,post:false}. -> {end,bottom}
 * open: timber risers left open (decks); closed by default for porches.
 */
export function flight(sink,o) {
  const {F,s,half,from,to,start,colour,rail=false,finish=FINISH.concrete,matAt=s}=o;
  const f=o.layout ?? layFlight(from,to,start),wood=finish===FINISH.wood;
  if (start>.6 && half<=1 && !wood) mat(sink,F,matAt,from,start);
  if (!f.n && from-f.foot<.06) return {end:start,bottom:from};
  (wood?timber:poured)(sink,f,o);
  // Each tread is a step up for a walker; the landing is the kit's own.
  for (let i=1;i<=f.n;i++) {
    const top=from-i*f.rise,a=start+(i-1)*f.run,b=a+f.run+.03,ring=[[s-half,a],[s+half,a],[s+half,b],[s-half,b]].map(([p,q])=>{const w=F(p,0,q);return [w[0],w[2]];});
    sink.colliders.push({type:'prism',ring,y0:F(s,f.foot-.3,b)[1],y1:F(s,top,a)[1],kind:'stairs'});
  }
  if (rail && f.n) guards(sink,f,{...o,wood,colour:o.railColour ?? (wood?colour:[.03,.03,.032])});
  return {end:f.end,bottom:from-f.n*f.rise};
}

// The bulk under the treads, one slope and its two cheeks. The steps themselves go where eaves lose their detail (sink.near) and throw no
// shadow; this stays and throws theirs.
function bulk(sink,F,s,half,start,y0,end,y1,low,colour,x) {
  const b=sink.buf('bldgTrim'),q=[[start,y0],[end,y1],[end,low],[start,low]].filter((p,i)=>i!==2 || y1-low>.02);
  polygon(b,[F(s-half,y1,end),F(s+half,y1,end),F(s+half,y0,start),F(s-half,y0,start)],colour,null,x);
  for (const k of [-1,1]) {const pts=q.map(([o,y])=>F(s+k*half,y,o));polygon(b,k>0?pts.reverse():pts,colour,null,x);}
}
// Poured steps: every riser block reaches down to a common footing below the lowest grade, so the sides read as one pour.
function poured(sink,{n,rise,run,foot},{F,s,half,from,to,start,colour,finish=FINISH.concrete}) {
  const b=sink.near('bldgTrim',FADE.eave),x=[finish,FADE.eave],end=start+n*run,low=Math.min(foot,to(start),to(end+.3))-.3;
  if (n) bulk(sink,F,s,half-.004,start,from-rise-.004,end,foot-.004,low,colour,[finish,0]);
  for (let i=1;i<=n;i++) {
    const top=from-i*rise,o=start+(i-1)*run;
    box(b,F,s-half,s+half,low,top,o,o+run,colour,x,'bdu');
    // Nobody treads or rains the corner clean where a step meets the one above it: a dark line lies there, broad at the back of the tread.
    const flat=(o0,o1,k)=>polygon(b,[F(s-half,top,o1),F(s+half,top,o1),F(s+half,top,o0),F(s-half,top,o0)],k===1?colour:scale(colour,k),null,x);
    flat(o,o+.022,.5);flat(o+.022,o+.07,.8);flat(o+.07,o+run,1);
    // Bullnose shadow line under the tread edge.
    box(sink.near('bldgTrim',FADE.fine),F,s-half-.006,s+half+.006,top-.022,top,o+run,o+run+.018,scale(colour,.92),[FINISH.concrete,FADE.fine],'bd');
  }
}

// Built timber stairs: two or three cut stringers hung from the landing, treads of two boards with a nosing, risers open
// or boarded, and a concrete pad where the stringers land.
function timber(sink,{n,rise,run,foot},{F,s,half,from,start,colour,open=false}) {
  const b=sink.buf('bldgTrim'),x=[FINISH.wood,0],e=sink.near('bldgTrim',FADE.eave),xe=[FINISH.wood,FADE.eave];
  const t=.034,end=start+n*run,slope=rise/run,depth=.2/Math.cos(Math.atan(slope)),side=scale(colour,.86);
  const under=o=>from-rise-t-slope*(o-start)-depth,floor=foot+.02;
  // Behind closed risers only the outer cheek of a stringer is ever seen.
  const lines=open && half>.55?[-1,0,1]:[-1,1];
  // One plank along the stringers for far away and for the shadow, under the treads.
  if (open) for (const up of [1,-1]) {const q=[[-half+.04,end,0],[half-.04,end,0],[half-.04,start,0],[-half+.04,start,0]].map(([a,o])=>F(s+a,from-rise-t-slope*(o-start)-.09,o));polygon(b,up>0?q:q.reverse(),side,null,x);}
  for (const k of lines) {
    const at=s+k*(half-.03),w=.019,buf=open?e:b,xx=open?xe:x;
    // The board, slice by slice between notches (each slice is convex): flat notch on top, the sloped underside or the pad below.
    for (let i=1;i<=n;i++) {
      const o0=start+(i-1)*run,o1=o0+run,y=from-i*rise-t,lo=o=>Math.max(under(o),floor),cut=under(o0)>floor && under(o1)<floor?o0+(under(o0)-floor)/slope:null;
      const ring=[[o0,y],[o1,y],[o1,lo(o1)],...(cut?[[cut,floor]]:[]),[o0,lo(o0)]];
      for (const d of open?[-w,w]:[k*w]) {const pts=ring.map(([o,yy])=>F(at+d,yy,o));polygon(buf,d<0?pts.slice().reverse():pts,side,null,xx);}
      if (!open) continue;
      // Riser face of the notch, and the underside.
      const above=i===1?from-.04:from-(i-1)*rise-t;
      polygon(buf,[F(at-w,y,o0),F(at+w,y,o0),F(at+w,above,o0),F(at-w,above,o0)],side,null,xx);
      polygon(buf,[F(at-w,lo(o0),o0),F(at+w,lo(o0),o0),F(at+w,lo(o1),o1),F(at-w,lo(o1),o1)],scale(side,.8),null,xx);
      if (i===n) polygon(buf,[F(at-w,y,o1),F(at-w,lo(o1),o1),F(at+w,lo(o1),o1),F(at+w,y,o1)],side,null,xx);
    }
  }
  for (let i=1;i<=n;i++) {
    const top=from-i*rise,o=start+(i-1)*run;
    if (!open) {box(b,F,s-half,s+half,top-t,top,o+.004,o+run+.025,colour,x,'b');box(e,F,s-half+.02,s+half-.02,top,top+rise-t,o+.005,o+.024,side,xe,'u');continue;}
    // Two boards, the outer one carried a little past the stringer: the nosing.
    box(e,F,s-half,s+half,top-t,top,o+.004,o+run/2-.004,colour,xe,'');
    box(e,F,s-half,s+half,top-t,top,o+run/2+.004,o+run+.025,colour,xe,'');
  }
  // Footing pad.
  box(sink.buf('bldgTrim'),F,s-half-.1,s+half+.1,foot-.25,foot+.02,Math.min(end-.4,start+(from-rise-t-depth-floor)/slope-.1),end+.4,[.42,.41,.38],[FINISH.concrete,0],'d');
}

// Guards on both sides: posts at the head and the foot meet a handrail that follows the nosings, balusters stand on a
// bottom rail parallel to it. Iron for poured steps, timber for built ones.
function guards(sink,{n,rise,run},{F,s,half,from,start,wood,colour}) {
  const r=sink.near('bldgTrim',FADE.fine),m=[wood?FINISH.wood:FINISH.metal,FADE.fine],end=start+n*run,H=.9;
  const nose=o=>from-rise*(o-start)/run-rise;      // the line through the tread nosings
  const p=wood?.045:.02,rail=wood?.035:.018;
  for (const k of [-1,1]) {
    const at=s+k*(half-(wood?.06:.05)),a=start+p+.02,z=end-p-.04;
    // Posts: at the head (from the landing) and the foot (from the last tread), each reaching just past the rail.
    for (const [o,base] of [[a,from],[z,nose(z)]]) box(r,F,at-p,at+p,base-(wood?.2:0),nose(o)+H+.1,o-p,o+p,colour,m,'d');
    // Handrail and bottom rail between the posts.
    for (const [lift,w] of [[H,rail],[.12,rail*.7]]) rod(r,F,at,nose(a)+lift,a+p,nose(z)+lift,z-p,w,colour,m);
    const count=Math.max(1,Math.round((z-a)/(wood?.11:.15)));
    for (let i=1;i<count;i++) {
      const o=a+(z-a)*i/count,y0=nose(o)+.12,y1=nose(o)+H,q=wood?.018:.009;
      box(r,F,at-q,at+q,y0,y1,o-q,o+q,colour,m,'ud');
    }
  }
}
// Square rod between two points of one vertical plane s=at.
export function rod(b,F,at,y0,o0,y1,o1,w,colour,x) {
  const c=[[-w,-w],[w,-w],[w,w],[-w,w]];
  for (let k=0;k<4;k++) {
    const [ds0,dy0]=c[k],[ds1,dy1]=c[(k+1)%4];
    polygon(b,[F(at+ds0,y0+dy0,o0),F(at+ds1,y0+dy1,o0),F(at+ds1,y1+dy1,o1),F(at+ds0,y1+dy0,o1)],colour,null,x);
  }
}
