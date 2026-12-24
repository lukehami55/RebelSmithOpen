import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {leanDraws} from './lean-draws.js';

const FLOAT=0x1406,VEC3=0x8b51,MAT4=0x8b5c,TEX=0x8b5e,SHADE=0x8b62;
const plainOf=v=>v?.isColor?[v.r,v.g,v.b]:v?.elements?[...v.elements]:v?.toArray?v.toArray():v;

/** A card and three in small: programs keep what they were sent, the units their textures; three sends all of a material when it or the
 *  program changes, and nothing when it believes it is set. What the card holds at each draw is what counts. */
function stage(lean) {
  const seen=[],props=new WeakMap(),get=o=>{if (!props.has(o)) props.set(o,{});return props.get(o);},programs=new Map(),units=[];
  const card={program:null,unit:0,arrays:null,side:null},sent={n:0};
  const gl={TRIANGLES:4,UNSIGNED_SHORT:5123,VERTEX_ARRAY_BINDING:1,TEXTURE0:100,TEXTURE_2D:'2D',TEXTURE_BINDING_2D:2,getParameter:k=>k===1?card.arrays:units[card.unit] ?? null,bindVertexArray(v) {card.arrays=v;},
    drawElements(m,n) {seen.push(look(n));},drawElementsInstanced(m,n,t,at,k) {seen.push(look(n+'x'+k));}};
  const look=n=>({n:String(n),arrays:card.arrays,side:card.side,program:card.program.name,values:Object.fromEntries(card.program.seq.map(u=>[u.id,u.unit===undefined?u.held:units[u.unit]]))});
  const state={useProgram(p) {if (card.program===p) return false;card.program=p;return true;},setMaterial(m) {card.side=m.side;},activeTexture(s) {card.unit=s-100;},bindTexture(kind,t,s) {units[s-100]=t;}};
  const programOf=name=>{
    let p=programs.get(name);
    if (!p) {
      const inner={name},u=(id,type,unit)=>({id,type,unit,cache:unit===undefined?[]:[unit],held:undefined,setValue(g,v) {sent.n++;this.held=plainOf(v);}});
      inner.seq=[u('shade',SHADE,0),u('sunShadowMap',SHADE,1),u('uGrain',TEX,2),u('uSkin',TEX,3),u('opacity',FLOAT),u('diffuse',VEC3),u('uBand',FLOAT),u('directionalLights',FLOAT),u('fogNear',FLOAT),u('receiveShadow',FLOAT),u('modelMatrix',MAT4),u('viewMatrix',MAT4)];
      const map=Object.fromEntries(inner.seq.map(q=>[q.id,q]));
      programs.set(name,p={program:inner,getUniforms:()=>({seq:inner.seq,map,setValue:(g,id,v)=>map[id]?.setValue(g,v)})});
    }
    return p;
  };
  const arrays=new Map(),world={light:1,shadow:'shadow map',fog:5},info={render:{frame:1},update() {}};
  let current=null,eye=null;
  const renderer={getContext:()=>gl,info,state,properties:{get},renderBufferDirect(camera,scene,g,m,o) {
    const p=get(m),program=programOf(m.userData.program),{map,seq}=program.getUniforms();
    if (!p.uniforms) {p.uniforms={opacity:{value:1},diffuse:{value:new THREE.Color()},directionalLights:{value:0},fogNear:{value:0},shade:{value:null},...m.userData.own};p.uniformsList=seq.filter(u=>u.id in p.uniforms);}
    p.currentProgram=program;
    let fresh=state.useProgram(program.program);
    if (m!==current) {current=m;fresh=true;}
    if (eye!==camera || fresh) {eye=camera;map.viewMatrix.setValue(gl,camera.matrixWorldInverse);fresh=true;}
    state.setMaterial(m);
    if (fresh) {
      p.uniforms.opacity.value=m.opacity;p.uniforms.diffuse.value.copy(m.color);p.uniforms.directionalLights.value=world.light;p.uniforms.fogNear.value=world.fog;
      units[1]=world.shadow;map.receiveShadow.setValue(gl,o.receiveShadow);
      for (const u of p.uniformsList) if (u.unit===undefined) u.setValue(gl,p.uniforms[u.id].value);else {const t=p.uniforms[u.id].value;if (t) {get(t).__webglTexture??='picture '+t.name+t.version;if (get(t).__version!==t.version) {get(t).__version=t.version;get(t).__webglTexture='picture '+t.name+t.version;}}units[u.unit]=t?get(t).__webglTexture:'nothing';}
    } else if (p.receives!==o.receiveShadow) map.receiveShadow.setValue(gl,o.receiveShadow);
    p.receives=o.receiveShadow;
    map.modelMatrix.setValue(gl,o.matrixWorld);
    const k=o.isInstancedMesh?o:g;
    if (!arrays.has(k)) arrays.set(k,arrays.size+1);
    card.arrays=arrays.get(k);
    seen.push(look(g.index.count+(o.isInstancedMesh?'x'+o.count:'')));
  }};
  const own=renderer.renderBufferDirect;
  const L=leanDraws(renderer);L.on=L.dress=lean;
  if (!lean) renderer.renderBufferDirect=own;
  return {renderer,L,world,sent,seen,ask(o,camera) {o.updateMatrixWorld();renderer.renderBufferDirect(camera,world,o.geometry,o.material,o,null);return seen.at(-1);},frame() {info.render.frame++;current=eye=null;}};
}
const picture=name=>{const t=new THREE.Texture();t.name=name;t.version=1;return t;};
function town() {
  const band={value:.5},grain={value:picture('grain')},list=[];
  for (let i=0;i<9;i++) {
    const m=new THREE.MeshStandardMaterial({opacity:1-i/20});
    m.color.setRGB(i/9,.5,.2);m.userData={program:'p'+i%2,own:{uBand:i===3?{value:.9}:band,uSkin:{value:i===5?null:picture('skin '+i)},uGrain:grain}};
    const g=new THREE.BoxGeometry(),o=i%4===1?new THREE.InstancedMesh(g,m,3):new THREE.Mesh(g,m);
    o.position.x=i;o.receiveShadow=i%3!==0;list.push(o);
  }
  return {list,band,grain};
}

test('whatever the order, the card holds at every draw what three would have set',()=>{
  const eyes=[new THREE.PerspectiveCamera(),new THREE.PerspectiveCamera()];eyes[1].matrixWorldInverse.makeTranslation(1,2,3);
  let seed=5;const rnd=n=>(seed=seed*16807%2147483647)%n;
  const acts=[];for (let i=0;i<4000;i++) acts.push([rnd(60),rnd(9),rnd(1000)/1000]);
  const run=lean=>{
    const s=stage(lean),t=town(),out=[];let eye=eyes[0];
    for (const [what,i,v] of acts) {
      const o=t.list[i],m=o.material;
      if ([3,4,5,8,9,11].includes(what)) s.frame(); // what changes under a picture three itself takes up late
      if (what===0) s.frame();
      else if (what===1) {s.frame();eye=eyes[i%2];}
      else if (what===2) {s.frame();s.world.light=v;s.world.shadow='map '+v;s.world.fog=v*2;}
      else if (what===3) t.band.value=v;
      else if (what===4) m.opacity=v;
      else if (what===5) m.color.g=v;
      else if (what===6) o.position.z=v;
      else if (what===7) o.receiveShadow=!o.receiveShadow;
      else if (what===8) {const q=m.userData.own.uSkin;if (q.value) q.value.version++;}
      else if (what===9) m.userData.own.uSkin.value=i%3?picture('new '+v):null;
      else if (what===10) m.side=i%3;
      else if (what===11) t.grain.value=picture('grain '+v);
      out.push(s.ask(o,eye));
    }
    return {out,L:s.L};
  };
  const a=run(false),b=run(true);
  a.out.forEach((q,i)=>assert.deepEqual(b.out[i],q,'draw '+i));
  assert.ok(b.L.dressed>1500 && b.L.quick>100,`by itself ${b.L.dressed}, ${b.L.quick}; by three ${b.L.full}`);
});

test('a material of a set-up program is sent only what it holds itself',()=>{
  const s=stage(true),{list}=town(),eye=new THREE.PerspectiveCamera(),three=()=>s.L.full;
  for (const o of list) s.ask(o,eye);
  assert.equal(three(),9,'each once by three');
  s.frame();for (const o of list) s.ask(o,eye);
  assert.equal(three(),11,'then the first of each program');
  s.frame();s.world.light=7;for (const o of list) assert.equal(s.ask(o,eye).values.directionalLights,7);
  assert.equal(three(),13);
  s.L.dress=false;for (const o of list) s.ask(o,eye);
  assert.equal(three(),22);
});
