import {contains,insidePolygon,surfaceHeight} from './geography.js';
import {concreteSurface,hasCorridorPaint,pavementLift,pavementShoulder,roadPaintMode,roadPoint,roadSection} from './roads.js';

// Carry the pavement offset and edge colour through every trim operation.
function clip(ring,distance) {
  if (!ring.length) return ring;
  const result=[];
  let a=ring.at(-1), da=distance(a);
  for (const b of ring) {
    const db=distance(b);
    if ((da>=0)!==(db>=0)) {
      const t=da/(da-db);
      result.push(a.map((value,i)=>value+(b[i]-value)*t));
    }
    if (db>=0) result.push(b);
    a=b;da=db;
  }
  return result;
}

function emitShadedTriangle(buffer,vertices,shade,normalAt,sign,depth=0) {
  const [a,b,c]=vertices;
  const distance=(p,q)=>(p[0]-q[0])**2+(p[2]-q[2])**2;
  const ab=distance(a,b),bc=distance(b,c),ca=distance(c,a);
  if (depth===7 || Math.max(ab,bc,ca)<=3.24) {
    buffer.triangle(a,b,c,vertices.map(([x,,z])=>shade(x,z)),null,
      vertices.map(([x,,z])=>normalAt(x,z).map(n=>n*sign)));
    return;
  }
  // Subdivide within the same DEM face so the extra tint samples cannot
  // change the overlay's height relative to the ground.
  const midpoint=(p,q)=>p.map((value,i)=>(value+q[i])*.5);
  let first,second;
  if (ab>=bc && ab>=ca) {
    const m=midpoint(a,b);first=[a,m,c];second=[m,b,c];
  } else if (bc>=ca) {
    const m=midpoint(b,c);first=[a,b,m];second=[a,m,c];
  } else {
    const m=midpoint(c,a);first=[a,b,m];second=[m,b,c];
  }
  emitShadedTriangle(buffer,first,shade,normalAt,sign,depth+1);
  emitShadedTriangle(buffer,second,shade,normalAt,sign,depth+1);
}

function emit(ring,level,coating,verge,buffer,normalAt,textureCoordinates,offsetAt) {
  if (ring.length<3) return;
  const vertices=ring.map(([x,z,offset])=>{
    const ground=level(x,z);
    return [x,ground+(offsetAt ? offsetAt(ground,offset) : offset),z];
  });
  const colors=verge ? ring.map(p=>coating.clone().lerp(verge,p[3])) : null;
  const normals=normalAt && ring.map(([x,z])=>normalAt(x,z));
  const uv=textureCoordinates && ring.map(([x,z])=>textureCoordinates(x,z));
  const [ax,az]=ring[0];
  for (let i=1;i<ring.length-1;i++) {
    const [bx,bz]=ring[i], [cx,cz]=ring[i+1];
    const winding=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
    if (Math.abs(winding)<1e-8) continue;
    // Match the face winding so the visible side keeps its upward normal.
    const sign=Math.sign(winding);
    if (typeof coating==='function') {
      emitShadedTriangle(buffer,[vertices[0],vertices[i],vertices[i+1]],coating,normalAt,sign);
      continue;
    }
    buffer.triangle(vertices[0],vertices[i],vertices[i+1],colors ? [colors[0],colors[i],colors[i+1]] : coating,
      uv && [uv[0],uv[i],uv[i+1]],normals && [normals[0],normals[i],normals[i+1]].map(normal=>normal.map(n=>n*sign)));
  }
}

export function groundContact(terrain,buffer,coating,verge,smooth=!verge,tolerance=0,offsetAt) {
  const {bounds:[w,n,e,s],side,heights}=terrain;
  const cells=side-1, dx=(e-w)/cells,dz=(s-n)/cells;
  const level=(x,z)=>surfaceHeight(terrain,x,z);
  const normalAt=!smooth ? null : (x,z)=>{
    const west=Math.max(w,x-dx*.75),east=Math.min(e,x+dx*.75);
    const north=Math.max(n,z-dz*.75),south=Math.min(s,z+dz*.75);
    const riseX=(level(east,z)-level(west,z))/(east-west);
    const riseZ=(level(x,south)-level(x,north))/(south-north);
    const length=Math.hypot(riseX,1,riseZ);
    return [-riseX/length,1/length,-riseZ/length];
  };
  function nearlyPlanar(firstX,lastX,firstZ,lastZ) {
    const base=firstZ*side+firstX, origin=heights[base];
    const slopeX=heights[base+1]-origin,slopeZ=heights[base+side]-origin;
    let low=0,high=0;
    for (let row=firstZ;row<=lastZ+1;row++) for (let column=firstX;column<=lastX+1;column++) {
      const plane=origin+slopeX*(column-firstX)+slopeZ*(row-firstZ);
      const residual=heights[row*side+column]-plane;
      low=Math.min(low,residual);high=Math.max(high,residual);
      if (high-low>tolerance) return false;
    }
    return true;
  }
  return (strip,textureCoordinates)=>{
    const xs=strip.map(p=>p[0]),zs=strip.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    const firstX=Math.max(0,Math.floor((x0-w)/dx));
    const lastX=Math.min(cells-1,Math.floor((x1-w)/dx));
    const firstZ=Math.max(0,Math.floor((z0-n)/dz));
    const lastZ=Math.min(cells-1,Math.floor((z1-n)/dz));
    if (firstX>lastX || firstZ>lastZ) return;
    if (tolerance && nearlyPlanar(firstX,lastX,firstZ,lastZ)) {
      // Both the terrain and the simplified piece stay within one measured
      // residual range of the same plane.
      const inside=x0>=w && x1<=e && z0>=n && z1<=s;
      const ring=inside?strip:clip(clip(clip(clip(strip,p=>p[0]-w),p=>e-p[0]),p=>p[1]-n),p=>s-p[1]);
      emit(ring,level,coating,verge,buffer,normalAt,textureCoordinates,offsetAt);
      return;
    }
    if (firstX===lastX && firstZ===lastZ && x0>=w && x1<=e && z0>=n && z1<=s) {
      const left=w+firstX*dx,top=n+firstZ*dz;
      if (strip.every(([x,z])=>(x-left)/dx+(z-top)/dz<=1) ||
          strip.every(([x,z])=>(x-left)/dx+(z-top)/dz>=1)) {
        emit(strip,level,coating,verge,buffer,normalAt,textureCoordinates,offsetAt);
        return;
      }
    }
    for (let row=firstZ;row<=lastZ;row++) for (let column=firstX;column<=lastX;column++) {
      const left=w+column*dx,top=n+row*dz,right=left+dx,bottom=top+dz;
      const within=clip(clip(clip(clip(strip,p=>p[0]-left),p=>right-p[0]),p=>p[1]-top),p=>bottom-p[1]);
      // The two DEM triangles meet along this diagonal. Splitting there keeps
      // all pavement vertices and both contact edges on the rendered grade.
      const diagonal=p=>1-(p[0]-left)/dx-(p[1]-top)/dz;
      emit(clip(within,diagonal),level,coating,verge,buffer,normalAt,textureCoordinates,offsetAt);
      emit(clip(within,p=>-diagonal(p)),level,coating,verge,buffer,normalAt,textureCoordinates,offsetAt);
    }
  };
}

function pavementSections(road,widths,profile) {
  return road.stations.map((_,i)=>{
    const section=roadSection(road,i,widths);
    return profile(section.left,section.right).map(([offset,lift,blend])=>[...roadPoint(section,offset),lift,blend]);
  });
}

export function appendGroundPath(buffer,path,terrain,coating,verge,widths) {
  const drape=groundContact(terrain,buffer,coating,verge);
  const lift=pavementLift(path);
  const rows=pavementSections(path,widths,(left,right)=>[
    [-left-.16,.018,.86],[-left,lift,.09],[right,lift,.09],[right+.16,.018,.86],
  ]);
  let travelled=0;
  const sidewalk=path.sidewalk && concreteSurface(path);
  const finish=sidewalk?()=>[-2,-2]:null;
  const joint=sidewalk?groundContact(terrain,buffer,coating.clone().multiplyScalar(.54)):null;
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    for (let j=1;j<b.length;j++) drape([a[j-1],b[j-1],b[j],a[j]],j===2?finish:null);
    if (!joint) continue;
    const [x,z]=path.stations[i-1],[u,v]=path.stations[i],span=Math.hypot(u-x,v-z);
    const position=(row,t)=>[a[row][0]+(b[row][0]-a[row][0])*t,a[row][1]+(b[row][1]-a[row][1])*t,lift+.004,0];
    for (let d=Math.ceil((travelled+.03)/1.52)*1.52;d<travelled+span-.022;d+=1.52) {
      const start=(d-travelled-.011)/span,end=(d-travelled+.011)/span;
      joint([position(1,start),position(1,end),position(2,end),position(2,start)],finish);
    }
    travelled+=span;
  }
}

export function appendGroundRoad(buffer,road,terrain,coating,verge,widths,paintCenter,parking=[]) {
  const deck=groundContact(terrain,buffer,coating,null,true,.045);
  const shoulder=groundContact(terrain,buffer,coating,verge,false,.016);
  const precise=road.endJoins || road.junctionClearance?.length;
  const joinDeck=precise && groundContact(terrain,buffer,coating,null,true);
  const joinShoulder=precise && groundContact(terrain,buffer,coating,verge,false);
  const lift=pavementLift(road);
  const physicalPaint=hasCorridorPaint(road);
  const margin=pavementShoulder(road);
  const leftShoulder=!road.curbSides?.includes(-1),rightShoulder=!road.curbSides?.includes(1);
  const rows=pavementSections(road,widths,(left,right)=>[
    [-left-margin,.025,.9],[-left,lift,0],[right,lift,0],[right+margin,.025,.9],
  ]);
  const aisles=/^(service|driveway)$/.test(road.kind)?parking:[];
  const insideLot=(a,b)=>aisles.some(lot=>{
    const points=[a[0],a[3],b[0],b[3]];
    const middle=[(a[1][0]+a[2][0]+b[1][0]+b[2][0])*.25,(a[1][1]+a[2][1]+b[1][1]+b[2][1])*.25];
    points.push(middle);
    return points.every(([x,z])=>contains(lot.box,x,z) && insidePolygon(x,z,lot));
  });
  const gaps=[];
  if (road.junctionClearance?.length) {
    const distance=[24];
    for (let i=1;i<road.stations.length;i++) {
      const [x,z]=road.stations[i-1],[a,b]=road.stations[i];
      distance.push(distance.at(-1)+Math.hypot(a-x,b-z));
    }
    for (const [i,margin] of road.junctionClearance) gaps.push([distance[i]-margin,distance[i]+margin]);
  }
  let travelled=24;
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    const [x,z]=road.stations[i-1],[u,v]=road.stations[i];
    const length=Math.hypot(u-x,v-z),alongX=(u-x)/(length||1),alongZ=(v-z)/(length||1);
    // The mapped lot already supplies this continuous asphalt floor. Avoid a
    // second floating ribbon that would paint over the underlying stall rows.
    if (insideLot(a,b)) {
      travelled+=length;
      continue;
    }
    const marking=!physicalPaint && (paintCenter || road.oneway && road.lanes>=2) &&
      !gaps.some(([from,to])=>travelled<to && travelled+length>from);
    const travel=(sx,sz)=>(sx-x)*alongX+(sz-z)*alongZ+travelled;
    const lateral=(sx,sz)=>(sz-z)*alongX-(sx-x)*alongZ;
    const oneWayLanes=road.oneway && road.lanes>=2;
    const measure=!marking?null:oneWayLanes ? (sx,sz)=>{
      const offset=lateral(sx,sz);
      const left=widths?.[i-1]?.[0] ?? road.width*.5;
      const right=widths?.[i-1]?.[1] ?? road.width*.5;
      const lane=(offset+left)/(left+right)*road.lanes;
      return [lane,travel(sx,sz)+roadPaintMode.whiteLanes];
    } : (sx,sz)=>[lateral(sx,sz),travel(sx,sz)+roadPaintMode.doubleYellow];
    const meeting=i===1 && road.endJoins?.[0] || i===rows.length-1 && road.endJoins?.[1] ||
      gaps.some(([from,to])=>travelled<to+3.5 && travelled+length>from-3.5);
    const surface=meeting?joinDeck:deck, edge=meeting?joinShoulder:shoulder;
    surface([a[1],b[1],b[2],a[2]],measure);
    if (leftShoulder) edge([a[0],b[0],b[1],a[1]]);
    if (rightShoulder) edge([a[2],b[2],b[3],a[3]]);
    travelled+=length;
  }
}

export function appendGroundPolygon(buffer,faces,terrain,coating,lift) {
  const drape=groundContact(terrain,buffer,coating);
  for (const face of faces) drape(face.map(([x,z])=>[x,z,lift,0]));
}
