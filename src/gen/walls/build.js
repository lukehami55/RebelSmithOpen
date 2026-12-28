// Retaining walls as built: straight bays whose tops step with the ground (or run with it), a coping, ends that die into the bank, a pipe
// rail where people walk above, and the steps a door's walk climbs through them, between cheek walls, with a handrail. All of it in the
// building kit's own wall and trim materials.
import {Sink,polygon,box} from '../buildings/mesh.js';
import {FINISH,WALL} from '../buildings/style.js';
import {THICK} from './plan.js';
import {wallOf} from './kit.js';
import {ROCKS} from '../rock/kinds.js';
import {kindAt} from '../rock/find.js';
import {hashPoint} from '../../core/rng.js';

const FOOT=.35,WORN=.45,RAIL=1.07,PIPE=.024,FALL=.2,SLOPE=.09;
const OPEN=2.4; // no eave shades the top of a wall that stands in the open (shaders/wall.js darkens what is close below one)
const lerp=(a,b,t)=>a+(b-a)*t;
/** A place on a wall's line, s metres along it. */
function at(line,s) {
  let i=1;
  while (i<line.length-1 && line[i].s<s) i++;
  const a=line[i-1],b=line[i],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s || 1))),m=k=>lerp(a[k],b[k],t),n=Math.hypot(m('nx'),m('nz')) || 1;
  return {x:m('x'),z:m('z'),nx:m('nx')/n,nz:m('nz')/n,s};
}

/** -> {meshes, colliders, count:{metres, steps}} of the walls whose middles lie in the tile. */
export function buildYardWalls(walls,tile,field) {
  const stones=[[],[]],sink=new Sink(),[w,n,e,s]=tile.bounds,mine=(x,z)=>x>=w && x<e && z>=n && z<s,count={metres:0,steps:0,kinds:{}};
  for (const wall of walls) {
    const {line}=wall,ends=[];
    const cuts=[...wall.stairs,...(wall.cuts ?? [])].map(q=>[q.s-q.half-.05,q.s+q.half+.05]).sort((a,b)=>a[0]-b[0]);
    for (const part of wall.parts) {
      const look=part.look ??= wallOf({lot:part.lot,rise:part.lot.rise,use:wall.use,biome:tile.region?.biome,tags:wall.tags});
      // Between the steps cut through it, whole bays of about the same length.
      let from=part.from;
      for (const [c0,c1] of [...cuts.filter(c=>c[1]>part.from && c[0]<part.to),[part.to,part.to]]) {
        if (c0-from>.25) bays(from,Math.min(c0,part.to),look);
        from=Math.max(from,c1);
      }
    }
    function bays(from,to,look) {
      const {spec}=look,size=spec.bay || 6,tall=Math.max(...line.map(q=>q.yHigh-q.yLow))>.9,short=k=>tall && !wall.joined?.[k] && (k?to>=line.at(-1).s-.1:from<=line[0].s+.1)?Math.max(3,Math.round(wall.ends[k]/1.1)):0,cut=cutsOf(from,to,size,short(0),short(1));
      // The next tile counts its bays from another end: both meet on the border itself, and close their bays there.
      const border=crossings(line,tile.bounds).filter(q=>q>from+.05 && q<to-.05),edge=q=>border.some(v=>Math.abs(v-q)<1e-6);
      for (const q of border) {for (let k=cut.length-2;k>0;k--) if (Math.abs(cut[k]-q)<.5 && !edge(cut[k])) cut.splice(k,1);cut.push(q);}
      cut.sort((a,b)=>a-b);
      const m=cut.length-1,list=[],fall=spec.bay?FALL:SLOPE;
      const behind=line.filter(q=>q.s>=from-.01 && q.s<=to+.01).concat([at(line,from),at(line,to)]).sort((p,q)=>p.s-q.s).map(p=>[p.s,Math.max(...[-1,1].map(k=>field.height(p.x+p.nx*k*(THICK/2+.12),p.z+p.nz*k*(THICK/2+.12))))]);
      // (Along the street's own slope, and no further than a few bays: it follows a hill.)
      const mt=behind.reduce((q,[t])=>q+t,0)/behind.length,mh=behind.reduce((q,[,h])=>q+h,0)/behind.length,g=behind.reduce((q,[t,h])=>q+(t-mt)*(h-mh),0)/(behind.reduce((q,[t])=>q+(t-mt)**2,0) || 1);
      // Toward an end of its own a wall comes down with the bank it holds, in short steps, and does not stand on over a lawn.
      const free=[wall.joined?.[0]?-1e3:line[0].s,wall.joined?.[1]?1e3:line.at(-1).s],near=s=>Math.min(s-free[0],free[1]-s);
      const local=s=>{let i=1;const l=behind;while (i<l.length-1 && l[i][0]<s) i++;const [a,b]=[l[i-1],l[i]],t=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0] || 1)));return lerp(a[1],b[1],t);};
      const held=s=>Math.min(local(s)+.25+.3*Math.max(0,near(s)-1.2)**1.5,behind.reduce((y,[t,h])=>Math.abs(s-t)<8?Math.max(y,h+g*(s-t)-Math.abs(s-t)*fall):y,-Infinity));
      for (let k=0;k<m;k++) {
        const a=cut[k],b=cut[k+1],inner=line.filter(q=>q.s>a+.2 && q.s<b-.2).map(q=>q.s),points=[a,...inner,b].map(q=>{
          const p=at(line,q);
          // (Its foot goes beneath the lowest ground about it: where that falls off along the wall, one place says too little.)
          const foot=Math.min(...[-1.6,-.8,0,.8,1.6].flatMap(u=>[THICK/2+.12,.8].map(o=>field.height(p.x-p.nx*o-p.nz*u,p.z-p.nz*o+p.nx*u))))-FOOT;
          return {...p,foot,low:field.height(p.x-p.nx*(THICK/2+.12),p.z-p.nz*(THICK/2+.12)),high:field.height(p.x+p.nx*(THICK/2+.12),p.z+p.nz*(THICK/2+.12))};
        });
        // Nearly straight and even between two places: the one between them is not needed.
        for (let i=points.length-2;i>0;i--) {
          const p=points[i-1],q=points[i],r=points[i+1],t=(q.s-p.s)/(r.s-p.s);
          if (Math.hypot(q.x-lerp(p.x,r.x,t),q.z-lerp(p.z,r.z,t))<.03 && (spec.bay || Math.abs(q.high-lerp(p.high,r.high,t))<.05) && Math.abs(q.low-lerp(p.low,r.low,t))<.12) points.splice(i,1);
        }
        const over=spec.over;
        // Where the ground behind falls away toward an end the top does not run down with it: it steps, or slopes as a street does.
        if (spec.bay) {const top=Math.max(...points.map(p=>held(p.s)))+over;for (const p of points) p.top=top;}
        else for (const p of points) p.top=held(p.s)+over;
        if (Math.max(...points.map(p=>p.top-p.low))>.24) list.push(points);else list.push(null);
      }
      // No bay stands up alone between two lower ones, but for the ground it holds.
      if (spec.bay) for (let k=1;k<m-1;k++) {
        const [p,q,r]=[list[k-1],list[k],list[k+1]];
        if (!p || !q || !r || q[0].top<=Math.max(p[0].top,r[0].top)) continue;
        const top=Math.min(q[0].top,Math.max(p[0].top,r[0].top,...q.map(v=>v.high+.04)));
        for (const v of q) v.top=top;
      }
      // Stones run on from bay to bay: they are counted from one level.
      const foot=Math.min(...line.map(p=>p.yLow));
      list.forEach((points,k)=>{
        if (!points) return;
        const mid=at(line,(points[0].s+points.at(-1).s)/2);
        if (!mine(mid.x,mid.z)) return;
        const before=edge(cut[k])?null:list[k-1]?.at(-1).top ?? null,after=edge(cut[k+1])?null:list[k+1]?.[0].top ?? null;
        bay(points,look,before,after,foot);
        if (look.spec.boulders) boulders(points,tile,stones);
        count.metres+=points.at(-1).s-points[0].s;count.kinds[look.kind]=(count.kinds[look.kind] ?? 0)+points.at(-1).s-points[0].s;
      });
      ends.push([from,list[0]?.[0]],[to,list.at(-1)?.at(-1)]);
      if (wall.use==='under' || wall.use==='mapped' && look.chance<.35) rails(list.filter(Boolean),look);
    }
    function bay(points,{spec,tone,seed,wear},before,after,floor) {
      const b=sink.buf('bldgWall'),trim=sink.buf('bldgTrim'),code=spec.code*256+seed+WORN*wear,base=spec.code===WALL.field?floor:Math.min(...points.map(p=>p.low)),h=THICK/2,y0=p=>p.foot;
      const front=(p,y)=>-h-spec.lean*Math.max(0,p.top-y),P=(p,o,y)=>[p.x+p.nx*o,y,p.z+p.nz*o];
      // A cast wall's joints lie where its bays meet: three metres of the surface to every bay (shaders/wall.js).
      const s0=points[0].s,s1=points.at(-1).s,pour=Math.round(s0/3.05)*3.05,along=spec.code===WALL.cast?s=>pour+(s-s0)*(s1-s0>2?3.05/(s1-s0):1):s=>s;
      const face=(pts,dir,u)=>{turn(pts,dir);polygon(b,pts,tone,p=>[u?u(p):along(p[3]),p[1]-base],p=>[OPEN+Math.max(0,p[4]-p[1]),code]);};
      const F=(p,o,y)=>[...P(p,o,y),p.s,p.top];
      for (let i=1;i<points.length;i++) {
        const p=points[i-1],q=points[i];
        if (Math.max(p.top-p.low,q.top-q.low)>.25) sink.colliders.push({type:'prism',kind:'wall',material:spec.solid,y0:Math.min(p.low,q.low)-FOOT,y1:Math.max(p.top,q.top)+(spec.cap?.high ?? 0),ring:[P(p,-h,0),P(q,-h,0),P(q,h,0),P(p,h,0)].map(v=>[v[0],v[2]])});
      }
      const crest=spec.rough?uneven(points,seed):points;
      for (let i=1;i<crest.length;i++) {
        const p=crest[i-1],q=crest[i],out=[-(p.nx+q.nx),0,-(p.nz+q.nz)],back=[-out[0],0,-out[2]];
        face([F(p,front(p,y0(p)),y0(p)),F(q,front(q,y0(q)),y0(q)),F(q,-h,q.top),F(p,-h,p.top)],out);
        face([F(p,h,Math.min(p.top-.05,p.high)-.3),F(q,h,Math.min(q.top-.05,q.high)-.3),F(q,h,q.top),F(p,h,p.top)],back);
        const cap=spec.cap,o=h+(cap?.proud ?? 0),up=cap?.high ?? 0,tint=cap?(spec.code===WALL.field?tone.map(v=>v*1.15):spec.code===9?tone.map(v=>v*1.06):[.36,.345,.31]):tone.map(v=>v*1.08),x=[FINISH.concrete,0];
        const slab=[P(p,-o,p.top+up),P(q,-o,q.top+up),P(q,o,q.top+up),P(p,o,p.top+up)];
        flat(trim,slab,[0,1,0],tint,x);
        if (cap) {
          flat(trim,[P(p,-o,p.top),P(q,-o,q.top),P(q,-o,q.top+up),P(p,-o,p.top+up)],out,tint,x);
          flat(trim,[P(p,o,p.top),P(q,o,q.top),P(q,o,q.top+up),P(p,o,p.top+up)],back,tint,x);
          if (cap.proud>.03) flat(trim,[P(p,-o,p.top),P(q,-o,q.top),P(q,-h,q.top),P(p,-h,p.top)],[0,-1,0],tint,x);
        }
      }
      // Its two ends, as far as the next bay does not hide them.
      const p=points[0],q=points.at(-1),l=Math.hypot(q.x-p.x,q.z-p.z) || 1,dx=(q.x-p.x)/l,dz=(q.z-p.z)/l;
      for (const [r,other,sign] of [[p,before,-1],[q,after,1]]) {
        // (Of two bays that lean, the higher one stands further out all the way down.)
        const from=other===null || spec.lean && r.top>other?y0(r):other;
        if (from>r.top-.02) continue;
        face([F(r,front(r,from),from),F(r,h,from),F(r,h,r.top),F(r,-h,r.top)],[dx*sign,0,dz*sign],v=>(v[0]-r.x)*r.nx+(v[2]-r.z)*r.nz);
        if (spec.cap) {const o=h+spec.cap.proud;flat(trim,[P(r,-o,r.top),P(r,o,r.top),P(r,o,r.top+spec.cap.high),P(r,-o,r.top+spec.cap.high)],[dx*sign,0,dz*sign],spec.code===WALL.field?tone:[.36,.345,.31],[FINISH.concrete,0]);}
      }
    }
    /** Two pipes on posts along the top of a wall with a walk or a street above it. */
    function rails(list,look) {
      const points=list.flat().filter((p,i,a)=>p.high-p.low>.7 && (!i || p.s-a[i-1].s>.02));
      if (points.length<2) return;
      const dark=look.chance<.12?[.02,.02,.022]:[.30,.31,.32],x=[FINISH.metal,0],up=look.spec.cap?.high ?? 0;
      for (let i=1;i<points.length;i++) {
        const p=points[i-1],q=points[i];
        if (q.s-p.s>4 || !mine((p.x+q.x)/2,(p.z+q.z)/2)) continue;
        for (const h of [RAIL,RAIL*.52]) pipe(sink,[p.x,p.top+up+h,p.z],[q.x,q.top+up+h,q.z],PIPE,dark,x);
        for (let k=0,m=Math.max(1,Math.round((q.s-p.s)/2.4));k<m;k++) {const t=k/m,y=lerp(p.top,q.top,t)+up;pipe(sink,[lerp(p.x,q.x,t),y-.02,lerp(p.z,q.z,t)],[lerp(p.x,q.x,t),y+RAIL,lerp(p.z,q.z,t)],PIPE,dark,x);}
      }
    }
    for (const q of wall.stairs) if (mine(q.x,q.z)) {stairs(sink,wall,q,field);count.steps++;}
  }
  walkSteps(tile,walls,field,sink,mine,count);
  const out=sink.output();
  return {meshes:out.meshes,colliders:sink.colliders,count,instances:stones.flatMap((data,k)=>data.length?[{kind:`rock.laid${k}`,count:data.length/12,data:Float32Array.from(data)}]:[])};
}

/** The boulders of a rockery: big ones at its foot, each course laid back on the one below, none of them alike. */
function boulders(points,tile,out) {
  const kind=ROCKS[kindAt(tile.origin,points[0].x,points[0].z)] ?? ROCKS.granite,rock=kind.stone<.4?ROCKS.trap:kind,h=(x,z,k)=>hashPoint(Math.round(x*20),Math.round(z*20),7200+k)/4294967296;
  for (let i=1;i<points.length;i++) {
    const p=points[i-1],q=points[i],L=q.s-p.s,tall=Math.max(p.top-p.low,q.top-q.low);
    if (L<.1 || tall<.15) continue;
    const courses=Math.max(1,Math.round(tall/.52));
    for (let c=0;c<courses;c++) for (let s=.12+.37*(c%2);s<L;) {
      const t=s/L,x0=lerp(p.x,q.x,t),z0=lerp(p.z,q.z,t),r=k=>h(x0,z0,c*12+k),low=lerp(p.low,q.low,t),rise=lerp(p.top,q.top,t)-low;
      if (rise<.12) {s+=.5;continue;}
      const step=rise/courses,wide=(.62+.5*r(0))*(1.12-.14*c),high=Math.min(1,step*(1.25+.35*r(1))+.08),back=-THICK/2-.3*Math.max(0,rise-(c+.5)*step)+.04+.12*(r(2)-.5),y=low+c*step-.12;
      const x=x0+p.nx*back,z=z0+p.nz*back,tone=rock.tones[Math.floor(r(3)*rock.tones.length)],k=.62+.34*r(4);
      out[r(5)<.5?0:1].push(x,y,z,Math.atan2(p.nx,p.nz)+(r(6)-.5)*.7+(r(7)<.5?Math.PI:0),wide*1.08,high,.55+.3*r(8),0,tone[0]*k,tone[1]*k,tone[2]*k,0);
      s+=wide*.9;
    }
  }
}

/** The top of a wall without a coping: the last course lies as its stones do. Its ends stay where the next stretch meets them. */
function uneven(points,seed) {
  const out=[points[0]];
  for (let i=1;i<points.length;i++) {
    const p=points[i-1],q=points[i],m=Math.max(1,Math.round((q.s-p.s)/.6));
    for (let k=1;k<=m;k++) {
      if (k===m) {out.push(q);break;}
      const t=(k+.35*(hashPoint(Math.round(p.s*50)+k,seed,91)/4294967296-.5))/m,v={};
      for (const c of ['x','z','nx','nz','low','foot','high','top','s']) v[c]=lerp(p[c],q[c],t);
      v.top+=.13*(hashPoint(Math.round(p.s*50)+k,seed,92)/4294967296-.5);
      out.push(v);
    }
  }
  return out;
}

/** Where a line passes from one tile to the next, metres along it. */
function crossings(line,[w,n,e,s]) {
  const out=[];
  for (let i=1;i<line.length;i++) for (const [k,v] of [['x',w],['x',e],['z',n],['z',s]]) {
    const a=line[i-1],b=line[i];
    if ((a[k]<v)!==(b[k]<v)) out.push(lerp(a.s,b.s,(v-a[k])/(b[k]-a[k])));
  }
  return out;
}
/** Where the bays of a stretch meet: of one length, but for short ones toward an end that comes down. */
function cutsOf(from,to,size,first,last) {
  const L=to-from,short=1.1,a=L>first*short+1.7?first:0,b=L>(a+last)*short+1.4?last:0,out=[];
  for (let k=0;k<a;k++) out.push(from+k*short);
  const x0=from+a*short,x1=to-b*short,m=Math.max(1,Math.round((x1-x0)/size));
  for (let k=0;k<=m;k++) out.push(lerp(x0,x1,k/m));
  for (let k=b-1;k>=0;k--) out.push(to-k*short);
  return out;
}

/** Steps up through a wall: risers of .17 m between two cheek walls that carry the wall round into the bank. */
function stairs(sink,wall,q,field) {
  const part=wall.parts.find(p=>q.s>=p.from-.01 && q.s<=p.to+.01) ?? wall.parts[0],{spec,tone,seed,wear,chance}=part.look,rx=-q.dz,rz=q.dx;
  const F=(s,y,o)=>[q.x+rx*s-q.dx*o,y,q.z+rz*s-q.dz*o],low=field.height(q.x-q.dx*.25,q.z-q.dz*.25),high=field.height(q.x+q.dx*(q.long+.12),q.z+q.dz*(q.long+.12)),rise=(high-low)/q.n,run=q.long/(q.n-1);
  if (!(rise>.05)) return;
  const trim=sink.buf('bldgTrim'),grey=[.40,.385,.35],x=[FINISH.concrete,0],h=q.half+.05;
  for (let i=1;i<q.n;i++) box(trim,F,-h,h,low+(i-1)*rise-(i===1?.2:.02),low+i*rise,-(i*run+.02),-(i-1)*run,grey,x,'bdlr');
  const b=sink.buf('bldgWall'),code=spec.code*256+seed+WORN*wear,wide=.2;
  for (const k of [-1,1]) {
    const s0=k>0?h:-h-wide,s1=s0+wide,side=t=>field.height(...(p=>[p[0],p[2]])(F(k*(q.half+.55),0,-t))),front=THICK/2+spec.lean*(high-low);
    const top=Math.max(side(.35),side(q.long*.6))+spec.over,end=q.long+.15,face=(pts,dir)=>{turn(pts,dir);polygon(b,pts,tone,p=>[p[3],p[1]-low],p=>[OPEN+Math.max(0,top-p[1]),code]);};
    const V=(s,y,o,u)=>[...F(s,y,o),u];
    // Inner face, front, back and the bit of the outer face that shows over the lawn.
    for (const [s,dir] of [[s0,-1],[s1,1]]) {const inner=dir!==k,y=inner?low-.2:Math.min(side(.35),side(q.long))-.25;face([V(s,y,front,-front),V(s,y,-end,end),V(s,top,-end,end),V(s,top,front,-front)],[rx*dir,0,rz*dir]);}
    face([V(s0,low-FOOT,front,s0),V(s1,low-FOOT,front,s1),V(s1,top,front,s1),V(s0,top,front,s0)],[-q.dx,0,-q.dz]);
    face([V(s0,high-.2,-end,s0),V(s1,high-.2,-end,s1),V(s1,top,-end,s1),V(s0,top,-end,s0)],[q.dx,0,q.dz]);
    const cap=spec.cap ?? {proud:0,high:.02},o=cap.proud;
    box(trim,F,s0-o,s1+o,top,top+cap.high,-end-o,front+o,spec.code===1?[.36,.345,.31]:tone.map(v=>v*1.1),x,'d');
    sink.colliders.push({type:'prism',kind:'wall',material:spec.solid,y0:low-FOOT,y1:top+cap.high,ring:[F(s0,0,front),F(s1,0,front),F(s1,0,-end),F(s0,0,-end)].map(p=>[p[0],p[2]])});
    if (q.n>=4 && (k>0 || q.n>=9)) {
      const dark=chance<.6?[.018,.018,.02]:[.30,.31,.32],m=[FINISH.metal,0],c=k*(q.half-.06),yA=low+rise+.9,yB=high+.9,A=F(c,yA,0),B=F(c,yB,-q.long),A0=F(c,yA-.02,.28),B0=F(c,yB,-q.long-.3);
      pipe(sink,A0,A,.02,dark,m);pipe(sink,A,B,.02,dark,m);pipe(sink,B,B0,.02,dark,m);
      for (const t of q.n>9?[0,.5,1]:[0,1]) {const p=F(c,lerp(yA,yB,t),-q.long*t);pipe(sink,[p[0],p[1]-.92-rise*.5,p[2]],p,.02,dark,m);}
    }
  }
}
/** Any other walk of its own has steps where it climbs steeper than a foot takes on a ramp. */
function walkSteps(tile,walls,field,sink,mine,count) {
  const kind=tile.surfaceAt,trim=sink.buf('bldgTrim'),grey=[.40,.385,.35],x=[FINISH.concrete,0],D=.3;
  // (A walk beside a street climbs as the street does, without steps.)
  const paths=(tile.walkPlan?.lines ?? []).filter(l=>l.kind==='walk' && !l.crossing && !l.beside && !l.path?.bridge);
  for (const {points,half} of [...(tile.frontLines ?? []),...paths]) for (let k=1;k<points.length;k++) {
    const [ax,az]=points[k-1],[bx,bz]=points[k],l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l,m=Math.floor(l/D);
    if (m<3 || !mine((ax+bx)/2,(az+bz)/2)) continue;
    // (Where it meets a wall the ground jumps: that is no flight of its own.)
    const by=walls.filter(w=>w.line.some(q=>Math.hypot(q.x-(ax+bx)/2,q.z-(az+bz)/2)<l/2+2.5));
    const at=i=>{const px=ax+dx*i*D,pz=az+dz*i*D,s=kind(px,pz);return by.some(w=>onLine(w.line,px,pz)) || s!=='sidewalk' && s!=='path' || walls.some(w=>w.stairs.some(q=>Math.hypot(px-q.x-q.dx*q.long/2,pz-q.z-q.dz*q.long/2)<q.long/2+q.half))?null:field.height(px,pz);};
    const y=Array.from({length:m+1},(_,i)=>at(i)),steep=i=>y[i-2]!=null && y[i+2]!=null && y[i]!=null?(y[i+2]-y[i-2])/(4*D):0;
    for (let i=2;i<m-1;i++) {
      const g=steep(i);
      if (Math.abs(g)<.3) continue;
      let j=i;
      while (j<m-2 && steep(j+1)*g>0 && Math.abs(steep(j+1))>.24) j++;
      const rise=Math.abs(y[j]-y[i]),n=Math.round(rise/.17);
      if (n>=3) {
        const up=Math.sign(y[j]-y[i]),from=up>0?i:j,low=y[from],r=rise/n,cx=ax+dx*from*D,cz=az+dz*from*D,ux=dx*up,uz=dz*up,F=(s,h,o)=>[cx-uz*s-ux*o,h,cz+ux*s-uz*o];
        // Each tread where the ground has come up to it, so the flight lies on the slope however that bends.
        let a=0;
        for (let q=1;q<=n;q++) {
          let b=a;
          const top=low+q*r;
          while (b<(j-i)*D && (y[from+up*Math.min(j-i,Math.floor(b/D)+1)] ?? top)<top-.01) b+=.1;
          b=Math.max(b,a+.22);
          box(trim,F,-half-.04,half+.04,top-r-.12,top,-b-.02,-a,grey,x,'bd');
          a=b;
        }
        count.steps++;
      }
      i=j+1;
    }
  }
}
const onLine=(line,x,z)=>line.some((b,i)=>{
  if (!i) return false;
  const a=line[i-1],ex=b.x-a.x,ez=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*ex+(z-a.z)*ez)/(ex*ex+ez*ez || 1)));
  return Math.hypot(x-a.x-ex*t,z-a.z-ez*t)<.9;
});
function flat(b,pts,dir,colour,extra) {turn(pts,dir);polygon(b,pts,colour,null,extra);}
/** Points in the order that makes them look the way of dir. */
function turn(pts,dir) {
  let nx=0,ny=0,nz=0;
  for (let i=0;i<pts.length;i++) {const a=pts[i],c=pts[(i+1)%pts.length];nx+=(a[1]-c[1])*(a[2]+c[2]);ny+=(a[2]-c[2])*(a[0]+c[0]);nz+=(a[0]-c[0])*(a[1]+c[1]);}
  if (nx*dir[0]+ny*dir[1]+nz*dir[2]<0) pts.reverse();
}
/** A square bar between two places: at a pipe's size nobody counts its sides. */
function pipe(sink,a,b,r,colour,extra) {
  const buf=sink.buf('bldgTrim','near'),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);
  if (l<.03) return;
  const u=d.map(v=>v/l),upright=Math.abs(u[1])>.9,s=upright?[1,0,0]:(m=>[-u[2]/m,0,u[0]/m])(Math.hypot(u[0],u[2])),t=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];
  const at=(p,i,j)=>[p[0]+(s[0]*i+t[0]*j)*r,p[1]+(s[1]*i+t[1]*j)*r,p[2]+(s[2]*i+t[2]*j)*r],q=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for (let k=0;k<4;k++) {const [i,j]=q[k],[m,n]=q[(k+1)%4];flat(buf,[at(a,i,j),at(a,m,n),at(b,m,n),at(b,i,j)],[(s[0]*(i+m)+t[0]*(j+n)),(s[1]*(i+m)+t[1]*(j+n)),(s[2]*(i+m)+t[2]*(j+n))],colour,extra);}
}
