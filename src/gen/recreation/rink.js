// Plan: outdoor rinks. A rink of boards is a rounded rectangle at the size the picture or the map gives it: dasher boards with a kick
// plate and a cap rail, netting over the ends, players' boxes and doors on the side nearest the warming house or the path, goals,
// lights. In summer it is the slab the picture shows (or the lawn it floods); the ice, its lines and the snow banks come and go with
// env.uIce and env.uSnow in the shaders, so nothing is made again when the season turns. A pond or lawn skated on has no boards.
import {hashString,rng} from '../../core/rng.js';
import {areaOf,insideShape,makeFrame,rectFrame,yawZ} from './geometry.js';

/** Points round a rounded rectangle, counter-clockwise from the middle of the +v side: [{x,z,nx,nz,s,end}] (n outward). */
export function boardLine(f,r,panel=2.44) {
  const {hu,hv}=f,out=[],put=(u,v,nu,nv)=>{const [x,z]=f.at(u,v),nx=f.ux*nu-f.uz*nv,nz=f.uz*nu+f.ux*nv;out.push({x,z,nx,nz,u,v});};
  const straight=(u0,v0,u1,v1,nu,nv)=>{const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(l/panel));for (let k=0;k<n;k++) put(u0+(u1-u0)*k/n,v0+(v1-v0)*k/n,nu,nv);};
  const corner=(cu,cv,a0)=>{const n=Math.max(4,Math.ceil(r*Math.PI/2/1.25));for (let k=0;k<n;k++) {const a=a0+k/n*Math.PI/2;put(cu+Math.cos(a)*r,cv+Math.sin(a)*r,Math.cos(a),Math.sin(a));}};
  straight(hu-r,hv,-hu+r,hv,0,1);corner(-hu+r,hv-r,Math.PI/2);
  straight(-hu,hv-r,-hu,-hv+r,-1,0);corner(-hu+r,-hv+r,Math.PI);
  straight(-hu+r,-hv,hu-r,-hv,0,-1);corner(hu-r,-hv+r,Math.PI*1.5);
  straight(hu,-hv+r,hu,hv-r,1,0);corner(hu-r,hv-r,0);
  let s=0;
  out.forEach((p,i)=>{if (i) s+=Math.hypot(p.x-out[i-1].x,p.z-out[i-1].z);p.s=s;p.end=Math.abs(p.u)>hu-r-.01;});
  return out;
}
/** Kept for the catalogue: the ring of boards as points. */
export const boards=(f,r=Math.min(8.53,f.hv*.66))=>boardLine(f,r).map(p=>[p.x,p.z]);

/** Does a roof stand over it? */
export const roofed=(p,buildings)=>{const f=rectFrame(p.outer);return p.covered || buildings.some(b=>(b.minHeight ?? 0)<2 && insideShape(f.x,f.z,{outer:b.outer,holes:[]}));};

const CAPS=['#23478f','#9a1f2b','#1f3f6e','#2f6b3c'];
/**
 * obs from read-rink. near: {house:[x,z]|null, path:[x,z]|null} the warming house and the nearest path end.
 * -> recipe {kind:'rink', rink:{frame,r,boards,line,doors,...}} with pieces and regions; the build is rink-build.js.
 */
export function planRink(obs,near={}) {
  const {frame:f,id}=obs,random=rng(hashString(`rink ${id}`)),pieces=[],regions=[],r=Math.min(obs.r,f.hv*.66);
  const ring=obs.boards?boardLine(f,r).map(p=>[p.x,p.z]):obs.p.outer;
  const recipe={kind:'rink',id,sport:obs.hockey?'hockey':'skating',level:true,regions,paint:[],pieces,fences:[],soft:obs.soft};
  if (!obs.soft) regions.push({kind:'court',outer:ring,holes:[],finish:obs.finish ?? 'rink'});
  else recipe.pads=[{outline:{outer:ring,holes:[]},lift:0,maxSlope:.006,ease:3.5}];
  // Lines: a hockey sheet has them on most city rinks; a pleasure sheet never.
  const lines=obs.hockey && obs.boards?(random()<.7?2:1):0;
  recipe.rink={x:f.x,z:f.z,ux:f.ux,uz:f.uz,hu:f.hu,hv:f.hv,r,ring,boards:obs.boards,lines,ice:!obs.dry,cap:CAPS[Math.floor(random()*CAPS.length)],seed:random()};
  if (!obs.boards) return recipe;
  // The players' side faces the warming house, or the path, or else is any long side.
  const toward=near.house ?? near.path,side=toward?(f.local(...toward)[1]>=0?1:-1):random()<.5?1:-1;
  const doors=[],benches=[-.2,.2].map(t=>t*Math.min(f.hu*2,40));
  for (const u of benches) {
    const [x,z]=f.at(u,side*(f.hv+1.25));
    pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*side,-f.ux*side),box:[2.3,.4],h:.9,loose:true,sx:1.25});
    doors.push({u:u+(u<0?-2.6:2.6),side,width:.9});
  }
  // A wide gate at one end for the machine that clears the ice.
  doors.push({u:-f.hu+r+2.2,side:-side,width:3,shut:true});
  recipe.rink.doors=doors;recipe.rink.side=side;
  // Goals stand all year; a rink is played on in summer too.
  if (obs.hockey) {
    const goal=f.hu-3.35*Math.min(1,f.hu/30.5),facing=s=>yawZ(-s*f.ux,-s*f.uz);
    for (const s of [-1,1]) {
      const [x,z]=f.at(s*goal,0);
      pieces.push({kind:'sport.hockeyGoal',x,z,yaw:facing(s),box:[.95,.5],h:1.2,id:`goal${s}`,open:true,frame:true,hu:.92},{kind:'sport.hockeyNet',x,z,yaw:facing(s),variant:2,follows:true});
    }
  }
  // Lit along both long sides, unless the map's masts already light it.
  if (obs.lit || obs.hockey) for (const s of [-1,1]) for (const t of f.hu>26?[-.62,0,.62]:[-.5,.5]) {
    const [x,z]=f.at(t*f.hu,s*(f.hv+3.4));
    pieces.push({kind:'sport.courtLight',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[.15,.15],h:9.4,sy:1.33,loose:true,aim:f.at(t*f.hu*.7,-s*f.hv*.25)});
  }
  return recipe;
}

/** Warming house and path: a small building or a path end near the rink. */
export function nearRink(tile,f) {
  let house=null,best=70;
  for (const b of tile.vectors.nearBuildings) {
    const a=areaOf({outer:b.outer,holes:[]}),c=[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2],d=Math.hypot(c[0]-f.x,c[1]-f.z)-Math.hypot(f.hu,f.hv);
    if (a>15 && a<450 && d<best) {best=d;house=c;}
  }
  let path=null,far=40;
  for (const w of tile.vectors.paths) for (const p of [w.points[0],w.points.at(-1)]) {
    const [u,v]=f.local(...p),d=Math.hypot(Math.max(0,Math.abs(u)-f.hu),Math.max(0,Math.abs(v)-f.hv));
    if (d<far) {far=d;path=p;}
  }
  return {house,path};
}
export const rinkFrame=r=>makeFrame(r.x,r.z,r.ux,r.uz,r.hu,r.hv);
