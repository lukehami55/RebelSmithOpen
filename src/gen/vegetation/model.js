// What is drawn of a grown tree (pure): bark tubes for the trunk and limbs, ribbons that turn to the eye for everything thinner, a card for
// each leafy twig, and for the distance a card for each branch, all from one skeleton (skeleton.js), so every distance has one outline.
// How much sky each twig sees is worked out in the tree's own leaves: that is its shade, and which way it is open to the sun.
// Everything is quads of four own corners, in order of when they leave with distance: every individual of every kind is drawn from one index.
import {KINDS} from './kinds.js';
import {FORM_SIZE} from './species.js';
import {growSkeleton} from './skeleton.js';
import {rng} from '../../core/rng.js';
import {LAYER} from './layers.js';
import {add,clamp,cross,dot,jitter,len,lerp,norm,perpendicular,smooth,stratum,sub} from './shape.js';

/** Twigs leave between keep 1 and this share of the 1.28 over (glsl.js GROVE); branch cards stand in their place. */
export const SPRAY_LAST=.17;
/** They open between these keeps. */
export const BOUGH_IN=['.16','.5'];
/** bloom: a flower, there only in the weeks its kind has (bushes.js). */
export const FLAG={leaf:1,ribbon:2,bough:4,square:8,bloom:16};
/** When wood of a radius leaves: once thinner than about a pixel. */
const woodRank=r=>Math.min(1,(17/Math.max(17,1100*r))**1.25)*.99;

export class Quads {
  constructor() {this.list=[];}
  /** corners: [{p,n,u,v,ao,root}] in order round the quad. */
  put(corners,{layer,rank=0,flex=0,hold=0,flags=0}) {this.list.push({corners,layer,rank,flex,hold,flags});}
}

/** Leaf area in cells, and the light left on the way out of any point. */
export class Shade {
  constructor(H,R,s=Math.max(.45,R*.13),margin=1) {
    this.s=s;this.w=Math.ceil((R*1.5+margin)*2/s);this.h=Math.ceil((H*1.25+Math.min(2,margin))/s);this.o=-this.w*this.s/2;
    this.d=new Float32Array(this.w*this.w*this.h);
  }
  add(p,area) {
    const {s,w,h,o,d}=this,x=(p[0]-o)/s-.5,y=(p[1]+.5)/s-.5,z=(p[2]-o)/s-.5,i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),q=area/(s*s*s);
    for (let c=0;c<8;c++) {
      const a=i+(c&1),b=j+(c>>1&1),e=k+(c>>2);
      if (a<0 || b<0 || e<0 || a>=w || e>=w || b>=h) continue;
      d[(b*w+e)*w+a]+=q*(1-Math.abs(x-a))*(1-Math.abs(y-b))*(1-Math.abs(z-e));
    }
  }
  /** -> [share of the sky seen 0..1, the way out x, y, z (its length: how one-sided)] */
  see(p) {
    const {s,w,h,o,d}=this;
    let total=0,sum=0,bx=0,by=0,bz=0;
    for (const [dx,dy,dz,sky] of WAYS) {
      let depth=0,x=(p[0]-o)/s+dx*.9,y=(p[1]+.5)/s+dy*.9,z=(p[2]-o)/s+dz*.9;
      for (let k=0;k<9;k++) {
        const i=x|0,j=y|0,e=z|0;
        if (x<0 || z<0 || y<0 || i>=w || e>=w || j>=h) break;
        depth+=d[(j*w+e)*w+i]*(k<4?1:1.7);
        const g=k<4?1:1.7;x+=dx*g;y+=dy*g;z+=dz*g;
      }
      const T=Math.exp(-depth*s*.55);
      total+=sky;sum+=T*sky;bx+=T*dx;by+=T*dy;bz+=T*dz;
    }
    return [sum/total,bx/WAYS.length*3,by/WAYS.length*3,bz/WAYS.length*3];
  }
}
const WAYS=(()=>{
  const out=[],n=18;
  for (let k=0;k<n;k++) {const y=1-2*(k+.5)/n,a=k*2.39996,s=Math.sqrt(1-y*y);out.push([Math.cos(a)*s,y,Math.sin(a)*s,.3+.7*smooth(-.35,.75,y)]);}
  return out;
})();

/** One individual: {quads (sorted), height, radius}. */
export function growModel(form,variant=0) {
  const kind=KINDS[form],[H,R]=FORM_SIZE[form],tree=growSkeleton(kind,{H,R},variant),{nodes,foot}=tree,random=rng(tree.seed+5),out=new Quads(),shade=new Shade(H,R);
  const sprays=placeSprays(tree,kind,random);
  for (const s of sprays) shade.add(add(s.p,s.dir,s.l*.5),s.l*s.w*.55);
  hang(nodes,sprays);
  wood(out,tree,kind,shade,random);
  leaves(out,outer(sprays,shade),kind,shade,random,R);
  boughs(out,tree,kind,sprays,shade,random);
  if (kind.make==='broad' && !EVERGREEN.has(form)) winterWood(out,tree,kind,shade);
  out.list.sort((a,b)=>a.rank-b.rank);
  return {form,variant,quads:out.list,foot,tree};
}

/**
 * How low each branch hangs (top) and each twig (low): over a walk both go. A small branch goes as one, a third of its leaves hanging below the
 * height it goes at, so that a pruned crown is not cut off along a line; a limb goes once most of what it bears is gone, and takes the rest along.
 */
function hang(nodes,sprays,most=40) {
  const own=nodes.map(()=>[]);
  sprays.forEach(s=>own[s.at].push(s));
  const at=(list,share)=>list.map(s=>s.low).sort((a,b)=>a-b)[Math.floor(list.length*share)];
  const all=own.map(l=>l.slice()),kept=own;
  for (let i=nodes.length-1;i>=0;i--) {
    const o=nodes[i],q=nodes[o.parent];
    if (q) for (const s of all[i]) all[o.parent].push(s);
    if (!q || q.trunk || kept[i].length+kept[o.parent].length>most) {if (kept[i].length) {const low=at(kept[i],.3);for (const s of kept[i]) s.low=low;}} else for (const s of kept[i]) kept[o.parent].push(s);
  }
  nodes.forEach((o,i)=>{
    o.top=all[i].length?at(all[i],o.trunk?.999:.6):-1;
    if (o.parent>=0 && !nodes[o.parent].trunk && nodes[o.parent].top>=0) o.top=Math.min(o.top,nodes[o.parent].top);
  });
  for (const s of sprays) if (!nodes[s.at].trunk) s.low=Math.min(s.low,nodes[s.at].top);
}

/** A leafy twig is a card that grows out of the branch: along it at the tip, to the left and right by turns behind it. */
function placeSprays(tree,kind,random) {
  const {nodes,foot,H,R}=tree,list=[],runs=[],conifer=kind.make==='whorl';
  let total=0;
  const dead=new Set();
  if (kind.dead) for (let i=1;i<nodes.length;i++) {
    // Shaded out from below: some of the lowest boughs carry nothing any more (a dead one that hung would have dropped).
    const o=nodes[i];
    if (dead.has(o.parent) || o.order>=1 && o.count<9 && (conifer || o.p[1]>nodes[o.parent].p[1]) && o.p[1]<foot+(H-foot)*.42 && Math.hypot(o.p[0],o.p[2])<R*.62 && random()<kind.dead) dead.add(i);
  }
  for (const i of dead) nodes[i].dead=true;
  for (let i=1;i<nodes.length;i++) {
    const o=nodes[i],q=nodes[o.parent];
    if (!q || o.trunk && o.p[1]<H*.8 || o.hub || dead.has(i) || o.tip>kind.leafy) continue;
    if (conifer && o.bough && o.s<(1-kind.plate)*.7) continue;
    const l=len(sub(o.p,q.p)),w=l*(1.15-.5*Math.min(1,o.tip/kind.leafy))+(o.kids?0:.35*kind.spray);
    runs.push([i,w]);total+=w;
  }
  // Leaves turn to the light, and at the crown's edge that comes from the side: seen from the street the crown is closed, not a pile of trays.
  const open=p=>{const out=norm([p[0],.5*(p[1]-foot-(H-foot)*.45),p[2]]),far=smooth(.15,.7,Math.hypot(p[0],p[2])/R);return [out[0]*far,out[1]*far,out[2]*far];};
  const each=kind.leaves/total;
  let debt=random();
  for (const [i,w] of runs) {
    const o=nodes[i],q=nodes[o.parent],along=norm(sub(o.p,q.p));
    debt+=w*each;
    // Every live tip ends in leaves; what that costs is saved further in.
    const n=Math.max(o.kids?0:1,Math.floor(debt));debt-=n;
    for (let k=0;k<n;k++) {
      const end=!o.kids && k===0,t=end?1:(k+random())/n,p=lerp(q.p,o.p,t),turn=(list.length&1?1:-1);
      // The side a twig leaves by lies mostly level: leaves turn their faces up.
      let flat=cross(along,[0,1,0]);flat=len(flat)<.25?perpendicular(along,random()*6.28):norm(flat);
      const aside=end?(random()-.5)*.5:turn*(.75+.55*random()),roll=(random()-.5)*2*(1-kind.face)*1.5;
      const up=norm(cross(flat,along)),side=add([flat[0]*Math.cos(roll),flat[1]*Math.cos(roll),flat[2]*Math.cos(roll)],up,Math.sin(roll));
      let dir=norm(add(add([along[0],along[1],along[2]],side,aside*1.15),[jitter(random,.16)[0],kind.droop*(.5+random()),jitter(random,.16)[2]]));
      // Its leaves face the way out, so a twig at the edge leans across it: one that points at the eye is a streak. Not more, for bare it has to
      // go on outward from its limb: laid right across, the twigs of winter are balls.
      if (!conifer) {const out=open(p);dir=norm(add(dir,out,-.4*dot(dir,out)));}
      const l=kind.spray*(.74+.5*random())*(conifer && (o.tip<.01 || end)?1.06:1)*(conifer?clamp(.42+3.4*(1-p[1]/H),0,1):1),face=norm(add(add([0,1,0],open(p),conifer?0:.95),jitter(random,1),(1-kind.face)*(conifer?1.25:.95)));
      const right=facing(dir,face,p,conifer?.5:1) ?? perpendicular(dir,random()*6.28);
      const from=add(p,dir,-l*.05);
      list.push({p:from,dir,right,l,w:l*kind.wideness,at:i,low:Math.min(from[1],from[1]+dir[1]*l)-Math.abs(right[1])*l*.3});
    }
  }
  return list;
}

/**
 * Which way a spray's width lies. Leaves are looked at from the ground, from the side: a share of the cards stand with their faces all but
 * level, each to a side of its own, the rest keep the face they are given. No card can turn to the eye (its leaves would stir with every
 * step), so this is what closes the crown: 24 % of the sky came through with cards as the light would lay them, 9 with these (8 turned).
 */
export function facing(dir,face,p,share) {
  const h=hash([p[0]*3.7,p[1]*3.7,p[2]*3.7]);
  if (hash([p[2],p[0],p[1]])<share) {const right=cross(dir,[Math.cos(h*6.283),.2,Math.sin(h*6.283)]);if (len(right)>.15) return norm(right);}
  const right=cross(dir,face);return len(right)<.2?null:norm(right);
}

/** How much of the light finds each end of a twig; worked out once. */
const lightOn=(s,shade)=>s.light ??=[shade.see(add(s.p,s.dir,s.l*.15)),shade.see(add(s.p,s.dir,s.l*.85))];
/** The twigs that are drawn: not the darkest, deep in the crown behind all others. Left out by chance as many would open half as many holes again. */
function outer(sprays,shade,hidden=.18) {
  const seen=s=>{const [a,b]=lightOn(s,shade);return a[0]+b[0];},least=sprays.map(seen).sort((a,b)=>a-b)[Math.floor(sprays.length*hidden)];
  return sprays.filter(s=>seen(s)>=least);
}

export function leaves(out,sprays,kind,shade,random,R) {
  const own=kind.make==='whorl'?.14:.42;
  const layer=LAYER['twig_'+kind.leaf],n=sprays.length,order=Array.from({length:n},(_,i)=>i);
  // The order in which they leave is spread evenly over the crown (a bush has its own: bushes.js gather).
  if (n && sprays[0].order!==undefined) sprays.forEach((s,i)=>{order[i]=s.order;});
  else for (let i=n-1;i>0;i--) {const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  // The few that make the leader of a conifer go last, or its top would come apart far off.
  const top=kind.make==='whorl'?Math.max(...sprays.map(s=>s.p[1]))*.8:Infinity;
  sprays.forEach((s,i)=>{
    if (s.p[1]>top) order[i]*=.3;
    const [near,tip]=lightOn(s,shade);
    s.seen=tip;
    put(out,s,{layer,rank:SPRAY_LAST+(1-SPRAY_LAST)*(order[i]+.5)/n,flex:.4+.4*random(),flags:FLAG.leaf|FLAG.square,near,tip,R,own});
  });
}
/** A card with its light: which way it is open, tempered by the way it faces (own: how much; needles face every way at once). */
function put(out,s,{layer,rank,flex,flags,near,tip,R,own=.42,tufts=0}) {
  const f=norm(cross(s.right,s.dir)),mid=[(near[1]+tip[1])/2,(near[2]+tip[2])/2,(near[3]+tip[3])/2],up=dot(f,add(mid,[0,1,0],.35))<0?-1:1,c=[];
  // A slim card shows the middle of its picture, not all of it squeezed: a leaf keeps its shape.
  const half=.49*Math.min(1,s.w/s.l),wide=Math.max(1,Math.round(tufts*s.w/s.l));
  for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
    const p=add(add(s.p,s.dir,s.l*v),s.right,(u-.5)*s.w),g=v?tip:near,open=norm(add([g[1],g[2]+.12,g[3]],[p[0]/R,0,p[2]/R],.12));
    const n=norm(add(add(open,f,up*own),s.right,(u-.5)*own*1.2));
    c.push({p,n,u:tufts>1?wide*(.01+.98*u):.5+(u*2-1)*half,v:Math.max(1,tufts)*(1-(v*.976+.012)),ao:light(g[0]),root:s.p});
  }
  out.put(c,{layer,rank,flex,hold:2+Math.max(0,s.low),flags});
}
export const light=v=>clamp(.1+1.12*v**.85,0,1);

/** The branches that a card each can stand for, far off: cut where a branch carries its share of the twigs. */
export function boughs(out,tree,kind,sprays,shade,random,{least=.8,over=.2,tuft=0}={}) {
  const {nodes,R}=tree,share=sprays.length/kind.far,own=nodes.map(()=>[]),load=new Float64Array(nodes.length);
  sprays.forEach((s,i)=>{own[s.at].push(i);load[s.at]++;});
  for (let i=nodes.length-1;i>0;i--) if (nodes[i].parent>=0) load[nodes[i].parent]+=load[i];
  // From the tips inward: a node whose branch has gathered a share gives it away as one card.
  const held=own.map(l=>l.slice()),clusters=[];
  for (let i=nodes.length-1;i>=0;i--) {
    const o=nodes[i];
    const q=nodes[o.parent],leaves=q && (q.hub || q.trunk) && !o.hub && !o.trunk;
    // One that has a third of a share by the time it meets the stem keeps to itself: a card should not stand for branches on both sides.
    if (held[i].length>=share || !q || o.hub || o.trunk || leaves && held[i].length>=share*.3) {if (held[i].length) clusters.push([i,held[i]]);} else {for (const s of held[i]) held[o.parent].push(s);}
  }
  const layer=LAYER['bough_'+kind.leaf],many=clusters.length;
  // Small leavings join the nearest full one.
  const full=clusters.filter(([,l])=>l.length>=share*.3);
  for (const [i,l] of clusters) if (l.length<share*.3 && full.length) {
    let best=full[0],d=Infinity;for (const f of full) {const e=len(sub(nodes[f[0]].p,nodes[i].p));if (e<d) {d=e;best=f;}}
    best[1].push(...l);
  }
  let k=0;
  for (const [,l] of full.length?full:clusters) {
    // Middle, the long way and the wide way of its twigs.
    let m=[0,0,0];for (const i of l) m=add(m,add(sprays[i].p,sprays[i].dir,sprays[i].l*.5),1/l.length);
    let axis=norm(add([m[0],0,m[2]],[0,1,0],.25*R));
    for (let it=0;it<5;it++) {let a=[0,0,0];for (const i of l) {const d=sub(add(sprays[i].p,sprays[i].dir,sprays[i].l*.5),m);a=add(a,d,dot(d,axis));}if (len(a)>1e-4) axis=norm(a);}
    if (dot(axis,[m[0],R*.3,m[2]])<0) axis=[-axis[0],-axis[1],-axis[2]];
    let right=perpendicular(axis,random()*6.28);
    for (let it=0;it<5;it++) {let a=[0,0,0];for (const i of l) {let d=sub(add(sprays[i].p,sprays[i].dir,sprays[i].l*.5),m);d=add(d,axis,-dot(d,axis));a=add(a,d,dot(d,right));}if (len(a)>1e-4) right=norm(a);}
    const third=norm(cross(axis,right)),reach=v=>{let a=Infinity,b=-Infinity;for (const i of l) for (const e of [0,1]) {const d=dot(sub(add(sprays[i].p,sprays[i].dir,sprays[i].l*e),m),v);a=Math.min(a,d);b=Math.max(b,d);}return [a,b];};
    const [a0,a1]=reach(axis),[b0,b1]=reach(right),[c0,c1]=reach(third),long=Math.max(least,a1-a0),low=Math.min(...l.map(i=>sprays[i].low));
    // Two that cross: from any side one of them faces the eye.
    const turn=.35+.5*random();
    for (const [way,half,mid] of [[norm(add([right[0]*Math.cos(turn),right[1]*Math.cos(turn),right[2]*Math.cos(turn)],third,Math.sin(turn))),Math.max(b1-b0,(c1-c0)*.8),(b0+b1)/2],
      [norm(add([-right[0]*Math.sin(turn),-right[1]*Math.sin(turn),-right[2]*Math.sin(turn)],third,Math.cos(turn))),Math.max(c1-c0,(b1-b0)*.8),(c0+c1)/2]]) {
      const p=add(add(m,axis,a0-long*.02),way,mid*.5),s={p,dir:axis,right:way,l:long*1.04,w:Math.max(long*.62,half*1.02),low:low+over};
      // (tuft: how long the pieces are that a bush is made of. Its card repeats the picture at that size: a few tufts with sky between, not one smooth slab.)
      const tufts=tuft && Math.min(3,Math.round(s.l/tuft));
      put(out,s,{tufts,layer,rank:0,flex:.4+.3*random(),flags:FLAG.leaf|FLAG.square|FLAG.bough,near:shade.see(add(p,axis,s.l*.2)),tip:shade.see(add(p,axis,s.l*.85)),R});
      // Which of them would go first, were there fewer: none do (kept in rank 0), but the season needs them told apart.
      out.list.at(-1).order=stratum(k++,.3);
    }
  }
  return many;
}

/** Branches followed from the ground along the thicker fork: each is one tapering length, as a list of its joints. */
export function chainsOf(nodes) {
  const kids=nodes.map(()=>[]),starts=[],chains=[];
  nodes.forEach((o,i)=>{if (o.parent>=0) kids[o.parent].push(i);else starts.push([i]);});
  while (starts.length) {
    const chain=starts.pop();
    for (;;) {
      const i=chain.at(-1),next=kids[i];
      if (!next.length) break;
      let best=next[0];
      for (const k of next) if (nodes[k].trunk && !nodes[best].trunk || nodes[k].r>nodes[best].r && !(nodes[best].trunk && !nodes[k].trunk)) best=k;
      for (const k of next) if (k!==best) starts.push([i,k]);
      chain.push(best);
    }
    chains.push(chain);
  }
  return chains;
}

/** Trunk, limbs and twigs. */
function wood(out,tree,kind,shade,random) {
  const {nodes,foot}=tree,layer=LAYER[kind.bark],tile=kind.tile,chains=chainsOf(nodes);
  const seen=new Map(),lit=i=>{let v=seen.get(i);if (v===undefined) seen.set(i,v=light(shade.see(nodes[i].p)[0]));return v;};
  for (const chain of chains) {
    const first=nodes[chain[0]],stem=first.parent<0;
    // Needles hide most of the side shoots that bear them.
    if (kind.make==='whorl' && nodes[chain[1] ?? chain[0]].order===3 && random()<.94) continue;
    // Joints that lie on a straight, evenly tapering line are left out.
    const pts=[{p:first.p,r:stem?first.r:Math.min(first.r*.92,nodes[chain[1]].r*1.5),i:chain[0],top:nodes[chain[1] ?? chain[0]].top}];
    let since=0;
    for (let k=1;k<chain.length;k++) {
      const o=nodes[chain[k]],a=pts.at(-1),end=k===chain.length-1;
      since+=len(sub(o.p,nodes[chain[k-1]].p));
      if (!end) {
        const n=nodes[chain[k+1]].p,bend=dot(norm(sub(o.p,a.p)),norm(sub(n,o.p)));
        if (bend>1-.0022*(1+Math.min(6,.05/o.r)) && since<Math.max(1.1,o.r*14) && Math.abs(o.r/a.r-1)<.34) continue;
      }
      pts.push({p:o.p,r:end?o.r*.45:o.r,i:chain[k],top:o.top,dead:o.dead});since=0;
    }
    if (pts.length<2) continue;
    const thick=pts[0].r;
    let split=pts.findIndex(q=>q.r<.042);
    if (split<0) split=pts.length;
    if (stem) split=Math.max(split,pts.length>3?pts.length-2:pts.length);
    let along=0;
    if (split>1) along=tube(out,pts.slice(0,Math.min(pts.length,split+1)),{sides:stem?(kind.stems>1?7:12):thick>.11?8:thick>.06?6:5,layer,tile,stem,seed:tree.seed,lit,foot});
    for (let k=Math.max(1,split);k<pts.length;k++) {
      if (split>1 && k===split) continue;
      along+=ribbon(out,pts[k-1],pts[k],{layer,tile,along,lit});
    }
  }
}

/** From this rank on nothing is drawn of a tree in leaf. */
export const WINTER=1.3;
const EVERGREEN=new Set(['liveoak','eucalyptus','pine','tallpine','ponderosa']);
/** The branches leaves hide, which only a bare tree shows. They grow as limbs do: each bends out of the way it started and up to the light, wavers,
 *  and forks on its way; at a fork the lesser arm has two thirds of the width. Last in the order, so that a tree in leaf never comes to them. */
function winterWood(out,tree,kind,shade) {
  const {nodes,foot,crown,reach,R}=tree,random=rng(tree.seed+977),layer=LAYER[kind.bark],size=kind.trunk/.25,thick=.021*Math.sqrt(size),room=QUADS-out.list.length;
  const from=nodes.filter(o=>o.parent>=0 && !o.trunk && !o.dead && !o.hub && o.r<.2*size && o.p[1]>foot*.9).map(o=>[o,random()]);
  let spent=0;
  const grow=(o,p,d,r,at,step,n,ao,way,rank,keep)=>{
    const joints=[],bow=perpendicular(d,random()*6.28),sway=random()*6.28;
    for (let i=0;i<n && spent<room;i++) {
      d=norm(add(add(add(add(d,[0,1,0],.05+.09*i),way,.05),bow,.24*Math.sin(sway+i*1.9)),jitter(random,.17)));
      const q=add(p,d,step*(1-.08*i)),t=(q[1]-foot)/crown;
      if (t>1.02 || Math.hypot(q[0],q[2])>reach(q[1],Math.atan2(q[2],q[0]))*1.04) break;
      const s=r*keep,c=[],w=perpendicular(d,.7);
      for (const [m,e,x,v] of [[-1,p,r,at],[1,p,r,at],[1,q,s,at+step],[-1,q,s,at+step]]) c.push({p:add(e,w,m*x),n:d,u:m<0?0:1,v:v/kind.tile,ao,root:e});
      out.put(c,{layer,rank,flex:.3,hold:2+Math.max(0,Math.min(p[1],q[1])),flags:FLAG.ribbon});spent++;
      p=q;r=s;at+=step;joints.push([q,d,s,at]);
    }
    return joints;
  };
  // Arms first, off the thicker limbs, each with three lesser ones; then shoots, each with one, for as long as there is room.
  const shoot=([o],arm,rank)=>{
    const along=norm(sub(o.p,nodes[o.parent].p)),way=norm([o.p[0],.35*(o.p[1]-foot-crown*.3),o.p[2]]),side=perpendicular(along,random()*6.28);
    const d=norm(add(add(add(along,side,.6+.35*random()),way,.55),[0,1,0],.15+kind.up*.6)),step=R*(arm?.125+.06*random():.085+.075*random()),ao=light(shade.see(add(o.p,d,.6))[0])*.95;
    const r=arm?Math.min(o.r*.8,thick*(1.6+.8*random())):Math.min(o.r*.9+.004,thick*(1.05+.7*random())),joints=grow(o,o.p,d,r,0,step,5,ao,way,rank,arm?.81:.78);
    for (let k=arm?0:Math.floor(random()*2);k<(arm?4:2);k+=arm?1:9) {
      const fork=joints[Math.min(k,joints.length-1)];
      if (!fork || k>=joints.length && k) break;
      const [p,e,w,at]=fork;grow(o,p,norm(add(e,perpendicular(e,random()*6.28),.75)),w*.68,at,step*.72,arm?4:3,ao,way,rank,.78);
    }
  };
  const arms=from.filter(([o])=>o.r>.028*Math.sqrt(size)).sort((a,b)=>a[1]-b[1]).slice(0,ARMS),taken=new Set(arms.map(a=>a[0])),rest=from.filter(([o])=>!taken.has(o) && o.r<.13*size).map(([o,v])=>[o,v*(o.r>.02?.45:1)]).sort((a,b)=>a[1]-b[1]);
  arms.forEach((a,k)=>shoot(a,true,WINTER+.2*(k+.5)/arms.length));
  const most=Math.min(110,rest.length);
  for (let k=0;k<most && spent<room;k++) shoot(rest[k],false,WINTER+.2+.4*(k+.5)/most);
}
const ARMS=36;

/** A length of thin branch as one quad: its middle line and its radius; the shader turns it to the eye. */
export function ribbon(out,a,b,{layer,tile,along,lit,fine=.0045}) {
  const d=sub(b.p,a.p),l=len(d),axis=norm(d),side=perpendicular(axis,.7),c=[],r1=Math.max(fine,a.r),r2=Math.max(fine*.78,b.r);
  for (const [s,q,r,v] of [[-1,a,r1,along],[1,a,r1,along],[1,b,r2,along+l],[-1,b,r2,along+l]]) c.push({p:add(q.p,side,s*r),n:axis,u:s<0?0:1,v:(v/tile)%8+(v>along?0:0),ao:lit(q.i)*.92,root:q.p});
  // The bark must not run backwards where the tile count wraps.
  const v0=(along/tile)%8;c[0].v=c[1].v=v0;c[2].v=c[3].v=v0+l/tile;
  const r=Math.max(a.r,b.r);
  out.put(c,{layer,rank:woodRank(r),flex:.1+.3*clamp(1-r/.05,0,1),hold:2+(b.top>=0?b.top:Math.max(0,b.p[1])),flags:FLAG.ribbon});
  return l;
}

/** A round length of bark. The stem's foot spreads into the ground and is not round: ridges run down into the roots. */
function tube(out,pts,{sides,layer,tile,stem,seed,lit,foot}) {
  let list=pts;
  if (stem) {
    const r=pts[1].r,at=y=>{let k=1;while (k<pts.length-1 && pts[k].p[1]<y) k++;const a=pts[k-1],b=pts[k],t=clamp((y-a.p[1])/(b.p[1]-a.p[1] || 1),0,1);return {p:lerp(a.p,b.p,t),r:a.r+(b.r-a.r)*t,i:a.i,top:b.top};};
    list=[[-.45,2.05,1],[0,1.66,1],[r*.5,1.34,.8],[r*1.3,1.14,.5],[r*3.2,1.03,.2]].map(([y,k,lobe])=>{const q=at(Math.max(0,y));return {...q,p:[q.p[0],y,q.p[2]],r:r*k,lobe};});
    const high=list.at(-1).p[1];
    for (const q of pts) if (q.p[1]>high+.2) list.push(q);
  }
  const around=Math.max(1,Math.round(Math.PI*2*list[0].r/(stem?1.6:1)/tile*1.3)),phase=seed%7,rows=[];
  let ref=Math.abs(norm(sub(list[1].p,list[0].p))[1])>.9?[1,0,0]:[0,1,0],along=0;
  list.forEach((q,k)=>{
    const lo=list[Math.max(0,k-1)],hi=list[Math.min(list.length-1,k+1)],t=norm(sub(hi.p,lo.p)),b=norm(cross(t,ref)),c=norm(cross(b,t)),slope=(lo.r-hi.r)/Math.max(.001,len(sub(hi.p,lo.p))),row=[];
    ref=c;
    if (k) along+=len(sub(q.p,list[k-1].p));
    const shaded=stem && q.p[1]<foot?.92:lit(q.i),ground=stem?.55+.45*smooth(-.05,.9,q.p[1]):1;
    for (let s=0;s<=sides;s++) {
      const a=s/sides*Math.PI*2,rib=(q.lobe?q.lobe*(.15*Math.cos(5*a+phase)+.07*Math.cos(3*a+phase*2)):0)+(stem?.045*Math.cos(2*a+phase+along*.5)+.03*Math.cos(3*a+along*.8):0),dir=add([b[0]*Math.cos(a),b[1]*Math.cos(a),b[2]*Math.cos(a)],c,Math.sin(a));
      row.push({p:add(q.p,dir,q.r*(1+rib)),n:norm(add(dir,t,slope)),u:s/sides*around,v:along/tile,ao:clamp(shaded*ground*(1+rib*1.6),0,1),root:q.p});
    }
    rows.push(row);
  });
  for (let k=1;k<rows.length;k++) {
    const r=Math.max(list[k-1].r,list[k].r),top=list[k].top>=0?list[k].top:Math.max(0,list[k].p[1]),v=Math.floor(rows[k-1][0].v);
    for (let s=0;s<sides;s++) out.put([rows[k-1][s],rows[k][s],rows[k][s+1],rows[k-1][s+1]].map(q=>({...q,v:q.v-v})),
      {layer,rank:stem?0:woodRank(r),flex:stem?clamp((list[k].p[1]/12)**2*.1,0,.12):.1,hold:stem?.75:2+top,flags:0});
  }
  if (stem) roots(out,list[1].r,{layer,tile,seed});
  return along;
}

/** Roots that run out of the flare, flatten and sink within a stride of the trunk. Seen only close by. */
function roots(out,r,{layer,tile,seed}) {
  const random=rng(seed+7),count=r>.13?5:0;
  for (let k=0;k<count;k++) {
    const a=(k+.25+.5*random())/count*Math.PI*2,l=r*(1+1.1*random()),turn=a+(random()-.5)*.6,w=r*(.16+.08*random()),end=r*.9+l,mid=(turn+a)/2,at=(b,d,y)=>[Math.cos(b)*d,y,Math.sin(b)*d];
    const pts=[[at(a,r*.42,r*.5),w*1.8],[at(a,r*.9,w*.32),w*1.2],[at(mid,r*.9+l*.45,-w*.25),w*.8],[at(turn,end,-w*1.1),w*.45]],rows=[];
    let ref=[0,1,0],along=0;
    pts.forEach(([p,q],i)=>{
      const lo=pts[Math.max(0,i-1)][0],hi=pts[Math.min(3,i+1)][0],t=norm(sub(hi,lo)),b=norm(cross(t,ref)),c=norm(cross(b,t)),row=[];
      ref=c;if (i) along+=len(sub(p,pts[i-1][0]));
      for (let s=0;s<=4;s++) {const g=s/4*Math.PI*2+.785,dir=add([b[0]*Math.cos(g),b[1]*Math.cos(g),b[2]*Math.cos(g)],c,Math.sin(g));row.push({p:add(p,dir,q),n:dir,u:s/4,v:along/tile,ao:.5+.1*i/3,root:p});}
      rows.push(row);
    });
    for (let i=1;i<4;i++) for (let s=0;s<4;s++) out.put([rows[i-1][s],rows[i][s],rows[i][s+1],rows[i-1][s+1]],{layer,rank:woodRank(w*.45),flex:0,hold:.75,flags:0});
  }
}

/** Largest reach of a model from its foot: impostor frames must hold all of it. */
export function extentOf(quads) {
  let r=0,h=0;
  for (const q of quads) for (const {p} of q.corners) {r=Math.max(r,Math.hypot(p[0],p[2]));h=Math.max(h,p[1]);}
  return {r,h};
}

// --- packed for the GPU: two texels of four 32-bit words a corner (glsl.js PULL reads them) ----------------------------------------------
export const WORDS=8;
/** Quads kept of every individual: one count for all, so one draw serves them. What is over (the first twigs to leave) is let go. */
export const QUADS=3840;
const u16=v=>Math.max(0,Math.min(65535,Math.round(v))),i8=v=>Math.round(clamp(v,-1,1)*127)+128;
const place=v=>u16((v+16)/48*65535);
export function pack(quads,most=QUADS) {
  if (quads.length>most) quads=quads.slice(0,most);
  const data=new Uint32Array(quads.length*4*WORDS),ranks=new Float32Array(quads.length);
  quads.forEach((q,i)=>{
    ranks[i]=q.rank;
    const salt=Math.floor((q.order ?? hash(q.corners[0].root))*255.99);
    q.corners.forEach((c,k)=>{
      const o=(i*4+k)*WORDS,[x,y,z]=c.p,[a,b,d]=c.root;
      data[o]=(place(x)|place(y)<<16)>>>0;data[o+1]=(place(z)|place(a)<<16)>>>0;data[o+2]=(place(b)|place(d)<<16)>>>0;
      data[o+3]=(u16(q.rank/2*65535)|u16(q.hold/40*65535)<<16)>>>0;
      data[o+4]=(i8(c.n[0])|i8(c.n[1])<<8|i8(c.n[2])<<16|Math.round(clamp(c.ao,0,1)*255)<<24)>>>0;
      data[o+5]=(u16((c.u+1)/34*65535)|u16((c.v+1)/34*65535)<<16)>>>0;
      data[o+6]=(q.layer|Math.round(clamp(q.flex,0,1)*255)<<8|q.flags<<16|salt<<24)>>>0;
    });
  });
  return {data,ranks,count:quads.length};
}
const hash=p=>{const v=Math.sin(p[0]*12.9898+p[1]*78.233+p[2]*37.719)*43758.5453;return v-Math.floor(v);};

/** The same tree as plain vertex arrays (shape.js arrays), for tools and tests that draw one alone: twigs, not the far branch cards nor what only a bare one shows. */
export function plainModel(model) {
  const quads=model.quads.filter(q=>!(q.flags&FLAG.bough) && q.rank<WINTER),n=quads.length*4,position=new Float32Array(n*3),normal=new Int8Array(n*3),uv=new Float32Array(n*2),root=new Float32Array(n*4),data=new Uint8Array(n*4),rank=new Float32Array(n),index=new Uint32Array(quads.length*6),ranks=new Float32Array(quads.length*2);
  quads.forEach((q,i)=>{
    q.corners.forEach((c,k)=>{
      const o=i*4+k,ribbon=q.flags&FLAG.ribbon,side=ribbon?norm(sub(c.p,c.root)):c.n;
      position.set(c.p,o*3);normal.set(side.map(v=>Math.round(clamp(v,-1,1)*127)),o*3);uv.set([c.u,c.v],o*2);root.set([...c.root,q.hold],o*4);
      data.set([q.layer+(q.flags&FLAG.square?128:0),Math.round(c.ao*255),Math.round(q.flex*255),q.flags&FLAG.leaf?255:0],o*4);rank[o]=q.rank;
    });
    const a=i*4;index.set([a,a+1,a+2,a,a+2,a+3],i*6);ranks[i*2]=ranks[i*2+1]=q.rank;
  });
  return {position,normal,uv,root,data,rank,ranks,index,triangles:quads.length*2};
}
