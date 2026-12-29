// Calibration of trees (node bench/vegetation-tools.mjs calibrate). The truth is the whole model with every twig, finely sampled, at the distance
// where the impostor takes over: branch cards, growth and light of the thinned model are set until it covers and shines as much, and so are its impostor's.
import {FORM_SIZE,seasonSeed} from '../src/gen/vegetation/species.js';

const WAYS=[.3,2.4,4.5],EYE=935;   // pixels a metre at a metre takes on a 1080p screen of 60 degrees
/** -> {far,impostor,grow,bough} for calibration.js (palms and cacti: impostor only), and `cover`: [true, thinned, impostor]. */
export function measureTree({renderer,scene,camera,lod,prototypes,seen,season},name) {
  season(0,1,0);
  const form=prototypes.forms[name],{grove,impostor}=prototypes,{atlas}=impostor,tiers=form.tiers,[h,r]=FORM_SIZE[name],span=Math.max(h,r*2.4),grown=!!form.models;
  const was=tiers.map(t=>t.range.clone()),{uDetail:{value:detail},uRange:{value:fold}}=tiers[0].material.userData.uniforms,full=detail.x,folds=fold.clone(),saved=[scene.background,scene.fog,renderer.toneMapping];
  const hidden=scene.children.filter(c=>c.isMesh && c.visible),modelFor=lod.modelFor;
  scene.background=scene.fog=null;hidden.forEach(c=>{c.visible=false;});
  // The first tier alone, at every distance: all of it, thinned by the shader.
  tiers.forEach((t,i)=>t.range.set(i?1e9:0,i?1e9:0,1e9,1e9));fold.set(0,0,1e9,1.1e9);
  for (const k of Object.values(lod.kinds)) if (k.pools===lod.kinds[name].pools) k.reach=1e9;
  let which=0;
  const place=form=>{const want=form.models[which];if (!lod.layers.has(want)) {lod.layers.set(want,atlas.used+lod.owed.length);lod.owed.push(want);}return want;};
  const empty=()=>{for (const k of [...lod.tiles.keys()]) lod.removeTile(k);lod.owed.length=0;lod.layers.clear();atlas.used=Object.keys(impostor.index).length;};
  const show=model=>{for (const t of tiers) t.material.visible=t.prepass.visible=model;for (const f of atlas.fades) model?(f.x=1e8,f.y=1e9):(f.x=0,f.y=1);};
  const measure=(d,{model=true,whole=false,fine=whole?3:1}={})=>{
    const sum=[0,0,0,0],picks=grown?[0,1]:[0];
    detail.x=whole?1e7:full;
    for (which of picks) for (const a of WAYS) {
      for (const k of [...lod.tiles.keys()]) lod.removeTile(k);
      lod.addTile('zoo',[{kind:name,count:1,data:new Float32Array([0,0,0,0,1,1,1,0,1,1,1,seasonSeed(name,.3)])}]);
      const size=Math.min(700,Math.round(EYE*fine*1.12*span/d));
      renderer.setSize(size,size);camera.aspect=1;camera.fov=2*Math.atan(span*.56/d)*57.2958;camera.updateProjectionMatrix();
      camera.position.set(Math.cos(a)*d,h/2+d*.08,Math.sin(a)*d);camera.lookAt(0,h/2,0);show(model);
      const s=seen(new Uint8Array(size*size*4),size,size);
      [s.cover,...s.rgb].forEach((v,i)=>{sum[i]+=v/picks.length/WAYS.length;});
    }
    return sum;
  };
  const search=(lo,hi,n,set,short)=>{let v;for (let i=0;i<n;i++) {v=(lo+hi)/2;set(v);if (short()) lo=v;else hi=v;}return v;};
  lod.modelFor=place;empty();
  const at=keep=>full*keep**(-1/detail.y)*Math.min(1.3,Math.max(.5,h/12)),far=at(.21),mid=at(.42),told=((1-.21)/(1-detail.w))**2,out={};
  let goal;
  if (grown) {
    grove.retable(name,{grow:.2,bough:.8,gain:[1,1,1]});
    goal=measure(far,{whole:true});
    const middle=measure(mid,{whole:true});
    out.bough=search(.3,1.5,7,bough=>grove.retable(name,{bough}),()=>measure(far)[0]<goal[0]);
    out.grow=search(-.5,.8,6,grow=>grove.retable(name,{grow}),()=>measure(mid)[0]<middle[0]);
    let gain=[1,1,1];
    for (let i=0;i<3;i++) {const m=measure(far);gain=gain.map((g,c)=>Math.max(.3,g+(goal[c+1]/m[c+1]-1)/told));grove.retable(name,{gain});}
    out.far=[1,...gain];
  }
  const thin=measure(far),aim=goal ?? thin,light=[1,1,1];
  let cover=1;
  empty();
  const set=()=>{for (const v of grown?[0,1]:[0]) {const l=grown?lod.layers.get(form.models[v]):impostor.index[name];atlas.fades[l].z=cover;atlas.gain[l].set(...light);}};
  measure(far,{model:false});
  // (Near one: a texel half full is half full. Where that is not enough, it is not the cover that is wrong.)
  search(grown?.75:.5,1.35,7,v=>{cover=v;set();},()=>measure(far,{model:false})[0]<aim[0]);
  for (let i=0;i<3;i++) {const m=measure(far,{model:false});for (const c of [0,1,2]) light[c]*=aim[c+1]/m[c+1];set();}
  // On the screen, over noon, evening and cloud and from every side, the far picture of equal light is a tenth too dark: its lights are not as light.
  out.impostor=[cover,...light.map(g=>grown?g*1.075:g)];
  const end=measure(far,{model:false});
  empty();show(true);
  detail.x=full;fold.copy(folds);tiers.forEach((t,i)=>t.range.copy(was[i]));lod.modelFor=modelFor;hidden.forEach(c=>{c.visible=true;});
  [scene.background,scene.fog,renderer.toneMapping]=saved;
  return {line:out,cover:[(goal ?? thin)[0],thin[0],end[0]]};
}
