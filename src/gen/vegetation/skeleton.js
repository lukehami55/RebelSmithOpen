// The branches of one tree, grown (pure). A broad crown is a trunk and its limbs, laid by the kind's own angles, and twigs that grow toward
// free places in the crown's envelope until none is left (space colonisation): forks, reach and gaps come out as in a real one. A conifer's
// boughs stand in rings on its stem and carry branchlets left and right. Nodes: {p, parent, r, order, tip: metres to the furthest tip}.
import {rng} from '../../core/rng.js';
import {add,clamp,cross,len,norm,smooth,sub} from './shape.js';

const TAU=Math.PI*2,RAD=Math.PI/180;
const ball=random=>{const y=random()*2-1,a=random()*TAU,s=Math.sqrt(1-y*y);return [Math.cos(a)*s,y,Math.sin(a)*s];};

/** Smooth noise in space, -1..1, from a few waves: cheap, seeded, no lattice. */
function waves(random,scale,n=7) {
  const w=Array.from({length:n},()=>{const d=ball(random),f=(.7+1.1*random())/scale;return [d[0]*f,d[1]*f,d[2]*f,random()*TAU];});
  return (x,y,z)=>{let s=0;for (const [a,b,c,p] of w) s+=Math.sin(a*x+b*y+c*z+p);return s/n*1.9;};
}

export function growSkeleton(kind,{H,R},variant) {
  const seed=kind.seed*97+variant*7919+1,random=rng(seed),nodes=[];
  // No two alike: how high the crown starts, how wide and to which side it is full, how it leans.
  const own={base:clamp(kind.base*(.82+.42*random())+(variant%3===2?.05:0),.02,.7),wide:.93+.12*random(),side:random()*TAU,off:kind.lump*(.35+.75*random()),lean:(variant%4===1?.055:.016)*(kind.make==='whorl'?.4:1)*(.5+random()),to:random()*TAU};
  const foot=H*own.base,crown=H-foot,lumps=waves(random,R*.62),holes=waves(random,R*.36);
  const centreAt=y=>[Math.cos(own.to)*own.lean*y*smooth(0,H*.6,y)*1.6,Math.sin(own.to)*own.lean*y*smooth(0,H*.6,y)*1.6];
  /** Reach of the crown at height y in direction a. */
  const reach=(y,a)=>{
    const t=clamp((y-foot)/crown,0,1),r=R*own.wide*kind.profile(t),x=Math.cos(a),z=Math.sin(a);
    return Math.max(.02,r*(1+kind.lump*lumps(x*R*.8,y,z*R*.8)+own.off*Math.cos(a-own.side)*.6));
  };
  const node=(p,parent,extra={})=>{nodes.push({p,parent,kids:0,...extra});if (parent>=0) nodes[parent].kids++;return nodes.length-1;};
  const context={kind,H,R,foot,crown,reach,holes,centreAt,random,nodes,node,own};
  if (kind.make==='whorl') whorls(context);else broad(context);
  fit(nodes,kind,H,R*own.wide);
  measure(nodes,kind,H);
  if (kind.make==='broad') soften(nodes);
  return {nodes,foot,crown,reach,seed,H,R,own};
}

function trunk({kind,H,random,node,centreAt,own},top,start=[0,0,0],lean=null) {
  const n=Math.max(4,Math.round((top-start[1])/(H*.052))),phase=random()*TAU,k=kind.wander*H,ids=[];
  const at=t=>{const y=start[1]+(top-start[1])*t,[cx,cz]=centreAt(y),w=smooth(0,.25,t);
    return [start[0]+cx+w*k*Math.sin(phase+t*4.6)*.6+(lean?lean[0]*t:0),y,start[2]+cz+w*k*Math.cos(phase*1.7+t*3.9)*.6+(lean?lean[1]*t:0)];};
  for (let i=0;i<=n;i++) ids.push(node(at(i/n),i?ids[i-1]:-1,{trunk:true,order:0}));
  return ids;
}

function broad(c) {
  const {kind,H,R,foot,crown,reach,holes,random,nodes,node,own}=c,step=Math.max(.2,R*.082);
  const trunks=[];
  for (let s=0;s<kind.stems;s++) {
    const a=own.side+s/kind.stems*TAU+(random()-.5)*.7,out=kind.stems>1?R*(.3+.26*random()):0,near=kind.stems>1?kind.trunk*1.3:0;
    trunks.push(trunk(c,foot+crown*(kind.stem*(kind.stems>1?.8+.4*random():1)),[Math.cos(a)*near,0,Math.sin(a)*near],[Math.cos(a)*out,Math.sin(a)*out]));
  }
  // The scaffold: limbs by the kind's own angles, steep above and flatter below, curving as the kind's do.
  const spin=random()*TAU,each=kind.stems>1?Math.max(2,Math.round(kind.limbs/2)):kind.limbs;
  const many=trunks.length>1;
  for (const ids of trunks) for (let i=0;i<each;i++) {
    const u=(i+.25+.5*random())/each,forked=kind.stem<.7;
    // A trunk that forks sends its limbs out from the top fifth of it; one that runs on carries them all the way up.
    const from=many?.55+.45*u:forked?clamp(1-(1-u)*.52,0,1):clamp((foot/(foot+crown*kind.stem))+(1-foot/(foot+crown*kind.stem))*u,0,1);
    const at=ids[Math.min(ids.length-1,Math.max(1,Math.round(from*(ids.length-1))))],p0=nodes[at].p;
    const a=spin+i*2.39996+(random()-.5)*.6,tilt=(kind.angle[0]+(kind.angle[1]-kind.angle[0])*u+(random()-.5)*16)*RAD;
    let dir=[Math.cos(a)*Math.sin(tilt),Math.cos(tilt),Math.sin(a)*Math.sin(tilt)],p=p0,id=at,gone=0;
    const far=.5+.24*random(),sway=ball(random);
    for (let k=0;k<26;k++) {
      dir=norm(add(add([dir[0],dir[1]+kind.curve*step*2.2,dir[2]],ball(random),.13),sway,.02));
      const q=add(p,dir,step*1.15),r=Math.hypot(q[0]-0,q[2]-0),rim=reach(Math.max(foot+.01,q[1]),Math.atan2(q[2],q[0]));
      if (q[1]>H*.955 || q[1]<foot*.55 || r>rim*(far+.12) && q[1]>foot || r>rim*far*1.3+.4) break;
      p=q;id=node(p,id,{order:1,limb:i});gone++;
      if (gone>1 && q[1]>foot+crown*(far+.28)) break;
    }
  }
  // Free places: more of them toward the outside, none in the gaps.
  const points=[];
  for (let tries=0;points.length<kind.points && tries<kind.points*14;tries++) {
    const t=random(),y=foot+crown*(.01+.985*t),a=random()*TAU,rim=reach(y,a);
    if (random()*R>rim*1.08+.04*R) continue;
    const r=rim*Math.max(.12,random()**.46)*.985,q=[Math.cos(a)*r,y,Math.sin(a)*r];
    if (holes(q[0],q[1]*1.15,q[2])>1.02-kind.gaps*2.1) continue;
    points.push(q);
  }
  colonise(c,points,step);
}

/** Each free place draws the nearest branch node; nodes grow a step toward what draws them; a place that is reached is free no more. */
function colonise({kind,R,random,nodes,node},points,step) {
  const kill=(step*1.7)**2,far=(R*.62)**2,n=points.length,best=new Int32Array(n).fill(-1),gap=new Float64Array(n).fill(Infinity),done=new Uint8Array(n);
  const look=from=>{
    for (let i=0;i<n;i++) {
      if (done[i]) continue;
      const q=points[i];
      for (let j=from;j<nodes.length;j++) {
        const o=nodes[j].p,x=q[0]-o[0],y=q[1]-o[1],z=q[2]-o[2],d=(x*x+y*y+z*z)*(nodes[j].trunk?1.7:1);
        if (d<gap[i]) {gap[i]=d;best[i]=j;}
      }
      if (gap[i]<kill) done[i]=1;
    }
  };
  // The bole below the crown carries nothing.
  let low=Infinity;for (const q of points) low=Math.min(low,q[1]);
  for (const o of nodes) if (o.trunk && o.p[1]<low-R*.12) o.closed=o.p[1];
  const closed=nodes.filter(o=>o.closed!==undefined).map(o=>[o,o.p]);
  for (const [o] of closed) o.p=[1e5,o.closed,1e5];
  look(0);
  for (let round=0;round<70;round++) {
    const pull=new Map();
    for (let i=0;i<n;i++) {
      if (done[i] || gap[i]>far) continue;
      const j=best[i],o=nodes[j];
      if (o.kids>=(o.trunk?6:3)) continue;
      const d=norm(sub(points[i],o.p)),s=pull.get(j);
      if (s) {s[0]+=d[0];s[1]+=d[1];s[2]+=d[2];} else pull.set(j,d);
    }
    if (!pull.size) break;
    const from=nodes.length;
    for (const [j,s] of pull) {
      const o=nodes[j],along=o.parent>=0?norm(sub(o.p,nodes[o.parent].p)):[0,1,0];
      let d=norm(s);
      d=norm(add(add(add(d,along,o.trunk?.1:kind.stiff),[0,1,0],kind.up),ball(random),.16));
      const q=add(o.p,d,step*(.86+.28*random()));
      node(q,j,{order:(o.order ?? 0)+(o.kids?1:0)});
    }
    if (nodes.length===from || nodes.length>2600) break;
    look(from);
  }
  for (const [o,p] of closed) o.p=p;
}

function whorls(c) {
  const {kind,H,R,foot,crown,reach,random,nodes,node,own}=c,ids=trunk(c,H*.985);
  const stemAt=y=>{let k=1;while (k<ids.length-1 && nodes[ids[k]].p[1]<y) k++;return [ids[k-1],ids[k]];};
  const step=Math.max(.16,R*.11);
  for (let w=0;w<kind.whorls;w++) {
    const t=clamp((w+.2+.6*random())/kind.whorls,0,.985)**.96,y=foot+crown*t,[lo]=stemAt(y),n=Math.max(3,Math.round(kind.per*(1-.35*t)*(.8+.4*random()))),spin=w*2.39996+random()*.9;
    const [cx,cz]=c.centreAt(y),root=node([cx,y,cz],lo,{order:1,hub:true});
    for (let k=0;k<n;k++) {
      const a=spin+k/n*TAU+(random()-.5)*.55,rim=reach(y,a)*(random()<.1?.55+.2*random():.86+.24*random());
      if (rim<.1) continue;
      if (kind.gaps && random()<kind.gaps*.8) continue;
      const tilt=(kind.angle[0]+(kind.angle[1]-kind.angle[0])*t+(random()-.5)*13)*RAD,m=Math.max(2,Math.round(rim/step));
      let dir=[Math.cos(a)*Math.sin(tilt),Math.cos(tilt),Math.sin(a)*Math.sin(tilt)],p=[cx,y,cz],id=root;
      const ids2=[],length=rim/Math.max(.55,Math.sin(tilt));
      for (let i=1;i<=m;i++) {
        const s=i/m;
        // Boughs hang by their own weight and turn up at the tips.
        dir=norm(add([dir[0],dir[1]+kind.lift*(s-.42)*2.1/m*1.6,dir[2]],ball(random),.05));
        p=add(p,dir,length/m);
        id=node(p,id,{order:2,bough:true,s});
        ids2.push(id);
      }
      // Branchlets left and right, longest a third of the way out: a flat spray, narrow at the tip.
      for (let i=0;i<ids2.length-1;i++) for (const side of [-1,1]) {
        const s=(i+1)/m;
        if (s<(1-kind.plate)*.45 || random()<.12) continue;
        const o=nodes[ids2[i]],along=norm(sub(o.p,nodes[o.parent].p)),flat=norm(cross(along,[0,1,0])),l=length*kind.side*(1.06-s)*(.7+.5*random())*smooth(-.1,.35,s);
        if (l<step*.7) continue;
        const e=Math.max(1,Math.round(l/step/1.15));
        let q=o.p,j=ids2[i],d=norm(add(add([0,0,0],flat,side*.86),along,.62));
        for (let g=1;g<=e;g++) {d=norm(add([d[0],d[1]+kind.droop*.12,d[2]],ball(random),.08));q=add(q,d,l/e);j=node(q,j,{order:3,s});}
      }
    }
  }
}

/** The leaves reach past the last branches: drawn in until the whole tree has the size it is sold as (species.js FORM_SIZE). */
function fit(nodes,kind,H,R) {
  const far=nodes.map(o=>Math.hypot(o.p[0],o.p[2])).sort((a,b)=>a-b),top=Math.max(...nodes.map(o=>o.p[1])),k=clamp((R-.55*kind.spray)/Math.max(.1,far[Math.floor(far.length*.95)]),.6,1.2),up=(H-.5*kind.spray)/top;
  for (const o of nodes) o.p=[o.p[0]*k,o.p[1]*up,o.p[2]*k];
}

/** Wood bends, it does not break: every joint is drawn halfway to the line between what bears it and the thickest branch it bears. */
function soften(nodes) {
  const next=new Int32Array(nodes.length).fill(-1);
  nodes.forEach((o,i)=>{if (o.parent>=0 && (next[o.parent]<0 || o.count>nodes[next[o.parent]].count)) next[o.parent]=i;});
  for (let pass=0;pass<3;pass++) {
    const to=nodes.map((o,i)=>{
      if (o.trunk || o.parent<0 || next[i]<0) return o.p;
      const a=nodes[o.parent].p,b=nodes[next[i]].p;
      return [0,1,2].map(k=>o.p[k]*.5+(a[k]+b[k])*.25);
    });
    nodes.forEach((o,i)=>{o.p=to[i];});
  }
}

/** Metres to the furthest tip, and thickness: the branches above any point carry together what it does (pipe model). */
function measure(nodes,kind,H) {
  let tips=0;
  for (const o of nodes) {o.tip=0;o.count=0;}
  for (let i=nodes.length-1;i>=0;i--) {
    const o=nodes[i];
    if (!o.kids) {o.count=1;tips++;}
    if (o.parent>=0) {const q=nodes[o.parent];q.tip=Math.max(q.tip,o.tip+len(sub(o.p,q.p)));q.count+=o.count;}
  }
  const twig=.0085*Math.max(.55,Math.min(1.15,kind.spray)),e=Math.log(Math.max(8,tips/kind.stems))/Math.log(kind.trunk/twig);
  for (const o of nodes) {
    o.r=twig*o.count**(1/e);
    // A stem tapers with height as well, even where no limb leaves it.
    if (o.trunk) o.r*=1-.14*o.p[1]/H;
  }
}
