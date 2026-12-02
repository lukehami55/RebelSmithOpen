import * as THREE from '../vendor/three.module.js';
import {isClearTurf} from './canopy.js';
import {groundFinishWeights} from './ground-finish.js';
import {substratePalette} from './terrain-finish.js';
import {mineralGround,naturalGroundAt,naturalGroundColors} from './natural-ground.js';
import {contains,extent,insidePolygon,overlaps,surfaceHeight} from './geography.js';
import {hash,parkingIslandLift} from './mesh.js';
import {roadPoint,roadSection} from './roads.js';
import {representativeLawnAppearance} from './lawn-appearance.js';
import {roadWidths} from './road-widths.js';
import {isBallfield} from './surface-evidence.js';
import {lightProfile,sunlight} from './kit-lighting.js';
import {bladeHalfWidth,grassWindGLSL} from './worldgen-detail.js';
import {cornAt} from './corn-cover.js';

const patchSize=8;
const midPatchSize=16;
const stationStep=.5;
const grassRange=14;
const understoryRange=17;
const midGrassRange=54;
const midGrassHeight=30;
const aerialGrassSize=32;
const aerialGrassRange=242;
const aerialGrassHeight=158;

function roadVerge(road,records,bounds,verge=road.walk?.24:.55) {
  const half=road.width*.5;
  const maximum=records?.reduce((max,[,left,right])=>Math.max(max,left,right),half) ?? half;
  const reach=(maximum+verge)*1.45+.22;
  if (!overlaps(road.box,bounds,reach)) return [];
  const widths=records && roadWidths(road,records);
  const section=i=>{
    const section=roadSection(road,i,widths);
    return [roadPoint(section,-section.left-verge),roadPoint(section,section.right+verge)];
  };
  const strips=[];
  let previous, last=-1;
  for (let i=1;i<road.stations.length;i++) {
    const [x,z]=road.stations[i-1], [a,b]=road.stations[i];
    if (!overlaps([Math.min(x,a),Math.min(z,b),Math.max(x,a),Math.max(z,b)],bounds,reach)) continue;
    const left=last===i-1?previous:section(i-1), right=section(i);
    const outer=[left[0],right[0],right[1],left[1]];
    const box=extent(outer);
    if (overlaps(box,bounds)) strips.push({box,outer,holes:[]});
    previous=right;
    last=i;
  }
  return strips;
}

function coverContext(vectors,bounds,aerial,padding,junctions=[],corn=null,citygenTurf=[]) {
  const sample=features=>(features ?? []).filter(feature=>overlaps(feature.box,bounds,1));
  const courts=sample(vectors.courts);
  const turf=courts.filter(field=>field.surface==='grass' || !field.surface && isBallfield(field));
  const planted=[...sample(vectors.land).filter(area=>/park|grass|meadow|recreation_ground/.test(area.kind)),...turf];
  const surfaces=(aerial?.surfaces ?? []).flatMap(evidence=>evidence.polygons ?? []);
  const aprons=(aerial?.courtAprons ?? []).map(polygon=>({...polygon,box:extent(polygon.outer)}));
  const blocked=sample([...(vectors.buildings ?? []),...(vectors.water ?? []),
    ...courts.filter(field=>!turf.includes(field)),...surfaces,...aprons,...junctions,
    ...(vectors.landmarks ?? []).filter(f=>f.profile==='surface')]);
  const edits=new Map((aerial?.roads ?? []).map(({id,records})=>[id,records]));
  const roadBounds=[bounds[0]-padding,bounds[1]-padding,bounds[2]+padding,bounds[3]+padding];
  const verges=[];
  for (const road of vectors.roads ?? []) {
    const widths=edits.get(road.id);
    blocked.push(...roadVerge(road,widths,roadBounds));
    if (road.paved && !road.bridge && (road.sidewalk || /^(residential|living_street)$/.test(road.kind))) {
      verges.push(...roadVerge(road,widths,roadBounds,2.65));
    }
  }
  for (const track of vectors.rails ?? []) blocked.push(...roadVerge({...track,stations:track.points,width:3.6},null,roadBounds));
  return {blocked,planted,turf,verges,citygenTurf:sample(citygenTurf),woods:sample(vectors.woods),parking:sample(vectors.parking),sample,corn,
    natural:naturalGroundAt(vectors.naturalGround,roadBounds)};
}

const covers=(features,x,z)=>features.some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
const grassOffsets=[[0,0],[-.31,0],[.31,0],[0,-.31],[0,.31],[-.22,-.22],[-.22,.22],[.22,-.22],[.22,.22]];

export function grassStations(vectors,terrain,bounds,aerial=null,context=null,spacing=stationStep,clearance=1) {
  const {blocked,planted,verges,citygenTurf,woods,parking,sample,natural,corn}=context ?? coverContext(vectors,bounds,aerial,0);
  const islandTurf=[...citygenTurf,...sample(aerial?.parkingIslands).filter(p=>p.finish==='turf')];
  if (!planted.length && !verges.length && !islandTurf.length && !aerial?.clearTurf && !aerial?.groundFinish) return [];
  const probes=clearance===1?grassOffsets:grassOffsets.map(([x,z])=>[x*clearance,z*clearance]);
  const islandInterior=(x,z)=>islandTurf.some(p=>contains(p.box,x,z) &&
    probes.every(([a,b])=>insidePolygon(x+a,z+b,p)));
  const stations=[], finish=[0,0,0];
  for (let j=0;j<bounds[3]-bounds[1];j+=spacing) for (let i=0;i<bounds[2]-bounds[0];i+=spacing) {
    const col=bounds[0]+i, row=bounds[1]+j;
    const seed=col*.271+row*.617;
    const x=col+spacing*(.10+.8*hash(seed+21)),z=row+spacing*(.10+.8*hash(seed+92));
    if (!contains(bounds,x,z) || !contains(terrain.bounds,x,z)) continue;
    const island=islandInterior(x,z);
    if (!island && natural(x,z)) continue;
    const [green,pale,rough]=groundFinishWeights(island?null:aerial?.groundFinish,x,z,finish);
    if (hash(seed)>.85-.31*pale-.16*rough) continue;
    const y=surfaceHeight(terrain,x,z);
    if (!island && green+pale+rough<.34 && !isClearTurf(aerial?.clearTurf,x,z) && !covers(planted,x,z)) {
      if (!covers(verges,x,z) || [[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([a,b])=>
        Math.abs(surfaceHeight(terrain,x+a,z+b)-y)>.27)) continue;
    }
    if (probes.some(([a,b])=>cornAt(corn,x+a,z+b) || covers(blocked,x+a,z+b) || covers(woods,x+a,z+b) ||
        !island && covers(parking,x+a,z+b))) continue;
    stations.push({x,z,seed,green,pale,rough,y:y+(island?parkingIslandLift:0)});
  }
  return stations;
}

const plantClearance=[0,-.44,.44].flatMap(a=>[0,-.44,.44].map(b=>[a,b]));
const plantSpacing=1.05;

export function understoryStations(vectors,terrain,bounds,aerial=null,context=null) {
  const {blocked,woods,turf,parking,sample,natural}=context ?? coverContext(vectors,bounds,aerial,.65);
  const scrub=sample(vectors.land).filter(area=>['scrub','heath','shrub'].includes(area.kind));
  const sources=[...woods,...scrub];
  const crowns=(aerial?.canopies ?? []).filter(([x,z,r,,confidence])=>Number.isFinite(r) && r>=1.6 && confidence>=.68 &&
    overlaps([x-r,z-r,x+r,z+r],bounds,8));
  if (!sources.length && crowns.length<3) return [];
  const trees=(vectors.trees ?? []).filter(([x,z])=>overlaps([x,z,x,z],bounds,1));
  const boundsLimit=terrain.bounds;
  const crowded=(x,z)=>trees.some(([tx,tz])=>(tx-x)**2+(tz-z)**2<.6**2) ||
    crowns.some(([tx,tz,r])=>(tx-x)**2+(tz-z)**2<Math.min(.84,r*.21)**2);
  function denseCanopy(x,z) {
    let enclosing=false,nearby=0;
    for (const [tx,tz,r] of crowns) {
      const distance=(tx-x)**2+(tz-z)**2;
      if (distance<(r+5)**2) nearby++;
      if (distance<(r*.94)**2) enclosing=true;
    }
    return enclosing && nearby>=3;
  }
  const stations=[];
  const col0=Math.floor(bounds[0]/plantSpacing),row0=Math.floor(bounds[1]/plantSpacing);
  for (let j=row0;j*plantSpacing<bounds[3];j++) for (let i=col0;i*plantSpacing<bounds[2];i++) {
    const seed=i*7.127+j*13.053;
    const x=(i+.16+.68*hash(seed+3))*plantSpacing,z=(j+.16+.68*hash(seed+9))*plantSpacing;
    if (!contains(bounds,x,z) || !contains(boundsLimit,x,z) || isClearTurf(aerial?.clearTurf,x,z)) continue;
    const mapped=covers(sources,x,z), canopy=!mapped && denseCanopy(x,z);
    if (!mapped && !canopy) continue;
    const patch=(1+Math.sin(x*.94+Math.sin(z*.66))*Math.cos(z*.81))/2;
    if (hash(seed+17)>(mapped?.16+patch*.48:.08+patch*.36) || crowded(x,z)) continue;
    const probes=plantClearance.map(([a,b])=>[x+a,z+b]);
    if (probes.some(([a,b])=>!contains(boundsLimit,a,b) || mineralGround(natural(a,b)) ||
        covers(blocked,a,b) || covers(turf,a,b) || covers(parking,a,b) ||
        isClearTurf(aerial?.clearTurf,a,b) || (mapped?!covers(sources,a,b):!denseCanopy(a,b)))) continue;
    const heights=probes.map(([a,b])=>surfaceHeight(terrain,a,b));
    if (Math.max(...heights)-Math.min(...heights)>.29) continue;
    stations.push({x,z,y:heights[0],seed,basis:mapped?'mapped vegetation':'NAIP canopy context'});
  }
  return stations;
}

const stoneRim=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const stoneLattice=1.35;
const stoneKind=kind=>kind==='rock' || kind==='scree';

export function stoneStations(vectors,terrain,bounds,aerial=null,context=null) {
  if (!vectors.naturalGround?.some(f=>stoneKind(f.kind) && overlaps(f.box,bounds))) return [];
  const {blocked,turf,parking,natural}=context ?? coverContext(vectors,bounds,aerial,1);
  const stations=[];
  for (let j=Math.floor(bounds[1]/stoneLattice);j*stoneLattice<bounds[3];j++) {
    for (let i=Math.floor(bounds[0]/stoneLattice);i*stoneLattice<bounds[2];i++) {
      const seed=i*17.95+j*3.127;
      const x=(i+.14+hash(seed+5)*.72)*stoneLattice,z=(j+.14+hash(seed+9)*.72)*stoneLattice;
      if (!contains(bounds,x,z)) continue;
      const kind=natural(x,z);
      if (!stoneKind(kind)) continue;
      const patch=.5+.5*Math.sin(x*.43+Math.sin(z*.21))*Math.cos(z*.37);
      if (hash(seed+31)>.22+patch*.48) continue;
      const width=hash(seed+72)**2.1;
      const radius=kind==='rock' ? .11+width*.66 : .053+width*.23;
      const probes=stoneRim.map(([a,b])=>[x+a*radius,z+b*radius]);
      if ([[x,z],...probes].some(([a,b])=>!contains(terrain.bounds,a,b) || natural(a,b)!==kind ||
          covers(blocked,a,b) || covers(turf,a,b) || covers(parking,a,b))) continue;
      const y=surfaceHeight(terrain,x,z);
      const heights=probes.map(([a,b])=>surfaceHeight(terrain,a,b));
      const slopeX=(heights[0]-heights[4])/(radius*2),slopeZ=(heights[2]-heights[6])/(radius*2);
      if (Math.hypot(slopeX,slopeZ)>.82 || Math.max(...heights)-Math.min(...heights)>radius*1.5) continue;
      const height=radius*(kind==='rock'?.18+.37*hash(seed+65):.33+.64*hash(seed+65));
      stations.push({x,z,y,radius,height,slopeX,slopeZ,kind,seed});
    }
  }
  return stations;
}

function stoneGeometry(seed) {
  const positions=[],colors=[];
  const rings=[-.48,.34,.83].map((y,j)=>stoneRim.map(([x,z],i)=>{
    const scale=[.86,1,.59][j]*(.8+.20*hash(seed+i*7.6+j*.48));
    return [x*scale,y+(j?hash(seed+i+8)*.25:0),z*scale];
  }));
  function put(a,b,c,scale) {
    positions.push(...a,...b,...c);
    for (let i=0;i<9;i++) colors.push(scale);
  }
  for (let i=0;i<stoneRim.length;i++) {
    const j=(i+1)%stoneRim.length;
    for (let k=1;k<rings.length;k++) {
      const low=rings[k-1],high=rings[k],tone=.76+hash(seed+i*7+k)*.22;
      put(low[j],low[i],high[i],tone);
      put(low[j],high[i],high[j],tone*.94);
    }
    put(rings[2][j],rings[2][i],[.09,1.09,-.08],.90+hash(seed+i)*.10);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function blades(rough=false,coarse=false,aerial=false) {
  const positions=[],colors=[],rootsAt=[],indices=[],bladeHeights=[];
  const roots=new THREE.Color(rough?'#284830':'#123c1e'), tips=new THREE.Color(rough?'#78964d':'#4f9d63');
  const stem=roots.clone().lerp(tips,.65);
  const seedColor=tips.clone().lerp(new THREE.Color('#ac9664'),.69);
  const leaves=aerial?9:rough?10:coarse?10:15;
  for (let i=0;i<leaves;i++) {
    const spiral=i*2.399963, angle=spiral+hash(i+211)*1.8;
    const alongX=Math.cos(angle),alongZ=Math.sin(angle);
    const radius=(aerial?.39:rough?.15:coarse?.215:.18)*Math.sqrt((i+.5)/leaves);
    const x=Math.cos(spiral)*radius,z=Math.sin(spiral)*radius;
    const edge=([a,y,b],color,t)=>{
      positions.push(a,y,b);
      colors.push(color.r,color.g,color.b);
      rootsAt.push(x,z);
      bladeHeights.push(Math.min(t,1));
    };
    const height=(aerial?.112:rough?.105:coarse?.067:.047)+(aerial?.119:rough?.147:coarse?.096:.082)*hash(i+13);
    const width=(aerial?.042:coarse?.008:.0029)+(aerial?.028:coarse?.006:.0023)*hash(i+78);
    const lean=(aerial?.122:rough?.045:coarse?.037:.024)*(.55+hash(i+91)*.8);
    const reach=(t,side,fold=0)=>[x+alongX*(lean*t*t+fold)+alongZ*side,-.012+height*t,
      z+alongZ*(lean*t*t+fold)-alongX*side];
    const start=positions.length/3;
    if (coarse) {
      const root=aerial?stem:roots;
      edge(reach(0,width),root,0);edge(reach(0,-width),root,0);edge(reach(1,0),tips,1);
      indices.push(start,start+1,start+2);
      continue;
    }
    // The centre rib sits forward of the two leaf edges. The folded strip
    // has a sharp tip and an asymmetric silhouette as the blade bends.
    for (const [t,color] of [[0,roots],[.5,stem]]) {
      const half=2.6*width*bladeHalfWidth(t);
      edge(reach(t,half),color,t);
      edge(reach(t,0,half*.53),color,t);
      edge(reach(t,-half),color,t);
    }
    edge(reach(1,0),tips,1);
    for (const offset of [0,1]) {
      const a=start+offset;
      indices.push(a,a+1,a+3,a+1,a+4,a+3,a+3,a+4,start+6);
    }
    if (rough && i%3===0) {
      const head=positions.length/3;
      edge(reach(.86,0),stem,.86);edge(reach(1.02,.004),seedColor,1);
      edge(reach(1.02,-.004),seedColor,1);edge(reach(1.22,0),seedColor,1);
      indices.push(head,head+1,head+2,head+1,head+3,head+2);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('coverRoot',new THREE.Float32BufferAttribute(rootsAt,2));
  geometry.setAttribute('coverBlade',new THREE.Float32BufferAttribute(bladeHeights,1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function understory() {
  const positions=[],colors=[];
  const stems=new THREE.Color('#5b6840'), dark=new THREE.Color('#415b30'), lit=new THREE.Color('#7b9750');
  const put=(p,tint)=>{positions.push(...p);colors.push(tint.r,tint.g,tint.b);};
  for (let i=0;i<5;i++) {
    const angle=i*2.399963, ux=Math.cos(angle),uz=Math.sin(angle);
    const height=.22+.15*hash(i+70),reach=.23+.13*hash(i+20);
    const point=(t,width=0,lift=0)=>[ux*reach*t-uz*width,
      -.024+height*Math.sin(t*1.39)+lift,uz*reach*t+ux*width];
    for (let j=1;j<=8;j++) {
      const a=(j-1)/8,b=j/8;
      put(point(a,-.004),stems);put(point(b,-.003),stems);put(point(b,.003),stems);
      put(point(a,-.004),stems);put(point(b,.003),stems);put(point(a,.004),stems);
    }
    for (const side of [-1,1]) for (let j=1;j<=5;j++) {
      const t=.18+j*.136,length=(.023+.048*Math.sin(t*Math.PI))*side;
      const root=point(t),tip=point(t+.085,length,.018);
      const middle=point(t+.042,length*.56,.016);
      const a=point(t+.001,length*.42,.003),b=point(t+.095,length*.44,.009);
      put(root,dark);put(a,lit);put(middle,stems);
      put(root,dark);put(middle,stems);put(b,lit);
      put(middle,stems);put(a,lit);put(tip,lit);
      put(middle,stems);put(tip,lit);put(b,lit);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function coverMaterial(altitude,near,far,maxHeight,outerRange=null,turf=null,aerial=false) {
  const options={vertexColors:true,side:THREE.DoubleSide,envMapIntensity:lightProfile.environmentIntensity};
  const material=aerial?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):
    turf?new THREE.MeshPhysicalMaterial({...options,roughness:.5,specularIntensity:outerRange?.18:.24}):
    new THREE.MeshStandardMaterial({...options,roughness:.94});
  material.customProgramCacheKey=()=>`ground-cover-${near}-${far}-${maxHeight}-${Boolean(turf)}`;
  material.onBeforeCompile=shader=>{
    shader.uniforms.coverAltitude=altitude;
    if (outerRange) shader.uniforms.coverOuterRange=outerRange;
    if (turf) {
      shader.uniforms.coverClock=turf.clock;
      shader.uniforms.coverNearRange=turf.range;
      shader.uniforms.coverSun={value:sunlight};
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying float vGrassHeight; varying vec3 vGrassWorld; uniform vec3 coverSun;`)
        .replace('#include <color_fragment>',`#include <color_fragment>
          diffuseColor.rgb*=mix(${outerRange?'.82':'.66'},1.02,smoothstep(0.0,.82,vGrassHeight));`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          float backlight=pow(max(dot(normalize(cameraPosition-vGrassWorld),-coverSun),0.0),4.0);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.29,.105)*backlight*vGrassHeight*vGrassHeight;`);
    }
    const distanceFade=aerial?'1.0-smoothstep(coverOuterRange*.79,coverOuterRange,range)':
      outerRange ?
      'smoothstep(coverNearRange*.50,coverNearRange,range)*(1.0-smoothstep(coverOuterRange-8.0,coverOuterRange,range))' :
      turf ? '1.0-smoothstep(coverNearRange*.55,coverNearRange-.5,range)' :
      `1.0-smoothstep(${near.toFixed(1)},${far.toFixed(1)},range)`;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      `#include <common>\nuniform float coverAltitude;${outerRange?'\nuniform float coverOuterRange;':''}${turf?`
        uniform float coverClock,coverNearRange;
        attribute vec2 coverRoot; attribute float coverBlade;
        varying float vGrassHeight; varying vec3 vGrassWorld;
        ${grassWindGLSL}`:''}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 tuft=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xz;
        float range=distance(tuft,cameraPosition.xz);
        float coverFade=(${distanceFade})*${aerial?'smoothstep(17.0,36.0,coverAltitude)*':''}
          (1.0-smoothstep(${(maxHeight*.38).toFixed(1)},${maxHeight.toFixed(1)},coverAltitude));
        ${turf?`transformed.xz=mix(coverRoot,transformed.xz,coverFade);
          transformed.y=mix(-.012,transformed.y,coverFade);
          if (coverBlade>0.0 && coverFade>.005) {
            vec2 wind=grassAirflow(tuft,coverClock);
            vec2 axisX=instanceMatrix[0].xz,axisZ=instanceMatrix[2].xz;
            vec2 bend=vec2(dot(wind,axisX)/max(.001,dot(axisX,axisX)),dot(wind,axisZ)/max(.001,dot(axisZ,axisZ)));
            float tip=coverBlade*coverBlade*max(0.0,transformed.y+.012);
            transformed.xz+=bend*tip*.43;
            transformed.y-=dot(wind,wind)*tip*.072;
          }
          vGrassHeight=coverBlade*coverFade;
          vGrassWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;`:
          'transformed*=coverFade;'} `);
  };
  return material;
}

function gradeBladeRoots(matrix,terrain,x,z) {
  const [w,n,e,s]=terrain.bounds;
  const left=Math.max(x-.23,w),right=Math.min(x+.23,e);
  const north=Math.max(z-.23,n),south=Math.min(z+.23,s);
  const slopeX=(surfaceHeight(terrain,right,z)-surfaceHeight(terrain,left,z))/(right-left);
  const slopeZ=(surfaceHeight(terrain,x,south)-surfaceHeight(terrain,x,north))/(south-north);
  // Shear the horizontal axes so the roots follow the grade and the leaves grow upright.
  const m=matrix.elements;
  m[1]=m[0]*slopeX+m[2]*slopeZ;
  m[9]=m[8]*slopeX+m[10]*slopeZ;
}

export function createGroundCover() {
  const group=new THREE.Group(),active=new Map(),altitude={value:0},outerRange={value:midGrassRange};
  const airRange={value:aerialGrassRange};
  const turf={clock:{value:0},range:{value:grassRange}};
  const grassGeometry=blades(),roughGeometry=blades(true),understoryGeometry=understory();
  const grassMaterial=coverMaterial(altitude,6,10.5,11,null,turf),understoryMaterial=coverMaterial(altitude,11,16.5,15);
  const midGeometry=blades(false,true),midMaterial=coverMaterial(altitude,0,midGrassRange,midGrassHeight,outerRange,turf);
  const airGeometry=blades(false,true,true),airMaterial=coverMaterial(altitude,0,aerialGrassRange,aerialGrassHeight,airRange,turf,true);
  const stones=[stoneGeometry(12),stoneGeometry(37)];
  const stoneMaterial=coverMaterial(altitude,12,17,15);
  const up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3(),stoneWeights=[0,0,0];
  const stonePalette={rock:new THREE.Color(naturalGroundColors.rock),scree:new THREE.Color(naturalGroundColors.scree)};
  const object=new THREE.Object3D(), tint=new THREE.Color(), lawnSample={};
  let lastBuild=-Infinity;
  function makePatch(points,kind,terrain) {
    const wooded=kind==='understory',roughGrass=kind==='roughGrass',mid=kind==='midGrass',air=kind==='aerialGrass';
    const geometry=wooded?understoryGeometry:roughGrass?roughGeometry:mid?midGeometry:air?airGeometry:grassGeometry;
    const material=wooded?understoryMaterial:mid?midMaterial:air?airMaterial:grassMaterial;
    const mesh=new THREE.InstancedMesh(geometry,material,points.length);
    mesh.userData.groundCover=roughGrass?'grass':kind;
    if (roughGrass) mesh.userData.roughGrass=true;
    mesh.userData.mappedCount=wooded?points.filter(p=>p.basis==='mapped vegetation').length:0;
    points.forEach(({x,y,z,seed,green=0,pale=0,rough=0},index)=>{
      if (!wooded) representativeLawnAppearance(x,z,{appearance:.5+green*.17-pale*.12-rough*.08},lawnSample);
      const scale=wooded?.57+.52*hash(seed+25):.83+.35*hash(seed+25);
      object.position.set(x,y+(wooded?0:.014),z);
      object.rotation.set(0,hash(seed+39)*Math.PI*2,0);
      const variation=wooded ? .77+hash(seed+57)*.45 : roughGrass ? .74+hash(seed+57)*.48 :
        (1-.33*green+.32*pale+rough*(.58+hash(seed+29)*.63))*lawnSample.heightScale;
      object.scale.set(scale,scale*variation,scale);
      object.updateMatrix();
      if (!wooded) gradeBladeRoots(object.matrix,terrain,x,z);
      mesh.setMatrixAt(index,object.matrix);
      const light=wooded?.79+hash(seed+8)*.31:.81+hash(seed+8)*.25;
      mesh.setColorAt(index,wooded?tint.setRGB(light,light*(.89+hash(seed+7)*.15),light*.94):
        tint.setRGB(light*lawnSample.r/.093*(1+.36*pale+.09*rough),light*lawnSample.g/.132*(1-.08*pale),
          light*lawnSample.b/.046*(1-.31*pale-.12*rough)));
    });
    mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  function makeStones(points,style,finish) {
    const mesh=new THREE.InstancedMesh(stones[style],stoneMaterial,points.length);
    mesh.userData.groundCover='stone';
    points.forEach(({x,y,z,radius,height,slopeX,slopeZ,kind,seed},index)=>{
      normal.set(-slopeX,1,-slopeZ).normalize();
      object.position.set(x,y-.22*height,z);
      object.quaternion.setFromUnitVectors(up,normal);
      object.rotateY(hash(seed+88)*Math.PI*2);
      object.scale.set(radius,height,radius*(.60+hash(seed+52)*.37));
      object.updateMatrix();
      mesh.setMatrixAt(index,object.matrix);
      tint.copy(stonePalette[kind]);
      groundFinishWeights(finish,x,z,stoneWeights);
      const weight=stoneWeights.reduce((sum,n)=>sum+n,0);
      for (const [i,channel] of ['r','g','b'].entries()) {
        tint[channel]=tint[channel]*(1-weight*.72)+.72*stoneWeights.reduce((sum,n,j)=>sum+n*substratePalette[j][i],0);
      }
      mesh.setColorAt(index,tint.multiplyScalar(.76+hash(seed+53)*.43));
    });
    mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  function release(key) {
    for (const mesh of active.get(key)?.meshes ?? []) {
      group.remove(mesh);
      mesh.dispose();
    }
    active.delete(key);
  }
  function reset() {
    for (const key of active.keys()) release(key);
    lastBuild=-Infinity;
  }
  function update(x,z,aboveGround,now,tileAt,showRefined,frameEstimate=17) {
    altitude.value=aboveGround;
    turf.clock.value=now*.001;
    group.visible=aboveGround<aerialGrassHeight;
    if (!group.visible) {reset();return;}
    turf.range.value=THREE.MathUtils.lerp(turf.range.value,grassRange*THREE.MathUtils.clamp(30/frameEstimate,.59,1),.10);
    outerRange.value=THREE.MathUtils.lerp(outerRange.value,midGrassRange*THREE.MathUtils.clamp(34/frameEstimate,.58,1),.1);
    airRange.value=THREE.MathUtils.lerp(airRange.value,aerialGrassRange*THREE.MathUtils.clamp(44/frameEstimate,.68,1),.1);
    const nearby=[];
    function scan(size,range,tier) {
      const col=Math.floor(x/size),row=Math.floor(z/size),rings=Math.ceil(range/size);
      for (let j=row-rings;j<=row+rings;j++) for (let i=col-rings;i<=col+rings;i++) {
        const w=i*size,n=j*size,e=w+size,s=n+size;
        const distance=Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));
        if (distance>range) continue;
        nearby.push({key:`${size}:${i}/${j}`,bounds:[w,n,e,s],distance,tier});
      }
    }
    if (aboveGround<17) scan(patchSize,understoryRange,'near');
    if (aboveGround<midGrassHeight) scan(midPatchSize,outerRange.value+2,'midGrass');
    if (aboveGround>17) scan(aerialGrassSize,airRange.value+3,'aerialGrass');
    const wanted=new Set(nearby.map(cell=>cell.key));
    for (const key of active.keys()) if (!wanted.has(key)) release(key);
    if (now-lastBuild<(aboveGround>=midGrassHeight?34:90)) return;
    const weight=cell=>cell.distance+(cell.tier==='near'?0:5);
    nearby.sort((a,b)=>weight(a)-weight(b));
    let built=0;
    for (const {key,bounds,distance,tier} of nearby) {
      const tile=tileAt((bounds[0]+bounds[2])*.5,(bounds[1]+bounds[3])*.5);
      const aerial=showRefined && tile?.aerialApplied ? tile.inference : null;
      const corn=showRefined ? tile?.corn:null;
      const parkingTurf=tile?.activeParkingTurf;
      const old=active.get(key);
      const grass=tier==='near' && (distance<=turf.range.value+2 || Boolean(old?.grass && distance<=turf.range.value+4));
      if (old && old.tile===tile && old.aerial===aerial && old.grass===grass && old.corn===corn && old.parkingTurf===parkingTurf) continue;
      if (old) release(key);
      if (!tile?.complete) continue;
      const {terrain,data:{vectors}}=tile;
      const context=coverContext(vectors,bounds,aerial,1,tile.junctionFootprints,corn,parkingTurf);
      if (tier!=='near') {
        const air=tier==='aerialGrass';
        const clumps=grassStations(vectors,terrain,bounds,aerial,context,air?1.65:1,air?1.7:1);
        active.set(key,{meshes:clumps.length?[makePatch(clumps,tier,terrain)]:[],tile,aerial,grass,corn,parkingTurf});
        lastBuild=now;
        if (air || ++built>=3 || clumps.length) break;
        continue;
      }
      const short=grass?grassStations(vectors,terrain,bounds,aerial,context):[];
      const tall=understoryStations(vectors,terrain,bounds,aerial,context);
      const meshes=[],lawn=[],rough=[];
      for (const plant of short) {
        const spiky=hash(plant.seed+33)<plant.rough*.8+plant.pale*.42;
        (spiky?rough:lawn).push(plant);
      }
      if (lawn.length) meshes.push(makePatch(lawn,'grass',terrain));
      if (rough.length) meshes.push(makePatch(rough,'roughGrass',terrain));
      if (tall.length) meshes.push(makePatch(tall,'understory'));
      const rock=[[],[]];
      for (const stone of stoneStations(vectors,terrain,bounds,aerial,context)) rock[Number(hash(stone.seed+37)>.5)].push(stone);
      for (const [style,points] of rock.entries()) {
        if (points.length) meshes.push(makeStones(points,style,aerial?.substrateFinish));
      }
      active.set(key,{meshes,tile,aerial,grass,corn,parkingTurf});
      lastBuild=now;
      if (++built>=3 || meshes.length) break;
    }
  }
  return {group,update,reset};
}
