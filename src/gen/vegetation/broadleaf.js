// Broadleaf (and pine) trees: leaf clumps fill a crown envelope, then limbs grow
// to reach every clump. All tiers are derived from the same clumps, so their
// silhouettes agree.
import {rng} from '../../core/rng.js';
import {Shape,add,bezier,clamp,cross,jitter,len,lerp,norm,perpendicular,smooth,sub} from './shape.js';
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
      let gap=Infinity;
      for (const c of clumps) gap=Math.min(gap,Math.hypot(c.p[0]-p[0],(c.p[1]-p[1])*1.15,c.p[2]-p[2])/(c.size+size));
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
  const nodes=trunk.map((p,i)=>({p,parent:i?i-1:-1,trunk:true,load:0})).filter((n,i)=>i>=0);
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
    const control=add(add(from.p,dir,len(d)*.14),norm([d[0],Math.max(d[1],0)+len(d)*.12,d[2]]),len(d)*.36);
    const pts=bezier(from.p,control,c.p,5).map((p,i)=>i===0 || i===5?p:add(p,jitter(random,len(d)*.025)));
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

function shader(plant,clump,{self=.5}={}) {
  const {flat,crownShade}=plant;
  return q=>{
    const local=sub(q,clump.p);
    local[1]/=flat;
    const l=len(local)/clump.size,{out,depth}=crownShade(q);
    const normal=norm(add([out[0]*(1-self),out[1]*(1-self)+.06,out[2]*(1-self)],norm(local),self*Math.min(1,l*1.2)));
    const inner=smooth(.15,1,depth),edge=.62+.38*smooth(.2,1.05,l),under=.84+.16*smooth(-.8,.35,local[1]/clump.size);
    return {normal,ao:(.34+.66*inner)*edge*under};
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
  const ground=foots.length-1;
  shape.tube(pts,radii,trunkSides,layer,{tile,flex:t=>t*t*.12,ao:t=>t<.05?.55:t<.2?.78:.98,
    lobes:trunkSides>=8?k=>k<ground?[5,.2*(1-k/ground),spec.seed]:null:null});
  if (trunkSides>=8 && spec.roots!==0) surfaceRoots(shape,r0*flare,layer,tile,rng(spec.seed+7));
  if (!limbSides) return;
  for (const {ids,clump} of limbs) {
    if (nodes[ids[2]].r<minRadius) continue;
    const keep=ids.filter((_,k)=>k===0 || k===ids.length-1 || k%Math.max(1,Math.round((ids.length-1)/steps))===0);
    const p=keep.map(k=>nodes[k].p),r=keep.map((k,i)=>i===0?Math.min(nodes[k].r,nodes[ids[1]].r*1.15):nodes[k].r);
    shape.tube(p,r,limbSides,layer,{tile,hold:holdOf(clump,plant.flat),flex:t=>.1+.28*t*Math.min(1,p[0][1]/H+.4),ao:t=>ao(lerp(p[0],p.at(-1),t))});
  }
}

/** A few roots run out of the foot and dive: seen only close by. */
export function surfaceRoots(shape,r,layer,tile,random,count=5) {
  for (let k=0;k<count;k++) {
    const a=(k+.25+.5*random())/count*Math.PI*2,l=r*(1.7+1.5*random()),turn=a+(random()-.5)*.8,w=r*(.2+.1*random()),end=r*1.05+l;
    const mid=turn*.5+a*.5,at=(b,d,y)=>[Math.cos(b)*d,y,Math.sin(b)*d];
    // Flat backs that barely break the surface, gone under before they end.
    shape.tube([at(a,r*.5,r*.34),at(a,r*1.02,w*.2),at(mid,r*1.02+l*.45,-w*.42),at(turn,end,-.12-w*1.6)],[w*1.9,w*1.25,w*.85,w*.5],5,layer,{tile,ao:t=>.5+.12*t});
  }
}

/** Near: real limbs, side twigs and leaf-spray cards. */
export function broadleafNear(plant) {
  const {spec,clumps,nodes,limbs,flat}=plant,shape=new Shape(),random=rng(spec.seed+1),twig=LAYER[spec.twig],mass=LAYER[spec.clump];
  wood(shape,plant,{trunkSides:11,limbSides:4,steps:5});
  const total=clumps.reduce((s,c)=>s+c.size**2,0);
  for (const {ids,clump:c} of limbs) {
    const hold=holdOf(c,flat),shade=shader(plant,c),n=Math.max(8,Math.round(spec.leaves*c.size**2/total)),end=nodes[ids.at(-1)];
    const sideTwigs=spec.sideTwigs ?? 3;
    for (let k=0;k<sideTwigs;k++) {
      const d=norm(add(norm(jitter(random,1)),[0,.25,0])),start=lerp(nodes[ids.at(-2)].p,end.p,random());
      const tip=[c.p[0]+d[0]*c.size*.75,c.p[1]+d[1]*c.size*.75*flat,c.p[2]+d[2]*c.size*.75];
      shape.tube(bezier(start,add(lerp(start,tip,.5),[0,c.size*.08,0]),tip,2),[end.r*.8,end.r*.55,end.r*.3],3,LAYER[spec.bark],{tile:1,hold,flex:t=>.35+.2*t,ao:()=>.62});
    }
    for (let k=0;k<n;k++) {
      // Fibonacci directions: even cover of the clump, no bald sides.
      const y=1-2*(k+.5)/n,a=k*2.39996+c.t*9,s=Math.sqrt(1-y*y),d=norm(add([Math.cos(a)*s,y,Math.sin(a)*s],jitter(random,.35)));
      const size=spec.twigSize*(.8+.4*random()),r=c.size*(.42+.42*random());
      const p=[c.p[0]+d[0]*r,c.p[1]+d[1]*r*flat,c.p[2]+d[2]*r];
      const {out}=plant.crownShade(p),grow=norm(add(add(d,out,.45),[0,spec.droop ?? -.05,0],1));
      const lift=norm(add([0,1,0],jitter(random,.75)));
      let right=cross(grow,lift);
      right=len(right)<.2?perpendicular(grow,random()*6.28):norm(right);
      shape.card(add(p,grow,-size*.35),grow,right,size,size*(spec.twigWide ?? .95),k%spec.massEvery===0?mass:twig,shade,
        {flex:.45+.35*random(),bend:spec.bend ?? .08,segments:k%3===0?2:1,hold});
    }
  }
  return shape.arrays();
}

/** Mid: the same clumps as a handful of leaf-mass cards each. */
export function broadleafMid(plant) {
  const {spec,clumps,flat}=plant,shape=new Shape(),random=rng(spec.seed+2),mass=LAYER[spec.clump];
  wood(shape,plant,{trunkSides:5,limbSides:3,steps:2,minRadius:spec.R*.012});
  for (const c of clumps) {
    const shade=shader(plant,c),n=spec.midCards ?? 5;
    for (let k=0;k<n;k++) massCard(shape,plant,c,k,n,(c.size*1.12+spec.twigSize*.95)*spec.midScale*(.82+.36*random()),.5,mass,shade,random,flat);
  }
  return shape.arrays();
}

function massCard(shape,plant,c,k,n,size,offset,layer,shade,random,flat) {
  const y=1-2*(k+.5)/n,a=k*2.39996+c.t*11,s=Math.sqrt(1-y*y),d=norm([Math.cos(a)*s,y*.85,Math.sin(a)*s]);
  const p=[c.p[0]+d[0]*c.size*offset,c.p[1]+d[1]*c.size*offset*flat,c.p[2]+d[2]*c.size*offset];
  // Cards lie roughly tangent to the clump but are turned enough to show from the side.
  const facing=norm(add(add(d,plant.crownShade(p).out,.3),jitter(random,.8))),right=perpendicular(facing,random()*6.28),up=norm(cross(facing,right));
  shape.card(p,up,right,size,size,layer,shade,{anchor:.5,flex:.5,hold:holdOf(c,flat)});
}

/** Far: clumps merged in pairs, two crossing cards each. */
export function broadleafFar(plant) {
  const {spec,clumps}=plant,shape=new Shape(),random=rng(spec.seed+3),mass=LAYER[spec.clump];
  wood(shape,plant,{trunkSides:3,limbSides:0,flare:1.3});
  const left=clumps.slice(),pairs=[];
  while (left.length) {
    const c=left.shift();
    let best=-1,d=Infinity;
    left.forEach((o,i)=>{const l=len(sub(o.p,c.p));if (l<d) {d=l;best=i;}});
    if (best>=0 && d<(c.size+left[best].size)*1.1) {
      const [o]=left.splice(best,1);
      pairs.push({p:lerp(c.p,o.p,.5),size:(c.size+o.size)/2+d*.36,t:c.t});
    } else pairs.push(c);
  }
  for (const c of pairs) {
    const shade=shader(plant,c,{self:.4}),a=random()*Math.PI,size=(c.size*1.62+spec.twigSize*.5)*spec.farScale;
    const side=norm([Math.cos(a),0,Math.sin(a)]),other=norm([-Math.sin(a),.25,Math.cos(a)]);
    for (const [right,up] of [[side,norm([-.2*Math.sin(a),1,.2*Math.cos(a)])],[other,norm(add(cross(side,other),[0,.4,0]))]]) {
      const u=norm(sub(up,[right[0]*dot3(up,right),right[1]*dot3(up,right),right[2]*dot3(up,right)]));
      shape.card(add(c.p,right,.01),u,right,size,size,mass,shade,{anchor:.5,flex:.5,hold:holdOf(c,plant.flat)});
    }
  }
  return shape.arrays();
}
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
