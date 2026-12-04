// Mini golf: a course beside a place of that category. Its carpets are found in the picture, since artificial turf is bright green
// (or teal felt) yet dead in infrared, which no lawn is. Each carpet seen is a hole: its own outline with a curb, a tee at one end
// of its length and a cup with a flag at the other, an obstacle on some. Where the picture shows one patch of course rather than
// carpets apart, holes are laid in rows inside it with paths and beds between. Nothing is placed where the picture shows no course.
import {hashString,rng} from '../../core/rng.js';
import {areaOf,boxInside,cut,grow,insideShape,makeFrame,rectFrame,yawX} from '../recreation/geometry.js';
import {components,patch} from '../recreation/evidence.js';
import {cellShapes} from '../golf/outline.js';
import {lifeless} from '../recreation/find-courts.js';
import {oncePerPicture} from '../ground/pixels.js';

const REACH=60,STEP=.5,OBSTACLES=['mini.windmill','mini.bridge','mini.rocks','mini.lighthouse','mini.rocks'];

function courseAt(tile,pl) {
  const f=makeFrame(pl.x,pl.z,1,0),p=patch(tile,f,REACH,REACH,STEP);
  if (!p) return null;
  const {cols,rows,rgb,ndvi,lum,n}=p,dead=lifeless(tile,pl.x,pl.z)+.07,mask=new Uint8Array(n),teal=new Uint8Array(n),origin=[pl.x-REACH,pl.z-REACH],field={cols,rows,step:STEP,origin};
  for (let o=0;o<n;o++) {
    const r=rgb[o*3],g=rgb[o*3+1],b=rgb[o*3+2];
    if (lum[o]<55 || ndvi[o]>=dead) continue;
    if (g>r*1.12 && g>b*1.02) mask[o]=1;
    else if (b>r*1.12 && g>r*1.12) {mask[o]=1;teal[o]=1;}
  }
  // Carpets apart: long narrow pieces of a few square metres to a few tens, clustered about the place.
  const pieces=components(mask,cols,rows,STEP,{min:12,diagonal:true,origin}).filter(c=>c.area>=3 && c.area<=90 && c.long>=2.5 && c.short>=.6 && c.short<=6 && Math.hypot(c.u-pl.x,c.v-pl.z)<REACH*.9);
  if (pieces.length>=5) {
    const mx=pieces.map(c=>c.u).sort((a,b)=>a-b)[pieces.length>>1],mz=pieces.map(c=>c.v).sort((a,b)=>a-b)[pieces.length>>1];
    const carpets=pieces.filter(c=>Math.hypot(c.u-mx,c.v-mz)<45).map(c=>{
      const outer=cellShapes(c.cells,field,.4).sort((a,b)=>areaOf(b)-areaOf(a))[0]?.outer;
      return outer && {outer,x:c.u,z:c.v,ux:c.ux,uz:c.uz,long:c.long,teal:c.cells.filter(o=>teal[o]).length>c.cells.length/2};
    }).filter(Boolean);
    if (carpets.length>=5) return {carpets};
  }
  // One patch: the carpets and the paths and beds between them, closed up.
  const best=components(mask,cols,rows,STEP,{min:200,diagonal:true,origin}).filter(c=>c.area>=60 && Math.hypot(c.u-pl.x,c.v-pl.z)<REACH*.8).sort((a,b)=>b.area-a.area)[0];
  if (!best) return null;
  const shape=cellShapes(best.cells,field,2.5).sort((a,b)=>areaOf(b)-areaOf(a))[0];
  if (!shape) return null;
  const hull=grow({outer:shape.outer,holes:[]},2.2)[0] ?? shape;
  return areaOf(hull)>250 && areaOf(hull)<9000?{area:{outer:hull.outer,holes:[]}}:null;
}

export function planMiniGolf(tile) {
  const out=[],v=tile.vectors;
  if (!tile.imagery) return out;
  const buildings=(v.built ?? v.nearBuildings).filter(b=>b.outer),parking=v.parkingFar ?? v.parking;
  // Two names on one course (a business and its course, mapped twice) make one course: the first by id takes the carpets.
  const taken=[];
  for (const pl of (v.golfPlaces ?? []).filter(p=>/miniature_golf/.test(p.category)).sort((a,b)=>String(a.id)<String(b.id)?-1:1)) {
    if (pl.x<tile.padded[0]-REACH || pl.x>tile.padded[2]+REACH || pl.z<tile.padded[1]-REACH || pl.z>tile.padded[3]+REACH) continue;
    const seen=oncePerPicture(tile.imagery,`minigolf ${pl.id}`,[pl.x-REACH,pl.z-REACH,pl.x+REACH,pl.z+REACH],()=>courseAt(tile,pl));
    if (!seen) continue;
    const blockers=[...buildings,...parking].filter(q=>q.box[0]<pl.x+REACH && q.box[2]>pl.x-REACH && q.box[1]<pl.z+REACH && q.box[3]>pl.z-REACH).map(q=>({outer:q.outer,holes:[]}));
    const mine=seen.carpets?seen.carpets.map(c=>[c.x,c.z]):[[seen.area.outer[0][0],seen.area.outer[0][1]]];
    if (taken.some(([x,z])=>mine.some(([a,b])=>Math.hypot(a-x,b-z)<2))) continue;
    taken.push(...mine);
    if (seen.carpets) {const r=carpetCourse(pl,seen.carpets.filter(c=>!blockers.some(q=>insideShape(c.x,c.z,q))));if (r) out.push(r);continue;}
    const ground=cut(seen.area,...blockers).sort((a,b)=>areaOf(b)-areaOf(a))[0];
    if (!ground || areaOf(ground)<200) continue;
    const r=course(pl,ground);
    if (r) out.push(r);
  }
  return out;
}

function course(pl,ground) {
  const f=rectFrame(ground.outer),random=rng(hashString(`mini ${pl.id}`)),r={kind:'pad',id:`mini ${pl.id}`,sport:'mini golf',level:true,regions:[],paint:[],pieces:[],fences:[],borders:[]};
  const inner=grow(ground,-.6)[0] ?? ground,carpets=[];
  // Rows of holes across the course, each a carpet 1.3 m wide, some with a dogleg.
  const rowsN=Math.max(1,Math.floor((f.hv*2-1)/3.4));
  let hole=0;
  for (let k=0;k<rowsN && hole<18;k++) {
    const v=-f.hv+1.7+k*3.4;
    for (let u=-f.hu+1;u<f.hu-5 && hole<18;) {
      const len=6+random()*5,w=1.3,body={x:0,z:0,ux:f.ux,uz:f.uz,hu:len/2,hv:w/2},[x,z]=f.at(u+len/2,v);
      Object.assign(body,{x,z});
      if (boxInside(body,inner,.4)) {
        const ring=makeFrame(x,z,f.ux,f.uz).rect(-len/2,-w/2,len/2,w/2),dog=random()<.35;
        const shape={outer:ring,holes:[]};
        carpets.push(shape);
        r.regions.push({kind:'court',...shape,finish:random()<.85?'turf-light':'turf-blue'});
        r.borders.push({ring,style:'curb'});
        const s=random()<.5?-1:1,[tx,tz]=makeFrame(x,z,f.ux,f.uz).at(s*(len/2-.6),0),[ox,oz]=makeFrame(x,z,f.ux,f.uz).at(-s*(len/2-.6),0);
        r.paint.push({shape:Array.from({length:12},(_,q)=>[tx+Math.cos(q/12*6.283)*.054,tz+Math.sin(q/12*6.283)*.054]),color:'hole'});
        r.paint.push({shape:Array.from({length:8},(_,q)=>[ox+Math.cos(q/8*6.283)*.08,oz+Math.sin(q/8*6.283)*.08]),color:'white'});
        r.pieces.push({kind:'golf.puttFlag',x:tx,z:tz,yaw:random()*6.28,variant:[0,5,3,4][hole%4],r:0});
        if (hole%2===1 || dog) {const o=OBSTACLES[Math.floor(random()*OBSTACLES.length)],[bx,bz]=makeFrame(x,z,f.ux,f.uz).at(0,0);r.pieces.push({kind:o,x:bx,z:bz,yaw:yawX(f.ux,f.uz),variant:Math.floor(random()*4),box:[.5,.7],h:1.6,open:o!=='mini.rocks',r:0});}
        hole++;
      }
      u+=len+1.4;
    }
  }
  if (!hole) return null;
  // Between the holes: paved paths and planted beds.
  for (const q of cut(ground,...carpets.flatMap(c=>grow(c,.25)))) r.regions.push({kind:'court',...q,finish:random()<.5?'pavers':'flagstone'});
  return r;
}

/** A course of the carpets seen: each one a hole. */
function carpetCourse(pl,carpets) {
  if (carpets.length<5) return null;
  // Carpets apart lie on the ground as it is laid out, each on its own.
  const random=rng(hashString(`mini ${pl.id}`)),r={kind:'pad',id:`mini ${pl.id}`,sport:'mini golf',level:false,regions:[],paint:[],pieces:[],fences:[],borders:[]};
  carpets.slice(0,36).forEach((c,hole)=>{
    r.regions.push({kind:'court',outer:c.outer,holes:[],finish:c.teal?'turf-teal':'turf-light'});
    r.borders.push({ring:c.outer,style:'curb'});
    const f=makeFrame(c.x,c.z,c.ux,c.uz),s=random()<.5?-1:1,[tx,tz]=f.at(s*(c.long/2-.7),0),[ox,oz]=f.at(-s*(c.long/2-.7),0);
    if (!insideShape(tx,tz,{outer:c.outer,holes:[]}) || !insideShape(ox,oz,{outer:c.outer,holes:[]})) return;
    r.paint.push({shape:Array.from({length:12},(_,q)=>[tx+Math.cos(q/12*6.283)*.054,tz+Math.sin(q/12*6.283)*.054]),color:'hole'});
    r.paint.push({shape:Array.from({length:8},(_,q)=>[ox+Math.cos(q/8*6.283)*.08,oz+Math.sin(q/8*6.283)*.08]),color:'white'});
    r.pieces.push({kind:'golf.puttFlag',x:tx,z:tz,yaw:random()*6.28,variant:[0,5,3,4][hole%4],r:0});
    if (c.long>5.5 && hole%3===1) {const o=OBSTACLES[Math.floor(random()*OBSTACLES.length)];r.pieces.push({kind:o,x:c.x,z:c.z,yaw:yawX(c.ux,c.uz),variant:Math.floor(random()*4),box:[.5,.7],h:1.6,open:o!=='mini.rocks',r:0});}
  });
  return r;
}
