// Closed arenas: a high hall on a lower ring of rooms, a glass entrance where people arrive, a dock at the back. Standard pieces, chosen by
// what the survey, the outline and the paths about it say; three ways of cladding them, by the time that built so.
import {area,edgeDistance,inside,orientedBox} from './poly.js';
import {box,polygon,post} from './mesh.js';
import {lettering,ownName} from './signs.js';
import {grid,panel,trim} from './parts-emit.js';
import {FINISH,WALL,mix,rgb,scale} from './style.js';
import {groundAt} from './site.js';
import {walkEnd} from './campus.js';
import {ringEdges} from './flat.js';
import {openRuns,sideAt,sidesOf} from './arena-sides.js';
import {fromRing,intersect,polygonRegion,toPolygons} from '../ground/clip.js';

const METAL=[.6,.61,.62],DARK=[.05,.055,.06],PRECAST=[.5,.485,.45],BRICK=['#8a4f3c','#7c4636','#94604a'].map(rgb),GLASS=[.06,.08,.09],LEAN=2.2;
const pick=(l,q=.5)=>l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*q))];
const boxOf=r=>r.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** The hall over the seats, where one outline holds it and the lower rooms about it: {ring, low, high} or null. One of three plans that halls have. */
export function hallIn(s,obs) {
  const c=obs?.cells,cells=[];
  let bare=0;
  if (!c || s.holes.length) return null;
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {
    const y=c.y[j*c.cols+i]-obs.ground,x=c.x0+(i+.5)*c.step,z=c.z0+(j+.5)*c.step;
    if (y===y && inside(x,z,s.ring)) {if (y>2.5) cells.push([x,z,y]);else bare++;}
  }
  if (cells.length<120 || bare>cells.length*.12) return null;
  // The height that parts them best into two levels.
  const l=cells.map(q=>q[2]).sort((a,b)=>a-b),sum=l.reduce((t,y)=>t+y,0);
  let cut=0,best=0,run=0;
  for (let i=0;i<l.length-1;i++) {run+=l[i];const n=i+1,m=l.length-n,v=n*m*((sum-run)/m-run/n)**2;if (v>best) {best=v;cut=(l[i]+l[i+1])/2;}}
  // A third level between them: the hall is what reaches nearly to its top.
  return parted(s,cells,cut,c.step) ?? parted(s,cells,pick(l.slice(),.9)-2.2,c.step);
}
function parted(s,cells,cut,step) {
  const up=cells.filter(q=>q[2]>cut),down=cells.filter(q=>q[2]<=cut);
  if (up.length<cells.length*.25 || down.length<cells.length*.12) return null;
  const high=pick(up.map(q=>q[2])),low=pick(down.map(q=>q[2])),even=q=>pick(q.map(v=>v[2]),.85)-pick(q.map(v=>v[2]),.2)<Math.max(5,high*.32);
  // Roofs lie level; rows of seats do not.
  if (!even(up) || !even(down) || high-low<4.5) return null;
  // Between the two stands a wall, not the slope of a vault or a dome.
  if (cells.filter(q=>Math.abs(q[2]-cut)<(high-low)*.15).length>cells.length*.1) return null;
  const o=orientedBox(s.ring),cos=Math.cos(o.angle),sin=Math.sin(o.angle),at=(u,v)=>[u*cos-v*sin,u*sin+v*cos],us=up.map(q=>q[0]*cos+q[1]*sin),vs=up.map(q=>q[1]*cos-q[0]*sin),[u0,u1]=[pick([...us],.015),pick([...us],.985)],[v0,v1]=[pick([...vs],.015),pick([...vs],.985)];
  const cu=(u0+u1)/2,cv=(v0+v1)/2,hu=(u1-u0)/2+step*.5,hv=(v1-v0)/2+step*.5,k=Math.min(hu,hv)*.55;
  const plans=[[[-hu,-hv],[hu,-hv],[hu,hv],[-hu,hv]],[[-hu+k,-hv],[hu-k,-hv],[hu,-hv+k],[hu,hv-k],[hu-k,hv],[-hu+k,hv],[-hu,hv-k],[-hu,-hv+k]],Array.from({length:28},(_,i)=>[Math.cos(i/14*Math.PI)*hu,Math.sin(i/14*Math.PI)*hv])].map(r=>r.map(([a,b])=>at(cu+a,cv+b)));
  const fit=r=>{let ok=0;for (const q of cells) if (inside(q[0],q[1],r)===q[2]>cut) ok++;return ok/cells.length;},[score,ring]=plans.map(r=>[fit(r),r]).sort((a,b)=>b[0]-a[0])[0];
  if (score<.86) return null;
  const cutTo=toPolygons(intersect(polygonRegion([{outer:s.ring}]),polygonRegion([{outer:ring}]))).sort((a,b)=>Math.abs(area(b.outer))-Math.abs(area(a.outer)))[0],r=cutTo && fromRing(cutTo.outer);
  return r && Math.abs(area(r))>900?{ring:r,low,high}:null;
}
/** Is a big outline, no longer than halls are, built over from wall to wall? Bowls show their field to the survey. */
export function shut(s,obs) {
  const c=obs?.cells,o=orientedBox(s.ring);
  if (!c || s.holes.length || s.area<3400 || Math.max(o.w,o.d)>Math.min(o.w,o.d)*2.2) return false;
  let all=0,bare=0;
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {const y=c.y[j*c.cols+i]-obs.ground;if (y===y && inside(c.x0+(i+.5)*c.step,c.z0+(j+.5)*c.step,s.ring)) {all++;if (y<5) bare++;}}
  return all>120 && bare<all*.05;
}
/** A solid like s over another ring. */
export function solidOver(s,ring,y1) {
  const r=area(ring)*area(s.ring)<0?ring.slice().reverse():ring,o=orientedBox(r);
  return {...s,id:`${s.id}-hall`,ring:r,holes:[],area:Math.abs(area(r)),span:Math.min(o.w,o.d),length:Math.max(o.w,o.d),box:boxOf(r),y1,shape:'flat',rh:0,seating:null};
}

/** {look:'glass'|'concrete'|'brick',front:{x,z,nx,nz,w,out},why,dock,doors,walks,sides} for a closed arena, or null. */
export function planHall(p,solids,tile) {
  const b=p.b,line=b.outer ?? solids.reduce((a,s)=>s.area>a.area?s:a).ring,ring=area(line)>0?line:line.slice().reverse(),A=Math.abs(area(ring)),seed=p.f?.seed ?? 0,year=p.f?.year || 0,o=orientedBox(ring),square=ring.reduce((t,q,i)=>{const n=ring[(i+1)%ring.length],l=Math.hypot(n[0]-q[0],n[1]-q[1]);return t+(Math.abs(Math.sin(2*(Math.atan2(n[1]-q[1],n[0]-q[0])-o.angle)))<.2?l:-l*5);},0)>0,roll=(seed>>>3)%10;
  // Unknown years: drawn in curves the outline is of the last decades, in straight sides and blunt corners of the sixties to the eighties.
  const bend=r=>{let curve=0,round=0;r.forEach((q,i)=>{const n=r.length,a=r[(i+n-1)%n],c=r[(i+1)%n],l=Math.hypot(c[0]-q[0],c[1]-q[1]),t=Math.atan2(c[1]-q[1],c[0]-q[0])-Math.atan2(q[1]-a[1],q[0]-a[0]);round+=l;if (l<16 && Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))<.5) curve+=l;});return curve/round;};
  const bent=Math.max(...[ring,...solids.filter(s=>s.area>1500 && !/-hall$/.test(s.id)).map(s=>s.ring)].map(bend));
  const edges=ringEdges(ring),way=walkEnd(ring,tile.vectors.paths),ends=way?[way,...way.more]:[],sides=sidesOf(edges,ring,tile.vectors,ends),runs=openRuns(sides,ends);
  const look=year?year<1962?'brick':year<1990?roll<7?'concrete':'brick':roll<7?'glass':'brick':runs.some(r=>r.bent && !r.round && r.len>40)?'glass':square?roll<5?'brick':'glass':bent>.3?roll<9?'glass':'concrete':'concrete';
  const others=(tile.vectors.nearBuildings ?? []).filter(q=>q.id!==b.id && q.area>30),roads=(tile.vectors.roads ?? []).filter(r=>!r.bridge && !r.tunnel && r.points?.length>1),W=Math.max(14,Math.min(32,Math.sqrt(A)*.26));
  // An entrance is a block of its own before the wall: how far that has to stand out, and whether there is room for it.
  const fits=(x,z,nx,nz,w)=>{
    let out=0;
    for (const s of [-.5,-.25,0,.25,.5]) for (let d=1;d<18;d+=1) if (inside(x+nz*s*w+nx*d,z-nx*s*w+nz*d,ring)) out=Math.max(out,d);
    if (out>11) return null;
    for (const s of [-.5,0,.5]) for (const d of [out+4,out+9]) {const X=x+nz*s*w+nx*d,Z=z-nx*s*w+nz*d;if (inside(X,Z,ring) || others.some(q=>X>q.box[0] && X<q.box[2] && Z>q.box[1] && Z<q.box[3] && inside(X,Z,q.outer))) return null;}
    return {x,z,nx,nz,w,out:out+2.2};
  };
  // The wall's own direction, evened out over the width of the piece where the outline is round.
  const facing=(x,z)=>{let u=0,v=0;for (const e of edges) {const m=e.at(e.len/2),d=Math.hypot(m[0]-x,m[1]-z);if (d<e.len/2+9) {u+=e.nx*Math.min(e.len,24);v+=e.nz*Math.min(e.len,24);}}const l=Math.hypot(u,v);return l>1?[u/l,v/l]:null;};
  const road=(x,z)=>{let d=1e3;for (const r of roads) for (let i=1;i<r.points.length;i++) {const [ax,az]=r.points[i-1],u=r.points[i][0]-ax,v=r.points[i][1]-az,t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v || 1)));d=Math.min(d,Math.hypot(ax+u*t-x,az+v*t-z)*(/service|track|unknown/.test(r.cls)?1.5:1));}return d;};
  const list=ends.map(q=>({x:q.x,z:q.z,why:'walk'}));
  // No walk ends here: the middle of the side that shows itself most to the street.
  for (const r of runs) if (r.len>20) list.push({x:r.mid.x,z:r.mid.z,why:'street'});
  // Nor has the map such a side: the wall nearest a street and the hall itself, the longer the better.
  const main=solids.filter(s=>s.area>1500).sort((a,c)=>c.y1-a.y1)[0]?.ring ?? ring,off=(x,z)=>inside(x,z,main)?0:edgeDistance(x,z,main);
  for (const q of edges.filter(e=>e.len>3).map(e=>{const [x,z]=e.at(e.len/2);return {x,z,why:'street',cost:road(x+e.nx*6,z+e.nz*6)+off(x,z)*.8-Math.min(e.len,50)*.5};}).sort((a,c)=>a.cost-c.cost).slice(0,8)) list.push(q);
  // A front looks out over open ground, not into the nook of a wing.
  const open=(x,z,nx,nz)=>[14,24,34].every(d=>!inside(x+nx*d,z+nz*d,ring));
  let front=null,why='';
  for (const w of [W,W*.7]) for (const q of list) {const n=!front && facing(q.x,q.z);if (n && open(q.x,q.z,...n)) {front=fits(q.x,q.z,...n,w);why=q.why;}}
  // Goods come in at the back: the longest wall that looks the other way.
  const yard=e=>{const q=sideAt(sides,...e.at(e.len/2),e.nx,e.nz);return Math.min(e.len,40)/40-(q?q.score*1.5+(q.run?1:0):0);};
  const back=front && edges.filter(e=>e.len>13 && e.nx*front.nx+e.nz*front.nz<.3).sort((a,c)=>yard(c)-yard(a)).map(e=>{const [x,z]=e.at(e.len/2);return fits(x,z,e.nx,e.nz,12);}).find(q=>q && q.out<4);
  // Every other side that people come to has doors of its own: where its walks end, else in its middle.
  const doors=[],walks=[],strip=(x,z,nx,nz,h,d)=>[[-h,-.4],[h,-.4],[h,d],[-h,d]].map(([s,o])=>[x+nz*s+nx*o,z-nx*s+nz*o]),off2=(q,l)=>Math.min(...l.map(o=>Math.hypot(o.x-q.x,o.z-q.z)));
  for (const r of runs) if (r.len>18) for (const q of [...r.ends,r.mid,r.early,r.late]) {
    if (doors.length>5 || q.nook || q.clear<7 || front && off2(q,[front])<front.w/2+11 || back && off2(q,[back])<14 || doors.length && off2(q,doors)<46) continue;
    const n=facing(q.x,q.z);
    if (n && [-3.4,0,3.4].every(s=>!inside(q.x+n[1]*s+n[0]*2,q.z-n[0]*s+n[1]*2,ring) && inside(q.x+n[1]*s-n[0]*2.5,q.z-n[0]*s-n[1]*2.5,ring))) doors.push({x:q.x,z:q.z,nx:n[0],nz:n[1],walk:q.walk,ended:r.ends.includes(q)});
  }
  // Paving from the doors to the walk along the street, and all the way along a side that shows itself where no lawn is seen.
  const near=q=>sideAt(sides,q.x,q.z,q.nx,q.nz,14)?.walk ?? Infinity;
  if (front && why==='street' && near(front)<32) walks.push(strip(front.x,front.z,front.nx,front.nz,front.w*.45,near(front)+.6));
  for (const d of doors) if (!d.ended && d.walk<32) walks.push(strip(d.x,d.z,d.nx,d.nz,3.6,d.walk+.6));
  const bare=(x,z)=>{const n=tile.imagery?.ndvi?.(x,z);return n!=null && n<.14;};
  for (const q of sides.list) if (q.run?.tall && !q.nook && q.walk<20 && [.3,.6,.85].every(t=>bare(q.x+q.nx*q.walk*t,q.z+q.nz*q.walk*t))) walks.push(strip(q.x,q.z,q.nx,q.nz,q.w/2+.5,q.walk+.6));
  /** How the foot of a wall is made: 2 glass nearly to its top, 1 glass on the ground floor, 0 closed, seen from the street, -1 closed, a yard before it. */
  const foot=(x,z,nx,nz)=>{const q=sideAt(sides,x,z,nx,nz),to=front?nx*front.nx+nz*front.nz:0,by=front?Math.hypot(x-front.x,z-front.z):1e3;return !q?0:q.run?q.run.tall && !(q.run.round && !(to>.55)) || to>.55 && by<60?2:1:to>.55 && by<front.w?2:q.score<.1?-1:0;};
  return {look,bent,front,why,doors,walks,foot,dock:back || null,brick:BRICK[seed%BRICK.length],top:Math.max(...solids.map(s=>s.y1)),heights:solids.filter(s=>s.area>300).map(s=>s.seating?.low ?? s.y1)};
}

/** One stretch of wall. */
export function hallWall(sink,v,hall) {
  const {e,s0,s1,y0,y1,seed,floor}=v,len=s1-s0,H=y1-y0,o={floor,seed},f=hall.front,toward=f?e.nx*f.nx+e.nz*f.nz:0,T={finish:FINISH.metal},high=v.s.y1>=hall.top-.5,bays=w=>Math.max(1,Math.round(len/w));
  const foot=v.ground?hall.foot(...e.at((s0+s1)/2),e.nx,e.nz):0;
  const metal={code:WALL.panel,colour:METAL},cast={code:WALL.concrete,colour:PRECAST};
  if (H<2.4 || len<1.2) {panel(sink,e,s0,s1,y0,y0,y1,y1,hall.look==='glass'?metal:cast,o);return;}
  if (hall.look==='concrete') {
    // Ribs from the ground to a deep eave that leans out over a ribbon of glass.
    const lip=high && H>6?Math.min(3.6,H*.24):.9,under=y1-lip,band=high && H>9?2.4:0,open=foot>0?Math.min(foot>1?6.4:4.4,(under-y0)*.5):0;
    if (open) grid(sink,e,s0,s1,y0,y0+open,{floorH:open,bay:len/bays(3),style:3+32,colour:GLASS,seed});
    panel(sink,e,s0,s1,y0+open,y0+open,under-band,under-band,cast,o);
    if (band) grid(sink,e,s0,s1,under-band,under,{floorH:band,bay:len/bays(1.6),style:3+32,colour:GLASS,seed});
    const n=bays(6.4);
    for (let i=0;i<=n;i++) {const s=s0+len*i/n;trim(sink,e,Math.max(s0,s-.4),Math.min(s1,s+.4),y0-.4,under,0,.9,scale(PRECAST,1.08),{skip:'bd',shadow:true});}
    if (lip<1 || e.len<6) {trim(sink,e,s0,s1,under,y1+.1,0,.5,scale(PRECAST,1.1),{skip:''});return;}
    const B=sink.buf('bldgTrim'),r=v.s.ring,m=r.length,turn=k=>{const [a,b,c]=[r[(k+m-1)%m],r[k%m],r[(k+1)%m]],t=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]),q=Math.atan2(Math.sin(t),Math.cos(t));return LEAN*Math.max(-1,Math.min(1,Math.tan(q/2)));},x=[FINISH.concrete,0],col=scale(PRECAST,1.12);
    const a=s0<.05?turn(e.i+1):0,c=s1>e.len-.05?turn(e.i):0;
    polygon(B,[e.F(s0,under,.1),e.F(s1,under,.1),e.F(s1+c,y1,LEAN),e.F(s0-a,y1,LEAN)],col,null,x);
    polygon(B,[e.F(s0-a,y1,LEAN),e.F(s1+c,y1,LEAN),e.F(s1+c,y1+.35,LEAN),e.F(s0-a,y1+.35,LEAN)],scale(col,1.05),null,x);
    polygon(B,[e.F(s0-a,y1+.35,LEAN),e.F(s1+c,y1+.35,LEAN),e.F(s1,y1+.35,-.3),e.F(s0,y1+.35,-.3)],scale(col,.9),null,x);
    return;
  }
  if (hall.look==='brick') {
    // Brick between piers, metal above it.
    const band=high && H>7?Math.min(4.2,H*.3):.7,wall={code:WALL.brick,colour:hall.brick},n=bays(7.4),open=foot>0?Math.min(foot>1?8:4.2,(y1-band-y0)*(foot>1?.75:.6)):0;
    if (open) {grid(sink,e,s0,s1,y0,y0+open,{floorH:open/Math.max(1,Math.round(open/4)),bay:len/bays(1.85),style:3+32,colour:GLASS,seed});trim(sink,e,s0,s1,y0+open-.1,y0+open+.35,0,.24,scale(PRECAST,1.02));}
    panel(sink,e,s0,s1,y0+open,y0+open,y1-band,y1-band,wall,o);
    panel(sink,e,s0,s1,y1-band,y1-band,y1,y1,{code:WALL.panel,colour:mix(METAL,[.6,.53,.42],.6)},o);
    for (let i=0;i<=n;i++) {const s=s0+len*i/n;trim(sink,e,Math.max(s0,s-.32),Math.min(s1,s+.32),y0-.4,y1-band,0,.34,scale(PRECAST,1.02),{skip:'bd'});}
    trim(sink,e,s0,s1,y1-band-.2,y1-band+.15,0,.22,scale(METAL,.6),T);trim(sink,e,s0-.05,s1+.05,y1-.5,y1+.12,0,.3,METAL,T);
    return;
  }
  // Glass where people come, metal panels elsewhere over a base of precast.
  const face=foot>0,g=foot>1?Math.min(H-1,Math.max(4.2,H*.7)):face?Math.min(4.6,H*.5):0,base=v.ground && !face?Math.min(3.6,H*.4):0;
  if (g) {
    grid(sink,e,s0,s1,y0,y0+g,{floorH:g/Math.max(1,Math.round(g/4)),bay:len/bays(1.7),style:3+32,colour:GLASS,seed});
    for (let i=0,n=bays(5.1);i<=n;i++) {const s=s0+len*i/n;trim(sink,e,Math.max(s0,s-.14),Math.min(s1,s+.14),y0,y0+g+.4,0,.7,[.7,.71,.71],T);}
  }
  if (base) panel(sink,e,s0,s1,y0,y0,y0+base,y0+base,cast,o);
  panel(sink,e,s0,s1,y0+g+base,y0+g+base,y1,y1,metal,o);
  // Joints: long courses, and a ribbon of windows on the sides that see the street.
  if (foot===0 && (v.ground || toward>-.4) && y1-y0-base>4.5) grid(sink,e,s0,s1,y0+base+.5,y0+base+2,{floorH:1.5,bay:len/bays(2.2),style:3+32,colour:GLASS,seed});
  for (let y=y0+g+base+3;y<y1-1.6;y+=3) trim(sink,e,s0,s1,y,y+.1,0,.07,scale(METAL,.62),T);
  if (base) trim(sink,e,s0,s1,y0+base-.1,y0+base+.2,0,.16,scale(METAL,.7),T);
  trim(sink,e,s0-.05,s1+.05,y1-.9,y1+.15,0,.6,[.7,.71,.71],{...T,shadow:true});
}

/** The entrance block and the dock. */
export function hallFittings(sink,p,hall,floor,far,tile) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),x=k=>far?[0,0,0,0]:[k,0],M=x(FINISH.metal),C=x(FINISH.concrete),P=x(FINISH.paint);
  const frame=q=>(s,y,d)=>[q.x+q.nz*s+q.nx*d,y,q.z-q.nx*s+q.nz*d],low=(q,w,d)=>Math.min(...[-.5,0,.5].map(s=>{const r=frame(q)(s*w,0,d);return tile?groundAt(tile,r[0],r[2]):floor;}));
  const solid=(F,s,d0,d1,y0,y1)=>{if (far) return;const r=[F(-s,0,d1),F(s,0,d1),F(s,0,d0),F(-s,0,d0)].map(q=>[q[0],q[2]]);sink.colliders.push({type:'prism',ring:area(r)>0?r:r.reverse(),y0,y1,kind:'building'});};
  const skins=hall.look==='concrete'?scale(PRECAST,1.1):[.68,.69,.7];
  /** Pairs of doors between white posts, under a rail; steps down where the floor lies above the ground. */
  const doorway=(F,o,n,w,y,g,reach)=>{
    const near=sink.near('bldgTrim',150),mx=[FINISH.metal,150],D=n*1.15;
    polygon(b,[F(-D,y+.02,o+.05),F(D,y+.02,o+.05),F(D,y+2.75,o+.05),F(-D,y+2.75,o+.05)],DARK,null,x(FINISH.glass));
    box(b,F,-D,D,y+2.7,y+2.95,o,o+.2,skins,M,'b');
    for (let i=0;i<=n*2;i++) box(near,F,-D+i*1.15-(i%2?.03:.08),-D+i*1.15+(i%2?.03:.08),y,y+2.7,o+.04,o+(i%2?.12:.2),skins,mx,'bud');
    for (let i=0;i<n;i++) for (const s of [-.18,.18]) box(near,F,-D+(i*2+1)*1.15+s-.02,-D+(i*2+1)*1.15+s+.02,y+.8,y+1.6,o+.12,o+.17,METAL,mx,'b');
    const m=Math.round((y-g)/.16);
    for (let i=0;i<m;i++) {const d=o+reach+(m-i)*.34,h=g+(y-g)*(i+1)/(m+1);box(b,F,-w,w,g-.5,h,o,d,scale(PRECAST,1.05),C,'b');const r=[F(-w,0,d),F(w,0,d),F(w,0,o),F(-w,0,o)].map(q=>[q[0],q[2]]);sink.colliders.push({type:'prism',ring:area(r)>0?r:r.reverse(),y0:g-.5,y1:h,kind:'step'});}
  };
  for (const q of hall.doors ?? []) {
    const F=frame(q),o=.95,g=low(q,7,o+1),y=Math.max(g,Math.min(floor,g+1.2)),tone=hall.look==='brick'?[.05,.11,.24]:[.14,.15,.16];
    box(b,F,-3.9,3.9,g-.6,y+3.35,-1.5,o-.02,skins,C,'b');box(b,F,-4.3,4.3,y+3.35,y+3.75,-.4,o+2.3,tone,M,'');
    if (!far) doorway(F,o,3,3.9,y,g,1.4);
    solid(F,3.9,-1,o,g-1,y+3.4);
  }
  const f=hall.front;
  if (f) {
    const F=frame(f),w=f.w/2,o=f.out,g=low(f,f.w,o+1),hs=[...hall.heights].sort((a,c)=>a-c),wall=hs[0],H=hall.look==='concrete'?Math.max(5.4,Math.min(7.5,wall*.5)):Math.max(7.5,Math.min(17,hall.look==='brick'?wall+1.5:wall*.9)),y=Math.max(g,Math.min(floor,g+1.2)),top=y+H,glass=hall.look==='concrete'?DARK:METAL,skin=hall.look==='concrete'?scale(PRECAST,1.1):[.68,.69,.7];
    box(b,F,-w,w,g-.6,top,-9,o-.12,hall.look==='brick'?hall.brick:skin,hall.look==='brick' && !far?[FINISH.brick,0]:C,'f');
    // A frame of metal about the glass, deeper over it.
    const cap=Math.min(1.5,H*.14);
    box(b,F,-w-.5,w+.5,top-cap,top+.35,o-1.5,o+1.1,skin,M,'');
    for (const s of [-1,1]) box(b,F,s*(w+.05)-.45,s*(w+.05)+.45,g-.4,top-cap,o-1,o+.7,skin,M,'d');
    const e={len:f.w,F:(s,h,d=0)=>F(s-w,h,o+d)};
    if (far) polygon(b,[e.F(0,y),e.F(f.w,y),e.F(f.w,top-cap),e.F(0,top-cap)],GLASS,null,[0,0,0,0]);
    else grid(sink,e,0,f.w,y,top-cap,{floorH:(top-cap-y)/Math.max(1,Math.round((top-cap-y)/3.9)),bay:f.w/Math.max(4,Math.round(f.w/1.9)),style:3+32,colour:GLASS,seed:(p.f?.seed ?? 0)&255});
    // The canopy, thin and wide, over the doors; the name stands on its edge.
    const cw=w*.86,cy=y+Math.min(4.3,H*.55),name=ownName(p),th=.55,tone=hall.look==='brick'?[.05,.11,.24]:hall.look==='concrete'?scale(PRECAST,.95):[.14,.15,.16];
    box(b,F,-cw,cw,cy,cy+th,o-.1,o+4.6,tone,M,'');
    if (!far) {
      for (const s of [-.9,-.3,.3,.9]) {const q=F(s*cw,0,o+4.1);post(b,q[0],q[2],g-.3,cy,.13,.13,8,[.66,.67,.68],M,false);}
      const big=Math.min(1.5,H*.16),ink=hall.look==='concrete'?[.07,.08,.1]:[.9,.89,.86];
      if (name) {
        box(b,F,-cw*.8,cw*.8,cy+th,cy+th+big*1.5,o+.12,o+.42,tone,P,'d');
        lettering(sink,F,0,cy+th+big*.28,big,name,ink,cw*1.5,o+.47);
      }
      doorway(F,o,Math.max(3,Math.round(f.w*.62/2.3)),cw,y,g,5);
    }
    solid(F,w+.5,o-1.5,o,g-1,top);solid(F,cw,o,o+4.6,cy,cy+th);
  }
  const d=hall.dock;
  if (d) {
    const F=frame(d),o=d.out-1.6,g=low(d,12,o+1),skin=hall.look==='brick'?hall.brick:hall.look==='concrete'?PRECAST:scale(METAL,.85);
    box(b,F,-7,7,g-.6,g+6.2,-5,o,skin,C,'b');box(b,F,-7.2,7.2,g+5.1,g+5.45,o-.1,o+1.9,[.3,.31,.32],M,'');
    for (const s of [-4.5,0,4.5]) {
      polygon(b,[F(s-1.6,g+1.1,o+.04),F(s+1.6,g+1.1,o+.04),F(s+1.6,g+4.6,o+.04),F(s-1.6,g+4.6,o+.04)],[.42,.43,.43],null,M);
      if (far) continue;
      const near=sink.near('bldgTrim',120),mx=[FINISH.metal,120];
      for (let y=1.6;y<4.5;y+=.5) box(near,F,s-1.6,s+1.6,g+y,g+y+.04,o+.03,o+.07,[.28,.29,.29],mx,'blr');
      for (const q of [-1.72,1.72]) box(near,F,s+q-.14,s+q+.14,g+.3,g+4.7,o,o+.3,DARK,mx,'bd');
    }
    if (!far) box(b,F,-6.6,6.6,g-.4,g+1.05,o,o+.35,scale(PRECAST,.85),C,'bd');
    solid(F,7,-2,o,g-1,g+6.2);
  }
}
/** Bands across an arched roof: the ring with a corner wherever a band crosses it, so that the walls under it follow the arch. */
export function archRing(ring,arch) {
  const out=[],v=q=>(q[1]-arch.z)*arch.ux-(q[0]-arch.x)*arch.uz;
  ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],p=v(a),q=v(b),cuts=[];out.push(a);
    for (let k=-ARCH+1;k<ARCH;k++) {const t=(k/ARCH*arch.half-p)/(q-p);if (t>.004 && t<.996) cuts.push(t);}
    for (const t of cuts.sort((x,y)=>x-y)) out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  });
  return out;
}
const ARCH=6;
export const archAt=(arch,x,z)=>{const t=Math.min(1,Math.abs((z-arch.z)*arch.ux-(x-arch.x)*arch.uz)/arch.half);return arch.low+(arch.high-arch.low)*(1-t*t);};
/** The strips of the roof between those bands. */
export const archBands=(arch,reach=400)=>Array.from({length:ARCH*2},(_,i)=>{const [a,b]=[i-ARCH,i+1-ARCH].map(k=>Math.abs(k)===ARCH?Math.sign(k)*reach:k/ARCH*arch.half),at=(u,v)=>[arch.x+arch.ux*u-arch.uz*v,arch.z+arch.uz*u+arch.ux*v];return polygonRegion([{outer:[at(-reach,a),at(reach,a),at(reach,b),at(-reach,b)]}]);});
/** How the roof of a hall lies: an arch over its short side where the survey sees one or, unseen, a long plain hall is given one; else null, a dome. */
export function archOver(s,obs,seed) {
  const o=orientedBox(s.ring),wide=Math.max(o.w,o.d),half=Math.min(o.w,o.d)/2,[x,z]=[o.cx,o.cz],angle=o.w>=o.d?o.angle:o.angle+Math.PI/2,ux=Math.cos(angle),uz=Math.sin(angle),arch={x,z,ux,uz,half};
  if (s.area<wide*half*2*.86) return null;
  const c=obs?.cells;
  if (!c) return wide>half*2.4 && seed%3?{...arch,low:s.y1*.76,high:s.y1}:null;
  const bins=Array.from({length:8},()=>[]);
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {const y=c.y[j*c.cols+i]-obs.ground,X=c.x0+(i+.5)*c.step,Z=c.z0+(j+.5)*c.step;if (y===y && inside(X,Z,s.ring) && edgeDistance(X,Z,s.ring)>1) bins[Math.min(7,Math.floor((((Z-z)*ux-(X-x)*uz)/half+1)*4))].push(y);}
  if (bins.some(q=>q.length<5)) return null;
  const m=bins.map(q=>pick(q)),high=(m[3]+m[4])/2,low=(m[0]+m[7])/2;
  // Highest along the middle, falling to both long sides alike, and along its length level to the end walls.
  if (high-low<half*.1 || Math.abs(m[0]-m[7])>(high-low)*.35 || m[1]<m[0] || m[6]<m[7] || m[2]<m[1]-.3 || m[5]<m[6]-.3) return null;
  let end=0,n=0;
  for (let j=0;j<c.rows;j++) for (let i=0;i<c.cols;i++) {const y=c.y[j*c.cols+i]-obs.ground,X=c.x0+(i+.5)*c.step,Z=c.z0+(j+.5)*c.step,u=(X-x)*ux+(Z-z)*uz,v=(Z-z)*ux-(X-x)*uz;if (y===y && Math.abs(v)<half*.2 && Math.abs(Math.abs(u)-wide/2+4)<2.5) {end+=y;n++;}}
  if (n>4 && end/n<low+(high-low)*.6) return null;
  const rise=(high-low)/(.875*.875);
  return {...arch,low:Math.max(3,high-rise),high:high+.2};
}
