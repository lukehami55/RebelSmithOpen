// The driver's door cut out of a finished body along its own shut line, and the cabin seen when it opens. No scene, only numbers.
import {Shell,M} from './shell.js';
import {buildBody,SPECS} from './bodies.js';
import {formOf} from './specs.js';
import {forgedOf} from './forged.js';
import {cabinOf} from './cabin.js';
import {round} from './skin.js';

/** The shut lines the forged bodies were made with (tools/forge/classes.py): [z, y] from the front foot up, over the window and down behind. */
const LINES={
  cuvm:[[.97,.28],[1.0,.55],[1.0,.80],[.97,1.04],[.94,1.15],[.44,1.53],[.15,1.62],[-.13,1.62],[-.13,.28]],
  cuvs:[[.94,.28],[.97,.55],[.97,.78],[.94,1.03],[.91,1.14],[.43,1.48],[.14,1.565],[-.14,1.565],[-.14,.28]],
  cuvl:[[1.07,.30],[1.10,.58],[1.10,.86],[1.07,1.11],[1.04,1.225],[.55,1.60],[.2,1.70],[-.13,1.70],[-.13,.30]],
  sedann:[[1.12,.25],[1.15,.5],[1.13,.72],[1.09,.90],[1.03,1.0],[.42,1.33],[.0,1.40],[-.10,1.40],[-.10,.25]],
  hatch:[[1.05,.25],[1.07,.5],[1.05,.74],[1.01,.92],[.96,1.02],[.42,1.34],[.0,1.42],[-.12,1.42],[-.12,.25]],
  pickupn:[[1.42,.44],[1.435,.7],[1.42,1.0],[1.385,1.26],[1.33,1.38],[.84,1.75],[.55,1.86],[.10,1.89],[.10,.44]],
  pickup:[[1.40,.42],[1.41,.7],[1.40,.95],[1.37,1.20],[1.32,1.32],[.84,1.71],[.55,1.82],[.10,1.85],[.10,.42]],
  minivan:[[1.07,.26],[1.06,.5],[1.12,.74],[1.32,.92],[1.33,1.05],[.76,1.47],[.42,1.635],[.02,1.695],[.02,.26]],
  van:[[1.24,.32],[1.23,.6],[1.37,.81],[1.62,.92],[1.86,1.0],[1.88,1.18],[1.42,1.70],[1.12,2.02],[.92,2.11],[.40,2.11],[.40,.32]],
};
LINES.police=LINES.cuvl;
const GLASS=-1.2; // what a pane of a forged body is marked with (forged.js)

/** {body, door, hinge:[x,y,z]}: two shells in the car's own axes; the door turns about the upright through the hinge. */
export function splitDoor(type) {
  const whole=buildBody(type,'near'),spec=SPECS[type],half=spec.width/2,line=forgedOf(type) && LINES[type]?round(LINES[type],.034):boxed(spec);
  const body=new Shell(),door=new Shell(),flank=[],levels=slabs(line);
  if (!levels.length || !spec.panes.length) return {body:whole,door,hinge:[half,0,0]};
  const y0=levels[0].y0,y1=levels.at(-1).y1,belt=formOf(spec).belt((line[0][0]+line.at(-1)[0])/2);
  const at=v=>[...whole.p.slice(v*3,v*3+3),...whole.n.slice(v*3,v*3+3),...whole.c.slice(v*4,v*4+4),...whole.s.slice(v*3,v*3+3),...whole.u.slice(v*2,v*2+2)];
  const put=(shell,poly)=>{
    const ids=poly.map(v=>shell.vertex(v[0],v[1],v[2],[v[6],v[7],v[8],v[9],v[10],v[11]],v[12],[v[3],v[4],v[5]]));
    ids.forEach((id,k)=>{shell.u[id*2]=poly[k][13];shell.u[id*2+1]=poly[k][14];});
    for (let k=1;k<ids.length-1;k++) shell.tri(ids[0],ids[k],ids[k+1]);
  };
  const place=(shell,poly)=>{
    if (shell===door) {
      // The window is down.
      if (Math.abs(poly[0][13]-GLASS)<.01) return;
      if (poly.every(v=>v[0]<half+.004)) flank.push(poly);
    }
    put(shell,poly);
  };
  for (let t=0;t<whole.i.length;t+=3) {
    const tri=[0,1,2].map(k=>at(whole.i[t+k])),under=tri.every(v=>v[6]<.0135 && v[10]>.9);
    const low=Math.min(...tri.map(v=>v[1])),high=Math.max(...tri.map(v=>v[1])),lo=Math.min(...tri.map(v=>v[2])),hi=Math.max(...tri.map(v=>v[2]));
    // (A step along the sill is no part of the door.)
    if (under || tri[0][9]<.5 && high<y0+.09 || tri.some(v=>v[0]<half*(v[1]<belt?.7:.5)) || high<=y0 || low>=y1) {put(body,tri);continue;}
    const near=levels.filter(l=>l.y1>low && l.y0<high);
    if (lo>=Math.max(...near.map(l=>Math.max(l.b0,l.b1))) || hi<=Math.min(...near.map(l=>Math.min(l.a0,l.a1)))) {put(body,tri);continue;}
    // Wholly inside it needs no cutting; everything else is cut level by level, exactly on the line.
    if (low>=y0 && high<=y1 && tri.every(v=>inside(near,v)) && lo>=Math.max(...near.map(l=>Math.max(l.a0,l.a1))) && hi<=Math.min(...near.map(l=>Math.min(l.b0,l.b1)))) {place(door,tri);continue;}
    let rest=[tri];
    for (const l of near) {
      const next=[];
      for (const poly of rest) {
        const {kept,cut}=clip(poly,l);
        if (kept) place(door,kept);
        next.push(...cut);
      }
      rest=next;
    }
    for (const poly of rest) place(body,poly);
  }
  const skin=surface(flank,half),hinge=[skin(line.reduce((a,p)=>p[1]<belt && p[0]>a[0]?p:a,[-99,0])[0]-.02,(y0+belt)/2)-.03,y0,Math.max(...line.filter(p=>p[1]<belt).map(p=>p[0]))-.01];
  edges(body,door,line,skin,levels,belt);
  cabin(body,spec,line,belt);
  return {body,door,hinge};
}

/** Where the painted door is (paint.js), as a plain rectangle: for bodies that carry their doors in the paint. */
function boxed(spec) {
  const {panes}=spec,p=panes.at(-1) ?? [-.2,.9],one=spec.doors===1,boxy=spec.livery==='ambulance' || spec.tractor || spec.panel || spec.cargo;
  const z0=one?p[0]-(boxy?.07:.045):panes.length>1?(p[0]+panes.at(-2)[1])/2:p[0]-.06,z1=p[1]+.045,y0=spec.clear+.13,y1=Math.min(spec.height-.05,spec.tractor?3:9),form=formOf(spec);
  // Up the front edge to the shoulder, then under the roof as it runs: never into the windscreen.
  const rise=[];
  for (let k=0;k<=8;k++) {const z=z1+(z0-z1)*k/8;rise.push([z,Math.max(form.belt(z)+.02,Math.min(form.top(z)-.035,y1))]);}
  for (let k=1;k<rise.length;k++) rise[k][1]=Math.max(rise[k][1],rise[k-1][1]+.0005);
  return [[z1,y0],[z1,form.belt(z1)-.02],...rise,[z0,y0]];
}
/** The outline between two heights: straight at the back, a0 to a1, and at the front, b0 to b1. */
function slabs(line) {
  const ys=[...new Set(line.map(p=>+p[1].toFixed(5)))].sort((a,b)=>a-b).filter((y,i,l)=>!i || y-l[i-1]>.0008),out=[];
  const span=y=>{
    let a=Infinity,b=-Infinity;
    line.forEach((p,i)=>{
      const q=line[(i+1)%line.length],lo=Math.min(p[1],q[1]),hi=Math.max(p[1],q[1]);
      if (y<lo-1e-9 || y>hi+1e-9) return;
      const z=hi-lo<1e-9?p[0]:p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);
      a=Math.min(a,z);b=Math.max(b,z);
    });
    return [a,b];
  };
  for (let i=1;i<ys.length;i++) {
    const e=(ys[i]-ys[i-1])*1e-4,[a0,b0]=span(ys[i-1]+e),[a1,b1]=span(ys[i]-e);
    out.push({y0:ys[i-1],y1:ys[i],a0,b0,a1,b1});
  }
  return out;
}
const edge=(l,y,a,b)=>a+(b-a)*(y-l.y0)/(l.y1-l.y0);
function inside(levels,v) {
  const l=levels.find(q=>v[1]>=q.y0 && v[1]<=q.y1);
  return Boolean(l) && v[2]>=edge(l,v[1],l.a0,l.a1) && v[2]<=edge(l,v[1],l.b0,l.b1);
}
/** A face cut by one level of the outline: what lies in it, and the pieces round it. */
function clip(poly,l) {
  const cut=[];
  for (const f of [v=>v[1]-l.y0,v=>l.y1-v[1],v=>v[2]-edge(l,v[1],l.a0,l.a1),v=>edge(l,v[1],l.b0,l.b1)-v[2]]) {
    const d=poly.map(f);
    if (d.every(q=>q>=-1e-7)) continue;
    if (d.every(q=>q<=1e-7)) {cut.push(poly);return {kept:null,cut};}
    const keep=[],drop=[];
    for (let k=0;k<poly.length;k++) {
      const a=poly[k],b=poly[(k+1)%poly.length],u=d[k],w=d[(k+1)%poly.length];
      (u>=0?keep:drop).push(a);
      if ((u>=0)!==(w>=0)) {const r=u/(u-w),m=a.map((q,n)=>n===12?q:q+(b[n]-q)*r);keep.push(m);drop.push(m);}
    }
    if (drop.length>2) cut.push(drop);
    if (keep.length<3) return {kept:null,cut};
    poly=keep;
  }
  return {kept:poly,cut};
}
/** How far out the door's skin stands at (z,y). */
function surface(polys,half) {
  const tris=[];
  for (const p of polys) for (let k=1;k<p.length-1;k++) tris.push([p[0],p[k],p[k+1]]);
  return (z,y)=>{
    let best=-1,near=Infinity,by=half*.94;
    for (const [a,b,c] of tris) {
      const d=(b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]);
      if (Math.abs(d)>1e-9) {
        const u=((z-a[2])*(c[1]-a[1])-(c[2]-a[2])*(y-a[1]))/d,v=((b[2]-a[2])*(y-a[1])-(z-a[2])*(b[1]-a[1]))/d;
        if (u>=-.02 && v>=-.02 && u+v<=1.02) best=Math.max(best,a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v);
      }
      for (const p of [a,b,c]) {const q=(p[2]-z)**2+(p[1]-y)**2;if (q<near) {near=q;by=p[0];}}
    }
    return best>0?best:by;
  };
}

const TRIM=[.085,.087,.093,0,.8,0],CLOTH=[.17,.172,.18,0,.92,0],LINER=[.36,.36,.35,0,.95,0],CARPET=[.04,.041,.044,0,.96,0],SEAL=[.012,.012,.013,0,.8,0],SILVER=[.26,.27,.29,0,.4,.6];

/** What the cut lays bare: the painted return of the frame, the rubber round it, the edge of the door and its lining. */
function edges(body,door,line,skin,levels,belt) {
  const y0=levels[0].y0,mid=[0,0];
  for (const p of line) {mid[0]+=p[0]/line.length;mid[1]+=p[1]/line.length;}
  // Round the outline in steps of a hand, each with the way into the opening.
  const ring=[];
  line.forEach((a,i)=>{
    const b=line[(i+1)%line.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/.09));
    if (l<.002) return;
    for (let k=0;k<n;k++) ring.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
  });
  const N=ring.length,ways=ring.map((p,k)=>{
    const a=ring[(k+N-1)%N],b=ring[(k+1)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;let w=[-(b[1]-a[1])/l,(b[0]-a[0])/l];
    if (w[0]*(mid[0]-p[0])+w[1]*(mid[1]-p[1])<0) w=[-w[0],-w[1]];
    return w;
  });
  // (Taken without the grooves of the shut line and the rubber: the middle one of five neighbours, then evened out.)
  const raw=ring.map(([z,y],k)=>skin(z+ways[k][0]*.02,y+ways[k][1]*.02)),mids=raw.map((_,k)=>[-2,-1,0,1,2].map(d=>raw[(k+d+N)%N]).sort((a,b)=>a-b)[2]),at=mids.map((x,k)=>(mids[(k+N-1)%N]+x*2+mids[(k+1)%N])/4-.004);
  /** A band round the outline: [inward, how far in from the skin] on both its edges. */
  const band=(S,from,to,m,keep=()=>true)=>{
    const row=(d)=>ring.map(([z,y],k)=>[at[k]-d[1],y+ways[k][1]*d[0],z+ways[k][0]*d[0]]);
    for (const flip of [false,true]) { // thin sheet: seen from both sides
      const start=S.count;
      S.grid([row(from),row(to)],m,{closed:true,flip,skip:(r,k)=>!keep(ring[k],ring[(k+1)%N])});
      S.smooth(start,S.count,.6);
    }
  };
  band(body,[0,.001],[.004,.05],M.paint);
  band(body,[.004,.05],[.02,.052],SEAL);
  band(body,[.02,.052],[.024,.13],TRIM);
  band(body,[.024,.13],[-.05,.135],TRIM,(a,b)=>a[1]<belt && b[1]<belt);
  // Over the opening the lining of the roof begins.
  band(body,[.024,.13],[.0,.24],LINER,(a,b)=>Math.min(a[1],b[1])>belt+.3);
  // The door: its edge, a lip of rubber, and above the shoulder the frame of the window from within.
  band(door,[.004,.001],[.008,.045],M.paint);
  band(door,[.008,.045],[.03,.052],SEAL);
  const high=(a,b)=>a[1]>belt-.06 && b[1]>belt-.06;
  band(door,[.03,.052],[.075,.05],TRIM,high);
  band(door,[.075,.05],[.072,.012],SEAL,high);
  // Its lining: a card from the sill to the shoulder with a cloth panel, an arm rest and a pull.
  const rows=[],steps=[0,.1,.16,.3,.45,.6,.74,.86,.95,1],top=belt+.012,card=(t)=>{
    const y=y0+.03+(top-y0-.03)*t,l=levels.find(q=>y>=q.y0 && y<=q.y1) ?? levels.at(-1),a=edge(l,y,l.a0,l.a1)+.03,b=edge(l,y,l.b0,l.b1)-.03;
    return {y,a,b,in:.082+.02*Math.sin(Math.PI*Math.min(1,t*1.1))};
  };
  for (const t of steps) {const {y,a,b,in:deep}=card(t);rows.push(Array.from({length:7},(_,k)=>{const z=a+(b-a)*k/6;return [skin(z,y)-(k===0 || k===6?.05:deep),y,z];}));}
  let start=door.count;
  door.grid(rows,(r,k)=>r>3 && r<7 && k>0 && k<6?CLOTH:TRIM,{flip:false});
  door.smooth(start,door.count,.5);
  // Over the card's top to the pane's slot.
  const last=rows.at(-1);
  start=door.count;door.grid([last,last.map(([x,y,z])=>[skin(z,y)-.004,y+.004,z])],TRIM);door.smooth(start,door.count,.4);
  const rest=card(.62),x=skin((rest.a+rest.b)/2,rest.y)-rest.in;
  door.box(x-.055,rest.y-.03,rest.a+.12,x+.01,rest.y+.012,rest.a+.62,TRIM);
  door.box(x-.012,rest.y+.16,rest.b-.36,x+.004,rest.y+.185,rest.b-.22,SILVER);
  door.box(x-.02,card(.14).y-.04,rest.a+.2,x+.012,card(.14).y+.05,rest.b-.18,TRIM);
}

/** Something stuffed: a section in (z,y), the same all across but for its two ends, which are rounded. */
function stuffed(S,cx,w,section,m,soft=.045) {
  const mz=section.reduce((s,p)=>s+p[0],0)/section.length,my=section.reduce((s,p)=>s+p[1],0)/section.length,rows=[];
  for (const [t,k] of [[-1,.0],[-1,.72],[-.96,.9],[-.86,1],[-.45,.985],[.45,.985],[.86,1],[.96,.9],[1,.72],[1,.0]]) rows.push(section.map(([z,y])=>[cx+t*w,my+(y-my)*(k?1-(1-k)*soft*8:0),mz+(z-mz)*(k?1-(1-k)*soft*8:0)]));
  const start=S.count;
  S.grid(rows,m,{closed:true});S.smooth(start,S.count,.3);
}
function cabin(S,spec,line,belt) {
  const form=formOf(spec),half=spec.width/2,seatAt=cabinOf(spec),floor=line.reduce((a,p)=>Math.min(a,p[1]),9)+.0,x=half-.15,back=spec.back && !spec.bed && spec.doors===2?Math.min(-.9,spec.panes[0]?.[0] ?? -.9):spec.bed?spec.back[0]+.1:line.at(-1)[0]-.55;
  const {foot,head,high}=seatAt,z=seatAt.z-.02,sit=seatAt.y-.79,dash=Math.min(seatAt.low-.02,belt+.04),front=foot-.1;
  // Floor, far wall, the wall behind, and the lining of the roof, seen from below.
  S.face([[-x,floor,back],[-x,floor,front],[x,floor,front],[x,floor,back]],CARPET);
  S.face([[-x,floor,back],[-x,belt,back],[-x,belt,front],[-x,floor,front]],TRIM);
  S.face([[x,floor,front],[-x,floor,front],[-x,belt-.1,front],[x,belt-.1,front]],CARPET);
  S.box(-x-.01,belt-.42,back+.1,-x+.045,belt-.3,front-.45,CLOTH);
  S.box(-x-.02,belt-.04,back,-x+.03,belt+.005,front,TRIM);
  S.face([[x,floor,back],[x,belt,back],[-x,belt,back],[-x,floor,back]].toReversed(),TRIM);
  const rise=[];
  for (let k=0;k<=8;k++) {const q=back+(head-back)*k/8,y=Math.min(high+.02,form.top(q)-.085);rise.push([-1,-.8,0,.8,1].map(u=>[u*half*.67,y+(Math.abs(u)===1?.045:0),q]));}
  let start=S.count;S.grid(rise,LINER);S.smooth(start,S.count,.2);
  // The posts on the far side and the one behind the driver, slim, with sky between them.
  const top=high-.03,lean=(y)=>half*(.9-.2*Math.max(0,(y-belt)/Math.max(.3,top-belt)));
  const post=(s,za,zb,w,m=LINER)=>{
    const a=s*(lean(belt)-.02),b=s*(lean(top)-.02),q=s*.035;
    for (const [p,r] of [[[a,belt,za-w],[a,belt,za+w]],[[a-q,belt,za+w],[a-q,belt,za-w]]]) {
      const up=[[p[0]===a?b:b-q,top,zb+(r[2]-za)*.8],[p[0]===a?b:b-q,top,zb+(p[2]-za)*.8]];S.face([p,r,...up],m);S.face([p,r,...up].toReversed(),m);
    }
  };
  post(-1,line.at(-1)[0]-.02,line.at(-1)[0]-.04,.05);post(-1,back+.06,back+.12,.06);
  for (const s of [-1,1]) post(s,foot-.04,head+.02,.035,TRIM);
  // Two chairs, and a bench behind where there is room.
  const chair=(cx,w,q,m)=>{
    stuffed(S,cx,w,[[q+.3,sit-.17],[q+.36,sit-.1],[q+.34,sit-.02],[q+.2,sit],[q-.05,sit-.045],[q-.2,sit-.04],[q-.22,sit-.17]],m);
    stuffed(S,cx,w*.94,[[q-.12,sit-.09],[q-.115,sit+.12],[q-.15,sit+.34],[q-.2,sit+.54],[q-.25,sit+.6],[q-.3,sit+.57],[q-.31,sit+.3],[q-.26,sit-.05]],m);
  };
  for (const s of [1,-1]) {
    const cx=s*seatAt.x;
    chair(cx,.245,z,CLOTH);
    for (const e of [-1,1]) stuffed(S,cx+e*.2,.052,[[z-.09,sit-.02],[z-.06,sit+.14],[z-.105,sit+.4],[z-.19,sit+.45],[z-.26,sit+.1]],TRIM);
    stuffed(S,cx,.125,[[z-.2,sit+.66],[z-.19,sit+.76],[z-.23,sit+.83],[z-.29,sit+.81],[z-.3,sit+.67]],TRIM);
    for (const e of [-1,1]) S.box(cx+e*.055-.007,sit+.56,z-.255,cx+e*.055+.007,sit+.7,z-.24,SILVER);
    S.box(cx-.2,floor,z-.2,cx+.2,sit-.16,z+.28,M.black);
  }
  if (spec.doors===2 && z-back>1.05) chair(0,x-.06,back+.42,CLOTH);
  // Between them the console; ahead the dashboard with its hood, and the wheel on its column.
  stuffed(S,0,.125,[[z-.3,floor],[z-.28,sit+.09],[z+.12,sit+.1],[z+.2,sit+.0],[front-.45,sit+.02],[front-.4,floor]],TRIM);
  const near=z+.66;
  stuffed(S,0,x-.01,[[front+.12,dash-.34],[near+.06,dash-.36],[near-.02,dash-.26],[near-.02,dash-.1],[near+.03,dash-.015],[near+.12,dash+.005],[front+.12,dash-.01]],TRIM);
  S.box(-x+.06,dash-.17,near-.026,x-.06,dash-.155,near-.012,SILVER);
  S.box(-.13,dash-.13,near-.035,.13,dash+.02,near-.01,M.gloss);
  stuffed(S,seatAt.x,.2,[[near+.14,dash-.06],[near-.03,dash-.05],[near-.05,dash+.045],[near+.0,dash+.075],[near+.16,dash+.06]],M.black);
  const r=.185,cy=seatAt.y-.32,cz=seatAt.z+.41,c=Math.cos(.36),s=Math.sin(.36),on=(u,v,w)=>[seatAt.x+u,cy+v*c+w*s,cz+v*s-w*c];
  const rings=[];
  for (let i=0;i<=28;i++) {const a=i/28*Math.PI*2;rings.push(Array.from({length:8},(_,j)=>{const b=j/8*Math.PI*2,q=r+.0155*Math.cos(b);return on(Math.cos(a)*q,Math.sin(a)*q,.0155*Math.sin(b));}));}
  start=S.count;S.grid(rings,M.black,{closed:true});S.smooth(start,S.count,.2);
  const plate=(pts,m)=>{S.face(pts.map(p=>on(...p)).toReversed(),m);S.face(pts.map(p=>on(p[0],p[1],p[2]-.02)),m);};
  plate([[-.07,-.06,.02],[.07,-.06,.02],[.07,.045,.02],[-.07,.045,.02]],M.black);
  for (const [u0,v0,u1,v1] of [[-r,-.018,-.06,.018],[.06,-.018,r,.018],[-.02,-r,.02,-.05]]) plate([[u0,v0,.008],[u1,v0,.008],[u1,v1,.008],[u0,v1,.008]],SILVER);
  const col=on(0,-.02,-.01);
  S.box(col[0]-.035,col[1]-.06,col[2],col[0]+.035,col[1]+.02,near+.1,M.black);
}
