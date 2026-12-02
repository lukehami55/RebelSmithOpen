import * as THREE from '../vendor/three.module.js';
import {hash} from './mesh.js';
import {qualityScan} from './quality-materials.js';
import {kitLakeMaterial} from './kit-water.js';
import {fogColor,lightProfile,skyUniforms as panoramaUniforms,sunlight} from './kit-lighting.js';
import {roadPaintMode} from './roads.js';

export {sunlight} from './kit-lighting.js';

const SKY_TOP=new THREE.Color('#527eae');

const noise=`
float groundHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float groundNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),
    mix(groundHash(i+vec2(0,1)),groundHash(i+vec2(1,1)),f.x),f.y);
}
float detailMix(vec2 coordinates) {
  return 1.0-smoothstep(.18,.85,length(fwidth(coordinates)));
}
`;

const skyLighting=`
uniform sampler2D skyPhoto;
uniform float skyReady;
vec3 airColor(vec3 dir,vec3 sun,vec3 horizon,vec3 top) {
  float up=clamp(dir.y,0.0,1.0);
  // Retain the calibrated HDR projection. The same radiance feeds the sky
  // backdrop and water reflections, with lower directions replaced by haze.
  vec2 skyUv=vec2(.5+atan(dir.z,dir.x)*.15915494,.5+asin(max(.018,up))*.31830989);
  if (skyReady>0.5) {
    vec3 photo=texture2D(skyPhoto,skyUv).rgb*${lightProfile.skyIntensity};
    return mix(horizon,photo,smoothstep(-.045,.024,dir.y));
  }
  vec3 air=mix(horizon,top,pow(up,.51));
  float sunAngle=max(0.0,dot(dir,sun));
  air+=vec3(.24,.15,.084)*pow(sunAngle,9.0);
  vec2 cloudPlane=dir.xz/(up+.18);
  vec2 domain=cloudPlane*.91+vec2(4.1,-2.9);
  float cloud=groundNoise(domain)*.56+groundNoise(domain*2.13)*.31+groundNoise(domain*5.17)*.13;
  float density=smoothstep(.49,.68,cloud)*smoothstep(.015,.23,up);
  vec3 litCloud=mix(vec3(.59,.66,.73),vec3(1.12,1.04,.92),smoothstep(.5,.83,cloud));
  return mix(air,litCloud,density*.78);
}
`;

function surface(mode,roughness=.91) {
  const mat=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness,side:THREE.DoubleSide,envMapIntensity:lightProfile.environmentIntensity});
  const mixin={
    grass:`vec2 land=vGround.xz;
      float mineral=clamp(vSurface.x,0.0,1.0);
      // Worldgen's patchiness and root-to-tip palette apply at field scale,
      // so the landscape carries the same grass finish above the blade LOD.
      float density=groundNoise(land*.071)*.72+groundNoise(land*.31)*.28;
      float dry=smoothstep(.48,.8,groundNoise(land*.121+vec2(15.,27.)));
      vec3 fresh=mix(vec3(.042,.091,.032),vec3(.098,.182,.064),density);
      vec3 canopy=mix(fresh,fresh*vec3(1.3,1.12,.55),dry*.45);
      vec3 base=diffuseColor.rgb;
      vec2 tufts=land*1.7;
      float canopyGrain=mix(.5,groundNoise(tufts)*.64+groundNoise(tufts*2.7)*.36,detailMix(tufts));
      vec3 blade=mix(base,canopy,.75)*(.81+.30*density+.22*canopyGrain);
      vec3 substrate=base*(.89+groundNoise(land*.76)*.20);
      diffuseColor.rgb=mix(blade,substrate,mineral);`,
    land:`diffuseColor.rgb*=.91+groundNoise(vGround.xz*.77)*.18;`,
    court:`vec2 grains=vGround.xz*78.0;
      float mineral=mix(.52,groundNoise(grains),detailMix(grains));
      diffuseColor.rgb *= .90+.13*mineral+.08*groundNoise(vGround.xz*.7);`,
    soil:`vec2 soilPos=vGround.xz;
      float packing=groundNoise(soilPos*.19)*.55+groundNoise(soilPos*1.6)*.45;
      vec2 minerals=soilPos*105.0;
      float grit=(groundNoise(minerals)-.5)*detailMix(minerals);
      float weathering=groundNoise(soilPos*.058);
      diffuseColor.rgb*=.85+.17*packing+.10*weathering+.115*grit;`,
    asphalt:`vec2 grit=vGround.xz*40.0;
      float aggregate=mix(.5,groundNoise(grit),detailMix(grit));
      float weathering=groundNoise(vGround.xz*.31);
      float useMarking=step(.0,vSurface.y);
      float twoWay=step(${roadPaintMode.doubleYellow}.0,vSurface.y);
      float whiteLanes=step(${roadPaintMode.whiteLanes}.0,vSurface.y)*(1.0-twoWay);
      float centerDistance=abs(abs(vSurface.x)-.115*twoWay);
      float centerPaint=1.0-smoothstep(.045,.045+max(fwidth(vSurface.x),.009),centerDistance);
      float stripe=abs(fract(vSurface.x+.5)-.5);
      float lanePaint=(1.0-smoothstep(.015,.015+max(.006,fwidth(vSurface.x)),stripe))*
        step(.32,vSurface.x);
      centerPaint=mix(centerPaint,lanePaint,whiteLanes);
      float cycle=mod(vSurface.y-whiteLanes*${roadPaintMode.whiteLanes}.0,12.0);
      float dash=smoothstep(.18,.4,cycle)*(1.0-smoothstep(3.15,3.45,cycle));
      float markings=useMarking*centerPaint*mix(dash,1.0,twoWay)*(.74+aggregate*.26);
      diffuseColor.rgb*=.91+aggregate*.12+(weathering-.5)*.083;
      vec3 stripeColor=mix(vec3(.73,.57,.20),vec3(.67,.67,.62),whiteLanes);
      diffuseColor.rgb=mix(diffuseColor.rgb,stripeColor,markings*.81);`,
    wall:`float grain=groundNoise(vGround.xz*8.0+vGround.y*2.7);
      vec2 cell=fract(vSurface);
      float antiAlias=max(.024,length(fwidth(vSurface)));
      float bay=1.0-smoothstep(.27,.27+antiAlias,abs(cell.x-.5));
      float glazing=1.0-smoothstep(.24,.24+antiAlias,abs(cell.y-.53));
      float frame=bay*glazing*step(.0,vSurface.x);
      float glass=frame*smoothstep(.028,.054,.27-abs(cell.x-.5))*smoothstep(.022,.045,.24-abs(cell.y-.53));
      float mullion=1.0-smoothstep(.012,.018+antiAlias,abs(cell.x-.5));
      float variation=groundHash(floor(vSurface)+floor(vGround.xz*.017));
      float boarding=smoothstep(.10,.25,fract(vGround.y*6.2))*detailMix(vec2(vGround.y*6.2));
      vec2 siding=vec2(-vSurface.x-2.0,vSurface.y);
      vec2 boards=vec2(siding.x*.34,siding.y*5.1);
      float lap=smoothstep(.02,.18,fract(boards.y));
      float hue=groundNoise(vec2(boards.x,floor(boards.y)*.46));
      float paintedBoards=mix(.98,mix(.75,1.05,lap)+hue*.12,detailMix(boards));
      vec3 reflection=mix(vec3(.032,.054,.070),vec3(.18,.24,.28),smoothstep(.33,.76,cell.y)*(.45+variation*.55));
      diffuseColor.rgb*=mix(.86+grain*.15+boarding*.055,paintedBoards,step(vSurface.x,-1.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.63,frame*.91);
      diffuseColor.rgb=mix(diffuseColor.rgb,reflection,glass*(1.0-mullion*.8));`,
    window:`float grain=groundNoise(vGround.xz*8.0+vGround.y*2.7);
      float boarding=smoothstep(.10,.25,fract(vGround.y*6.2))*detailMix(vec2(vGround.y*6.2));
      diffuseColor.rgb*=.86+grain*.15+boarding*.055;`,
    roof:`vec2 surfaceCells=vec2(vGround.x*.82+vGround.z*.57,vGround.z*.82-vGround.x*.57);
      float grain=groundNoise(surfaceCells*9.5);
      float row=surfaceCells.y*4.6;
      float shingle=groundHash(vec2(floor(surfaceCells.x*3.1+floor(row)*.5),floor(row)));
      float lap=smoothstep(.0,.17,fract(row))*detailMix(vec2(row));
      diffuseColor.rgb*=.79+grain*.13+shingle*.19+lap*.05;`,
  }[mode];
  const applyScan=qualityScan(mode);
  mat.customProgramCacheKey=()=>mode;
  mat.onBeforeCompile=shader=>{
    const vary='varying vec3 vGround; varying vec2 vSurface;';
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${vary}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=(modelMatrix*vec4(position,1.0)).xyz; vSurface=uv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      `#include <common>\n${vary}\n${noise}`)
      .replace('#include <color_fragment>',`#include <color_fragment>\n${mixin}`);
    applyScan?.(shader);
  };
  return mat;
}

export function atmosphere() {
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{...panoramaUniforms,sun:{value:sunlight},horizon:{value:fogColor},top:{value:SKY_TOP}},
    vertexShader:`varying vec3 vSky;
      void main(){
        vSky=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`varying vec3 vSky; uniform vec3 sun, horizon, top;
      ${noise}
      ${skyLighting}
      void main(){
        vec3 dir=normalize(vSky);
        float disk=smoothstep(.99980,.99994,dot(dir,sun));
        gl_FragColor=vec4(airColor(dir,sun,horizon,top)+vec3(3.0,2.42,1.66)*disk*(1.0-skyReady),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1750,34,18),material);
  mesh.frustumCulled=false;
  // Draw opaque scenery first so the depth test rejects sky fragments
  // behind terrain and buildings, including in the water reflection.
  mesh.renderOrder=10;
  return mesh;
}

function fenceScreenMaterial() {
  const side=64, pixels=new Uint8Array(side*side*4);
  const gap=value=>Math.abs(value-Math.round(value));
  for (let row=0;row<side;row++) for (let col=0;col<side;col++) {
    const u=(col+.5)/side,v=(row+.5)/side, distance=Math.min(gap(u+v),gap(u-v));
    const alpha=255*Math.max(0,Math.min(1,(.044-distance)*side));
    pixels.set([255,255,255,alpha],(row*side+col)*4);
  }
  const map=new THREE.DataTexture(pixels,side,side,THREE.RGBAFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,color:'#a8b1a9',metalness:.32,roughness:.67,
    alphaTest:.39,alphaToCoverage:true,side:THREE.DoubleSide});
}

export function makeMaterials() {
  const time={value:0};
  return {
    time,
    terrain:surface('grass',.83),land:surface('land',.91),soil:surface('soil',.96),
    landmarks:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,side:THREE.DoubleSide}),
    fenceScreen:fenceScreenMaterial(),
    tankCoating:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.09}),
    court:surface('court',.82),
    courtMarkings:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84,side:THREE.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}),
    roads:surface('asphalt'),walls:surface('wall'),windows:surface('window'),roofs:surface('roof'),water:kitLakeMaterial(time),
  };
}

function leafTexture(needles,distant,close) {
  const side=128, size=side*(distant?1:2), texels=new Uint8Array(size*side*4);
  function paint(tile,x0,y0,angle,length,width,value) {
    const co=Math.cos(angle),si=Math.sin(angle);
    for (let y=Math.max(0,Math.floor(y0-length));y<Math.min(side,y0+length);y++) {
      for (let x=Math.max(0,Math.floor(x0-length));x<Math.min(side,x0+length);x++) {
        const dx=x-x0,dy=y-y0;
        const u=(dx*co+dy*si)/length,v=(-dx*si+dy*co)/width;
        if (Math.abs(u)**1.65+v*v>1) continue;
        const at=(y*size+x+tile*side)*4;
        const vein=Math.abs(v)<.13 ? 9 : 0;
        texels[at]=value+vein; texels[at+1]=value+vein; texels[at+2]=value+vein;
        texels[at+3]=255;
      }
    }
  }
  if (!distant) {
    // Interleaved offshoots and leaf pairs give each spray thin, open edges.
    // Small leaves and needle bundles follow the twigs at both distances.
    for (let twig=0;twig<8;twig++) {
      const seed=twig*13.417+Number(needles)*129.1;
      const handed=twig%2===0 ? 1 : -1;
      const angle=twig===7 ? 1.54 : 1.57-handed*(.52+hash(seed+3)*.76);
      const ux=Math.cos(angle),uy=Math.sin(angle);
      const baseX=(.45+.11*hash(seed+7))*side,baseY=(.11+twig*.074)*side;
      const reach=(.25+hash(seed+21)*.24-twig*.013)*side;
      const pairs=close ? 9 : 7;
      paint(0,baseX+ux*reach*.50,baseY+uy*reach*.50,angle,reach*.53,needles?.52:.62,158);
      for (let n=0;n<pairs;n++) for (const handedness of [-1,1]) {
        const key=seed+n*8.1+handedness*3.77;
        const t=(n+.55+hash(key+43)*.57)/pairs;
        const reachSide=(.025+hash(key+5)*.047)*(1-t*.42)*side*handedness;
        const x=baseX+ux*reach*t-uy*reachSide,y=baseY+uy*reach*t+ux*reachSide;
        const face=angle+handedness*(.51+hash(key+72)*.81);
        const length=(needles?.056:.044)*side*(.65+hash(key+45)*.69)*(1-t*.26);
        const width=length*(needles?.27:.37+hash(key+94)*.22);
        const value=Math.round(163+hash(key+99)*57+21*t);
        paint(0,x,y,face,length,width,value);
      }
    }
  }
  // Sprays use the isolated cluster. Closed crown faces use distributed
  // foliage so long side triangles cannot stretch a blank border into holes.
  const grid=close?15:17;
  for (let j=0;j<grid;j++) for (let i=0;i<grid;i++) {
    const seed=i*13.71+j*17.22+Number(needles)*51;
    const x=(i+hash(seed+2))*side/grid,y=(j+hash(seed+31))*side/grid;
    const length=(needles?6.5+hash(seed+4)*4:4.5+hash(seed+4)*3)*(close?1:1.24);
    paint(distant?0:1,x,y,hash(seed)*Math.PI*2,length,length*(needles?.29:.57),167+Math.round(hash(seed+7)*78));
  }
  // Keep the transparent margin needed by filtering, including across mip levels.
  // The spray tile is sampled using the same inset wherever it is instanced.
  let west=side,south=side,east=0,north=0;
  for (let row=0;row<side;row++) for (let col=0;col<size;col++) {
    const i=(row*size+col)*4;
    if (!texels[i+3]) texels[i]=texels[i+1]=texels[i+2]=216;
    else if (!distant && col<side) {
      west=Math.min(west,col);east=Math.max(east,col+1);
      south=Math.min(south,row);north=Math.max(north,row+1);
    }
  }
  const texture=new THREE.DataTexture(texels,size,side,THREE.RGBAFormat);
  if (!distant) {
    const insetU=value=>THREE.MathUtils.clamp((value/size-.008)/.484,0,1);
    const guard=8;
    texture.userData.sprayBounds=[insetU(west-guard),Math.max(0,(south-guard)/side),
      insetU(east+guard),Math.min(1,(north+guard)/side)];
  }
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

function leafMaterial(needles,distant=false,close=false) {
  const properties={
    color:'#f1f1e6',vertexColors:true,map:leafTexture(needles,distant,close),
    alphaTest:distant?.35:.44,side:distant?THREE.FrontSide:THREE.DoubleSide,
  };
  const mat=!close ? new THREE.MeshLambertMaterial(properties) :
    new THREE.MeshStandardMaterial({...properties,roughness:.91});
  // Crown normals follow the foliage volume rather than the intersecting card planes.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', 'normal *= 1.0;'));
  };
  mat.customProgramCacheKey=()=> 'foliage-volume';
  return mat;
}

function treeStructure(height,radius,style) {
  const conifer=style===3;
  const lean=radius*[.14,-.21,.28,.08][style];
  const sweep=radius*[.11,.20,-.26,.034][style];
  const stem=[
    new THREE.Vector3(0,-.12,0),
    new THREE.Vector3(lean*.14,height*.23,sweep*.29),
    new THREE.Vector3(lean*.74,height*.50,sweep*.83),
    new THREE.Vector3(lean,height*.76,sweep),
    new THREE.Vector3(lean*.82,height*(conifer?.99:.91),sweep*.76),
  ];
  const stemAt=fraction=>{
    const index=stem.findIndex(point=>point.y>=height*fraction);
    const upper=stem[index],lower=stem[index-1];
    return lower.clone().lerp(upper,(height*fraction-lower.y)/(upper.y-lower.y));
  };
  const branches=[];
  const count=[14,15,13,17][style];
  for (let i=0;i<count;i++) {
    const seed=i+53*style;
    const level=(i+.3)/count;
    const angle=i*2.39996+style*.58+(hash(seed+7)-.5)*.74;
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const attached=[.29+level*.46,.35+level*.54,.20+level*.57,.23+level*.70][style];
    const start=stemAt(attached);
    const span=conifer ? (1-level)*.95+.10 :
      Math.sin(Math.PI*(.20+level*.73))**[.57,.93,.37][style];
    const reach=radius*span*([.66,.48,.68,.75][style]+hash(seed+24)*[.29,.26,.34,.21][style]);
    const rise=height*([.068,.133,.12,-.018][style]+hash(seed+37)*[.094,.095,.17,.068][style]);
    const bend=(hash(seed+69)-.5)*reach*.61;
    const elbow=start.clone().add(new THREE.Vector3(dx*reach*.51-dz*bend, rise*.46,dz*reach*.51+dx*bend));
    const tip=start.clone().add(new THREE.Vector3(dx*reach,rise,dz*reach));
    const twigs=[-1,1].map(side=>{
      const fork=elbow.clone().lerp(tip,.14+hash(seed+side*23)*.46);
      const spread=reach*(.23+hash(seed+side*15+41)*.23);
      const forward=reach*(.22+hash(seed+side*17)*.25);
      const end=fork.clone().add(new THREE.Vector3(dx*forward-side*dz*spread,
        reach*(conifer?.06:.29)+hash(seed+side*6)*reach*.16,dz*forward+side*dx*spread));
      const bow=fork.clone().lerp(end,.53);
      bow.y+=reach*(conifer?-.025:.047);
      return {fork,bow,end,angle:Math.atan2(end.z-fork.z,end.x-fork.x),side};
    });
    branches.push({start,elbow,tip,twigs,level,angle,seed,reach});
  }
  return {stem,branches};
}

function crownLobes(height,radius,style,{stem,branches}) {
  if (style===3) {
    // Fir whorls taper toward the leader. Use the same three main whorls
    // at every distance, with smaller intervening ones closer in.
    const levels=[.46,.66,.84,.56,.75];
    return levels.map((level,i)=>{
      const branch=branches[Math.min(branches.length-1,Math.floor((level-.24)/.70*branches.length))];
      const center=branch.start.clone().lerp(branch.tip,i<3?.16:.25);
      center.y=height*level;
      const width=radius*[.92,.66,.34,.73,.46][i];
      return {center,width,depth:width*.88,rise:height*[.17,.15,.14,.085,.09][i],
        drop:height*(i<3?.14:.067),heading:branch.angle+.34,seed:branch.seed};
    });
  }
  const used=new Set();
  const heightFractions=[[.56,.74,.81,.65,.70],[.58,.76,.84,.72,.90],[.48,.64,.82,.57,.72]][style];
  return heightFractions.map((heightFraction,i)=>{
    const heading=style*.56+i*2.39996;
    let highest=-Infinity,chosen;
    for (const branch of branches) {
      if (used.has(branch)) continue;
      const spread=branch.reach/radius;
      const score=Math.cos(heading-branch.angle)+spread*.38-Math.abs(branch.tip.y/height-heightFraction)*1.4;
      if (score>highest) {highest=score;chosen=branch;}
    }
    used.add(chosen);
    const center=chosen.tip.clone().lerp(chosen.start,i<3?.45:.36);
    center.y=center.y*.45+height*heightFraction*.55;
    if (i===2) center.lerp(stem[3],.24);
    const width=radius*[.70,.66,.51,.46,.38][i]*[1,.81,.92][style];
    const rise=Math.min(height-center.y+radius*.08,height*[.17,.19,.23,.115,.12][i]*[1,1.14,.84][style]);
    return {center,width,depth:width*(.86+hash(chosen.seed+76)*.22),rise,
      drop:height*[.19,.19,.165,.125,.11][i],heading:chosen.angle,seed:chosen.seed};
  });
}

function crownGeometry(height,radius,style,structure,lobes,level,sprayBounds) {
  const close=level===0, distant=level===2;
  const positions=[], normals=[], uv=[], colors=[], indices=[];
  const bounds=new THREE.Box3(), boundPoint=new THREE.Vector3();
  const needles=style===3;
  function vertex(center,x,y,z,u,v,shade,lobeFace=false) {
    const i=positions.length/3;
    positions.push(x,y,z);
    if (lobeFace) bounds.expandByPoint(boundPoint.set(x,y,z));
    const nx=x*.34+(x-center.x)*.86,nz=z*.34+(z-center.z)*.86;
    const ny=(y-center.y)*.81+(y/height-.56)*radius*.72+.08;
    const length=Math.hypot(nx,ny,nz)||1;
    normals.push(nx/length,ny/length,nz/length);
    uv.push(distant?u:lobeFace?.516+u*.468:.008+u*.484,v);
    colors.push(shade,shade,shade);
    return i;
  }

  // Stagger the simplified rings so fewer faces can follow the crown
  // volume from above and below. The clumps remain closed at every tier.
  function lobe({center,width,depth,rise,drop,heading,seed},sides,rounded) {
    const shade=.70+.23*center.y/height+hash(seed+15)*.12;
    const top=vertex(center,center.x+width*.07,center.y+rise,center.z-depth*.09,.53,.46,shade*1.07,true);
    const bottom=vertex(center,center.x-width*.08,center.y-drop,center.z+depth*.06,.46,.53,shade*.82,true);
    const rings=close ? [[rise*.61,.73,.34],[0,1,.45],[-drop*.52,.81,.34]] :
      distant && needles ? [[rise*.24,.77,.39],[-drop*.37,.93,.46]] :
      rounded ? [[rise*.42,.88,.39],[-drop*.37,.93,.46]] : [[0,1,.455]];
    const edges=rings.map(([lift,radiusFactor,uvRadius],ring)=>Array.from({length:sides},(_,j)=>{
      const local=Math.PI*(2*j+(!close && rounded?ring:0))/sides;
      const angle=local+heading+(hash(seed+j*19+ring*37)-.5)*.19;
      const scale=radiusFactor*(.84+hash(seed+j*11+47)*.28);
      const y=center.y+lift+(hash(seed+j*7+38)-.5)*rise*.23;
      return vertex(center,center.x+Math.cos(angle)*width*scale,y,center.z+Math.sin(angle)*depth*scale,
        .5+Math.cos(local)*uvRadius,.5+Math.sin(local)*uvRadius,shade*(.87+.17*hash(seed+j*23+13))*(1+lift/height*.65),true);
    }));
    const face=(ids,coordinates)=>{
      if (distant) return ids;
      return ids.map((id,i)=>{
        const [u,v]=coordinates[i],p=id*3;
        return vertex(center,positions[p],positions[p+1],positions[p+2],u,v,colors[p],true);
      });
    };
    const capUV=[[.48,.99],[.98,.03],[.02,.03]];
    for (let j=0;j<sides;j++) {
      const next=(j+1)%sides;
      indices.push(...face([top,edges[0][next],edges[0][j]],capUV),
        ...face([bottom,edges.at(-1)[j],edges.at(-1)[next]],capUV));
      for (let k=1;k<edges.length;k++) {
        const a=edges[k-1][j],b=edges[k-1][next],c=edges[k][j],d=edges[k][next];
        const [w,x,y,z]=face([a,b,c,d],[[.02,.99],[.98,.99],[.02,.01],[.98,.01]]);
        indices.push(w,x,y,x,z,y);
      }
    }
  }

  const fullCorners=[[0,0],[1,0],[1,1],[0,1]];
  const [west,south,east,north]=sprayBounds ?? [0,0,1,1];
  const corners=[[west,south],[east,south],[east,north],[west,north]];
  function spray(center,width,depth,direction,seed,tilt) {
    const cs=Math.cos(direction),sn=Math.sin(direction);
    const lift=1/Math.hypot(1,tilt), out=tilt*lift;
    const shade=.66+.23*center.y/height+hash(seed+15)*.19;
    const first=positions.length/3;
    indices.push(first,first+1,first+2,first,first+2,first+3);
    function cardPoint(u,v) {
      const x=u*2-1,y=v*2-1;
      return boundPoint.set(center.x+x*cs*width+y*sn*depth*out,center.y+y*depth*lift,
        center.z+x*sn*width-y*cs*depth*out);
    }
    // Keep the asset's placement envelope independent of trimming blank texels.
    for (const [u,v] of fullCorners) bounds.expandByPoint(cardPoint(u,v));
    for (const [u,v] of corners) {
      const {x,y,z}=cardPoint(u,v);
      vertex(center,x,y,z,u,v,shade*(.85+v*.15));
    }
  }

  for (const clump of (close?lobes:lobes.slice(0,3))) {
    if (distant) lobe(clump,3,true);
    else if (!close) lobe({...clump,width:clump.width*.73,depth:clump.depth*.73,rise:clump.rise*.82,drop:clump.drop*.80},4,true);
    else lobe({...clump,width:clump.width*.60,depth:clump.depth*.63,rise:clump.rise*.79,drop:clump.drop*.78},8,true);
  }
  if (!distant) for (const {elbow,tip,twigs,level:branchLevel,angle,seed,reach} of structure.branches) {
    const width=needles ? (.21+reach*.39) : radius*(.245+hash(seed+10)*.115);
    const depth=width*(needles?.73:.82+hash(seed+21)*.24);
    const center=tip.clone().lerp(elbow,.15);
    center.y+=depth*.25;
    spray(center,width*(close?1:1.29),depth*(close?1:1.21),angle+.64,seed,.46+hash(seed+4)*.71);
    // Offset spray planes at the branch end to preserve gaps between the
    // outline and the inner crown, including when seen from below.
    const second=close ? center : twigs[Number(hash(seed+41)>.5)].bow.clone().lerp(center,.25);
    spray(second,width*(close?.77:1.12),depth*(close?.84:1.02),angle+2.04,seed+52,1.45+hash(seed+34)*1.14);
    if (!close) continue;
    for (const twig of twigs) {
      const tuft=twig.end.clone().lerp(twig.bow,.17);
      tuft.y+=depth*(needles?.09:.20);
      const size=.66-branchLevel*.13+hash(seed+twig.side+93)*.26;
      spray(tuft,width*size,depth*size,twig.angle+.42,seed+twig.side*90,.66+hash(seed+twig.side+67)*1.55);
      spray(tuft,width*size*.82,depth*size*.88,twig.angle+1.67,seed+twig.side*61,1.14+hash(seed+80));
      const branchlet=twig.bow.clone().lerp(twig.end,.34);
      spray(branchlet,width*size*.69,depth*size*.66,twig.angle-1.2,seed+twig.side*111,.64);
    }
  }

  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.boundingBox=bounds;
  return geometry;
}

function barkGeometry(radius,structure,level) {
  const positions=[],normals=[],uv=[],indices=[];
  const axis=new THREE.Vector3(),right=new THREE.Vector3(),side=new THREE.Vector3(),normal=new THREE.Vector3();
  function tube(points,widths,sides,root=false) {
    const start=positions.length/3;
    let distance=points[0].y;
    for (let i=0;i<points.length;i++) {
      const before=Math.max(0,i-1),after=Math.min(points.length-1,i+1);
      const point=points[i];
      if (i) distance+=point.distanceTo(points[i-1]);
      axis.subVectors(points[after],points[before]).normalize();
      if (!i) right.set(Math.abs(axis.x)<.84?1:0,0,Math.abs(axis.x)<.84?0:1);
      // Keep the radial seam continuous as the stem or branch bends.
      right.addScaledVector(axis,-right.dot(axis)).normalize();
      side.crossVectors(axis,right);
      const gradient=(widths[before]-widths[after])/points[after].distanceTo(points[before]);
      for (let j=0;j<=sides;j++) {
        const theta=j/sides*Math.PI*2;
        const x=Math.cos(theta),y=Math.sin(theta);
        normal.copy(right).multiplyScalar(x).addScaledVector(side,y);
        const flute=root && i===0 ? 1.05+.16*Math.cos(theta*3)+.12*Math.sin(theta*5) : 1;
        const width=widths[i]*flute;
        positions.push(point.x+normal.x*width,point.y+normal.y*width,point.z+normal.z*width);
        normal.addScaledVector(axis,gradient).normalize();
        normals.push(normal.x,normal.y,normal.z);
        uv.push(j/sides,distance);
        if (i && j<sides) {
          const a=start+(i-1)*(sides+1)+j,b=a+sides+1;
          indices.push(a,a+1,b,a+1,b+1,b);
        }
      }
    }
  }
  const taper=.16+radius*.039;
  const stem=structure.stem;
  if (level===2) {
    tube([stem[0],stem[1],stem[2],stem[4]],[1.19,.83,.57,.045].map(width=>width*taper),3);
  } else if (level===1) {
    tube(stem,[1.25,.83,.57,.30,.045].map(width=>width*taper),5);
  } else {
    const rootCollar=stem[0].clone().lerp(stem[1],.17);
    tube([stem[0],rootCollar,...stem.slice(1)],[1.46,1.05,.83,.57,.30,.045].map(width=>width*taper),8,true);
  }
  if (level!==2) {
    for (const [index,{start,elbow,tip,twigs,reach,level:branchLevel,seed}] of structure.branches.entries()) {
      const width=taper*(1-branchLevel*.75)*(.37+hash(seed+54)*.23);
      if (level===1 && (index%6!==0 || reach<radius*.38)) {
        if (reach>=radius*.19) tube([start,tip],[width*.82,.009],3);
        continue;
      }
      tube([start,elbow,tip],[width,width*.61,.009],level===0?6:3);
      if (level!==0 || reach<radius*.29) continue;
      for (const twig of twigs) tube([twig.fork,twig.end],[width*.36,.006],3);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  return geometry;
}

function barkMaterial() {
  const material=new THREE.MeshStandardMaterial({color:'#7a6d58',roughness:.96});
  material.defines={USE_UV:''};
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\n${noise}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 grain=vec2(vUv.x*35.0,vUv.y*2.1);
        float fracture=groundNoise(grain*.74)*.65+groundNoise(grain*2.41)*.35;
        float fissure=smoothstep(.18,.31,fracture);
        float mottling=groundNoise(vec2(vUv.x*11.0,vUv.y*.73));
        diffuseColor.rgb*=mix(.53,1.17,fissure)*(.81+.34*mottling);`);
  };
  material.customProgramCacheKey=()=> 'tree-bark';
  return material;
}

export function treeAssets() {
  const bark=barkMaterial();
  const distantBark=new THREE.MeshLambertMaterial({color:'#746754'});
  const broadleaf=leafMaterial(false),conifer=leafMaterial(true);
  const nearBroadleaf=leafMaterial(false,false,true),nearConifer=leafMaterial(true,false,true);
  const distantBroadleaf=leafMaterial(false,true),distantConifer=leafMaterial(true,true);
  return [[12.8,4.4],[15.1,3.6],[10.1,4.1],[16.4,3.45]].map(([height,radius],style)=>{
    const structure=treeStructure(height,radius,style);
    const lobes=crownLobes(height,radius,style,structure);
    const nearLeaf=style===3?nearConifer:nearBroadleaf;
    const leaf=style===3?conifer:broadleaf;
    const asset={
      height,radius,canopy:crownGeometry(height,radius,style,structure,lobes,0,nearLeaf.map.userData.sprayBounds),
      canopyMid:crownGeometry(height,radius,style,structure,lobes,1,leaf.map.userData.sprayBounds),
      canopyFar:crownGeometry(height,radius,style,structure,lobes,2),
      trunk:barkGeometry(radius,structure,0),trunkMid:barkGeometry(radius,structure,1),trunkFar:barkGeometry(radius,structure,2),
      bark,distantBark,distantLeaf:style===3?distantConifer:distantBroadleaf,leaf,nearLeaf,
    };
    asset.bounds=new THREE.Box3();
    for (const geometry of [asset.canopy,asset.canopyMid,asset.canopyFar,asset.trunk,asset.trunkMid,asset.trunkFar]) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      asset.bounds.union(geometry.boundingBox);
    }
    const crown=asset.canopy.boundingBox;
    asset.crownRadii=[Math.max(-crown.min.x,crown.max.x),Math.max(-crown.min.z,crown.max.z)];
    return asset;
  });
}
