import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const DISC_PROFILE=[[0,.18],[.60,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],
  [.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.20],[.83,.33],[.74,.41],
  [.62,.46],[.50,.48],[.32,.495],[0,.50]];
const FOOTBALL_PROFILE=Array.from({length:57},(_,i)=>{
  const a=Math.PI*i/56;
  return [i===56?0:Math.sin(a)**1.38,-Math.cos(a)];
});
const FOOTBALL_MARKS=[4,5,3,6,2,7,1,8,0,9];

function lathe(profile,segments) {
  const geometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),segments);
  // At the ends of a closed lathe the pole has the same normal at every azimuth.
  const normal=geometry.attributes.normal,last=profile.length-1;
  for (let i=0;i<=segments;i++) {
    normal.setXYZ(i*profile.length,0,-1,0);
    normal.setXYZ(i*profile.length+last,0,1,0);
  }
  return geometry;
}

// Read the oriented icosahedron faces and weld their shared vertices by direction.
function icosahedron(detail) {
  const source=new THREE.IcosahedronGeometry(1,detail),positions=source.attributes.position;
  const vertices=[],faces=[],indices=new Map(),p=new THREE.Vector3();
  for (let i=0;i<positions.count;i+=3) {
    const face=[];
    for (let j=i;j<i+3;j++) {
      p.fromBufferAttribute(positions,j);
      const key=[p.x,p.y,p.z].map(n=>Math.round(n*1e6)).join(',');
      if (!indices.has(key)) {
        indices.set(key,vertices.length);
        vertices.push(p.clone().normalize());
      }
      face.push(indices.get(key));
    }
    faces.push(face);
  }
  source.dispose();
  return {vertices,faces};
}

function sortAround(center,corners) {
  const east=corners[0].clone().addScaledVector(center,-corners[0].dot(center)).normalize();
  const north=new THREE.Vector3().crossVectors(center,east);
  return corners.sort((a,b)=>Math.atan2(a.dot(north),a.dot(east))-Math.atan2(b.dot(north),b.dot(east)));
}

// Spherical patches share boundary points but keep separate normals and panel coordinates.
function sphericalPatches(patches,rows,sample) {
  const positions=[],normals=[],parts=[],indices=[];
  const dir=new THREE.Vector3(),point=new THREE.Vector3(),normal=new THREE.Vector3();
  const vertex=(patch,edge,row)=>{
    sample(patch,edge,row,dir,point,normal);
    const i=positions.length/3;
    positions.push(point.x,point.y,point.z);
    normals.push(normal.x,normal.y,normal.z);
    parts.push(patch.part,row);
    return i;
  };
  for (const patch of patches) {
    const {edge}=patch,n=edge.length,start=vertex(patch,edge[0],0);
    for (let j=0;j<rows.length;j++) {
      const first=positions.length/3;
      for (const corner of edge) vertex(patch,corner,rows[j]);
      for (let k=0;k<n;k++) {
        const a=first+k,b=first+(k+1)%n;
        if (j===0) indices.push(start,a,b);
        else indices.push(a-n,a,b,b,b-n,a-n);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('bodyPart',new THREE.Float32BufferAttribute(parts,2));
  return geometry;
}

function golfGeometry() {
  const {vertices,faces}=icosahedron(5);
  const cells=vertices.map(center=>({center,corners:[],part:0}));
  for (const face of faces) {
    const corner=vertices[face[0]].clone().add(vertices[face[1]]).add(vertices[face[2]]).normalize();
    for (const i of face) cells[i].corners.push(corner);
  }
  for (const cell of cells) {
    const {center,corners}=cell;
    sortAround(center,corners);
    cell.edge=corners.flatMap((p,i)=>[p,p.clone().add(corners[(i+1)%corners.length]).normalize()]);
    cell.radius=.94*Math.min(...cell.edge.map(p=>center.distanceTo(p)));
  }
  const depth=.0095,tangent=new THREE.Vector3();
  return sphericalPatches(cells,[.46,.78,.99,1],(patch,edge,row,dir,point,normal)=>{
    const {center,radius}=patch;
    const t=row===1?1:row*radius/center.distanceTo(edge);
    dir.copy(center).lerp(edge,t).normalize();
    const distance=dir.distanceTo(center),u=Math.min(1,distance/radius);
    const dent=depth*(.5+.5*Math.cos(Math.PI*u));
    const slope=depth*Math.PI*.5*Math.sin(Math.PI*u)/radius;
    tangent.copy(dir).multiplyScalar(center.dot(dir)).sub(center).normalize();
    point.copy(dir).multiplyScalar(1-dent);
    normal.copy(dir).addScaledVector(tangent,-slope).normalize();
  });
}

function soccerGeometry(compact=false) {
  const {vertices,faces}=icosahedron(0),neighbors=vertices.map(()=>new Set()),patches=[];
  const cut=(a,b)=>vertices[a].clone().lerp(vertices[b],1/3).normalize();
  faces.forEach(([a,b,c])=>{
    neighbors[a].add(b).add(c);neighbors[b].add(c).add(a);neighbors[c].add(a).add(b);
    const center=vertices[a].clone().add(vertices[b]).add(vertices[c]).normalize();
    // Opposite hexagons are paired so the marks spread around the whole ball.
    patches.push({center,corners:[cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)],part:0});
  });
  const pairs=[];
  for (const patch of patches) {
    if (pairs.includes(patch)) continue;
    const opposite=patches.reduce((a,b)=>patch.center.dot(b.center)<patch.center.dot(a.center)?b:a);
    pairs.push(patch,opposite);
  }
  // Each doubling marks one hexagon. The other ten keep their white leather.
  for (let i=0;i<10;i++) pairs[i*2+i%2].part=2+i;
  vertices.forEach((center,i)=>{
    patches.push({center,corners:sortAround(center,Array.from(neighbors[i],j=>cut(i,j))),part:1});
  });
  const steps=compact?2:5;
  for (const patch of patches) {
    const {corners}=patch;
    patch.edge=corners.flatMap((corner,i)=>Array.from({length:steps},(_,j)=>
      corner.clone().lerp(corners[(i+1)%corners.length],j/steps).normalize()));
  }
  const tangent=new THREE.Vector3();
  return sphericalPatches(patches,compact?[.55,.93,1]:[.24,.48,.70,.86,.94,.976,1],({center},edge,row,dir,point,normal)=>{
    dir.copy(center).lerp(edge,row).normalize();
    const seam=Math.max(0,(row-.94)/.06);
    point.copy(dir).multiplyScalar(1-.012*seam**2);
    tangent.copy(dir).multiplyScalar(center.dot(dir)).sub(center).normalize();
    normal.copy(dir).addScaledVector(tangent,.40*seam).normalize();
  });
}

function withPart(geometry,id) {
  const parts=new Float32Array(geometry.attributes.position.count*2);
  for (let i=0;i<parts.length;i+=2) parts[i]=id;
  geometry.setAttribute('bodyPart',new THREE.BufferAttribute(parts,2));
  return geometry;
}

function footballGeometry(compact=false) {
  const skin=withPart(lathe(compact?FOOTBALL_PROFILE.filter((_,i)=>i%2===0):FOOTBALL_PROFILE,compact?32:72).rotateX(Math.PI/2),0);
  const pieces=[skin];
  const tube=(points,radius)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const lace=withPart(new THREE.TubeGeometry(curve,compact?5:14,radius,compact?4:7),1);
    // With constant UVs the lace stays free of the leather's bump map.
    lace.attributes.uv.array.fill(0);
    pieces.push(lace);
  };
  const height=(x,z)=>Math.sqrt((1-z*z)**1.38-x*x);
  for (const x of [-.036,.036]) {
    tube([-.40,-.25,0,.25,.40].map(z=>[x,height(x,z)+.009,z]),.014);
  }
  for (let i=0;i<8;i++) {
    const z=(i-3.5)*.091;
    tube([[-.14,height(-.14,z)-.015,z-.014],[-.09,height(-.09,z)+.015,z-.009],
      [0,height(0,z)+.030,z],[.09,height(.09,z)+.015,z+.009],
      [.14,height(.14,z)-.015,z+.014]],.018);
  }
  const geometry=mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return geometry;
}

function leatherBump() {
  const size=256,cells=18,data=new Uint8Array(size*size*4),jitter=new Float32Array(cells*cells*2);
  let seed=41327;
  for (let i=0;i<jitter.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    jitter[i]=.23+.54*seed/2**32;
  }
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const u=x*cells/size,v=y*cells/size,ix=Math.floor(u),iy=Math.floor(v);
    let nearest=4,second=4;
    for (let j=iy-1;j<=iy+1;j++) for (let i=ix-1;i<=ix+1;i++) {
      const k=2*((j+cells)%cells*cells+(i+cells)%cells);
      const d=(i+jitter[k]-u)**2+(j+jitter[k+1]-v)**2;
      if (d<nearest) {second=nearest;nearest=d;}
      else if (d<second) second=d;
    }
    const sample=Math.min(1,(Math.sqrt(second)-Math.sqrt(nearest))*5);
    const k=(y*size+x)*4;
    data[k]=data[k+1]=data[k+2]=Math.round(52+190*(1-(1-sample)**2));
    data[k+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(5,2.5);
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

function discPrint() {
  if (typeof document==='undefined') return new THREE.DataTexture(new Uint8Array(4),1,1);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.translate(256,256);
  ctx.rotate(-.31);
  ctx.fillStyle='#fff';
  for (let half=0;half<2;half++) {
    ctx.fillRect(-100,-38,143,6);
    ctx.fillRect(-91,-50,91,4);
    ctx.beginPath();
    ctx.moveTo(45,-38);ctx.lineTo(102,-58);ctx.lineTo(76,-38);ctx.fill();
    ctx.rotate(Math.PI);
  }
  ctx.fillRect(79,9,24,4);
  ctx.fillRect(79,17,15,3);
  ctx.textAlign='center';
  ctx.font='italic 900 32px sans-serif';
  ctx.fillText('REBELSMITH',0,5,230);
  ctx.font='bold 12px sans-serif';
  ctx.fillText('F L I G H T   D I S C',0,23);
  return new THREE.CanvasTexture(canvas);
}

const FRAGMENTS={
  golf:`
    vec3 porcelain=vec3(.94,.963,.94);
    diffuseColor.rgb=mix(porcelain,mix(uTint,porcelain,.24),uGrowth);
    diffuseColor.rgb*=mix(.93,1.,smoothstep(.08,.92,vPart.y));
    float band=0.;
    for (int i=0;i<10;i++) {
      float n=float(i);
      float center=(mod(n,2.)<.5?1.:-1.)*(.065+floor(n/2.)*.146);
      band=max(band,markBand(vLocal.y-center,.0145,uMarks[i]));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,markInk(uTint),band*.94);
  `,
  soccer:`
    float panel=floor(vPart.x+.5);
    float seam=1.-smoothstep(.967,.998,vPart.y);
    float pentagon=float(panel==1.);
    float on=panel>=2.?uMarks[int(clamp(panel-2.,0.,9.))]:0.;
    vec3 ivory=mix(vec3(.88,.898,.842),uTint,.13*uGrowth);
    vec3 dark=mix(vec3(.018,.025,.034),uTint,.28*uGrowth);
    float fill=smoothstep(-.024,.024,on*.85-vPart.y)*smoothstep(0.,.16,on);
    vec3 painted=mix(uTint,markInk(uTint),.12);
    diffuseColor.rgb=mix(mix(ivory,painted,fill*.92),dark,pentagon);
    diffuseColor.rgb=mix(vec3(.011,.014,.019),diffuseColor.rgb,.34+.66*seam);
  `,
  football:`
    vec3 leather=mix(vec3(.265,.074,.029),uTint*.65,.67*uGrowth);
    float pebble=texture2D(uLeather,vBumpMapUv).r;
    float angle=atan(vLocal.x,vLocal.y);
    float longitude=abs(sin(2.*angle));
    float seam=1.-smoothstep(.018,.061,longitude);
    vec3 hide=leather*(.65+.45*pebble)*(1.-seam*.49);
    float stripe=1.-smoothstep(.048,.061,abs(abs(vLocal.z)-.655));
    float band=0.;
    for (int i=0;i<10;i++) {
      band=max(band,markBand(vLocal.z-(-.478+float(i)*.1062),.013,uMarks[footballMark(i)]));
    }
    vec3 cream=vec3(.82,.789,.674);
    hide=mix(hide,mix(cream,uTint,.20*uGrowth),stripe*.97);
    hide=mix(hide,mix(vec3(.85,.80,.67),uTint,.21),band*.86);
    diffuseColor.rgb=mix(hide,cream,step(.5,vPart.x));
  `,
  frisbee:`
    float r=length(vLocal.xz),top=smoothstep(.06,.19,vLocal.y);
    float ridge=0.;
    for (int i=0;i<3;i++) ridge=max(ridge,markBand(r-(.83+float(i)*.031),.0038,1.));
    vec3 plastic=uTint*(.61+.39*smoothstep(-.70,.26,vLocal.y));
    plastic*=1.-ridge*.25*top;
    float print=texture2D(uPrint,vec2(.5+vLocal.x*.55,.5-vLocal.z*.55)).a*top*(1.-smoothstep(.43,.47,r));
    float angle=atan(vLocal.z,vLocal.x)+.31+(r-.66)*2.2;
    float sector=mod(angle,6.2831853)*1.5915494;
    float segment=1.-smoothstep(.28,.37,abs(fract(sector)-.5));
    float band=markBand(r-.66,.043,uMarks[int(clamp(floor(sector),0.,9.))])*segment;
    float lip=markBand(vLocal.y+.48,.036,1.)*smoothstep(.96,.99,r);
    diffuseColor.rgb=mix(plastic,markInk(uTint),max(lip*.48,max(print,band*top)));
  `,
};

function skinMaterial(id,uniforms) {
  const material=new THREE.MeshStandardMaterial({
    color:0xffffff,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[id],
    ...(id==='football'?{bumpMap:uniforms.uLeather.value,bumpScale:.045}:{}),
  });
  material.customProgramCacheKey=()=>id;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      attribute vec2 bodyPart;
      varying vec3 vLocal;
      varying vec2 vPart;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLocal=position;
      vPart=bodyPart;
    `);
    shader.fragmentShader=`
      uniform vec3 uTint;
      uniform float uGrowth;
      uniform float uMarks[10];
      uniform sampler2D uPrint;
      uniform sampler2D uLeather;
      varying vec3 vLocal;
      varying vec2 vPart;
      float markBand(float distance,float width,float amount) {
        float edge=max(.0008,fwidth(distance)*.55);
        return (1.-smoothstep(-edge,edge,abs(distance)-width*amount))*smoothstep(0.,.13,amount);
      }
      vec3 markInk(vec3 tint) {
        float luma=dot(tint,vec3(.2126,.7152,.0722));
        return mix(vec3(.96,.92,.82),vec3(.047,.035,.048),smoothstep(.32,.61,luma));
      }
      int footballMark(int i) {return int[10](${FOOTBALL_MARKS.join(',')})[i];}
    `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+FRAGMENTS[id]);
  };
  return material;
}

// Regulation balls subtend only a few pixels in flight. Share cut panels
// and laces with the large models, baking colours once into a single draw.
export function matchBall(p) {
  const soccer=p.id==='soccer',g=soccer?soccerGeometry(true):footballGeometry(true);
  const {position,bodyPart}=g.attributes,colors=new Float32Array(position.count*3);
  const leather=new THREE.Color(p.color),cream=new THREE.Color('#f3efe1'),dark=new THREE.Color('#17191c');
  const tint=new THREE.Color();
  for (let i=0;i<position.count;i++) {
    const part=bodyPart.getX(i);
    if (soccer) {
      tint.copy(part===1?dark:cream);
      if (bodyPart.getY(i)===1) tint.multiplyScalar(.38);
    } else {
      const z=Math.abs(position.getZ(i));
      tint.copy(part===1 || Math.abs(z-.655)<.055?cream:leather);
    }
    tint.toArray(colors,3*i);
  }
  g.deleteAttribute('bodyPart');
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  g.scale(p.radius,p.radius,soccer?p.radius:p.length/2);
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:soccer?.48:.74}));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

/** Body and finish in local units. The football's longitudinal axis is +Z and the disc's normal is +Y. */
export function createProjectileBody(id) {
  const geometry=id==='golf'?golfGeometry():id==='soccer'?soccerGeometry():id==='football'?footballGeometry():
    withPart(lathe(DISC_PROFILE,112),0);
  const uniforms={
    uTint:{value:new THREE.Color()},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},
    uPrint:{value:id==='frisbee'?discPrint():null},uLeather:{value:id==='football'?leatherBump():null},
  };
  const skin=skinMaterial(id,uniforms);
  const body=new THREE.Mesh(geometry,skin);
  body.name=id+' body';
  body.castShadow=body.receiveShadow=true;

  const glow=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    uniforms:{uHot:{value:new THREE.Color()},uFlash:{value:0}},
    vertexShader:`
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 view=modelViewMatrix*vec4(position,1.);
        vNormal=normalMatrix*normal;
        vView=-view.xyz;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:`
      uniform vec3 uHot;
      uniform float uFlash;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float rim=1.-abs(dot(normalize(vNormal),normalize(vView)));
        gl_FragColor=vec4(uHot,uFlash*smoothstep(.28,1.,rim)*.68);
      }
    `,
  });
  const hull=id==='frisbee'?lathe(DISC_PROFILE,80):id==='football'?lathe(FOOTBALL_PROFILE,40).rotateX(Math.PI/2):
    new THREE.SphereGeometry(1,40,24);
  const shell=new THREE.Mesh(hull,glow);
  shell.name=id+' hit glow';
  shell.scale.setScalar(id==='frisbee'?1.024:1.03);
  shell.renderOrder=7;
  const group=new THREE.Group();
  group.add(body,shell);
  return {group,skin,uniforms,shell,profile:id==='football'?FOOTBALL_PROFILE:id==='frisbee'?DISC_PROFILE:null};
}
