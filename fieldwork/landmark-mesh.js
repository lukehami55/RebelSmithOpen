import * as THREE from '../vendor/three.module.js';
import {contains, insidePolygon, overlaps, surfaceHeight} from './geography.js';
import {clipRing, MeshBuffer} from './mesh.js';
import {segmentLimits} from './polygon-geometry.js';
import {coveringWater,plannedWater} from './water-geometry.js';
import {BALLFIELD_PALE_SOIL,BALLFIELD_SOIL,RECREATION_CELL_SIZE} from './surface-evidence.js';
import {planDockApproach} from './dock-approach.js';
import {appendAreaDeckSupports,appendLinearDeck,deckThickness} from './dock-kit.js';
import {fenceFabric} from './fence-evidence.js';
import {utilityFixture} from './utility-fixtures.js';
import {drawStreetFixture,planStreetFixture,streetFixtureKinds} from './street-fixtures.js';

const profileColors={
  playground:'#a99a76', beach:'#c6b18a', plaza:'#a6a69a', track:'#927972',
  pier:'#8c785f', dock:'#8e826e', boardwalk:'#92816c', footbridge:'#8f8c80',
  wall:'#898578', retaining_wall:'#837e70', seawall:'#84837b', breakwater:'#746e62',
  fence:'#586359', guard_rail:'#8c9492',
};
const surfaceColors={
  asphalt:'#696b67', concrete:'#a7a79d', paving_stones:'#a29d90',
  wood:'#967b60', sand:'#c8b08a', gravel:'#a6a092', grass:'#6a824d',
  rubber:'#856c59', tartan:'#a46555', woodchips:'#b2a17a', metal:'#8d9290',
};
const defaultWidth={pier:2.5,dock:2.4,boardwalk:1.9,footbridge:2.4,wall:.34,
  retaining_wall:.47,seawall:.75,breakwater:1.6,fence:.07,guard_rail:.12};
const pointColors={
  hydrant:{yellow:'#c49c39',red:'#a94436',blue:'#4e6c86',white:'#bdc0ad',green:'#5e7865'},
  metal:'#595f5c', wood:'#826748', bulb:'#e1dfc6',
};
const rackBend=new THREE.CurvePath();
const rackPoint=(x,y)=>new THREE.Vector3(x,y,0);
rackBend.add(new THREE.QuadraticBezierCurve3(rackPoint(-.36,-.15),rackPoint(-.36,0),rackPoint(-.21,0)));
rackBend.add(new THREE.LineCurve3(rackPoint(-.21,0),rackPoint(.21,0)));
rackBend.add(new THREE.QuadraticBezierCurve3(rackPoint(.21,0),rackPoint(.36,0),rackPoint(.36,-.15)));
const shapes={
  box:new THREE.BoxGeometry(),
  pole:new THREE.CylinderGeometry(1,1,1,8),
  pile:new THREE.CylinderGeometry(1,1,1,8,1,true),
  tapered:new THREE.CylinderGeometry(.78,1,1,8),
  round:new THREE.CylinderGeometry(1,1,1,32),
  axle:new THREE.CylinderGeometry(1,1,1,12).rotateZ(Math.PI*.5),
  octagon:new THREE.CylinderGeometry(1,1,1,8,1,false,Math.PI/8).rotateZ(Math.PI*.5),
  placard:new THREE.PlaneGeometry().rotateY(-Math.PI*.5),
  rackBend:new THREE.TubeGeometry(rackBend,12,.032,8),
};
const color=value=>new THREE.Color(value);

function piece(buffer,shape,tint,x,y,z,sx,sy,sz,angle=0) {
  const {index,attributes:{position}}=shapes[shape];
  const cos=Math.cos(angle), sin=Math.sin(angle);
  const vertex=i=>{
    const a=position.getX(i)*sx, b=position.getZ(i)*sz;
    return [x+cos*a-sin*b,y+position.getY(i)*sy,z+sin*a+cos*b];
  };
  for (let i=0;i<index.count;i+=3) {
    buffer.triangle(vertex(index.getX(i)),vertex(index.getX(i+1)),vertex(index.getX(i+2)),tint);
  }
}

export function appendLotLamp(buffer,{at:[x,z],yaw},base) {
  const y=base(x,z), angle=Math.PI/2-yaw, height=6.6;
  const metal=color('#484d4e'), concrete=color('#a09d8f'), lens=color('#c8c6b6');
  piece(buffer,'pole',concrete,x,y+.21,z,.23,.42,.23);
  piece(buffer,'tapered',metal,x,y+.36+height/2,z,.086,height,.086);
  const mount=(tint,offset,level,length,width,depth)=>piece(buffer,'box',tint,
    x+Math.cos(angle)*offset,y+height+level,z+Math.sin(angle)*offset,length,width,depth,angle);
  mount(metal,.51,.29,1.05,.078,.078);
  mount(metal,1.04,.25,.46,.13,.25);
  mount(lens,1.06,.178,.34,.024,.185);
}

function fixture(buffer,feature,ground,vectors,bounds,tanks) {
  const {kind,box,outer}=feature;
  const street=streetFixtureKinds.has(kind);
  const plan=street ? planStreetFixture(feature,vectors,bounds) : null;
  if (street && !plan) return false;
  const point=plan?.anchor ?? feature.point ?? [(box[0]+box[2])*.5,(box[1]+box[3])*.5];
  if (outer && !insidePolygon(...point,feature)) return false;
  if (['water_tower','power_tower','power_pole'].includes(kind)) return utilityFixture(buffer,feature,point,ground,tanks);
  const [x,z]=point, y=ground(x,z);
  const direction=plan?.heading ?? feature.orientation;
  const theta=Number.isFinite(direction) ? (direction-90)*Math.PI/180 : 0;
  const cos=Math.cos(theta), sin=Math.sin(theta);
  const model=(shape,tint,a,h,b,sx,sy,sz,turn=0)=>piece(buffer,shape,color(tint),
    x+a*cos-b*sin,y+h,z+a*sin+b*cos,sx,sy,sz,theta+turn);
  const support=(tint,a,b,top,w,d,shape='box')=>{
    const lower=Math.min(top-.04,ground(x+a*cos-b*sin,z+a*sin+b*cos)-y-.06);
    model(shape,tint,a,(lower+top)/2,b,w,top-lower,d);
  };
  if (plan) return {anchor:point,heading:plan.heading,placement:plan.placement,appearance:drawStreetFixture(feature,plan,model,support)};
  const {metal,wood,bulb}=pointColors;
  if (kind==='street_lamp') {
    const h=feature.height ?? 6.4;
    model('tapered',metal,0,h*.5,0,.09,h,.09);
    model('box',metal,.39,h-.08,0,.86,.1,.1);
    model('box',bulb,.76,h-.12,0,.32,.105,.23);
  } else if (kind==='floodlight') {
    const h=feature.height ?? 14;
    const width=Math.min(3.2,Math.max(1.6,h*.16));
    support('#8b8a7f',0,0,.27,.44,.44,'pole');
    model('tapered',metal,0,h*.5,0,.153,h,.153);
    for (const dh of [0,.70]) {
      model('box',metal,0,h-dh,0,.16,.103,width+.24);
      for (const fraction of [-.36,0,.36]) {
        model('box',metal,.095,h-dh,fraction*width,.23,.42,.44);
        model('box','#c7c6b7',.221,h-dh-.027,fraction*width,.039,.31,.36);
      }
    }
    return {appearance:'Representative light rack on a mapped floodlight support',height:h,heightBasis:feature.height?'mapped':'representative'};
  } else if (kind==='bench') {
    const width=Math.max(1.0,Math.min(2.6,feature.width ?? 1.62));
    const slat=feature.surface==='metal'?metal:wood;
    for (const a of [-width*.37,width*.37]) {
      for (const b of [-.14,.14]) support(metal,a,b,.45,.055,.068);
      model('box',metal,a,.424,0,.062,.06,.39);
    }
    for (let i=-2;i<=2;i++) model('box',slat,0,.462,i*.088,width,.045,.076);
    if (feature.backrest) {
      for (const a of [-width*.37,width*.37]) model('box',metal,a,.672,.184,.054,.448,.054);
      for (let i=0;i<3;i++) model('box',slat,0,.651+i*.083,.19,width,.071,.041);
    }
  } else if (kind==='fire_hydrant') {
    const tint=pointColors.hydrant[feature.color] ?? pointColors.hydrant.red;
    model('pole',tint,0,.32,0,.13,.64,.13);
    model('tapered',tint,0,.66,0,.17,.15,.17);
    model('box',tint,0,.40,0,.43,.13,.13);
  } else if (kind==='bollard') {
    const h=feature.height ?? .85;
    model('tapered',metal,0,h*.5,0,.067,h,.067);
  } else if (kind==='bus_shelter') {
    for (const a of [-1.4,1.4]) for (const b of [-.54,.54]) model('box',metal,a,1.08,b,.07,2.16,.07);
    model('box','#626d6a',0,2.2,0,3.08,.12,1.34);
    model('box',wood,0,.52,.38,2.3,.14,.29);
  } else if (kind==='waste_basket') {
    const height=feature.height ?? .96;
    model('pole','#464e4a',0,height*.46,0,.215,height*.96,.215);
    for (let i=0;i<12;i++) {
      const turn=i*2*Math.PI/12;
      model('box',metal,Math.cos(turn)*.219,height*.49,Math.sin(turn)*.219,.028,height*.78,.07,turn);
    }
    model('round','#555d56',0,height*.88,0,.245,.075,.245);
    model('pole','#282c29',0,height*.93,0,.159,.025,.159);
    return {appearance:'Representative litter receptacle at the mapped point'};
  } else if (kind==='drinking_water') {
    const height=feature.height ?? .91;
    support('#777e78',0,0,height-.085,.24,.215);
    model('round','#9da49e',0,height-.047,0,.19,.088,.167);
    model('round','#5d6765',0,height,0,.147,.018,.121);
    if (feature.outlet==='bubbler') model('pole','#b2bab3',.106,height+.045,0,.037,.09,.037);
    else model('box','#a4ada6',.085,height+.041,0,.15,.068,.052);
    return {appearance:'Representative drinking-water fixture at the mapped point'};
  } else if (kind==='information_board') {
    for (const a of [-.53,.53]) support(wood,a,0,1.85,.083,.087);
    model('box','#68644e',0,1.34,0,1.21,.8,.09);
    model('box','#b3b2a0',0,1.34,0,1.08,.65,.102);
    return {appearance:'Representative information board at the mapped point'};
  } else if (kind==='fountain') {
    const radius=Math.max(.65,Math.min(4,(feature.width ?? 3.6)*.5));
    const stone='#aaa99a';
    model('round',stone,0,.14,0,radius,.36,radius);
    model('round','#626f68',0,.327,0,radius*.87,.037,radius*.87);
    model('pole',stone,0,.47,0,.18,.32,.18);
    model('round','#a5a89a',0,.66,0,.44,.075,.44);
    return {appearance:'Representative basin at the mapped ornamental fountain point'};
  }
  return true;
}

function lineMesh(buffer,feature,data,baseAt,tint,approach=null,screen=null) {
  const {kind,profile}=feature;
  const points=feature.points ?? [...feature.outer,feature.outer[0]];
  const width=feature.width ?? defaultWidth[kind];
  const deck=profile==='deck', fence=kind==='fence', rail=kind==='guard_rail';
  const height=feature.height ?? (fence ? 1.4 : rail ? .68 : deck ? .24 : .9);
  const [w,n,e,s]=data.bounds;
  const expanded=[w-width,n-width,e+width,s+width];
  let ends=0, distance=0;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const segmentStart=distance;
    distance+=length;
    if (length<.04) continue;
    const limits=segmentLimits(a,b,expanded);
    if (!limits) continue;
    const [start,end]=limits;
    const screenSpan=screen && segmentLimits(a,b,data.bounds);
    const addAt=(t,side)=>[a[0]+(b[0]-a[0])*t+(a[1]-b[1])/length*side,
      a[1]+(b[1]-a[1])*t+(b[0]-a[0])/length*side];
    const strip=(u,v,z0,z1,coating)=>{
      const outline=[addAt(u,-width*.5),addAt(v,-width*.5),addAt(v,width*.5),addAt(u,width*.5)];
      const top=clipRing(outline,data.bounds);
      for (let j=1;j<top.length-1;j++) {
        const vertex=([x,z])=>[x,baseAt(x,z)+z1,z];
        buffer.triangle(vertex(top[0]),vertex(top[j+1]),vertex(top[j]),coating);
        ends++;
      }
      for (let j=0;j<4;j++) {
        if (j===1 && v<1 || j===3 && u>0) continue;
        const p=outline[j],q=outline[(j+1)%4];
        const interval=segmentLimits(p,q,data.bounds);
        if (!interval) continue;
        const point=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
        const [c,d]=interval.map(point);
        buffer.quad([c[0],baseAt(...c)+z0,c[1]],[d[0],baseAt(...d)+z0,d[1]],
          [d[0],baseAt(...d)+z1,d[1]],[c[0],baseAt(...c)+z1,c[1]],coating);
      }
    };
    const step=deck ? 2.5 : 3.2;
    const post=(x,z)=>{
      if (contains(data.bounds,x,z)) {
        const radius=width*(screen ? .68 : 1.4);
        piece(buffer,screen?'pole':'box',tint,x,baseAt(x,z)+height*.48,z,radius,height,radius);
      }
    };
    const divisions=Math.ceil(length/step);
    const first=Math.floor(start*divisions), last=Math.min(divisions,Math.ceil(end*divisions));
    for (let j=first;j<last;j++) {
      const u=j/divisions,v=(j+1)/divisions;
      if (fence || rail) {
        strip(u,v,height-.07,height,tint);
        if (fence) strip(u,v,screen ? .052 : height*.18,screen ? .074 : height*.18+.043,tint);
        post(...addAt(u,0));
        if (screen && screenSpan) {
          const left=Math.max(u,screenSpan[0]),right=Math.min(v,screenSpan[1]);
          if (left<right) {
            const p=addAt(left,0),q=addAt(right,0),y0=baseAt(...p),y1=baseAt(...q);
            const bottom=.057,top=height-.035,repeat=.095;
            const lu=(segmentStart+left*length)/repeat,ru=(segmentStart+right*length)/repeat;
            screen.quad([p[0],y0+bottom,p[1]],[q[0],y1+bottom,q[1]],[q[0],y1+top,q[1]],[p[0],y0+top,p[1]],null,
              [[lu,bottom/repeat],[ru,bottom/repeat],[ru,top/repeat],[lu,top/repeat]]);
          }
        }
      } else {
        const hinge=approach?.hinge;
        if (hinge>u && hinge<v) {
          strip(u,hinge,-height,0,tint);
          strip(hinge,v,-height,0,tint);
        } else strip(u,v,deck ? -height : -.12,deck ? 0 : height,tint);
        if (deck && j%3===0) {
          const [x,z]=addAt(u,0), top=baseAt(x,z);
          if (contains(data.bounds,x,z)) piece(buffer,'pole',tint,x,top-.44,z,.13,.88,.13);
        }
      }
    }
    if (screen && i===points.length-1 && (b[0]!==points[0][0] || b[1]!==points[0][1])) post(...b);
  }
  return ends>0;
}

function solidArea(buffer,feature,data,base,tint,height,closed=false) {
  buffer.draped(feature,data.bounds,(x,z)=>base(x,z)+height,tint,3);
  if (closed) buffer.draped(feature,data.bounds,base,tint.clone().multiplyScalar(.48),3);
  for (const ring of [feature.outer,...feature.holes]) {
    for (let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      const limits=segmentLimits(a,b,data.bounds);
      if (!limits) continue;
      const [c,d]=limits.map(t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
      const y0=base(...c),y1=base(...d);
      buffer.quad([c[0],y0,c[1]],[d[0],y1,d[1]],[d[0],y1+height,d[1]],[c[0],y0+height,c[1]],tint);
    }
  }
}

export function appendSportFence(frame,screen,points,data,height) {
  const ground=(x,z)=>surfaceHeight(data,x,z);
  return lineMesh(frame,{points,height,kind:'fence',width:.081},data,ground,color('#505d56'),null,screen);
}

export function landmarkMesh(vectors,data,material,waterPlan=null,fenceMaterial=null,tankMaterial=null) {
  const buffer=new MeshBuffer();
  const screens=new MeshBuffer(true),tanks=tankMaterial?new MeshBuffer():buffer;
  const ground=(x,z)=>surfaceHeight(data,x,z);
  const features=vectors.landmarks ?? [];
  const water=features.some(f=>f.profile==='deck' || f.kind==='breakwater' || f.kind==='seawall') ?
    plannedWater(vectors.water,data,waterPlan,ground) : [];
  const waterAt=(x,z)=>coveringWater(water,x,z)?.level;
  const deck=(x,z)=>{
    return Math.max(ground(x,z)+.32,(waterAt(x,z) ?? -Infinity)+.38);
  };
  const rendered=[], withheld={},utilityContacts=[];
  for (const feature of features) {
    if (feature.point ? !contains(data.bounds,...feature.point) : !overlaps(feature.box,data.bounds,.01)) continue;
    if (feature.kind==='beach') {
      // Its outline and material already belong to the terrain mesh.
      rendered.push({id:feature.id,source:feature.source,kind:feature.kind,name:feature.name,box:feature.box,
        representative:!feature.surface,surfaceModel:'terrain'});
      continue;
    }
    const tint=color(surfaceColors[feature.surface] ?? profileColors[feature.kind] ?? '#8b8573');
    const before=buffer.positions.length;
    let approach, fabric, fixtureRecord, deckDetails;
    if (feature.profile==='surface') {
      if (feature.kind==='playground') buffer.terrainPolygon(feature,data,.095,tint);
      else buffer.draped(feature,data.bounds,(x,z)=>ground(x,z)+.095,tint,5);
    }
    if (feature.profile==='fixture') {
      const {box,point}=feature;
      if (contains(data.bounds,...(point ?? [(box[0]+box[2])*.5,(box[1]+box[3])*.5]))) {
        fixtureRecord=fixture(buffer,feature,ground,vectors,data.bounds,tanks);
      }
    }
    if (feature.profile==='deck' || feature.profile==='barrier') {
      const overWater=feature.kind==='breakwater' || feature.kind==='seawall';
      if (feature.profile==='deck') approach=planDockApproach(feature,water,data,feature.width ?? defaultWidth[feature.kind]);
      const base=feature.profile==='deck' ? approach?.height ?? deck : overWater ?
        (x,z)=>Math.max(ground(x,z)-.08,(waterAt(x,z) ?? -Infinity)-.44) : ground;
      const height=feature.height ?? .9;
      const supports=(kind,x,z,top,bottom,radius,length,angle)=>{
        const tint=color(kind==='float'?'#454d4e':'#665c4b');
        if (kind!=='pile') piece(buffer,'box',tint,x,(bottom+top)*.5,z,length,top-bottom,radius,angle);
        else piece(buffer,'pile',tint,x,(bottom+top)*.5,z,radius,top-bottom,radius);
      };
      if (feature.outer && feature.profile==='deck') {
        const thickness=deckThickness(feature);
        solidArea(buffer,feature,data,(x,z)=>base(x,z)-thickness,tint,thickness,true);
        if (buffer.positions.length>before) deckDetails=appendAreaDeckSupports(feature,data,{topAt:base,waterAt,addSupport:supports});
      } else if (feature.profile==='deck') {
        const width=feature.width ?? defaultWidth[feature.kind];
        deckDetails=appendLinearDeck(buffer,feature,data,{width,approach,tint,topAt:base,waterAt,addSupport:supports});
        if (!deckDetails) lineMesh(buffer,feature,data,base,tint,approach);
      } else if (feature.outer && ['wall','retaining_wall','breakwater','seawall'].includes(feature.kind)) {
        solidArea(buffer,feature,data,base,tint,height);
      } else {
        fabric=fenceMaterial ? fenceFabric(feature,vectors.courts ?? []) : null;
        const beforeScreen=screens.positions.length;
        const sportsFence=fabric && !feature.height && (vectors.courts ?? []).some(court=>
          /tennis|pickleball/.test(court.sport ?? '') && overlaps(court.box,feature.box,2.5));
        lineMesh(buffer,sportsFence?{...feature,height:3}:feature,data,base,tint,approach,fabric?screens:null);
        if (screens.positions.length===beforeScreen) fabric=null;
      }
    }
    if (buffer.positions.length===before) {
      if (streetFixtureKinds.has(feature.kind)) withheld[feature.kind]=(withheld[feature.kind] ?? 0)+1;
      continue;
    }
    if (fixtureRecord?.contacts) {
      utilityContacts.push(...fixtureRecord.contacts);
      delete fixtureRecord.contacts;
    }
    const mappedDimensions=feature.profile==='surface' || feature.type===3 && feature.profile==='deck';
    rendered.push({id:feature.id, source:feature.source, kind:feature.kind, name:feature.name, box:feature.box,
      representative:!mappedDimensions || !feature.surface || Boolean(deckDetails?.piles || deckDetails?.floats),
      ...(approach ? {terrainFittedEntrance:true} : {}),
      ...(deckDetails ? {deckDetails} : {}),
      ...(fabric ? {fenceFabric:fabric} : {}),
      ...(fixtureRecord?.appearance ? fixtureRecord : {}),
      ...(feature.orientationBasis ? {orientationBasis:feature.orientationBasis} : {}),
      ...(feature.replacesBuilding!=null ? {replacesBuilding:feature.replacesBuilding} : {}),
    });
  }
  const mesh=buffer.mesh(material);
  const fenceMesh=screens.mesh(fenceMaterial);
  const tankMesh=tankMaterial?tanks.mesh(tankMaterial):null;
  if (tankMesh) tankMesh.castShadow=true;
  if (mesh) {mesh.castShadow=true;mesh.receiveShadow=true;}
  if (fenceMesh) {fenceMesh.castShadow=true;fenceMesh.receiveShadow=true;}
  return {mesh,fenceMesh,tankMesh,rendered,withheld,utilityContacts};
}

const reconstructedColors={
  vegetation:'#738851', 'pale-mineral':'#baad90', 'warm-surface':'#98694f', 'painted-blue':'#527781',
};

export function reconstructedSurfaceMesh(surfaces,vectors,data,material) {
  const buffer=new MeshBuffer();
  const step=RECREATION_CELL_SIZE;
  const soilLevel=(x,z)=>surfaceHeight(data,x,z)+.145;
  for (const evidence of surfaces) {
    if (evidence.role!=='ballfield') continue;
    const coating=color(evidence.pale?BALLFIELD_PALE_SOIL:BALLFIELD_SOIL);
    for (const polygon of evidence.polygons ?? []) buffer.draped(polygon,data.bounds,soilLevel,coating,3.4);
  }
  const byFeature=Map.groupBy(surfaces.filter(surface=>surface.role!=='ballfield'),surface=>surface.featureId);
  const playgrounds=(vectors.landmarks ?? []).filter(feature=>feature.kind==='playground');
  for (const feature of playgrounds) {
    const patches=byFeature.get(feature.id);
    if (!patches) continue;
    const base=color('#a99a76');
    const colors=new Map();
    for (const patch of patches) {
      const [w,n,e,s]=patch.box.map(coordinate=>Math.round(coordinate/step));
      const confirmed=base.clone().lerp(color(reconstructedColors[patch.material]),patch.confidence);
      for (let j=n;j<s;j++) for (let i=w;i<e;i++) colors.set(`${i},${j}`,confirmed);
    }
    const shadedRows=new Map();
    const shade=(x,z)=>{
      let row=shadedRows.get(z);
      if (!row) {row=new Map();shadedRows.set(z,row);}
      if (row.has(x)) return row.get(x);
      const u=x/step-.5, v=z/step-.5;
      const i=Math.floor(u), j=Math.floor(v);
      const get=(column,row)=>colors.get(`${column},${row}`) ?? base;
      const upper=get(i,j).clone().lerp(get(i+1,j),u-i);
      const lower=get(i,j+1).clone().lerp(get(i+1,j+1),u-i);
      const result=upper.lerp(lower,v-j);
      row.set(x,result);
      return result;
    };
    buffer.terrainPolygon(feature,data,.15,shade);
  }
  const mesh=buffer.mesh(material);
  if (mesh) mesh.receiveShadow=true;
  return mesh;
}
