// The street engine: osm2streets (A/B Street project, Apache-2.0, https://github.com/a-b-street/osm2streets), compiled to
// WebAssembly (build of 2025-10-02, assets/streets/). Given OSM ways with their tags it plans every street's lanes left to right
// and every junction's outline. This is the wasm-bindgen glue for the few calls we make (worker side, no DOM).
let wasm=null,module=null,loading=null,bytes8=null,view=null,passed=0;
const decoder=new TextDecoder('utf-8',{ignoreBOM:true,fatal:true}),encoder=new TextEncoder();
const mem8=()=>bytes8?.byteLength?bytes8:(bytes8=new Uint8Array(wasm.memory.buffer));
const memView=()=>(!view || view.buffer.detached===true || view.buffer!==wasm.memory.buffer)?(view=new DataView(wasm.memory.buffer)):view;
const text=(p,n)=>decoder.decode(mem8().subarray(p>>>0,(p>>>0)+n));
const keep=v=>{const i=wasm.__externref_table_alloc();wasm.__wbindgen_export_2.set(i,v);return i;};
const take=i=>{const v=wasm.__wbindgen_export_2.get(i);wasm.__externref_table_dealloc(i);return v;};
function passString(s) {
  const b=encoder.encode(s),p=wasm.__wbindgen_malloc(b.length,1)>>>0;
  mem8().subarray(p,p+b.length).set(b);
  passed=b.length;
  return p;
}
function passBytes(b) {
  const p=wasm.__wbindgen_malloc(b.length,1)>>>0;
  mem8().set(b,p);
  passed=b.length;
  return p;
}
const putString=(at,s)=>{const p=s==null?0:passString(s),n=s==null?0:passed;memView().setInt32(at+4,n,true);memView().setInt32(at,p,true);};
const guard=f=>function(...a) {try {return f.apply(this,a);} catch (e) {wasm.__wbindgen_exn_store(keep(e));}};
const global=()=>keep(globalThis);
function imports() {
  const w={
    __wbg_jsdebugstreets_new:p=>({ptr:p}),
    __wbg_jsstreetnetwork_new:p=>new Network(p),
    __wbindgen_string_new:(p,n)=>text(p,n),
    __wbindgen_string_get:(at,v)=>putString(at,typeof v==='string'?v:null),
    __wbindgen_error_new:(p,n)=>new Error(text(p,n)),
    __wbindgen_is_object:v=>typeof v==='object' && v!==null,
    __wbindgen_is_undefined:v=>v===undefined,
    __wbindgen_in:(a,b)=>a in b,
    __wbindgen_boolean_get:v=>typeof v==='boolean'?(v?1:0):2,
    __wbindgen_jsval_loose_eq:(a,b)=>a==b,
    __wbindgen_number_get:(at,v)=>{const n=typeof v==='number'?v:undefined;memView().setFloat64(at+8,n??0,true);memView().setInt32(at,n!==undefined?1:0,true);},
    __wbindgen_debug_string:(at,v)=>putString(at,String(v)),
    __wbindgen_throw:(p,n)=>{throw new Error(text(p,n));},
    __wbindgen_memory:()=>wasm.memory,
    __wbindgen_init_externref_table:()=>{const t=wasm.__wbindgen_export_2,o=t.grow(4);t.set(0,undefined);t.set(o,undefined);t.set(o+1,null);t.set(o+2,true);t.set(o+3,false);},
  };
  // The rest are named with a hash per build: matched by their stem.
  const by={getwithrefkey:(o,k)=>o[k],new:(...a)=>a.length?new Uint8Array(a[0]):new Error(),stack:(at,e)=>putString(at,e.stack ?? ''),
    error:(p,n)=>{if (n===undefined) return;try {text(p,n);} finally {wasm.__wbindgen_free(p,n,1);}},now:o=>o.now(),debug:()=>{},info:()=>{},log:()=>{},warn:()=>{},
    newnoargs:(p,n)=>new Function(text(p,n)),get:guard((o,k)=>Reflect.get(o,k)),call:guard((f,t)=>f.call(t)),
    instanceof_ArrayBuffer:v=>v instanceof ArrayBuffer,instanceof_Uint8Array:v=>v instanceof Uint8Array,
    static_accessor_GLOBAL_THIS:global,static_accessor_SELF:global,static_accessor_WINDOW:()=>0,static_accessor_GLOBAL:()=>0,
    buffer:v=>v.buffer,set:(a,b,o)=>a.set(b,o>>>0),length:v=>v.length};
  return new Proxy(w,{get(t,name) {
    if (name in t) return t[name];
    const m=/^__wbg_(.+)_[0-9a-f]{16}$/.exec(name);
    return m?by[m[1]]:undefined;
  },has:()=>true});
}
class Network {
  constructor(ptr) {this.ptr=ptr;}
  str(f) {const r=f(this.ptr);try {return text(r[0],r[1]);} finally {wasm.__wbindgen_free(r[0],r[1],1);}}
  json() {return this.str(wasm.jsstreetnetwork_toJson);}
  markings() {return this.str(wasm.jsstreetnetwork_toLaneMarkingsGeojson);}
  crossings() {return this.str(wasm.jsstreetnetwork_toIntersectionMarkingsGeojson);}
  free() {if (this.ptr) wasm.__wbg_jsstreetnetwork_free(this.ptr,0);this.ptr=0;}
}

function start(instance) {wasm=instance.exports;bytes8=null;view=null;wasm.__wbindgen_start();}
/** Loads the engine once: `source` is the .wasm bytes (ArrayBuffer/Uint8Array) or its URL. */
export function loadEngine(source) {
  return loading??=(async ()=>{
    const bytes=typeof source==='string'?await (await fetch(source)).arrayBuffer():source;
    module=await WebAssembly.compile(bytes);
    start(await WebAssembly.instantiate(module,{wbg:imports()}));
    return true;
  })().catch(e=>{loading=null;throw e;});
}
/** A panic (a WebAssembly trap such as `unreachable`) may leave the instance's memory half-written: a fresh one is made at once
 *  (synchronously, from the compiled module, in a worker), so the next block plans on a clean engine whatever failed before it. */
function restart() {if (module) start(new WebAssembly.Instance(module,{wbg:imports()}));}
export let restarts=0;
export const engineReady=()=>Boolean(wasm);

const SETTINGS={debug_each_step:false,dual_carriageway_experiment:false,sidepath_zipping_experiment:false,inferred_sidewalks:false,inferred_kerbs:true,date_time:undefined,override_driving_side:'Right'};
/** OSM XML + clip ring [[lon,lat]...] -> {json, markings?} (strings), or throws. The lane markings (megabytes of GeoJSON) only when asked. */
export function runEngine(xml,ring,settings={},{markings=false}={}) {
  const clipJson=JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}}]});
  try {
    const a=passBytes(encoder.encode(xml)),na=passed,b=passString(clipJson),nb=passed;
    const r=wasm.jsstreetnetwork_new(a,na,b,nb,{...SETTINGS,...settings});
    if (r[2]) throw take(r[1]);
    const net=new Network(r[0]>>>0);
    try {return {json:net.json(),markings:markings?net.markings():null};} finally {net.free();}
  } catch (e) {
    if (e instanceof WebAssembly.RuntimeError) {restarts++;restart();}
    throw e;
  }
}
