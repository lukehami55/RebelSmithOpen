// A photographed sky gives the daytime backdrop, one of a few by place and day (sky-kinds.js); toward evening its clouds are
// relit by a table of twilight colours, down to stars and a moon. Ambient light, reflections, haze and the sun all come from
// this one sky, and change with the hour, region and season.
import * as THREE from 'three';
import {look} from '../core/look.js';
import {FILM} from './camera-look.js';
import {installChunks} from './chunks.js';
import {env} from './environment.js';
import {carried} from './light-field.js';
import {declination,season,updateWetness} from './season.js';
import {sendPicture} from './send-layers.js';
import {SKIES} from './sky-kinds.js';
import {CELLS,PHOTOS,REACH} from './sky-photos.js';

const rad=THREE.MathUtils.degToRad,deg=THREE.MathUtils.radToDeg;
export const DEFAULT_HOUR=10.2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Radiance by sun elevation in degrees: overhead, horizon away from the sun, horizon toward it.
const TABLE=[
  [-90,[.0046,.0068,.0135],[.0175,.0172,.0205],[.0175,.0172,.0205]],
  [-14,[.0055,.0085,.018],[.0195,.0205,.029],[.034,.03,.037]],
  [-8,[.008,.019,.048],[.034,.046,.078],[.2,.105,.06]],
  [-4,[.017,.045,.11],[.08,.114,.166],[.72,.375,.14]],
  [0,[.03,.082,.19],[.2,.243,.315],[1.3,.66,.24]],
  [4,[.042,.12,.28],[.3,.367,.46],[1.65,.92,.4]],
  [10,[.05,.15,.38],[.36,.46,.6],[1.4,.98,.6]],
  [20,[.055,.17,.42],[.36,.52,.68],[1.0,.93,.8]],
  [90,[.055,.17,.42],[.36,.53,.69],[.95,.92,.86]],
];
// What the open sky lays on level ground, with the little that walls and trees about a street send back into its shade: neutral
// for a sky, never magenta. By day it is about a fifth of what the sun gives; it falls slower than the sun does, and the eye opens.
const SKYLIGHT=[
  [-90,[.125,.15,.225]],[-14,[.135,.16,.24]],[-8,[.225,.255,.36]],[-4,[.35,.375,.49]],[0,[.46,.475,.59]],[5,[.52,.53,.65]],
  [10,[.53,.55,.68]],[20,[.51,.58,.74]],[30,[.53,.62,.82]],[90,[.54,.63,.84]],
];
// The colour of cloud in its own shade.
const EVEN=[.97,1,1.06];
// Street lamps on the underside of cloud: half new white ones, half old amber.
const TOWN=[1,.86,.7];
const LUMA=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
// A camera sets its white by the sun it is under, so by day the sun is hardly yellow; only a low one shows its colour.
const SUN=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.49,.21],2.4],[8,[1,.69,.42],3.3],[16,[1,.875,.71],3.55],[30,[1,.96,.86],3.65],[40,[1,.98,.905],3.74],[90,[1,.99,.945],3.86]];
const MOON={colour:[.6,.73,1],strength:.3};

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
  const exposure=(1.4+.12*(1-smooth(4,18,e))+.38*(1-smooth(-9,5,e)))*(1-.2*white*smooth(-2,14,e)-.28*white*night);
  // Snow sends light back up, and the sky some of it down again.
  const ambient=(1+.3*white*(1-night))*(1-.3*white*night);
  // Thin, broken cloud over dry ridges through to a low marine ceiling. One continuous
  // profile for the whole view, including the probe. A front replaces it from above.
  const thin=(1-humid)*(.1+.4*high)*(1-storm);
  const cover=.1*humid+(1-.1*humid)*storm;
  const direct=1-.1*humid*(1-storm)-.91*storm;
  return {density,contrast,white,exposure,ambient,night,cover,thin,direct,extinction:.00165*storm*storm,storm};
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

const TRIAL=look.has('sky');
const SKY=/* glsl */`
uniform sampler2D map,before;uniform vec4 mist;uniform vec3 gone;uniform float come,thick,turn,mirror,cloudy,relief,mean,day,night,dusk,white,contrast,cover,front,thin,lunar,seen;
uniform vec3 sun,moon,zenith,away,toward,ceiling,lowAway,lowToward,highAway,highToward;
float sHash(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float sNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(sHash(vec3(i,3.)),sHash(vec3(i+vec2(1.,0.),3.)),f.x),mix(sHash(vec3(i+vec2(0.,1.),3.)),sHash(vec3(i+1.,3.)),f.x),f.y);}
// The underside of a front: long torn folds under one roof, seen flatter and closer together toward the horizon. 0 its darkest bellies, 1 where light comes through.
float stormFolds(vec3 d,vec2 drift){
  vec2 q=d.xz/(max(d.y,0.)+.17)*mat2(.86,.5,-.32,.55)*1.25+drift;
  vec2 w=vec2(sNoise(q*.8+7.),sNoise(q*.8+31.))-.5;
  float f=sNoise(q*.62+w*1.9)*.44+sNoise(q*1.6+w*3.)*.26+sNoise(q*3.9+w*4.6)*.16+sNoise(q*9.1+w*7.)*.09+sNoise(q*21.+w*9.)*.05;
  return smoothstep(.27,.72,f);
}
// Where in the picture a look in direction d meets its clouds, which have gone by far times their height since it was taken.
vec2 skyAt(vec3 d,float far){
  d=normalize(vec3(d.xz-vec2(.871,.491)*far*max(d.y,0.),d.y).xzy);
  return vec2((atan(d.z,d.x)-turn)*mirror*.15915494+.5,asin(clamp(d.y,.004,1.))*.63661977);
}
vec3 skyColour(vec3 d){
  float up=max(d.y,.004);
  // The picture is the upper half of the sky with its sun in the middle column, and taken out (tools/sky-photos.py). Only the
  // astronomical sun should produce a hot spot, including when it sits below the clouds.
  vec2 at=skyAt(d,gone.x);
  vec3 p=textureLod(map,at,0.).rgb;
  // After some minutes the same clouds come again from where they came: that is laid over slowly, as clouds go and form.
  if (gone.z>0.) p=mix(p,textureLod(map,skyAt(d,gone.y),0.).rgb,gone.z);
  if (come<1.) p=mix(textureLod(before,at,0.).rgb,p,come); // a picture that came late
  p*=${REACH.toFixed(1)};
  if (relief>1.) p*=clamp(pow(max(dot(p,vec3(.2126,.7152,.0722)),.01)/mean,relief-1.),${TRIAL?'.25,2.6':'.45,1.35'});
  // Bare sky goes deeper upward than the pictures, as street photographs have it; cloud keeps its white.
  p*=mix(vec3(1.),vec3(.7,.82,.82),smoothstep(1.4,2.6,p.b/max(p.r,.01))*smoothstep(.04,.42,up));
  float t=clamp(.5+.5*dot(normalize(d.xz+1e-5),normalize(sun.xz+1e-5)),0.,1.);
  // Where the photograph is white rather than blue there is cloud.
  float cloud=cloudy*(1.-smoothstep(1.06,2.1,p.b/max(p.r,.01)))*smoothstep(.02,.16,d.y),body=mix(.55,clamp(dot(min(p,vec3(1.6)),vec3(.333)),0.,1.6),cloudy);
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
  vec3 late=mix(air,lit,cloud*.82*contrast*(1.-night*.6));
  vec3 clear=max(vec3(0.),mix(away,p,contrast));
  vec3 c=mix(late,clear,day);
  // Pull isolated cloud back to clear air at altitude. Under an overcast sky the
  // same photographed cloud relief shows through the grey underside.
  c=mix(c,air,thin*cloud*(1.-aureole));
  // A front's own ceiling: grey, and darkest where its cloud is thickest.
  vec3 roof=ceiling*(.58+.28*body+.12*rise);
  if (front>0.) roof=mix(roof,ceiling*vec3(.93,.98,1.05)*mix(.3,.88,stormFolds(d,mist.yz))*mix(1.,.84,smoothstep(.05,.6,up)),front);
  c=mix(c,roof,cover);
  // The same air the distance is drawn through (chunks.js), so the country ends in the sky it stands before.
  vec3 haze=mix(mix(lowAway,lowToward,t*t),mix(highAway,highToward,t*t),smoothstep(0.,.17,d.y));
  c=mix(haze,c,smoothstep(-.005,thick,d.y));
  // Fog on the ground lies before the sky as well: the longer the look through it, the less of what is above comes through.
  if (mist.x>0.) c=mix(mix(lowAway,lowToward,t*t)*(1.+.1*up),c,exp(-mist.x/max(d.y,.012)));
  // Scattering falls off with angular separation. The small core belongs
  // only to the visible sky, leaving the sun light to supply speculars.
  float halo=1./(1.+370.*(1.-disc));
  c+=toward*(halo*1.68+aureole*.21)*smoothstep(-.045,.065,sun.y)*(1.-cover)*seen;
  // Keep the moon halo in the reflection probe as well. Its sharp highlight
  // comes from the same directional light that casts shadows.
  return c+vec3(.25,.32,.45)*pow(max(0.,dot(d,moon)),900.)*.25*night*lunar;
}`;

const kindOf=({name,other=0})=>TRIAL?{...SKIES[name],...SKIES[name].trial,...SKIES[name].days?.[other]}:SKIES[name];
const pictureOf=next=>{const {from,of}=kindOf(next);return from ?? of ?? next.name;};
/** Exposure (view.js) times the film's gain (camera-look.js): what a light of one comes to on the film. Whoever sets the film anew need not touch the sky. */
const BRIM=.92*FILM.gain;
const whole=k=>({...k,relief:k.relief ?? 1,neutral:k.neutral ?? 0,even:k.even ?? .6,low:k.low ?? .2});
/** A sky's own figures; those of a milky one are its picture's, with the horizon gone toward white. */
function photoOf(next) {
  const {milk=0}=kindOf(next),own=PHOTOS[pictureOf(next)];
  if (!milk) return own;
  const pale=c=>c.map(v=>v+(1.18*LUMA(c)+.06-v)*milk);
  return {...own,away:pale(own.away),toward:pale(own.toward),highAway:pale(own.highAway),highToward:pale(own.highToward)};
}
/** How bright the sky is in the middle of its picture's range, away from the horizon. */
function meanOf({cells}) {
  let sum=0,n=0;
  for (let i=0;i<CELLS[0]*(CELLS[1]-2)*3;i+=3) {sum+=Math.log(Math.max(.01,LUMA(cells.slice(i,i+3))));n++;}
  return Math.exp(sum/n);
}

/** How bright a sky is far and wide about each point of it: its small copy, blurred, and fine enough to show no cells. */
export function wideOf({cells},fine=4) {
  const [w,h]=CELLS,W=w*fine,H=h*fine,rows=new Float32Array(W*h),data=new Uint16Array(W*H),near=[-3,-2,-1,0,1,2,3];
  const blur=(at,read)=>{const c=(at+.5)/fine-.5,m=Math.round(c);let sum=0,all=0;for (const k of near) {const f=Math.exp(-((m+k-c)**2)/2.4);sum+=f*read(m+k);all+=f;}return sum/all;};
  for (let y=0;y<h;y++) for (let x=0;x<W;x++) rows[y*W+x]=blur(x,i=>{const q=(y*w+(i+w)%w)*3;return .2126*cells[q]+.7152*cells[q+1]+.0722*cells[q+2];});
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) data[(H-1-y)*W+x]=THREE.DataUtils.toHalfFloat(Math.max(.02,blur(y,i=>rows[Math.max(0,Math.min(h-1,i))*W+x])));
  return dress(new THREE.DataTexture(data,W,H,THREE.RedFormat,THREE.HalfFloatType));
}

/** The small copy of a sky, drawn until its picture is here: the same light and nearly the same look. */
function stand(picture) {
  const [w,h]=CELLS,{cells}=PHOTOS[picture],data=new Uint16Array(w*h*4);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) for (let k=0;k<4;k++) data[((h-1-y)*w+x)*4+k]=THREE.DataUtils.toHalfFloat(k<3?cells[(y*w+x)*3+k]/REACH:1);
  return dress(new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType));
}
function dress(texture) {
  texture.wrapS=THREE.RepeatWrapping;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;
  return texture;
}
/** The picture itself, decoded away from the page's own thread. A line gone dead is given up after a minute and a half. */
async function picture(url) {
  const answer=await fetch(url,{signal:AbortSignal.timeout(90000)});
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const texture=dress(new THREE.Texture(await createImageBitmap(await answer.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none'})));
  texture.flipY=false;
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

/** How far clouds go in a second, in their own height. */
export const DRIFT=.0033;
/** [how far they have gone, how far those that come after them have, how much of those is seen], after `t` seconds. Never a jump: when one round ends the next is all that is seen. */
export const goneAt=t=>{const far=(t*DRIFT+.5)%1-.5;return [far,far-1,smooth(.44,.5,far)];};
const pause=ms=>new Promise(done=>{setTimeout(done,ms)?.unref?.();});
/** The picture, however long the line takes: asked for again, less and less often, while it is still wanted. Null when it no longer is. */
async function sooner(url,wanted) {
  for (let rest=4000;;rest=Math.min(60000,rest*2)) {
    try {return await picture(url);} catch (error) {if (rest===4000) console.warn('sky',error.message);}
    await pause(rest);
    if (!wanted()) return null;
  }
}
/** How long the arrival waits for a sky. After that the small copy stands, and the clouds come in over it when they are here. */
const PATIENCE=12000,FADE=5000;

/** base: the folder of the pictures (none: the small copies alone). Returns the dome, the sun direction, the ambient probe,
 *  choose({name,mirror}) and setHour(hour,lat). */
/** The programs a PMREMGenerator draws a scene's reflection with are linked beside the page. three draws with them as soon as it has made them,
 *  and the page stood half a second for the driver, each time before anything else was there. Resolves when they are linked. */
export async function linkReflection(renderer,pmrem,studio,size=256) {
  // (three keeps its materials to itself: under other names it goes on as it always did.)
  if (!renderer.compileAsync || !pmrem._allocateTargets || !pmrem._setSize) return;
  pmrem._setSize(size);
  const target=pmrem._allocateTargets(),{_ggxMaterial:filter,_lodMeshes:planes}=pmrem,was=renderer.getRenderTarget(),eye=new THREE.OrthographicCamera();
  // What it clears each side of the cube with: whoever asks for such a material again gets the same program, as long as this one lives.
  const box=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false}));
  let linked=[];
  // A program is made for what it is drawn into.
  renderer.setRenderTarget(target);
  try {linked=[studio,box,...filter && planes?.[1]?[new THREE.Mesh(planes[1].geometry,filter)]:[]].map(o=>renderer.compileAsync(o,eye));} finally {renderer.setRenderTarget(was);}
  await Promise.all(linked);
  target.dispose();
  return ()=>{box.geometry.dispose();box.material.dispose();};
}
export async function createSky(renderer,scene,{base=null,hour=DEFAULT_HOUR,lat=40}={}) {
  let kind=whole(kindOf({name:'fair'})),photo=photoOf({name:'fair'}),name='fair',shown='fair',which=0,turn=0,fade=null,wanted=null;
  installChunks();
  const v=()=>new THREE.Vector3(),u={map:{value:stand(shown)},before:{value:null},come:{value:1},turn:{value:0},mirror:{value:1},cloudy:{value:photo.white},relief:{value:1},mean:{value:1},day:{value:1},night:{value:0},dusk:{value:0},white:{value:0},sun:{value:v()},moon:{value:v()},zenith:{value:v()},away:{value:v()},toward:{value:v()},ceiling:{value:v()},
    contrast:{value:1},thin:{value:0},cover:{value:0},front:{value:0},mist:{value:new THREE.Vector4(0,0,0,0)},gone:{value:v()},flash:{value:new THREE.Vector4(0,0,0,0)},lunar:{value:0},seen:{value:1},held:{value:0},level:{value:1},neutral:{value:0},even:{value:.6},pit:{value:0},brim:{value:0},reading:{value:null},wide:{value:TRIAL?wideOf(photo):null},thick:{value:TRIAL?.2:.13},lowAway:{value:v()},lowToward:{value:v()},highAway:{value:v()},highToward:{value:v()}};
  const vertex='varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}';
  const make=extra=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:vertex,fragmentShader:SKY+extra});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),make(/* glsl */`
    varying vec3 vDir;uniform vec4 flash;uniform sampler2D reading,wide;uniform float held,level,neutral,even,brim,pit;
    void main(){
      vec3 d=normalize(vDir),c=skyColour(d);
      // What the eye sees of the sky, not what it lays on the ground: it is held at one brightness while the light meter opens and closes
      // on the street, not at the horizon: the haze over the far country is not held, and against a held sky it stood out as a pale rim.
      // Its bright side is taken down and its dark side up, as a telephone does: over a street neither the sun's side is blank nor the other one deep blue.
      if (held>0.) {
        float open=texture2D(reading,vec2(.5)).r;
        open=open>.05?open:1.;
        float about=texture2D(wide,vec2((atan(d.z,d.x)-turn)*mirror*.15915494+.5,asin(clamp(d.y,0.,1.))*.63661977)).r;
        c=mix(c,dot(c,vec3(.2126,.7152,.0722))*vec3(.97,1.,1.06),neutral*held*smoothstep(-.005,.1,d.y));
        c*=pow(level/open*pow(mean/about,even),held*smoothstep(-.005,.1,d.y));
        // Cloud keeps its shape to the brim of the film: what would run over is pressed together, not cut.
        float full=dot(c,vec3(.2126,.7152,.0722))*open*brim-.8;
        if (brim>0. && full>0.) c*=(.8+full/(1.+full))/(.8+full);
      }
      // Lightning: the cloud about it lit from within, the folds nearest to it most.
      if (flash.w>0.) {
        float to=.5+.5*dot(d,flash.xyz),own=clamp(dot(c,vec3(.2126,.7152,.0722))/max(dot(ceiling,vec3(.2126,.7152,.0722)),.001),.25,1.8);
        c+=vec3(.78,.84,1.)*flash.w*(.1+.35*pow(to,6.)+2.2*pow(to,60.))*own*smoothstep(-.02,.05,d.y);
      }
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
      c+=toward*15.*smoothstep(.999963-rim,.999963+rim,glow)*smoothstep(-.015,.012,sun.y)*(1.-cover)*seen;
      // Well below the horizon there is earth, whatever is missing before it: through a slit in the ground one looks into shade, not into the sky.
      if (pit>0.) c=mix(c,dot(mix(away,zenith,.4),vec3(.2126,.7152,.0722))*vec3(.1,.078,.054),pit*(1.-smoothstep(-.22,-.12,d.y)));
      // Half a level of grain, or a bare sky shows the steps of an 8 bit screen.
      c*=1.+.014*(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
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
  // Pictures on their way, by name; a late one fades in over the small copy.
  // Each is on the card before anybody has it, some rows a frame: its seventeen megabytes in one held a laptop's card for .4 s.
  const sent=async texture=>{
    if (texture) await sendPicture(renderer,texture).catch(()=>{texture.needsUpdate=true;}); // (three sends it then)
    return texture;
  };
  const fetched=new Map(),load=mine=>{if (!fetched.has(mine)) fetched.set(mine,sooner(`${base}${mine}.webp`,()=>mine===shown).then(sent).then(texture=>{if (!texture) fetched.delete(mine);return texture;}));return fetched.get(mine);},soon=here=>Promise.race([here,pause(PATIENCE)]);
  let came=0;
  const settle=()=>{u.before.value?.dispose();u.before.value=null;u.come.value=1;};
  dome.onBeforeRender=()=>{
    // As fast as their shadows (weather.js): clouds a mile up in a fresh wind.
    u.gone.value.set(...goneAt(env.uTime.value));
    if (u.come.value<1 && !fade) {const t=(performance.now()-came)/FADE;if (t>=1) settle();else u.come.value=smooth(0,1,t);}};
  const pmrem=new THREE.PMREMGenerator(renderer),probe=new THREE.LightProbe(),carrier=new THREE.AmbientLight(0xffffff,1);
  probe.intensity=1;
  // Haze needs two colours in every material; the second rides in the unused ambient term (see chunks.js).
  scene.add(probe,carrier);
  let target=null;
  // The small sky as directions, and what level ground all round gives from below.
  const [COLS,ROWS]=CELLS,rows=[...Array(ROWS)].map((_,y)=>{const e=(1-(y+.5)/ROWS)*Math.PI/2;return [Math.sin(e),Math.cos(e)];}),basis=new Array(9).fill(0),d=new THREE.Vector3(),below=new Array(9).fill(0);
  let total=0;
  for (const [sin,cos] of rows) for (let x=0;x<COLS;x++) {
    const a=x/COLS*2*Math.PI;
    d.set(cos*Math.cos(a),-sin,cos*Math.sin(a));
    THREE.SphericalHarmonics3.getBasisAt(d,basis);
    for (let j=0;j<9;j++) below[j]+=basis[j]*cos;
    total+=2*cos;
  }
  const UP=v().set(0,1,0),sum=v();
  let white=0; // how much of the ground throws the light back as snow does
  let baseDensity,appliedDensity;
  /** The probe: where in the sky the light comes from is read off the sky as drawn, how much of it and its colour off SKYLIGHT. */
  function project(state) {
    const c=probe.sh.coefficients,{cells}=photo;
    for (const q of c) q.set(0,0,0);
    const sx=state.sun.x,sz=state.sun.z,sl=Math.hypot(sx,sz) || 1;
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
      const [sin,cos]=rows[y],a=((x+.5)/COLS-.5)*2*Math.PI*u.mirror.value+turn,at=(y*COLS+x)*3,p=[cells[at],cells[at+1],cells[at+2]];
      d.set(cos*Math.cos(a),sin,cos*Math.sin(a));
      let rgb=p.map((v,k)=>Math.max(0,state.away[k]+(v-state.away[k])*state.contrast));
      const t=Math.max(0,Math.min(1,.5+.5*(Math.cos(a)*sx+Math.sin(a)*sz)/sl)),rise=Math.pow(Math.max(0,1-d.y),3.2);
      const cloud=photo.white*(1-smooth(1.06,2.1,p[2]/Math.max(p[0],.01)))*smooth(.02,.16,d.y),body=.55+(Math.min(1.6,(p[0]+p[1]+p[2])/3)-.55)*photo.white;
      if (state.day<1 || state.thin*cloud>0) {
        const air=mix(state.zenith,mix(state.away,state.toward,t*t*.95),rise);
        if (state.day<1) {
          const edge=smooth(.42,1.36,body),dusk=u.dusk.value;
          const lit=mix(state.away.map(w=>w*.84),state.toward.map(w=>w*1.12),Math.pow(t,1.5))
            .map((w,k)=>{
              const v=w*(.21+.78*body);
              return v+dusk*(1-edge)*(v*[-.47,-.41,-.15][k]+state.zenith[k]*.21)+state.toward[k]*edge*dusk*(.19+.72*t*t);
            });
          rgb=mix(mix(air,lit,cloud*.82*state.contrast*(1-state.night*.6)),rgb,state.day);
        }
        rgb=mix(rgb,air,state.thin*cloud*(1-Math.pow(Math.max(0,d.dot(state.sun)),90)));
      }
      rgb=mix(rgb,state.ceiling.map(v=>v*(.58+.28*body+.12*rise)),state.cover);
      THREE.SphericalHarmonics3.getBasisAt(d,basis);
      for (let j=0;j<9;j++) {c[j].x+=basis[j]*rgb[0]*cos;c[j].y+=basis[j]*rgb[1]*cos;c[j].z+=basis[j]*rgb[2]*cos;}
    }
    for (const q of c) q.multiplyScalar(4*Math.PI/total);
    probe.sh.getIrradianceAt(UP,sum);
    const gain=sum.toArray().map((w,k)=>state.light[k]/Math.max(w,1e-5));
    // Walls and all that faces down are lit off the ground: about half of a street's ground lies in the sun.
    const sun=sky.light,rgb=sun.colour.toArray(),level=sun.intensity*Math.max(0,sun.direction.y)*.55;
    const ground=[.205,.19,.155].map((g,k)=>(g+([.7,.725,.76][k]-g)*white)*(state.light[k]+level*rgb[k]));
    sky.skylight=state.light;sky.below=ground.slice();
    for (let k=0;k<3;k++) ground[k]*=4/total;
    c.forEach((q,j)=>q.set(q.x*gain[0]+below[j]*ground[0],q.y*gain[1]+below[j]*ground[1],q.z*gain[2]+below[j]*ground[2]));
  }
  const sky={dome,probe,ready:base===null,coming:null,get name() {return name;},sun:new THREE.Vector3(),light:{direction:new THREE.Vector3(),colour:new THREE.Color(),intensity:0},environment:null,hour,night:0,exposure:1,ambient:1,
    /** Another sky ({name, mirror}, sky-kinds.js). Its light holds from the next setHour; the promise settles when its picture is up. */
    choose(next) {
      u.mirror.value=next.mirror ?? 1;
      const mine=pictureOf(next);
      if (next.name===name && mine===shown && (next.other ?? 0)===which && (sky.ready || sky.coming)) return sky.coming ?? Promise.resolve();
      fade=null;wanted=null;
      name=next.name;shown=mine;which=next.other ?? 0;
      kind=whole(kindOf(next));photo=photoOf(next);
      env.weather.damp=kind.wet;
      updateWetness();
      settle();u.map.value.dispose();
      u.map.value=stand(shown);u.cloudy.value=photo.white;u.relief.value=kind.relief;u.mean.value=meanOf(photo);if (TRIAL) {u.thick.value=kind.low;u.seen.value=smooth(.12,.7,kind.direct);} // no disc of the sun, nor a glow about it, through whole cloud
      if (TRIAL) {u.wide.value.dispose();u.wide.value=wideOf(photo);}
      if (base===null) return Promise.resolve();
      sky.ready=false;
      const here=load(mine).then(texture=>{
        fetched.delete(mine);
        if (!texture || u.map.value===texture) return;
        if (mine!==shown) {texture.dispose();return;}
        renderer.initTexture?.(texture);
        settle();
        // Too late for the arrival: the light was this sky's all along (it is the small copy's), so only the clouds come in, slowly.
        if (sky.ready) {u.before.value=u.map.value;u.come.value=0;came=performance.now();} else u.map.value.dispose();
        u.map.value=texture;
      });
      return sky.coming=soon(here).then(()=>{if (mine===shown) {sky.ready=true;sky.coming=null;}});
    },
    /** Another sky over the same place, come over some seconds: its light and air by degrees, its clouds through the old ones (step). Its picture
     *  is fetched first; a sky asked for while another comes waits for that one, which hurries. Settles when it has begun, or is not wanted any more. */
    async turn(next,seconds=6) {
      const mine=pictureOf(next);
      wanted=next;
      if (!fade && next.name===name && mine===shown && (next.other ?? 0)===which) return;
      const texture=base===null || mine===shown?null:await soon(load(mine));
      while (fade && wanted===next) {fade.rate=3.5;await pause(60);}
      if (wanted!==next) return;
      wanted=null;
      const to={kind:whole(kindOf(next)),photo:photoOf(next)},was={kind,photo,mean:u.mean.value};
      to.mean=meanOf(to.photo);
      name=next.name;which=next.other ?? 0;
      if (mine!==shown) {
        settle();
        fetched.delete(mine);
        shown=mine;
        if (texture) renderer.initTexture?.(texture);
        u.before.value=u.map.value;u.map.value=texture ?? stand(mine);u.come.value=0;
        // The line was slow: its small copy comes now, and the picture over it when it is here.
        if (!texture && base!==null) load(mine).then(late=>{fetched.delete(mine);if (!late) return;if (mine!==shown || fade) {late.dispose();return;}renderer.initTexture?.(late);settle();u.before.value=u.map.value;u.map.value=late;u.come.value=0;came=performance.now();});
      }
      photo={...to.photo,cells:to.photo.cells.slice()};kind={...to.kind};
      fade={was,to,t:0,seconds,rate:1};
      sky.step(0);
    },
    get turning() {return fade!==null;},
    /** A sky that is coming, a frame on. Returns whether its light has changed: setHour lays it on. */
    step(dt) {
      if (!fade) return false;
      fade.t=Math.min(1,fade.t+dt*fade.rate/fade.seconds);
      const k=smooth(0,1,fade.t),{was,to}=fade,m=(a,b)=>a+(b-a)*k;
      for (const key of ['direct','more','veil','air','wet','held','relief','neutral','even','low']) kind[key]=m(was.kind[key],to.kind[key]);
      for (const key of ['away','toward','highAway','highToward','cells']) {const a=was.photo[key],b=to.photo[key],o=photo[key]=photo[key]===b?b.slice():photo[key];for (let i=0;i<o.length;i++) o[i]=m(a[i],b[i]);}
      photo.white=m(was.photo.white,to.photo.white);
      env.weather.damp=kind.wet;
      updateWetness();
      if (u.before.value) u.come.value=k;
      u.cloudy.value=photo.white;u.relief.value=kind.relief;u.mean.value=m(was.mean,to.mean);
      if (TRIAL) {u.thick.value=kind.low;u.seen.value=smooth(.12,.7,kind.direct);}
      if (fade.t>=1) {
        settle();
        if (TRIAL) {u.wide.value.dispose();u.wide.value=wideOf(photo);}
        fade=null;
      }
      return true;
    },
    /** Lightning at {x,y,z} (a direction), k as bright; 0 none. */
    flash(at,k) {u.flash.value.set(at.x,at.y,at.z,k);},
    /** Fetches a sky's picture ahead of choose(), so that light and picture change in one step. */
    fetch(next) {
      const mine=pictureOf(next);
      return base===null || mine===shown?Promise.resolve():soon(load(mine));
    },
    /** The light meter's reading (a Uniform holding a picture of one point), by which the sky is held. */
    follow(reading) {u.reading=dome.material.uniforms.reading=reading;},
    /** How high the eye stands above the ground. From the air what is not there yet, or no more, lies in haze as before. */
    stand(metres) {u.pit.value=1-smooth(40,160,metres);},
    /** Everything the hour decides. Cheap enough to call while a slider moves. mirrored=false: all but the picture that surfaces mirror, for the
     *  frames between while a weather comes. */
    setHour(next,latitude=lat,mirrored=true) {
      sky.hour=env.uHour.value=((next%24)+24)%24;
      lat=latitude;
      const s=sunAt(sky.hour,lat),e=s.elevation,day=smooth(4,17,e),dusk=smooth(-9,-1,e)*(1-smooth(14,30,e));
      const snowing=env.weather.snow*Math.min(1,env.weather.fall*1.7); // under falling snow there is no cloud to be seen: one pale grey
      const airState=atmosphereAt(e,env.season,env.season.thaw,env.uSnow.value,env.weather.cloud*(1-.45*snowing)),front=env.weather.cloud*(1-.92*snowing),{night,contrast,thin}=airState,cover=Math.max(airState.cover,smooth(.6,.8,kind.veil)*night,.98*snowing);
      // view.air sets the base extinction on entering a biome. Never compound it on repeated time changes.
      if (scene.fog?.isFogExp2) {
        if (scene.fog.density!==appliedDensity) baseDensity=scene.fog.density;
        // The fog's own thickness rides on top, for what is drawn without lights; lit shaders take it off again and lay the fog where it lies (chunks.js).
        scene.fog.density=appliedDensity=baseDensity*airState.density*kind.air+airState.extinction+env.weather.haze+env.air[0].g;
      }
      const sun=direction(e,s.azimuth),luna=moonAt(sky.hour,lat),moon=direction(luna.elevation,luna.azimuth);
      const state={sun,day,night,contrast,thin,cover,zenith:at(TABLE,e,1),away:at(TABLE,e,2),toward:at(TABLE,e,3)};
      // Under a whole sky of cloud there is no sunset to see. A front's own cloud is grey at any hour.
      state.toward=mix(state.toward,EVEN.map(w=>w*.6*LUMA(state.toward)),kind.veil*.85*(1-day));
      // At night low cloud is lit from below, by the town: that is why a wet night in a street is never black.
      const town=env.town.value*night*cover;
      state.ceiling=EVEN.map((w,k)=>w*(.92+1.05*snowing*day)*LUMA(state.away)+TOWN[k]*town*.028);
      turn=Math.atan2(sun.z,sun.x);
      sky.moon=luna;
      u.thin.value=thin;u.cover.value=cover;u.front.value=front*front;u.lunar.value=luna.strength*(1-cover);
      u.contrast.value=contrast;
      u.held.value=TRIAL?.85*day*(1-cover):0;u.level.value=kind.held/FILM.gain;u.neutral.value=kind.neutral;u.even.value=kind.even;u.brim.value=TRIAL && kind.held<3?airState.exposure*BRIM*day*(1-cover):0;
      u.turn.value=turn;u.day.value=day;u.night.value=night;u.dusk.value=dusk;
      u.sun.value.copy(sun);u.moon.value.copy(moon);u.zenith.value.set(...state.zenith);u.away.value.set(...state.away);u.toward.value.set(...state.toward);u.ceiling.value.set(...state.ceiling);
      sky.sun.copy(sun);
      sky.cloudCover=cover;
      // The air at the horizon and a little above it, away from the sun and toward it: the sky and all haze share them.
      const air=w=>mix(state.zenith,w,.55),low=[mix(state.away,photo.away,day),mix(state.toward,photo.toward,day)],high=[mix(air(state.away),photo.highAway,day),mix(air(state.toward),photo.highToward,day)];
      // Keep horizontal distance cues cool across the sun, warm into it.
      for (const band of [low,high]) {
        band[0]=band[0].map((v,k)=>v*(1+[-.05,.01,.04][k]*day*(1-cover)));
        band[1]=band[1].map((v,k)=>v*(1+[.06,.02,-.02][k]*day*(1-cover)));
      }
      for (const band of [low,high]) for (let i=0;i<2;i++) band[i]=mix(band[i],state.ceiling.map(w=>w*(1-.3*front*front)),cover);
      // Fog in a town at night is lit by all its lamps: it glows, most along the ground.
      const lamplit=env.town.value*night*env.weather.mist;
      if (lamplit) for (const [band,k] of [[low,.055],[high,.036]]) for (let i=0;i<2;i++) band[i]=band[i].map((w,j)=>w+TOWN[j]*lamplit*k);
      u.lowAway.value.set(...low[0]);u.lowToward.value.set(...low[1]);u.highAway.value.set(...high[0]);u.highToward.value.set(...high[1]);
      scene.fog?.color.setRGB(...low[0]);
      carrier.color.setRGB(...low[1]);
      carried[3].b=Math.atan2(sun.z,sun.x);
      carried[0].setRGB(...high[0]);carried[1].setRGB(...high[1]);
      // The light: sun while it is up, then the moon. Shadows never lie flatter than a few degrees.
      const strength=at(SUN,e,2)*smooth(-3.5,0,e)*kind.direct,up=e>-3.5;
      sky.light.direction.copy(up?direction(Math.max(e,5),s.azimuth):direction(Math.max(luna.elevation,5),luna.azimuth));
      if (up) sky.light.colour.setRGB(...at(SUN,e,1));else sky.light.colour.setRGB(...MOON.colour);
      sky.light.intensity=airState.direct*(up?strength:MOON.strength*luna.strength*smooth(-3.5,-9,e)*kind.direct);
      sky.night=night;
      sky.exposure=airState.exposure;
      sky.ambient=airState.ambient;
      white=u.white.value=airState.white;
      env.uNight.value=1-smooth(-5,4,e);
      env.uSun.value.copy(sky.light.direction);
      env.uSunColor.value.copy(sky.light.colour).multiplyScalar(airState.direct*kind.direct*(up?1:luna.strength));
      // Cloud gives its light back evenly and without its blue. Once the sun is down a grey sky is no brighter than a clear one.
      const more=1+(kind.more-1)*smooth(-2,22,e),plain=at(SKYLIGHT,e,1),veil=Math.max(kind.veil,cover),even=EVEN.map(w=>w*LUMA(plain));
      state.light=mix(plain,even,veil).map((w,k)=>w*(more+(1.25-more)*airState.storm)*(1+.3*snowing*day)+TOWN[k]*town*.13);
      project(state);
      if (!mirrored && target) return;
      const old=target;
      target=pmrem.fromScene(studio,0,.1,10);
      scene.environment=sky.environment=target.texture;
      old?.dispose();
    },
  };
  const done=await linkReflection(renderer,pmrem,studio).catch(error=>console.warn('sky',error.message));
  sky.setHour(hour,lat);
  done?.();
  return sky;
}
