// What floats and stands by the water: boats at docks and in slips, lifts, rafts,
// swim buoys, mooring buoys with sailboats, boat racks, reeds and bank stones.
// Sizes follow the water: canoes on a pond, cruisers only where there is room.
import {samples,lengthOf} from '../../core/line.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf,toAnchor,fromAnchor} from '../../core/anchor.js';
import {boxesOverlap,insideShape} from '../recreation/geometry.js';
import {CODE} from './kinds.js';
import {SHORE} from './shore.js';
import {deckBoxes,underBridge} from './docks.js';
import {inLaunch,launchLanes} from './launch.js';
import {clearOf} from './brink.js';
import {fallsOf} from './falls.js';
import {brokenWater} from './white.js';

// length, beam, water needed, freeboard for the collider. Hulls point along +z.
export const BOATS={
  runabout:{l:6.2,b:2.35,draft:.55,h:1.0},pontoon:{l:7.2,b:2.55,draft:.5,h:1.1},fishing:{l:5.2,b:1.95,draft:.45,h:.7},rowboat:{l:3.7,b:1.45,draft:.25,h:.5},
  sailboat:{l:8.2,b:2.7,draft:1.05,h:1.1},cruiser:{l:10.4,b:3.4,draft:.95,h:1.7},jetski:{l:3.1,b:1.2,draft:.35,h:.9},kayak:{l:3.3,b:.72,draft:.15,h:.3},canoe:{l:4.9,b:.92,draft:.15,h:.4},
};
const HULLS=[[1,1,1],[1,1,1],[.95,.94,.9],[.12,.16,.3],[.5,.07,.06],[.08,.2,.24],[.3,.32,.34],[.08,.09,.1],[.65,.55,.38]];
const CANVAS=[[.1,.16,.32],[.36,.07,.07],[.06,.2,.14],[.5,.43,.32],[.2,.21,.23],[.07,.26,.34]];
const CRAFT=[[.75,.2,.05],[.82,.6,.06],[.1,.36,.12],[.06,.2,.42],[.62,.07,.08],[.06,.4,.42]];

/** Which boats suit water whose shores lie `fetch` metres off on average. */
export function fleetFor(fetch,kind,salt=false) {
  if (fetch<45) return [['rowboat',1],['canoe',1.2],['kayak',1.2]];
  if (fetch<110) return [['rowboat',1],['canoe',1],['fishing',1.6],['pontoon',.7],['kayak',.6]];
  if (fetch<230 || kind===CODE.river) return [['pontoon',2.4],['runabout',1.8],['fishing',2],['rowboat',.4],['jetski',.5]];
  return salt?[['runabout',2],['cruiser',1.2],['sailboat',1.2],['fishing',1.2],['pontoon',.6]]:[['runabout',2.6],['pontoon',2.4],['fishing',1],['cruiser',.45],['sailboat',.5]];
}
const choose=(random,list)=>{let total=0;for (const [,w] of list) total+=w;let r=random()*total;for (const [k,w] of list) if ((r-=w)<=0) return k;return list[0][0];};

/** Adjacent fingers crossing the same walk define one or two usable slips.
 * Project onto the walk so reversed lines and through fingers work alike. */
export function fingerSlips(walk,segments,side) {
  const fingers=[];
  for (const f of segments) {
    if (f===walk || Math.abs(f.ux*walk.ux+f.uz*walk.uz)>.32) continue;
    const dx=f.x-walk.x,dz=f.z-walk.z,across=(dz*walk.ux-dx*walk.uz)*side;
    const reach=across+f.hu-walk.hv;
    if (reach<3 || across-f.hu>walk.hv+.7) continue;
    const u=dx*walk.ux+dz*walk.uz;
    if (Math.abs(u)<=walk.hu+1) fingers.push({u,reach,half:f.hv,segment:f});
  }
  fingers.sort((a,b)=>a.u-b.u);
  const slots=[];
  for (let i=1;i<fingers.length;i++) {
    const a=fingers[i-1],b=fingers[i],start=a.u+a.half,gap=b.u-b.half-start;
    if (gap<2.2 || gap>10.5) continue;
    const count=gap>=5.7?2:1;
    for (let k=0;k<count;k++) slots.push({u:start+gap*(k+.5)/count,beam:gap/count-.46,length:Math.min(a.reach,b.reach)+1.4,left:a.segment,right:b.segment});
  }
  return slots;
}

// A line must end on an actual deck, with space for both cleats. Prefer a
// finger running alongside the hull over the head of the slip.
export function tieAt(hull,decks) {
  let best=null,score=Infinity;
  for (const d of decks) {
    const dx=hull.x-d.x,dz=hull.z-d.z,along=dx*d.ux+dz*d.uz,across=dz*d.ux-dx*d.uz;
    const dot=Math.abs(hull.ux*d.ux+hull.uz*d.uz),side=dot>.98;
    if (!side && dot>.18) continue;
    const reach=Math.abs(across)-d.hv,gap=reach-(side?hull.hv:hull.hu);
    const span=Math.min(d.hu-Math.abs(along)-.18,side?hull.hu*.67:hull.hv*.88);
    if (gap<.14 || gap>.72 || span<.5 || gap+(side?0:1)>=score) continue;
    score=gap+(side?0:1);
    best={kind:'water.tackle',yaw:Math.atan2(d.uz*Math.sign(across),-d.ux*Math.sign(across)),
      sx:span,sy:d.rise ?? .55,extra:-reach};
  }
  return best;
}

// The corner swept by a yawed bow must fit in the remaining beam.
export function berthFit(slot,fleet,random) {
  const list=fleet.filter(([k])=>BOATS[k].b<=slot.beam && BOATS[k].l<=slot.length);
  if (!list.length) return null;
  const large=slot.length>=8 && slot.beam>=2.7;
  const kind=choose(random,list.map(([k,w])=>[k,w*(large && BOATS[k].l>=7?1.55:1)])),size=BOATS[kind];
  const spare=slot.beam-size.b,slack=Math.min(.32,spare*.28);
  return {kind,offset:(random()*2-1)*slack,angle:(random()*2-1)*Math.min(.064,(spare-2*slack)/size.l),
    gap:.29+random()*.29,fill:large?.83:.7};
}

export function planMoorings(tile,plan,docks,{put,collide}) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,used=[],salt=plan.hasSalt;
  const bed=(x,z)=>plan.bed(x,z,tile.height(x,z)),depth=(x,z)=>plan.level(x,z)-bed(x,z),count={boats:0,lifts:0,docks:docks.length};
  const segments=new Map(docks.map(d=>[d,deckBoxes(d)])),solids=[...segments.values()].flat();
  const ties=docks.filter(d=>d.points && !d.launch && !d.rail).flatMap(d=>segments.get(d).map(s=>({...s,rise:d.rise})));
  const fingers=docks.filter(d=>d.mapped && d.points && !d.rail && !d.launch).flatMap(d=>segments.get(d));
  const areas=docks.filter(d=>d.outer);
  // Clear the slab and room to float off the trailer, even at a busy marina.
  const lanes=launchLanes(tile),{brinks}=fallsOf(tile,plan);
  solids.push(...lanes);
  /** Places a boat if it floats, fits and is owned. */
  const moor=(kind,x,z,yaw,{dy=0,bob=1,gap=.25,random}={})=>{
    const size=BOATS[kind],ux=Math.sin(yaw),uz=Math.cos(yaw),box={x,z,ux,uz,hu:size.l/2,hv:size.b/2};
    // Reserve the neighbouring tile's end of a shared slip too. Lifts and
    // their canopies overhang the hull and must fit between deck edges.
    if (x<w-12 || z<n-12 || x>=e+12 || z>=s+12) return false;
    if (dy>0) {box.hv=1.6*(size.b/2.4+.14);box.hu*=1.04;}
    const level=plan.level(x,z);
    if (!Number.isFinite(level) || clearOf(brinks,x,z)<0 || areas.some(d=>insideShape(x,z,d))) return false;
    for (const [u,v] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5],[.4,.4],[-.4,.4],[.4,-.4],[-.4,-.4]]) {
      const px=x+ux*u*size.l-uz*v*size.b,pz=z+uz*u*size.l+ux*v*size.b;
      if (!(plan.distance(px,pz)<-.5 && level-bed(px,pz)>=size.draft && Math.abs(plan.level(px,pz)-level)<.22)) return false;
    }
    if (underBridge(tile,x,z,size.l/2+2) || used.some(b=>boxesOverlap(b,box,gap)) || solids.some(b=>boxesOverlap(b,box,.08))) return false;
    used.push(box);
    const y=level+dy,tints=kind==='kayak' || kind==='canoe'?CRAFT:HULLS,tint=tints[Math.floor(random()*tints.length)],variant=Math.floor(random()*6);
    if (!own(x,z)) return true;
    const tie=bob && size.b>=1.4 && tieAt(box,ties);
    if (tie) put({...tie,x,y,z});
    put({kind:`boat.${kind}`,x,y,z,yaw,tint,variant,extra:bob});
    collide({type:'prism',kind:'boat',id:`w:${kind}:${Math.round(x*10)}:${Math.round(z*10)}`,material:'metal',y0:y-.3,y1:y+size.h,instance:{kind:`boat.${kind}`},x,z,tackle:!!tie,
      ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+ux*a*size.l*.47-uz*b*size.b*.46,z+uz*a*size.l*.47+ux*b*size.b*.46])});
    count.boats++;
    return true;
  };
  // Fit the regular berths first, before filling spare edges alongside.
  const fitted=new Set();
  for (const d of docks) if (d.mapped && d.points && !d.rail && !d.launch) for (const walk of segments.get(d)) {
    if (walk.hu<7) continue;
    for (const side of [-1,1]) {
      const slots=fingerSlips(walk,fingers,side);
      if (slots.length<2) continue;
      fitted.add(walk);
      const fleet=fleetFor(d.fetch,plan.kindAt(walk.x,walk.z),salt);
      for (const slot of slots) {
        // A finger serving a row must not sprout a second row into empty slips.
        fitted.add(slot.left);fitted.add(slot.right);
        const x=walk.x+walk.ux*slot.u,z=walk.z+walk.uz*slot.u,dx=-walk.uz*side,dz=walk.ux*side;
        const random=rng(hashPoint(...fixedOf(x+dx*3,z+dz*3,tile.origin),110)),fit=berthFit(slot,fleet,random);
        if (!fit) continue;
        const off=walk.hv+BOATS[fit.kind].l/2+fit.gap,px=x+dx*off+walk.ux*fit.offset,pz=z+dz*off+walk.uz*fit.offset,seen=brightAt(tile.imagery,px,pz,plan);
        if (random()<(seen===null?fit.fill:seen?.96:.28)) moor(fit.kind,px,pz,Math.atan2(dx,dz)+fit.angle+(random()<.4?Math.PI:0),{random});
      }
    }
  }
  for (const d of docks) {
    const random=rng(d.seed ?? hashPoint(...fixedOf(d.x,d.z,tile.origin),91)),list=fleetFor(d.fetch,plan.kindAt(d.x,d.z),salt);
    if (d.home) homeBoats(d,random,list);
    else if (d.points && !d.launch && !segments.get(d).some(s=>fitted.has(s)) && d.style!=='ocean' && !d.rail) slips(d,random,list);
  }
  function homeBoats(d,random,list) {
    const {base,dx,dz,reach,side,free}=d.home,at=(u,v)=>[base.x+dx*u-dz*v,base.z+dz*u+dx*v],yaw=Math.atan2(dx,dz)+(random()<.5?Math.PI:0);
    for (const v of [side,...(free && random()<.55?[-side]:[])]) {
      if (random()<.16) continue;
      const kind=choose(random,list),size=BOATS[kind],lift=d.fetch>90 && random()<.55 && /runabout|pontoon|fishing|jetski/.test(kind);
      const off=d.width/2+(lift?1.6*(size.b/2.4+.14)+.2:size.b/2+.35);
      for (let u=reach-size.l/2-.4;u>2;u-=1.2) {
        const [x,z]=at(u,v*off);
        if (!moor(kind,x,z,yaw,{random,dy:lift?.55:0,bob:lift?0:1,gap:lift?.7:.25})) continue;
        if (lift) {
          const y=plan.level(x,z),sx=size.b/2.4+.12,sz=size.l/6.2;
          const canopy=random()<.5?CANVAS[Math.floor(random()*CANVAS.length)]:null;
          if (own(x,z)) {
            put({kind:'water.lift',x,y,z,yaw,sx,sz});
            if (canopy) put({kind:'water.canopy',x,y:y+.05,z,yaw,sx:sx+.02,sz,tint:canopy});
            for (const a of [-1.45,1.45]) for (const b of [-2.2,2.2]) {
              const px=x+dz*a*sx+dx*b*sz,pz=z-dx*a*sx+dz*b*sz,foot=bed(px,pz)-.08;
              if (foot<y-1.47) put({kind:'water.pile',x:px,y:foot,z:pz,sx:.47,sz:.47,sy:y-1.46-foot});
              collide({type:'cylinder',kind:'pier',x:px,z:pz,r:.08,y0:foot,y1:y+(canopy?2.8:1.7)});
            }
            count.lifts++;
          }
        }
        break;
      }
    }
    // A rack or a hull pulled up on the grass.
    if (random()<.4) {
      const [x,z]=at(-4.2,(random()<.5?-1:1)*(2.2+random()*2));
      if (own(x,z) && !inLaunch(lanes,x,z,2.5) && tile.surfaceAt(x,z)==='ground' && tile.clearance(x,z)>1 && plan.distance(x,z)>1) {
        const kind=random()<.6?'kayak':'canoe';
        put({kind:`boat.${kind}`,x,y:tile.height(x,z)+.2,z,yaw:yaw+Math.PI/2+(random()-.5)*.6,tint:CRAFT[Math.floor(random()*CRAFT.length)],variant:6,extra:0});
      }
    }
    if (d.fetch>120 && random()<.22) {
      const [x,z]=at(reach+9+random()*9,(random()-.5)*14);
      if (own(x,z) && !inLaunch(lanes,x,z,1.8) && plan.distance(x,z)<-7 && !used.some(b=>Math.hypot(b.x-x,b.z-z)<8)) {
        put({kind:'water.raft',x,y:plan.level(x,z),z,yaw:random()*3,extra:.6});
        collide({type:'prism',kind:'dock',id:`w:raft:${Math.round(x)}:${Math.round(z)}`,material:'wood',y0:plan.level(x,z)-.2,y1:plan.level(x,z)+.42,ring:[[x-1.2,z-1.2],[x+1.2,z-1.2],[x+1.2,z+1.2],[x-1.2,z+1.2]]});
      }
    }
  }
  // Mapped docks: short fingers hold one boat alongside; long walks hold a row of slips.
  function slips(d,random,list) {
    const length=lengthOf(d.points),finger=length<16 && docks.some(q=>q!==d && q.points && lengthOf(q.points)>length*1.3 && q.points.some((p,i)=>i && near(d.points,p,q.points[i-1]))),cluster=docks.filter(q=>q!==d && q.points && Math.hypot(q.x-d.x,q.z-d.z)<60).length;
    const marina=d.marina || cluster>3 || length>45,fill=marina?.72:.5,rows=samples(d.points,.8);
    const seen=(x,z)=>brightAt(tile.imagery,x,z,plan);
    for (const side of [1,-1]) {
      const kind0=choose(random,list);
      if (finger || length<26 && !marina) {
        for (let s=length-.6;s>3;) {
          const kind=s>length-1?kind0:choose(random,list),size=BOATS[kind],p=rows[Math.min(rows.length-1,Math.round((s-size.l/2)/.8))];
          if (!p || s<size.l*.75) break;
          const off=d.width/2+size.b/2+.27+.19*random(),x=p.x-p.dz*off*side,z=p.z+p.dx*off*side,v=seen(x,z);
          if (random()<(v===null?fill:v?.92:.22)) moor(kind,x,z,Math.atan2(p.dx,p.dz)+(random()<.5?Math.PI:0)+(random()-.5)*.06,{random});
          s-=size.l+.8;
        }
        continue;
      }
      for (let s=2.2;s<length-1.5;s+=3.36+random()*.84) {
        const p=rows[Math.round(s/.8)];
        if (!p) break;
        const kind=choose(random,list),size=BOATS[kind],off=d.width/2+size.l/2+.3+random()*.34,x=p.x-p.dz*off*side,z=p.z+p.dx*off*side,v=seen(x,z);
        if (random()<(v===null?fill*(marina?1:.5):v?.94:.12)) moor(kind,x,z,Math.atan2(-p.dz*side,p.dx*side)+(random()<.5?Math.PI:0)+(random()-.5)*.13,{random,gap:.35});
      }
    }
  }
  offshore();
  banks();
  return count;

  // Sailboats on buoys off big water, and roped swimming areas off beaches.
  function offshore() {
    const a=anchorOf(tile.origin),[u0,v0]=toAnchor(w,n,a),[u1,v1]=toAnchor(e,s,a);
    for (let j=Math.floor(v0/32);j*32<v1;j++) for (let i=Math.floor(u0/32);i*32<u1;i++) {
      const h=hashPoint(i*32+16,j*32+16,17),[px,pz]=fromAnchor(i*32+16+(h%100)/100*20-10,j*32+16+((h>>>8)%100)/100*20-10,a),d=plan.distance(px,pz);
      if (d>-16 || d<-48 || !own(px,pz)) continue;
      const kind=plan.kindAt(px,pz),fetch=plan.fetch(px,pz),random=rng(h);
      if (kind===CODE.ocean || kind===CODE.river || kind===CODE.canal || fetch<240) continue;
      // Boats on moorings show in the pictures as bright specks.
      const v=brightAt(tile.imagery,px,pz,plan,7);
      if (random()>(v?.5:.02) || docks.length<1) continue;
      const boat=random()<.6?'sailboat':'runabout';
      const x=px+Math.sin(.8)*5.6,z=pz+Math.cos(.8)*5.6;
      if (!inLaunch(lanes,x,z,.3) && moor(boat,px,pz,.6+random()*.5,{random,gap:5})) put({kind:'water.buoy',x,y:plan.level(px,pz),z,tint:[.9,.9,.88],extra:1});
    }
    const {shore}=plan,done=new Set();
    for (let k=0;k<shore.data.length;k++) {
      if (SHORE[shore.data[k]]!=='beach') continue;
      const c=k%shore.cols,r=Math.floor(k/shore.cols),x=shore.origin[0]+c*shore.cell,z=shore.origin[1]+r*shore.cell,kind=plan.kindAt(x,z);
      if (kind!==CODE.lake && kind!==CODE.pond) continue;
      const g=plan.distance(x+4,z)-plan.distance(x-4,z),q=plan.distance(x,z+4)-plan.distance(x,z-4),l=Math.hypot(g,q) || 1,d=plan.distance(x,z),px=x-g/l*(d+17),pz=z-q/l*(d+17);
      const cell=`${Math.round(px/5)},${Math.round(pz/5)}`;
      if (done.has(cell) || !own(px,pz) || inLaunch(lanes,px,pz,.3) || plan.distance(px,pz)>-12) continue;
      done.add(cell);
      put({kind:'water.buoy',x:px,y:plan.level(px,pz),z:pz,sx:.6,sy:.6,sz:.6,tint:hashPoint(...fixedOf(px,pz,tile.origin),3)%2?[.85,.85,.82]:[.8,.22,.05],extra:1});
      if (hashPoint(...fixedOf(px,pz,tile.origin),6)%9===0 && plan.distance(px,pz)<-15) {
        const x2=px+g/l*5,z2=pz+q/l*5;
        if (!inLaunch(lanes,x2,z2,1.8)) put({kind:'water.raft',x:x2,y:plan.level(x2,z2),z:z2,yaw:Math.atan2(g,q),extra:.6});
      }
    }
  }

  // Reeds in the shallows of soft shores, stones along hard ones, lily pads on still ponds.
  function banks() {
    const {shore}=plan,broken=brokenWater(tile,plan),white=[0,0];
    // Nothing roots where the water tears: near a step, on a slope, beside white water.
    const slack=(x,z,kind)=>{
      if (clearOf(brinks,x,z)<30) return false;
      if (kind!==CODE.river && kind!==CODE.stream) return true;
      if (Math.hypot(...plan.steep(x,z))>.012) return false;
      const gx=plan.distance(x+3,z)-plan.distance(x-3,z),gz=plan.distance(x,z+3)-plan.distance(x,z-3),l=Math.hypot(gx,gz) || 1,ax=x-gx/l*11,az=z-gz/l*11;
      broken(ax,az,plan.distance(ax,az),white,false);
      return white[0]*white[1]<.2;
    };
    for (let k=0;k<shore.data.length;k++) {
      const name=SHORE[shore.data[k]];
      if (!/marsh|rock|wall|mud|wild|bare/.test(name)) continue;
      const c=k%shore.cols,r=Math.floor(k/shore.cols),cx=shore.origin[0]+c*shore.cell,cz=shore.origin[1]+r*shore.cell;
      if (cx<w-8 || cz<n-8 || cx>e+8 || cz>s+8) continue;
      const [fx,fz]=fixedOf(cx,cz,tile.origin),random=rng(hashPoint(fx,fz,29)),tries=name==='rock'?26:name==='marsh'?20:name==='mud'?3:name==='wild'?(hashPoint(Math.floor(fx/24),Math.floor(fz/24),5)%5<2?14:2):name==='bare'?5:6;
      for (let i=0;i<tries;i++) {
        const x=cx+(random()-.5)*8,z=cz+(random()-.5)*8,size=random(),yaw=random()*6.28,pickOne=random(),d=plan.distance(x,z);
        if (!own(x,z) || inLaunch(lanes,x,z,1)) continue;
        const code=tile.surfaceAt(x,z);
        if (code!=='water' && code!=='ground') continue;
        const kind=plan.kindAt(x,z);
        if (name==='rock' || name==='wall') {
          if (d<-1.9 || d>(name==='rock'?1.5:.1)) continue;
          const k2=.28+size*.5;
          put({kind:'water.stone',x,y:bed(x,z)-.08,z,yaw,sx:k2,sy:k2*(.6+pickOne*.4),sz:k2*1.15,tint:[.8+size*.3,.79+size*.28,.76+size*.26]});
        } else if (name==='marsh' && kind!==CODE.ocean) {
          if (d<-4.5 || d>1.4 || depth(x,z)>.55 || !slack(x,z,kind)) continue;
          const tall=.75+size*.6;
          put({kind:kind===CODE.bay?'water.cordgrass':'water.reeds',x,y:bed(x,z)-.05,z,yaw,sx:.9+pickOne*.4,sy:tall,sz:.9+pickOne*.4,tint:[.85+pickOne*.3,.9+size*.2,.8]});
        } else if (name==='wild' && kind!==CODE.ocean && kind!==CODE.stream) {
          // Stands of reed in slack water under a grown bank.
          if (d<-2 || d>.5 || depth(x,z)>.6 || kind===CODE.river && plan.fetch(x,z)>180 || !slack(x,z,kind)) continue;
          put({kind:kind===CODE.bay?'water.cordgrass':'water.reeds',x,y:bed(x,z)-.05,z,yaw,sx:.8+pickOne*.4,sy:.6+size*.5,sz:.8+pickOne*.4,tint:[.85+pickOne*.25,.95,.8]});
        } else if (name==='bare') {
          if (d<-1.5 || d>6) continue;
          const k2=.12+size*size*.4;
          put({kind:'water.stone',x,y:bed(x,z)-k2*.2,z,yaw,sx:k2,sy:k2*.6,sz:k2*1.2,tint:[.86+size*.2,.84+size*.2,.8+size*.2]});
        } else if (name==='mud' && d<0 && d>-.9 && pickOne<.5 && kind!==CODE.ocean && kind!==CODE.bay && slack(x,z,kind)) {
          put({kind:'water.reeds',x,y:bed(x,z)-.05,z,yaw,sx:.6,sy:.5+size*.35,sz:.6,tint:[.9,1,.8]});
        }
        if (name==='marsh' && (kind===CODE.pond || kind===CODE.lake) && i%3===0) {
          const gx=plan.distance(x+3,z)-plan.distance(x-3,z),gz=plan.distance(x,z+3)-plan.distance(x,z-3),l=Math.hypot(gx,gz) || 1,o=4+size*6,px=x-gx/l*o,pz=z-gz/l*o;
          if (own(px,pz) && !inLaunch(lanes,px,pz,.7) && plan.distance(px,pz)<-3.5 && plan.distance(px,pz)>-11) put({kind:'water.lily',x:px,y:plan.level(px,pz)+.012,z:pz,yaw,sx:.8+pickOne*.6,sy:1,sz:.8+pickOne*.6,tint:[1,1,1],extra:.12});
        }
      }
    }
  }
}

// Brighter than the open water around it: a hull. null without a picture.
function brightAt(imagery,x,z,plan,ring=5) {
  if (!imagery) return null;
  const c=[0,0,0],lum=(px,pz)=>imagery.color(px,pz,c)?(imagery.ndvi(px,pz)>.1?0:c[0]*.3+c[1]*.59+c[2]*.11):NaN;
  let top=0;
  for (const [i,j] of [[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2],[2.2,0],[-2.2,0],[0,2.2],[0,-2.2]]) {const l=lum(x+i,z+j);if (l>top) top=l;}
  const around=[];
  for (let k=0;k<12;k++) {const px=x+Math.cos(k*.5236)*ring*2,pz=z+Math.sin(k*.5236)*ring*2;if (plan.distance(px,pz)<-1) {const l=lum(px,pz);if (l) around.push(l);}}
  if (around.length<3) return null;
  around.sort((a,b)=>a-b);
  return top>around[around.length>>2]+42;
}

/** Does any of these points lie on the segment p-q? */
const near=(points,p,q)=>points.some(([x,z])=>{const dx=p[0]-q[0],dz=p[1]-q[1],l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-q[0])*dx+(z-q[1])*dz)/l));return Math.hypot(x-q[0]-dx*t,z-q[1]-dz*t)<2.5;});
