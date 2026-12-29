// Everything green below the crowns, grown as the trees are (model.js): shrubs, hedges, brush, garden plants and tall weeds. Stems come out of
// the ground, twigs leave them for where there is light, each ends in a card of its kind's own leaves; for the distance a card for each branch;
// flowers stand on the tips in their weeks. Several individuals of every kind, all in one table (grove.js). Pure, runs in the growing workers.
import {FORM_SIZE} from './species.js';
import {rng} from '../../core/rng.js';
import {FLOWER,LAYER} from './layers.js';
import {FLAG,Quads,Shade,SPRAY_LAST,boughs,chainsOf,facing,leaves,light,ribbon} from './model.js';
import {add,bezier,clamp,cross,dot,jitter,len,lerp,norm,perpendicular,smooth,stratum,sub} from './shape.js';

/** Quads kept of every bush: enough for the fullest of them. */
export const BUSH_QUADS=640;

/**
 * make: 'shell' (leaves fill an outline), 'canes' (leaves along stems that stand or bow), 'tuft' (blades from one foot), 'leaves' (whole leaves
 * or fronds from one foot), 'stalks' (flower stems over a few blades).
 * Outline: square (2 round, 6 a box), belly (height of the widest place, share), taper (how much narrower its foot is), lump and jut (how uneven;
 * how far single shoots stand out), leaves: each individual's own in place of `leaf`, holes, clip (shorn: twigs end at the outline), deep (depth of a hedge beside its length).
 * sprays, spray (metres), out (how far twigs point outward rather than along the outline), up, inner (share of them inside).
 * stems, arch (0 upright .. 1 bowed to the ground), low (where along a stem its leaves begin), side (length of side shoots), wood (stem
 * radius), twigs (share of the twigs drawn). leaf: textures of sprays.js; tint over them; far: branch cards of the thinned bush.
 * bloom: {as (FLOWER), n, size, wide, colours: two it lies between (linear, over near white), from, to: days after the leaves are half out,
 * at: 'tip' of the twigs or 'twig' (all along them), low: lowest place, share of the height}.
 */
const base={make:'shell',square:2.2,belly:.45,taper:.25,lump:.12,jut:.1,holes:0,clip:0,deep:1,sprays:230,spray:.3,wideness:1,out:.45,up:.25,inner:.2,face:.6,stems:7,wood:.012,twigs:.5,leaf:'box',
  bark:'barkSkin',arch:.3,low:.2,side:.3,lean:.5,sag:.2,far:13,variants:3,tile:.6,crook:.04};
const white=[1.2,1.2,1.12];
export const BUSHES={
  // Shorn.
  boxwood:{...base,square:2.3,belly:.48,taper:.12,lump:.05,jut:.02,clip:1,sprays:480,spray:.18,inner:.3,out:.36,face:.8,twigs:.03,far:12,tint:[.9,.98,.86]},
  yew:{...base,square:2.9,belly:.5,taper:.2,lump:.07,jut:.05,clip:.8,sprays:420,spray:.21,inner:.28,out:.4,face:.76,twigs:.04,leaf:'fir',tint:[.72,.82,.8]},
  holly:{...base,square:2.5,belly:.45,taper:.14,lump:.06,jut:.05,clip:.7,sprays:340,spray:.25,inner:.22,twigs:.06,leaf:'gloss',tint:[.72,.82,.74]},
  hedge:{...base,square:7,belly:.5,taper:.05,lump:.045,jut:.07,holes:.1,clip:.86,deep:.68,sprays:480,spray:.27,inner:.32,out:.36,face:.78,twigs:.08,far:16,wood:.014,tint:[.98,1,.9]},
  arborvitae:{...base,square:1.75,belly:.2,taper:.1,lump:.05,jut:.04,clip:.5,sprays:470,spray:.28,wideness:.85,inner:.24,out:.3,up:1.1,face:.75,stems:3,twigs:.03,leaf:'fir',wood:.02,far:14,tint:[1.12,1.14,.8]},
  // Left to grow.
  privet:{...base,square:2.1,belly:.5,taper:.3,lump:.17,jut:.16,sprays:270,spray:.34,twigs:.2,leaf:'box'},
  juniper:{...base,make:'canes',stems:16,arch:.52,low:.18,side:.26,sprays:380,spray:.27,wideness:.8,leaf:'spruce',wood:.012,up:.35,out:.6,twigs:.1,tint:[.98,1.08,1.1]},
  shrub:{...base,square:2,belly:.56,taper:.42,lump:.2,jut:.26,holes:.12,sprays:240,spray:.44,stems:9,leaf:'elm'},
  hydrangea:{...base,square:2.1,belly:.5,taper:.34,lump:.12,jut:.08,sprays:120,spray:.44,inner:.12,leaf:'broad',stems:12,wood:.007,bloom:{as:'ball',n:34,size:.22,wide:1,colours:[[.74,.74,.66],[.42,.4,.7]],from:52,to:290,low:.42}},
  azalea:{...base,square:2,belly:.46,taper:.3,lump:.15,jut:.08,sprays:240,spray:.32,twigs:.25,bloom:{as:'open',n:90,size:.17,wide:1,colours:[[.8,.16,.4],[1,.82,.88]],from:-8,to:18,low:.2}},
  rhododendron:{...base,square:2.1,belly:.5,taper:.34,lump:.2,jut:.1,sprays:190,spray:.44,inner:.14,leaf:'whorl',wood:.02,tint:[.82,.9,.8],bloom:{as:'ball',n:34,size:.25,wide:1,colours:[[.56,.24,.55],[.9,.62,.8]],from:18,to:44,low:.3}},
  lilac:{...base,square:2.2,belly:.64,taper:.6,lump:.17,jut:.18,holes:.08,sprays:230,spray:.46,leaf:'heart',stems:11,wood:.02,tint:[.92,1,.96],bloom:{as:'spike',n:34,size:.34,wide:.7,colours:[[.6,.42,.92],[.98,.84,1.15]],from:4,to:24,low:.5}},
  forsythia:{...base,make:'canes',stems:26,arch:.6,low:.12,side:.16,sprays:210,spray:.38,leaf:'elm',wood:.008,bloom:{as:'sprig',at:'twig',n:150,size:.42,wide:.5,colours:[[1.4,1.02,.06],[1.4,1.1,.1]],from:-32,to:0,low:0}},
  burningbush:{...base,square:2.1,belly:.6,taper:.46,lump:.12,jut:.14,sprays:290,spray:.36,leaf:'elm',stems:11,out:.6},
  barberry:{...base,make:'canes',stems:22,arch:.42,low:.1,side:.16,sprays:240,spray:.2,wood:.005,tint:[1.2,.4,.9]},
  spirea:{...base,make:'canes',stems:26,arch:.5,low:.1,side:.16,sprays:250,spray:.23,wood:.004,tint:[1.12,1.1,.72],bloom:{as:'umbel',n:46,size:.17,wide:1,colours:[white,[.9,.36,.56]],from:28,to:78,low:.4}},
  rose:{...base,make:'canes',stems:14,arch:.34,low:.16,side:.22,sprays:150,spray:.3,leaf:'ash',wood:.006,tint:[.82,.9,.8],bloom:{as:'open',n:34,size:.12,wide:1,colours:[[.62,.03,.06],[.85,.36,.42]],from:32,to:168,low:.35}},
  // Out of the ground every spring.
  bunchgrass:{...base,make:'tuft',cards:34,lean:.5,sag:.3,wide:.75,variants:3,tint:[.95,.98,.84]},
  reedgrass:{...base,make:'tuft',cards:46,lean:.34,sag:.34,wide:.62,tall:.72,variants:3,bloom:{as:'plume',n:26,size:.5,wide:.34,colours:[[.4,.31,.21],[.52,.42,.29]],from:88,to:318}},
  seedgrass:{...base,make:'tuft',cards:20,lean:.42,sag:.22,wide:.8,tall:.62,variants:3,bloom:{as:'plume',n:26,size:.21,wide:.34,colours:[[.4,.33,.2],[.52,.44,.28]],from:26,to:300}},
  liriope:{...base,make:'tuft',leaf:'straps',cards:20,lean:.7,sag:.55,wide:1,variants:2,tint:[.72,.84,.8],bloom:{as:'spike',n:8,size:.2,wide:.4,colours:[[.5,.36,.8],[.6,.44,.9]],from:100,to:150}},
  daylily:{...base,make:'tuft',leaf:'straps',cards:22,lean:.62,sag:.62,wide:.95,tall:.8,variants:2,tint:[1.05,1.08,.86],bloom:{as:'lily',n:6,size:.24,wide:1,colours:[[1.3,.78,.1],[1.15,.32,.07]],from:48,to:104}},
  hosta:{...base,make:'leaves',leaf:'hosta',count:44,blade:.29,wide:.86,stalk:.22,variants:2},
  fern:{...base,make:'leaves',leaf:'fern',count:19,blade:.82,wide:.86,stalk:0,variants:3},
  palmetto:{...base,make:'leaves',leaf:'fan',count:20,blade:.92,wide:1,stalk:.6,variants:3,tint:[.86,.96,.86]},
  flowers:{...base,square:2.1,belly:.42,taper:.1,lump:.12,sprays:80,spray:.2,inner:.1,stems:5,wood:.003,far:6,variants:2,tint:[1.05,1.08,.86],bloom:{as:'open',n:44,size:.1,wide:1,colours:[[.72,.07,.2],[.95,.86,.95]],from:22,to:172,low:.3}},
  daisies:{...base,make:'stalks',cards:9,stalks:17,leafy:3,leaf:'small',spray:.24,wide:.7,variants:2,bloom:{as:'ray',size:.16,wide:1,colours:[[.8,.47,.03],[.8,.76,.66]],from:42,to:156}},
  salvia:{...base,make:'stalks',cards:0,stalks:26,leafy:3,leaf:'sage',spray:.16,wide:.6,variants:2,tint:[.8,.95,.75],bloom:{as:'spike',size:.26,wide:.34,colours:[[.26,.17,.78],[.5,.32,.86]],from:28,to:150}},
  lace:{...base,make:'stalks',cards:8,stalks:17,leafy:2,leaf:'sage',spray:.18,wide:.8,variants:3,bloom:{as:'umbel',size:.12,wide:1.05,colours:[[.66,.67,.6],[.78,.78,.7]],from:52,to:134}},
  chicory:{...base,make:'stalks',cards:7,stalks:11,leafy:1,leaf:'small',spray:.12,wide:.6,variants:2,bloom:{as:'ray',size:.13,wide:1,colours:[[.36,.46,1.15],[.44,.56,1.2]],from:46,to:150}},
  goldenrod:{...base,make:'stalks',cards:4,stalks:20,leafy:6,leaf:'narrow',spray:.2,wide:.5,variants:3,bloom:{as:'plume',size:.27,wide:.8,colours:[[.72,.5,.06],[.62,.47,.09]],from:112,to:172}},
  // Wild.
  thicket:{...base,square:2,belly:.52,taper:.2,lump:.3,jut:.45,holes:.2,sprays:285,spray:.52,stems:16,leaf:'elm',wood:.013,far:16,out:.55},
  whips:{...base,make:'canes',stems:14,arch:.07,low:.22,side:.3,sprays:230,spray:.48,leaf:'ash',wood:.012,far:14},
  sapling:{...base,make:'canes',stems:3,arch:.06,low:.2,side:.75,sprays:210,spray:.56,leaf:'redmaple',wood:.022,far:12},
  bramble:{...base,make:'canes',stems:26,arch:.86,low:.1,side:.2,sprays:260,spray:.36,leaf:'ash',wood:.006,tint:[.92,.96,.86],bloom:{as:'open',n:34,size:.2,wide:1,colours:[white,white],from:20,to:46,low:.3}},
  sumac:{...base,make:'canes',stems:11,arch:.1,low:.62,side:.34,sprays:96,spray:.74,leaf:'sumac',wood:.018,far:12,bloom:{as:'spike',n:10,size:.3,wide:.5,colours:[[.42,.05,.05],[.36,.06,.05]],from:70,to:320,low:.7}},
  greenbrier:{...base,square:2,belly:.5,taper:.05,lump:.36,jut:.5,holes:.22,sprays:230,spray:.34,stems:18,leaf:'heart',wood:.004,twigs:.9},
  thornbrush:{...base,make:'canes',stems:15,arch:.4,low:.14,side:.5,sprays:300,spray:.4,leaf:'pinnate',wood:.017,crook:.085,far:16,tint:[.9,.98,1.12]},
  creosote:{...base,make:'canes',stems:22,arch:.28,low:.34,side:.24,sprays:240,spray:.26,leaf:'pinnate',wood:.007,crook:.08,tint:[.92,.95,.72]},
  sagebrush:{...base,make:'canes',stems:20,arch:.36,low:.3,side:.22,sprays:270,spray:.24,leaf:'sage',wood:.011,crook:.09,up:.7},
  // The face of a wood where it has the light: low limbs, shoots and saplings grown into one, in leaf from the ground up; vines over it.
  mantle:{...base,square:2.3,belly:.4,taper:.06,lump:.42,jut:.95,holes:.2,sprays:325,spray:1,inner:.2,out:.62,up:.34,stems:15,leaf:'birch',leaves:['birch','pinnate','birch'],wood:.03,twigs:.15,far:20,crook:.08},
  redshoots:{...base,square:2.1,belly:.46,taper:.16,lump:.28,jut:.8,holes:.12,sprays:320,spray:1.06,inner:.16,out:.6,up:.5,stems:9,leaf:'redmaple',wood:.035,twigs:.12,far:18,crook:.06,tint:[1.02,1.03,.92]},
  vine:{...base,square:2.5,belly:.34,taper:-.04,lump:.4,jut:.35,holes:.05,sprays:360,spray:.9,inner:.1,out:.34,up:-.55,face:.8,stems:12,leaf:'heart',wood:.02,twigs:.03,far:18,crook:.1,tint:[.84,.86,.68]},
  youngpine:{...base,square:1.35,belly:.16,taper:.1,lump:.2,jut:.5,holes:.06,sprays:330,spray:.62,inner:.24,out:.75,up:.55,face:.5,stems:1,leaf:'softpine',bark:'barkSkin',wood:.045,twigs:.2,far:16,tint:[1,1.06,1.02]},
  youngfir:{...base,square:1.25,belly:.12,taper:.08,lump:.13,jut:.3,holes:.04,sprays:340,spray:.56,inner:.26,out:.8,up:.12,face:.5,stems:1,leaf:'spruce',wood:.04,twigs:.2,far:16},
  cane:{...base,make:'canes',stems:28,arch:.14,low:.16,side:.24,sprays:280,spray:.56,leaf:'narrow',wood:.007,far:14,tint:[1.04,1.08,.8]},
};
export const BUSH_NAMES=Object.keys(BUSHES);
/** Garden plants, grasses and weeds: a third of a shrub's quads, drawn together apart from the shrubs. */
export const LOW=new Set(BUSH_NAMES.filter(n=>/tuft|leaves|stalks/.test(BUSHES[n].make) || n==='flowers'));
export const bushRoster=quality=>BUSH_NAMES.flatMap(form=>Array.from({length:quality==='high'?BUSHES[form].variants:2},(_,variant)=>({form,variant,bush:true})));

/** Against its sprays, how long a tuft on the far card of a bush is. */
const TUFT=1.2;
/** One individual: {quads (in order of leaving), foot}. */
export function growBush(form,variant=0) {
  const own=BUSHES[form],kind={...own,leaf:own.leaves?.[variant%own.leaves.length] ?? own.leaf},[H,R]=FORM_SIZE[form],seed=BUSH_NAMES.indexOf(form)*977+variant*131+5,random=rng(seed),out=new Quads();
  if (kind.make==='tuft' || kind.make==='leaves' || kind.make==='stalks') herb(out,kind,H,R,random);
  else {
    const nodes=[],sprays=kind.make==='shell'?shell(nodes,kind,H,R,random):canes(nodes,kind,H,R,random),tree={nodes,foot:0,H,R,seed};
    thicken(nodes,kind);
    gather(nodes,sprays,random);
    const shade=new Shade(H,R,Math.max(.09,R*.16),R*.7);
    for (const s of sprays) for (const e of kind.square>5?[-2*R,0,2*R]:[0]) shade.add(add(add(s.p,s.dir,s.l*.5),[e,0,0]),s.l*s.w*.5);
    twigs(out,nodes,kind,shade,random);
    leaves(out,sprays,kind,shade,random,R);
    boughs(out,tree,kind,sprays,shade,random,{least:R*.3,over:0,tuft:kind.spray*TUFT});
    flower(out,sprays,kind,shade,H,random);
  }
  out.list.sort((a,b)=>a.rank-b.rank);
  return {form,variant,quads:out.list,foot:0};
}

/** A smooth unevenness over directions, -1..1. */
function uneven(random,k) {
  const waves=Array.from({length:5},(_,i)=>({d:norm(jitter(random,1)),f:k*(1+i*.45),p:random()*6.28}));
  return d=>waves.reduce((s,w)=>s+Math.sin(dot(d,w.d)*w.f+w.p),0)/3;
}

/** Leaves on and under an outline, each joined to the nearest wood below it. */
function shell(nodes,kind,H,R,random) {
  const {square:p,belly,taper,clip,deep}=kind,bumps=uneven(random,3.1),gaps=uneven(random,5.2),box=p>5,list=[];
  const surface=d=>{
    const m=(Math.abs(d[0])**p+Math.abs(d[1])**p+Math.abs(d[2])**p)**(1/p),q=[d[0]/m,d[1]/m,d[2]/m],y=belly+q[1]*(q[1]>0?1-belly:belly),s=1-taper*(1-y)**1.6;
    // A hedge goes on into the next: only its top and its sides are uneven.
    const k=1+kind.lump*bumps(d);
    return [q[0]*R*s*(box?1.02:k),y*H*(q[1]>0?k:1),q[2]*R*deep*s*k];
  };
  const centre=[0,belly*H,0];
  for (let k=0;k<kind.stems;k++) {
    const a=k*2.39996+random(),r=Math.sqrt((k+.5)/kind.stems),d=norm([Math.cos(a)*r,.55+.7*random(),Math.sin(a)*r]),e=lerp(centre,surface(d),.62),foot=box?[(random()*2-1)*R*.85,0,(random()-.5)*.1]:[Math.cos(a)*.14*R*r,0,Math.sin(a)*.14*R*r];
    stem(nodes,bezier([foot[0],-.03,foot[2]],[lerp(foot,e,.3)[0],e[1]*.55,lerp(foot,e,.3)[2]],box?[foot[0]+(random()-.5)*.2,e[1],e[2]*.6]:e,4),kind,random,H);
  }
  const n=kind.sprays,inner=Math.round(n*kind.inner);
  for (let i=0;i<n;i++) {
    const deepIn=i<inner,m=deepIn?inner:n-inner,j=deepIn?i:i-inner,y=1-1.86*(j+.5)/m,s=Math.sqrt(Math.max(0,1-y*y)),a=j*2.39996+(deepIn?1:0);
    let d=norm(add([Math.cos(a)*s,y,Math.sin(a)*s],jitter(random,.12)));
    if (box) d=norm([d[0]*1.5,d[1]*1.2,d[2]]);
    const gap=gaps(d);
    if (!deepIn && gap>1-kind.holes*1.6 && d[1]<.8) continue;
    const S=surface(d),normal=norm([d[0]/R,d[1]/(H*.5),d[2]/(R*deep)].map((v,c)=>box?Math.sign(v)*Math.abs(d[c])**3:v)),l=kind.spray*(.78+.44*random())*(deepIn && clip?1.55:1);
    const depth=deepIn?(clip?.7+.16*random():.52+.24*random()):1-.1*random()*(1-clip*.6),shoot=kind.jut*random()**4*(1-clip*.4);
    let T=add(add(centre,sub(S,centre),depth),normal,deepIn?0:shoot);
    const across=perpendicular(normal,random()*6.28),dir=norm(add(add([normal[0]*kind.out*(deepIn && clip?.3:1),normal[1]*kind.out*(deepIn && clip?.3:1),normal[2]*kind.out*(deepIn && clip?.3:1)],across,.62*(1-kind.out*.4)),[0,kind.up+shoot*1.5,0]));
    let at=add(T,dir,-l*(clip?.62+.3*clip:.7));
    if (at[1]<.03) at=[at[0],.03+.05*random(),at[2]];
    list.push(sprayAt(at,dir,norm(add(normal,jitter(random,1),1-kind.face)),l,kind,random));
  }
  // The nearest to the foot are joined first: later ones may hang on them.
  list.sort((a,b)=>len(a.p)-len(b.p));
  for (const s of list) s.at=join(nodes,s.p,kind);
  return list;
}
function sprayAt(p,dir,face,l,kind,random) {
  const right=facing(dir,face,p,.5) ?? perpendicular(dir,random()*6.28);
  return {p,dir,right,l,w:l*kind.wideness,low:Math.max(0,Math.min(p[1],p[1]+dir[1]*l)),at:0};
}
/** Hangs a point on the wood: by the shortest way that does not run back down. */
function join(nodes,p) {
  let best=0,d=Infinity;
  nodes.forEach((o,i)=>{const e=len(sub(p,o.p))+(o.p[1]>p[1]?1.6*(o.p[1]-p[1]):0)+.12*o.way;if (e<d) {d=e;best=i;}});
  const o=nodes[best],l=len(sub(p,o.p));
  if (l<.02) return best;
  if (l>.22) {const m=add(lerp(o.p,p,.5),[0,-.09*l,0]);nodes.push({p:m,parent:best,way:o.way+l/2});nodes.push({p,parent:nodes.length-1,way:o.way+l});} else nodes.push({p,parent:best,way:o.way+l});
  return nodes.length-1;
}
/** A stem from the ground, a little crooked. */
function stem(nodes,pts,kind,random,H) {
  let parent=-1,way=0;const own=[];
  pts.forEach((q,k)=>{
    const p=k && k<pts.length?add(q,jitter(random,kind.crook*Math.min(1,H/1.8)*(1+k*.4))):q;
    if (k) way+=len(sub(p,nodes[parent].p));
    nodes.push({p,parent,way,cane:true});parent=nodes.length-1;own.push(parent);
  });
  return own;
}

/** Leaves along stems: upright whips, canes that bow over, brush that goes its own way. */
function canes(nodes,kind,H,R,random) {
  const list=[],lines=[],low=H<.8;
  for (let k=0;k<kind.stems;k++) {
    const a=k*2.39996+random()*.6,near=Math.sqrt((k+.6)/kind.stems),tall=H*(k%3===0?.88+.14*random():.5+.42*random())*(1-.22*near*kind.arch),reach=R*near*(.82+.3*random()),d=[Math.cos(a),0,Math.sin(a)],foot=.13*R*near;
    const tip=[d[0]*reach,tall*(1-kind.arch*(.35+.5*near)),d[2]*reach],mid=[d[0]*reach*(.16+.5*kind.arch),tall*(.62+.5*kind.arch),d[2]*reach*(.16+.5*kind.arch)];
    lines.push({own:stem(nodes,bezier([d[0]*foot,-.03,d[2]*foot],mid,tip,low?4:6),kind,random,H),k,l:tall+reach});
  }
  const total=lines.reduce((s,q)=>s+q.l,0);
  for (const {own,l} of lines) {
    const n=Math.max(3,Math.round(kind.sprays*l/total));
    for (let i=0;i<n;i++) {
      const end=i===0,t=end?1:kind.low+(1-kind.low)*((i-.5*random())/n)**.85,f=Math.min(own.length-1.001,t*(own.length-1)),j=Math.floor(f),A=nodes[own[j]].p,B=nodes[own[j+1]].p,p=lerp(A,B,f-j),along=norm(sub(B,A));
      const flat=perpendicular(along,i*2.39996+random()),o=norm([p[0],.15*R,p[2]]),aside=norm(add(add(flat,o,.35),[0,kind.up*.5,0])),off=end?0:kind.side*(1.15-.75*t)*random()**.7,at=add(p,aside,off),l2=kind.spray*(.74+.5*random());
      if (at[1]<.05) at[1]=.05+.06*random();
      const dir=norm(add(add([along[0]*.7,along[1]*.7,along[2]*.7],aside,end?0:.6+kind.out*.6),[0,kind.up*.4,0])),s=sprayAt(at,dir,norm(add(add(o,[0,.7,0]),jitter(random,1),1-kind.face)),l2,kind,random);
      const from=own[f-j>.5?j+1:j];
      if (off>.05) {nodes.push({p:at,parent:from,way:nodes[from].way+off});s.at=nodes.length-1;} else s.at=from;
      list.push(s);
    }
  }
  return list;
}

/** Wood as thick as what it bears. */
function thicken(nodes,kind) {
  const bears=new Float32Array(nodes.length).fill(1);let most=1;
  for (let i=nodes.length-1;i>=0;i--) {const o=nodes[i];if (o.parent>=0) bears[o.parent]+=bears[i];most=Math.max(most,bears[i]);}
  nodes.forEach((o,i)=>{o.bears=bears[i];o.r=Math.max(.0014,kind.wood*(bears[i]/most)**.5);o.top=-1;});
}

/** Leaves go in this order, by shares of them; the first go last, when the far cards have come (model.js BOUGH_IN). */
const STAYS=[.3,.5,.75,1],CORE=.55;
/**
 * No leaves in the air. Most of the twigs in a bush are too thin to be seen or are not drawn, so a shoot that stands out of it hung in the sky by
 * itself, more so once those between had gone with the distance. From the stems outward every spray (three balls along it, as small as a tall
 * plant's are drawn: materials.js vegShare) is drawn in as far as it takes to touch what stands already: first those that stay longest among themselves, then the rest, and none of these outstays the one it hangs on.
 */
export function gather(nodes,sprays,random) {
  const n=sprays.length,order=Array.from({length:n},(_,i)=>i),at=new Float64Array(n*9),size=sprays.map(s=>Math.min(s.l*.11,s.w*.2)),near=new Float64Array(n).fill(1e9),by=new Int32Array(n).fill(-1),way=new Float64Array(n*3);
  for (let i=n-1;i>0;i--) {const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  const lay=i=>{const {p,dir,l}=sprays[i];for (let k=0;k<9;k++) at[i*9+k]=p[k%3]+dir[k%3]*l*.8*(.26+.28*Math.floor(k/3));};
  for (let i=0;i<n;i++) lay(i);
  // Those that stand nowhere yet, or not touching: what is new at (x,y,z) may be nearer.
  const spread=()=>{const m=[0,0,0];let s=0;for (let k=0;k<n*9;k++) m[k%3]+=at[k]/n/3;for (let k=0;k<n*9;k+=3) s+=Math.hypot(at[k]-m[0],at[k+1]-m[1],at[k+2]-m[2]);return s;},wide=spread();
  let open=order.map((_,i)=>i);
  const reach=(x,y,z,r,j)=>{for (const i of open) if (near[i]>0) for (let o=i*9;o<i*9+9;o+=3) {
    const a=x-at[o],b=y-at[o+1],c=z-at[o+2],q=near[i]+r+size[i],d=a*a+b*b+c*c;
    if (d<q*q) {near[i]=Math.sqrt(d)-r-size[i];by[i]=j;way[i*3]=a;way[i*3+1]=b;way[i*3+2]=c;}
  }};
  for (const o of nodes) if (o.cane && o.parent>=0 && o.r>=.02) for (const t of [.33,.67,1]) reach(...lerp(nodes[o.parent].p,o.p,t),o.r,-1);
  for (const last of STAYS.map(k=>k*n)) for (;;) {
    let i=-1;
    for (const k of open) if (order[k]<last && (i<0 || near[k]<near[i])) {i=k;if (near[k]<=0) break;}
    if (i<0) break;
    const s=sprays[i],own=nodes[s.at],far=near[i];
    if (far>0 && far<1e9) {
      const w=[way[i*3],way[i*3+1],way[i*3+2]],p=add(s.p,w,far/len(w));
      if (own.p===s.p) own.p=p;
      s.low=Math.max(0,s.low+p[1]-s.p[1]);s.p=p;lay(i);
    }
    if (last>STAYS[0]*n && by[i]>=0) order[i]=Math.max(order[i],order[by[i]]);
    open=open.filter(k=>k!==i);
    for (let o=i*9;o<i*9+9;o+=3) reach(at[o],at[o+1],at[o+2],size[i],i);
  }
  // What the outline has lost its leaves give back.
  const more=Math.min(1.2,(wide/spread())**3);
  sprays.forEach((s,i)=>{s.order=order[i];s.l*=more;s.w*=more;});
}

function twigs(out,nodes,kind,shade,random) {
  const seen=new Map(),lit=i=>{let v=seen.get(i);if (v===undefined) seen.set(i,v=light(shade.see(nodes[i].p)[0]));return v;},layer=LAYER[kind.bark];
  for (const chain of chainsOf(nodes)) {
    const first=nodes[chain[0]],cane=nodes[chain[1] ?? chain[0]]?.cane;
    if (chain.length<2 || !cane && random()>kind.twigs) continue;
    let along=0;
    for (let k=1;k<chain.length;k++) {
      const a=nodes[chain[k-1]],b=nodes[chain[k]];
      along+=ribbon(out,{p:a.p,r:k===1 && first.parent>=0?Math.min(a.r,b.r*1.4):a.r,i:chain[k-1]},{p:b.p,r:k===chain.length-1?b.r*.6:b.r,i:chain[k],top:b.top},{layer,tile:kind.tile,along,lit,fine:.0016});
    }
  }
}

/** A quarter of a flower layer. foot: v at its foot, tip: at its tip. */
const quarter=as=>{const [layer,column,row]=FLOWER[as];return {layer:LAYER['herb_'+layer],u:[column*.5+.006,column*.5+.494],foot:1-row*.5-.004,tip:.5-row*.5+.006};};
/** A flower that turns to the eye about its own line, from `p` along `axis`. */
function bloomAt(out,b,p,axis,size,ao,rank,flex=.4) {
  const q=quarter(b.as),side=perpendicular(axis,0),half=size*b.wide/2,e=add(p,axis,size),c=[];
  for (const [s,at,v] of [[-1,p,q.foot],[1,p,q.foot],[1,e,q.tip],[-1,e,q.tip]]) c.push({p:add(at,side,s*half),n:axis,u:q.u[s<0?0:1],v,ao,root:at});
  out.put(c,{layer:q.layer,rank,flex,hold:1,flags:FLAG.leaf|FLAG.ribbon|FLAG.bloom});
}
function flower(out,sprays,kind,shade,H,random) {
  const b=kind.bloom;
  if (!b) return;
  const all=sprays.map(s=>({s,tip:add(s.p,s.dir,s.l*.86)})).filter(({tip})=>tip[1]>H*(b.low ?? .3)),seen=q=>shade.see(q)[0];
  // On the outside first: that is where the light is.
  // And on twigs that stay, if there are enough: a flower whose leaves have gone would hang there by itself.
  const stay=all.filter(q=>q.s.order<CORE*sprays.length),list=(stay.length>=b.n?stay:all).map(q=>({...q,sky:seen(q.tip)})).sort((p,q)=>q.sky+.25*random()-p.sky-.25*random()).slice(0,b.n);
  list.forEach(({s,tip,sky},i)=>{
    const o=norm([tip[0],H*.4,tip[2]]),size=b.size*(.78+.4*random());
    if (b.at==='twig') bloomAt(out,b,s.p,s.dir,size,light(sky),stratum(i,.2)*.8);
    else bloomAt(out,b,add(tip,o,-size*(b.as==='ball'?.62:.42)),norm(add(o,[0,b.as==='umbel' || b.as==='spike'?1.2:.35,0])),size,Math.max(.7,light(sky)),stratum(i,.2)*.8);
  });
}

/** Blades, fronds and flower stems from one foot. Their light is worked out from where they stand in the clump. */
function herb(out,kind,H,R,random) {
  const see=p=>{const h=clamp(p[1]/H,0,1),r=Math.hypot(p[0],p[2])/R;return {ao:clamp(.3+.72*smooth(0,.62,Math.max(h,r*.55)),0,1),n:norm([p[0]/R*.8,.75,p[2]/R*.8])};};
  /** A strip along pts, `right` its width's way, w(t) its width; u, v from the foot of its picture to the tip. */
  const strip=(pts,right,w,{layer,rank,flex=.5,u=[.012,.988],v=[1-.012,.012],flags=FLAG.leaf,root=pts[0]})=>{
    const rows=pts.map((p,k)=>{const t=k/(pts.length-1),{ao,n}=see(p),along=norm(sub(pts[Math.min(pts.length-1,k+1)],pts[Math.max(0,k-1)]));let face=cross(right,along);if (face[1]<0) face=face.map(q=>-q);
      return [-1,1].map(s=>({p:add(p,right,s*w(t)/2),n:norm(add(add(n,face,.55),right,s*.3)),u:u[s<0?0:1],v:v[0]+(v[1]-v[0])*t,ao,root}));});
    for (let k=1;k<rows.length;k++) out.put([rows[k-1][0],rows[k-1][1],rows[k][1],rows[k][0]],{layer,rank,flex:flex*k/(rows.length-1),hold:1,flags});
  };
  /** A green stem: the thick of a clump of straps, seen narrow. */
  const stalk=(a,b,r,rank,flags=0)=>{const axis=norm(sub(b,a)),side=perpendicular(axis,0),q=see(b);
    out.put([[-1,a],[1,a],[1,b],[-1,b]].map(([s,p])=>({p:add(p,side,s*r),n:axis,u:s<0?.49:.51,v:p===a?.965:.93,ao:see(p).ao*.5+q.ao*.5,root:p})),{layer:LAYER.herb_straps,rank,flex:.3,hold:1,flags:FLAG.leaf|FLAG.ribbon|flags});};
  const tall=H*(kind.tall ?? 1),b=kind.bloom;
  const blades=(n,height,layer)=>{
    for (let k=0;k<n;k++) {
      const a=k*2.39996+random()*.4,age=(k+.5)/n,o=R*.22*Math.sqrt(age)*random(),d=[Math.cos(a),0,Math.sin(a)],tilt=kind.lean*(.12+1.15*age)*(.8+.4*random()),l=height*(1.02-.2*age)*(.84+.3*random()),pts=[],up=norm([d[0]*tilt,1,d[2]*tilt]),steps=kind.sag>.4?3:2;
      for (let j=0;j<=steps;j++) {const t=j/steps;pts.push(add(add(add([d[0]*o,-.02,d[2]*o],up,l*t),d,l*(kind.sag ?? .2)*age*t*t*.7),[0,-1,0],l*(kind.sag ?? .2)*age*t*t));}
      const turn=(random()-.5)*1.3,right=norm([-d[2]*Math.cos(turn)+d[0]*Math.sin(turn),0,d[0]*Math.cos(turn)+d[2]*Math.sin(turn)]);
      strip(pts,right,()=>l*kind.wide*(.85+.3*age),{layer,rank:stratum(k,.29),flex:.5});
    }
  };
  if (kind.make==='tuft') {
    blades(kind.cards,tall,LAYER[kind.leaf==='straps'?'herb_straps':'herb_blades']);
    if (b) for (let k=0;k<b.n;k++) {
      const a=k*2.39996+.7,r=Math.sqrt((k+.5)/b.n),d=[Math.cos(a),0,Math.sin(a)],lean=(kind.lean+.1)*r*.75,top=H*(.98-.16*r)*(.86+.2*random()),axis=norm([d[0]*lean,1,d[2]*lean]),size=b.size*(.8+.35*random()),e=add([d[0]*.05*R,0,d[2]*.05*R],axis,Math.max(.05,top-size)),rank=stratum(k,.2)*.7;
      stalk([d[0]*.05*R,0,d[2]*.05*R],e,.0022+.002*(kind.leaf==='straps'),rank,FLAG.bloom);
      bloomAt(out,b,add(e,axis,-.01),norm(add(axis,d,.25*r)),size,.95,rank);
    }
  } else if (kind.make==='leaves') {
    const layer=LAYER[kind.leaf==='fan'?'fan':'herb_'+kind.leaf],n=kind.count;
    for (let k=0;k<n;k++) {
      const age=(k+.5)/n,a=k*2.39996+random()*.3,d=[Math.cos(a),0,Math.sin(a)],l=kind.blade*(1.02-.25*(1-age))*(.82+.34*random()),right=norm([-d[2],(random()-.5)*.5,d[0]]),rank=stratum(k,.37);
      if (kind.leaf==='fern') {
        const rise=1.32-.72*age,pts=[];
        for (let j=0;j<=4;j++) {const t=j/4,e=rise-1.25*t*t*(.6+.5*age);pts.push(j?add(pts[j-1],[d[0]*Math.cos(e),Math.sin(e),d[2]*Math.cos(e)],l/4):[d[0]*.04,-.01,d[2]*.04]);}
        strip(pts,right,()=>l*.82*kind.wide,{layer,rank,flex:.6});
        continue;
      }
      // A stalk, and the leaf at its end bowing over.
      const rise=1.42-1.02*age+(random()-.5)*.24,s=kind.stalk*(.75+.5*random())*(kind.leaf==='fan'?1.1-.45*age:.55+.75*age),foot=[d[0]*.03,0,d[2]*.03],e=add(foot,[d[0]*Math.cos(rise),Math.sin(rise),d[2]*Math.cos(rise)],s);
      stalk(foot,e,kind.leaf==='fan'?.008:.004,Math.min(.99,rank+.02));
      const pts=[];let q=rise-.25;
      for (let j=0;j<=2;j++) {pts.push(j?add(pts[j-1],[d[0]*Math.cos(q),Math.sin(q),d[2]*Math.cos(q)],l/2):e);q-=j?.7:.35+.4*random();}
      strip(pts,right,()=>l*kind.wide,{layer,rank,root:e,flex:.35});
    }
  } else {
    if (kind.cards) blades(kind.cards,H*.42,LAYER.herb_blades);
    const layer=LAYER['twig_'+kind.leaf];
    for (let k=0;k<kind.stalks;k++) {
      const a=k*2.39996,r=Math.sqrt((k+.5)/kind.stalks),d=[Math.cos(a),0,Math.sin(a)],top=H*(1-.2*r)*(.74+.3*random()),size=b.size*(.75+.45*random()),lean=.35*r+.1*random(),foot=[d[0]*R*.2*r,0,d[2]*R*.2*r],e=add(foot,[d[0]*R*.75*r,Math.max(.05,top-size*.7),d[2]*R*.75*r]),mid=add(lerp(foot,e,.5),d,-.12*R*r),rank=stratum(k,.2)*.75,axis=norm(add([d[0]*lean,1,d[2]*lean],jitter(random,.12)));
      stalk(foot,mid,.003,rank);stalk(mid,e,.0025,rank);
      for (let j=0;j<kind.leafy;j++) {
        const t=.08+.8*(j+random())/kind.leafy*(kind.leafy>4?1:.75),p=t<.5?lerp(foot,mid,t*2):lerp(mid,e,t*2-1),g=j*2.4+a+random(),out2=norm([Math.cos(g),.75,Math.sin(g)]),l=kind.spray*(.7+.5*random())*(1.2-.5*t);
        strip([p,add(p,out2,l)],perpendicular(out2,0),()=>l,{layer,rank:Math.min(.98,SPRAY_LAST+.8*stratum(k*kind.leafy+j)),flex:.4,flags:FLAG.leaf|FLAG.square});
      }
      bloomAt(out,b,add(e,axis,-.02),axis,size,.95,rank);
    }
  }
}
