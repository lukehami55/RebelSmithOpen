// Plan: baseball and softball diamonds. Local frame: u from home plate toward second base, v square to it.
import {circleRing,cut,grow,insideRing,insideShape,join,makeFrame,meet,yawX,yawZ} from './geometry.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {teamRoof} from './fixtures.js';
import {runFence} from './fence.js';

export const FOOT_BASES=[18.29,21.34,27.43];
export const HOME_CIRCLE=3.96;
export const rubberOf=base=>base*Math.SQRT2*.5*(base>26?.952:.97);

/** 1 soil, 0 turf near the infield, -1 outside the area worth comparing. (x,y) from home: x toward second base. */
export function infieldTemplate(x,y,{base,arc:radius,foul,grass}) {
  const rubber=rubberOf(base),r=Math.hypot(x-rubber,y);
  if (r>radius+8) return -1;
  const home=Math.hypot(x,y)<HOME_CIRCLE,wedge=Math.abs(y)<=x+foul*Math.SQRT2;
  if (home) return 1;
  if (!wedge || r>radius) return 0;
  if (grass) {
    const half=base*Math.SQRT2/2;
    if (Math.abs(x-half)+Math.abs(y)<half-1.5 && r>2.75) return 0;
  }
  return 1;
}

const SOIL={tan:'infield-tan',white:'infield-tan',grey:'infield-tan',yellow:'infield-tan',orange:'infield-red',red:'infield-red',brown:'infield-brown',dark:'infield-brown',black:'infield-brown'};

/** obs from read-diamond; pitch {id, outer}. */
export function planDiamond(obs,pitch,tile=null) {
  if (obs.worn) return {kind:'diamond',id:String(pitch.id),home:obs.home,base:obs.base,grass:true,soft:true,
    regions:[],paint:obs.worn.map(worn=>({worn})),pieces:[],fences:[]};
  const {home,bx,bz,base,foul,grass}=obs,f=makeFrame(home[0],home[1],bx,bz),random=rng(hashPoint(...fixedOf(home[0],home[1],obs.origin),11));
  const radius=Math.max(obs.arc,base*Math.SQRT2*.5*.75),half=base*Math.SQRT2/2,rubber=rubberOf(base),mid=obs.disc ?? rubber,angle=Math.atan2(bz,bx);
  const field={outer:pitch.outer,holes:[]},wide=grow(field,3.2);
  // Skinned area: a disc about the rubber, kept between the foul lines plus a margin, joined to the plate circle.
  const reach=radius+mid+4,apex=-foul*Math.SQRT2,wedge={outer:[f.at(apex,0),f.at(reach,-(reach-apex)),f.at(reach,reach-apex)],holes:[]};
  const disc={outer:circleRing(...f.at(mid,0),radius,52),holes:[]},plate={outer:circleRing(...home,HOME_CIRCLE,28),holes:[]};
  let skin=join([...meet(disc,wedge),plate]);
  skin=skin.flatMap(s=>meet(s,wide.length?wide:[field]));
  const pale=obs.tone && obs.tone.l>172 && /tan|white|grey|yellow/.test(obs.tone.cls),soil=pale?'infield-pale':SOIL[obs.tone?.cls] ?? (random()<.75?'infield-tan':'infield-red');
  const regions=[];
  if (grass) {
    const square={outer:[f.at(1.2,0),f.at(half,-(half-1.2)),f.at(2*half-1.2,0),f.at(half,half-1.2)],holes:[]};
    const cutouts=[f.at(0,0),f.at(half,-half),f.at(2*half,0),f.at(half,half)].map(([x,z],k)=>({outer:circleRing(x,z,k?base*.145:HOME_CIRCLE,24),holes:[]}));
    const mound={outer:circleRing(...f.at(rubber,0),2.74,26),holes:[]},lawn=cut(square,...cutouts,mound);
    for (const s of skin) for (const q of cut(s,...lawn)) regions.push({kind:'infield',...q,finish:soil});
  } else for (const q of skin) regions.push({kind:'infield',...q,finish:soil});

  const paint=[],pieces=[],fences=[],side=s=>[(bx-bz*s)/Math.SQRT2,(bz+bx*s)/Math.SQRT2];
  // One stable level of use per diamond. Never spend a layout random
  // number on wear, as that could move a scoreboard or change its side.
  const practice=hashPoint(...fixedOf(...home,obs.origin),179)%3!==0;
  // The plate, sliding pits and rubber interrupt an otherwise uniform skin.
  if (obs.sure) for (const [u,v,ru,rv] of [[0,0,2.2,2.45],[half,-half,1.65,1.55],[half,half,1.65,1.55],[2*half,0,1.95,1.65],[rubber,0,1.9,1.3]]) {
    const [x,z]=f.at(u,v);
    if (regions.some(q=>insideShape(x,z,q))) paint.push({worn:{x,z,ux:bx,uz:bz,ru,rv,strength:pale?.57:.41,compact:true}});
  }
  if (obs.sure) {
    const scuff=(u,v,ru,rv,strength,[ux,uz]=[bx,bz])=>{
      const [x,z]=f.at(u,v);
      if (regions.some(q=>insideShape(x,z,q))) paint.push({worn:{x,z,ux,uz,ru,rv,strength,compact:true,color:[.115,.065,.035]}});
    };
    for (const s of [-1,1]) {
      // The batter plants one foot, pivots on the other, then breaks
      // toward first. The dirt by each bag is scuffed along the slide.
      scuff(-.34,s*.91,.42,.29,practice?.72:.42);
      scuff(.43,s*.96,.51,.26,practice?.63:.36);
      scuff(half-1.2,s*(half-1.2),2.2,.67,practice?.54:.36,side(s));
      scuff(half*.5,s*half*.5,base*.38,.71,.24,side(s));
      scuff(half*1.5,s*half*.5,base*.39,.74,.21,side(-s));
    }
    scuff(-1.64,0,.69,.82,.4);
    if (!grass && base<=26) scuff(rubber+.66,.02,1.05,.46,.56);
  }
  const line=(points,width=.08,wear=.28)=>paint.push({points,width,color:pale?'white':'chalk',wear});
  if (/softball/.test(pitch.sport)) {
    const circle=circleRing(...f.at(rubber,0),2.44,24);
    line([...circle,circle[0]],.085,.18);
  }
  // Foul lines stop at the fence or the mapped edge.
  for (const s of [-1,1]) {
    const [dx,dz]=side(s);
    let far=base;
    for (let r=base;r<130;r+=1) {if (!insideRing(home[0]+dx*r+bx*.6,home[1]+dz*r+bz*.6,pitch.outer)) break;far=r;}
    line([[home[0]+dx*1.4,home[1]+dz*1.4],[home[0]+dx*Math.max(base+6,far-1),home[1]+dz*Math.max(base+6,far-1)]],.09,practice?-.39:-.18);
  }
  for (const s of [-1,1]) {
    // Batter's boxes, 1.2 x 1.8 m beside the plate.
    const a=.15+.22,b=a+1.22,c=-.9,d=.92;
    line([f.at(c,s*a),f.at(d,s*a),f.at(d,s*b),f.at(c,s*b),f.at(c,s*a)],.07,practice?-.49:-.22);
  }
  line([f.at(-.9,-.55),f.at(-2.4,-.55),f.at(-2.4,.55),f.at(-.9,.55)],.07,practice?-.53:-.22);
  paint.push({shape:[f.at(.0,0),f.at(.215,.215),f.at(.43,.215),f.at(.43,-.215),f.at(.215,-.215)],color:'white'});
  for (const [u,v] of [[half,-half],[2*half,0],[half,half]]) {const [x,z]=f.at(u,v);pieces.push({kind:'sport.base',x,z,yaw:yawX(bx,bz)+Math.PI/4});}
  const [rx,rz]=f.at(rubber,0);
  if (grass || base>26) pieces.push({kind:'sport.mound',x:rx,z:rz,yaw:yawZ(bx,bz),tint:soil});
  else paint.push({shape:[[-.305,-.075],[.305,-.075],[.305,.075],[-.305,.075]].map(([v,u])=>f.at(rubber+u,v)),color:'white'});

  // Backstop and its wings, then lower fence past the dugouts to first and third, on the line the picture shows where it shows one.
  // A field with an outfield fence, lights or a full-size infield is a complex field: dugouts, stands and a board. A park diamond has
  // a backstop and benches unless the picture shows more (fixtures.js reads roofs and stands from it).
  const big=base>26 || Boolean(pitch.lit) || Boolean(obs.outfield?.fence) || obs.grass && obs.sure;
  const S=base>26?9:base>20?7.5:6,tall=base>26?7:5.5,laneOf=s=>Math.max(foul+2.2,Math.min(14,obs.lanes?.[s<0?0:1] ?? (base>26?9:6.2)));
  const at=(s,along,out)=>{const [dx,dz]=side(s);return [home[0]+dx*along-dz*s*out,home[1]+dz*along+dx*s*out];};
  const stop=[at(-1,3.2,laneOf(-1)),f.at(-S*.92,-S*.62),f.at(-S*.92,S*.62),at(1,3.2,laneOf(1))];
  const screen=runFence({points:stop,style:'backstop',height:tall,colour:'galv'});
  if (screen) fences.push({...screen,home});
  const clearance={outer:[...stop,f.at(2.4,3.6),f.at(2.4,-3.6)],holes:[]};
  const dug=base*.5+1.5,end=base+(base>26?9:5),out=obs.outfield;
  // The outfield fence and each side fence meet where the side fence's own line reaches the outfield's.
  const wall=out?.fence?out.points.slice():null,meets=[null,null];
  if (wall && out.track) {
    const inner=wall.map(([x,z])=>{
      const dx=home[0]-x,dz=home[1]-z,k=out.track/Math.max(1,Math.hypot(dx,dz));
      return [x+dx*k,z+dz*k];
    });
    const band={outer:[...wall,...inner.reverse()],holes:[]};
    for (const q of meet(band,field)) regions.push({kind:'infield',...q,finish:soil});
  }
  if (wall) for (const s of [-1,1]) {
    const k=s<0?0:wall.length-1,j=s<0?1:wall.length-2,e=wall[k],o=wall[j],l=Math.hypot(e[0]-o[0],e[1]-o[1]) || 1,ext=[e[0]+(e[0]-o[0])/l*30,e[1]+(e[1]-o[1])/l*30];
    const poly=s<0?[ext,...wall]:[...wall,ext],p0=at(s,base,laneOf(s)),p1=at(s,170,laneOf(s));
    for (let i=1;i<poly.length && !meets[s<0?0:1];i++) {const x=cross(p0,p1,poly[i-1],poly[i]);if (x) meets[s<0?0:1]={x,i:s<0?Math.max(0,i-1):i-1};}
  }
  for (const s of [-1,1]) {
    const lane=laneOf(s),meet=meets[s<0?0:1];
    const [x,z]=at(s,dug,lane+1.2),[ix,iz]=at(s,dug,0),l=Math.hypot(ix-x,iz-z),yaw=yawZ((ix-x)/l,(iz-z)/l);
    const candidate={kind:'sport.dugout',x,z,yaw,roof:tile?null:undefined,variant:pitchScheme(pitch),box:[3.7,1.3],h:2.6,loose:true};
    const roof=teamRoof(tile,candidate),[dx,dz]=side(s);
    let centre=dug,extent=3.9;
    if (roof) {
      const along=(roof.x-home[0])*dx+(roof.z-home[1])*dz,outside=((roof.z-home[1])*dx-(roof.x-home[0])*dz)*s;
      if (along-roof.width/2>3 && along+roof.width/2<end && outside>roof.depth/2+2.5) {
        candidate.roof=roof;centre=along;extent=roof.width/2+.3;
      }
    }
    if (obs.shared && !wall && !candidate.roof) {
      if (!obs.lanes?.[s<0?0:1]) continue;
      // On little diamonds a sidewalk or a worn baseline can be the
      // strongest stripe. Require some raised returns along the stripe
      // where a metre survey resolves the ground beside it.
      const grid=tile?.lidar?.vehicles;
      if (base<20 && grid?.step===1 && grid.bare) {
        let seen=0,posts=0;
        for (let d=4;d<=base;d++) {
          let up=false,ground=false;
          for (let off=-1;off<=1;off++) {
            const [x,z]=at(s,d,lane+off);
            const i=Math.floor(x-grid.bounds[0]),j=Math.floor(z-grid.bounds[1]);
            if (i<0 || j<0 || i>=grid.cols || j>=grid.rows) continue;
            const k=i+j*grid.cols;
            up ||= grid.tall[k] || grid.car[k];
            ground ||= grid.bare[k];
          }
          if (ground) seen++;
          if (up) posts++;
        }
        if (seen>=8 && posts<3) continue;
      }
    }
    const gap=[centre-extent,centre+extent];
    if (gap[0]>4.4) fences.push(runFence({points:[at(s,3.2,lane),at(s,gap[0],lane)],style:'chain',height:2.4}));
    fences.push(runFence({points:[at(s,gap[1],lane),meet?meet.x:at(s,end,lane)],style:'chain',height:meet?(base>26?2.4:1.8):2.4,gate:meet?{at:.5,width:3}:null}));
    pieces.push(candidate,{kind:'sport.dugoutNet',x,z,yaw,variant:0,follows:true});
  }
  // Stands look at the plate from behind the wings: on complex fields, or wherever the picture shows them.
  for (const s of [-1,1]) for (let k=0;k<(base>26?2:1);k++) {
    const lane=laneOf(s),[x,z]=at(s,-1.5-k*4.9,lane+4.6);
    const [tx,tz]=at(s,-1.5-k*4.9,0),m=Math.hypot(tx-x,tz-z);
    pieces.push({kind:'sport.bleacher',x,z,yaw:yawZ((tx-x)/m,(tz-z)/m),variant:11,box:[2.4,1.7],h:2,loose:true,unseen:!big});
  }
  if (wall) {
    // The outfield fence from one side fence to the other.
    const [m0,m1]=meets,pts=[...(m0?[m0.x]:[]),...wall.slice(m0?m0.i:0,m1?m1.i+1:wall.length),...(m1?[m1.x]:[])];
    fences.push(runFence({points:pts,style:'chain',height:base>26?2.4:1.8}));
    if (base>26) for (const p of [pts[0],pts.at(-1)]) pieces.push({kind:'sport.foulPole',x:p[0],z:p[1],yaw:angle});
    if (big && obs.reach>80 && random()<.6) {
      const a=angle+(random()<.5?.35:-.35),r=Math.hypot(...((q)=>[q[0]-home[0],q[1]-home[1]])(wall[Math.min(13,wall.length-1)]))+5;
      pieces.push({kind:'sport.scoreboard',x:home[0]+Math.cos(a)*r,z:home[1]+Math.sin(a)*r,yaw:yawZ(-Math.cos(a),-Math.sin(a)),variant:pitchScheme(pitch),box:[2.8,.3],h:5,open:true,loose:true});
    }
  }
  if (pitch.lit) for (const s of [-1,1]) for (const along of [base*.35,base*2.1]) {
    const [x,z]=at(s,along,laneOf(s)+6),l=Math.hypot(home[0]+bx*base-x,home[1]+bz*base-z);
    pieces.push({kind:'sport.lightPole',x,z,yaw:yawZ((home[0]+bx*base-x)/l,(home[1]+bz*base-z)/l),box:[.3,.3],h:18,loose:true});
  }
  return {kind:'diamond',id:String(pitch.id),sport:'baseball',regions,paint,pieces,fences:fences.filter(Boolean),home,base,grass,clearance,sure:obs.sure,soft:true,big:big && !obs.shared};
}
const pitchScheme=p=>[0,4,5,6][hashPoint(...fixedOf(p.outer[0][0],p.outer[0][1],p.origin),2)%4];

/** Where segment a-b crosses segment c-d, or null. */
function cross(a,b,c,d) {
  const r=[b[0]-a[0],b[1]-a[1]],q=[d[0]-c[0],d[1]-c[1]],k=r[0]*q[1]-r[1]*q[0];
  if (Math.abs(k)<1e-9) return null;
  const t=((c[0]-a[0])*q[1]-(c[1]-a[1])*q[0])/k,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k;
  return t>=0 && t<=1 && u>=0 && u<=1?[a[0]+r[0]*t,a[1]+r[1]*t]:null;
}
