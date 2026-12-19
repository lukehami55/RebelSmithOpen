// A photographed sky gives the daytime backdrop; toward evening its clouds are relit by a
// table of twilight colours, down to stars and a moon. Ambient light, reflections, haze and
// the sun all come from this one sky, and change with the hour, region and season.
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {installChunks} from './chunks.js';
import {env} from './environment.js';
import {carried} from './light-field.js';
import {declination,season} from './season.js';

const rad=THREE.MathUtils.degToRad,deg=THREE.MathUtils.radToDeg;
export const DEFAULT_HOUR=10.2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Radiance by sun elevation in degrees: overhead, horizon away from the sun, horizon toward it.
const TABLE=[
  [-90,[.0052,.0082,.0175],[.0165,.0185,.0275],[.0165,.0185,.0275]],
  [-14,[.006,.0098,.0215],[.0185,.0215,.034],[.034,.03,.037]],
  [-8,[.008,.019,.054],[.034,.049,.088],[.23,.09,.072]],
  [-4,[.015,.042,.118],[.104,.105,.17],[.78,.236,.099]],
  [0,[.028,.077,.205],[.275,.168,.235],[1.47,.33,.105]],
  [4,[.042,.117,.302],[.38,.259,.34],[1.79,.602,.191]],
  [10,[.069,.188,.49],[.418,.434,.56],[1.48,.846,.42]],
  [20,[.103,.274,.62],[.48,.57,.72],[1.02,.92,.78]],
  [90,[.105,.288,.64],[.48,.59,.75],[.95,.92,.86]],
];
const SUN=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.47,.19],1.85],[8,[1,.61,.32],2.92],[16,[1,.768,.53],3.52],[30,[1,.898,.735],3.76],[40,[1,.94,.824],3.84],[90,[1,.96,.885],3.94]];
const MOON={colour:[.6,.73,1],strength:.62};

/** Climate is a proxy for atmospheric moisture. Thin air deepens the blue and
 * sharpens clouds, low sun and melting snow soften the distant hills. */
export function atmosphereAt(e,{height,rain,tempC},wet,snow,storm=0) {
  const high=smooth(350,3100,height),low=1-smooth(0,24,e),night=1-smooth(-12,-3,e);
  const humid=smooth(.8,3.5,rain)*(.65+.35*smooth(-5,22,tempC))*(1-.55*high);
  const moisture=.7*humid+.3*wet;
  const density=(1-.21*high+.31*moisture)*(1+low*(.09+.18*moisture));
  const contrast=1+.12*high-.2*moisture-.055*low;
  const white=snow*(.75+.25*snow);
  // Adapt only to sky and snow. Passing under a bridge cannot trigger an exposure change.
  const exposure=(1+.2*(1-smooth(4,18,e))+.7*(1-smooth(-9,5,e)))*(1-.13*white*smooth(-2,14,e)-.28*white*night);
  const twilight=low*smooth(-10,-2,e);
  // In grazing light the sun-facing walls stay bright while the ground
  // receives only a small share of that light. Preserve that separation.
  const ambient=(1+.95*(1-smooth(0,22,e))+.48*twilight+3.45*night)*(1-.3*white*night)
    *(1-(.16+.19*twilight)*smooth(-3,5,e)*(1-storm)+.08*night);
  // Thin, broken cloud over dry ridges through to a low marine ceiling. One continuous
  // profile for the whole view, including the probe. A front replaces it from above.
  const thin=(1-humid)*(.28+.47*high)*(1-storm);
  const cover=.32*humid+(1-.32*humid)*storm;
  const direct=1-.18*humid*(1-storm)-.91*storm;
  return {density,contrast,white,exposure,ambient,night,cover,thin,direct,extinction:.00165*storm*storm};
}
function at(table,e,k) {
  let i=1;
  while (i<table.length-1 && table[i][0]<e) i++;
  const a=table[i-1],b=table[i],t=Math.max(0,Math.min(1,(e-a[0])/(b[0]-a[0])));
  return Array.isArray(a[k])?mix(a[k],b[k],t):a[k]+(b[k]-a[k])*t;
}

/** The clock's noon: an hour late while it is put forward, which here comes and goes over some weeks. */
const noonAt=phase=>{const d=phase*365;return 12.15+.85*smooth(60,92,d)*(1-smooth(288,320,d));};
/** Sun direction for a local clock hour at a latitude and time of year. */
export function sunAt(hour,lat=40,phase=season()) {
  return horizon(lat,declination(phase),rad((hour-noonAt(phase))*15));
}
function horizon(lat,decl,h) {
  const phi=rad(lat);
  const sinE=Math.sin(phi)*Math.sin(decl)+Math.cos(phi)*Math.cos(decl)*Math.cos(h),elevation=Math.asin(sinE);
  const azimuth=Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(phi)-Math.tan(decl)*Math.cos(phi))+Math.PI; // from north, clockwise
  return {elevation:deg(elevation),azimuth:deg(azimuth)%360};
}
/** A repeating game year has twelve lunations, with one orbit's worth of seasonal tilt
 *  in addition. Longitude shifts the age at local noon. Keep the same orbit for a clock
 *  scrub through midnight (the game does not advance the date when the hour wraps). */
export function moonAt(hour,lat=40,phase=season(),lon=env.season.lon) {
  const elongation=2*Math.PI*(12*phase-lon/(360*30));
  const orbit=2*Math.PI*(phase-80/365)+elongation;
  const decl=rad(23.44*Math.sin(orbit)+5.1*Math.sin(orbit+.8));
  const h=rad((hour-noonAt(phase))*15)-elongation;
  const dot=Math.sin(decl)*Math.sin(declination(phase))+Math.cos(decl)*Math.cos(declination(phase))*Math.cos(elongation);
  const lit=THREE.MathUtils.clamp((1-dot)/2,0,1),pos=horizon(lat,decl,h);
  return {...pos,lit,strength:Math.pow(lit,1.55)*smooth(0,14,pos.elevation)};
}
const direction=(elevation,azimuth)=>{const e=rad(elevation),a=rad(azimuth);return new THREE.Vector3(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a));};

function analyse(texture) {
  const {data,width,height}=texture.image,half=data instanceof Uint16Array;
  const read=(x,y,k)=>{const v=data[(y*width+x)*4+k];return half?THREE.DataUtils.fromHalfFloat(v):v;};
  let best=-1,bx=0,by=0;
  for (let y=0;y<height/2;y+=2) for (let x=0;x<width;x+=2) {
    const l=read(x,y,0)+read(x,y,1)+read(x,y,2);
    if (l>best) {best=l;bx=x;by=y;}
  }
  const columnAzimuth=(bx+.5)/width*Math.PI*2;
  // The clear air in a band of the photograph: cloud is the whiter part, so the blue half answers.
  const band=(centre,spread,e0,e1)=>{
    const list=[];
    for (let y=Math.floor((.5-e1/180)*height);y<(.5-e0/180)*height;y++) for (let x=0;x<width;x+=3) {
      let d=Math.abs(x/width*Math.PI*2-centre);
      d=Math.min(d,Math.PI*2-d);
      if (d<=spread) list.push([read(x,y,0),read(x,y,1),read(x,y,2)].map(v=>Math.min(4,v)));
    }
    list.sort((p,q)=>q[2]/(q[0]+.01)-p[2]/(p[0]+.01));
    const clear=list.slice(Math.floor(list.length*.08),Math.ceil(list.length*.6));
    return [0,1,2].map(k=>clear.reduce((t,c)=>t+c[k],0)/Math.max(1,clear.length));
  };
  const far=columnAzimuth+Math.PI>Math.PI*2?columnAzimuth-Math.PI:columnAzimuth+Math.PI;
  return {elevation:(.5-(by+.5)/height)*Math.PI,columnAzimuth,peak:best,toward:band(columnAzimuth,.8,.4,4),away:band(far,1.4,.4,4),
    highToward:band(columnAzimuth,.8,7,12),highAway:band(far,1.4,7,12)};
}

// The HDR is locked to one elevation. Roll its solar hotspot into the
// surrounding cloud radiance before either the sky or diffuse probe reads
// it. Operate on the source half floats once, before the first upload.
export function removeSolarDisc(texture,info) {
  const {width,height,data}=texture.image;
  if (info.peak<24) return;
  const x0=info.columnAzimuth*width/(2*Math.PI),y0=(.5-info.elevation/Math.PI)*height;
  const h=height*.055,w=Math.min(width/2,h*width/(2*height*Math.max(.05,Math.cos(info.elevation))));
  const {fromHalfFloat,toHalfFloat}=THREE.DataUtils;
  for (let y=Math.max(0,Math.floor(y0-h));y<Math.min(height,y0+h);y++) {
    for (let dx=-Math.floor(w);dx<=w;dx++) {
      const r2=(dx/w)**2+((y+.5-y0)/h)**2;
      if (r2>=1) continue;
      const i=(y*width+(Math.floor(x0)+dx+width)%width)*4;
      const peak=fromHalfFloat(Math.max(data[i],data[i+1],data[i+2]));
      if (peak<=1.25) continue;
      const roll=1.25+.54*(1-Math.exp(-(peak-1.25)/.54));
      const gain=1+(roll/peak-1)*(1-smooth(.15,1,r2));
      for (let k=i;k<i+3;k++) data[k]=toHalfFloat(fromHalfFloat(data[k])*gain);
    }
  }
}

const SKY=/* glsl */`
uniform sampler2D map;uniform float turn,day,night,dusk,white,contrast,cover,thin,lunar;
uniform vec3 sun,moon,zenith,away,toward,lowAway,lowToward,highAway,highToward;
float sHash(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 skyColour(vec3 d){
  float a=atan(d.z,d.x)+turn,up=max(d.y,.004);
  vec2 uv=vec2(fract(a*.15915494+.5),asin(clamp(up,-1.,1.))*.31830989+.5);
  // The measured disc is removed on load. Only the astronomical sun
  // should produce a hot spot, including when it sits below the clouds.
  vec3 p=texture2D(map,uv).rgb;
  // The photograph's blue leans to violet and is thinner than a clear sky's.
  p=max(p+vec3(-.1,.035,.08)*max(0.,p.b-p.r),0.);
  float t=clamp(.5+.5*dot(normalize(d.xz+1e-5),normalize(sun.xz+1e-5)),0.,1.);
  // Where the photograph is white rather than blue there is cloud.
  float cloud=(1.-smoothstep(1.02,1.75,p.b/max(p.r,.01)))*smoothstep(.02,.16,d.y),body=clamp(dot(min(p,vec3(1.6)),vec3(.333)),0.,1.6);
  float rise=pow(clamp(1.-up,0.,1.),3.2),near=t*t;
  vec3 air=mix(zenith,mix(away,toward,near*.95),rise);
  float disc=clamp(dot(d,sun),0.,1.);
  float aureole=pow(disc,90.);
  air+=toward*(aureole*.72+pow(disc,9.)*.19)*dusk;
  // The bright fine edges catch low sunlight before the cloud base.
  float edgeLight=smoothstep(.42,1.36,body);
  vec3 lit=mix(away*.84,toward*1.12,pow(t,1.5))*(.21+.78*body);
  // Cooler self-shadow on thick cloud below the sunlit rim.
  lit=mix(lit,lit*vec3(.53,.59,.85)+zenith*.21,dusk*(1.-edgeLight));
  lit+=toward*edgeLight*dusk*(.19+.72*near);
  vec3 late=mix(air,lit,cloud*.82*contrast*(1.-night*.35));
  vec3 clear=max(vec3(0.),mix(away,p,contrast));
  clear*=mix(vec3(.54,.87,1.1),vec3(1.04,1.026,1.),cloud);
  vec3 c=mix(late,clear,day);
  // Pull isolated cloud back to clear air at altitude. Under an overcast sky the
  // same photographed cloud relief shows through the grey underside.
  c=mix(c,air,thin*cloud*(1.-aureole));
  c=mix(c,away*vec3(.78,.86,.96)*(.58+.28*body+.12*rise),cover);
  // The same air the distance is drawn through (chunks.js), so the country ends in the sky it stands before.
  vec3 haze=mix(mix(lowAway,lowToward,t*t),mix(highAway,highToward,t*t),smoothstep(0.,.17,d.y));
  c=mix(haze,c,smoothstep(-.005,.13,d.y));
  // Scattering falls off with angular separation. The small core belongs
  // only to the visible sky, leaving the sun light to supply speculars.
  float halo=1./(1.+370.*(1.-disc));
  c+=toward*(halo*1.68+aureole*.21)*smoothstep(-.045,.065,sun.y)*(1.-cover);
  // Keep the moon halo in the reflection probe as well. Its sharp highlight
  // comes from the same directional light that casts shadows.
  return c+vec3(.25,.32,.45)*pow(max(0.,dot(d,moon)),900.)*.25*night*lunar;
}`;

/** url: the photograph. Returns the dome, the sun direction, the ambient probe and setHour(hour,lat). */
export async function createSky(renderer,scene,{url,hour=DEFAULT_HOUR,lat=40}) {
  const texture=await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(url);
  texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  const info=analyse(texture),photo=info.columnAzimuth-Math.PI; // angle of atan2(z,x) where the photo's sun lies
  removeSolarDisc(texture,info);
  installChunks();
  const v=()=>new THREE.Vector3(),u={map:{value:texture},turn:{value:0},day:{value:1},night:{value:0},dusk:{value:0},white:{value:0},sun:{value:v()},moon:{value:v()},zenith:{value:v()},away:{value:v()},toward:{value:v()},
    contrast:{value:1},thin:{value:0},cover:{value:0},lunar:{value:0},lowAway:{value:v()},lowToward:{value:v()},highAway:{value:v()},highToward:{value:v()}};
  const vertex='varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}';
  const make=extra=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:vertex,fragmentShader:SKY+extra});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),make(/* glsl */`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=skyColour(d);
      if (night>.02) {
        // Stars sit on a fixed lattice of directions; their size never falls under a pixel, so they hold still.
        vec3 q=d*58.,id=floor(q),f=fract(q)-.5;
        float h=sHash(id),px=max(length(fwidth(q)),1e-4);
        vec3 o=vec3(sHash(id+7.1),sHash(id+13.7),sHash(id+3.3))-.5;
        float r=length(f-o*.6),size=max(.035,px*.75);
        float star=step(.9,h)*(1.-smoothstep(size*.25,size,r))*(.25+.75*fract(h*91.7))*min(1.,.035/px*1.6);
        c+=vec3(.85,.92,1.)*star*.5*night*(1.-cover)*smoothstep(.03,.3,d.y);
        float m=dot(d,moon),edge=max(fwidth(m),1e-6);
        float face=smoothstep(.99992-edge,.99992+edge,m);
        vec3 tangent=(d-moon*m)/.01265;
        vec3 normal=tangent-moon*sqrt(max(0.,1.-dot(tangent,tangent)));
        float sunlit=smoothstep(-.06,.06,dot(normal,sun));
        vec3 rock=vec3(.95,.97,1.)*(.75+.25*sHash(floor(d*900.)));
        c=mix(c,mix(vec3(.007,.009,.014),rock,sunlit),face*night*(1.-cover)*smoothstep(0.,.04,d.y));
      }
      float glow=dot(d,sun),rim=max(fwidth(glow),1e-6);
      c+=toward*15.*smoothstep(.999963-rim,.999963+rim,glow)*smoothstep(-.015,.012,sun.y)*(1.-cover);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`));
  dome.frustumCulled=false;
  dome.renderOrder=1000;
  // On ANGLE/D3D11, sporadic instance-buffer writes can drain several
  // queued frames at once. Give the driver a regular dependency instead.
  // This late draw always runs. Re-submit its first vertex unchanged on
  // the next draw (12 bytes), without an extra draw or a CPU readback.
  const gl=renderer.getContext?.(),debug=gl?.getExtension('WEBGL_debug_renderer_info');
  if (debug && /Direct3D11/.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))) {
    const position=dome.geometry.attributes.position;
    dome.onAfterRender=()=>{
      if (position.updateRanges.length) return;
      position.addUpdateRange(0,position.itemSize);
      position.needsUpdate=true;
    };
  }
  scene.add(dome);

  // The ambient copy has no sun disc in it: that is a light of its own.
  const studio=new THREE.Scene(),studioDome=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),make(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=min(skyColour(vec3(d.x,abs(d.y),d.z)),vec3(6.));
      vec3 ground=mix(away,zenith,.4)*mix(vec3(.34,.35,.29),vec3(.82,.84,.87),white);
      gl_FragColor=vec4(mix(ground,c,smoothstep(-.06,.02,d.y)),1.);
    }`));
  studioDome.frustumCulled=false;
  studio.add(studioDome);
  const pmrem=new THREE.PMREMGenerator(renderer),probe=new THREE.LightProbe(),carrier=new THREE.AmbientLight(0xffffff,1);
  probe.intensity=1;
  // Haze needs two colours in every material; the second rides in the unused ambient term (see chunks.js).
  scene.add(probe,carrier);
  let target=null;
  const cells=[];
  {
    const {data,width,height}=texture.image,read=(x,y,k)=>Math.min(6,THREE.DataUtils.fromHalfFloat(data[(y*width+x)*4+k]));
    for (let y=8;y<height;y+=24) for (let x=8;x<width;x+=24) cells.push({e:(.5-(y+.5)/height)*Math.PI,a:((x+.5)/width-.5)*Math.PI*2,p:[read(x,y,0),read(x,y,1),read(x,y,2)]});
  }
  const basis=new Array(9).fill(0),d=new THREE.Vector3();
  let white=0; // how much of the ground throws the light back as snow does
  let baseDensity,appliedDensity;
  function project(state) {
    const c=probe.sh.coefficients;
    for (const q of c) q.set(0,0,0);
    let total=0;
    const sx=state.sun.x,sz=state.sun.z,sl=Math.hypot(sx,sz) || 1;
    const ground=[.212,.197,.166].map((g,k)=>(g+([.7,.725,.76][k]-g)*white)*(state.day+(1-state.day)*(state.away[k]*.5+state.zenith[k])*.9));
    for (const cell of cells) {
      const cos=Math.cos(cell.e),a=cell.a-state.turn;
      d.set(cos*Math.cos(a),Math.sin(cell.e),cos*Math.sin(a));
      let rgb=ground;
      if (cell.e>=0) {
        rgb=cell.p.map((p,k)=>Math.max(0,state.away[k]+(p-state.away[k])*state.contrast));
        const t=Math.max(0,Math.min(1,.5+.5*(Math.cos(a)*sx+Math.sin(a)*sz)/sl)),rise=Math.pow(Math.max(0,1-d.y),3.2);
        const cloud=(1-smooth(1.02,1.75,cell.p[2]/Math.max(cell.p[0],.01)))*smooth(.02,.16,d.y),body=Math.min(1.6,(cell.p[0]+cell.p[1]+cell.p[2])/3);
        rgb=rgb.map((v,k)=>v*([.54,.87,1.1][k]+[.5,.156,-.10][k]*cloud));
        if (state.day<1 || state.thin*cloud>0) {
          const air=mix(state.zenith,mix(state.away,state.toward,t*t*.95),rise);
          if (state.day<1) {
            const edge=smooth(.42,1.36,body),dusk=u.dusk.value;
            const lit=mix(state.away.map(w=>w*.84),state.toward.map(w=>w*1.12),Math.pow(t,1.5))
              .map((w,k)=>{
                const v=w*(.21+.78*body);
                return v+dusk*(1-edge)*(v*[-.47,-.41,-.15][k]+state.zenith[k]*.21)+state.toward[k]*edge*dusk*(.19+.72*t*t);
              });
            rgb=mix(mix(air,lit,cloud*.82*state.contrast*(1-state.night*.35)),rgb,state.day);
          }
          rgb=mix(rgb,air,state.thin*cloud*(1-Math.pow(Math.max(0,d.dot(state.sun)),90)));
        }
        rgb=mix(rgb,state.away.map((v,k)=>v*[.78,.86,.96][k]*(.58+.28*body+.12*rise)),state.cover);
      }
      THREE.SphericalHarmonics3.getBasisAt(d,basis);
      for (let j=0;j<9;j++) {c[j].x+=basis[j]*rgb[0]*cos;c[j].y+=basis[j]*rgb[1]*cos;c[j].z+=basis[j]*rgb[2]*cos;}
      total+=cos;
    }
    for (const q of c) q.multiplyScalar(4*Math.PI/total);
  }
  const sky={dome,info,texture,probe,sun:new THREE.Vector3(),light:{direction:new THREE.Vector3(),colour:new THREE.Color(),intensity:0},environment:null,hour,night:0,exposure:1,ambient:1,
    /** Everything the hour decides. Cheap enough to call while a slider moves. */
    setHour(next,latitude=lat) {
      sky.hour=env.uHour.value=((next%24)+24)%24;
      lat=latitude;
      const s=sunAt(sky.hour,lat),e=s.elevation,day=smooth(9,25,e),dusk=smooth(-9,-1,e)*(1-smooth(14,30,e));
      const airState=atmosphereAt(e,env.season,env.season.thaw,env.uSnow.value,env.weather.cloud),{night,contrast,thin,cover}=airState;
      // view.air sets the base extinction on entering a biome. Never compound it on repeated time changes.
      if (scene.fog?.isFogExp2) {
        if (scene.fog.density!==appliedDensity) baseDensity=scene.fog.density;
        scene.fog.density=appliedDensity=baseDensity*airState.density+airState.extinction;
      }
      const sun=direction(e,s.azimuth),luna=moonAt(sky.hour,lat),moon=direction(luna.elevation,luna.azimuth);
      const state={sun,day,night,contrast,thin,cover,zenith:at(TABLE,e,1),away:at(TABLE,e,2),toward:at(TABLE,e,3),turn:photo-Math.atan2(sun.z,sun.x)};
      sky.moon=luna;
      u.thin.value=thin;u.cover.value=cover;u.lunar.value=luna.strength*(1-cover);
      u.contrast.value=contrast;
      u.turn.value=state.turn;u.day.value=day;u.night.value=night;u.dusk.value=dusk;
      u.sun.value.copy(sun);u.moon.value.copy(moon);u.zenith.value.set(...state.zenith);u.away.value.set(...state.away);u.toward.value.set(...state.toward);
      sky.sun.copy(sun);
      sky.cloudCover=cover;
      // The air at the horizon and a little above it, away from the sun and toward it: the sky and all haze share them.
      const air=w=>mix(state.zenith,w,.55),low=[mix(state.away,info.away,day),mix(state.toward,info.toward,day)],high=[mix(air(state.away),info.highAway,day),mix(air(state.toward),info.highToward,day)];
      // Keep horizontal distance cues cool across the sun, warm into it.
      for (const band of [low,high]) {
        band[0]=band[0].map((v,k)=>v*(1+[-.16,.025,.14][k]*day));
        band[1]=band[1].map((v,k)=>v*(1+[.11,.04,-.045][k]*day));
      }
      const ceiling=state.away.map((v,k)=>v*[.78,.86,.96][k]);
      for (const band of [low,high]) for (let i=0;i<2;i++) band[i]=mix(band[i],ceiling,cover);
      u.lowAway.value.set(...low[0]);u.lowToward.value.set(...low[1]);u.highAway.value.set(...high[0]);u.highToward.value.set(...high[1]);
      scene.fog?.color.setRGB(...low[0]);
      carrier.color.setRGB(...low[1]);
      carried[3].b=Math.atan2(sun.z,sun.x);
      carried[0].setRGB(...high[0]);carried[1].setRGB(...high[1]);
      // The light: sun while it is up, then the moon. Shadows never lie flatter than a few degrees.
      const strength=at(SUN,e,2)*smooth(-3.5,0,e),up=e>-3.5;
      sky.light.direction.copy(up?direction(Math.max(e,5),s.azimuth):direction(Math.max(luna.elevation,5),luna.azimuth));
      if (up) sky.light.colour.setRGB(...at(SUN,e,1));else sky.light.colour.setRGB(...MOON.colour);
      sky.light.intensity=airState.direct*(up?strength:MOON.strength*luna.strength*smooth(-3.5,-9,e));
      sky.night=night;
      sky.exposure=airState.exposure;
      sky.ambient=airState.ambient;
      white=u.white.value=airState.white;
      env.uNight.value=1-smooth(-5,4,e);
      env.uSun.value.copy(sky.light.direction);
      env.uSunColor.value.copy(sky.light.colour).multiplyScalar(airState.direct*(up?1:luna.strength));
      project(state);
        const old=target;
      target=pmrem.fromScene(studio,0,.1,10);
        scene.environment=sky.environment=target.texture;
      old?.dispose();
    },
  };
  sky.setHour(hour,lat);
  return sky;
}
