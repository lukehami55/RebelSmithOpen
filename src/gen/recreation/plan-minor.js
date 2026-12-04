// Plan: the small games. Batting cages, bowling lawns, boules, archery, arenas, table tennis, dog parks, splash pads.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {areaOf,circleRing,cut,depthInside,grow,makeFrame,rectFrame,yawX,yawZ} from './geometry.js';
import {runFence} from './fence.js';

const base=(kind,p,sport,o={})=>({kind,id:String(p.id),sport,regions:[],paint:[],pieces:[],fences:[],...o});
const closed=ring=>[...ring,ring[0]];

/** A netted tunnel: posts, nets on every side and overhead. */
function cage(p,f) {
  const r=base('cage',p,'batting cage',{level:true}),H=3.6,n=Math.max(1,Math.round(f.hv*2/4.6)),w=f.hv*2/n;
  r.regions.push({kind:'court',outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[],finish:'turf-green'});
  for (let k=0;k<=n;k++) {
    const v=-f.hv+k*w;
    r.fences.push(runFence({points:[f.at(-f.hu,v),f.at(f.hu,v)],style:'cage',height:H,colour:'galv'}));
  }
  for (const s of [-1,1]) r.fences.push(runFence({points:[f.at(s*f.hu,-f.hv),f.at(s*f.hu,f.hv)],style:'cage',height:H,colour:'galv',gate:s<0?{at:.5/n,width:1}:null}));
  for (let k=0;k<n;k++) {
    const v=-f.hv+(k+.5)*w;
    r.paint.push({shape:[[0,0],[.215,.215],[.43,.215],[.43,-.215],[.215,-.215]].map(([a,b])=>f.at(f.hu-3.2-a,v+b)),color:'white'});
    const [x,z]=f.at(-f.hu+2.2,v);
    r.pieces.push({kind:'sport.pitchScreen',x,z,yaw:yawZ(f.ux,f.uz),box:[1.05,.2],h:2.1,r:0});
  }
  // The roof net needs finished heights, so it is drawn when the rest is.
  r.build=({fabric,tile,own})=>{
    const steps=Math.max(1,Math.round(f.hu*2/6));
    for (let i=0;i<steps;i++) {
      const a=-f.hu+f.hu*2*i/steps,b=-f.hu+f.hu*2*(i+1)/steps,q=[[a,-f.hv],[b,-f.hv],[b,f.hv],[a,f.hv]].map(([u,v])=>{const [x,z]=f.at(u,v);return [x,tile.height(x,z)+H,z];});
      if (own((q[0][0]+q[2][0])/2,(q[0][2]+q[2][2])/2)) fabric.quad(q[0],q[1],q[2],q[3],[[a,-f.hv],[b,-f.hv],[b,f.hv],[a,f.hv]],3);
    }
  };
  return r;
}
function lawn(p,f,sport) {
  const r=base('lawn',p,sport,{level:true}),inner=grow({outer:p.outer,holes:[]},-.6)[0];
  if (!inner) return null;
  r.regions.push({kind:'green',...inner,finish:'green'},...cut({outer:p.outer,holes:[]},inner).map(s=>({kind:'green',...s,finish:'playsand'})));
  r.borders=[{ring:p.outer,style:'timber'}];
  const rinks=sport==='croquet'?0:Math.max(1,Math.round(f.hv*2/5));
  for (let k=1;k<rinks;k++) r.paint.push({points:[f.at(-f.hu+1,-f.hv+k*f.hv*2/rinks),f.at(f.hu-1,-f.hv+k*f.hv*2/rinks)],width:.02,color:'chalk',wear:.1});
  return r;
}
function gravelCourt(p,f,sport) {
  const r=base('lane',p,sport,{level:true});
  r.regions.push({kind:'court',outer:p.outer,holes:[],finish:sport==='horseshoes'?'playsand':'gravel'});
  r.borders=[{ring:p.outer,style:'timber'}];
  if (sport==='horseshoes') for (const s of [-1,1]) {const [x,z]=f.at(s*Math.max(1,f.hu-1),0);r.pieces.push({kind:'sport.stake',x,z,yaw:0,r:0});}
  return r;
}
function archery(p,f) {
  const r=base('range',p,'archery'),n=Math.max(1,Math.min(6,Math.floor(f.hv*2/4)));
  for (let k=0;k<n;k++) {
    const [x,z]=f.at(f.hu-3,-f.hv+(k+.5)*f.hv*2/n);
    r.pieces.push({kind:'sport.archeryTarget',x,z,yaw:yawZ(-f.ux,-f.uz),box:[.7,.3],h:1.7,id:`target${k}`});
  }
  r.paint.push({points:[f.at(-f.hu+2,-f.hv+1),f.at(-f.hu+2,f.hv-1)],width:.1,color:'chalk',wear:.2});
  return r;
}
function arena(p,f) {
  const r=base('arena',p,'equestrian',{level:areaOf({outer:p.outer,holes:[]})<3500});
  r.regions.push({kind:'court',outer:p.outer,holes:[],finish:'playsand'});
  r.fences.push(runFence({points:closed(p.outer),style:'rail',height:1.35,gate:{at:.08,width:3.6}}));
  return r;
}
function tables(p,f) {
  const r=base('tables',p,'table tennis',{level:true}),nu=Math.max(1,Math.min(4,Math.floor(f.hu*2/5.5))),nv=Math.max(1,Math.min(3,Math.floor(f.hv*2/4)));
  r.regions.push({kind:'court',outer:p.outer,holes:[],finish:'concrete'});
  for (let i=0;i<nu;i++) for (let j=0;j<nv;j++) {
    const [x,z]=f.at(-f.hu+(i+.5)*f.hu*2/nu,-f.hv+(j+.5)*f.hv*2/nv);
    r.pieces.push({kind:'sport.tableTennis',x,z,yaw:yawX(f.ux,f.uz),box:[1.37,.76],h:.8,id:`table${i}${j}`});
  }
  return r;
}
function plain(p,sport,finish,border=null) {
  const r=base('pad',p,sport,{level:true});
  r.regions.push({kind:'court',outer:p.outer,holes:p.holes ?? [],finish});
  if (border) r.borders=[{ring:p.outer,style:border}];
  return r;
}
function gaga(p) {
  const r=plain(p,'gaga','playsand');
  r.fences.push(runFence({points:closed(p.outer),style:'wood',height:.75,colour:'cedar'}));
  return r;
}
function wallCourt(p,f) {
  const r=plain(p,'wall ball','concrete'),[x,z]=f.at(-f.hu+.15,0);
  r.build=({build,tile,own})=>{if (own(x,z)) {build.mark(`r:pad:${p.id}:wall`,'concrete');build.box(x,z,f.ux,f.uz,.12,Math.min(f.hv,6),tile.height(x,z)-.3,tile.height(x,z)+4.2,[.36,.35,.33],9);build.mark(null);}};
  r.solids=[{ring:makeFrame(x,z,f.ux,f.uz).rect(-.12,-Math.min(f.hv,6),.12,Math.min(f.hv,6)),h:4.2,material:'concrete',id:'wall'}];
  r.paint.push({points:[f.at(-f.hu+5,-f.hv+.5),f.at(-f.hu+5,f.hv-.5)],width:.05,color:'white',wear:0});
  return r;
}

/** One recipe for a pitch no larger kit plays on, or null. */
export function planMinor(p,tags) {
  const f=rectFrame(p.outer),area=areaOf({outer:p.outer,holes:p.holes ?? []}),has=(...names)=>tags.find(t=>names.includes(t));
  if (area<3) return null;
  if (has('baseball','softball','cricket_nets','cricket') && f.hu>4 && f.hu>f.hv*1.9 && f.hv<9 && area<700) return cage(p,f);
  if (has('bowls','croquet','lawn_bowls')) return lawn(p,f,has('bowls','croquet','lawn_bowls'));
  if (has('boules','bocce','petanque','horseshoes','horseshoe')) return gravelCourt(p,f,has('horseshoes','horseshoe')?'horseshoes':'boules');
  if (has('archery')) return f.hu>8?archery(p,f):null;
  if (has('equestrian','horse_riding','dressage')) return area>150?arena(p,f):null;
  if (has('table_tennis')) return tables(p,f);
  if (has('gaga','gaga_ball')) return gaga(p);
  if (has('handball','racquet','racquetball','wallball') && f.hu>4) return wallCourt(p,f);
  if (has('shuffleboard','four_square','hopscotch')) return plain(p,'games','concrete');
  if (has('bmx','mtb','cycling','pump_track') && area<9000) return plain(p,'bmx','infield-brown');
  if (has('long_jump') && area<200) return plain(p,'long jump','playsand','curb');
  if (has('golf','putting') && area<2500) return plain(p,'putting','green');
  return null;
}

/** A fenced run for dogs: the whole outline, broken where streets, lots and water cross it. */
export function planDogPark(p,blocked) {
  const area=areaOf({outer:p.outer,holes:[]}),r=base('dogPark',p,'dogs'),random=rng(hashPoint(...fixedOf(p.outer[0][0],p.outer[0][1],p.origin),91));
  if (area<250 || area>90000) return null;
  const run=runFence({points:closed(p.outer),style:'chain',height:1.5,colour:random()<.5?'black':'galv',gate:{at:.03,width:1.4},skip:blocked});
  if (run) r.fences.push(run);
  const inner=grow({outer:p.outer,holes:[]},-3)[0];
  if (inner) for (let k=0,made=0;k<40 && made<Math.min(4,1+area/2500);k++) {
    const i=Math.floor(random()*inner.outer.length),a=inner.outer[i],b=inner.outer[(i+1)%inner.outer.length],t=random(),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    if (blocked(x,z)) continue;
    const n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],s=depthInside(x+n[0],z+n[1],inner)>0?1:-1;
    r.pieces.push({kind:made%2?'site.bin':'site.bench',x,z,yaw:yawZ(n[0]*s,n[1]*s),variant:9,box:made%2?[.3,.3]:[.9,.3],h:.9,loose:true});
    made++;
  }
  return r;
}

/** Splash pad: coloured concrete with sprays. obs from read-playground. */
export function planSplash(obs) {
  const {shape,frame:f,area}=obs,random=rng(hashPoint(...fixedOf(f.x,f.z,obs.origin),67)),r={kind:'splash',id:obs.id,sport:'water',regions:[],paint:[],pieces:[],fences:[],level:true,outline:shape,scheme:obs.scheme ?? 2};
  const main=obs.finish && /blue|teal|red|green|tan/.test(obs.finish)?obs.finish:'splash-blue';
  const centre=grow(shape,-Math.min(1.6,Math.min(f.hu,f.hv)*.25)).sort((a,b)=>areaOf(b)-areaOf(a))[0];
  if (centre) r.regions.push({kind:'court',...centre,finish:main},...cut(shape,centre).map(s=>({kind:'court',...s,finish:'concrete'})));
  else r.regions.push({kind:'court',...shape,finish:main});
  const swirl={outer:circleRing(...f.at(f.hu*.2,0),Math.min(f.hu,f.hv)*.38,24),holes:[]};
  if (centre && area>90) {const q=r.regions.shift();r.regions.unshift(...cut(q,swirl).map(s=>({...q,...s})),{...q,...swirl,finish:main==='splash-blue'?'splash-sand':'splash-blue'});}
  const kinds=['play.sprayArch','play.sprayPost','play.sprayFlower','play.sprayBucket'],want=Math.max(3,Math.min(9,Math.round(area/26))),placed=[];
  for (const blob of obs.blobs ?? []) {
    if (placed.length>=want || !blob.hue || blob.area>14 || depthInside(blob.x,blob.z,shape)<1.4 ||
      placed.some(q=>Math.hypot(q[0]-blob.x,q[1]-blob.z)<2.6)) continue;
    placed.push([blob.x,blob.z]);
    r.pieces.push({kind:blob.long>2.2?'play.sprayArch':'play.sprayFlower',x:blob.x,z:blob.z,yaw:yawX(blob.ux,blob.uz),variant:r.scheme,r:.2,h:2.2});
  }
  for (let k=0;k<80 && placed.length<want;k++) {
    const [x,z]=f.at((random()*2-1)*f.hu,(random()*2-1)*f.hv);
    if (depthInside(x,z,shape)<2 || placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<2.6)) continue;
    placed.push([x,z]);
    const kind=area>140 && placed.length===1?'play.sprayBucket':kinds[placed.length%3];
    r.pieces.push({kind,x,z,yaw:random()*6.28,variant:r.scheme,r:kind==='play.sprayArch'?.15:.2,h:2.2,id:`spray${placed.length}`});
  }
  return r;
}
