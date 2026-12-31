// The pieces that make a house type readable from the street, over the plain shell: the gable over a porch that lies under the main roof,
// canted bays and corner turrets, an upper floor that stands out over the lower one, half timber, knee braces, round window heads.
import {polygon,box} from './mesh.js';
import {FADE,wallPolygon} from './shell.js';
import {pane,casing,OPEN,MUNTIN} from './openings.js';
import {WALL,FINISH,ROOF,scale,mix,rgb} from './style.js';
import {heightAt,solid,SIDE} from './roof.js';
import {wallFaces,runs} from './faces.js';
import {clip} from './poly.js';

const paint=[FINISH.paint,0],TIMBER=rgb('#4a3a2e');
/** A solid with its walls out where its roof is: what the house was before its porch was cut from it. */
export const whole=s=>s.inset?solid({...s,rect:s.span,inset:null}):s;
const outOf=(l,front)=>SIDE[front][0]*l.u+SIDE[front][1]*l.v;

/** Walls over the beam of a porch under the main roof: the street gable, and the two ends under the slope. -> front faces for their windows */
export function porchWalls(sink,place,d,style,seed,beam) {
  const out=[],f=d.front,line=Math.max(...d.solids.filter(s=>s.inset).map(s=>[s.span[2],s.span[3],-s.span[0],-s.span[1]][f])),band=style.gable ?? {code:style.code,colour:style.wall};
  for (const face of wallFaces(d.solids.map(whole))) {
    const l=face.line,s=d.solids[face.solid];
    if (!s.inset) continue;
    const F=place.face(l),rel=(face.side-f+4)%4;
    if (rel===2 || rel===0 && Math.abs(outOf(l,f)-line)>.1) continue;
    for (const q of face.spans) {
      if (!q.ground) continue;
      let s0=q.s0,s1=q.s1;
      if (rel) {
        // Only what stands before the wall that was set back.
        const step=SIDE[f][0]*l.ru+SIDE[f][1]*l.rv,at=(line-d.porch.depth-outOf(l,f))/step;
        if (step>0) s0=Math.max(s0,at);else s1=Math.min(s1,at);
        if (s1-s0<.05) continue;
      }
      const top=t=>q.t0+(q.t1-q.t0)*(t-q.s0)/Math.max(1e-6,q.s1-q.s0),pts=clip([[s0,beam],[s1,beam],[s1,Math.max(beam,top(s1)-.015)],[s0,Math.max(beam,top(s0)-.015)]].filter((p,i,a)=>Math.hypot(p[0]-a[(i+3)%4][0],p[1]-a[(i+3)%4][1])>1e-4),0,1,-beam);
      if (pts.length>2) {
        wallPolygon(sink,F,pts,top,[band],seed,l.u*l.ru+l.v*l.rv);
        // Its back, seen from under the porch.
        polygon(sink.buf('bldgTrim'),pts.slice().reverse().map(([t,y])=>F(t,y,-.05)),scale(style.trim,.7),null,paint);
      }
    }
    if (!rel) out.push(face);
  }
  return out;
}

/** Highest point of a run of wall and how far it stands over the lower of its ends. */
export function peak(r) {
  let best=null;
  for (const p of r.parts) for (const [s,y] of [[p.s0,p.t0],[p.s1,p.t1]]) if (!best || y>best.y) best={s,y};
  const low=Math.min(r.topAt(r.s0+.01),r.topAt(r.s1-.01));
  return best && best.y>low+.7?{...best,low}:null;
}

/** Half timber, knee braces and vents of the street gables, and the boards that close a gable's foot. */
export function gables(sink,{place,d,faces,style,look,random}) {
  const near=sink.near('bldgTrim',FADE.trim),x=[FINISH.paint,FADE.trim],wood=[FINISH.wood,FADE.trim];
  for (const face of faces) {
    const s=d.solids[face.solid];
    if (face.side!==d.front || !s || s.dormer) continue;
    const F=place.face(face.line);
    for (const ground of [true,false]) for (const r of runs(face,ground)) {
      const p=peak(r),width=r.s1-r.s0;
      if (!p || width<2.4) continue;
      const foot=Math.max(p.low,s.eave)-.05,rise=p.y-foot,over=s.over[face.local],roofAt=t=>r.topAt(t)-.1;
      if (look.timber) {
        const n=Math.max(2,Math.round(width/.95)),board=(a,b,y0a,y0b,t=.075)=>polygon(near,[F(a-t,y0a,.03),F(a+t,y0a,.03),F(b+t,y0b,.03),F(b-t,y0b,.03)],TIMBER,null,wood);
        box(near,F,r.s0,r.s1,foot-.1,foot+.1,0,.045,TIMBER,wood,'b');
        for (let i=1;i<n;i++) {const t=r.s0+width*i/n,top=roofAt(t);if (top>foot+.4) board(t,t,foot,top);}
        // The ridge need not stand over the middle: each side goes by the roof line over it.
        const reach=(y,k)=>{let t=p.s;while (t>r.s0 && t<r.s1 && roofAt(t)>y) t+=k*.05;return t;};
        if (rise>1.7) {const y=foot+rise*.45,a=reach(y,-1)+.1,b=reach(y,1)-.1;if (b>a+.5) box(near,F,a,b,y-.06,y+.06,0,.04,TIMBER,wood,'b');}
        for (const k of [-1,1]) {const wide=k<0?p.s-r.s0:r.s1-p.s,c=p.s+k*wide*.48;if (wide>1) board(c,c-k*Math.min(.55,wide*.2),foot,Math.min(foot+rise*.5,roofAt(c)));}
      }
      if (look.brackets && over>.3) {
        // Timber braces under the rake: at the feet, half way up and under the ridge.
        const dy=.5,list=[r.s0+.1,(r.s0+p.s)/2,p.s,(r.s1+p.s)/2,r.s1-.1];
        for (const [i,t] of (width<5?[list[0],p.s,list[4]]:list).entries()) {
          const y=roofAt(Math.max(r.s0+.02,Math.min(r.s1-.02,t)))-.1,w=.05,reach=over-.06;
          box(near,F,t-w,t+w,y-.1,y,0,reach,style.trim,x,'b');
          box(near,F,t-w,t+w,y-dy,y-.1,0,.09,style.trim,x,'bu');
          const G=(a,h,o)=>F(a,h+(o/reach)*(dy-.16),o);
          box(near,G,t-w*.8,t+w*.8,y-dy+.02,y-dy+.12,.06,reach-.04,style.trim,x,'bfd');
          if (i>9) break;
        }
      }
      if (look.returns && over>.12 && ground && d.solids[face.solid].type==='gable' && !s.hipped && !s.lift) for (const [t,k] of [[r.s0,1],[r.s1,-1]]) {
        // The cornice turns the corner and stops: a Greek revival habit that stayed with plain gable fronts for a century.
        const a=t-k*.22,b=t+k*Math.min(.75,width*.14),y=s.eave-s.slope*.1;
        box(near,F,Math.min(a,b),Math.max(a,b),y-.24,y,0,over+.02,style.trim,x,'b');
      }
    }
  }
}

/** A canted bay: three walls with their windows and a small hipped roof. o: {sink, F (face), s, w, depth, storeys, y0 (foot), top, zero: height of the floor, style, seed, floors:[{y,sill,head}], win} */
export function cantedBay({sink,F,s,w,depth,y0,top,style,seed,floors,win,zero=0,roof=true,band=null,code=style.code,colour=style.wall}) {
  sink.claims?.take('bay',F,s,y0,w,top-y0);
  const cant=Math.min(depth*1.05,w*.3),back=s-w/2,pts=[[back,0],[back+cant,depth],[back+w-cant,depth],[back+w,0]],wall=sink.buf('bldgWall'),trim=sink.buf('bldgTrim');
  for (let i=0;i<3;i++) {
    const [a,b]=[pts[i],pts[i+1]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ds=(b[0]-a[0])/len,dq=(b[1]-a[1])/len;
    // Along the canted wall, its own outward direction to the right of the way.
    const G=(t,y,o=0)=>F(a[0]+ds*t-dq*o,y,a[1]+dq*t+ds*o);
    const bands=[{to:zero-.12,code:style.skirt ?? WALL.concrete,colour:style.foundation},...(band?[{to:zero+band.height,code:band.code,colour:band.colour}]:[]),{code,colour}];
    wallPolygon(sink,G,[[0,y0],[len,y0],[len,top],[0,top]],()=>top,bands,seed,a[0]);
    const wide=i===1?Math.min(len-.3,i===1 && win.living==='triple' && len>2?2:1.05):Math.min(len-.26,.78);
    if (wide>.45) for (const fl of floors) {
      const y=fl.y+fl.head-win.tall+(win.tall>1.6?.16:0),h=Math.min(win.tall,top-.22-y);
      if (h<.7) continue;
      const kind=wide>1.7?OPEN.pair:OPEN.hung;
      pane(sink,G,len/2,y,wide,h,kind+(style.muntins?MUNTIN:0),style.frame,(seed+i*29+fl.y*7)&255,.08);
      casing(sink,G,len/2,y,wide,h,{kind:code===WALL.brick || code===WALL.stone?'sill':code===WALL.stucco?'none':'board',colour:code===WALL.brick?scale(colour,1.05):style.trim,width:.085});
    }
    box(trim,G,-.03,len+.03,top-.16,top+.02,0,.07,style.trim,paint,'b');
  }
  if (roof) {
    const R=sink.buf('bldgRoof'),e=[style.roofCode*256+seed],o=.16,peakY=top+depth*.62,A=[[back-o*.6,0],[back+cant-o*.4,depth+o],[back+w-cant+o*.4,depth+o],[back+w+o*.6,0]],B=[[s-w*.2,0],[s+w*.2,0]];
    const P=([a,b],y)=>F(a,y,b),uv=(_,i)=>[[0,0],[w*.4,0],[w*.3,depth],[0,depth]][i] ?? [0,0];
    polygon(R,[P(A[1],top),P(A[2],top),P(B[1],peakY),P(B[0],peakY)],style.roof,uv,e);
    polygon(R,[P(A[0],top),P(A[1],top),P(B[0],peakY)],style.roof,uv,e);
    polygon(R,[P(A[2],top),P(A[3],top),P(B[1],peakY)],style.roof,uv,e);
    polygon(trim,[P(A[0],top),P(A[3],top),P(A[2],top),P(A[1],top)],scale(style.trim,.8),null,paint);
  } else polygon(trim,[F(back,top,0),F(back+cant,top,depth),F(back+w-cant,top,depth),F(back+w,top,0)],scale(style.trim,.9),null,paint);
}

/** A bow window: three lights that stand out of the wall on a seat, under a little roof of their own. */
export function bowWindow(sink,F,{s,y,w,h},{style,seed,muntin}) {
  sink.claims?.take('bay',F,s,y,w+.24,h);
  const out=.4,back=w/2+.12,front=w*.32,T=sink.buf('bldgTrim'),R=sink.buf('bldgRoof'),pts=[[s-back,0],[s-front,out],[s+front,out],[s+back,0]],y0=y-.1,y1=y+h+.08;
  for (let i=0;i<3;i++) {
    const [a,b]=[pts[i],pts[i+1]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ds=(b[0]-a[0])/len,dq=(b[1]-a[1])/len,G=(t,h,o=0)=>F(a[0]+ds*t-dq*o,h,a[1]+dq*t+ds*o);
    polygon(T,[G(0,y0),G(len,y0),G(len,y1),G(0,y1)],style.trim,null,paint);
    pane(sink,G,len/2,y,len-.14,h,(i===1 && len>1.5?OPEN.triple:i===1 && len>1?OPEN.pair:OPEN.hung)+muntin,style.frame,(seed*7+i*37)&255,.055);
  }
  const P=([a,o],h,k=1)=>F(s+(a-s)*k,h,o*k),slope=[style.roofCode*256+seed],uv=(_,i)=>[i%3?w*.6:0,i<2?0:out];
  polygon(R,[P(pts[1],y1,1.1),P(pts[2],y1,1.1),F(s+front*.9,y1+.24,0),F(s-front*.9,y1+.24,0)],style.roof,uv,slope);
  polygon(R,[P(pts[0],y1,1.06),P(pts[1],y1,1.1),F(s-front*.9,y1+.24,0)],style.roof,uv,slope);
  polygon(R,[P(pts[2],y1,1.1),P(pts[3],y1,1.06),F(s+front*.9,y1+.24,0)],style.roof,uv,slope);
  polygon(T,[P(pts[0],y0),P(pts[3],y0),P(pts[2],y0),P(pts[1],y0)],scale(style.trim,.7),null,paint);
}

/** A round corner tower with its own pointed roof, for houses whose roof no survey saw. at: [u,v] its middle. */
export function turret(sink,place,{u,v,r,y0,eave,rise,style,seed,floors,facing}) {
  const n=8,W=sink.buf('bldgWall'),R=sink.buf('bldgRoof'),T=sink.buf('bldgTrim');
  const P=(k,rad)=>{const a=(k+.5)/n*Math.PI*2;return [u+Math.cos(a)*rad,v+Math.sin(a)*rad];};
  for (let k=0;k<n;k++) {
    // Seen from outside, u right and v toward the viewer, the corners run from the later to the earlier.
    const a=P(k+1,r),b=P(k,r),len=Math.hypot(a[0]-b[0],a[1]-b[1]),nx=(a[0]+b[0])/2-u,nv=(a[1]+b[1])/2-v,m=Math.hypot(nx,nv);
    const F=(t,y,o=0)=>place.at(a[0]+(b[0]-a[0])*t/len+nx/m*o,a[1]+(b[1]-a[1])*t/len+nv/m*o,y);
    wallPolygon(sink,F,[[0,y0],[len,y0],[len,eave],[0,eave]],()=>eave,[{to:-.12,code:style.skirt ?? WALL.concrete,colour:style.foundation},{to:2.66,code:style.code,colour:style.wall},{code:WALL.shake,colour:style.gable?.colour ?? style.wall}],seed,k*len);
    if (nx/m*facing[0]+nv/m*facing[1]>-.2) for (const fl of floors) {
      const w=Math.min(.8,len-.24),h=1.5;
      pane(sink,F,len/2,fl.y+.68,w,h,OPEN.hung,style.frame,(seed+k*13+fl.y*7)&255,.06);
      casing(sink,F,len/2,fl.y+.68,w,h,{kind:'board',colour:style.trim,width:.08});
    }
    const c=P(k+1,r+.3),e=P(k,r+.3),top=place.at(u,v,eave+rise);
    polygon(R,[place.at(c[0],c[1],eave),place.at(e[0],e[1],eave),top],style.roof,(_,i)=>[[0,0],[len,0],[len/2,rise]][i],[style.roofCode*256+seed]);
    polygon(T,[place.at(c[0],c[1],eave-.16),place.at(e[0],e[1],eave-.16),place.at(e[0],e[1],eave),place.at(c[0],c[1],eave)],style.trim,null,paint);
    polygon(T,[place.at(e[0],e[1],eave-.16),place.at(c[0],c[1],eave-.16),place.at(u,v,eave-.16)],scale(style.trim,.8),null,paint);
  }
}

/** An upper floor that stands out over the lower: one box of wall before the old one, its shadow line and its returns. -> how far windows on it move out */
export function jetty(sink,F,run,{y,out,top,style,seed}) {
  const code=style.accent?.code ?? (style.wainscot?style.code:style.code),colour=style.accent?.colour ?? style.wall,a=run.s0,b=run.s1,G=(s,h,o=0)=>F(s,h,out+o);
  wallPolygon(sink,G,[[a,y],[b,y],[b,top(b)],[a,top(a)]],top,[{code,colour}],seed,0);
  const t=sink.buf('bldgTrim');
  polygon(t,[F(a,y,0),F(b,y,0),F(b,y,out),F(a,y,out)],scale(style.trim,.62),null,paint);
  for (const [s,k] of [[a,-1],[b,1]]) wallPolygon(sink,k<0?(q,h)=>F(s,h,q):(q,h)=>F(s,h,out-q),[[0,y],[out,y],[out,top(s)-.02],[0,top(s)-.02]],()=>top(s),[{code,colour}],seed,0);
  box(sink.near('bldgTrim',FADE.trim),G,a,b,y-.02,y+.16,0,.03,style.trim,[FINISH.paint,FADE.trim],'b');
}

/** A half round light over an opening, in its own casing. */
export function fan(sink,F,s,y,w,{colour,frame,masonry=false,wall=colour,ring=.1}) {
  const g=sink.buf('bldgTrim'),near=sink.near('bldgTrim',FADE.trim),n=8,r=w/2,rise=Math.min(r,.62)/r,P=(k,rad,o)=>{const a=Math.PI*k/n;return F(s-Math.cos(a)*rad,y+Math.sin(a)*rad*rise,o);};
  polygon(g,[...Array.from({length:n+1},(_,k)=>P(n-k,r,.02))],[.10,.135,.155],null,[FINISH.glass,0]);
  const c=masonry?scale(wall,.82):colour;
  for (let k=0;k<n;k++) polygon(g,[P(k,r+ring,.045),P(k,r-.03,.045),P(k+1,r-.03,.045),P(k+1,r+ring,.045)],c,null,[masonry?FINISH.concrete:FINISH.paint,0]);
  for (const a of [.25,.5,.75]) {const t=Math.PI*a,dx=-Math.cos(t),dy=Math.sin(t)*rise,m=.012;polygon(near,[F(s-m*dy,y+m*dx,.04),F(s+m*dy,y-m*dx,.04),F(s+dx*r+m*dy,y+dy*r-m*dx,.04),F(s+dx*r-m*dy,y+dy*r+m*dx,.04)],frame,null,[FINISH.paint,FADE.trim]);}
}
export {heightAt,mix,ROOF};
