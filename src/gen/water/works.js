// What is built in and across water where the map says so: dams with their crest and spillway face, weirs, lock gates,
// breakwaters and groynes of stone. A line on the map becomes one body from bank to bank; each tile builds the stretches it owns.
import {samples} from '../../core/line.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {overlaps} from '../../data/geography.js';
import {COLOURS,PATTERN} from '../recreation/builder.js';

const SPEC={dam:{half:2.6,over:1.6,colour:COLOURS.concrete,rail:true},weir:{half:.7,over:.12,colour:COLOURS.concrete},lock_gate:{half:.45,over:1.1,colour:COLOURS.timber,gate:true}};
const STONE=/^(breakwater|groyne)$/;

/** build: near pieces; put: instances; collide: solids. */
export function buildWorks(tile,plan,build,put,collide) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s;
  for (const f of tile.vectors.works ?? []) {
    if (!overlaps(f.box,tile.bounds,14)) continue;
    if (STONE.test(f.kind)) {rubble(f);continue;}
    const spec=SPEC[f.kind];
    if (spec && f.points) wall(f,spec);
  }
  // Level on either side of a line, and the foot of the body between them.
  function wall(f,spec) {
    const half=f.width>1 && f.width<40?f.width/2:spec.half,list=samples(f.points,4);
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,l=Math.hypot(b.x-a.x,b.z-a.z);
      if (!own(x,z) || l<.2 || tile.surfaceAt(x,z)==='road') continue;
      const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,side=o=>{const px=x-dz*o,pz=z+dx*o;return plan.distance(px,pz)<-.5?plan.level(px,pz):NaN;};
      const reach=half+10,up=side(reach),down=side(-reach),levels=[up,down].filter(Number.isFinite);
      if (!levels.length) continue;
      const high=Math.max(...levels),low=Math.min(...levels),ground=tile.height(x,z),top=f.kind==='dam'?Math.max(high+spec.over,Math.min(ground,high+6)):high+spec.over,foot=low-2.2;
      // A dam whose crest is already ground needs only its face and rail.
      build.box(x,z,dx,dz,l/2+.05,half,foot,top,spec.colour,spec.gate?PATTERN.timber:PATTERN.plain,{fade:900});
      collide({type:'prism',kind:'wall',y0:foot,y1:top,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+dx*u*l/2-dz*v*half,z+dz*u*l/2+dx*v*half])});
      if (f.kind==='dam') {
        for (const o of [-half+.12,half-.12]) build.box(x-dz*o,z+dx*o,dx,dz,l/2+.05,.1,top,top+1,COLOURS.concrete,PATTERN.plain,{fade:620});
        // The lower face slopes away; piers break it up.
        if (high-low>2) {const o=up>down?-1:1,q=o*half,r=o*(half+(high-low)*.7),P=(k,t,y)=>[x+dx*k*l/2-dz*t,y,z+dz*k*l/2+dx*t],A=P(-1,q,top-.3),B=P(1,q,top-.3),C=P(1,r,foot),D=P(-1,r,foot);
          if (o>0) build.quad(D,C,B,A,[[0,0],[l,0],[l,8],[0,8]],spec.colour,PATTERN.plain,900);else build.quad(A,B,C,D,[[0,0],[l,0],[l,8],[0,8]],spec.colour,PATTERN.plain,900);
          if (i%4===0) build.box(x-dz*o*(half+.8),z+dx*o*(half+.8),dx,dz,.6,.9,foot,top+.4,spec.colour,PATTERN.plain,{fade:700});}
      }
    }
  }
  // Heaped stone: big blocks along the crest, smaller down the flanks to the bed.
  function rubble(f) {
    const line=f.points ?? f.outer,list=samples(f.outer?[...line,line[0]]:line,1.5),wide=f.outer?1.2:Math.max(2.2,f.width?f.width/2:f.kind==='groyne'?1.6:3.4);
    for (const p of list) {
      const random=rng(hashPoint(...fixedOf(p.x,p.z,tile.origin),71)),rows=Math.max(2,Math.round(wide*1.6));
      for (let k=0;k<rows;k++) {
        const t=(random()*2-1),o=t*wide,x=p.x-p.dz*o+(random()-.5)*.8,z=p.z+p.dx*o+(random()-.5)*.8;
        if (!own(x,z) || plan.distance(x,z)>4) continue;
        const dry=plan.distance(x,z)>-.5,level=plan.level(x,z),ground=tile.height(x,z),crest=(Number.isNaN(level)?ground:level)+(f.kind==='groyne'?.45:1.5),y=dry?ground+.12:Math.max(ground+.1,crest-Math.abs(t)**1.6*(f.kind==='groyne'?1:2.4)),size=f.kind==='groyne'?.4+random()*.35:.5+random()*.55;
        if (y<ground-.2 || y-ground>6) continue;
        const shade=.72+random()*.3;
        put({kind:'water.stone',x,y:y-size*.55,z,yaw:random()*6.28,sx:size,sy:size*(.7+random()*.5),sz:size*1.2,tint:[shade,shade*.98,shade*.94]});
      }
    }
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,l=Math.hypot(b.x-a.x,b.z-a.z);
      if (!own(x,z) || l<.1) continue;
      const level=plan.level(x,z),ground=tile.height(x,z),top=(Number.isNaN(level)?ground:level)+(f.kind==='groyne'?.4:1.4),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
      // The heap is solid under its stones.
      if (top>ground+.5 && plan.distance(x,z)<-.5) build.box(x,z,dx,dz,l/2+.3,wide*.55,Math.min(ground,top-3)-.3,top-.45,COLOURS.block.map(v=>v*.55),PATTERN.stone,{fade:700});
      if (top>ground+.3 && plan.distance(x,z)<-.5) collide({type:'prism',kind:'wall',y0:Math.min(ground,top-3),y1:top,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+dx*u*l/2-dz*v*wide*.6,z+dz*u*l/2+dx*v*wide*.6])});
    }
  }
}
