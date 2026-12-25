// Palms, saguaro and the small plants.
import {rng} from '../../core/rng.js';
import {Shape,add,bezier,clamp,cross,jitter,lerp,norm,smooth,stratum} from './shape.js';
import {LAYER} from './layers.js';

/**
 * What tells one palm from another, by the figures growers give them (trunk radius, crown and frond lengths of grown street trees):
 * trunk: radius; foot: how much wider it stands on the ground; lean: metres its head stands off its foot; bulge: thickest above the foot.
 * grey: how pale a smooth stem is.
 * fronds: how many; rise: the angle of the youngest and the oldest (radians above level); long: a frond along its rib;
 * droop: how far its tip turns down over its length; wide: a leaflet's reach beside the rib; hang: how far leaflets fall from it.
 */
export const PALM={
  // Cabbage palm: a round, close head of folded fans on a stout grey stem.
  fanpalm:{bark:'barkPalm',trunk:.17,foot:1.15,lean:.25,fronds:46,rise:[1.45,-.75],long:1.0,stalk:.95,blade:1.25,dead:.07,seed:181},
  // Mexican fan palm: a pole that tapers from a swollen foot, a small head, and a skirt of dead leaves under it.
  skyduster:{bark:'barkPalm',trunk:.15,foot:2.1,lean:.35,fronds:38,rise:[1.45,-.55],long:.85,stalk:.75,blade:1.15,dead:0,skirt:1.9,seed:187},
  // Queen palm: soft fronds that arch over and hang.
  featherpalm:{bark:'solid',grey:.62,trunk:.15,foot:1.35,lean:.2,fronds:24,rise:[1.4,-.45],long:4.1,droop:1.75,wide:.5,hang:1.05,seed:173},
  // Royal palm: a pale column, a green shaft a man high above it, few long fronds over that.
  royalpalm:{bark:'solid',grey:.84,trunk:.24,foot:1.3,lean:.1,bulge:.22,shaft:1.9,fronds:22,rise:[1.4,-.6],long:4.2,droop:1.35,wide:.56,hang:.85,seed:191},
  // Coconut: a thin stem that leans and curves up again, long fronds that spread level.
  coconutpalm:{bark:'solid',grey:.66,trunk:.13,foot:1.9,lean:1.5,curve:1,fronds:30,rise:[1.35,-.8],long:5,droop:1.2,wide:.52,hang:.7,seed:193},
  // Date palm: a thick rough trunk under a dense globe of stiff fronds.
  datepalm:{bark:'barkPalm',trunk:.27,foot:1.1,lean:.1,fronds:56,rise:[1.45,-.6],long:3.9,droop:.75,wide:.36,hang:.3,seed:197},
};
/** Where its fronds spring from, in metres under the top of the crown. */
const headOf=(k,H)=>H-(k.long+(k.stalk ?? 0))*(k.stalk?.86:k.droop>1.5?.5:.62);

function palmTrunk(shape,k,H,crownY) {
  const random=rng(k.seed+5),phase=random()*6.28,rows=k.curve?9:7,pts=[],radii=[],top=crownY-(k.shaft ?? 0);
  for (let i=0;i<=rows;i++) {
    const t=i/rows,off=k.lean*(k.curve?Math.sin(t*Math.PI*.62)/Math.sin(Math.PI*.62):t*t),flare=1+(k.foot-1)*Math.max(0,1-t/.16)**2;
    pts.push([Math.cos(phase)*off,t?top*t:-.3,Math.sin(phase)*off]);
    radii.push(k.trunk*flare*(1-.2*t+(k.bulge ?? 0)*Math.sin(Math.PI*Math.min(1,t*1.15))));
  }
  shape.tube(pts,radii,9,LAYER[k.bark],{tile:1.2,flex:t=>t*t*.2,ao:t=>(k.grey ?? 1)*(t>.93 && !k.shaft?.6:1)});
  const at=pts.at(-1);
  if (!k.shaft) return at;
  // The green shaft: the sheaths of the fronds rolled round one another. The blade texture's plain middle gives its colour.
  const r=radii.at(-1),rings=[[0,r*1.02],[.12,r*1.16],[.7,r*.95],[1,r*.62]].map(([t,w])=>[t,w].concat(Array.from({length:10},(_,i)=>{
    const a=i/9*Math.PI*2,n=[Math.cos(a),.05,Math.sin(a)];
    return shape.vertex([at[0]+n[0]*w,at[1]+k.shaft*t,at[2]+n[2]*w],n,.5,.62-.3*t,LAYER.blade,.95,.2,1,[at[0],at[1]+k.shaft*t,at[2]],.75);})));
  for (let j=1;j<rings.length;j++) for (let i=2;i<11;i++) shape.quadIndex(rings[j-1][i],rings[j][i],rings[j][i+1],rings[j-1][i+1]);
  return [at[0],at[1]+k.shaft,at[2]];
}

/** Feather palms: every frond one arc of its rib with a half blade of leaflets hanging to either side. */
export function featherPalm(k,H,R) {
  const shape=new Shape(),random=rng(k.seed),top=palmTrunk(shape,k,H,headOf(k,H)),n=k.fronds,segments=n>40?4:7;
  for (let i=0;i<n;i++) {
    const t=(i+.5)/n,a=i*2.39996+(random()-.5)*.3,rise=k.rise[0]+(k.rise[1]-k.rise[0])*t**.85,l=k.long*(.9+.2*random())*(1-.12*(1-t)),out=[Math.cos(a),0,Math.sin(a)],side=[-out[2],0,out[0]],roll=(random()-.5)*.5;
    const root=add(top,out,k.trunk*.5),pts=[root],down=k.droop*(.75+.5*random())*(.55+.45*Math.cos(rise*.8));
    for (let q=1;q<=segments;q++) {const s=(q-.5)/segments,angle=Math.max(-1.45,rise-down*s**1.35);pts.push(add(add(pts[q-1],out,Math.cos(angle)*l/segments),[0,1,0],Math.sin(angle)*l/segments));}
    const light=q=>({normal:norm([(q[0]-top[0])/R,.7,(q[2]-top[2])/R]),ao:(.48+.52*smooth(.05,.5,Math.hypot(q[0]-top[0],q[1]-top[1],q[2]-top[2])/R))*(1-.2*t)});
    for (const s of [-1,1]) {
      const rows=pts.map((p,q)=>{
        const v=q/segments,fall=k.hang*(.55+.45*v)+s*roll,w=k.wide*(.55+.45*Math.sin(Math.PI*Math.min(1,.25+v*.6))),edge=add(add(p,side,s*w*Math.cos(fall)),[0,1,0],-w*Math.sin(fall)),A=light(p),B=light(edge);
        return [shape.vertex(p,A.normal,.5,1-v*.97,LAYER.frond,A.ao,.25+.6*v,1,root,1),shape.vertex(edge,norm(add(B.normal,side,s*.35)),s<0?.03:.97,1-v*.97,LAYER.frond,B.ao,.3+.6*v,1,root,1)];
      });
      for (let q=0;q<segments;q++) shape.quadIndex(rows[q][0],rows[q][1],rows[q+1][1],rows[q+1][0]);
    }
  }
  return shape.arrays();
}

/** Fan palms: a fan at the end of every stalk, the folded blades falling at their tips; under some a skirt of dead leaves. */
export function fanPalm(k,H) {
  const shape=new Shape(),random=rng(k.seed),top=palmTrunk(shape,k,H,headOf(k,H)),n=k.fronds,reach=k.stalk+k.long,skirts=k.skirt?14:0,heart=9;
  const shade=(dead,t)=>q=>{const d=[q[0]-top[0],q[1]-top[1],q[2]-top[2]],l=Math.hypot(...d);return {normal:norm([d[0]/reach,d[1]/reach*.6+.5,d[2]/reach]),ao:dead?.4:(.4+.6*smooth(.2,.9,l/reach))*(1-.2*t)};};
  // The stem goes on into the head as a cone of old leaf feet, and the youngest leaves stand short about it: no sky shows through its middle.
  shape.tube([top,add(top,[0,1,0],.3),add(top,[0,1,0],.75)],[k.trunk*1.05,k.trunk*.95,k.trunk*.3],7,LAYER.barkPalm,{tile:1.2,flex:()=>.2,ao:()=>.55});
  for (let i=-heart;i<n;i++) {
    const inner=i<0,t=inner?(i+heart+.5)/heart*.75:(i+.5)/n,a=i*2.39996,rise=k.rise[0]+(k.rise[1]-k.rise[0])*t**.8,l=reach*(inner?.62:1)*(.88+.24*random()),dir=norm([Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise)]);
    const right=norm(add(norm(cross(dir,[0,1,.01])),[0,(random()-.5)*1.1,0]));
    // The texture holds stalk and fan; its blade is as wide as the leaf is, and falls toward the tip.
    shape.card(top,dir,right,l,k.blade*1.25,LAYER.fan,shade(t>1-k.dead,t),{segments:3,bend:.16+.26*t,flex:.3+.3*random(),strip:true});
  }
  for (let i=0;i<skirts;i++) {
    const a=i*2.39996,out=[Math.cos(a),0,Math.sin(a)],y=.1+.9*(i/skirts);
    shape.card(add(add(top,out,k.trunk*.9),[0,1,0],-y*k.skirt*.45),norm([out[0]*.34,-1,out[2]*.34]),[-out[2],0,out[0]],k.skirt*.72,k.blade*.95,LAYER.fan,shade(true,1),{segments:1,flex:.1,strip:true,leaf:.35});
  }
  return shape.arrays();
}

// Irregular forks with stiff terminal rosettes, distinct from a stem yucca.
export function joshua(H,R,sides,blades) {
  const shape=new Shape();
  shape.tube([[0,-.16,0],[.07,H*.32,0],[0,H*.63,.08]],[.22,.16,.11],sides,LAYER.barkRough);
  for (let k=0;k<6;k++) {
    const a=k*2.4,x=Math.cos(a)*R,z=Math.sin(a)*R,y=H*(.31+.054*k);
    const reach=k===5?.12:.48+.1*(k%3),tip=[x*reach,y+.99+.18*(k%2),z*reach];
    shape.at=0;
    shape.tube([[0,y,0],[tip[0]*.82,y+.38,tip[2]*.82],tip],[.14,.117,.09],sides,LAYER.barkRough);
    for (let i=0;i<blades;i++) {
      shape.at=stratum(i,.38);
      const t=(i+.5)/blades,angle=i*2.4+a,dir=norm([Math.cos(angle),2.7*t-.67,Math.sin(angle)]);
      shape.card(tip,dir,[-Math.sin(angle),0,Math.cos(angle)],.60,sides===4?.24:.13,LAYER.blade,
        ()=>({normal:dir,ao:.48+.48*t}),{flex:.08,leaf:.65});
    }
  }
  return shape.arrays();
}

export function saguaro(spec,detail) {
  const {H,seed}=spec,shape=new Shape(),random=rng(seed),sides=[6,10,16][detail],rows=[3,5,8][detail];
  const fat=spec.fill[detail] ?? 1,column=(pts,r)=>shape.tube(pts,pts.map((_,i)=>r*fat*(i===0?.8:i===pts.length-1?.5:1)),sides,LAYER.solid,{tile:1.4,flute:detail?.07:0,cap:true,leaf:1,ao:t=>.75+.25*t});
  column(Array.from({length:rows+1},(_,i)=>[0,i?H*i/rows:-.2,0]),.26);
  for (let k=0;k<3;k++) {
    const a=k*2.2+random(),y=H*(.3+.13*k),o=.62+.1*random(),d=[Math.cos(a),0,Math.sin(a)],l=H*(.22+.14*random());
    const pts=[[d[0]*.1,y,d[2]*.1],[d[0]*o*.8,y+.12,d[2]*o*.8],[d[0]*o,y+.55,d[2]*o],[d[0]*o,y+.55+l*.6,d[2]*o],[d[0]*o,y+.55+l,d[2]*o]];
    column(detail?pts:pts.filter((_,i)=>i!==2),.18);
  }
  return shape.arrays();
}

/** Rounded leafy mass: boxwood, shrubs, juniper mats, hedge blocks, saplings. */
export function bush({rx,ry,rz,y,seed,layer,size,box=0,stems=0,lumpy=0},cards) {
  const shape=new Shape(),random=rng(seed),id=LAYER[layer];
  const shade=q=>{
    const d=[q[0]/rx,(q[1]-y)/ry,q[2]/rz],l=Math.hypot(...d);
    return {normal:norm(add(norm([d[0]/rx,d[1]/ry+.22,d[2]/rz]),[0,.1,0])),ao:(.36+.64*smooth(.3,1,l))*(.74+.26*smooth(-.9,.4,d[1]))};
  };
  for (let k=0;k<stems;k++) {
    const a=k*2.4,e=[Math.cos(a)*rx*.5,y,Math.sin(a)*rz*.5];
    shape.at=.5;
    shape.tube([[Math.cos(a)*.05,-.1,Math.sin(a)*.05],lerp([0,0,0],e,.6),e],[.028,.02,.01],3,LAYER.barkRough,{tile:.6,ao:()=>.5,flex:t=>.2*t});
  }
  for (let k=0;k<cards;k++) {
    shape.at=stratum(k,.13);
    const v=1-2*(k+.5)/cards,a=k*2.39996,s=Math.sqrt(1-v*v);
    let d=[Math.cos(a)*s,v,Math.sin(a)*s];
    if (box) d=d.map(c=>Math.sign(c)*Math.abs(c)**(1-box*.62));
    if (d[1]<-.6) d[1]=-.6;
    const lump=1+lumpy*(.6*Math.sin(a*2.2+seed)*Math.cos(v*3+seed)+.4*Math.sin(a*3.7-v*4)),k1=(.66+.2*random())*lump,p=[d[0]*rx*k1,y+d[1]*ry*k1,d[2]*rz*k1];
    const facing=norm(add(add(norm([d[0]/rx,d[1]/ry+.15,d[2]/rz]),jitter(random,.55)),[0,.05,0])),right=norm(cross(facing,norm(jitter(random,1)))),up=norm(cross(facing,right));
    const l=size*(.8+.4*random());
    shape.card(p,up,right,l,l,id,shade,{anchor:.5,flex:.25+.2*random()});
  }
  return shape.arrays();
}

/** Growth nobody trims: stems of all lengths from one foot, each going its own way with its leaves along it, so that the outline is ragged and
 *  the sky shows between them. arch 0: they stand up; 1: canes that bow over to the ground. low: where along a stem its leaves begin. */
export function brush({H,R,seed,layer,size,stems,cards,arch=.3,low=.3,wood=.016,deep=.8}) {
  const shape=new Shape(),random=rng(seed),id=LAYER[layer],lines=[];
  const shade=q=>{
    const l=Math.hypot(q[0]/R,q[2]/R),h=clamp(q[1]/H,0,1);
    return {normal:norm([q[0]/R*.8,.55+.5*h,q[2]/R*deep]),ao:.4+.6*Math.max(smooth(.15,.95,h),smooth(.45,1.05,l)*.85)};
  };
  for (let k=0;k<stems;k++) {
    const a=k*2.39996+random()*.7,tall=H*(k%3===0?.86+.14*random():.42+.44*random()),out=R*(.3+.7*Math.sqrt(random()))*(1.15-.35*tall/H),foot=.16*R;
    const base=[Math.cos(a+1)*foot*random(),-.08,Math.sin(a+1)*foot*random()],dir=[Math.cos(a),0,Math.sin(a)*deep],tip=add([0,tall*(1-arch*.72),0],dir,out);
    const pts=bezier(base,add([0,tall*(.72+.55*arch),0],dir,out*(.12+.5*arch)),tip,4);
    lines.push(pts);
    shape.at=stratum(k,.4)*.5;
    shape.tube([pts[0],pts[2],pts[4]],[wood*1.5,wood,wood*.45],3,LAYER.barkRough,{tile:.6,ao:t=>.45+.4*t,flex:t=>.2*t});
  }
  for (let k=0;k<cards;k++) {
    const line=lines[k%stems],t=low+(1-low)*Math.sqrt((Math.floor(k/stems)+random())/Math.ceil(cards/stems)),s=t*4,i=Math.min(3,Math.floor(s)),at=lerp(line[i],line[i+1],s-i);
    shape.at=stratum(k,.13);
    const l=size*(.62+.7*random())*(1.12-.35*t),p=add(at,jitter(random,.16*R)),facing=norm(add([p[0]/R,.35,p[2]/R],jitter(random,.7))),right=norm(cross(facing,norm(jitter(random,1)))),up=norm(cross(facing,right));
    p[1]=Math.max(l*.3,p[1]);
    shape.card(p,up,right,l,l,id,shade,{anchor:.5,flex:.3+.3*t});
  }
  return shape.arrays();
}

/** A trunk that came down, with what is left of its limbs: wood alone. */
export function fallen({H,R,seed}) {
  const shape=new Shape(),random=rng(seed),bark=LAYER.barkRough,r=H*.16,at=t=>[(t*2-1)*R,H*(.1+.17*t),R*.12*Math.sin(t*2.6)];
  shape.at=.02;
  shape.tube([0,.3,.65,1].map(at),[r,r*.92,r*.66,r*.3],6,bark,{tile:1,cap:true,ao:t=>.62+.2*t});
  for (let k=0;k<5;k++) {
    const t=.35+.13*k,p=at(t),side=k%2?1:-1,l=R*(.3-.03*k)*(.8+.4*random()),q=[p[0]+l*.55,p[1]+l*(.15+.55*random()),p[2]+side*l*.8];
    shape.at=.2+.1*k;
    shape.tube([p,lerp(add(p,[0,l*.12,0]),q,.5),q],[r*.42,r*.28,r*.08],3,bark,{tile:.8,ao:()=>.75});
  }
  return shape.arrays();
}

/** Upright cards from the ground: grasses, flowers, ferns. */
export function tuft({r,h,seed,layer,cards,lean=.35,wide=1,segments=2}) {
  const shape=new Shape(),random=rng(seed);
  const shade=q=>({normal:norm([q[0]/r*.5,.9,q[2]/r*.5]),ao:.42+.58*smooth(0,.6,q[1]/h)});
  for (let k=0;k<cards;k++) {
    shape.at=stratum(k,.29);
    // Young shoots stand upright inside the tuft. The older outer
    // blades splay and arch, breaking the flat rim of the clump.
    const a=k*2.39996,x=Math.cos(a),z=Math.sin(a),age=k/cards,o=r*.35*Math.sqrt(age);
    const tilt=lean*(.25+1.25*age),d=norm([x*tilt,1,z*tilt]);
    shape.card([x*o,-.04,z*o],d,norm([-z,(random()-.5)*.3,x]),h*(.93+.24*random()-.11*age),r*1.5*wide,LAYER[layer],shade,
      {segments,bend:.035+.21*age,flex:.45+.21*age});
  }
  return shape.arrays();
}

/** Rosette of stiff blades: agave, yucca. */
export function rosette({r,h,seed,blades,width,up=.2,stem=0}) {
  const shape=new Shape(),random=rng(seed);
  if (stem) shape.tube([[0,-.1,0],[0,stem,0]],[.12,.1],6,LAYER.barkPalm,{tile:.5});
  for (let k=0;k<blades;k++) {
    shape.at=stratum(k,.41)*.8;
    const t=(k+.5)/blades,a=k*2.39996,rise=up+1.2*(1-t),d=norm([Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise)]);
    const shade=q=>({normal:norm([q[0]/r*.7,.8,q[2]/r*.7]),ao:.5+.5*smooth(.05,.7,Math.hypot(q[0],q[1]-stem,q[2])/r)});
    shape.card([0,stem+.02,0],d,[-Math.sin(a),0,Math.cos(a)],Math.max(r,h)*(.85+.25*random()),width,LAYER.blade,shade,{segments:2,bend:-.1+.22*t,flex:.1,leaf:.4});
  }
  return shape.arrays();
}

export function lump({r,h,seed,rough=.2,ribs=0,leaf=0},rows,cols) {
  const shape=new Shape(),random=rng(seed),off=Array.from({length:5},()=>random()*6.28),ids=[];
  for (let j=0;j<=rows;j++) {
    const row=[],p=j/rows*Math.PI*.62;
    for (let i=0;i<=cols;i++) {
      const a=i/cols*Math.PI*2,k=1+rough*(.5*Math.sin(a*2+off[0]+p*2)+.3*Math.sin(a*3+off[1]-p*3)+.2*Math.sin(a*5+off[2]+p*5))+(ribs?.09*Math.cos(a*ribs):0);
      const d=[Math.cos(a)*Math.sin(p),Math.cos(p),Math.sin(a)*Math.sin(p)];
      row.push(shape.vertex([d[0]*r*k,d[1]*h*k,d[2]*r*k],norm([d[0]/r,d[1]/h,d[2]/r]),i/cols*2,j/rows,leaf?LAYER.solid:LAYER.barkSmooth,.6+.4*clamp(d[1]+.4,0,1),0,leaf,[0,h*.2,0],.75));
    }
    ids.push(row);
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) shape.quadIndex(ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]);
  return shape.arrays();
}
