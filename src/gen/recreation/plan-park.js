// Plan: sparse park furniture and mapped docks. Mapped objects win; the rest is rule-based.
import {hashPoint,hashString,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {samples,lengthOf} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {areaOf,boxesOverlap,depthInside,insideShape,lineDistance,makeFrame,yawX,yawZ} from './geometry.js';
import {findRoofs} from './read-roofs.js';
import {schemeSlot} from './read-play-pieces.js';

const PARK=/^(park|recreation_ground|garden|village_green)$/;

/**
 * site: {open(x,z,r) -> true where furniture may stand, canopy(x,z) -> true under trees}
 * taken: boxes already used by other recipes; playgrounds: recipes to gather round.
 */
export function planParks(tile,{open,taken,playgrounds}) {
  const pieces=[],bounds=tile.bounds,parks=tile.vectors.land.filter(p=>PARK.test(p.kind) && areaOf(p)>2500 && overlaps(p.box,bounds));
  const own=(x,z)=>x>=bounds[0] && x<bounds[2] && z>=bounds[1] && z<bounds[3],used=taken.slice();
  for (const q of [...(tile.streetPlan?.shade ?? []),...(tile.streetPlan?.stands ?? [])]) used.push({...q,hu:q.width/2,hv:q.depth/2});
  const free=b=>used.every(p=>!boxesOverlap(b,p,.8));
  const stand=(kind,x,z,yaw,hu,hv,o={})=>{
    const b={x,z,ux:Math.cos(yaw),uz:-Math.sin(yaw),hu,hv};
    if (!own(x,z) || !free(b)) return false;
    for (const [a,c] of [[0,0],[hu,hv],[-hu,hv],[hu,-hv],[-hu,-hv]]) {const p=makeFrame(x,z,b.ux,b.uz).at(a,c);if (!open(p[0],p[1],.3)) return false;}
    used.push(b);
    pieces.push({kind,x,z,yaw,box:[hu*.9,hv*.9],h:.9,...o});
    return true;
  };
  // Mapped furniture. Benches and bins already drawn by the street kit are not repeated here.
  const inPark=(x,z)=>parks.find(p=>insideShape(x,z,p));
  const near=(list,x,z,r)=>list.some(p=>Math.hypot(p.x-x,p.z-z)<r);
  const benches=[];
  for (const path of tile.vectors.paths) {
    if (path.sidewalk || path.crosswalk || path.bridge || !overlaps(path.box,bounds) || lengthOf(path.points)<30) continue;
    const random=rng(hashString(String(path.id))),spacing=85,offset=random()*spacing;
    for (const s of samples(path.points,5)) {
      if ((s.s+offset)%spacing>=5) continue;
      const side=random()<.5?-1:1,x=s.x-s.dz*side*1.75,z=s.z+s.dx*side*1.75;
      if (!inPark(x,z) || near(benches,x,z,45)) continue;
      const yaw=yawZ(s.dz*side,-s.dx*side);
      if (!stand('site.bench',x,z,yaw,.95,.4,{variant:8+hashPoint(...fixedOf(path.points[0][0],path.points[0][1],tile.origin))%3})) continue;
      benches.push({x,z});
      if (random()<.45) {const b=[x+s.dx*1.7,z+s.dz*1.7];stand('site.bin',b[0],b[1],yaw,.3,.3,{variant:8+Math.floor(random()*2)});}
    }
  }
  // A named park has its sign where a path comes in from a street.
  const signs=[];
  for (const path of tile.vectors.paths) {
    if (path.bridge || path.crosswalk || !overlaps(path.box,bounds)) continue;
    for (let i=1;i<path.points.length;i++) {
      const [a,b]=[path.points[i-1],path.points[i]],pa=inPark(...a),pb=inPark(...b);
      if (Boolean(pa)===Boolean(pb) || !(pa ?? pb).name || areaOf(pa ?? pb)<6000) continue;
      let [p,q]=pa?[a,b]:[b,a];
      for (let k=0;k<9;k++) {const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if (inPark(...m)) p=m;else q=m;}
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,dx=(pa?-1:1)*(b[0]-a[0])/l,dz=(pa?-1:1)*(b[1]-a[1])/l,x=p[0]+dx*4-dz*3.2,z=p[1]+dz*4+dx*3.2;
      const street=tile.vectors.roads.some(w=>w.cls!=='service' && !w.bridge && x>w.box[0]-30 && x<w.box[2]+30 && z>w.box[1]-30 && z<w.box[3]+30 && lineDistance(x,z,w.points)<28);
      if (!street || near(signs,x,z,130)) continue;
      if (stand('site.parkSign',x,z,yawZ(-dx,-dz),1.5,.3,{variant:[9,10,4][hashPoint(...fixedOf(p[0],p[1],tile.origin))%3],h:1.4})) signs.push({x,z});
    }
  }
  // Picnic ground beside each playground: a shelter in larger parks, tables, a grill, a rack, a sign.
  for (const g of playgrounds) {
    const random=rng(hashPoint(...fixedOf(g.frame.x,g.frame.z,tile.origin),81)),reach=Math.max(g.frame.hu,g.frame.hv),park=inPark(g.frame.x,g.frame.z),big=park && areaOf(park)>15000;
    const ring=(min,max,tries,use)=>{for (let k=0;k<tries;k++) {const a=random()*Math.PI*2,r=reach+min+random()*(max-min);if (use(g.frame.x+Math.cos(a)*r,g.frame.z+Math.sin(a)*r,a)) return true;}return false;};
    const axis=yawX(g.frame.ux,g.frame.uz);
    // Shelters are read from the picture (below); only where there is no picture is one supposed.
    if (!tile.imagery && big && random()<.55 && !tile.streetPlan?.shade.some(q=>Math.hypot(q.x-g.frame.x,q.z-g.frame.z)<reach+25)) ring(9,24,26,(x,z)=>depthInside(x,z,park)>8 && stand('site.shelter',x,z,axis,4.4,3.4,{variant:[0,1,4,9][Math.floor(random()*4)],h:2.6,open:true}) && [-1.9,1.9].every(u=>{const p=makeFrame(x,z,g.frame.ux,g.frame.uz).at(u,0);pieces.push({kind:'site.picnicTable',x:p[0],z:p[1],yaw:axis+Math.PI/2,dy:.07,variant:9,box:[.9,.75],h:.75});return true;}));
    for (let k=0;k<(big?3:1);k++) ring(4,15,16,(x,z)=>(!park || depthInside(x,z,park)>3) && stand('site.picnicTable',x,z,axis+(random()-.5)*.5,1,.9,{variant:8+Math.floor(random()*3),h:.75}) && (random()<.4?stand('site.grill',x+2.2,z+.6,axis,.3,.3,{h:1}):true));
    ring(1.6,3.5,24,(x,z,a)=>stand('play.ruleSign',x,z,yawZ(Math.cos(a),Math.sin(a)),.5,.1,{variant:g.scheme,h:1.7}));
    if (random()<.5) ring(2,6,18,(x,z)=>stand('site.bikeRack',x,z,axis,1.6,.5,{variant:11}));
    ring(1.5,5,20,(x,z)=>stand('site.bin',x,z,axis,.3,.3,{variant:9}));
  }
  // Roofs the picture shows: a gable shelter or a cloth canopy at the size and colour seen.
  for (const r of findRoofs(tile)) {
    if (!own(r.x,r.z) || !free({x:r.x,z:r.z,ux:r.ux,uz:r.uz,hu:r.long/2,hv:r.short/2})) continue;
    used.push({x:r.x,z:r.z,ux:r.ux,uz:r.uz,hu:r.long/2,hv:r.short/2});
    const variant=schemeSlot(r.cls==='dark' || r.cls==='black'?'grey':r.cls,3,r.cloth?6:9),yaw=yawX(r.ux,r.uz);
    if (r.cloth) pieces.push({kind:'site.canopy',x:r.x,z:r.z,yaw,sx:r.long/4.4,sz:r.short/4.4,variant,box:[r.long/2,r.short/2],h:3.4,open:true,colliderRing:null});
    else {
      pieces.push({kind:'site.shelter',x:r.x,z:r.z,yaw,sx:r.long/8.4,sz:r.short/6.4,variant,box:[r.long/2,r.short/2],h:2.6,open:true});
      if (r.long>5.5) for (const u of [-.22,.22]) {const p=makeFrame(r.x,r.z,r.ux,r.uz).at(u*r.long,0);pieces.push({kind:'site.picnicTable',x:p[0],z:p[1],yaw:yaw+Math.PI/2,dy:.07,variant:9,box:[.9,.75],h:.75});}
      // A grill stands outside a picnic shelter, with room to work on
      // every side. Keep it off paths, clear of other kit and inside the park.
      const park=inPark(r.x,r.z);
      if (park && r.long>5.5 && !near(pieces.filter(p=>p.kind==='site.grill'),r.x,r.z,14)) {
        const f=makeFrame(r.x,r.z,r.ux,r.uz);
        for (const s of [-1,1]) {
          const [x,z]=f.at(r.long*.27,s*(r.short*.5+3.4));
          if (depthInside(x,z,park)>2 && open(x,z,1.25) && stand('site.grill',x,z,yaw+(s<0?Math.PI:0),.46,.46,{h:1})) break;
        }
      }
    }
  }
  return {kind:'park',id:`park ${tile.key}`,regions:[],paint:[],pieces,fences:[]};
}

/** Docks and piers along mapped water. */
export function planDocks(tile) {
  const out=[];
  for (const f of tile.vectors.decks ?? tile.vectors.landmarks) {
    if (f.profile!=='deck' || f.kind==='footbridge' || f.type===1) continue;
    const width=f.width ?? (f.kind==='boardwalk'?2.2:f.kind==='pier'?2.4:1.5);
    const wet=(f.points ?? f.outer).some(([x,z])=>tile.vectors.water.some(w=>x>w.box[0]-3 && x<w.box[2]+3 && z>w.box[1]-3 && z<w.box[3]+3));
    if (!wet && f.kind!=='boardwalk') continue;
    out.push({kind:'dock',id:String(f.id),regions:[],paint:[],pieces:[],fences:[],dock:{id:f.id,points:f.points ?? null,outer:f.outer ?? null,holes:f.holes ?? [],width,surface:f.surface,floating:Boolean(f.floating),kind:f.kind,publicWalk:f.publicWalk}});
  }
  return out;
}
