// Broadleaf (and pine) trees: leaf clumps fill a crown envelope, then limbs grow
// to reach every clump. All tiers are derived from the same clumps, so their
// silhouettes agree.
import {rng} from '../../core/rng.js';
import {Shape,add,bezier,clamp,cross,jitter,len,lerp,norm,perpendicular,smooth,stratum,sub,woodRank} from './shape.js';
import {LAYER} from './layers.js';

// A few clumps stand on the axis, or the crown is a ring with a hole seen from above.
const CORE=[.94,.7,.46,.82];
/** What lod's limbing-up reads: a clump goes as a whole, with the limb that carries it. */
const holdOf=(c,flat)=>2+Math.max(0,c.p[1]-c.size*.6*flat);

/** Clump centres and the limb graph shared by all tiers. */
export function growBroadleaf(spec) {
  const {H,R,base,profile,clumps:count,clumpSize=.3,flat=.8,seed,trunkRadius,lean=.02,fork=.62,tier=0}=spec,random=rng(seed);
  const crownBottom=H*base,crownHeight=H-crownBottom,centre=[0,crownBottom+crownHeight*.46,0],clumps=[];
  // Best-candidate sampling keeps clumps spread; most sit just inside the envelope.
  for (let i=0;i<count;i++) {
    let best=null,score=-1;
    for (let k=0;k<14;k++) {
      let t=random();
      if (tier) t=clamp((Math.floor(t*tier)+.5+(random()-.5)*.3)/tier,0,1);
      if (i<CORE.length) t=CORE[i];
      const rim=R*profile(t),a=random()*Math.PI*2,r=Math.max(0,(i%6===0?.3:.62+.38*random()**.6))*(i<CORE.length?.12:1)*rim;
      const wobble=1+.13*Math.sin(a*3+seed)+.09*Math.sin(a*5+t*7+seed*1.7);
      const size=R*clumpSize*(.78+.44*random())*(.72+.28*Math.min(1,rim/R*1.15));
      const reach=Math.max(0,Math.min(r*wobble,rim*wobble-size*.62));
      const p=[Math.cos(a)*reach,crownBottom+size*.5+t*(crownHeight-size*1.15),Math.sin(a)*reach];
      // Only the winning candidate matters. A close neighbour rules one
      // out immediately; compare squared separations in crown radii.
      let gap=Infinity;
      for (const c of clumps) {
        const x=c.p[0]-p[0],y=(c.p[1]-p[1])*1.15,z=c.p[2]-p[2],r=c.size+size;
        gap=Math.min(gap,(x*x+y*y+z*z)/(r*r));
        if (gap<=score) break;
      }
      if (!clumps.length) gap=1;
      if (gap>score) {score=gap;best={p,size,t};}
    }
    clumps.push(best);
  }
  // Nothing floats: a clump that touches no other is drawn in to its neighbour.
  for (const c of clumps) {
    let near=null,d=Infinity;
    for (const o of clumps) if (o!==c) {const l=len(sub(o.p,c.p))-(o.size+c.size)*.72;if (l<d) {d=l;near=o;}}
    if (d>0) c.p=lerp(c.p,near.p,d/len(sub(near.p,c.p)));
  }
  // Trunk with a gentle wander, then limbs: nearest reachable node, never sharply down.
  const top=H*(base+(1-base)*fork),trunk=[];
  const phase=random()*6.28;
  for (let i=0;i<=6;i++) {const t=i/6;trunk.push([Math.sin(phase+t*2.4)*lean*H*t,top*t,Math.cos(phase+t*2.1)*lean*H*t]);}
  const nodes=trunk.map((p,i)=>({p,parent:i?i-1:-1,trunk:true,load:0}));
  const limbs=[];
  for (const c of clumps.slice().sort((a,b)=>len(sub(a.p,centre))-len(sub(b.p,centre)))) {
    let best=-1,cost=Infinity;
    nodes.forEach((n,i)=>{
      if (n.p[1]<crownBottom*.62 || n.tip) return;
      const d=sub(c.p,n.p),l=len(d),rise=d[1]/(l || 1),flatness=Math.max(0,.18-rise);
      const k=l*(1+flatness*2.2)+(n.trunk?0:.12*R)+(n.depth ?? 0)*.35;
      if (k<cost) {cost=k;best=i;}
    });
    const from=nodes[best],d=sub(c.p,from.p),dir=from.parent>=0?norm(sub(from.p,nodes[from.parent].p)):[0,1,0];
    const reach=len(d),control=add(add(from.p,dir,reach*.14),norm([d[0],Math.max(d[1],0)+reach*.12,d[2]]),reach*.36);
    const pts=bezier(from.p,control,c.p,5).map((p,i)=>i===0 || i===5?p:add(p,jitter(random,reach*.025)));
    let parent=best;
    const ids=[best];
    for (let i=1;i<pts.length;i++) {
      nodes.push({p:pts[i],parent,depth:(from.depth ?? 0)+1,load:0,tip:i===5});
      parent=nodes.length-1;
      ids.push(parent);
    }
    limbs.push({ids,clump:c});
  }
  // Pipe model: radius^2.3 adds up toward the base.
  const tip=Math.max(.012,R*.0045);
  nodes.forEach(n=>{n.area=n.tip?tip**2.3*6:tip**2.3;});
  for (let i=nodes.length-1;i>0;i--) nodes[nodes[i].parent].area+=nodes[i].area;
  const scale=trunkRadius/nodes[1].area**(1/2.3);
  nodes.forEach(n=>{n.r=Math.max(tip,n.area**(1/2.3)*(n.trunk?scale:Math.min(1,scale*1.05)));});
  const crownShade=q=>{
    const e=[q[0]/R,(q[1]-centre[1])/(crownHeight*.54),q[2]/R];
    return {out:norm([q[0]/R,(q[1]-centre[1])/(crownHeight*.5)*.8+.12,q[2]/R]),depth:len(e)};
  };
  return {spec,clumps,nodes,trunk,limbs,centre,crownBottom,crownHeight,crownShade,flat,top};
}

/** A bough's leaves do not fill a ball: five or six sprays stand out of it, most of them on the way the limb goes, and between them one sees in.
 *  -> how far out leaves reach in direction d, about 1 on average. */
function sprays(clump,heading,random) {
  const axes=Array.from({length:5+Math.floor(random()*2)},()=>norm(add(norm(jitter(random,1)),heading,.55))),far=axes.map(()=>.85+.4*random());
  return d=>{
    let best=0;
    for (let k=0;k<axes.length;k++) {const q=d[0]*axes[k][0]+d[1]*axes[k][1]+d[2]*axes[k][2];if (q>0) best=Math.max(best,q**5*far[k]);}
    return .64+.68*best;
  };
}

function shader(plant,clump) {
  const {flat,crownShade}=plant;
  // The upper lobes catch the sky. Lower ones are tucked beneath the
  // crown, with softer light wrapping around the outer sprays.
  const lift=smooth(.12,.85,clump.t),self=.43+.16*lift,light=.89+.17*lift;
  return q=>{
    const local=sub(q,clump.p);
    local[1]/=flat;
    const l=len(local)/clump.size,{out,depth}=crownShade(q);
    const normal=norm(add([out[0]*(1-self),out[1]*(1-self)+.06,out[2]*(1-self)],norm(local),self*Math.min(1,l*1.2)));
    const inner=smooth(.15,1,depth),edge=.62+.38*smooth(.2,1.05,l),under=.84+.16*smooth(-.8,.35,local[1]/clump.size);
    return {normal,ao:(.34+.66*inner)*edge*under*light};
  };
}

function wood(shape,plant,{trunkSides,limbSides,steps,minRadius=0,flare=1.55}) {
  const {spec,nodes,trunk,limbs,crownShade}=plant,layer=LAYER[spec.bark],tile=spec.barkTile ?? 1.1,H=spec.H;
  const ao=q=>.5+.5*smooth(.1,1,crownShade(q).depth);
  const r0=nodes[1].r,foot=nodes[0].p,at=y=>[foot[0],y,foot[2]],pts=[],radii=[];
  // The foot spreads into the ground: steps in metres, so every size of tree stands the same way.
  const foots=trunkSides>=8?[[-.4,flare*1.25],[0,flare],[r0*.55,flare*.8],[r0*1.6,1.12],[r0*3.4,1.02]]:trunkSides>=5?[[-.4,flare*1.1],[r0*.6,flare*.78],[r0*2.6,1.04]]:[[-.4,flare],[r0*2,1.05]];
  for (const [y,k] of foots) {pts.push(at(y));radii.push(r0*k);}
  const rest=trunkSides<5?[3,trunk.length-1]:trunk.map((_,i)=>i).slice(1);
  for (const i of rest) if (nodes[i].p[1]>pts.at(-1)[1]+.05) {pts.push(nodes[i].p);radii.push(nodes[i].r);}
  // The trunk runs on into its thickest leader, to a point: a bare tree is no post with twigs about its head.
  const last=trunk.length-1;
  let leader=null;
  for (const l of limbs) if (l.ids[0]===last && nodes[l.ids.at(-1)].p[1]>nodes[last].p[1] && !(leader && nodes[l.ids[1]].r<=nodes[leader.ids[1]].r)) leader=l;
  if (leader) for (const k of [2,5]) {pts.push(nodes[leader.ids[k]].p);radii.push(k===5?nodes[leader.ids[5]].r*.42:nodes[leader.ids[k]].r);}
  else radii[radii.length-1]*=.5;
  const ground=foots.length-1;
  shape.at=0;
  shape.tube(pts,radii,trunkSides,layer,{tile,flex:t=>t*t*.12,ao:t=>t<.05?.55:t<.2?.78:.98,
    lobes:trunkSides>=8?k=>k<ground?[5,.13*(1-k/ground),spec.seed]:null:null});
  if (trunkSides>=8 && spec.roots!==0) surfaceRoots(shape,r0*flare,layer,tile,rng(spec.seed+7));
  if (!limbSides) return;
  for (const limb of limbs) {
    const {ids,clump}=limb;
    if (limb===leader) continue;
    if (nodes[ids[2]].r<minRadius) continue;
    const keep=ids.filter((_,k)=>k===0 || k===ids.length-1 || k%Math.max(1,Math.round((ids.length-1)/steps))===0);
    // Drawn out to a point among its twigs, which is all there is to see of it once the leaves are down.
    const p=keep.map(k=>nodes[k].p),r=keep.map((k,i)=>i===0?Math.min(nodes[k].r,nodes[ids[1]].r*1.15):i===keep.length-1?nodes[k].r*.42:nodes[k].r);
    shape.at=woodRank(nodes[ids[2]].r);
    shape.tube(p,r,limbSides,layer,{tile,hold:holdOf(clump,plant.flat),flex:t=>.1+.28*t*Math.min(1,p[0][1]/H+.4),ao:t=>ao(lerp(p[0],p.at(-1),t))});
  }
}

/** Buttresses: low ridges that run out of the flare, flatten and sink within a stride of the trunk. Seen only close by. */
export function surfaceRoots(shape,r,layer,tile,random,count=5) {
  for (let k=0;k<count;k++) {
    const a=(k+.25+.5*random())/count*Math.PI*2,l=r*(1.1+1.1*random()),turn=a+(random()-.5)*.5,w=r*(.17+.07*random()),end=r*.9+l;
    const mid=turn*.5+a*.5,at=(b,d,y)=>[Math.cos(b)*d,y,Math.sin(b)*d];
    shape.at=woodRank(w*.5);
    // Rises out of the flare, lies along the surface as a flattened back, and is gone under before it ends.
    shape.tube([at(a,r*.42,r*.55),at(a,r*.9,w*.35),at(mid,r*.9+l*.45,-w*.25),at(turn,end,-w*1.1)],[w*1.7,w*1.15,w*.8,w*.45],5,layer,{tile,ao:t=>.5+.14*t,lobes:k=>[2,.32,a]});
  }
}

/**
 * Real limbs, side twigs and leaf-spray cards: the only model of the tree. With distance the cards leave in order of rank and the rest
 * grow to keep the leaf mass: dense mass cards stay longest, so every clump keeps a few to the end.
 */
export function broadleafNear(plant) {
  const {spec,clumps,nodes,limbs,flat}=plant,shape=new Shape(),random=rng(spec.seed+1),twig=LAYER[spec.twig],mass=LAYER[spec.clump];
  wood(shape,plant,{trunkSides:11,limbSides:4,steps:5});
  const total=clumps.reduce((s,c)=>s+c.size**2,0);
  for (const {ids,clump:c} of limbs) {
    const hold=holdOf(c,flat),shade=shader(plant,c),n=Math.max(8,Math.round(spec.leaves*c.size**2/total)),end=nodes[ids.at(-1)];
    const sideTwigs=spec.sideTwigs ?? 3;
    shape.at=woodRank(end.r*.5);
    for (let k=0;k<sideTwigs;k++) {
      // On the way the limb was going, fanned out: a fork, not a burr.
      const from=nodes[ids.at(-2)].p,d=norm(add(add(norm(jitter(random,1)),norm(sub(end.p,from)),.75),[0,.2,0])),start=lerp(from,end.p,.25+.6*(k+random())/sideTwigs);
      const tip=[c.p[0]+d[0]*c.size*.75,c.p[1]+d[1]*c.size*.75*flat,c.p[2]+d[2]*c.size*.75];
      shape.tube(bezier(start,add(lerp(start,tip,.5),[0,c.size*.08,0]),tip,2),[end.r*.6,end.r*.4,end.r*.14],3,LAYER[spec.bark],{tile:1,hold,flex:t=>.35+.2*t,ao:()=>.62});
    }
    const masses=Math.ceil(n/spec.massEvery),shift=random(),reach=sprays(c,norm(sub(end.p,nodes[ids.at(-3)].p)),rng(spec.seed*31+Math.round(c.t*997)));
    for (let k=0;k<n;k++) {
      // Fibonacci directions: even cover of the clump, no bald sides.
      const y=1-2*(k+.5)/n,a=k*2.39996+c.t*9,s=Math.sqrt(1-y*y),d=norm(add([Math.cos(a)*s,y,Math.sin(a)*s],jitter(random,.35)));
      const size=spec.twigSize*(.8+.4*random()),r=c.size*(.42+.42*random())*reach(d),isMass=k%spec.massEvery===0,j=Math.floor(k/spec.massEvery);
      shape.at=isMass?stratum(j,shift)*masses/n:masses/n+stratum(k-j-1,shift)*(n-masses)/n;
      const p=[c.p[0]+d[0]*r,c.p[1]+d[1]*r*flat,c.p[2]+d[2]*r];
      const {out}=plant.crownShade(p),grow=norm(add(add(d,out,.45),[0,spec.droop ?? -.05,0],1));
      const lift=norm(add([0,1,0],jitter(random,.75)));
      let right=cross(grow,lift);
      right=len(right)<.2?perpendicular(grow,random()*6.28):norm(right);
      // A card that grows keeps its outer edge where the crown's edge is: it grows inward.
      shape.card(add(p,grow,-size*.35),grow,right,size,size*(spec.twigWide ?? .95),isMass?mass:twig,shade,
        {flex:.45+.35*random(),bend:spec.bend ?? .08,segments:k%3===0?2:1,hold,pivot:.8});
    }
  }
  return shape.arrays();
}
