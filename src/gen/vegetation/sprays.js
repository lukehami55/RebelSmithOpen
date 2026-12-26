// The leaves of the grown trees, modelled and photographed at startup: real outlines with a fold, a curl, veins and a pale underside, on
// petioles, on twigs that fork as the kind's do. Of each a twig (a card near by) and a whole branch of such twigs (a card further off), each
// also bare. Pixels go to textures.js, which makes the arrays every plant shares. Cards grow from the middle of their foot; row 0 is the tip.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {FLOWER,HERBS,LEAVES} from './layers.js';
import {add,cross,norm} from './shape.js';
import {look} from '../../core/look.js';

const TAU=Math.PI*2;
const NEW=['box','whorl','broad','sumac','sage'];
// Half outlines: [along the midrib, out from it], in leaf lengths, foot to tip.
const OUTLINE={
  sugar:[[0,0],[-.06,.09],[-.03,.22],[.05,.42],[.15,.35],[.22,.42],[.34,.5],[.47,.64],[.5,.47],[.46,.3],[.47,.17],[.6,.2],[.71,.3],[.76,.15],[.88,.08],[1,0]],
  red:[[0,0],[-.05,.08],[0,.24],[.1,.33],[.27,.37],[.43,.48],[.49,.38],[.49,.23],[.62,.23],[.73,.22],[.86,.09],[1,0]],
  silver:[[0,0],[-.04,.07],[.02,.2],[.1,.37],[.2,.29],[.27,.2],[.42,.4],[.58,.57],[.56,.36],[.45,.11],[.58,.1],[.73,.27],[.77,.12],[.9,.06],[1,0]],
  white:[[0,0],[.1,.04],[.18,.14],[.25,.15],[.28,.07],[.35,.08],[.43,.25],[.52,.26],[.54,.1],[.62,.1],[.69,.28],[.79,.26],[.81,.13],[.88,.14],[.96,.1],[1,0]],
  pointed:[[0,0],[.12,.05],[.2,.21],[.24,.17],[.27,.07],[.37,.07],[.42,.34],[.5,.27],[.5,.09],[.59,.09],[.68,.33],[.74,.22],[.75,.09],[.84,.09],[.9,.17],[.92,.06],[1,0]],
  oval:[[0,0],[.08,.13],[.25,.25],[.45,.28],[.66,.22],[.85,.1],[1,0]],
  leaflet:[[0,0],[.1,.1],[.3,.18],[.5,.19],[.75,.12],[1,0]],
  heart:[[0,0],[-.08,.12],[-.05,.3],[.1,.43],[.3,.43],[.54,.31],[.8,.1],[1,0]],
  small:[[0,0],[.12,.1],[.35,.19],[.6,.19],[.85,.1],[1,0]],
  plane:[[0,0],[-.06,.1],[-.03,.3],[.08,.52],[.2,.44],[.35,.62],[.46,.5],[.5,.29],[.66,.34],[.79,.17],[1,0]],
  star:[[0,0],[-.05,.14],[-.1,.42],[.05,.25],[.17,.2],[.33,.44],[.51,.66],[.48,.38],[.43,.15],[.61,.17],[.8,.1],[1,0]],
  birch:[[0,0],[.04,.18],[.15,.34],[.29,.34],[.54,.2],[.8,.07],[1,0]],
  narrow:[[0,0],[.12,.045],[.35,.085],[.65,.065],[1,0]],
  broad:[[0,0],[.05,.15],[.2,.32],[.42,.36],[.65,.27],[.86,.11],[1,0]],
  lance:[[0,0],[.15,.09],[.42,.16],[.7,.14],[.9,.06],[1,0]],
  wedge:[[0,0],[.3,.05],[.7,.11],[.92,.12],[1,0]],
  hosta:[[0,0],[-.04,.14],[.05,.34],[.25,.42],[.5,.36],[.76,.19],[1,0]],
  petal:[[0,0],[.2,.12],[.55,.3],[.85,.24],[1,0]],
  ray:[[0,0],[.3,.08],[.75,.1],[.95,.06],[1,0]],
};
/**
 * colour, under: sRGB of the two sides; leaf: length in metres on a card `span` metres square; shoots along the twig, how they stand
 * (degrees), nodes along each; pair: leaves stand opposite; tips: how many crowd the end; stalk: petiole; flat: how far faces stray from
 * the card's; fronds: leaflets (pairs) of a compound leaf; needles: a conifer's; reach: how much of a shoot a brush of them covers;
 * thick: its twigs beside a tree's.
 */
const base={span:.86,leaf:.1,shoots:8,angle:52,nodes:5,pair:false,tips:4,stalk:.35,stray:.8,fold:.4,curl:.18,wood:[104,92,78],vein:.3};
export const KIND={
  maple:{...base,fold:.6,shoots:14,span:1.1,shape:'sugar',leaf:.112,pair:true,nodes:5,stray:1.1,tips:3,colour:[84,108,50],under:[128,146,98]},
  redmaple:{...base,fold:.6,shoots:14,span:1.06,shape:'red',leaf:.088,pair:true,nodes:8,stray:1.2,tips:3,colour:[88,110,56],under:[146,160,130],wood:[116,86,76]},
  silver:{...base,fold:.55,shoots:13,span:1.15,shape:'silver',leaf:.11,pair:true,nodes:6,tips:3,colour:[92,114,62],under:[172,184,164],stray:1.2,stalk:.6},
  oak:{...base,stray:1.1,fold:.55,shoots:14,span:1.1,shape:'white',leaf:.14,nodes:7,tips:4,stalk:.08,colour:[80,102,54],under:[130,146,112]},
  redoak:{...base,stray:1.1,fold:.55,shoots:14,span:1.1,shape:'pointed',leaf:.155,nodes:6,tips:4,stalk:.25,colour:[78,100,48],under:[118,136,88]},
  elm:{...base,span:1.05,shape:'oval',leaf:.105,shoots:16,angle:42,nodes:11,tips:2,stalk:.08,stray:.7,colour:[82,106,52],under:[118,138,90]},
  ash:{...base,span:1.15,shape:'leaflet',leaf:.1,shoots:12,pair:true,nodes:4,tips:1,stalk:.2,fronds:3,colour:[88,112,54],under:[128,148,100]},
  heart:{...base,stray:1.1,fold:.55,span:1,shape:'heart',leaf:.105,shoots:13,nodes:9,tips:2,stalk:.5,colour:[82,108,50],under:[126,146,98]},
  locust:{...base,shape:'small',leaf:.028,shoots:9,nodes:4,tips:3,stalk:.05,fronds:10,stray:.4,colour:[112,136,62],under:[136,156,92],vein:0},
  gloss:{...base,span:1,shape:'oval',leaf:.07,shoots:16,nodes:17,tips:4,stalk:.4,curl:.32,stray:1,colour:[76,102,46],under:[118,138,92]},
  small:{...base,span:1.05,shape:'small',leaf:.078,shoots:20,nodes:14,tips:5,stalk:.08,curl:.25,colour:[80,100,54],under:[138,148,116]},
  plane:{...base,span:1.3,shape:'plane',leaf:.16,shoots:11,nodes:5,tips:3,stalk:.35,stray:1.1,colour:[96,118,60],under:[142,156,114]},
  star:{...base,span:1.05,shape:'star',leaf:.12,shoots:12,nodes:5,tips:4,stalk:.7,stray:1.1,colour:[86,112,50],under:[122,144,92]},
  birch:{...base,span:1,shape:'birch',leaf:.065,shoots:17,angle:42,nodes:17,tips:2,stalk:.5,stray:1,colour:[94,118,56],under:[132,152,98],wood:[92,70,58]},
  narrow:{...base,span:1.1,shape:'narrow',leaf:.2,shoots:10,angle:36,nodes:8,tips:4,stalk:.12,stray:.9,colour:[98,116,80],under:[104,120,86],vein:.12},
  pinnate:{...base,span:.7,shape:'small',leaf:.022,shoots:9,nodes:5,tips:2,stalk:.04,fronds:9,stray:.5,colour:[106,126,70],under:[126,144,92],vein:0},
  // Bushes: box, privet, azalea by its size; rhododendron and its like, leaves in whorls; hydrangea; sumac; sagebrush.
  box:{...base,span:.3,shape:'small',leaf:.024,shoots:12,angle:42,pair:true,nodes:8,tips:3,stalk:.05,stray:.7,curl:.12,thick:.4,colour:[74,98,46],under:[116,134,84],vein:.12,wood:[112,98,76]},
  whorl:{...base,span:.52,shape:'lance',leaf:.125,shoots:7,angle:46,nodes:1,tips:9,stalk:.14,stray:.75,curl:.3,thick:.9,colour:[66,90,44],under:[118,130,88],vein:.35},
  broad:{...base,span:.52,shape:'broad',leaf:.13,shoots:6,angle:50,pair:true,nodes:2,tips:3,stalk:.2,stray:.7,curl:.25,thick:.8,colour:[92,120,58],under:[132,150,104],vein:.4,wood:[132,112,84]},
  sumac:{...base,span:.8,shape:'lance',leaf:.075,shoots:4,angle:52,nodes:1,tips:3,stalk:.1,fronds:9,stray:.4,curl:.2,colour:[84,112,50],under:[128,148,104],wood:[112,88,68]},
  sage:{...base,span:.36,shape:'wedge',leaf:.034,shoots:14,angle:26,nodes:8,tips:5,stalk:.02,stray:.8,thick:.5,colour:[136,146,124],under:[142,150,130],vein:0,wood:[122,110,92]},
  longpine:{...base,span:.95,needles:'brush',shoots:18,angle:52,length:.15,reach:.36,colour:[78,92,58],under:[88,102,68],wood:[128,96,66]},
  softpine:{...base,span:.74,needles:'brush',shoots:13,angle:54,length:.09,reach:.45,colour:[76,94,62],under:[100,120,86],wood:[112,96,80]},
  spruce:{...base,span:.7,needles:'round',shoots:13,angle:58,length:.017,colour:[68,86,58],under:[74,98,72],wood:[116,86,62]},
  fir:{...base,span:.9,needles:'flat',shoots:15,angle:60,length:.022,colour:[68,87,50],under:[96,114,88],wood:[104,82,60]},
  juniper:{...base,span:.56,needles:'scale',shoots:16,angle:34,length:.012,colour:[74,96,58],under:[84,106,68],wood:[110,82,62]},
};

/** Each kind keeps the twig it has: new ones are added at the end. */
const SEEDS=[...LEAVES.filter(l=>!NEW.includes(l)),...NEW];

/** A branch card is this many twigs long. */
const BOUGH=2.7;

class Mesh {
  constructor() {this.p=[];this.n=[];this.a=[];this.i=[];}
  /** kind: 1 leaf, 0 wood, -1 wood that shows only when the leaves are down. */
  vertex(p,n,t,w,hue,kind) {this.p.push(...p);this.n.push(...n);this.a.push(t,w,hue,kind);return this.p.length/3-1;}
  stick(a,b,ra,rb,kind=0) {
    const d=norm([b[0]-a[0],b[1]-a[1],0]),s=[-d[1],d[0],0],n=kind;
    const q=[[a,ra,-1],[a,ra,1],[b,rb,1],[b,rb,-1]].map(([p,r,k])=>this.vertex(add(p,s,k*r),norm([s[0]*k*.8,s[1]*k*.8,1]),0,k,0,n));
    this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);
  }
  /** A leaf from p along d, its face to n. */
  leaf(shape,p,d,n,L,hue,{fold,curl}) {
    const pts=OUTLINE[shape],side=norm(cross(d,n)),at=(t,w)=>add(add(add(p,d,t*L),side,w*L),n,(Math.abs(w)*fold-curl*t*t)*L),wide=Math.max(...pts.map(q=>q[1]));
    for (const s of [-1,1]) {
      const m=norm(add(add([...n],side,-s*fold),d,curl)),rib=[],rim=[];
      for (const [t,w] of pts) {const c=Math.max(0,Math.min(1,t));rib.push(this.vertex(at(c,0),m,c,0,hue,1));rim.push(this.vertex(at(t,s*w),m,t,s*w/wide,hue,1));}
      for (let k=1;k<pts.length;k++) this.i.push(rib[k-1],rim[k-1],rim[k],rib[k-1],rim[k],rib[k]);
    }
  }
  needle(p,d,L,w,hue,n) {
    const s=norm(cross(d,[0,0,1])),e=add(p,d,L),q=[[p,-.5],[p,.5],[e,.35],[e,-.35]].map(([c,k],i)=>this.vertex(add(c,s,k*w),n,i>1?1:0,k*2,hue,1));
    this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);
  }
}
const turn=(d,a)=>[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a),d[2]];

/** Wood that falls with the leaves. */
const STALK=.25;
/** What winter shows of a shoot: twigs left and right of it that fork twice more, all sweeping toward its tip, down to the thickness of a
 *  straw, as many on a card with many shoots as on one with few. Seen across a street they are what a bare crown is made of: fine lines in a haze round the clear limbs. Drawn from
 *  their own dice: how winter looks never moves a leaf. */
function winter(m,k,at,l,main) {
  const S=k.span,random=rng(Math.round(l*1e6)),thin=Math.sqrt(k.thick ?? 1),full=Math.min(1,8/k.shoots),n=Math.max(main?4:2,Math.round(Math.min(main?9:8,l/S*19)*(main?1:full))),inside=p=>Math.abs(p[0])<S*.47 && p[1]>S*.01 && p[1]<S*.965;
  /** A twig in three bends; shorter where the card ends. -> its joints */
  const grow=(p,d,side,length,r)=>{
    const line=[p];
    for (let i=0;i<3;i++) {const e=turn(d,-side*.13*i+(random()-.5)*.24),q=add(line[i],e,length/3);if (!inside(q)) break;m.stick(line[i],q,r*(1-i*.16),r*(1-i*.16-.16),-1);line.push(q);}
    return line;
  };
  for (let q=0;q<n;q++) {
    const t=.06+.92*(q+random()*.7)/n,{p,d}=at(t),side=q%2?1:-1,length=l*(.62-.36*t)*(.62+.7*random())*(main?.8:1),line=grow(p,turn(d,side*(.5+.38*random())),side,length*1.12,.0029*thin);
    for (let i=1;i<line.length;i++) for (const s of [-1,1]) {
      if (random()<.18) continue;
      const a=line[i-1],b=line[i],e=norm([b[0]-a[0],b[1]-a[1],0]),fine=grow(add(a,e,length/3*random()),turn(e,s*(.45+.4*random())),s,length*(.52-.11*i)*(.6+.7*random()),.00155*thin);
      if (fine.length>2 && random()<.7) grow(fine[1],turn(e,-s*(.2+.3*random())),-s,length*.19,.001*thin);
    }
  }
}

/**
 * ?look=crowns: the end of a real bare branch, a line that forks, and not all that could have borne a leaf. The winter above hides a seventh of its
 * card, and fourteen hundred cards of it are balls of fuzz with nothing between them and the limbs; this hides a fourteenth (some twelve metres of twig
 * on a square metre), each fork about .6 as thick, all bent toward the light. Its own kind (BARE), so that no leafy shoot shows with it.
 */
const BARE=-2;
export function bareTwig(m,k,random) {
  const S=k.span,thick=Math.sqrt(k.thick ?? 1),J=v=>(random()-.5)*2*v,inside=p=>Math.abs(p[0])<S*.47 && p[1]>=0 && p[1]<S*.965;
  const grow=(p,d,l,a,b,n,bend,stray)=>{
    const line=[p];
    for (let i=0;i<n;i++) {d=turn(d,bend/n+J(stray));const q=add(line[i],d,l/n);if (!inside(q)) break;m.stick(line[i],q,(a+(b-a)*i/n)*thick,(a+(b-a)*(i+1)/n)*thick,BARE);line.push(q);}
    return line;
  };
  const on=(line,t)=>{const f=Math.min(line.length-1.001,t*(line.length-1)),i=Math.floor(f),a=line[i],b=line[i+1],u=f-i;return {p:[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,0],d:norm([b[0]-a[0],b[1]-a[1],0])};};
  const main=grow([0,0,0],[0,1,0],S*.95,.0105,.0028,7,J(.3),.12);
  for (let i=0;i<9;i++) {
    const t=.1+.85*(i+.8*random())/9,s=i%2?1:-1,{p,d}=on(main,t),l=S*(.56-.34*t)*(.6+.6*random()),a=s*(.55+.4*random()),line=grow(p,turn(d,a),l,.0058,.0026,4,-a*.55,.22);
    if (line.length<2) continue;
    const n=Math.max(1,Math.round(2.6*l/S/.4));
    for (let q=0;q<n;q++) {
      const u=.2+.75*(q+.7*random())/n,e=q%2?1:-1,at=on(line,u),b=e*(.45+.45*random()),fine=grow(at.p,turn(at.d,b),l*(.55-.25*u)*(.6+.8*random()),.0025,.0016,3,-b*.5,.22);
      if (fine.length>2 && random()<.55) {const f=on(fine,.3+.4*random());grow(f.p,turn(f.d,-e*(.4+.4*random())),l*.2,.0016,.0012,2,0,.2);}
    }
  }
}

/** One twig of a kind in metres: from (0,0,0) up the card's middle, z toward whoever looks. */
export function twig(k,random,bare=look.has('crowns')) {
  const m=new Mesh(),S=k.span,spine=[],J=v=>(random()-.5)*2*v;
  for (let i=0;i<=8;i++) spine.push([Math.sin(i*.9+k.span*7)*.012*S,i/8*S*(k.needles?.8:.76),.06*S*Math.sin(i/8*2.2)]);
  const on=t=>{const f=Math.min(7.999,t*8),i=Math.floor(f),a=spine[i],b=spine[i+1],u=f-i;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];};
  const thick=k.thick ?? 1;
  for (let i=1;i<9;i++) m.stick(spine[i-1],spine[i],.0052*thick*(1-i*.08),.0052*thick*(1-i*.08-.08));
  if (!k.needles) for (let i=1;i<6;i++) m.stick(spine[i-1],spine[i],.0074*thick*(1-i*.08),.0074*thick*(1-i*.08-.08),-1);
  const shoots=[];
  for (let i=0;i<k.shoots;i++) {
    const t=.1+.86*(i+.3*random())/k.shoots,side=i%2?1:-1,a=side*(k.angle*(1.1-.35*t)+J(9))*Math.PI/180;
    let l=S*(.56-.3*t)*(k.needles?.35+1.05*random():.8+.35*random())*(t<.2?.85:1);
    let d=norm([-Math.sin(a),Math.cos(a),J(.3)]),p=on(t);
    const line=[p],n=4;
    for (let q=0;q<n;q++) {d=norm(add(turn(d,-a*.07+J(.07)),[0,0,-.04]));p=add(p,d,l/n);line.push(p);}
    shoots.push({line,l,side});
  }
  shoots.push({line:[4,5,6,7,8].map(i=>spine[i]),l:S*.38,side:1,main:true});
  for (const {line,l,main} of shoots) {
    if (!main) for (let q=1;q<5;q++) m.stick(line[q-1],line[q],.0030*thick*(1-q*.13),.0030*thick*(1-q*.13-.13));
    const at=t=>{const f=Math.min(3.999,t*4),i=Math.floor(f),u=f-i,a=line[i],b=line[i+1];return {p:[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],d:norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]])};};
    if (!k.needles) {
      // Bare, what bears them stands clear of them.
      for (let q=1;q<line.length;q++) {const r=main?.0044:.0046*(1-q*.13);m.stick(line[q-1],line[q],r*thick,r*thick*.88,-1);}
      winter(m,k,at,l,main);
    }
    if (k.needles) {needles(m,k,at,l,random,main);continue;}
    const blade=(p,d,size=1)=>{
      const n=norm([J(k.stray),J(k.stray),1]),hue=random(),L=k.leaf*size*(.72+.45*random()),stalk=L*k.stalk*(.7+.6*random()),flat=norm(add(d,n,-(d[0]*n[0]+d[1]*n[1]+d[2]*n[2]))),q=add(p,flat,stalk);
      if (k.stalk>.1) m.stick(p,q,.0011*thick,.0009*thick,STALK);
      const how={fold:k.fold*(.4+.9*random()),curl:k.curl*(.4+1.2*random())};
      if (!k.fronds) {m.leaf(k.shape,q,flat,n,L,hue,how);return;}
      // A compound leaf: leaflets in pairs along one stalk, one at its end.
      const gap=L*(k.fronds>5?.42:.62),out=turn(flat,0),long=gap*(k.fronds+.5);let c=q;const bend=J(.05);let f=out;
      for (let j=0;j<k.fronds;j++) {
        const e=add(c,f,gap);m.stick(c,e,.001,.0008,STALK);c=e;f=turn(f,bend);
        for (const s of [-1,1]) m.leaf(k.shape,c,turn(f,s*1.05),norm(add(n,[J(.3),J(.3),0])),L*(.85+.25*random())*(1-.25*Math.abs(j/k.fronds-.45)),hue*.7+random()*.3,how);
      }
      m.leaf(k.shape,c,f,n,L,hue,how);
      return long;
    };
    for (let q=0;q<k.nodes;q++) {
      const {p,d}=at(.2+.74*(q+.5*random())/k.nodes);
      for (const s of k.pair?[-1,1]:[q%2?1:-1]) blade(p,norm(add(turn(d,s*(.75+.5*random())),[0,0,J(.35)])),.8+.2*random());
    }
    const end=at(1);
    for (let q=0;q<k.tips;q++) blade(end.p,norm(add(turn(end.d,(q/(k.tips-1 || 1)-.5)*2.5+J(.2)),[0,0,J(.4)])));
  }
  if (bare && !k.needles) bareTwig(m,k,rng(Math.round(k.span*1e6)+k.shoots*31));
  return m;
}

function needles(m,k,at,l,random,main) {
  const J=v=>(random()-.5)*2*v,normal=d=>norm([d[0]*.5+J(.4),d[1]*.5+J(.4),1]);
  if (k.needles==='brush') {
    // Needles stand in a brush round the last of the shoot, longest behind, closing on its bud.
    for (let q=0;q<(k.length>.12?96:130);q++) {
      const t=1-k.reach*random()**1.2,{p,d}=at(t),a=(q%2?1:-1)*(.12+.95*random()*(1.25-.6*t)),e=norm(add(turn(d,a),[0,0,J(.6)]));
      m.needle(p,e,k.length*(.7+.45*random())*(1.1-.25*t),k.length>.12?.0029:.0026,random(),normal(e));
    }
    return;
  }
  const lines=[[at,l]];
  // Branchlets off each shoot, closing to the tip.
  const extra=k.needles==='scale'?9:6;
  for (let q=0;q<extra;q++) {
    const t=.16+.76*q/extra,{p,d}=at(t),e=turn(d,(q%2?1:-1)*(k.angle*.85)*Math.PI/180),ll=l*(.42*(1-t)+.12)*(.8+.4*random());
    lines.push([u=>({p:add(p,e,ll*u),d:e}),ll]);
    m.stick(p,add(p,e,ll),.0016,.001);
  }
  for (const [f,length] of lines) {
    const n=Math.round(length/(k.needles==='scale'?.0042:k.needles==='round'?.0021:.0032));
    for (let q=0;q<n;q++) {
      const {p,d}=f((q+random())/n),s=q%2?1:-1;
      if (k.needles==='scale') {const e=turn(d,s*(.25+.3*random()));m.needle(p,e,k.length*(.8+.5*random()),.0052,random(),normal(e));continue;}
      const e=norm(add(turn(d,s*(k.needles==='round'?.25+.9*random():.95+.25*random())),[0,0,J(k.needles==='round'?.8:.2)]));
      m.needle(p,e,k.length*(.75+.4*random()),k.needles==='round'?.0024:.0034,random(),normal(e));
    }
  }
}

/** What grows without a twig, a metre tall, from the foot of its card. */
function herb(name,random) {
  const m=new Mesh(),J=v=>(random()-.5)*2*v;
  if (name==='fern') {
    // A frond: pinnae in pairs, longest a third of the way up, each a comb of its own.
    for (let i=0;i<20;i++) m.stick([0,i/20*.97,0],[0,(i+1)/20*.97,0],.004*(1-i*.045),.004*(1-i*.045-.045));
    for (let i=0;i<25;i++) for (const s of [-1,1]) {
      const t=.13+.85*(i+(s>0?.4:0))/25,l=.4*Math.sin(Math.PI*Math.min(1,.12+t*.9))**.8*(1.06-.55*t),d=norm([s*Math.cos(.42+J(.05)),Math.sin(.42),J(.16)]),n=norm([J(.3),J(.3),1]),p=[0,t,0],c=Math.max(5,Math.round(l*46));
      m.stick(p,add(p,d,l),.0016,.0008);
      for (let j=0;j<c;j++) for (const e of [-1,1]) {const u=(j+.6)/c;m.leaf('small',add(p,d,l*u),turn(d,e*1.15),n,Math.max(.012,.075*(1-u*.82)*(l/.32)**.4),random(),{fold:.2,curl:.2});}
    }
  } else if (name==='hosta') m.leaf('hosta',[0,.02,0],[0,1,0],[0,0,1],.96,.5,{fold:.28,curl:.1});
  else {
    // Blades from one handful: they part as they rise and the outer ones bow over.
    const straps=name==='straps',n=straps?9:46;
    for (let i=0;i<n;i++) {
      const side=n>1?(i+.5)/n*2-1:0,lean=side*(straps?.5:.42)+J(.12),long=(straps?.7+.28*random():.55+.43*random())*(1-.12*Math.abs(side)),w=straps?.017+.007*random():.0032+.003*random(),hue=random(),z=J(.05),bow=(straps?.75:.5)*lean*(.6+random());
      let p=[side*(straps?.035:.06),0,z],a=lean*.45;const q=[p],steps=7;
      for (let k=1;k<=steps;k++) {p=add(p,[Math.sin(a),Math.cos(a),0],long/steps);a+=bow/steps*1.9;q.push(p);}
      for (let k=0;k<steps;k++) {
        const u=[k/steps,(k+1)/steps],wide=u.map(v=>w*(straps?1.02-v**3:1-.86*v)),d=norm(add(q[k+1],q[k],-1)),s=[d[1],-d[0],0],tilt=J(.35);
        const v=[[0,-1],[0,0],[0,1],[1,1],[1,0],[1,-1]].map(([e,x])=>m.vertex(add(add(q[k+e],s,x*wide[e]),[0,0,1],x?0:-.3*wide[e]),norm([s[0]*x*.35+tilt,s[1]*x*.35,1]),u[e],x*.8,hue,1));
        m.i.push(v[0],v[1],v[4],v[0],v[4],v[5],v[1],v[2],v[3],v[1],v[3],v[4]);
      }
    }
  }
  return m;
}
/** Flowers, white: their kind gives them colour (bushes.js). Hearts and stems are the wood of it. Four to a card, each in its quarter. */
function blooms(layer,random) {
  const m=new Mesh(),J=v=>(random()-.5)*2*v;
  const flower=(p,face,r,{petals=5,shape='petal',heart=.2,curl=.15,cup=0,hue=random()}={})=>{
    const n=norm(face),a=norm(cross(n,[.13,1,.21])),b=cross(n,a),phase=random()*6.28;
    for (let i=0;i<petals;i++) {const t=phase+i/petals*TAU,d=norm(add([a[0]*Math.cos(t)+b[0]*Math.sin(t),a[1]*Math.cos(t)+b[1]*Math.sin(t),a[2]*Math.cos(t)+b[2]*Math.sin(t)],n,cup+J(.08)));m.leaf(shape,add(p,d,r*heart*.4),d,norm(add(n,d,-cup)),r*(.9+.2*random()),hue*.8+random()*.2,{fold:.15,curl});}
    if (heart) for (let i=0;i<7;i++) {const t=i/7*TAU,u=(i+1)/7*TAU,at=v=>add(add(add(p,a,Math.cos(v)*r*heart),b,Math.sin(v)*r*heart),n,r*.06);const q=[add(p,n,r*.12),at(t),at(u)].map((c,k)=>m.vertex(c,n,0,k?1:0,0,0));m.i.push(...q);}
  };
  const draw={
    // A mophead: florets of four over a globe.
    ball() {for (let i=0;i<110;i++) {const y=1-2*(i+.5)/110,s=Math.sqrt(1-y*y),a=i*2.39996,d=[Math.cos(a)*s,y,Math.sin(a)*s];if (d[2]>-.25) flower([d[0]*.185,.24+d[1]*.185,d[2]*.18],add(d,[J(.25),J(.25),.2]),.062,{petals:4,heart:.08,curl:.05,hue:.2+.7*random()});}},
    // Open flowers at the end of a twig, some full face, some from the side.
    open() {for (let i=0;i<9;i++) {const a=i*2.39996,r=.055+.15*Math.sqrt(i/9);flower([Math.cos(a)*r,.24+Math.sin(a)*r,J(.05)],[Math.cos(a)*.6+J(.3),Math.sin(a)*.5+J(.3),1],.085+.02*random(),{heart:.14,cup:.25,curl:.35});}},
    // A cone of small flowers: lilac, sage, goldenrod.
    spike() {m.stick([0,0,0],[0,.45,0],.004,.002);for (let i=0;i<150;i++) {const t=(i+random())/150,y=.09+.38*t,r=.085*(1.04-t)**.8*(.55+.45*random())+.006,a=i*2.39996;flower([Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a),.35,Math.sin(a)+.35],.021,{petals:4,heart:0,curl:.1,hue:random()});}},
    // Bells close along a bare twig.
    sprig() {m.stick([0,0,0],[0,.47,0],.005,.003);for (let i=0;i<44;i++) {const y=.03+.44*(i+random()*.6)/44,s=i%2?1:-1;flower([s*(.02+.035*random()),y,J(.03)],[s*.9,.4+J(.6),.5+J(.4)],.04+.012*random(),{petals:4,shape:'ray',heart:.05,cup:.5,curl:.2});}},
    // A flat head on ribs that spread from one point.
    umbel() {const top=[0,.3,0];m.stick([0,0,0],top,.0035,.003);for (let i=0;i<34;i++) {const a=i*2.39996,r=.2*Math.sqrt((i+.5)/34),c=[Math.cos(a)*r,.4-r*.16+J(.006),Math.sin(a)*r*.5];m.stick(top,c,.0014,.001);for (let j=0;j<9;j++) flower(add(c,[J(.022),J(.012),J(.02)]),[J(.4),.6,1],.0075,{petals:4,heart:0,hue:.4+.4*random()});}},
    // Daisies on thin stems.
    ray() {for (const [x,y,r,tilt] of [[-.12,.33,.085,-.3],[.09,.4,.08,.3],[.01,.22,.07,.05],[.17,.2,.06,.5],[-.19,.15,.055,-.5]]) {m.stick([x*.25,0,0],[x,y,0],.003,.0025);flower([x,y,.01],[tilt+J(.2),.45,.9],r,{petals:13,shape:'ray',heart:.3,curl:.1});}},
    lily() {for (const [x,y,r,f] of [[-.09,.34,.12,[-.5,.35,1]],[.11,.27,.11,[.7,.3,.8]],[.03,.42,.08,[.1,.8,.5]]]) {m.stick([x*.2,0,0],[x,y-.03,0],.004,.003);flower([x,y,0],f,r,{petals:6,heart:.12,cup:.55,curl:.6});}m.stick([.02,.1,0],[-.03,.44,0],.004,.007);},
    // The seed head of a grass.
    plume() {m.stick([0,0,0],[0,.46,0],.0025,.0015);for (let i=0;i<420;i++) {const t=random(),y=.1+.36*t,s=random()<.5?-1:1,a=.18+.5*random(),l=(.028+.055*Math.sin(Math.PI*Math.min(1,.15+t*.95)))*(.5+.5*random());m.needle([0,y-.02,0],[s*Math.sin(a),Math.cos(a),J(.3)],l,.0034,random(),[J(.5),.4,1]);}},
  };
  for (const [name,[own,column,row]] of Object.entries(FLOWER)) if (own===layer) {
    const from=m.p.length;draw[name]();
    for (let i=from;i<m.p.length;i+=3) {m.p[i]=Math.max(-.243,Math.min(.243,m.p[i]))+(column-.5)*.5;m.p[i+1]=Math.max(.004,Math.min(.484,m.p[i+1]))+row*.5-.004*row;}
  }
  return m;
}
const HERB={fern:{colour:[84,116,50],under:[120,144,84],wood:[110,104,62]},hosta:{colour:[88,122,60],under:[116,142,92],vein:.5,ribs:1},blades:{colour:[116,134,72],under:[132,146,92]},straps:{colour:[88,118,54],under:[112,136,78]},
  bloomA:{colour:[222,222,222],under:[196,196,190],wood:[176,158,96],thin:1},bloomB:{colour:[222,222,222],under:[196,196,190],wood:[120,102,52],thin:1}};

const geometryOf=m=>{
  const g=new THREE.BufferGeometry();
  for (const [name,list,n] of [['position',m.p,3],['normal',m.n,3],['aux',m.a,4]]) g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(list),n));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.i),1));
  return g;
};
/** Scales what stands past the card's edges back into it. */
function fit(places,points,span,scale) {
  let k=1;
  for (const {turn,at} of places) {
    const e=turn?.elements ?? [1,0,0,0,1,0,0,0,1];
    for (let i=0;i<points.length;i+=9) {
      const [a,b,c]=[points[i],points[i+1],points[i+2]],x=Math.abs(e[0]*a+e[3]*b+e[6]*c+at[0]),y=e[1]*a+e[4]*b+e[7]*c+at[1];
      k=Math.min(k,.49*span/Math.max(x,1e-6),.98*span/Math.max(y,1e-6));
    }
  }
  scale(k);
}

const vertex=`
in vec3 position;in vec3 normal;in vec4 aux;
uniform mat3 uTurn;uniform vec3 uAt;uniform vec3 uFrame;uniform float uMode;
out vec3 vN;out vec4 vAux;out float vDeep;
void main() {
  // aux.w: 1 leaf, 0 wood, .25 leaf stalks, -1 wood seen only bare, -2 the bare branch by itself (look=crowns).
  vec3 p=uTurn*position+uAt;
  vN=uTurn*normal;vAux=aux;vDeep=p.z/uFrame.x;
  bool shown=uMode>2.5 && uMode<3.5?aux.w<-1.5:uMode>1.5 && uMode<2.5?aux.w<.1 && aux.w>-1.5:aux.w>-.5;
  // The foot of the card is the last row.
  gl_Position=shown?vec4(p.x/uFrame.x*2.*uFrame.z,1.-(p.y/uFrame.x*uFrame.z+.012)*2.,-p.z/uFrame.y*.5,1.):vec4(2.,2.,2.,1.);
}`;
const fragment=`
precision highp float;
in vec3 vN;in vec4 vAux;in float vDeep;
uniform float uMode;uniform vec3 uColour;uniform vec3 uUnder;uniform vec3 uWood;uniform float uVein;uniform float uRibs;uniform float uShade;uniform float uNeedle;uniform highp sampler2D uDepths;uniform vec4 uTile;
out vec4 colour;
/** Of the ways light comes to this point from before the card, the share its own leaves and twigs bar. */
float barred(float z) {
  float shut=0.;
  for (int k=0;k<7;k++) {
    float a=float(k)*2.39996+.4,rise=k%3==0?1.6:k%3==1?.9:.5;
    vec2 way=vec2(cos(a),sin(a));
    for (int j=1;j<8;j++) {
      float d=.0045*float(j)*(1.+.55*float(j));vec2 at=gl_FragCoord.xy+way*d*uTile.z;
      if (at.x<uTile.x || at.y<uTile.y || at.x>=uTile.x+uTile.z || at.y>=uTile.y+uTile.z) break;
      vec4 q=texelFetch(uDepths,ivec2(at),0);
      float over=q.r+q.g/255.-.5-z-d*rise;
      if (q.a>.5 && over>.004 && over<.09) {shut+=1.;break;}
    }
  }
  return shut/7.;
}
void main() {
  if (uMode>3.5) {float z=clamp(vDeep+.5,0.,1.)*255.;colour=vec4(floor(z)/255.,fract(z),0.,1.);return;}
  if (uMode>1.5) {colour=vec4(1.);return;}
  bool leaf=vAux.w>.5;
  vec3 n=normalize(vN);
  bool under=n.z<0.;
  if (under) n=-n;
  if (uMode>.5) {
    // y runs to the card's foot, as v does. Third: how deep a leaf lies among its own, which decides whether the sun finds it (glsl.js LIGHT);
    // half of that is what lies before it, half its own chance. Made even over the card below. Wood 0.
    colour=vec4(n.x*.433+.5,-n.y*.433+.5,leaf?.3+.7*clamp(.62*barred(vDeep)+.38*fract(vAux.z*7.31),0.,1.):0.,1.);
    return;
  }
  vec3 c=leaf?(under?uUnder:uColour):uWood;
  if (leaf) {
    float h=vAux.z-.5;
    c*=1.+h*vec3(.62,.5,.36);c.r+=.05*max(0.,h-.3);
    if (uNeedle<.5) {
      // Ribs: the middle one and pairs that leave it forward.
      float w=abs(vAux.y),rib=smoothstep(.09,.0,w),side=abs(fract(mix(vAux.x*6.-w*1.9,w*5.,uRibs))-.5)*2.;
      c=mix(c,c*1.28+.03,uVein*(rib+.5*smoothstep(.72,1.,side)*smoothstep(.98,.6,w)));
      c*=1.-.1*smoothstep(.8,1.,w);
    } else c*=.86+.3*vAux.x;
  } else c*=.8+.3*(1.-abs(vAux.y));
  // (No shade in the colour: what is hidden is worked out where the light is.)
  c*=mix(1.,uShade,.3);
  if (leaf) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16)*1.12;
  colour=vec4(c,1.);
}`;

/** -> {twig_maple:{colour:RGBA, surface:RGBA (alpha: its bare twigs)}, bough_maple…}: colour size², surface (size/2)², row 0 the card's tip. */
export async function photographSprays(renderer,size) {
  const names=[...HERBS.map(l=>['herb_',l]),...LEAVES.map(l=>['twig_',l]),...LEAVES.map(l=>['bough_',l])],across=7,out={};
  const target=s=>new THREE.WebGLRenderTarget(s*across,s,{samples:4,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
  const large=target(size),small=target(size/2),depths=new THREE.WebGLRenderTarget(size/2*across,size/2,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,uniforms:{uTurn:{value:new THREE.Matrix3()},uAt:{value:new THREE.Vector3()},
    uFrame:{value:new THREE.Vector3()},uMode:{value:0},uColour:{value:new THREE.Vector3()},uUnder:{value:new THREE.Vector3()},uWood:{value:new THREE.Vector3()},uVein:{value:0},uRibs:{value:0},uShade:{value:1},uNeedle:{value:0},uDepths:{value:null},uTile:{value:new THREE.Vector4()}}});
  const camera=new THREE.Camera(),u=material.uniforms,shapes={},scenes={};
  // Every copy of a twig is a mesh of its own place, turn and shade.
  const put=(scene,geometry,{turn=new THREE.Matrix3(),at=[0,0,0],shade=1}={})=>{
    const mesh=new THREE.Mesh(geometry,material);
    mesh.frustumCulled=false;mesh.onBeforeRender=()=>{u.uTurn.value.copy(turn);u.uAt.value.set(...at);u.uShade.value=shade;material.uniformsNeedUpdate=true;};
    scene.add(mesh);
  };
  for (const name of HERBS) {
    const random=rng(HERBS.indexOf(name)*6101+77),m=HERB[name].thin?blooms(name,random):herb(name,random),g=geometryOf(m);
    if (!HERB[name].thin) fit([{at:[0,0,0]}],m.p,1,f=>g.getAttribute('position').array.forEach((v,i,a)=>{a[i]=v*f;}));
    put(scenes['herb_'+name]=new THREE.Scene(),g);
  }
  for (const leaf of LEAVES) {
    const seed=SEEDS.indexOf(leaf),k=KIND[leaf],m=twig(k,rng(seed*7919+31)),g=geometryOf(m),leafy=m.p.filter((_,i)=>m.a[Math.floor(i/3)*4+3]>=0);
    // (Sized by what summer shows of it: the twigs of winter keep inside that.)
    fit([{at:[0,0,0]}],leafy,k.span,f=>g.getAttribute('position').array.forEach((v,i,a)=>{a[i]=v*f;}));
    shapes[leaf]=g;
    put(scenes['twig_'+leaf]=new THREE.Scene(),g);
    // A branch: twigs left and right of a bough, before it and behind it, closing to its tip.
    const scene=scenes['bough_'+leaf]=new THREE.Scene(),random=rng(seed*131+7),span=k.span*BOUGH,n=k.needles?26:20,places=[],e=new THREE.Euler(),q=new THREE.Matrix4();
    for (let j=0;j<n;j++) {
      // The first ones leave widest and lie furthest back; between left and right ones some stand on the bough itself.
      const t=(j+.5*random())/n,side=j%3===2?(random()-.5)*.7:j%3?1:-1,out=.35+.65*random(),z=(random()-.5)*.5*k.span,turn=new THREE.Matrix3(),lean=side*(1.12-.85*t)*(.55+.45*out);
      turn.setFromMatrix4(q.makeRotationFromEuler(e.set((random()-.5)*.7,(random()-.5)*.9,-lean)));
      if (random()<.5) for (const c of [0,1,2]) turn.elements[c]*=-1;
      places.push({turn,at:[Math.sin(lean)*out*span*.2,span*(.03+.6*t),z],shade:.74+.34*Math.min(1,Math.max(0,.5+z/k.span))});
    }
    fit(places,leafy,span,f=>{for (const p of places) {p.turn.multiplyScalar(f);p.at=p.at.map(v=>v*f);}});
    const bough=new Mesh();
    for (let i=0;i<6;i++) bough.stick([Math.sin(i*1.1)*.012*span,i*.12*span,-.01],[Math.sin((i+1)*1.1)*.012*span,(i+1)*.12*span,-.01],.013*(1-i*.14),.013*(1-i*.14-.14));
    put(scene,geometryOf(bough));
    for (const p of places) put(scene,g,p);
  }
  const saved={target:renderer.getRenderTarget(),clear:renderer.getClearColor(new THREE.Color()).clone(),alpha:renderer.getClearAlpha(),auto:renderer.autoClear,shadows:renderer.shadowMap.autoUpdate,tone:renderer.toneMapping};
  const rgb=(v,c)=>v.set(c[0]/255,c[1]/255,c[2]/255),jobs=[];
  const draw=(into,s,mode,row)=>{
    renderer.setRenderTarget(into);renderer.setClearColor(0,0);into.scissorTest=false;into.viewport.set(0,0,s*across,s);renderer.setRenderTarget(into);renderer.clear();
    u.uDepths.value=mode===1?depths.texture:null;
    row.forEach(([form,leaf],i)=>{
      const k=form==='herb_'?HERB[leaf]:KIND[leaf],span=form==='herb_'?1:form==='twig_'?k.span:k.span*BOUGH;
      u.uMode.value=mode===2 && look.has('crowns') && form!=='herb_' && !k.needles?3:mode;
      rgb(u.uColour.value,k.colour);rgb(u.uUnder.value,k.under);rgb(u.uWood.value,k.wood ?? k.colour);u.uVein.value=k.vein ?? .1;u.uRibs.value=k.ribs ?? 0;u.uNeedle.value=k.needles?1:0;u.uFrame.value.set(span,span*2,.98);u.uTile.value.set(i*s,0,s,0);
      into.viewport.set(i*s,0,s,s);into.scissor.set(i*s,0,s,s);into.scissorTest=true;renderer.setRenderTarget(into);
      renderer.render(scenes[form+leaf],camera);
    });
    if (mode===4) return null;
    const pixels=new Uint8Array(s*across*s*4);
    return renderer.readRenderTargetPixelsAsync(into,0,0,s*across,s,pixels).then(()=>pixels);
  };
  renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=false;
  for (let r=0;r<names.length;r+=across) {
    const row=names.slice(r,r+across);
    draw(depths,size/2,4,row);
    jobs.push([row,draw(large,size,0,row),draw(small,size/2,1,row),draw(small,size/2,2,row)]);
  }
  large.scissorTest=small.scissorTest=false;
  renderer.setRenderTarget(saved.target);renderer.setClearColor(saved.clear,saved.alpha);renderer.autoClear=saved.auto;renderer.shadowMap.autoUpdate=saved.shadows;renderer.toneMapping=saved.tone;
  // Drawn over nothing and averaged: colours come out darker by what they do not cover. Undone here.
  const cut=(pixels,s,i)=>{
    const o=new Uint8ClampedArray(s*s*4);
    for (let y=0;y<s;y++) o.set(pixels.subarray((y*s*across+i*s)*4,(y*s*across+i*s+s)*4),y*s*4);
    for (let j=0;j<o.length;j+=4) {const a=o[j+3];if (a && a<255) {const f=255/a;o[j]*=f;o[j+1]*=f;o[j+2]*=f;}}
    return o;
  };
  // As many leaves of a card lie at one depth as at another: then the share of them the sun finds is just the share of it that comes in.
  const even=o=>{
    const n=new Float64Array(257);let all=0;
    for (let j=0;j<o.length;j+=4) if (o[j+3]>127 && o[j+2]>=76) {n[o[j+2]+1]++;all++;}
    for (let v=1;v<257;v++) n[v]+=n[v-1];
    for (let j=0;j<o.length;j+=4) o[j+2]=o[j+2]<76?o[j+2]*.6:all?51+204*(n[o[j+2]]+n[o[j+2]+1])/2/all:153;
    return o;
  };
  for (const [row,...reads] of jobs) {
    const [a,b,c]=await Promise.all(reads);
    row.forEach(([form,leaf],i)=>{
      const surface=even(cut(b,size/2,i)),bare=cut(c,size/2,i),mask=new Uint8ClampedArray(size*size/4);
      for (let j=0;j<mask.length;j++) mask[j]=bare[j*4+3];
      out[form+leaf]={colour:cut(a,size,i),surface,bare:mask};
    });
  }
  large.dispose();small.dispose();depths.dispose();material.dispose();for (const scene of Object.values(scenes)) for (const mesh of scene.children) mesh.geometry.dispose();
  return out;
}
