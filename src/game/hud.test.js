import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {mapScale} from './nav/geo.js';
import {PerspectiveCamera} from 'three';
import {createLaneIndex} from './traffic/lanes.js';

// Exercise the real HUD, map and input-facing methods without a renderer.
// Record canvas line segments, not screenshots or browser layout.
async function fixture(t,storage) {
  const css=registerHooks({load(url,context,next) {
    return url.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:next(url,context);
  }});
  const {createHud}=await import('./hud.js').finally(()=>css.deregister());
  const elements=[],routes=[],win=new EventTarget();
  class Path {
    points=[];
    moveTo(x,z) {this.points.push([x,z]);}
    lineTo(x,z) {this.points.push([x,z]);}
  }
  const pen=new Proxy({stroke(path) {if (path && this.strokeStyle==='#76ff03') routes.push(path.points);}},
    {get:(obj,k)=>obj[k] ?? (()=>{})});
  class Element extends EventTarget {
    constructor() {super();elements.push(this);}
    dataset={};style={};children=[];clientWidth=360;clientHeight=420;textContent='';
    classList={values:new Set(),add(k){this.values.add(k);},remove(k){this.values.delete(k);},
      contains(k){return this.values.has(k);},toggle(k,on){if (on) this.add(k);else this.remove(k);}};
    append(e) {this.children.push(e);}
    setAttribute() {}
    set innerHTML(_) {if (this.className==='gk-zoom') this.children=[new Element(),new Element()];}
    querySelector() {return new Element();}
    querySelectorAll() {return [new Element(),new Element()];}
    getContext() {return pen;}
    remove() {}
  }
  const globals={document:{createElement:()=>new Element(),documentElement:new Element()},Path2D:Path,devicePixelRatio:1,innerWidth:390,innerHeight:844,
    ResizeObserver:class {observe() {} disconnect() {}},
    addEventListener:win.addEventListener.bind(win),removeEventListener:win.removeEventListener.bind(win)};
  if (storage) globals.localStorage=storage;
  let hud;
  t.after(()=>hud?.dispose());
  for (const [key,value] of Object.entries(globals)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if (original) Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  }
  const index=createLaneIndex();
  index.refresh({lanes:[{id:'deck',name:'Hill Road',level:1,count:2,index:0,speed:20,points:[[0,6,-50],[0,6,40],[0,6,95]],next:[]}]});
  const camera=new PerspectiveCamera();
  camera.position.set(0,8,-8);camera.lookAt(0,6,60);camera.updateMatrixWorld();
  hud=createHud({container:new Element(),world:{},index,camera});
  const state={mode:'drive',surface:'road',focus:{x:0,y:6.6,z:0},yaw:0,speed:8,combat:{},marks:{},drone:{vy:0},
    altitude:30,car:{nitro:1,rpm:1000,gear:1},hold:0,walker:{}};
  const update=mode=>hud.update(.016,{...state,mode});
  return {hud,state,routes,update,find:cls=>elements.find(e=>e.className===cls)};
}

test('a minimap bar shows its true length in both systems at every zoom',()=>{
  for (const units of ['metric','imperial']) for (const w of [110,148,250,400]) for (const zoom of [.24,.34,.95,1.2,1.55]) {
    const scale=w/210*zoom,bar=mapScale(scale,w,units),[value,label]=bar.label.split(' ');
    assert.equal(label,units==='metric'?'m':'ft');
    assert.ok(Math.abs(value*(label==='m'?1:.3048)*scale-bar.width)<=.501);
    assert.ok(bar.width<=w*.42+.5 && bar.width>w*.15);
  }
});

test('a control used on an earlier visit is not taught again, one still unused is',async t=>{
  const data=new Map([['rebelsmith-controls-v2','["throttle","view","map","leave","cycle","pause"]']]);
  const {hud,update,find}=await fixture(t,{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
  update('drive');update('drive');
  assert.ok(!find('gk-hint').classList.contains('on'));
  assert.match(find('gk-scale').textContent,/ ft$/);
  hud.units='metric';update('walk');update('walk');
  assert.match(find('gk-scale').textContent,/ m$/);
  assert.ok(find('gk-hint').classList.contains('on'));
  hud.hints.used({moveX:1},'walk');update('walk');
  assert.ok(!find('gk-hint').classList.contains('on'));
  assert.ok(JSON.parse(data.get('rebelsmith-controls-v2')).includes('move'));
});

test('the door prompt of the car just left does not hide how to walk; in the car a prompt has the screen to itself',async t=>{
  const {hud,state,find}=await fixture(t),show=mode=>{for (let k=0;k<2;k++) hud.update(.016,{...state,mode,prompt:'{enter}Drive'});return find('gk-hint').classList.contains('on');};
  assert.ok(show('walk'));
  assert.ok(!show('drive'));
});

test('clean drone capture cannot conceal the map or survive a return to play or a new world',async t=>{
  const {hud,update,find}=await fixture(t);
  update('drive');hud.toggleCapture();
  assert.equal(hud.capturing,false);
  assert.equal(find('gk-lane').textContent,'Bridge · Lane 1/2');
  update('walk');assert.equal(find('gk-lane').textContent,'');
  update('fly');hud.toggleCapture();update('fly');
  assert.ok(hud.capturing && hud.root.classList.contains('is-capturing'));
  hud.setMap(true);hud.toggleCapture();
  assert.ok(hud.mapOpen && !hud.capturing);
  hud.setMap(false);hud.toggleCapture();update('drive');
  assert.ok(!hud.capturing && !hud.root.classList.contains('is-capturing'));
  assert.equal(hud.root.dataset.mode,'drive');
  hud.setMap(true);hud.openMap({lat:44,lon:-93});
  assert.equal(hud.mapOpen,false);
  update('fly');hud.toggleCapture();hud.openMap({lat:45,lon:-92});
  assert.equal(hud.capturing,false);
});

test('full and corner maps draw the same clipped route and drop it on waypoint clear',async t=>{
  const {hud,state,routes,update,find}=await fixture(t);
  state.waypoint={x:0,z:64,y:6,distance:64,sure:true,title:'Turnout'};
  update('drive');update('drive');
  hud.setMap(true);update('drive');
  assert.equal(find('gk-full-guide').textContent,'Bridge · Lane 1/2 · Hill Road');
  assert.deepEqual(routes,Array(2).fill([[0,0],[0,40],[0,64]]));
  state.waypoint=null;update('drive');
  assert.equal(routes.length,2);
});
