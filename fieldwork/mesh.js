import * as THREE from '../vendor/three.module.js';
import {contains, extent, insidePolygon, overlaps, surfaceHeight} from './geography.js';
import {concreteSurface,crossDirection,isGroundPath,isGroundRoad,paintsCenterline,pavementLift,roadPaintMode,roadPoint,roadSection} from './roads.js';
import {adaptiveTerrainIndexBands} from './terrain-detail.js';
import {mappedShoreEdges,plannedWater,waterSurfaceParts} from './water-geometry.js';
import {appendShoreBanks} from './shore-bank.js';
import {treeDetailGroup} from './tree-detail.js';
import {isClearTurf} from './canopy.js';
import {BALLFIELD_SOIL,isBallfield} from './surface-evidence.js';
import {commercialFacade,emitWindowRow,hasResidentialUse,lowRiseFacade} from './building-facade.js';
import {buildingFrontage} from './building-frontage.js';
import {WindowBuffer} from './building-detail.js';
import {spatialBins} from './spatial-bins.js';
import {residentialContext} from './residential-context.js';
import {appendGroundPath,appendGroundPolygon,appendGroundRoad} from './ground-pavement.js';
import {courtGrade} from './court-grade.js';
import {representativeLawnAppearance} from './lawn-appearance.js';
import {appendCompoundRoof,planCompoundRoof} from './compound-roof.js';
import {edgeRidge,mappedRoofProfile,rectangularRoof,roofOverhang,roofSplit} from './roof-geometry.js';
import {clipRing,triangles} from './polygon-geometry.js';
import {mineralGround,naturalGroundAt,naturalGroundColors} from './natural-ground.js';
import {parkingAsphalt,parkingStripeWidth,parkingSurfaceLift} from './parking-layout.js';

export {clipRing} from './polygon-geometry.js';
export {updateTreeDetail} from './tree-detail.js';

const tint=new THREE.Color();

export class MeshBuffer {
  constructor(textured=false) {
    this.positions=[];
    this.colors=[];
    this.uv=textured?[]:null;
  }
  triangle(a,b,c,color,uv,normals) {
    if (normals) {
      const [p,q,r]=normals;
      (this.normalOverrides ??= []).push([this.positions.length,[p[0],p[1],p[2],q[0],q[1],q[2],r[0],r[1],r[2]]]);
    }
    this.positions.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
    if (Array.isArray(color)) for (const tint of color) this.colors.push(tint.r,tint.g,tint.b);
    else if (color) {
      const {r,g,b}=color;
      this.colors.push(r,g,b,r,g,b,r,g,b);
    }
    if (this.uv) {
      if (uv) {
        const [p,q,r]=uv;
        this.uv.push(p[0],p[1],q[0],q[1],r[0],r[1]);
      } else this.uv.push(-1,-1,-1,-1,-1,-1);
    }
  }
  quad(a,b,c,d,color,uv,normals) {
    this.triangle(a,b,c,color,uv && [uv[0],uv[1],uv[2]],normals && [normals[0],normals[1],normals[2]]);
    this.triangle(a,c,d,color,uv && [uv[0],uv[2],uv[3]],normals && [normals[0],normals[2],normals[3]]);
  }
  flatPolygon(poly,height,color) {
    for (const tri of triangles(poly)) {
      const points=tri.map(([x,z])=>[x,height(x,z),z]);
      this.triangle(...points.reverse(),color);
    }
  }
  terrainPolygon(poly,terrain,lift,color) {
    appendGroundPolygon(this,triangles(poly),terrain,color,lift);
  }
  draped(poly,bounds,height,color,spacing=9,textureCoordinates) {
    this.drapedRings(triangles(poly).map(triangle=>clipRing(triangle,bounds)),height,color,spacing,textureCoordinates);
  }
  drapedRings(rings,height,color,spacing,textureCoordinates) {
    const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
    const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const split=(a,b,c,depth)=>{
      const ab=distance(a,b),bc=distance(b,c),ca=distance(c,a);
      if (Math.max(ab,bc,ca)<=spacing || depth>=12) {
        const tint=typeof color==='function' ? [color(...a),color(...c),color(...b)] : color;
        this.triangle([a[0],height(...a),a[1]],[c[0],height(...c),c[1]],[b[0],height(...b),b[1]],tint,
          textureCoordinates && [textureCoordinates(...a),textureCoordinates(...c),textureCoordinates(...b)]);
      } else if (ab>=bc && ab>=ca) {
        const p=mid(a,b);split(a,p,c,depth+1);split(p,b,c,depth+1);
      } else if (bc>=ca) {
        const p=mid(b,c);split(a,b,p,depth+1);split(a,p,c,depth+1);
      } else {
        const p=mid(c,a);split(a,b,p,depth+1);split(p,b,c,depth+1);
      }
    };
    for (const ring of rings) for (let i=1;i<ring.length-1;i++) split(ring[0],ring[i],ring[i+1],0);
  }
  mesh(material) {
    if (!this.positions.length) return null;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    if (this.colors.length) geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    if (this.uv) geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geo.computeVertexNormals();
    if (this.normalOverrides) {
      const target=geo.attributes.normal.array;
      for (const [offset,values] of this.normalOverrides) target.set(values,offset);
    }
    return new THREE.Mesh(geo,material);
  }
}

function polygonLookup(polygons,bounds) {
  const bins=spatialBins(bounds);
  for (const polygon of polygons) bins.add(polygon,polygon.box);
  return (x,z)=>bins.at(x,z).find(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
}

export function terrainMesh(data,material,vectors,detail) {
  const {bounds:[w,n,e,s],side,heights}=data;
  const p=[], colors=[], finishes=[];
  const lawn=new THREE.Color('#667c4c'), grass=new THREE.Color('#63764a'), woodland=new THREE.Color('#4e5c3b');
  const lawnSample={}, outdoor=new THREE.Color();
  const palette=new Map(Object.entries(naturalGroundColors).map(([kind,color])=>[kind,new THREE.Color(color)]));
  const hasNatural=Boolean(vectors.naturalGround?.length);
  const radius=Math.min(3.5,(e-w)/(side-1)*.78);
  const natural=naturalGroundAt(vectors.naturalGround,[w-radius,n-radius,e+radius,s+radius]);
  const wood=polygonLookup(vectors.woods,data.bounds),park=polygonLookup(vectors.land,data.bounds);
  const probes=[[0,0,.28],[-1,0,.12],[1,0,.12],[0,-1,.12],[0,1,.12],
    [-.71,-.71,.06],[.71,-.71,.06],[-.71,.71,.06],[.71,.71,.06]];
  const shade=new THREE.Color();
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const vertex=j*side+i;
    const x=w+i*(e-w)/(side-1), z=n+j*(s-n)/(side-1);
    p.push(x,heights[vertex],z);
    const isWood=wood(x,z), maintained=Boolean(park(x,z));
    const {r,g,b}=representativeLawnAppearance(x,z,{maintenanceClass:maintained?'lawn':'rough'},lawnSample);
    const color=isWood?woodland:outdoor.copy(maintained?lawn:grass).lerp(tint.setRGB(r,g,b),.69);
    let naturalWeight=0,mineralWeight=0,grain=0;
    shade.setRGB(0,0,0);
    // Integrate map coverage at terrain resolution to avoid stair steps at
    // diagonal boundaries. The underlying 3DEP surface is never resampled.
    if (hasNatural) for (const [a,b,weight] of probes) {
      const kind=natural(x+a*radius,z+b*radius), mineral=mineralGround(kind);
      const substrate=(!isWood || mineral) && palette.get(kind);
      if (!substrate) continue;
      shade.r+=substrate.r*weight;
      shade.g+=substrate.g*weight;
      shade.b+=substrate.b*weight;
      naturalWeight+=weight;
      mineralWeight+=mineral ? weight : 0;
      grain+=weight*(kind==='scrub'?.62:1);
    }
    colors.push(shade.r+color.r*(1-naturalWeight),shade.g+color.g*(1-naturalWeight),shade.b+color.b*(1-naturalWeight));
    finishes.push(grain,mineralWeight);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(finishes,2));
  const {indices,ranges}=detail ?? adaptiveTerrainIndexBands(data,vectors);
  geometry.setIndex(new THREE.BufferAttribute(indices.slice(0,ranges[0].count),1));
  geometry.computeVertexNormals();
  geometry.setIndex(new THREE.BufferAttribute(indices,1));
  geometry.setDrawRange(0,ranges[0].count);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData.terrainDetail={ranges,level:0};
  mesh.receiveShadow=true;
  return mesh;
}

export function hash(seed) {
  const n=Math.sin(seed*78.233+17.713)*43758.5453;
  return n-Math.floor(n);
}

function roofFor(footprint,area,wallHeight,salt,contextual,ridge) {
  const shape=footprint.roofShape || (ridge ? 'gabled' : contextual && (hash(salt+19)<.6?'gabled':'hipped'));
  if (wallHeight<2.8 ||
      (shape ? !['gabled','hipped','pyramidal'].includes(shape) : area>340 || wallHeight<3.6 || hash(salt+6)<.16)) return null;
  const frame=rectangularRoof(ridge ? {...footprint,roofOrientation:ridge.orientation} : footprint);
  if (!frame) return null;
  const {a,b,c,d,span,width}=frame;
  const pitch=Math.min(footprint.roofHeight || width*.24,wallHeight*.66,footprint.roofShape ? 18 : 2.85);
  const endA=[(a[0]+d[0])*.5,(a[1]+d[1])*.5], endB=[(b[0]+c[0])*.5,(b[1]+c[1])*.5];
  const inset=shape==='pyramidal' ? .5 : shape==='hipped' ? Math.min(.46,width*.42/span) : 0;
  const ridgeA=endA.map((v,i)=>v+(endB[i]-v)*inset), ridgeB=endB.map((v,i)=>v+(endA[i]-v)*inset);
  return {...frame,pitch,ridgeA,ridgeB,inset};
}

function appendMappedRoof(roofs,walls,footprint,profile,roofColor,wallColor) {
  const {eaves,level,crossing}=profile;
  const position=([x,z])=>[x,level([x,z]),z];
  const rim=roofColor.clone().multiplyScalar(.94);
  for (const triangle of triangles(footprint)) {
    for (const side of crossing?[1,-1]:[1]) {
      const region=roofSplit(triangle,crossing,side);
      if (region.length<3) continue;
      const [a,...edge]=region.map(position);
      for (let i=1;i<edge.length;i++) roofs.triangle(a,edge[i],edge[i-1],side===1?roofColor:rim);
    }
  }
  const fascia=wallColor.clone().multiplyScalar(.76);
  const bottom=eaves-.14,lower=([x,y,z])=>[x,y-.11,z];
  for (const ring of [footprint.outer,...footprint.holes]) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],ridge=edgeRidge(a,b,crossing);
    const outline=ridge?[a,ridge,b]:[a,b];
    for (let j=1;j<outline.length;j++) {
      const p=position(outline[j-1]),q=position(outline[j]);
      const lo=lower(p),hi=lower(q);
      walls.quad([p[0],bottom,p[2]],[q[0],bottom,q[2]],hi,lo,wallColor);
      walls.quad(lo,hi,q,p,fascia);
    }
  }
}

function appendRoofEaves(roofs,walls,roof,eaves,peak,roofColor,wallColor,lip) {
  const {a,b,c,d,inset,width,pitch}=roof;
  const inner=[a,b,c,d],outer=roofOverhang(inner,lip),ring=[];
  const drop=Math.min(.17,2*pitch*lip/width);
  for (let i=0;i<4;i++) {
    const [x,z]=inner[i],[u,v]=outer[i];
    ring.push([[x,eaves,z],[u,eaves-drop,v]]);
    if (!inset && i%2===1) {
      const ridge=i===1?roof.ridgeB:roof.ridgeA;
      const next=outer[(i+1)%4];
      ring.push([[ridge[0],peak,ridge[1]],[(u+next[0])*.5,peak,(v+next[1])*.5]]);
    }
  }
  const depth=.125;
  const lower=([x,y,z])=>[x,y-depth,z];
  const fascia=roofColor.clone().multiplyScalar(.67),soffit=wallColor.clone().multiplyScalar(.72);
  for (let i=0;i<ring.length;i++) {
    const [innerA,outerA]=ring[i],[innerB,outerB]=ring[(i+1)%ring.length];
    roofs.quad(innerA,innerB,outerB,outerA,roofColor);
    walls.quad(outerA,outerB,lower(outerB),lower(outerA),fascia);
    walls.quad(lower(outerA),lower(outerB),lower(innerB),lower(innerA),soffit);
  }
}

function appendHipRoof(roof,footprint,area,height,roofY,color,contextual) {
  const {outer,holes,roofShape,roofHeight}=footprint;
  if (footprint.part || footprint.minHeight>.2 || holes.length || outer.length<5 || outer.length>16 ||
      area<60 || area>(contextual?500:410) || height<3.5 || height>9.5 ||
      (roofShape ? roofShape!=='hipped' : !contextual && !hasResidentialUse(footprint))) return null;

  const edges=outer.map(([x,z],i)=>{
    const [nx,nz]=outer[(i+1)%outer.length];
    return {x,z,dx:nx-x,dz:nz-z,length:Math.hypot(nx-x,nz-z)};
  }).filter(edge=>edge.length>1e-4);
  if (edges.length<5) return null;
  const longest=edges.reduce((a,b)=>a.length>=b.length?a:b);
  const ux=longest.dx/longest.length,uz=longest.dz/longest.length;
  const aligns=({dx,dz,length})=>Math.min(Math.abs(dx*ux+dz*uz),Math.abs(dz*ux-dx*uz))/length<.12;
  const totalLength=edges.reduce((sum,e)=>sum+e.length,0);
  const alignedLength=edges.reduce((sum,e)=>sum+(aligns(e)?e.length:0),0);
  if (totalLength-alignedLength>Math.min(3,totalLength*.075)) return null;

  const distance=(x,z)=>{
    let nearest=Infinity;
    for (const edge of edges) {
      const {dx,dz,length}=edge;
      const px=x-edge.x,pz=z-edge.z;
      const fraction=Math.max(0,Math.min(1,(px*dx+pz*dz)/(length*length)));
      const offsetX=px-dx*fraction,offsetZ=pz-dz*fraction;
      // Distance along the building's axes makes a square hip at each corner.
      nearest=Math.min(nearest,Math.max(Math.abs(offsetX*ux+offsetZ*uz),Math.abs(offsetZ*ux-offsetX*uz)));
    }
    return Math.max(0,nearest-1e-8);
  };
  const sampled=new MeshBuffer();
  sampled.draped(footprint,footprint.box,distance,null,1.65);
  let ridge=0;
  for (let i=1;i<sampled.positions.length;i+=3) ridge=Math.max(ridge,sampled.positions[i]);
  if (ridge<1.45) return null;
  const pitch=roofHeight ? Math.min(roofHeight,height*.63) : Math.min(2.6,height*.36,ridge*.46);
  const eaves=roofY-pitch;
  for (let i=0;i<sampled.positions.length;i+=9) {
    const point=index=>[sampled.positions[index],eaves+sampled.positions[index+1]/ridge*pitch,sampled.positions[index+2]];
    roof.triangle(point(i),point(i+3),point(i+6),color);
  }
  return eaves;
}

function footingProfile(a,b,terrain) {
  const {bounds:[west,north,east,south],side}=terrain;
  const limit=side-1;
  const grid=([x,z])=>[(x-west)*limit/(east-west),(z-north)*limit/(south-north)];
  const [startX,startZ]=grid(a), [endX,endZ]=grid(b);
  const cuts=[0,1];
  // Each cell has the same diagonal in surfaceHeight and the visible mesh.
  // Include its crossings so a long wall follows the grades between corners.
  const axes=[[startX,endX,limit],[startZ,endZ,limit],[startX+startZ,endX+endZ,2*limit]];
  for (const [start,end,max] of axes) {
    const first=Math.max(0,Math.ceil(Math.min(start,end)));
    const last=Math.min(max,Math.floor(Math.max(start,end)));
    if (start===end) continue;
    for (let station=first;station<=last;station++) {
      const fraction=(station-start)/(end-start);
      if (fraction>1e-7 && fraction<1-1e-7) cuts.push(fraction);
    }
  }
  cuts.sort((a,b)=>a-b);
  const profile=cuts.filter((fraction,i)=>!i || fraction-cuts[i-1]>1e-7).map(fraction=>{
    const x=a[0]+(b[0]-a[0])*fraction, z=a[1]+(b[1]-a[1])*fraction;
    return {x,z,y:surfaceHeight(terrain,x,z),fraction};
  });
  return profile.filter(({y,fraction},i)=>{
    const before=profile[i-1],after=profile[i+1];
    if (!before || !after) return true;
    const expected=before.y+(after.y-before.y)*(fraction-before.fraction)/(after.fraction-before.fraction);
    return Math.abs(y-expected)>.01;
  });
}

export function buildingsMesh(vectors,data,materials,roofRidges) {
  return buildingsMeshSteps(vectors,data,materials,Infinity,roofRidges).next().value;
}

function addShelterSupports(walls,roof,footprint,eaves,ground,tint,contacts) {
  const center=roof.a.map((value,i)=>(value+roof.c[i])*.5);
  for (const corner of [roof.a,roof.b,roof.c,roof.d]) {
    const run=Math.hypot(center[0]-corner[0],center[1]-corner[1]);
    const [x,z]=corner.map((value,i)=>value+(center[i]-value)*Math.min(.22,.32/run));
    const half=.105, box=[x-half,z-half,x+half,z+half];
    const outer=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]];
    if (!outer.every(point=>insidePolygon(...point,footprint))) continue;
    const bottom=Math.min(...outer.map(point=>ground(...point)))-.08;
    for (const [i,[x,z]] of outer.entries()) {
      const [a,b]=outer[(i+1)%outer.length];
      walls.quad([x,bottom,z],[a,bottom,b],[a,eaves,b],[x,eaves,z],tint);
    }
    contacts.push({footprint:{outer,holes:[],box},bottom,top:eaves,eaves,facets:null});
  }
}

export function* buildingsMeshSteps(vectors,data,materials,budget=Infinity,roofRidges=[]) {
  const walls=new MeshBuffer(true), roofs=new MeshBuffer();
  const windowBatches=new Map(),windowMeshes=[];
  const colors=['#d2c9b8','#c7bcab','#b09583','#a29c90','#dbd0b6','#b2b2a5'];
  const roofColors=['#4c4b46','#64645d','#5b6260','#4b4f48','#705f57','#7e7064'];
  const facadeColors={brick:'#a27d6c',wood:'#bbb099',stone:'#a09a8b',concrete:'#aaa79f',plaster:'#cdc4b2',stucco:'#cbbda5'};
  const renderedFootprints=[], residentialForms=new Map(), roofSpans=new Map(), facadeDetails=new Map();
  const roofDetails=new Map(),buildingContacts=[];
  const observedRidges=new Map(roofRidges.map(record=>[record.index,record]));
  const residential=residentialContext(vectors,data.bounds);
  const frontage=buildingFrontage(vectors,data.bounds);
  const playAreas=(vectors.courts ?? []).filter(area=>isBallfield(area) || /tennis|pickleball|basketball/.test(area.sport ?? ''));
  let rendered=0, detailedFacades=0, fittedHipRoofs=0, compoundRoofs=0;
  const ground=(x,z)=>surfaceHeight(data,x,z);
  let deadline=performance.now()+budget;
  for (const [index,b] of vectors.buildings.entries()) {
    if (index && performance.now()>=deadline) {
      yield;
      deadline=performance.now()+budget;
    }
    if (b.towerReplacement) continue;
    const {outer,holes,box}=b;
    const area=b.area ?? (box[2]-box[0])*(box[3]-box[1]);
    if (area<.25 || !Number.isFinite(area)) continue;
    const salt=box[0]*0.6+box[1]*1.3;
    const shelterFrame=/^(roof|shelter|pavilion)$/.test(b.kind) && !b.part && !b.hasParts &&
      (b.levels ?? 0)<2 && area>=10 && area<=350 && !holes.length ? rectangularRoof(b):null;
    const accessory=shelterFrame || /shed|barn|garage|dugout|storage/.test(b.kind) ||
      !b.kind && area<65 && (b.levels ?? 0)<2 && playAreas.some(field=>overlaps(field.box,box,6));
    const context=accessory?null:residential(b);
    let low=Infinity, high=-Infinity;
    for (const [x,z] of outer) {const h=ground(x,z);low=Math.min(low,h);high=Math.max(high,h);}
    const datum=(low+high)*.5;
    const minHeight=Math.min(229,b.minHeight || 0);
    const defaultHeight=shelterFrame ? 3.25+hash(salt)*.75 : accessory ? 2.4+hash(salt)*.65 : area>900 ? 6.7 : 3.4+hash(salt)*2.5;
    const h=Math.max(minHeight+.35,Math.min(230,b.height || minHeight+(b.levels*3.15 || defaultHeight)));
    const roofY=datum+h;
    const facade=Object.hasOwn(facadeColors,b.facadeMaterial) ? facadeColors[b.facadeMaterial] : '';
    const wallColor=tint.set(b.facadeColor || facade || colors[Math.floor(hash(salt+2)*colors.length)]).clone();
    const roofColor=tint.set(b.roofColor || roofColors[Math.floor(hash(salt+5)*roofColors.length)]).clone();
    const before=roofs.positions.length;
    const roofContext=context || hasResidentialUse(b);
    const baseRoof=roofFor(b,area,h-minHeight,salt,roofContext);
    const ridge=observedRidges.get(index);
    const useRidge=ridge && !b.roofShape && !b.roofOrientation && !b.part && !b.hasParts &&
      (ridge.orientation==='along' || ridge.orientation==='across') && ridge.confidence>=.80;
    const ridgeRoof=useRidge ? roofFor(b,area,h-minHeight,salt,roofContext,ridge) : null;
    // An observed direction does not establish a different eave height.
    if (ridgeRoof && !b.roofHeight) {
      ridgeRoof.pitch=baseRoof?.pitch ?? Math.min(ridgeRoof.pitch,Math.max(.35,h-minHeight-2.85));
    }
    const roof=ridgeRoof ?? baseRoof;
    if (roof && shelterFrame && !b.roofHeight) {
      // Keep headroom consistent with the open typology. A wide canopy
      // should not inherit the deep pitch of an enclosed house.
      roof.pitch=Math.min(roof.pitch,Math.max(.18,roofY-high-2.48));
    }
    const compound=roof?null:planCompoundRoof(b,area,h-minHeight,roofY,roofContext);
    const profile=roof || compound ? null : mappedRoofProfile(b,area,h-minHeight,roofY);
    const hipEaves=roof || profile || compound ? null : appendHipRoof(roofs,b,area,h-minHeight,roofY,roofColor,context);
    const fitted=context && (roof || compound || hipEaves!==null);
    if (hipEaves!==null) fittedHipRoofs++;
    const eaves=compound?.eaves ?? profile?.eaves ?? hipEaves ?? roofY-(roof?.pitch ?? 0);
    const up=(p,y)=>[p[0],y,p[1]];
    if (roof) {
      const {a,b,c,d,inset}=roof;
      const ridgeA=up(roof.ridgeA,roofY), ridgeB=up(roof.ridgeB,roofY);
      const [pa,pb,pc,pd]=[a,b,c,d].map(p=>up(p,eaves));
      if (inset===.5) {
        roofs.triangle(pa,ridgeA,pb,roofColor);
        roofs.triangle(pd,pc,ridgeA,roofColor);
      } else {
        roofs.quad(pa,ridgeA,ridgeB,pb,roofColor);
        roofs.quad(pd,pc,ridgeB,ridgeA,roofColor.clone().multiplyScalar(.92));
      }
      if (inset) {
        roofs.triangle(pa,pd,ridgeA,roofColor);
        roofs.triangle(pc,pb,ridgeB,roofColor);
      } else {
        walls.triangle(pa,pd,ridgeA,wallColor);
        walls.triangle(pc,pb,ridgeB,wallColor);
      }
    } else if (compound) {
      appendCompoundRoof(roofs,walls,compound,b,roofColor,wallColor);
      compoundRoofs++;
    } else if (profile) appendMappedRoof(roofs,walls,b,profile,roofColor,wallColor);
    else if (hipEaves===null) roofs.flatPolygon(b,()=>roofY,roofColor);
    if (before===roofs.positions.length) continue;
    let lip=0;
    if (roof && !b.part && !b.hasParts && minHeight<.2 && h<=13 && area<=520) {
      const depth=Math.min(.32,Math.max(.14,roof.width*.031));
      const [w,n,e,s]=box,clearance=depth*2.6;
      if (contains(data.bounds,w-clearance,n-clearance) && contains(data.bounds,e+clearance,s+clearance) &&
          !vectors.buildings.some(other=>other!==b && overlaps(box,other.box,clearance))) {
        lip=depth;
        appendRoofEaves(roofs,walls,roof,eaves,roofY,roofColor,wallColor,lip);
      }
    }
    if (profile || compound || lip || ridgeRoof) roofDetails.set(b.id,{id:b.id,box,source:b.source,profile:profile?b.roofShape:null,
      ...(compound?{compoundRoof:{parts:compound.parts,coverage:compound.coverage,basis:'footprint-fitted representative roof'}}:{}),
      roofHeight:roofY-eaves,eaveDepth:lip,...(ridgeRoof?{ridgeEvidence:{...ridge,
        changed:!baseRoof || baseRoof.inset!==0 || ridge.orientation==='across'}}:{})});
    if (!b.roofColor) roofSpans.set(index,[before,roofs.positions.length]);
    const foundation=wallColor.clone().multiplyScalar(.66), trim=wallColor.clone().multiplyScalar(.74);
    if (shelterFrame && eaves-low>=2.05 && eaves-high<=5.8) {
      const underside=eaves-.13;
      walls.flatPolygon(b,()=>underside,trim);
      for (const [i,[x,z]] of outer.entries()) {
        const [a,d]=outer[(i+1)%outer.length];
        walls.quad([x,underside,z],[a,underside,d],[a,eaves,d],[x,eaves,z],trim);
      }
      addShelterSupports(walls,shelterFrame,b,underside,ground,foundation,buildingContacts);
      buildingContacts.push({footprint:{outer,holes,box},bottom:underside,top:roofY,eaves,
        facets:roof || profile || compound || hipEaves!==null?Float32Array.from(roofs.positions.slice(before,roofs.positions.length)):null});
      roofDetails.set(b.id,{...roofDetails.get(b.id),id:b.id,box,source:b.source,openShelter:true});
      rendered++;
      renderedFootprints.push(b);
      continue;
    }
    const raised=minHeight>.2;
    const sill=Math.min(eaves-.2,datum+(raised ? minHeight+.12 : .44));
    const hasLowRiseDetail=h<=10 && (fitted || lowRiseFacade(b,area,roof || profile || compound,accessory));
    const style=!accessory && (commercialFacade(b,area,h) ?? (hasLowRiseDetail?'house':null));
    const siding=style==='house' && (!b.facadeMaterial || /^(wood|siding|vinyl)$/.test(b.facadeMaterial));
    const facing=style ? Math.sign(outer.reduce((sum,[x,z],i)=>{
      const [nx,nz]=outer[(i+1)%outer.length];
      return sum+x*nz-z*nx;
    },0)) : 0;
    const frontEdge=facing ? frontage(b,style,facing,context?.frontEdge) : -1;
    let windowBatch;
    if (facing) {
      const [w,n,e,s]=box;
      const tile=`${Math.floor((w+e)/192)},${Math.floor((n+s)/192)}`;
      windowBatch=windowBatches.get(tile);
      if (!windowBatch) {
        windowBatch=new WindowBuffer();
        windowBatches.set(tile,windowBatch);
      }
    }
    let windows=0, entry=false,entryPoint;
    for (const ring of [outer,...holes]) for (let i=0;i<ring.length;i++) {
      const start=ring[i], end=ring[(i+1)%ring.length];
      const [x,z]=start, [y,w]=end;
      const edgeLength=Math.hypot(y-x,w-z);
      if (!edgeLength) continue;
      if (raised) {
        const inset=datum+minHeight;
        walls.quad([x,inset,z],[y,inset,w],[y,sill,w],[x,sill,z],foundation);
      } else {
        const points=footingProfile(start,end,data);
        const foot=({x,y,z})=>[x,Math.min(y-.42,sill-.04),z];
        for (let j=1;j<points.length;j++) {
          const p=points[j-1],q=points[j];
          walls.quad(foot(p),foot(q),[q.x,sill,q.z],[p.x,sill,p.z],foundation);
        }
      }
      const height=eaves-.14-sill;
      const bays=Math.max(1,Math.round(edgeLength/(area>900?4.3:2.65)));
      const floors=Math.max(1,Math.min(b.levels || Math.round(height/2.9),Math.floor(height/2.2)));
      const physical=facing && ring===outer && edgeLength>=2.7;
      const isFront=physical && frontEdge===i;
      const openingSill=isFront ? Math.max(sill,Math.min(eaves-2.05,ground((x+y)*.5,(z+w)*.5)+.15)) : sill;
      const detailedFloors=physical?Math.min(floors,style==='house'?3:isFront?2:1):0;
      const detailTop=openingSill+(eaves-.14-openingSill)*detailedFloors/floors;
      const drawWall=(bottom,top,uv)=>walls.quad([x,bottom,z],[y,bottom,w],[y,top,w],[x,top,z],wallColor,uv);
      const glazing=edgeLength>2.1 && height>2.1 && !accessory;
      if (detailedFloors) {
        const detailHeight=detailTop-sill;
        drawWall(sill,detailTop,siding ? [[-2,0],[-2-edgeLength,0],[-2-edgeLength,detailHeight],[-2,detailHeight]] : null);
      }
      if (detailedFloors<floors) {
        const remaining=floors-detailedFloors;
        drawWall(detailedFloors?detailTop:sill,eaves-.14,glazing ? [[0,0],[bays,0],[bays,remaining],[0,remaining]] : null);
      }
      if (!profile) walls.quad([x,eaves-.14,z],[y,eaves-.14,w],[y,eaves,w],[x,eaves,z],trim);
      if (detailedFloors) {
        const result=emitWindowRow(walls,windowBatch,{
          start,end,sign:facing,sill:openingSill,height:eaves-.14-openingSill,
          floors,detailedFloors,wallColor,spacingShift:hash(salt+i+3)-.5,
          ground,front:isFront,style,
        });
        windows+=result.windows;
        entry ||= result.entry;
        entryPoint ??= result.entryPoint;
      }
    }
    if (windows) detailedFacades++;
    if (windows || entry) facadeDetails.set(b.id,{style,windows,entryPoint});
    if (fitted) residentialForms.set(b.id,{roof:roof && !roof.inset?'gable':'hip',entry});
    rendered++;
    renderedFootprints.push(b);
    buildingContacts.push({footprint:{outer,holes,box},bottom:raised?datum+minHeight:low-.2,top:roofY,eaves,
      facets:roof || profile || compound || hipEaves!==null?Float32Array.from(roofs.positions.slice(before,roofs.positions.length)):null});
  }
  for (const buffer of windowBatches.values()) {
    if (!buffer.glazing.length) continue;
    if (performance.now()>=deadline) {
      yield;
      deadline=performance.now()+budget;
    }
    windowMeshes.push(buffer.mesh(materials.windows));
  }
  const roof=roofs.mesh(materials.roofs);
  return {rendered,renderedFootprints,buildingContacts,detailedFacades,fittedHipRoofs,compoundRoofs,residentialForms,facadeDetails,roof,roofSpans,roofDetails,windowMeshes,
    meshes:[walls.mesh(materials.walls),roof,...windowMeshes].filter(Boolean)};
}

function sameRoadVertex(attributes,a,b) {
  for (const {array,itemSize} of attributes) for (let k=0;k<itemSize;k++) {
    if (Math.abs(array[a*itemSize+k]-array[b*itemSize+k])>1e-5) return false;
  }
  return true;
}

function indexRoadMesh(mesh) {
  if (!mesh) return null;
  const {geometry}=mesh;
  const position=geometry.getAttribute('position').array;
  const attributes=Object.values(geometry.attributes);
  const count=position.length/3;
  const lookup=new Map();
  const unique=new Uint32Array(count), indices=new Uint32Array(count);
  const next=new Uint32Array(count), tail=new Uint32Array(count);
  let size=0;
  for (let i=0;i<count;i++) {
    const offset=i*3;
    const x=Math.round(position[offset]*1e5),y=Math.round(position[offset+1]*1e5),z=Math.round(position[offset+2]*1e5);
    const key=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
    const head=lookup.get(key) ?? 0;
    // Slots are numbered from one so zero can end the chain. Hash collisions
    // still require the original position and attribute checks.
    let slot=head;
    for (;slot;slot=next[slot-1]) {
      const candidate=unique[slot-1], start=candidate*3;
      if (Math.round(position[start]*1e5)===x && Math.round(position[start+1]*1e5)===y &&
          Math.round(position[start+2]*1e5)===z && sameRoadVertex(attributes,i,candidate)) break;
    }
    if (!slot) {
      unique[size]=i;
      slot=++size;
      if (head) {
        next[tail[head-1]-1]=slot;
        tail[head-1]=slot;
      } else {
        lookup.set(key,slot);
        tail[slot-1]=slot;
      }
    }
    indices[i]=slot-1;
  }
  for (const [name,attribute] of Object.entries(geometry.attributes)) {
    const {array,itemSize}=attribute, values=new Float32Array(size*itemSize);
    for (let j=0;j<size;j++) {
      const i=unique[j];
      for (let k=0;k<itemSize;k++) values[j*itemSize+k]=array[i*itemSize+k];
    }
    geometry.setAttribute(name,new THREE.BufferAttribute(values,itemSize));
  }
  const index=size>=65536?indices:new Uint16Array(indices);
  geometry.setIndex(new THREE.BufferAttribute(index,1));
  return mesh;
}

function appendRoad(buffer,road,data,edgeList,parking) {
  if (isGroundPath(road)) {
    const concrete=concreteSurface(road);
    appendGroundPath(buffer,road,data,new THREE.Color(concrete?'#a8a59a':'#646a63'),
      new THREE.Color('#68784b'),edgeList);
    return;
  }
  const useCenterline=paintsCenterline(road);
  if (isGroundRoad(road)) {
    const concrete=concreteSurface(road);
    const coating=concrete?'#88877d':/^(service|driveway)$/.test(road.kind)?parkingAsphalt:'#575b58';
    appendGroundRoad(buffer,road,data,new THREE.Color(coating),
      new THREE.Color('#68744d'),edgeList,useCenterline,parking);
    return;
  }
  const lift=pavementLift(road);
  const y=(x,z)=>surfaceHeight(data,x,z)+lift;
  const lanes=Math.max(2,Math.ceil(road.width/2));
  const ribbons=road.stations.map((_,index)=>{
    const section=roadSection(road,index,edgeList);
    return Array.from({length:lanes+1},(_,i)=>roadPoint(section,i/lanes*(section.left+section.right)-section.left));
  });
  const color=tint.set(road.walk ? (road.paved?'#8a8a7b':'#96845d') : road.paved?'#575b58':'#997e58').clone();
  let travelled=0;
  for (let i=0;i<ribbons.length-1;i++) {
    const a=ribbons[i], b=ribbons[i+1];
    const [sx,sz]=road.stations[i], [ex,ez]=road.stations[i+1];
    const length=Math.hypot(ex-sx,ez-sz);
    const dx=(ex-sx)/(length||1), dz=(ez-sz)/(length||1);
    for (let j=0;j<lanes;j++) {
      const ring=clipRing([a[j],b[j],b[j+1],a[j+1]],data.bounds);
      if (ring.length<3) continue;
      const points=ring.map(([x,z])=>[x,y(x,z),z]);
      const metric=useCenterline ? ring.map(([x,z])=>[
        (z-sz)*dx-(x-sx)*dz,(x-sx)*dx+(z-sz)*dz+travelled+24+roadPaintMode.doubleYellow,
      ]) : null;
      for (let k=1;k<points.length-1;k++) buffer.triangle(points[0],points[k],points[k+1],color,
        metric && [metric[0],metric[k],metric[k+1]]);
    }
    travelled+=length;
  }
}

export function roadMesh(roads,data,material,changes=null,parking=[]) {
  const buffer=new MeshBuffer(true), spans=new Map();
  for (const road of roads) {
    const widths=changes?.get(road.id);
    if (changes && !widths) continue;
    const start=buffer.positions.length/3;
    appendRoad(buffer,road,data,widths,parking);
    const count=buffer.positions.length/3-start;
    if (count) spans.set(road.id,[start,count]);
  }
  const mesh=indexRoadMesh(buffer.mesh(material));
  if (mesh) mesh.userData.roadSpans=spans;
  return mesh;
}

// Shade from the outside shore of the combined water footprint. An internal
// mapped boundary between a stream and its estuary has no beach or shallows.
function waterShoreAttributes(edges,bounds,ground) {
  const segments=spatialBins(bounds);
  for (const {start:[x,z],end:[endX,endZ],box} of edges) {
    const dx=endX-x,dz=endZ-z,d2=dx*dx+dz*dz;
    if (d2>.0001) segments.add([x,z,dx,dz,d2,box],box,23);
  }
  return (x,z)=>{
    let nearest=23*23, shoreX=x, shoreZ=z;
    for (const [sx,sz,dx,dz,d2,[west,north,east,south]] of segments.at(x,z)) {
      if (x<west-23 || z<north-23 || x>east+23 || z>south+23) continue;
      const t=Math.min(1,Math.max(0,((x-sx)*dx+(z-sz)*dz)/d2));
      const a=sx+t*dx,b=sz+t*dz;
      const d=(x-a)**2+(z-b)**2;
      if (d<nearest) {nearest=d;shoreX=a;shoreZ=b;}
    }
    const distance=Math.sqrt(nearest), u=(shoreX-x)/(distance||1), v=(shoreZ-z)/(distance||1);
    const grade=distance<23?Math.max(0,Math.min(1,(ground(shoreX+u*4,shoreZ+v*4)-ground(shoreX,shoreZ))/2.2)):0;
    return [distance,u,v,grade];
  };
}

export function polygonsMeshes(vectors,data,materials,waterPlan=null) {
  const land=new MeshBuffer(), soil=new MeshBuffer(), pavement=new MeshBuffer(true), water=new MeshBuffer(true);
  const ground=(x,z)=>surfaceHeight(data,x,z);
  const graded=new Set((vectors.courtPlans ?? []).filter(plan=>courtGrade(plan,data)).map(plan=>plan.outline));
  for (const p of vectors.parking) {
    const finish=p.surface ?? '';
    const color=/concrete|paving_stones/.test(finish)?'#9a9689':
      /gravel|dirt|ground|sand|unpaved/.test(finish)?'#918575':/grass/.test(finish)?'#778759':parkingAsphalt;
    appendGroundPolygon(pavement,triangles(p),data,tint.set(color),parkingSurfaceLift);
  }
  for (const p of vectors.courts) {
    if (graded.has(p)) continue;
    if (isBallfield(p)) {
      if (/^(clay|dirt|sand|gravel|ground)$/i.test(p.surface ?? '')) {
        soil.draped(p,data.bounds,(x,z)=>ground(x,z)+.115,tint.set(BALLFIELD_SOIL),5);
      } else if (/^(asphalt|concrete|paved)$/i.test(p.surface ?? '')) {
        pavement.draped(p,data.bounds,(x,z)=>ground(x,z)+.115,tint.set('#74746b'),5);
      }
    } else {
      const color=/tennis|basketball/.test(p.sport)?'#547c73':'#879359';
      pavement.draped(p,data.bounds,(x,z)=>ground(x,z)+.115,tint.set(color),5);
    }
  }
  const bodies=plannedWater(vectors.water,data,waterPlan,ground);
  const surfaces=waterSurfaceParts(bodies,data.bounds);
  const waterPlanes=surfaces.map(({box,level})=>({box,level}));
  let shoreBank, shoreAttributes;
  if (surfaces.length) {
    const bounds=data.bounds.map((value,i)=>value+(i<2?-24:24));
    const edges=mappedShoreEdges(bodies,bounds);
    shoreAttributes=waterShoreAttributes(edges,bounds,ground);
    for (const {rings,level} of surfaces) {
      water.drapedRings(rings,()=>level,null,10);
    }
    shoreBank=appendShoreBanks(land,vectors,data,bodies,edges,ground);
  }
  const waterMesh=water.mesh(materials.water),bankMesh=land.mesh(materials.land);
  if (waterMesh) {
    const {position,uv}=waterMesh.geometry.attributes;
    const bank=new Float32Array(position.count*3);
    for (let i=0;i<position.count;i++) {
      const x=position.getX(i), z=position.getZ(i);
      const [distance,u,v,grade]=shoreAttributes(x,z);
      uv.setXY(i,distance,Math.max(0,Math.min(6,position.getY(i)-ground(x,z)-.25)));
      bank.set([u,v,grade],i*3);
    }
    waterMesh.geometry.setAttribute('bankData',new THREE.BufferAttribute(bank,3));
    waterMesh.userData.waterPlanes=waterPlanes;
  }
  if (bankMesh) bankMesh.userData.shoreBank=shoreBank;
  return [bankMesh,soil.mesh(materials.soil),pavement.mesh(materials.roads),waterMesh].filter(Boolean);
}

export function parkingMarkingMesh(lines,data,materials,representative=false) {
  const buffer=new MeshBuffer(),paint=new THREE.Color(representative?'#c6c5b4':'#dfdfd0');
  const faces=lines.flatMap(([ax,az,bx,bz])=>{
    const dx=bx-ax,dz=bz-az,span=Math.hypot(dx,dz);
    if (span<2.4) return [];
    const x=-dz/span*parkingStripeWidth/2,z=dx/span*parkingStripeWidth/2;
    return [[[ax+x,az+z],[bx+x,bz+z],[bx-x,bz-z],[ax-x,az-z]]];
  });
  appendGroundPolygon(buffer,faces,data,paint,parkingSurfaceLift+.013);
  const mesh=buffer.mesh(materials.courtMarkings);
  if (mesh) mesh.receiveShadow=true;
  return mesh;
}

export const parkingIslandLift=.218;

export function parkingIslandMeshes(islands,data,materials) {
  const planted=new MeshBuffer(),dry=new MeshBuffer(),edges=new MeshBuffer();
  const green=new THREE.Color('#6e804f'),earth=new THREE.Color('#ad9875');
  const curb=new THREE.Color('#a39e90'),face=curb.clone().multiplyScalar(.77);
  const ground=(x,z)=>surfaceHeight(data,x,z);
  for (const island of islands) {
    const living=island.finish==='turf';
    appendGroundPolygon(living?planted:dry,triangles(island),data,living?green:earth,parkingIslandLift);
    const ring=island.outer;
    const winding=Math.sign(ring.reduce((sum,[x,z],i)=>{
      const [a,b]=ring[(i+1)%ring.length];
      return sum+x*b-a*z;
    },0));
    const inner=ring.map(([x,z],i)=>{
      const [a,b]=ring.at(i-1),[c,d]=ring[(i+1)%ring.length];
      const [nx,nz,miter]=crossDirection([[a,b],[x,z],[c,d]],1);
      return [x+nx*miter*winding*.13,z+nz*miter*winding*.13];
    });
    for (let i=0;i<ring.length;i++) {
      const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length];
      const [p,q]=inner[i],[r,s]=inner[(i+1)%ring.length];
      appendGroundPolygon(edges,[[[x,z],[a,b],[r,s],[p,q]]],data,curb,.239);
      const steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/.85));
      const point=(j,lift)=>{
        const u=x+(a-x)*j/steps,v=z+(b-z)*j/steps;
        return [u,ground(u,v)+lift,v];
      };
      for (let k=0;k<steps;k++) edges.quad(point(k,.081),point(k+1,.081),point(k+1,.239),point(k,.239),face);
    }
  }
  return [planted.mesh(materials.terrain),dry.mesh(materials.soil),edges.mesh(materials.landmarks)].filter(Boolean);
}

const treeTransform=new THREE.Object3D();
const leafPalette=['#688344','#667e43','#57753d','#7b913f','#516638','#668445','#54683c'];
const coniferPalette=['#485d39','#4b6741','#576c4e','#435b49'];
const barkPalette=['#e1d9cb','#f9f6ec','#d7c9b3','#d3c3ae'];
const coolFoliage=new THREE.Color('#45694e'),warmFoliage=new THREE.Color('#89974d');

function vegetationExclusions(vectors,bounds) {
  const exclude=[...vectors.buildings.filter(b=>!b.towerReplacement),...vectors.water,...vectors.parking,...vectors.courts,
    ...(vectors.landmarks ?? []).filter(feature=>feature.outer && feature.kind==='playground')];
  const roads=spatialBins(bounds);
  for (const road of vectors.roads) roads.add(road,road.box,7);
  const rails=spatialBins(bounds);
  for (const rail of vectors.rails ?? []) for (let i=1;i<rail.points.length;i++) {
    const a=rail.points[i-1],b=rail.points[i];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
    if (len>.015) rails.add([a,dx,dz,len],extent([a,b]),3);
  }
  return {
    covered:polygonLookup(exclude,bounds),
    nearRoad:(x,z)=>roads.at(x,z).some(r=>r.box[0]-7<x && r.box[2]+7>x && r.box[1]-7<z && r.box[3]+7>z &&
      r.stations.some(([a,b])=>(a-x)**2+(b-z)**2<(r.width*.5+1.6)**2)) ||
      rails.at(x,z).some(([[a,b],dx,dz,len])=>{
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/len));
        return Math.hypot(a+dx*t-x,b+dz*t-z)<2.8;
      }),
  };
}

export function treeMeshes(vectors,data,assets,evidence=null) {
  const positions=[];
  const {bounds}=data;
  const pad=bounds.map((value,i)=>value+(i<2?-7:7));
  const {canopies=[],clearTurf=null}=evidence ?? {};
  let cleared=0;
  const {covered,nearRoad}=vegetationExclusions(vectors,pad);
  const wooded=polygonLookup(vectors.woods,pad);
  const cropped=polygonLookup(vectors.farmland ?? [],pad);
  const planted=polygonLookup(vectors.land,pad);
  const natural=naturalGroundAt(vectors.naturalGround,pad);
  const crowns=spatialBins(pad);
  for (const canopy of canopies) {
    const [x,z,radius]=canopy;
    crowns.add(canopy,[x,z,x,z],radius+1.3);
  }
  const interpretedAt=(x,z)=>crowns.at(x,z).some(([tx,tz,r])=>(tx-x)**2+(tz-z)**2<(r+1.3)**2);
  for (let z=bounds[1]+5.5;z<bounds[3];z+=11) for (let x=bounds[0]+5.5;x<bounds[2];x+=11) {
    const seed=x*.13+z*.24;
    const u=x+(hash(seed+4)-.5)*8.8, v=z+(hash(seed+6)-.5)*8.8;
    const woods=Boolean(wooded(u,v));
    const kind=natural(u,v);
    if (mineralGround(kind) || !woods && kind) continue;
    const park=!woods && planted(u,v);
    const grove=.5+.5*Math.sin(u*.023+Math.sin(v*.034)*1.7)*Math.cos(v*.022);
    const chance=woods?.79 : park?.034+grove*.078 : vectors.buildings.length?.021+grove*.061:0;
    if (hash(seed+1)>chance || covered(u,v) || cropped(u,v) || nearRoad(u,v) || interpretedAt(u,v)) continue;
    if (!woods && isClearTurf(clearTurf,u,v)) {cleared++;continue;}
    positions.push({x:u,z:v,woods});
  }
  for (const [x,z,traits] of vectors.trees) {
    if (!covered(x,z)) positions.push({x,z,woods:true,mapped:true,...traits});
  }
  const meshes=!evidence || canopies.length || cleared ? batchTrees(positions,data,assets,vectors.woods) : [];
  return {meshes,cleared};
}

export function inferredTreeMeshes(vectors,data,assets,records=[]) {
  const {covered,nearRoad}=vegetationExclusions(vectors,data.bounds);
  const positions=[];
  for (const [x,z,radius,height,,tone=0,major,minor,heading] of records) {
    if (!contains(data.bounds,x,z) || !Number.isFinite(radius) || !Number.isFinite(height) ||
      radius<=0 || height<=0 || covered(x,z) || nearRoad(x,z)) continue;
    const outline=Number.isFinite(heading) && major>=minor && minor>=2 ? {major,minor,heading} : null;
    positions.push({x,z,radius,height,tone,outline,woods:true});
  }
  return batchTrees(positions,data,assets,vectors.woods);
}

function treeForm(leafType,woods,radius,height,seed) {
  const chance=hash(seed+7);
  if (leafType==='needleleaved' || leafType!=='broadleaved' &&
    chance<(woods?.21:.13) && (!radius || !height || height/radius>3.2)) return 3;
  const crown=hash(seed+10);
  return Math.floor(crown*(radius>=5.2 && crown<.81?2:3));
}

function batchTrees(positions,data,assets,woods) {
  const [originX,originZ]=data.bounds;
  const foliage=polygonLookup(woods.filter(p=>p.leafType==='needleleaved' || p.leafType==='broadleaved'),data.bounds);
  const buckets=new Map();
  for (const point of positions) {
    const {x,z,radius,height}=point;
    const seed=x*.71+z*1.32;
    const leafType=point.leafType ?? foliage(x,z)?.leafType;
    const style=treeForm(leafType,point.woods,radius,height,seed);
    const cellX=Math.floor((x-originX)/128),cellZ=Math.floor((z-originZ)/128);
    const index=`${cellX},${cellZ},${style}`;
    const bucket=buckets.get(index) ?? {asset:assets[style],style,points:[]};
    bucket.points.push({...point,leafType,seed});
    buckets.set(index,bucket);
  }
  return [...buckets.values()].map(({asset,style,points})=>{
    let fitted=0,toned=0,typed=0,dimensioned=0;
    const trunkContacts=[];
    const placements=points.map(({x,z,radius,height,seed,woods,outline,mapped,leafType,tone=0})=>{
      const scale=(woods?.72:.62)+hash(seed+3)*.73;
      const measured=Boolean(mapped && (radius || height));
      if (measured) dimensioned++;
      if (leafType==='broadleaved' || leafType==='needleleaved') typed++;
      const horizontal=radius ? radius/asset.radius : scale*(.83+hash(seed+2)*.27);
      const vertical=height ? height/asset.bounds.max.y : scale;
      const [rx,rz]=asset.crownRadii ?? [asset.radius,asset.radius];
      const y=surfaceHeight(data,x,z);
      treeTransform.position.set(x,y-.12,z);
      if (outline) {
        treeTransform.scale.set(outline.major/rx,vertical,outline.minor/rz);
        treeTransform.rotation.set(0,-outline.heading,0);
        fitted++;
      } else {
        const spread=radius ? [radius/rx,radius/rz] : [horizontal,horizontal*(.88+hash(seed+12)*.19)];
        treeTransform.scale.set(spread[0],vertical,spread[1]);
        treeTransform.rotation.set(0,hash(seed+4)*Math.PI*2,0);
      }
      treeTransform.updateMatrix();
      const [width,depth]=[treeTransform.scale.x,treeTransform.scale.z];
      const trunkRadius=Math.min(.64,Math.max(.075,asset.radius*.071*Math.sqrt(width*depth)));
      trunkContacts.push({x,z,r:trunkRadius,bottom:y-.12,top:y+asset.height*vertical*.52});
      const palette=style===3?coniferPalette:leafPalette;
      tint.set(palette[Math.floor(hash(seed+8)*palette.length)]);
      if (tone) {
        tint.lerp(tone<0?coolFoliage:warmFoliage,Math.min(.36,Math.abs(tone)*.12));
        toned++;
      }
      const leaves=tint.multiplyScalar(.94+hash(seed+5)*.31).toArray();
      const bark=tint.set(barkPalette[style]).multiplyScalar(.82+hash(seed+16)*.24).toArray();
      const brightness=.63+hash(seed+5)*.47;
      const warmth=(hash(seed+15)-.5)*.17+tone*.035;
      const artistLeaves=[brightness*(1+warmth),brightness,brightness*(1-warmth*1.32)];
      return {
        matrix:treeTransform.matrix.toArray(),
        bounds:(asset.qualityBounds ?? asset.bounds).clone().applyMatrix4(treeTransform.matrix),
        leaves,bark,artistLeaves,kitBark:style===1?bark:bark.map(channel=>channel*.68),
      };
    });
    return treeDetailGroup(asset,placements,{fittedCrownShapes:fitted,observedCrownTones:toned,
      mappedLeafType:typed,mappedTreeDimensions:dimensioned,trunkContacts});
  });
}

export function highlightMesh(roads,data,changes,material) {
  const buffer=new MeshBuffer();
  for (const road of roads) {
    const widths=changes.get(road.id);
    if (!widths) continue;
    const oldWidth=road.width*.5;
    for (let i=0;i<widths.length-1;i++) for (let side=0;side<2;side++) {
      if (widths[i][side]===oldWidth && widths[i+1][side]===oldWidth) continue;
      const edge=section=>side===0?section.left:section.right;
      const a=roadSection(road,i),b=roadSection(road,i+1);
      const c=roadSection(road,i+1,widths),d=roadSection(road,i,widths);
      if (edge(a)===edge(d) && edge(b)===edge(c)) continue;
      const offset=p=>roadPoint(p,edge(p)*(side===0?-1:1));
      const ribbon=[a,b,c,d].map(offset);
      appendGroundPolygon(buffer,[ribbon],data,null,pavementLift(road)+.04);
    }
  }
  return buffer.mesh(material);
}
