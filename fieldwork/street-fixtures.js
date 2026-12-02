import {contains,insidePolygon,overlaps} from './geography.js';

export const streetFixtureKinds=new Set(['stop','traffic_signals','bus_stop','bicycle_parking']);

function nearbyRoads(roads,[x,z]) {
  const area=[x-24,z-24,x+24,z+24];
  const segments=[];
  for (const road of roads) {
    if (road.bridge || !overlaps(road.box,area,road.width*.5)) continue;
    const {stations,width,walk}=road;
    for (let i=1;i<stations.length;i++) {
      const [a,b]=stations[i-1], [c,d]=stations[i];
      if (!overlaps([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)],area,width*.5)) continue;
      const length=Math.hypot(c-a,d-b);
      if (length<.1) continue;
      segments.push({a,b,length,dx:(c-a)/length,dz:(d-b)/length,half:width*.5,walk});
    }
  }
  return segments;
}

function nearest(point,segments,limit) {
  let selected;
  for (const segment of segments) {
    const {a,b,dx,dz,length}=segment;
    const along=Math.min(length,Math.max(0,(point[0]-a)*dx+(point[1]-b)*dz));
    const x=a+dx*along,z=b+dz*along;
    const distance=Math.hypot(point[0]-x,point[1]-z);
    if (distance>=limit) continue;
    limit=distance;
    selected={x,z,segment,distance};
  }
  return selected;
}

function supported(point,radius,bounds,areas,segments) {
  const [x,z]=point;
  for (const [a,b] of [[0,0],[-radius,0],[radius,0],[0,-radius],[0,radius]]) {
    const p=x+a,q=z+b;
    if (!contains(bounds,p,q) || areas.some(area=>contains(area.box,p,q) && insidePolygon(p,q,area))) return false;
  }
  return !segments.some(({a,b,length,dx,dz,half})=>{
    const along=Math.min(length,Math.max(0,(x-a)*dx+(z-b)*dz));
    return Math.hypot(x-a-dx*along,z-b-dz*along)<half+radius+.21;
  });
}

const bearing=(x,z)=>Math.atan2(x,-z)*180/Math.PI;

export function planStreetFixture(feature,vectors,bounds) {
  const {point,kind,orientation}=feature;
  if (!point) return null;
  const near=nearbyRoads(vectors.roads ?? [],point);
  const vehicle=near.filter(segment=>!segment.walk);
  const areas=[...(vectors.buildings ?? []),...(vectors.water ?? [])].filter(p=>overlaps(p.box,
    [point[0]-18,point[1]-18,point[0]+18,point[1]+18]));
  const road=nearest(point,vehicle,19);
  const valid=(p,radius,segments=vehicle)=>supported(p,radius,bounds,areas,segments);

  if (kind==='bicycle_parking') {
    const loops=Math.min(4,Math.max(1,Math.ceil((feature.capacity ?? 2)/2)));
    if (!valid(point,.51+(loops-1)*.36)) return null;
    const walkway=nearest(point,near.filter(segment=>segment.walk),6);
    const heading=Number.isFinite(orientation)?orientation : walkway?bearing(walkway.segment.dx,walkway.segment.dz) : 90;
    return {anchor:point,heading,loops,placement:'Mapped parking point'};
  }
  if (kind==='bus_stop') {
    if (!valid(point,.30)) return null;
    const heading=Number.isFinite(orientation)?orientation : road?bearing(point[0]-road.x,point[1]-road.z) : 90;
    return {anchor:point,heading,placement:'Mapped bus platform point'};
  }
  if (!road || road.distance>road.segment.half+3) return null;
  const {segment:{dx,dz,half}}=road;
  const isSignal=kind==='traffic_signals', radius=isSignal?.31:.34;
  const heading=bearing(dx,dz);
  if (valid(point,radius,near)) {
    const armSide=Math.sign((point[0]-road.x)*dz-(point[1]-road.z)*dx) || 1;
    return {anchor:point,heading,armSide,reach:half,placement:'Mapped roadside point'};
  }

  // Intersection nodes can be in the travel lane. Keep the source point in
  // diagnostics and fit one representative mount on clear nearby ground.
  const options=[];
  const approaches=isSignal?vehicle.map(segment=>nearest(point,[segment],segment.half+3)).filter(Boolean)
    .sort((a,b)=>a.distance-b.distance).slice(0,12):[road];
  for (const approach of approaches) {
    const {x,z,segment:{dx,dz,half}}=approach;
    const forward=bearing(dx,dz);
    for (const advance of [-2,2,-4,4,-6,6,-8,8,-11,11]) for (const side of [1,-1]) {
      for (const gap of isSignal?[.64,1.17,2.1]:[.92]) {
        const lateral=half+gap;
        const anchor=[x+dx*advance-dz*side*lateral,z+dz*advance+dx*side*lateral];
        if (!valid(anchor,radius,isSignal?vehicle:near)) continue;
        options.push({anchor,heading:forward+(advance>0?180:0),armSide:advance>0?side:-side,
          reach:lateral,distance:Math.hypot(point[0]-anchor[0],point[1]-anchor[1])+approach.distance*.56});
      }
    }
  }
  const choice=options.sort((a,b)=>a.distance-b.distance)[0];
  if (!choice) return null;
  return {...choice,placement:'Roadside fit near mapped control node'};
}

const gray='#797f7d', dark='#303532', white='#e3e4d8';
const stopLetters=[['###','#..','###','..#','###'],['###','.#.','.#.','.#.','.#.'],
  ['###','#.#','#.#','#.#','###'],['##.','#.#','##.','#..','#..']];

export function drawStreetFixture(feature,plan,model,support) {
  const {kind,height}=feature;
  if (kind==='bicycle_parking') {
    for (let i=0;i<plan.loops;i++) {
      const z=(i-(plan.loops-1)*.5)*.72;
      for (const x of [-.36,.36]) support(gray,x,z,.633,.032,.032,'pole');
      model('rackBend',gray,0,.78,z,1,1,1);
    }
    return 'Representative bicycle stands at the mapped parking point';
  }
  if (kind==='bus_stop') {
    const top=Math.max(2,Math.min(4,height ?? 2.7));
    support(gray,0,0,top,.067,.057);
    model('box',gray,-.051,top-.22,0,.04,.43,.306);
    model('box','#354f72',-.075,top-.22,0,.015,.398,.276);
    model('box',white,-.086,top-.194,0,.011,.148,.175);
    model('box','#354f72',-.095,top-.167,0,.011,.065,.124);
    for (const z of [-.057,.057]) model('box',white,-.086,top-.263,z,.012,.053,.035);
    return 'Representative transit sign at the mapped bus platform';
  }
  if (kind==='stop') {
    const center=Math.max(1.8,Math.min(4,height ?? 2.45));
    support(gray,0,0,center+.29,.066,.056);
    model('octagon',gray,-.046,center,0,.04,.376,.376);
    model('octagon',white,-.068,center,0,.016,.355,.355);
    model('octagon','#a63a34',-.078,center,0,.012,.330,.330);
    const cell=.039;
    for (const [letter,pattern] of stopLetters.entries()) for (const [row,line] of pattern.entries()) {
      for (const run of line.matchAll(/#+/g)) {
        const c=run.index+(run[0].length-1)*.5;
        model('placard',white,-.087,center+(2-row)*cell,(letter*4+c-7)*cell,1,cell,run[0].length*cell);
      }
    }
    return 'Representative stop sign associated with the mapped stop point';
  }
  const top=Math.max(4.75,Math.min(8,height ?? 5.95));
  const reach=Math.max(2.2,Math.min(9,(plan.reach ?? 3.4)+.85));
  const arm=plan.armSide*reach;
  const galvanized='#9da4a0',hood='#252923',housing='#353831';
  support(galvanized,0,0,top,.19,.19,'tapered');
  model('pole','#7d7971',0,.15,0,.32,.29,.32);
  model('box',galvanized,0,top-.11,arm*.43,.132,.146,Math.abs(arm)*.90);
  model('box',galvanized,0,top-.094,arm*.86,.084,.095,Math.abs(arm)*.36);
  const stations=reach>4.1?[arm*.46,arm*.90]:[arm*.92];
  for (const z of stations) {
    model('box',galvanized,0,top-.26,z,.075,.35,.086);
    model('box',housing,-.02,top-.57,z,.239,.89,.32);
    model('box',hood,-.143,top-.57,z,.04,.84,.284);
    for (const [i,tint] of ['#cd4730','#5f4a23','#2c5436'].entries()) {
      const y=top-.32-i*.248;
      model('axle',hood,-.19,y,z,.10,.116,.116);
      model('axle',tint,-.245,y,z,.016,.083,.083);
      model('box',hood,-.253,y+.092,z,.15,.039,.144);
    }
  }
  return 'Representative mast arm and signal heads fitted to a mapped traffic control';
}
