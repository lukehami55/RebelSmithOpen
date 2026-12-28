// Plan: what stands free between a house and the street: a small ornamental tree on the lawn, a big shrub at the corner, a dark column by the
// wall, a bed cut out of the grass. What the laser met there .7 to 4.6 m up is planted first, as high and as broad as it was measured;
// the rest is drawn by the years the homes were built in, the part of the country and the room there is. (What grows along the wall
// itself is in foundation.js.)
import {localRegion} from '../../core/region.js';
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {mownOf} from '../ground/mown.js';
import {ageOf} from '../homefront/odds.js';
import {bookOf} from './foundation.js';
import {Near} from './near.js';
import {CONIFERS,FORM_SIZE,PALMS,SPECIES,paletteFor} from './species.js';

const YARD=/^(house|mobilehome)$/,PUBLIC=/^(road|curb|sidewalk)$/;
/**
 * How many a home has, by age as in homefront/odds.js (before 1940, 1940 to 59, 1960 to 79, 1980 to 99, 2000 on), and what the part of the
 * country makes of it. Counted on some hundred front yards in thirty-three open street photographs all over the country: trees under six
 * metres before two homes in five, shrubs over a man's waist that stand free before one in three, tall dark columns before one in seven.
 */
const ODDS={tree:[.5,.34,.58,.46,.52],shrub:[.34,.5,.46,.26,.2],column:[.12,.2,.07,.05,.16],island:[.03,.04,.07,.1,.16]};
const LAND={midwest:[.55,.6,1.3,1],plains:[.55,.6,1,.7],northeast:[.95,1,1,1],south:[1.6,1,.6,1],southeast:[1.6,1,.6,1],texas:[1.7,1,.5,1.2],florida:[1.4,1.3,.3,1.2],
  california:[1.9,1.7,1,.8],desert:[1.6,1.3,.3,.6],highdesert:[.9,1,.8,.6],mountain:[.9,.9,1.2,.9],northwest:[1.7,1.6,1.7,1.1],hawaii:[1.4,1.4,.2,.8],alaska:[.4,.5,.4,.3]};
/** Shrubs that are let grow: [form, height, spread, leaf colour over the form's own], metres. */
const BIG={
  cold:[[['lilac',2.3,.24],2],[['burningbush',1.7,.24],2.4],[['forsythia',1.7,.2],1.7],[['yew',1.6,.24],2.4],[['rhododendron',1.6,.2],1],[['hydrangea',1.4,.16],1.4],[['privet',1.7,.24],1]],
  warm:[[['holly',1.8,.24],4],[['privet',1.9,.26],2.6],[['privet',1.8,.24,[1,.38,1.1]],1.6],[['azalea',1.35,.16],2],[['hydrangea',1.4,.16],.8]],
  tropic:[[['privet',1.8,.26,[1,1.1,.92]],3],[['privet',1.5,.24,[1.5,.78,.45]],2],[['holly',1.6,.2],1.4],[['palmetto',1.5,.2],1]],
  west:[[['privet',2.1,.3,[1,1.1,.92]],4],[['holly',1.7,.24],1.6],[['rose',1.4,.2],.9],[['rhododendron',1.6,.2],.4]],
  wet:[[['rhododendron',2,.24],4],[['privet',2,.26],2],[['lilac',2.2,.2],.8],[['hydrangea',1.4,.16],1.4],[['azalea',1.35,.16],1]],
  dry:[[['privet',2,.26],2.4],[['creosote',1.6,.24],2],[['yucca',1.8,.24],1],[['agave',1.2,.12],.8]],
};
const bigOf=r=>r.arid?BIG.dry:r.biome==='northwest'?BIG.wet:BIG[bookOf(r).name];
const TALL=8; // metres: a tree with room for shrubs beneath
const EAVES=2.6,UNDER=15,SILL=.95; // metres from a wall within which the edge of its roof is met, decimetres to which what is met there is a plant, and a window's sill
const SIGHT=13; // metres from a street or its walk: beyond lies a back garden
const SEEN=1.5; // returns to the square metre from which on the laser finds most shrubs

/** -> {crowns (as read.js gives them), pieces: [[form,x,z,options]], beds}: `crowns` holds what is known to stand there already. */
export function planFrontYards(tile,{site,canopy,crowns}) {
  const out={crowns:[],pieces:[],beds:[]},[w,n,e,s]=tile.bounds;
  if (!tile.surfaceAt || !tile.buildingPlan?.frontage) return out;
  const stand=new Near([...crowns,...(tile.vectors.trees ?? []).map(([x,z,t])=>({x,z,radius:t?.radius ?? 2.5,height:t?.height ?? 8}))]),ours=new Near();
  const inTile=(x,z)=>x>=w && x<e && z>=n && z<s;
  // Shrubs stand in the shade of old trees; another tree does not.
  const clear=(x,z,r,low=false)=>!stand.some(x,z,(c,d)=>d<(c.height>TALL?low?.9:c.radius*.8:c.radius)+r) && !ours.some(x,z,(c,d)=>d<c.radius*.9+r);
  /** Puts down a small tree, a shrub or a column where there is room for it: true if there was. */
  const tree=(random,region,x,z,height,radius,slim=false)=>{
    if (!inTile(x,z) || !site.free(x,z,slim?.55:1,slim?1.15:1.6,'tree') || !clear(x,z,radius*.75)) return false;
    const crown={x,z,height,radius,species:smallTree(paletteFor(region),random),named:true,conifer:null,finish:'mid',solitary:1,source:'yard',confidence:1};
    out.crowns.push(crown);ours.add(crown);
    return true;
  };
  const shrub=(random,[form,h,vary,tint],x,z,{height=h*(1+vary*(random()*2-1)),radius=null}={})=>{
    const [H,R]=FORM_SIZE[form],r=radius ?? Math.min(1.9,height*R/H*(.85+.35*random()));
    if (!inTile(x,z) || !site.free(x,z,Math.min(.9,r*.75),.35) || !clear(x,z,r*.6,true)) return false;
    out.pieces.push([form,x,z,{yaw:random()*6.28,sx:r/R*(.92+.16*random()),sy:height/H,sz:r/R*(.92+.16*random()),shade:.9+.18*random(),...(tint?{tint}:null)}]);
    ours.add({x,z,radius:r,height,form});
    return true;
  };
  const column=(random,region,x,z,height)=>shrub(random,['arborvitae',height,0,bookOf(region).name==='cold'?null:[.92,.96,.84]],x,z,{height,radius:.24+.1*height});

  const cells=tile.lidar?.vehicles?.rise?tile.lidar.vehicles:null,seen=cells && tile.lidar.stats?.density>=SEEN;
  for (const p of cells?measured():[]) {
    const x=p.x ?? p.a[0],z=p.z ?? p.a[1],random=rng(hashPoint(...fixedOf(x,z,tile.origin),173)),region=localRegion(tile,x,z);
    // Before windows a hedge is kept under the sill.
    if (p.hedge) hedge(site.roofAt((p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2)<4?{...p,height:Math.min(p.height,SILL)}:p,bookOf(region).hedge);
    else if (p.height>=2.5 && p.radius<Math.min(1,p.height*.3)) {
      // Dark columns are planted by the wall; as narrow a thing out on the lawn is a young trunk, a lamp or a pole.
      if (!region.arid && site.roofAt(x,z)<4) column(random,region,x,z,p.height);
    }
    else if (!(p.height>=2.7 && p.radius>.9 && random()<.8 && tree(random,region,x,z,p.height+.3,p.radius))) shrub(random,weighted(random,bigOf(region)),x,z,site.roofAt(x,z)<EAVES+.6?{...p,height:Math.min(p.height,1.2)}:p);
  }
  for (const f of tile.buildingPlan.frontage) {
    const b=tile.buildingPlan.byId?.get(f.id),door=f.door ?? f.doors?.[0] ?? f.garage;
    // Whoever builds the house plants the yard.
    if (!b || !door || !YARD.test(b.kind) || !inTile(b.reg.cx,b.reg.cz)) continue;
    const yard=yardOf(tile,b,door);
    if (yard) plant(yard,b);
  }
  return out;

  function plant(yard,b) {
    const random=rng(hashPoint(...fixedOf(b.reg.cx,b.reg.cz,tile.origin),171)),region=localRegion(tile,b.reg.cx,b.reg.cz),age=ageOf(tile.housing?.at?.(b.reg.cx,b.reg.cz)?.year),{at,half,depth}=yard;
    const book=bookOf(region),grove=bigOf(region),land=LAND[region.biome] ?? LAND.midwest,have={tree:0,shrub:0,column:0};
    for (const c of about(yard)) {
      if (c.form) have[c.form==='arborvitae'?'column':'shrub']++;
      else if (c.low || c.height<2.5 || !c.height && c.radius<1.55) have.shrub++;
      // The small trees were counted beside whatever tall ones stood there: one old oak does not keep a dogwood away, two do.
      else have.tree+=c.height>9 || c.radius>3.4?.5:1;
    }
    // Where the laser looked closely it left out only what is thin, young or planted since.
    const rest=seen?.7:1,draw=(k,kind)=>{const m=ODDS[kind][age]*land[k]*rest;return Math.floor(m)+(random()<m%1?1:0);};
    const trees=draw(0,'tree'),shrubs=draw(1,'shrub'),columns=draw(2,'column'),island=random()<ODDS.island[age]*land[3],side=random()<.5?1:-1;
    if (depth>=4.5) {
      if (island) bed(side);
      // Off to one side of the front, seldom right before the door; crape myrtles and the like stand nearer the wall.
      for (let k=0;k<7 && have.tree<trees;k++) {
        const height=2.8+2.9*random()**1.2,radius=height*(.3+.12*random()),v=(k&1?-side:side)*half*(.35+.75*random()),u=Math.max(radius*.7+1.7,depth*(.25+.45*random()));
        if (u<depth-.9 && tree(random,region,...at(v,u),height,radius)) have.tree++;
      }
    }
    // The strip before an old house has one too, slim, half way out or just past the corner.
    else if (depth>=2.5) for (let k=0;k<8 && have.tree<trees;k++) {
      const height=2.6+1.6*random(),radius=height*(.25+.07*random());
      if (tree(random,region,...at((k&1?-side:side)*(half*(.3+.65*random())+(k>3?1.2:0)),Math.max(1.3,depth*(.4+.2*random()))),height,radius,true)) have.tree++;
    }
    // By the corner of the house first, then out on the lawn along the side of the lot.
    for (let k=0;k<6 && have.shrub<shrubs;k++) {
      const v=(k&1?-side:side)*(half+(random()-.35)*1.1);
      if (shrub(random,weighted(random,grove),...at(v,k<3 || depth<4?.7+.7*random():Math.min(depth-.9,1.5+(depth-2)*random())))) have.shrub++;
    }
    for (let k=0;k<4 && !region.arid && have.column<columns;k++) if (column(random,region,...at((k&1?-side:side)*(half-.25-.5*random()),.75+.2*random()),2.4+2.4*random()**1.5)) have.column++;

    function bed(side) {
      const a=1.2+1*random(),c=.85+.5*random(),turn=random()*6.28;
      for (const [v,u] of [[side*half*.6,depth*.55],[-side*half*.6,depth*.55],[side*half*.95,depth*.45]]) {
        if (u<c+1.5 || u>depth-c-.4) continue;
        const spot=(p,k)=>at(v+Math.cos(p)*a*k,u+Math.sin(p)*c*k),rim=Array.from({length:14},(_,i)=>spot(i*Math.PI/7,1+.1*Math.sin(i*Math.PI/7*3+turn))),mid=at(v,u);
        if (!site.free(...mid,.9,1.2) || !clear(...mid,1.1) || rim.some(([x,z])=>!inTile(x,z) || !site.free(x,z,.25,.5))) continue;
        out.beds.push({ring:rim,inset:0});
        const h=2.8+2.2*random();
        if (random()<.6 && tree(random,region,...mid,h,h*.36)) have.tree++;
        else if (shrub(random,weighted(random,grove),...mid)) have.shrub++;
        for (let i=0,n=5+Math.floor(random()*5);i<n;i++) {
          const [form,r,h,vary]=weighted(random,i<2?book.back:i%3?book.low:[[['rock',.4,.36,.3],1],[book.low[0][0],2]]),p=i/n*6.28+random()*.5,[x,z]=spot(p,i<2?.55:.72),[H,R]=FORM_SIZE[form],g=1+vary*(random()*2-1);
          if (site.free(x,z,.2,.3)) out.pieces.push([form,x,z,{yaw:random()*6.28,sx:r*g/R,sy:h*g/H,sz:r*g/R,shade:.92+.16*random()}]);
        }
        return;
      }
    }
  }

  /** What stands on one yard already. */
  function about(yard) {
    const list=new Set(),[a0,b0,a1,b1]=yard.box;
    for (let x=a0;x<a1+8;x+=8) for (let z=b0;z<b1+8;z+=8) for (const near of [stand,ours]) for (const c of near.neighbours(x,z)) if (yard.holds(c.x,c.z,1.5)) list.add(c);
    return list;
  }

  /** What the laser met on the ground of homes within sight of the street: [{x,z,height,radius}], a hedge {hedge,a,b,height}. */
  function measured() {
    const {bounds:[x0,z0],cols,rows,brush,car,rise}=cells,found=[],mark=new Set(),mown=mownOf(tile.vectors,tile.bounds),street=streetBy(tile);
    if (!mown) return found;
    // Green, and nobody's crown. Under a tall tree what ends below two and a half metres with nothing over it before the boughs begin is a
    // shrub; what is narrow and higher there is a trunk or the tip of a bough. By a wall the laser meets the gutter some 2.3 m up, a little
    // outside the mapped outline and as long and even as a hedge: there only what ends well below it is a plant.
    const grows=k=>{
      if (rise[k]<7 || mark.has(k)) return false;
      const x=x0+k%cols+.5,z=z0+Math.floor(k/cols)+.5,wall=site.roofAt(x,z);
      return inTile(x,z) && street(x,z) && mown.home(x,z)>0 && site.open(x,z) && wall>=1.2 && wall<15 && !(wall<EAVES && rise[k]>UNDER) &&
        !stand.some(x,z,(c,d)=>c.height>TALL && rise[k]<=24?d<1:d<c.radius+(c.height>5?1:.4));
    };
    for (let k0=0;k0<rise.length;k0++) {
      if (rise[k0]<7 || !grows(k0)) continue;
      const list=[],todo=[k0];mark.add(k0);
      while (todo.length) {
        const k=todo.pop();list.push(k);
        for (let b=-1;b<2;b++) for (let a=-1;a<2;a++) {const q=k+b*cols+a;if (q>=0 && q<rise.length && Math.abs(q%cols-k%cols)<2 && grows(q)) {mark.add(q);todo.push(q);}}
      }
      // A post, a sign or a bin is one cell and hardly returns; what a survey that names plants did not call one is a wall, a car or a rail.
      const hits=list.reduce((t,k)=>t+brush[k],0),leaf=list.filter(k=>canopy?isGreen(canopy,x0+k%cols+.5,z0+Math.floor(k/cols)+.5):brush[k] && !car[k]).length;
      if (hits<3 || list.length<2 && hits<5 || leaf<list.length*.5) continue;
      const pts=list.map(k=>[x0+k%cols+.5,z0+Math.floor(k/cols)+.5,rise[k]/10]),row=rowOf(pts);
      if (row) {if (!row.thin) found.push(row);continue;}
      for (let left=pts,m=0;left.length && m<6;m++) {
        const top=left.reduce((p,q)=>q[2]>p[2]?q:p),r=Math.min(1.7,.35+.42*top[2]),near=left.filter(p=>Math.hypot(p[0]-top[0],p[1]-top[1])<=r+.7);
        left=left.filter(p=>!near.includes(p));
        if (near.length<2 && (m || top[2]>2 && stand.some(top[0],top[1],(c,d)=>c.height>TALL && d<c.radius))) continue;
        found.push({x:near.reduce((t,p)=>t+p[0],0)/near.length,z:near.reduce((t,p)=>t+p[1],0)/near.length,height:top[2],radius:Math.max(.4,Math.min(r+.2,Math.sqrt(near.length/Math.PI)-.05))});
      }
    }
    return found;
  }
  /** Pieces of clipped hedge along a measured row, and its strip of earth. */
  function hedge({a,b,height},tint) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(l/1.08)),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,yaw=Math.atan2(-tz,tx);
    for (let k=0;k<m;k++) {
      const x=a[0]+tx*l*(k+.5)/m,z=a[1]+tz*l*(k+.5)/m;
      if (!inTile(x,z) || ![-.45,0,.45].every(q=>site.free(x+tx*q,z+tz*q,.12,.4))) continue;
      out.pieces.push(['hedge',x,z,{yaw,sx:1,sy:height/1.2*(1+.05*Math.sin(k*.9+l)),sz:.95,shade:.95+.05*Math.sin(k*1.7),tint}]);
      ours.add({x,z,radius:.6,height,form:'hedge'});
    }
    out.beds.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],r:.55});
  }
}

/** Whether a street or its walk lies within SIGHT metres of a point: what stands further back is a back garden's. */
function streetBy(tile) {
  const STEP=2,[w,n,e,s]=tile.bounds,size=Math.ceil((e-w)/STEP),rows=Math.ceil((s-n)/STEP),far=new Float32Array(size*rows).fill(1e3);
  for (let j=0;j<rows;j++) for (let i=0;i<size;i++) if (PUBLIC.test(tile.surfaceAt(w+(i+.5)*STEP,n+(j+.5)*STEP))) far[j*size+i]=0;
  // Two sweeps of the chamfer distance.
  for (const way of [1,-1]) for (let q=0;q<far.length;q++) {
    const k=way>0?q:far.length-1-q,i=k%size;
    for (const [a,b,d] of [[-1,0,2],[0,-1,2],[-1,-1,2.83],[1,-1,2.83]]) {const p=k+way*(b*size+a),pi=i+way*a;if (p>=0 && p<far.length && pi>=0 && pi<size) far[k]=Math.min(far[k],far[p]+d);}
  }
  return (x,z)=>far[Math.min(rows-1,Math.floor((z-n)/STEP))*size+Math.min(size-1,Math.floor((x-w)/STEP))]<=SIGHT;
}

/** The kinds a front yard gets, small ones: no pines, and palms no more often than they are planted there. */
function smallTree(palette,random) {
  const list=palette.small.filter(([k])=>!CONIFERS.has(SPECIES[k][0]) && !PALMS.has(SPECIES[k][0]));
  return list.length && !(palette.small.length>list.length && random()<.12)?weighted(random,list):null;
}

/** The ground from the front wall to the walk or the street: at(v along the wall from its middle, u out from it). null: nothing to speak of. */
export function yardOf(tile,b,door,{most=20}={}) {
  const {dirX:dx,dirZ:dz}=door,{ring}=b.reg,along=ring.map(p=>p[1]*dx-p[0]*dz),forth=ring.map(p=>p[0]*dx+p[1]*dz);
  const lo=Math.min(...along),hi=Math.max(...along),mid=(lo+hi)/2,half=(hi-lo)/2,wall=Math.max(...forth),at=(v,u)=>[-dz*(mid+v)+dx*(wall+u),dx*(mid+v)+dz*(wall+u)];
  let depth=0,least=most;
  for (const v of [-.8,-.3,.3,.8]) {
    for (depth=.5;depth<most;depth+=.5) if (PUBLIC.test(tile.surfaceAt(...at(v*half,depth)))) break;
    least=Math.min(least,depth);
  }
  if (least<2 || half<2.5) return null;
  const out=(x,z)=>x*dx+z*dz-wall,corners=[at(-half-3,-1),at(half+3,-1),at(-half-3,least),at(half+3,least)];
  return {at,half,depth:least,holds:(x,z,side=0)=>{const u=out(x,z);return u>-1 && u<least && Math.abs(z*dx-x*dz-mid)<half+side;},
    box:[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))]};
}

/** Whether the photograph is green within a step of a point: the laser and the picture lie up to a metre apart. */
function isGreen({grid,seg},x,z) {
  for (let b=-1;b<=1;b+=.5) for (let a=-1;a<=1;a+=.5) {const k=grid.index(x+a,z+b);if (k>=0 && seg.vegMean[k]>seg.floor) return true;}
  return false;
}

/** Long and narrow is a hedge {a,b,height,hedge}, or, thin and even, a fence {thin}; anything else null. pts: [x,z,height], a metre apart. */
export function rowOf(pts) {
  const n=pts.length;
  if (n<5) return null;
  const mx=pts.reduce((t,p)=>t+p[0],0)/n,mz=pts.reduce((t,p)=>t+p[1],0)/n;
  let xx=0,zz=0,xz=0;
  for (const [x,z] of pts) {xx+=(x-mx)**2;zz+=(z-mz)**2;xz+=(x-mx)*(z-mz);}
  const turn=.5*Math.atan2(2*xz,xx-zz),c=Math.cos(turn),s=Math.sin(turn),l=pts.map(([x,z])=>(x-mx)*c+(z-mz)*s),wide=Math.sqrt(pts.reduce((t,[x,z])=>t+((z-mz)*c-(x-mx)*s)**2,0)/n),lo=Math.min(...l),hi=Math.max(...l);
  if (hi-lo<4 || wide>.62) return null;
  const heights=pts.map(p=>p[2]).sort((a,b)=>a-b),height=heights[Math.floor(n*.6)];
  // Two cells wide for most of its length is leaves; a fence is met in one.
  if (n<(hi-lo)*1.25 || height>2.4) return {thin:true};
  return {hedge:true,a:[mx+c*lo,mz+s*lo],b:[mx+c*hi,mz+s*hi],height};
}
