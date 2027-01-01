// Bare rock: road cuts, cliffs, ledges, and the stones that come off them. find.js reads where it stands from the survey and the
// picture, core/bedrock.js says what it is, kinds.js how that kind breaks, mass.js builds the face. Pure (worker side).
import {project} from '../../core/line.js';
import {hashPoint} from '../../core/rng.js';
import {anchorOf,toAnchor,fromAnchor} from '../../core/anchor.js';
import {overlaps} from '../../data/geography.js';
import {splineSampler} from '../ground/field.js';
import {pixelReader} from '../ground/pixels.js';
import {findRock,kindAt} from './find.js';
import {layOf,massOf,contour} from './mass.js';
import {ROCKS,toneOf} from './kinds.js';
import {thin,compact} from './thin.js';
import {fieldWalls} from './field-walls.js';
import {layTalus} from './talus.js';

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
// Cells by how far a face is from where people drive or walk: [metres, cell]. A cell goes into a chunk whole times.
const CHUNK=32,CELLS=[[24,.8],[64,1.28],[160,2],[Infinity,32/12]],WIDE=[[24,1.28],[96,2],[Infinity,32/12]],MUCH=14000; // a tile with so many m2 of rock takes the wider ones
const FINE=.045,COARSE=.55; // metres a face may move for fewer triangles: to a metre of cell, and from FAR on (world/far-index.js)
const CELL=4; // the ground's mesh (gen/ground/index.js)
const DROP=1.6; // metres the ground's own mesh is held under the lowest ground near a face
export const BOULDERS=4;
const BIG=/^(motorway|trunk|primary)$/;
const NAMES=Object.values(ROCKS),WET=.52; // wet rock is half as light as dry

/** Before the ground is meshed. keepOff: see find.js. -> null | {kind(x,z), bare(x,z), height(x,z), drop(x,z), tone(x,z,rock)} ; tile.rock */
export function planRock(tile,keepOff) {
  const found=tile.dem?findRock(tile,keepOff):null;
  if (!found) return null;
  const {side,step,bounds,bare:heights}=found,[w,n]=bounds,sample=splineSampler({bounds,side,step,heights}),far=(side-1)*step;
  const bare=(x,z)=>{
    if (x<w || z<n || x>w+far || z>n+far) return 0;
    const v=sample(x,z);
    return v>.02?Math.min(1,v):0;
  };
  return {...found,bare,drop:()=>0,height:null,tone:toneReader(tile,found)};
}

/**
 * Two metre heights lean every wall back. Between the lowest and the highest ground within reach a face is stood up again: what lies
 * above the middle goes towards the top, what lies below it towards the foot; a long even slope stays as it is. Sets plan.height, plan.drop and plan.under.
 */
export function standUp(plan,tile,ground) {
  const {side,step,bounds,bare}=plan,[w,n]=bounds,h=new Float32Array(side*side),R=2;
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) h[j*side+i]=ground(w+i*step,n+j*step);
  const least=new Float32Array(h.length),most=new Float32Array(h.length);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    let lo=Infinity,hi=-Infinity;
    for (let r=Math.max(0,j-R);r<=Math.min(side-1,j+R);r++) for (let c=Math.max(0,i-R);c<=Math.min(side-1,i+R);c++) {const y=h[r*side+c];if (y<lo) lo=y;if (y>hi) hi=y;}
    least[j*side+i]=lo;most[j*side+i]=hi;
  }
  // What the ground may be let down to: the lowest a face can come to anywhere in the four pieces round a corner.
  const beneath=new Float32Array(h.length),K=CELL/step;
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    let lo=Infinity;
    for (let r=Math.max(0,j-K);r<=Math.min(side-1,j+K);r++) for (let c=Math.max(0,i-K);c<=Math.min(side-1,i+K);c++) lo=Math.min(lo,least[r*side+c]);
    beneath[j*side+i]=lo;
  }
  const bottom=splineSampler({bounds,side,step,heights:beneath}),lowest=splineSampler({bounds,side,step,heights:least}),highest=splineSampler({bounds,side,step,heights:most});
  plan.height=(x,z)=>{
    const y=ground(x,z),m=ramp(bare(x,z),.3,.8);
    if (!m) return y;
    const lo=lowest(x,z),hi=highest(x,z),t=Math.max(0,Math.min(1,(y-lo)/(hi-lo || 1)));
    return y+(lo+(hi-lo)*ramp(t,.18,.82)-y)*m;
  };
  // The ground's mesh is a flat piece every four metres and cuts across what the face does, and blocks are missing from it as deep as two
  // metres. Under solid rock it is let down to the lowest ground within reach: well behind the face all the way up, and no pit at its foot.
  plan.drop=(x,z)=>{
    const m=ramp(bare(x,z),.35,.7);
    return m && Math.max(0,m*(ground(x,z)-bottom(x,z)+DROP));
  };
  // As low as its mesh may come here, by the metre: so fine is it where it goes down (ground/mesh.js stepped).
  const under=new Map(),low=(i,j)=>{const key=i*65536+j;let y=under.get(key);if (y===undefined) under.set(key,y=ground(i,j)-plan.drop(i,j));return y;};
  // (Where none of the piece is rock it goes nowhere: a step there is a wall's.)
  plan.under=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);if (!plan.drop(x,z) && !plan.drop(i,j) && !plan.drop(i+1,j) && !plan.drop(i,j+1) && !plan.drop(i+1,j+1)) return ground(x,z);
    // Between corners that all go down the ground is one flat piece, and passes below a hollow slope.
    const u=i-(i%CELL+CELL)%CELL,v=j-(j%CELL+CELL)%CELL,s=(x-u)/CELL,t=(z-v)/CELL,b=low(u+CELL,v),d=low(u,v+CELL),flat=s+t<1?low(u,v)*(1-s-t)+b*s+d*t:low(u+CELL,v+CELL)*(s+t-1)+b*(1-t)+d*(1-s);
    return Math.min(ground(x,z)-plan.drop(x,z),flat,low(i,j),low(i+1,j),low(i,j+1),low(i+1,j+1));};
  return plan;
}

/**
 * Which of the kind's own tones a stretch has: the one nearest what the picture shows of it. The picture's colour itself never leaves here.
 * Asked on a 24 m lattice fixed to the world, blended between.
 */
function toneReader(tile,{bare,side,step,bounds:[w,n]}) {
  const px=tile.imagery?pixelReader(tile.imagery):null,SIZE=24,nodes=new Map(),lin=v=>(v/255)**2.2;
  const node=(i,j,rock)=>{
    const key=(i*65536+j)*16+NAMES.indexOf(rock);
    let t=nodes.get(key);
    if (t) return t;
    let r=0,g=0,b=0,k=0;
    const c0=Math.max(0,Math.ceil(((i-1)*SIZE-w)/step)),c1=Math.min(side-1,((i+1)*SIZE-w)/step),r0=Math.max(0,Math.ceil(((j-1)*SIZE-n)/step)),r1=Math.min(side-1,((j+1)*SIZE-n)/step);
    if (px) for (let q=r0;q<=r1;q++) for (let c=c0;c<=c1;c++) if (bare[q*side+c]>.5 && px.at(w+c*step,n+q*step) && !(px.v>.2) && px.r+px.g+px.b>150) {r+=lin(px.r);g+=lin(px.g);b+=lin(px.b);k++;}
    t=rock.tones[0];
    if (k>3) t=toneOf(rock,r/k,g/k,b/k);
    else if (k===0 || !px) {const h=hashPoint(i,j,71)%rock.tones.length;t=rock.tones[Math.min(h,1)];}
    nodes.set(key,t);
    return t;
  };
  return (x,z,rock,out=[0,0,0])=>{
    const u=x/SIZE,v=z/SIZE,i=Math.floor(u),j=Math.floor(v),a=ramp(u-i,0,1),b=ramp(v-j,0,1);
    const p=node(i,j,rock),q=node(i+1,j,rock),r=node(i,j+1,rock),s=node(i+1,j+1,rock);
    for (let k=0;k<3;k++) out[k]=(p[k]*(1-a)+q[k]*a)*(1-b)+(r[k]*(1-a)+s[k]*a)*b;
    // More than half of it is what the country about has (country.js): the far ground knows only that, and turns into this face.
    const far=tile.cover?.rock;
    if (far) {
      const [w0,n0,e0]=tile.cover.bounds,size=Math.sqrt(far.length/4),at=v=>Math.max(0,Math.min(size-1,Math.floor(v/(e0-w0)*size))),o=(at(z-n0)*size+at(x-w0))*4;
      if (far[o]+far[o+1]+far[o+2]) for (let k=0;k<3;k++) out[k]+=((far[o+k]/255)**2-out[k])*.6;
    }
    return out;
  };
}

/**
 * The faces of a tile and the stones about them: {meshes, instances, colliders}. height: the finished ground before the rock.
 * crag: the rock behind water that falls (water/crag.js), or null.
 */
export function buildRock(tile,plan,height,crag=null) {
  const out={meshes:[],instances:[],colliders:[]},skin={mesh:{position:[],index:[]},pieces:[],color:[],mark:[],lie:[]};
  const read=plan && faces(tile,plan,plan.height,skin),dry=skin.mesh.index.length;
  if (crag) wetFaces(tile,plan,crag,skin);
  finish(skin,out);
  if (dry) solid(tile,{bare:read.bare,area:plan.area},read.height,out);
  stones(tile,plan,height,out);
  if (tile.talus) layTalus(tile,plan,tile.talus,height,out);
  fieldWalls(tile,plan,height,out);
  return out;
}

/** A slow field asked again and again over a tile: worked out once on a half-metre lattice, where it is asked, and read between. */
function latticed(field,[w,n,e,s]) {
  const D=.5,PAD=12,x0=w-PAD,z0=n-PAD,cols=(e-w+2*PAD)/D+1,rows=(s-n+2*PAD)/D+1,data=new Float32Array(cols*rows).fill(NaN);
  const at=(i,j)=>{const o=j*cols+i,v=data[o];return v===v?v:data[o]=field(x0+i*D,z0+j*D);};
  return (x,z)=>{
    const u=(x-x0)/D,v=(z-z0)/D,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    if (i<0 || j<0 || i>cols-2 || j>rows-2) return field(x,z);
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
  };
}

/** The rock behind falling water: the same blocks, all of it wet and none of it grown over. */
function wetFaces(tile,plan,crag,{mesh,pieces,color,mark,lie}) {
  const [w,n,e,s]=tile.bounds,height=latticed(crag.height,tile.bounds),bare=latticed(crag.bare,tile.bounds),cell=crag.area<500?.8:crag.area<6000?1.28:2,tone=[0,0,0],kind=plan?.kind ?? ((x,z)=>kindAt(tile.origin,x,z));
  const masses=new Map();
  for (let z=n;z<s;z+=CHUNK) for (let x=w;x<e;x+=CHUNK) {
    if (!crag.boxes.some(b=>overlaps(b,[x,z,x+CHUNK,z+CHUNK],2))) continue;
    const rock=ROCKS[kind(x+CHUNK/2,z+CHUNK/2)];
    if (!rock) continue;
    if (!masses.has(rock)) {const lay=layOf(rock,tile.origin,(w+e)/2,(n+s)/2);masses.set(rock,{lay,mass:massOf(rock,lay,height,bare,{cell,lift:0})});}
    const {lay,mass}=masses.get(rock),{depth,at}=mass,first=mesh.index.length,from=mesh.position.length,way=[lay.cs,lay.sn,lay.cd,lay.sd].map(v=>Math.round(v*127));
    contour(mass,[x,z,x+CHUNK,z+CHUNK],cell,(a,b,c)=>crag.near(a,b,c),mesh,(a,y,b)=>{
      at.block=null;
      depth(a,y-.06,b);
      const q=at.block ?? {tone:0,pack:.5,age:.8},over=depth(a,y+.8,b)>.05?1:0;
      if (plan) plan.tone(a,b,rock,tone);else for (let k=0;k<3;k++) tone[k]=rock.tones[1][k];
      // (Always under water it is darker than after rain, and has lost most of its colour to what grows there.)
      const grey=(tone[0]+tone[1]+tone[2])/3;
      for (let k=0;k<3;k++) color.push(Math.round(255*Math.max(0,Math.min(1,(grey+(tone[k]-grey)*.5)*(1+q.tone)*WET*.72))));
      lie.push(...way);mark.push(0,Math.round(255*(1-.35*over)),Math.round(Math.max(.5,q.age)*255),rock.scan*51);
    },crag.hidden);
    for (let k=from;k<mesh.position.length;k+=3) {const p=crag.hold(mesh.position.slice(k,k+3));for (let a=0;a<3;a++) mesh.position[k+a]=p[a];}
    if (mesh.index.length>first) pieces.push([first,mesh.index.length,cell]);
  }
}

function faces(tile,plan,surface,{mesh,pieces,color,mark,lie}) {
  const [w,n,e,s]=tile.bounds,height=latticed(surface,tile.bounds),bare=latticed(plan.bare,tile.bounds);
  // One solid for each kind of rock the tile has; almost always one.
  const masses=new Map(),lays=new Map();
  const layAt=rock=>{let l=lays.get(rock);if (!l) lays.set(rock,l=layOf(rock,tile.origin,(w+e)/2,(n+s)/2));return l;};
  const massAt=(rock,cell)=>{const key=rock.scan*1000+NAMES.indexOf(rock)*100+cell;let m=masses.get(key);if (!m) masses.set(key,m=massOf(rock,layAt(rock),height,bare,{cell}));return m;};
  let rock=null,mass=null,drilled=0,way=null;
  const ways=[...(tile.network?.edges ?? []).filter(q=>!q.tunnel),...(tile.vectors?.paths ?? [])].filter(q=>q.points?.length>1);
  const cuts=(tile.network?.edges ?? []).filter(q=>BIG.test(q.cls) && !q.tunnel && q.points?.length>1); // blasted for, along drilled holes
  const tone=[0,0,0],growth=tile.region.arid?.12:.8;
  const paint=(x,y,z)=>{
    const {depth,at}=mass;
    // Which block this corner belongs to: the one just within.
    at.block=null;
    depth(x,y-.06,z);
    const b=at.block ?? {tone:0,warm:.5,pack:.5,age:.7},s=at.s;
    // Shut in from above or in front: less sky.
    const over=depth(x,y+.8,z)>.05?1:0;
    const gx=height(x+1,z)-height(x-1,z),gz=height(x,z+1)-height(x,z-1),l=Math.hypot(gx,gz) || 1;
    const out1=depth(x-gx/l*.8,y+.25,z-gz/l*.8)>.05?1:0,back=ramp((height(x,z)-y)*s,-.1,1.1);
    plan.tone(x,z,rock,tone);
    // A pack in three was laid down in other times: its colour leans to another of the kind's.
    const k=1+b.tone,q=rock.tones[Math.floor(b.pack*97)%rock.tones.length],lean=rock.layered && b.pack<.34?.34:0;
    for (let c=0;c<3;c++) color.push(Math.round(255*Math.max(0,Math.min(1,(tone[c]+(q[c]-tone[c])*lean)*k*(1+(b.warm-.5)*(c===0?.1:c===2?-.12:0))))));
    lie.push(...way);
    mark.push(Math.round(255*growth*(1-.4*over)),Math.round(255*(1-.3*over-.25*out1-.28*back)),Math.round(b.age*255),rock.scan*51+drilled);
  };
  // Under the ground nobody sees it.
  const buried=(x,y,z)=>y<plan.under(x,z)-.7;
  // And wherever a piece of ground goes down with one of its corners, rock takes its place, though the face itself ends before.
  // The columns of a wide cell can stand on either side of such a place: each looks about as far as the next.
  const dips=new Map(),dip=(i,j)=>{const key=i*65536+j;let v=dips.get(key);if (v===undefined) dips.set(key,v=plan.drop(i,j)>1.2);return v;};
  const wanted=(x,z,cell)=>{
    if (bare(x,z)>.1 || height(x,z)-plan.under(x,z)>1.2) return true;
    for (let j=Math.ceil(z-cell);j<=z+cell;j++) for (let i=Math.ceil(x-cell);i<=x+cell;i++) if (dip(i,j)) return true;
    return false;
  };
  for (let z=n;z<s;z+=CHUNK) for (let x=w;x<e;x+=CHUNK) {
    let any=false;
    for (let j=-2;j<=CHUNK+2 && !any;j+=2) for (let i=-2;i<=CHUNK+2;i+=2) if (bare(x+i,z+j)>0) {any=true;break;}
    if (!any) continue;
    const mx=x+CHUNK/2,mz=z+CHUNK/2,cell=(plan.area>MUCH?WIDE:CELLS).find(([d])=>{
      const reach=d+CHUNK*.5,box=[mx-reach,mz-reach,mx+reach,mz+reach];
      return d===Infinity || ways.some(q=>(!q.box || overlaps(q.box,box,0)) && project(q.points,mx,mz)?.distance<reach);
    })[1];
    rock=ROCKS[plan.kind(mx,mz)];
    if (!rock) continue;
    drilled=rock!==ROCKS.shale && cuts.some(q=>project(q.points,mx,mz)?.distance<34)?25:0;
    mass=massAt(rock,cell);
    {const l=layAt(rock);way=[l.cs,l.sn,l.cd,l.sd].map(v=>Math.round(v*127));}
    const first=mesh.index.length;
    contour(mass,[x,z,x+CHUNK,z+CHUNK],cell,wanted,mesh,paint,buried);
    if (mesh.index.length>first) pieces.push([first,mesh.index.length,cell]);
  }
  return {bare,height};
}

function finish({mesh,pieces,color,mark,lie},out) {
  if (!mesh.index.length) return;
  // Each piece as fine as how near it may be seen from needs; and all of it again, for FAR metres off and more.
  const count=mesh.position.length/3,full=Uint32Array.from(mesh.index),look=new Float32Array(count*5),whole={position:Float32Array.from(mesh.position),look};
  for (let v=0;v<count;v++) {for (let k=0;k<3;k++) look[v*5+k]=color[v*3+k]/255;look[v*5+3]=mark[v*4+1]/255;look[v*5+4]=mark[v*4+2]/255;}
  const near=pieces.map(([a,b,cell])=>thin(whole,full.slice(a,b),cell*FINE)),close=new Uint32Array(near.reduce((n,q)=>n+q.length,0));
  near.reduce((at,q)=>{close.set(q,at);return at+q.length;},0);
  const lists=[[whole.position,3],[Uint8Array.from(color),3],[Uint8Array.from(mark),4],[Int8Array.from(lie),4]].map(([array,size])=>({array,size}));
  const [index,far]=compact(count,[close,thin(whole,close,COARSE)],lists),[position,...skin]=lists.map(l=>l.array),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {bounds[a]=Math.min(bounds[a],position[k+a]);bounds[a+3]=Math.max(bounds[a+3],position[k+a]);}
  out.meshes.push({material:'rock',position,color:skin[0],extra:{aRock:{array:skin[1],itemSize:4,normalized:true},aLie:{array:skin[2],itemSize:4,normalized:true}},index,far,castShadow:true,receiveShadow:true,lod:'all',bounds});
}

// What tells a car or a walker that a face is near: wherever it climbs faster than a wheel or a leg can, a pillar up to the lower of its two
// heights. Marked as a face, so that both meet the rock as it is drawn (physics/crash.js, walker.js); whatever knows only pillars has these.
function solid(tile,{bare,area},height,out) {
  const [w,n,e,s]=tile.bounds,D=area>MUCH?4:2;
  for (let z=n;z<s;z+=D) {
    let run=null;
    const flush=()=>{if (run) out.colliders.push({type:'prism',kind:'wall',material:'stone',face:true,y0:run.y0-3,y1:run.y1,ring:[[run.x0,z],[run.x1,z],[run.x1,z+D],[run.x0,z+D]]});run=null;};
    for (let x=w;x<e;x+=D) {
      const cx=x+D/2,cz=z+D/2,y=height(cx,cz),steep=bare(cx,cz)>.5 && Math.hypot(height(cx+1,cz)-height(cx-1,cz),height(cx,cz+1)-height(cx,cz-1))/2>.8;
      if (!steep) {flush();continue;}
      const top=y-.15;
      if (run && Math.abs(run.y1-top)<.9 && run.x1-run.x0<12) {run.x1=x+D;run.y0=Math.min(run.y0,top);run.y1=Math.min(run.y1,top);}
      else {flush();run={x0:x,x1:x+D,y0:top,y1:top};}
    }
    flush();
  }
}

/** Fallen blocks at the foot of a face, thinning away from it, and stones that lie on steep bare slopes. */
function stones(tile,plan,height,out) {
  const {dem,origin,imagery,region,bounds:[w,n,e,s]}=tile;
  if (!dem || !tile.surfaceAt) return;
  const slope=(x,z)=>[(height(x+2,z)-height(x-2,z))/4,(height(x,z+2)-height(x,z-2))/4];
  const kind=plan?.kind ?? ((x,z)=>kindAt(origin,x,z)),px=imagery?pixelReader(imagery):null,a=anchorOf(origin),STEP=3,[u0,v0]=toAnchor(w,n,a),[u1,v1]=toAnchor(e,s,a),rows=Array.from({length:BOULDERS},()=>[]),tone=[0,0,0];
  for (let j=Math.floor(v0/STEP);j<=v1/STEP;j++) for (let i=Math.floor(u0/STEP);i<=u1/STEP;i++) {
    const h=k=>hashPoint(i,j,900+k)/4294967296,[x,z]=fromAnchor((i+h(0))*STEP,(j+h(1))*STEP,a);
    if (x<w || x>=e || z<n || z>=s) continue;
    const chance=h(2);
    if (chance>.72) continue;
    const [gx,gz]=slope(x,z),g=Math.hypot(gx,gz);
    let p=0,rock=null;
    if (plan && plan.bare(x,z)<.45) for (const d of [2,4,6.5,9.5]) if (plan.bare(x+gx/(g || 1)*d,z+gz/(g || 1)*d)>.5) {rock=ROCKS[kind(x,z)];p=(rock?.foot ?? 0)*.075*(1-d/13);break;}
    if (g>.42 && p<.1) {
      rock ??=ROCKS[kind(x,z)];
      // They lie in drifts, and green ground hides or has none.
      const bald=px?.at(x,z) && Number.isFinite(px.v)?1-ramp(px.v,.06,.24):.3,drift=hashPoint(Math.floor(i/7),Math.floor(j/7),911)/4294967296;
      if (rock) p=Math.max(p,ramp(g,.42,.8)*bald*(region.arid?.16:.09)*(drift>.45?1.6:.25)*(rock===ROCKS.shale?.3:1));
    }
    if (!rock || !(chance<p) || tile.surfaceAt(x,z)!=='ground' || tile.openGround?.(x,z)<1.4 || tile.buildingDistance?.(x,z)<3) continue;
    // Mostly small; now and then one as big as a car.
    const size=Math.min(2.6,rock.stone*(p>.12?1.3:1)*(.45+1.1*h(3)*h(4)+1.9*h(5)**7)),variant=Math.floor(h(6)*BOULDERS);
    const sx=size*(.8+.5*h(7)),sy=size*(.55+.4*h(8)),sz=size*(.8+.5*h(9)),y=height(x,z)-sy*.28;
    if (plan) plan.tone(x,z,rock,tone);else for (let k=0;k<3;k++) tone[k]=rock.tones[1][k];
    const t=.85+.3*h(10);
    rows[variant].push(x,y,z,h(11)*Math.PI*2,sx,sy,sz,0,tone[0]*t,tone[1]*t,tone[2]*t,0);
    if (size>.75) out.colliders.push({type:'cylinder',kind:'rock',material:'stone',x,z,r:Math.min(sx,sz)*.5,y0:y,y1:y+sy*.8});
  }
  rows.forEach((data,k)=>{if (data.length) out.instances.push({kind:`rock.boulder${k}`,count:data.length/12,data:Float32Array.from(data)});});
}
