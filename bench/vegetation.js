import {numberParam} from '../src/core/query.js';
import {benchPoint} from './query.js';
// Vegetation bench. ?at=lat,lon &tiles=1 (ring radius) &zoo=1 (every form) &blank=1
import * as THREE from 'three';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {TileSource,computeWorldOrigin,TILE} from '../src/data/tile-source.js';
import {farTrees,generateVegetation} from '../src/gen/vegetation/index.js';
import {createVegetationPrototypes} from '../src/gen/vegetation/prototypes.js';
import {VegetationLod} from '../src/gen/vegetation/lod.js';
import {createGrass} from '../src/gen/vegetation/grass.js';
import {buildSite,PAVED,PLAY,ROOF,WATER} from '../src/gen/vegetation/site.js';
import {FORM_SIZE,SHRUBS,TREES,seasonSeed} from '../src/gen/vegetation/species.js';
import {env} from '../src/render/environment.js';
import {goFull} from '../src/render/season-variants.js';

const query=new URLSearchParams(location.search),hud=document.getElementById('hud');
// A form turns and sheds like the species most often drawn with it.
const seedOf=form=>seasonSeed(form==='ornamental'?'crabapple':form,.3);
if (!query.has('blank')) start().catch(e=>{hud.textContent=e.stack;console.error(e.stack);});

async function start() {
  const renderer=new THREE.WebGLRenderer({antialias:query.get('aa')!=='0',powerPreference:'low-power'});
  renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const dusk=query.get('light')==='dusk';
  renderer.toneMappingExposure=numberParam(query,'exposure',(dusk?1.2:.78),0,8);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.info.autoReset=false;
  document.body.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.2,9000);
  const light=dusk?await duskLight(renderer,scene):await gameLight(renderer,scene);
  const {direction}=light;
  const t0=performance.now(),prototypes=await createVegetationPrototypes({renderer,quality:query.get('quality') ?? 'balanced',base:'../assets/vegetation/'});
  console.log('prototypes',Math.round(performance.now()-t0),JSON.stringify(prototypes.stats.ms));
  const lod=new VegetationLod({scene,prototypes});
  lod.setSun(direction);
  if (query.has('horizon')) {const h=numberParam(query,'horizon',640,1,10000);lod.setHorizon(h*.8,h);}
  const world={tiles:new Map(),height:()=>0,meta:[]};
  if (query.has('zoo')) zoo(scene,lod);
  else await loadPlace(scene,lod,world);
  if (query.has('far')) distant(lod,Math.floor(numberParam(query,'far',0,0,100000)),world);
  const grass=query.has('zoo') || query.get('grass')==='0'?null:createGrass({quality:query.get('quality') ?? 'balanced',world:grassWorld(world)});
  if (grass) scene.add(grass.object);

  const state={time:0,frozen:true,quality:query.get('quality') ?? 'balanced'};
  function frame() {
    light.update(camera,world);
    lod.update(camera,state.time);
    grass?.update(camera,state.time,state.quality);
    renderer.info.reset();
    renderer.render(scene,camera);
  }
  const gl=renderer.getContext();
  // Edges are coverage, not cut: a black and a white ground behind the plant tell how much of each pixel it fills.
function seen(px,w,H) {
  const white=new Uint8Array(px.length);
  renderer.toneMapping=THREE.LinearToneMapping; // the film curve would clip a colour before it is compared
  renderer.setClearColor(0xffffff,1);frame();gl.readPixels(0,0,w,H,gl.RGBA,gl.UNSIGNED_BYTE,white);
  renderer.setClearColor(0x000000,1);frame();gl.readPixels(0,0,w,H,gl.RGBA,gl.UNSIGNED_BYTE,px);
  let n=0,R=0,G=0,B=0;
  for (let k=0;k<px.length;k+=4) {
    const a=1-(white[k+1]-px[k+1])/255;
    if (a<.02) continue;
    n+=a;R+=a*(px[k]/255/a)**2.2;G+=a*(px[k+1]/255/a)**2.2;B+=a*(px[k+2]/255/a)**2.2;
  }
  return {cover:n/(H*H),rgb:n?[R/n,G/n,B/n]:[0,0,0]};
}
window.bench={renderer,scene,camera,lod,grass,prototypes,world,state,light,frame,ready:true,env,
    season(autumn=0,leaf=1,bloom=0) {goFull();env.uAutumn.value=autumn;env.uLeaf.value=leaf;env.uBloom.value=bloom;},
    pose({x,y,z,tx,ty,tz,fov=60}) {
      const base=world.height(x,z);
      camera.fov=fov;camera.updateProjectionMatrix();
      camera.position.set(x,base+y,z);
      camera.lookAt(tx,world.height(tx,tz)+ty,tz);
      frame();
    },
    /** Draw only one tier of every plant ('near' is the whole model, thinned by distance as in play; 'impostor'), or 'reset' as in play. */
    tier(name) {
      for (const f of Object.values(prototypes.forms)) for (const t of f.tiers) {
        t.saved??=t.range.clone();
        const on=t.name===name || (name==='all');
        t.range.copy(name==='reset'?t.saved:new THREE.Vector4(...(on?[-1,0,1e9,1.1e9]:[1e9,1.1e9,1.2e9,1.3e9])));
      }
      prototypes.impostor.atlas.fades.forEach(v=>{v.saved??=v.clone();if (name==='reset') v.copy(v.saved);else {v.x=name==='impostor'?-2:1e9;v.y=name==='impostor'?-1:1.1e9;}});
    },
    time(n=40) {
      const a=new Uint8Array(4);
      frame();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);
      const each=[];
      for (let i=0;i<n;i++) {const t=performance.now();frame();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);each.push(performance.now()-t);}
      each.sort((p,q)=>p-q);
      // The fastest quarter: other programs share this GPU.
      return {ms:each[n>>2],median:each[n>>1],tris:renderer.info.render.triangles,draws:renderer.info.render.calls,lodMs:lod.stats.ms,instances:lod.stats.instances,
        gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)};
    },
    /** Coverage and mean colour of each tier of one form against black, so tiers can be matched by number. */
    measure(name,{elevation=.08,azimuth=0,size=256}={}) {
      const form=prototypes.forms[name],out={},saved=[scene.background,scene.fog],h=FORM_SIZE[name][0],r=FORM_SIZE[name][1];
      scene.background=null;scene.fog=null;
      const hide=scene.children.filter(c=>c.isMesh && c.visible);
      hide.forEach(c=>{c.visible=false;});
      lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,0,1,1,1,0,1,1,1,seedOf(name)])}]);
      lod.cells.forEach(c=>{c.reach=1e9;});
      const w=renderer.domElement.width,H=renderer.domElement.height,px=new Uint8Array(w*H*4),d=h*8;
      renderer.setClearColor(0xff00ff,1);
      for (const t of [...form.tiers.map(t=>t.name),...(form.group==='tree'?['impostor']:[])]) {
        this.tier(t);
        const span=Math.max(h,r*2.4);
        camera.fov=2*Math.atan(span*.56/d)*180/Math.PI;camera.updateProjectionMatrix();
        camera.position.set(Math.cos(azimuth)*Math.cos(elevation)*d,h/2+Math.sin(elevation)*d,Math.sin(azimuth)*Math.cos(elevation)*d);
        camera.lookAt(0,h/2,0);
        out[t]=seen(px,w,H);
      }
      hide.forEach(c=>{c.visible=true;});
      [scene.background,scene.fog]=saved;
      return out;
    },
    /** Back away from one plant 1 m at a time while zooming to hold its size: only tier changes can alter the image. */
    dolly(name,{from=8,to=260,step=1,azimuth=.9}={}) {
      const h=FORM_SIZE[name][0],r=FORM_SIZE[name][1],saved=[scene.background,scene.fog],w=renderer.domElement.width,H=renderer.domElement.height,px=new Uint8Array(w*H*4);
      scene.background=null;scene.fog=null;
      const hide=scene.children.filter(c=>c.isMesh && c.visible);
      hide.forEach(c=>{c.visible=false;});
      lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,0,1,1,1,0,1,1,1,seedOf(name)])}]);
      renderer.setClearColor(0xff00ff,1);
      const out=[];
      for (let d=from;d<=to;d+=step) {
        camera.fov=2*Math.atan(Math.max(h,r*2.4)*.56/d)*180/Math.PI;camera.updateProjectionMatrix();
        camera.position.set(Math.cos(azimuth)*d,h*.5,Math.sin(azimuth)*d);
        camera.lookAt(0,h/2,0);
        const {cover,rgb}=seen(px,w,H);
        out.push({d,cover,lum:cover?rgb[0]*.3+rgb[1]*.59+rgb[2]*.11:0});
      }
      hide.forEach(c=>{c.visible=true;});
      [scene.background,scene.fog]=saved;
      let dc=0,dl=0,at=[0,0];
      for (let i=1;i<out.length;i++) {
        const c=Math.abs(out[i].cover/out[i-1].cover-1),q=Math.abs(out[i].lum/out[i-1].lum-1);
        if (c>dc) {dc=c;at[0]=out[i].d;}
        if (q>dl) {dl=q;at[1]=out[i].d;}
      }
      return {cover:dc,lum:dl,at,span:[Math.min(...out.map(o=>o.lum))/Math.max(...out.map(o=>o.lum)),Math.min(...out.map(o=>o.cover))/Math.max(...out.map(o=>o.cover))],rows:out.map(o=>[o.d,+o.cover.toFixed(4),+o.lum.toFixed(4)])};
    },
    /** Area (m^2 of the plant seen) and mean brightness at true screen size, every `step` metres: the whole way in at once. */
    curve(name,{from=14,to=200,step=4,elevation=.12,azimuth=.9,tier=null}={}) {
      if (this.curved) lod.removeTile('zoo');
      this.curved=true;
      this.tier(tier ?? 'reset');
      const h=FORM_SIZE[name][0],w=renderer.domElement.width,H=renderer.domElement.height,out=[];
      scene.fog=null;scene.background=null;
      scene.children.filter(c=>c.isMesh && c.visible).forEach(c=>{c.visible=false;});
      lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,.4,1,1,1,0,1,1,1,seedOf(name)])}]);
      const dir=new THREE.Vector3(Math.cos(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.sin(azimuth)*Math.cos(elevation)),px=new Uint8Array(w*H*4);
      for (let d=from;d<=to;d+=step) {
        const pxPerM=900/(2*d*Math.tan(Math.PI/6));
        camera.fov=2*Math.atan(H/pxPerM/2/d)*180/Math.PI;camera.updateProjectionMatrix();
        camera.position.copy(dir).multiplyScalar(d);camera.position.y+=h*.5;camera.lookAt(0,h/2,0);camera.updateMatrixWorld();
        const {cover,rgb}=seen(px,w,H);
        out.push([d,+(cover*H*H/pxPerM/pxPerM).toFixed(3),+(rgb[0]*.3+rgb[1]*.59+rgb[2]*.11).toFixed(5),...rgb.map(v=>+v.toFixed(5))]);
      }
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      return out;
    },
    /** One plant alone at distance d along a fixed bearing, zoomed to fill the frame (for picture strips). */
    view(name,d,{elevation=.12,azimuth=.9,background=0x8899aa}={}) {
      const h=FORM_SIZE[name][0];
      if (!this.zooed) {
        this.zooed=true;
        scene.children.filter(c=>c.isMesh && c.visible).forEach(c=>{c.visible=false;});
        lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,.4,1,1,1,0,1,1,1,seedOf(name)])}]);
      }
      scene.fog=null;scene.background=new THREE.Color(background);
      const dir=new THREE.Vector3(Math.cos(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.sin(azimuth)*Math.cos(elevation));
      camera.fov=2*Math.atan(Math.max(h,FORM_SIZE[name][1]*2.4)*.58/d)*180/Math.PI;camera.updateProjectionMatrix();
      camera.position.copy(dir).multiplyScalar(d);camera.position.y+=h*.5;camera.lookAt(0,h/2,0);camera.updateMatrixWorld();
      frame();
    },
    /**
     * Flying at a plant: the same true view drawn with the detail of here and with that of `delta` metres back along the ray, so any
     * difference is a change of detail, not of perspective. -> per delta the worst over the distances: 1-overlap of the outlines
     * (blurred to 3 px), change of area, of brightness, and where.
     */
    approach(name,{from=10,to=240,step=2,deltas=[4,15,30],elevation=.12,azimuth=.9,scale=1,strip=0,limb=0}={}) {
      const form=prototypes.forms[name],h=FORM_SIZE[name][0]*scale,saved=[scene.background,scene.fog],w=renderer.domElement.width,H=renderer.domElement.height,fake=camera.clone();
      scene.background=null;scene.fog=null;
      const hide=scene.children.filter(c=>c.isMesh && c.visible);
      hide.forEach(c=>{c.visible=false;});
      lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,.4,scale,scale,scale,limb,1,1,1,seedOf(name)])}]);
      renderer.toneMapping=THREE.LinearToneMapping;
      const black=new Uint8Array(w*H*4),white=new Uint8Array(w*H*4);
      const shot=d=>{
        fake.copy(camera);fake.position.copy(camera.position).normalize().multiplyScalar(1);
        const dir=new THREE.Vector3(Math.cos(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.sin(azimuth)*Math.cos(elevation));
        fake.position.copy(dir).multiplyScalar(d);fake.position.y+=h*.5;fake.updateMatrixWorld();
        const draw=(clear,into)=>{
          renderer.setClearColor(clear,1);light.update(camera,world);lod.update(fake,state.time);
          for (const k of Object.values(lod.kinds)) for (const p of k.pools) p.mesh.frustumCulled=false;
          renderer.render(scene,camera);gl.readPixels(0,0,w,H,gl.RGBA,gl.UNSIGNED_BYTE,into);
        };
        draw(0xffffff,white);draw(0x000000,black);
        const a=new Float32Array(w*H),l=new Float32Array(w*H);
        for (let k=0,o=0;k<a.length;k++,o+=4) {a[k]=Math.max(0,1-(white[o+1]-black[o+1])/255);l[k]=.3*(black[o]/255)**2.2+.59*(black[o+1]/255)**2.2+.11*(black[o+2]/255)**2.2;}
        return {a,l};
      };
      const blur=a=>{const o=new Float32Array(a.length);for (let y=1;y<H-1;y++) for (let x=1;x<w-1;x++) {let s=0;for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) s+=a[(y+j)*w+x+i];o[y*w+x]=s/9;}return o;};
      const sum=a=>{let s=0;for (const v of a) s+=v;return s;},out=Object.fromEntries(deltas.map(d=>[d,{shape:0,area:0,lum:0,tone:0,at:0}])),rows=[];
      for (let d=from;d<=to;d+=step) {
        const dir=new THREE.Vector3(Math.cos(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.sin(azimuth)*Math.cos(elevation));
        // Zoomed until the plant fills the frame, but no finer than the game would draw it at this distance.
        const pxPerM=900/(2*d*Math.tan(Math.PI/6)),fov=2*Math.atan(H/pxPerM/2/d)*180/Math.PI;
        camera.fov=fov;camera.updateProjectionMatrix();
        camera.position.copy(dir).multiplyScalar(d);camera.position.y+=h*.5;camera.lookAt(0,h/2,0);camera.updateMatrixWorld();
        if (H/pxPerM<h*1.1) continue;
        const now=shot(d),nb=blur(now.a),nl=blur(now.l),na=sum(now.a),ln=sum(now.l);
        for (const e of deltas) {
          const b=shot(d+e),bb=blur(b.a),bl=blur(b.l),ba=sum(b.a),lb=sum(b.l);
          let both=0,any=0,t=0;
          for (let k=0;k<nb.length;k++) {both+=Math.min(nb[k],bb[k]);any+=Math.max(nb[k],bb[k]);t+=Math.abs(nl[k]-bl[k]);}
          const q={shape:1-both/any,area:Math.abs(na/ba-1),lum:Math.abs(ln/na/(lb/ba)-1),tone:t/Math.max(ln,lb)},o=out[e];
          if (q.shape>o.shape) {o.shape=q.shape;o.at=d;}
          o.area=Math.max(o.area,q.area);o.lum=Math.max(o.lum,q.lum);o.tone=Math.max(o.tone,q.tone);
        }
      }
      hide.forEach(c=>{c.visible=true;});
      [scene.background,scene.fog]=saved;renderer.toneMapping=THREE.ACESFilmicToneMapping;
      return out;
    },
    /**
     * Tier changes alone: at every metre of a path, draw the same view with the detail state of this metre and of
     * the one before. Parallax is identical in both, so any difference is a transition. Blocks of `block` pixels.
     */
    transitions({path,y=1.6,ahead=30,block=16}) {
      const w=renderer.domElement.width,h=renderer.domElement.height,bw=Math.floor(w/block),bh=Math.floor(h/block),px=new Uint8Array(w*h*4),fake=camera.clone();
      const grab=()=>{
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
        const mean=new Float32Array(bw*bh);
        for (let b=0;b<bh;b++) for (let a=0;a<bw;a++) {
          let s=0;
          for (let yy=0;yy<block;yy++) for (let xx=0;xx<block;xx++) {const o=((b*block+yy)*w+a*block+xx)*4;s+=px[o]*.3+px[o+1]*.59+px[o+2]*.11;}
          mean[b*bw+a]=s/(block*block);
        }
        return mean;
      };
      const rows=[];
      for (let i=1;i<path.length-1;i++) {
        const [x,z]=path[i],[ox,oz]=path[i-1],j=Math.min(path.length-1,i+ahead);
        if (j===i) break;
        this.pose({x,y,z,tx:path[j][0],ty:y*1.2,tz:path[j][1]});
        const now=grab();
        fake.copy(camera);
        fake.position.set(ox,world.height(ox,oz)+y,oz);
        fake.updateMatrixWorld();
        lod.update(fake,state.time);
        grass?.update(fake,state.time);
        renderer.info.reset();
        renderer.render(scene,camera);
        const before=grab();
        let max=0,at=0,sum=0;
        for (let k=0;k<now.length;k++) {const d=Math.abs(now[k]-before[k]);sum+=d;if (d>max) {max=d;at=k;}}
        rows.push({frame:i,mean:sum/now.length,max,block:[at%bw,bh-1-Math.floor(at/bw)]});
      }
      const means=rows.map(r=>r.mean).sort((a,b)=>a-b),peaks=rows.map(r=>r.max).sort((a,b)=>a-b);
      return {frames:rows.length,meanMedian:means[means.length>>1],meanMax:means.at(-1),peakMedian:peaks[peaks.length>>1],peakP95:peaks[Math.floor(peaks.length*.95)],peakMax:peaks.at(-1),
        worst:rows.sort((a,b)=>b.max-a.max).slice(0,4)};
    },
    /** Walk 1 m per frame with frozen time; report per-block image change so pops stand out. */
    flythrough({from,to,y=2.2,look=40,steps=200,block=32}) {
      const w=renderer.domElement.width,h=renderer.domElement.height,px=new Uint8Array(w*h*4),bw=Math.floor(w/block),bh=Math.floor(h/block);
      const dx=to[0]-from[0],dz=to[1]-from[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,history=[],spikes=[];
      let last=null;
      for (let i=0;i<steps;i++) {
        const x=from[0]+ux*i,z=from[1]+uz*i;
        this.pose({x,y,z,tx:x+ux*look,ty:y*.8,tz:z+uz*look});
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
        const mean=new Float32Array(bw*bh);
        for (let b=0;b<bh;b++) for (let a=0;a<bw;a++) {
          let s=0;
          for (let yy=0;yy<block;yy+=2) for (let xx=0;xx<block;xx+=2) {const o=((b*block+yy)*w+a*block+xx)*4;s+=px[o]*.3+px[o+1]*.59+px[o+2]*.11;}
          mean[b*bw+a]=s/(block*block/4);
        }
        if (last) {
          let max=0,at=0,sum=0;
          for (let k=0;k<mean.length;k++) {const d=Math.abs(mean[k]-last[k]);sum+=d;if (d>max) {max=d;at=k;}}
          history.push(sum/mean.length);
          spikes.push({frame:i,max,block:[at%bw,bh-1-Math.floor(at/bw)],mean:sum/mean.length});
        }
        last=mean;
      }
      const sorted=history.slice().sort((a,b)=>a-b),median=sorted[sorted.length>>1];
      return {median,p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1),worst:spikes.sort((a,b)=>b.mean-a.mean).slice(0,5),jump:spikes.slice().sort((a,b)=>b.max-a.max).slice(0,5)};
    }};
  if (!query.has('qa')) {
    let last=performance.now(),smooth=16,angle=0;
    camera.position.set(0,world.height(0,0)+20,60);
    renderer.setAnimationLoop(now=>{
      smooth+=(now-last-smooth)*.05;last=now;state.time=now/1000;angle+=.002;
      camera.position.set(Math.sin(angle)*70,world.height(0,0)+14,Math.cos(angle)*70);
      camera.lookAt(0,world.height(0,0)+4,0);
      frame();
      hud.textContent=`${(1000/smooth).toFixed(0)} fps  ${(renderer.info.render.triangles/1e3).toFixed(0)}k tris  ${renderer.info.render.calls} draws  lod ${lod.stats.ms.toFixed(2)} ms`;
    });
  } else hud.remove();
}

/** The game's own sky and cascaded sun, so plants are judged in the light they will have. */
async function gameLight(renderer,scene) {
  const [{createSky},{createSun}]=await Promise.all([import('../src/render/sky.js'),import('../src/render/sun.js')]);
  scene.fog=new THREE.FogExp2('#ffffff',.00024);
  const sky=await createSky(renderer,scene,{url:'../assets/sky/daylight.hdr'});
  scene.environmentIntensity=numberParam(query,'env',.62,0,20);
  const sun=createSun(scene,sky.sun,query.get('quality') ?? 'balanced',[1,.95,.87],numberParam(query,'sun',4.2,0,100)),forward=new THREE.Vector3(),focus=new THREE.Vector3();
  let dirty=true;
  return {direction:sky.sun,lights:sun.cascades.map(c=>c.light),update(camera,world) {
    camera.getWorldDirection(forward).setY(0).normalize();
    focus.copy(camera.position);
    focus.y=world.height(focus.x,focus.z);
    sun.update(focus,forward,dirty);
    dirty=false;
    sky.dome.position.copy(camera.position);
  }};
}

/** The game's own sky as image light. */
async function duskLight(renderer,scene) {
  const hdr=await new HDRLoader().loadAsync('../assets/sky/daylight.hdr');
  hdr.mapping=THREE.EquirectangularReflectionMapping;
  scene.environment=new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
  scene.background=hdr;
  scene.environmentIntensity=numberParam(query,'env',1,0,20);
  scene.fog=new THREE.FogExp2(0xb8c6d4,.00055);
  const direction=sunOf(hdr),sun=new THREE.DirectionalLight(0xfff0d8,numberParam(query,'sun',3.2,0,100)),texel=340/4096;
  sun.castShadow=true;
  sun.shadow.mapSize.set(4096,4096);
  Object.assign(sun.shadow.camera,{left:-170,right:170,top:170,bottom:-170,near:1,far:700});
  sun.shadow.bias=-.0004;
  sun.shadow.normalBias=.12;
  scene.add(sun,sun.target);
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(direction,new THREE.Vector3(),new THREE.Vector3(0,1,0))),back=q.clone().invert();
  return {direction,lights:[sun],update(camera,world) {
    // Snap the shadow frustum to its own texels so shadows never crawl.
    const c=camera.position.clone().setY(world.height(camera.position.x,camera.position.z)).applyQuaternion(back);
    c.x=Math.round(c.x/texel)*texel;c.y=Math.round(c.y/texel)*texel;
    c.applyQuaternion(q);
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(direction,350);
    sun.target.updateMatrixWorld();
  }};
}

/** Brightest texel of the sky gives the sun's direction. */
function sunOf(hdr) {
  const {data,width,height}=hdr.image;
  let best=0,at=0;
  const half=data instanceof Uint16Array;
  for (let k=0;k<data.length;k+=4) {
    const v=half?THREE.DataUtils.fromHalfFloat(data[k])+THREE.DataUtils.fromHalfFloat(data[k+1]):data[k]+data[k+1];
    if (v>best) {best=v;at=k/4;}
  }
  const u=(at%width+.5)/width,v=1-(Math.floor(at/width)+.5)/height,phi=(u-.5)*2*Math.PI,theta=(v-.5)*Math.PI;
  const flip=hdr.flipY?1:1;
  const d=new THREE.Vector3(Math.cos(theta)*Math.cos(phi),Math.sin(theta)*flip,Math.cos(theta)*Math.sin(phi));
  console.log('sun',best.toFixed(1),d.toArray().map(n=>n.toFixed(2)).join(','));
  return d.y<.1?new THREE.Vector3(.55,.62,.35).normalize():d;
}

/** ?far=N: N impostor-only trees between 640 m and 3 km, in the 1 km patches the horizon would send. */
function distant(lod,count,world) {
  const patches=new Map(),region=[...world.tiles.values()][0].tile.region,random=mulberry(9);
  while (count>0) {
    const a=random()*6.2832,r=640+2360*Math.sqrt(random()),x=Math.cos(a)*r,z=Math.sin(a)*r;
    // Woods in patches, not an even sprinkle.
    if (Math.sin(x*.006+1)+Math.cos(z*.0071)+.5*Math.sin((x+z)*.017)<-.1) continue;
    const key=`far ${Math.floor(x/1024)},${Math.floor(z/1024)}`,list=patches.get(key) ?? [];
    list.push({x,z,y:world.height(0,0),conifer:random()});
    patches.set(key,list);
    count--;
  }
  for (const [key,points] of patches) lod.addTile(key,farTrees(points,region));
}
const mulberry=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};

function zoo(scene,lod) {
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x6f8048,roughness:1}));
  ground.receiveShadow=true;
  scene.add(ground);
  const packets=[];
  let x=-TREES.length*8;
  for (const k of TREES) {packets.push({kind:k,count:1,data:new Float32Array([x,0,0,0,1,1,1,0,1,1,1,seedOf(k)])});x+=16;}
  x=-SHRUBS.length*1.6;
  for (const k of SHRUBS) {packets.push({kind:k,count:1,data:new Float32Array([x,0,40,0,1,1,1,0,1,1,1,seedOf(k)])});x+=3.2;}
  lod.addTile('zoo',packets);
}

async function loadPlace(scene,lod,world) {
  const [lat,lon]=benchPoint(query,[41.7508,-88.1535]),origin=computeWorldOrigin(lat,lon),source=new TileSource();
  const ring=Math.floor(numberParam(query,'tiles',1,0,2)),jobs=[];
  for (let tz=-ring;tz<=ring;tz++) for (let tx=-ring;tx<=ring;tx++) jobs.push([tx,tz]);
  await Promise.all(jobs.map(async([tx,tz])=>{
    let tile=null;
    for (let i=0;i<3 && !tile;i++) tile=await source.load(tx,tz,origin,new AbortController().signal).catch(e=>{console.warn(`tile ${tx},${tz}: ${e.message}`);return null;});
    if (!tile) return;
    const t=performance.now(),made=generateVegetation(tile),ms=performance.now()-t;
    world.tiles.set(tile.key,{tile,made,ms});
    lod.addTile(tile.key,made.instances);
  }));
  world.height=(x,z)=>{
    const t=world.tiles.get(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`);
    return t?t.tile.rawHeight(x,z):0;
  };
  for (const t of world.tiles.values()) scene.add(...terrain(t.tile,t.made));
  const all=[...world.tiles.values()];
  console.log('tiles',all.length,'trees',all.reduce((s,t)=>s+t.made.meta.trees,0),'instances',all.reduce((s,t)=>s+t.made.instances.reduce((a,p)=>a+p.count,0),0),
    'gen ms',(all.reduce((s,t)=>s+t.ms,0)/all.length).toFixed(0),'evidence',[...new Set(all.map(t=>t.made.meta.evidence))].join());
}

// Plain stand-in ground and boxes so plants are seen in context.
function terrain(tile,made) {
  const [w,n,e,s]=tile.bounds,step=2,N=TILE/step+1,position=[],index=[],uv=[];
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
    const x=w+i*step,z=n+j*step;
    position.push(x,tile.rawHeight(x,z),z);
    uv.push(i/(N-1),1-j/(N-1));
  }
  for (let j=0;j<N-1;j++) for (let i=0;i<N-1;i++) {const k=j*N+i;index.push(k,k+N,k+N+1,k,k+N+1,k+1);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  const size=1024,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size),site=buildSite(tile);
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const x=w+(i+.5)/size*TILE,z=n+(j+.5)/size*TILE,kind=site.kindAt(x,z),o=(j*size+i)*4,v=.94+.12*Math.random();
    const c=kind===PAVED?[104,104,106]:kind===ROOF?[120,110,100]:kind===WATER?[70,96,110]:kind===PLAY?[104,138,74]:groundTint(made.meta.cover,tile,x,z);
    image.data.set([c[0]*v,c[1]*v,c[2]*v,255],o);
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map,roughness:1}));
  mesh.receiveShadow=true;
  const out=[mesh],wall=new THREE.MeshStandardMaterial({color:0xcfc6b6,roughness:.9});
  for (const b of tile.vectors.buildings) {
    const shape=new THREE.Shape(b.outer.map(([x,z])=>new THREE.Vector2(x,-z)));
    const box=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:Math.max(3,b.height || 5.5),bevelEnabled:false}).rotateX(-Math.PI/2),wall);
    let y=Infinity;
    for (const [x,z] of b.outer) y=Math.min(y,tile.rawHeight(x,z));
    box.position.y=y;
    box.castShadow=box.receiveShadow=true;
    out.push(box);
  }
  return out;
}

function groundTint(cover,tile,x,z) {
  const k=cover.data[Math.floor(z-cover.bounds[1])*cover.side+Math.floor(x-cover.bounds[0])] ?? 0;
  return {0:[112,122,78],1:[104,132,66],2:[122,130,74],3:[92,88,58],4:[176,156,124],5:[118,134,72],6:[140,132,84]}[k];
}
function grassWorld(world) {
  const at=(x,z)=>world.tiles.get(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`);
  const srgb=v=>(v/255)**2.2;
  return {
    heightAt:(x,z)=>world.height(x,z),
    coverAt(x,z) {
      const t=at(x,z);
      if (!t) return 0;
      const c=t.made.meta.cover;
      return c.data[Math.floor(z-c.bounds[1])*c.side+Math.floor(x-c.bounds[0])];
    },
    tintAt(x,z) {const t=at(x,z);return t?groundTint(t.made.meta.cover,t.tile,x,z).map(srgb):[.1,.15,.05];},
  };
}
export {FORM_SIZE};
