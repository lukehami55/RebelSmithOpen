import{e as he}from"./environment-Bv6bOB7i.js";import{B as Le,g as uo,V as K,G as Aa,M as Je,b as xe,ae as Z1,f as jn,T as J1,k as _1,O as $1,e as Ae,m as Qr,af as ec,ag as qt,ah as jt,s as at,ai as Ns,u as Xo,L as Ge,R as Ds,aj as ul,D as Ve,a8 as ne,d as pt,w as Kn,n as ye,ak as wi,Y as Cs,al as Tn,am as tc,an as ac,ao as Tr,ad as po,ap as Zo,P as Va,i as ot,aq as Xn,ar as Zn,a0 as oc,as as Oe,t as vo,c as ha,F as Jn,a as wa,N as ta,at as sc,j as Be,a7 as En,C as At,x as Ts,au as rc,a4 as ys,l as Es,av as qo,aw as go,r as pl,a1 as nc,o as _n,Q as vl,E as ic,ax as lc,ay as cc,az as fc,aA as dc,aB as hc,aC as Go,aa as $n,aD as uc,aE as gr,aF as pc,aG as vc,U as J,aH as os,aI as gc,aJ as Er,aK as rt,v as Vs,S as Ue,aL as ei,aM as gl,aN as Ca,aO as Os,aP as mc,aQ as ml,aR as xc,ac as bc,aS as wc,aT as yc,aU as Ac,I as mo,aV as ti,aW as Ma,q as Mc,h as Vr,aX as yi,A as Ai}from"./three.module-D0iZmv0L.js";import{H as Sc,a as Dc,b as Cc,c as Tc,d as Ec,S as Bc}from"./sky-oLESgOn8.js";import{F as kc,k as Bn,m as Ta,W as xl,L as bl,n as wl,R as yl,o as Us,q as Al,g as Rc,l as Ic,r as kn,t as Pc,v as Mi,w as zc,B as Lc}from"./season-D_Rz0fsm.js";import{W as Fc,l as Nc,G as Oc,r as Uc,T as oo,a as Hc,c as Si}from"./world-B2-VHhGs.js";import{L as Di,r as _e,O as Gc,H as me,I as Tt,J as ai,K as $,M as ue,N as Lt,P as aa,Q as xo,R as oi,T as ca,U as bo,V as ba,W as Wc,X as Jo,Y as qe,Z as Qc,_ as na,$ as Rn,a0 as Vc,C as qc,z as Ml,a1 as Yc,h as jc}from"./arrival-CNAREOr4.js";import{l as Sl,s as fa,a as Kc,S as Xc}from"./season-shade-D6FYO2R5.js";import{a as Y,P as W,W as dt,C as Me,L as sa,b as pe,S as vt,M as Ot,D as Wo,F as Ci,g as Zc}from"./pieces-DWJfkrVq.js";import{S as In,l as Jc}from"./builder-B0f4kba4.js";import{S as le}from"./packets-Bw0wcdxO.js";import{l as _c,m as $c,n as e2,o as t2,q as a2,s as o2,t as s2}from"./fleet-DWEL18-W.js";import{b as q,C as E,r as Pe,c as Qe,t as Bs,a as ft,p as io,d as Ga,s as Wa,e as Br,f as si,g as r2,h as Vt,i as Ti,j as Ei,k as n2,L as Ka,l as i2,m as Xr,n as l2,o as c2,q as f2}from"./props-furniture-lSg-TckZ.js";import{S as d2}from"./spans-DJizXf99.js";import{r as h2,s as Dl,a as u2,b as p2,f as v2}from"./plan-market-CcGp9YEY.js";import{m as g2}from"./BufferGeometryUtils-BNl3q5ry.js";import{c as m2}from"./veil-BNSb4X8-.js";import{n as x2,a as b2}from"./undo-DHeVjRbj.js";import{e as w2}from"./earcut-B3NWpltw.js";import"./crop-tags-BodbF3O3.js";import"./mvt-tags-ChHxm2WZ.js";import"./imagery-BMnXZ7u7.js";import"./terrarium-Drdq41v9.js";import"./index-DuwKAYQA.js";import"./keep-BmOm8ee4.js";import{a as qs,r as y2,e as A2,i as M2}from"./scheduler-rQPWg9wO.js";function S2(e,t){const[a,o]=[3,4].map(r=>{const n=new Le,i=(l,c)=>n.setAttribute(l,new xe(new Float32Array(3*c),c));return i("position",3),i("normal",3),i("uv",2),i("color",r),n.setIndex([0,1,2]),n.boundingSphere=new uo(new K,0),n}),s=new Aa;s.name="specks";for(const{material:r,cast:n=!0,rgba:i=!1}of t){const l=new Je(i?o:a,r);Object.assign(l,{castShadow:n,receiveShadow:!0,frustumCulled:!1,matrixAutoUpdate:!1}),s.add(l)}return s.visible=!1,e.add(s),s}const D2=e=>[[e.material].flat().map(t=>t.uuid).join(),e.castShadow,e.receiveShadow,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,e.customDepthMaterial?.uuid,e.geometry.attributes.color?.itemSize,e.geometry.isInstancedBufferGeometry].join("|");function Bi(e){let t;if(e.isSkinnedMesh)t=new Z1(e.geometry,e.material),t.bind(e.skeleton,e.bindMatrix);else if(e.isInstancedMesh)t=new jn(e.geometry,e.material,0),t.instanceMatrix=e.instanceMatrix,t.instanceColor=e.instanceColor,t.count=1;else if(e.isBatchedMesh)t=new Je(e.geometry,e.material),Object.assign(t,{isBatchedMesh:!0,_colorsTexture:null,_multiDrawStarts:new Int32Array(1),_multiDrawCounts:new Int32Array([3]),_multiDrawCount:1});else if(e.isMesh)t=new Je(e.geometry,e.material);else if(e.isLineSegments)t=new J1(e.geometry,e.material);else if(e.isPoints)t=new _1(e.geometry,e.material);else return null;return Object.assign(t,{castShadow:e.castShadow,receiveShadow:e.receiveShadow,customDepthMaterial:e.customDepthMaterial,frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:e.renderOrder}),t}function gv(e,t){const a=new Set,o=new Aa,s=[],r=[];e.traverse(c=>{if(!c.material||!c.geometry?.attributes?.position)return;const f=D2(c);if(a.has(f))return;a.add(f);const d=Bi(c);d&&r.push(d);const h=c.geometry;d&&h.isInstancedBufferGeometry&&h.instanceCount===0&&(s.push(h),h.instanceCount=1)});const n=r.filter(c=>c.isInstancedMesh),i=r.filter(c=>!c.isInstancedMesh),l=c=>c.filter(f=>f.castShadow);for(let c=0,f=l(n),d=l(i);c<Math.max(f.length,d.length);c++)for(const h of[f,d])h.length&&o.add(c<h.length?h[c]:Bi(h[c%h.length]));for(const c of r)c.parent||o.add(c);e.add(o);try{t()}finally{e.remove(o);for(const c of s)c.instanceCount=0;for(const c of o.children)c.isInstancedMesh&&(c.instanceMatrix=c.instanceColor=null)}return a.size}const C2=$1.prototype.onBeforeShadow;class T2{constructor(){this.list=[],this.made=!1;const t=this,a={test:()=>!0},o={test:()=>!1};this.rest={visible:!0,layers:o,get children(){return t.made||t.gather(),t.list}},this.scene={visible:!0,layers:a,children:[],isScene:!0,traverse:s=>this.real.traverse(s)}}of(t,a,o){return this.real=t,this.first=o,this.layers=a.layers,this.made=!1,this.list.length=0,this.scene.children=t.visible?o?[o,this.rest]:[this.rest]:[],this.scene}gather(){this.made=!0;for(const t of this.real.children)t!==this.first&&this.visit(t)}visit(t){if(t.visible===!1)return;if(t.castShadow&&(t.isMesh||t.isLine||t.isPoints)&&t.layers.test(this.layers)){(t.children.length||!(t.isInstancedMesh&&t.count===0&&t.onBeforeShadow===C2))&&this.list.push(t);return}const{children:a}=t;for(let o=0;o<a.length;o++)this.visit(a[o])}add(t){this.made&&t.castShadow&&!this.list.includes(t)&&this.list.push(t)}done(){this.made=!1,this.list.length=0,this.real=this.first=null}}const E2=typeof location>"u"||new URLSearchParams(location.search).get("lean")!=="0";function B2(e){if(e.lean)return e.lean;const t=e.renderBufferDirect,a=e.getContext(),{properties:o,info:s}=e,r=e.lean={on:E2,empty:0,quick:0,full:0,direct:y,away:()=>{h=!0}},n=new WeakMap,i={frame:-1,camera:null,scene:null,material:null,version:0,side:0,receives:!1,program:null,alphas:0,instanced:!1,tinted:!1},l=new Ae;let c=null,f=null,d=null,h=!1;const u=new WeakSet,p=w=>{const S=w.target;n.delete(S),S.removeEventListener("dispose",p),S===d&&(c=f=d=null)},v=w=>{const S=w.target;u.delete(S),S.removeEventListener("dispose",v),n.delete(S),S===f&&(c=f=d=null)};function g(w,S,C){const A=w.isInstancedMesh?w:S;let T=n.get(A);T||(n.set(A,T={geometry:S,index:null,names:[],buffers:[],matrix:null,colour:null,arrays:[]}),A!==S&&A.addEventListener("dispose",p)),x(T,w,S)||(Object.assign(T,{geometry:S,index:S.index,names:Object.keys(S.attributes),matrix:w.instanceMatrix??null,colour:w.instanceColor??null}),T.buffers=T.names.map(B=>S.attributes[B]),T.arrays.length=0),T.version=S.index.version,T.arrays.includes(C)||T.arrays.push(C,c)}function x(w,S,C){if(w.geometry!==C||w.index!==C.index||w.matrix!==(S.instanceMatrix??null)||w.colour!==(S.instanceColor??null))return!1;const{names:A,buffers:T}=w;for(let B=0;B<A.length;B++)if(C.attributes[A[B]]!==T[B])return!1;return!0}function m(w,S,C,A,T){return A===i.material&&w===i.camera&&S===i.scene&&s.render.frame===i.frame&&A.version===i.version&&(S===null||T.receiveShadow===i.receives)&&!!T.isInstancedMesh===i.instanced&&!!T.instanceColor===i.tinted&&(C.attributes.color?.itemSize??0)===i.alphas&&!A.uniformsNeedUpdate}const b=(w,S,C)=>C.isMesh&&!!w.index?.array&&!C.isSkinnedMesh&&!C.isBatchedMesh&&!C.morphTexture&&!S.wireframe&&!S.uniformsGroups&&!w.morphAttributes.position&&!w.morphAttributes.normal&&!w.morphAttributes.color;e.renderBufferDirect=(w,S,C,A,T,B)=>{if(r.on&&(T.isInstancedMesh?T.count===0:C.instanceCount===0)){r.empty++;return}if(r.on&&b(C,A,T)&&m(w,S,C,A,T)){const k=n.get(T.isInstancedMesh?T:C);if(k&&k.version===C.index.version&&x(k,T,C)){const{arrays:P}=k;let O=0;for(;O<P.length&&P[O]!==i.program;)O+=2;if(O<P.length&&M(T)){A.side!==i.side&&(i.side=A.side,e.state.setMaterial(A,l.determinantAffine()<0)),D(C,T,B,P[O+1]);return}}}y(w,S,C,A,T,B)};function y(w,S,C,A,T,B){if(h&&(a.bindVertexArray(c),h=!1),t(w,S,C,A,T,B),r.full++,c=a.getParameter(a.VERTEX_ARRAY_BINDING),f=C,d=T,u.has(C)||(u.add(C),C.addEventListener("dispose",v)),!b(C,A,T))return i.material=null,c;const k=o.get(A).currentProgram;return Object.assign(i,{frame:s.render.frame,camera:w,scene:S,material:A,version:A.version,side:A.side,receives:T.receiveShadow,program:k,alphas:C.attributes.color?.itemSize??0,instanced:!!T.isInstancedMesh,tinted:!!T.instanceColor}),l.copy(T.matrixWorld),g(T,C,k),c}function M(w){if(l.equals(w.matrixWorld))return!0;if(w.matrixWorld.determinantAffine()<0!=l.determinantAffine()<0)return!1;const S=i.program.getUniforms();return S.setValue(a,"modelViewMatrix",w.modelViewMatrix),S.setValue(a,"normalMatrix",w.normalMatrix),S.setValue(a,"modelMatrix",w.matrixWorld),l.copy(w.matrixWorld),!0}function D(w,S,C,A){const{index:T,drawRange:B}=w;let k=Math.max(0,B.start),P=B.start+B.count;if(C&&(k=Math.max(k,C.start),P=Math.min(P,C.start+C.count)),P=Math.min(P,T.count),!(P>k))return;a.bindVertexArray(A),h=!0,r.quick++;const{array:O}=T,R=O.BYTES_PER_ELEMENT,L=R===4?a.UNSIGNED_INT:R===2?a.UNSIGNED_SHORT:a.UNSIGNED_BYTE,N=S.isInstancedMesh?S.count:w.isInstancedBufferGeometry?Math.min(w.instanceCount,w._maxInstanceCount??1/0):1;S.isInstancedMesh||w.isInstancedBufferGeometry?a.drawElementsInstanced(a.TRIANGLES,P-k,L,k*R,N):a.drawElements(a.TRIANGLES,P-k,L,k*R),s.update(P-k,a.TRIANGLES,N)}return r}const k2=new Map([[Float32Array,5126],[Int16Array,5122],[Uint16Array,5123],[Int8Array,5120],[Uint8Array,5121],[Uint8ClampedArray,5121]]),R2=new Map([[Int16Array,32767],[Uint16Array,65535],[Int8Array,127],[Uint8Array,255],[Uint8ClampedArray,255]]),ki=6e6,I2=12e5,P2=90,z2=.5,L2=5e5,F2=6,Ri=new Map;function N2(e){if(!e.index?.array||e.isInstancedBufferGeometry||Object.keys(e.morphAttributes).length)return null;const t=e.attributes.position?.count,a=[];let o=0,s="";for(const n in e.attributes){const i=e.attributes[n],l=i.array&&k2.get(i.array.constructor);if(!l||i.isInterleavedBufferAttribute||i.isInstancedBufferAttribute||i.count!==t||i.gpuType!==void 0&&i.gpuType!==1015)return null;const{constructor:c}=i.array,f=i.itemSize===3&&c!==Float32Array?i.normalized?R2.get(c):1:null;a.push({name:n,type:l,size:i.itemSize,normalized:i.normalized,at:o,Kind:c,fourth:f}),o+=i.itemSize*i.array.BYTES_PER_ELEMENT+3&-4,s+=`${n}:${l}:${i.itemSize}:${i.normalized}|`}if(!a.length)return null;let r=Ri.get(s);return r||Ri.set(s,r={key:s,parts:a,stride:o}),r}class O2{constructor(t,a,o=()=>{}){const s=this.gl=t.getContext();this.clean=a,this.moved=o,this.multi=s.getExtension?.("WEBGL_multi_draw")??null,this.on=!0,this.use=!0,this.waiting=new Map,this.shelves=new Set,this.making=null,this.shed=[],this.waited=0,this.least=I2,this.stats={shelved:0,made:0,bytes:0,left:0}}offer(t){if(t.waits||t.shut)return;if(!(t.layout=N2(t.geometry))){t.shut=!0;return}t.waits=!0;const o=this.waiting.get(t.look);o?o.push(t):this.waiting.set(t.look,[t])}drop(t){const{shelf:a}=t;t.waits=!1,a&&(t.shelf=null,a.members.delete(t),a.live-=t.bytes,this.stats.shelved--,this.stats.left++,a.members.size||this.remove(a))}remove(t){if(!this.shelves.delete(t))return;const{gl:a}=this;for(const o of t.arrays.values())a.deleteVertexArray(o);a.deleteBuffer(t.corners),a.deleteBuffer(t.index),this.stats.bytes-=t.size}tick(){for(let c=0;c<F2&&this.shed.length;c++){const f=this.shed.pop();f.shelf&&this.release(f)}if(!this.on)return;if(this.making){this.make(this.making);return}if(this.waited++,this.waited%15)return;const t=new Map;for(const[c,f]of this.waiting){const d=f.filter(h=>h.waits);if(!d.length){this.waiting.delete(c);continue}this.waiting.set(c,d);for(const h of d){let u=t.get(h.layout);u||t.set(h.layout,u={bytes:0,looks:new Map});const p=Zr(h);u.bytes+=p,u.looks.set(c,(u.looks.get(c)??0)+p)}}let a=null,o=null;for(const[c,f]of t)(!a||f.bytes>a.bytes)&&(a=f,o=c);if(!a||a.bytes<this.least||a.bytes<ki&&this.waited<P2)return;this.waited=0;const s=[];let r=0;for(const[c]of[...a.looks].sort((f,d)=>d[1]-f[1]))for(const f of this.waiting.get(c))f.layout!==o||r>=ki||(s.push(f),r+=Zr(f));let n=0,i=0;for(const c of s)n+=c.geometry.attributes.position.count,i+=c.geometry.index.count;const l=new ArrayBuffer(n*o.stride);this.making={layout:o,members:s,next:0,corner:0,at:0,data:l,views:o.parts.map(c=>new c.Kind(l)),index:new Uint32Array(i),starts:new Map,shelf:null,sent:0}}make(t){const{gl:a}=this;if(t.next<t.members.length){const n=performance.now()+z2;do this.copy(t,t.members[t.next++]);while(t.next<t.members.length&&performance.now()<n);return}if(!t.shelf){const n=t.data.byteLength+t.index.byteLength;t.shelf={layout:t.layout,corners:a.createBuffer(),index:a.createBuffer(),arrays:new Map,members:new Set,live:0,size:n,starts:null,counts:null,n:0,list:[]},a.bindVertexArray(null),a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,t.shelf.index),a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,null),this.moved();for(const[i,l]of[[t.shelf.corners,t.data.byteLength],[t.shelf.index,t.index.byteLength]])a.bindBuffer(a.COPY_WRITE_BUFFER,i),a.bufferData(a.COPY_WRITE_BUFFER,l,a.STATIC_DRAW);a.bindBuffer(a.COPY_WRITE_BUFFER,null),this.shelves.add(t.shelf),this.stats.bytes+=n,this.stats.made++;return}const o=t.data.byteLength,s=o+t.index.byteLength;if(t.sent<s){const n=t.sent<o,i=n?t.sent:t.sent-o,l=Math.min(L2,(n?o:s-o)-i);a.bindBuffer(a.COPY_WRITE_BUFFER,n?t.shelf.corners:t.shelf.index),a.bufferSubData(a.COPY_WRITE_BUFFER,i,new Uint8Array(n?t.data:t.index.buffer,i,l)),a.bindBuffer(a.COPY_WRITE_BUFFER,null),t.sent+=l;return}this.making=null;const{shelf:r}=t;for(const[n,i]of t.starts){if(!n.waits||n.turn!==i.turn||!this.clean(n,n.geometry)){n.waits&&(n.waits=!1,n.quiet=0);continue}n.shelf&&this.drop(n),n.waits=!1,n.shelf=r,n.start=i.at,n.bytes=i.bytes,r.members.add(n),r.live+=i.bytes,this.shed.push(n),this.stats.shelved++}for(const[n,i]of this.waiting){const l=i.filter(c=>c.waits);l.length?this.waiting.set(n,l):this.waiting.delete(n)}r.members.size||this.remove(r);for(const n of this.shelves)if(n!==r&&n.live<n.size*.45)for(const i of n.members)this.offer(i)}copy(t,a){if(!a.waits||!a.geometry.index.array)return;const o=a.geometry,{parts:s,stride:r}=t.layout,n=o.attributes.position.count,i=o.index.array,l=t.corner;s.forEach((c,f)=>{const d=o.attributes[c.name].array,h=t.views[f],u=h.BYTES_PER_ELEMENT,p=r/u,{size:v,fourth:g}=c;let x=(l*r+c.at)/u;for(let m=0,b=0;m<n;m++,x+=p){for(let y=0;y<v;y++)h[x+y]=d[b++];g!==null&&(h[x+3]=g)}});for(let c=0;c<i.length;c++)t.index[t.at+c]=i[c]+l;t.starts.set(a,{at:t.at,turn:a.turn,bytes:Zr(a)}),t.corner+=n,t.at+=i.length}release(t){t.releasing=!0,t.arrays.length=0,t.geometry.dispose(),t.releasing=!1}arrays(t,a){let o=t.arrays.get(a);if(o)return o;const{gl:s}=this,r=a.getAttributes();t.arrays.set(a,o=s.createVertexArray()),s.bindVertexArray(o),s.bindBuffer(s.ARRAY_BUFFER,t.corners);for(const n of t.layout.parts){const i=r[n.name]?.location??-1,l=n.fourth===null?n.size:4;i<0||(s.enableVertexAttribArray(i),r[n.name].type===s.INT||r[n.name].type===s.UNSIGNED_INT?s.vertexAttribIPointer(i,l,n.type,t.layout.stride,n.at):s.vertexAttribPointer(i,l,n.type,n.normalized,t.layout.stride,n.at))}return s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.index),o}put(t,a,o){if(!t.starts||t.n===t.starts.length){const s=r=>{const n=new Int32Array(Math.max(32,t.n*2));return r&&n.set(r),n};t.starts=s(t.starts),t.counts=s(t.counts)}t.starts[t.n]=a*4,t.counts[t.n++]=o}draw(t){const{gl:a,multi:o}=this,{starts:s,counts:r,n}=t;if(t.n=0,!n)return 0;if(o&&n>1)return o.multiDrawElementsWEBGL(a.TRIANGLES,r,0,a.UNSIGNED_INT,s,0,n),1;for(let i=0;i<n;i++)a.drawElements(a.TRIANGLES,r[i],a.UNSIGNED_INT,s[i]);return n}}const Zr=e=>e.geometry.attributes.position.count*e.layout.stride+e.geometry.index.count*4,U2=typeof location>"u"||new URLSearchParams(location.search).get("together")!=="0",Cl=(e,t,a=new Set)=>{if(e.then.has(t))return!0;a.add(e);for(const o of e.then)if(!a.has(o)&&Cl(o,t,a))return!0;return!1},H2=typeof location>"u"||new URLSearchParams(location.search).get("shelves")!=="0",G2=typeof location>"u"||new URLSearchParams(location.search).get("flat")!=="0",W2=40,Ii=new Map;function Q2(e){let t="";for(const o in e.attributes){const s=e.attributes[o];t+=o+s.itemSize+s.normalized+"|"}let a=Ii.get(t);if(!a){Ii.set(t,a=new Le);for(const o in e.attributes){const s=e.attributes[o];a.setAttribute(o,new xe(new Float32Array(3*s.itemSize),s.itemSize,s.normalized))}a.setIndex(new xe(new Uint16Array(3),1)),a.setDrawRange(0,0)}return a}const Pi=new Le,zi=new Qr;class V2{constructor({renderer:t,scene:a}){this.renderer=t,this.gl=t.getContext(),this.lean=B2(t),this.looks=new Map,this.members=new Map,this.order=[],this.homes=new Map,this.turn={cover:null,look:null},this.frame=0,this.on=U2,this.root=new Aa,this.root.name="together",this.root.matrixAutoUpdate=!1,this.stats={drawn:0,groups:0,asked:0,alone:0},this.gone=o=>{this.members.get(o.target)?.releasing||this.leave(o.target)},this.shelves=new O2(t,(o,s)=>this.clean(o,s),()=>this.lean.away()),this.shelves.on=H2,this.close=0,this.flat=new Float64Array(24),this.open=[],this.casters=new T2,this.casters.on=G2,this.hook(a)}hook(t){const a=t.onBeforeRender,o=t.onAfterRender,{root:s}=this,r=this.renderer.shadowMap;if(t.onBeforeRender=(...n)=>{if(a.apply(t,n),this.frame++,this.casting=!1,this.close=n[2]?.near??0,this.on&&this.shelves.tick(),t.children[0]!==s&&(t.children.unshift(s),s.parent=t),this.on)for(const i of this.homes.values())this.sort(i)&&(i.group.children=i.now)},t.onAfterRender=(...n)=>{t.children[0]===s&&(t.children.shift(),s.parent=null);for(const i of this.homes.values())i.group.children===i.now&&(i.group.children=i.all,i.now.length=i.loose);o.apply(t,n)},r?.render){const n=r.render;r.render=(i,l,c)=>{this.casting=!0;const{casters:f}=this;try{n.call(r,i,f.on?f.of(l,c,s.parent===l?s:null):l,c)}finally{this.casting=!1,f.done()}f.on&&this.trim(l,c)}}}trim(t,a){const o=this.renderer.renderLists?.get(t,0).opaque;if(!o)return;let s=0;for(let r=0;r<o.length;r++){const n=o[r];n.object.blank?.(a)||(o[s++]=n)}this.stats.blank=o.length-s,o.length=s}home(t){const a={group:t,all:t.children,now:[],loose:0,count:-1,update:t.updateMatrixWorld,changed:()=>{a.count=-1}};this.homes.set(t,a);for(const o of["childadded","childremoved"])t.addEventListener(o,a.changed);return t.updateMatrixWorld=o=>{if(o||t.matrixWorldNeedsUpdate||t.children!==a.all||a.count!==a.all.length)a.update.call(t,o);else for(let s=0;s<a.loose;s++)a.now[s].updateMatrixWorld(o)},a}sort(t){const{children:a}=t.group;if(t.all===a&&t.count===a.length)return!0;t.all=a,t.count=a.length,t.now.length=0;for(const o of a)this.members.get(o.geometry)?.mesh!==o&&t.now.push(o);if(t.loose=t.now.length,t.loose<t.count)return!0;this.homes.delete(t.group),t.group.updateMatrixWorld=t.update;for(const o of["childadded","childremoved"])t.group.removeEventListener(o,t.changed);return!1}join(t){const a=Array.isArray(t.material)?t.material[0]:t.material,o=t.geometry,s=a.own??null;if(Array.isArray(t.material)&&t.material.length>1||!o.index||a.transparent&&!a.lies||t.customDepthMaterial||t.isInstancedMesh||t.isSkinnedMesh)return!1;const r=[s?s.look:a.id,a.side,o.attributes.color?.itemSize??0,t.renderOrder,t.castShadow,t.receiveShadow].join("|");let n=null,i=0;do{const u=r+"|"+i++;n=this.looks.get(u),n||this.looks.set(u,n=this.look(t,s))}while(s?.uniforms&&!this.follow(n,s.uniforms.cover?.value));const l={mesh:t,geometry:o,look:n,own:s?.uniforms??null,material:t.material,size:o.index.array.BYTES_PER_ELEMENT,names:[],buffers:[],versions:[],arrays:[],alone:0,looked:0,sent:!1,z:0,turn:0,quiet:0,shelf:null,start:0,bytes:0,waits:!1,shut:!1,releasing:!1,layout:null},{members:c}=n,f=c.length*4,{center:d,radius:h}=o.boundingSphere;if(n.balls.length<f+4){const u=new Float64Array(f*2+64),p=new Uint8Array(u.length/4);u.set(n.balls),n.balls=u,p.set(n.sent),n.sent=p}return n.sent[c.length]=0,n.balls.set([d.x,d.y,d.z,-h],f),c.push(l),n.lent.push(l),this.members.set(o,l),o.addEventListener("dispose",this.gone),!0}follow(t,a){const{turn:o,order:s}=this,r=o.cover===a?o.look:null,n=r&&r!==t&&!r.then.has(t);if(n&&Cl(t,r))return!1;o.cover=a,o.look=t;const i=s.includes(t);if(i||s.push(t),n&&r.then.add(t),i&&!n)return!0;const l=new Set,c=[],f=d=>{if(!l.has(d)){l.add(d);for(const h of s)h.then.has(d)&&f(h);c.push(d)}};return s.forEach(f),this.order=c,c.forEach((d,h)=>{for(const{proxy:u}of d.parts)u.renderOrder=d.base+.05+h*1e-5}),!0}leave(t){const a=this.members.get(t);if(!a)return;t.removeEventListener("dispose",this.gone),this.members.delete(t),this.shelves.drop(a);const{members:o,lent:s,balls:r,sent:n}=a.look,i=o.indexOf(a),l=o.length-1,c=s.indexOf(a);o[i]=o[l],o.pop(),r.copyWithin(i*4,l*4,l*4+4),n[i]=n[l],c>=0&&s.splice(c,1),a.mesh.layers.mask=1;const f=this.homes.get(a.mesh.parent);f&&(f.count=-1,f.group.children===f.now&&!f.now.includes(a.mesh)&&f.now.push(a.mesh));for(const d of a.look.parts)for(const h of[d.seen,d.cast]){const u=h.indexOf(a);u>=0&&h.splice(u,1)}}look(t,a){const o={parts:[],members:[],balls:new Float64Array(64),sent:new Uint8Array(16),lent:[],free:!1,then:new Set,base:t.renderOrder},{lies:s}=t.material,r=t.renderOrder+(a?.05:0);return s?s.over?(this.part(o,t,t.renderOrder-.06,(n,i)=>this.behind(n,i,s.over)),this.part(o,t,t.renderOrder-.04,(n,i)=>!this.behind(n,i,s.over))):this.part(o,t,t.renderOrder-.05):this.part(o,t,r),o}behind(t,a,o){const s=this.homes.get(t.mesh.parent)?.all??t.mesh.parent.children;return t.among!==s.length&&(t.among=s.length,t.other=s.find(r=>r.material===o)),t.other?a>this.depth(t.other.geometry.boundingSphere.center):!1}depth(t){const{normal:a,constant:o}=this.near;return-1/(a.x*t.x+a.y*t.y+a.z*t.z+o+this.close)}part(t,a,o,s=null){const r=new Je(Pi,zi),n={proxy:r,look:t,takes:s,seen:[],cast:[],blend:!!a.material.transparent};t.parts.push(n),Object.assign(r,{matrixAutoUpdate:!1,castShadow:a.castShadow,receiveShadow:a.receiveShadow,renderOrder:o,raycast(){}}),r.intersectsFrustum=i=>this.gather(n,i),r.onAfterRender=(i,l,c,f,d)=>{this.draw(n,n.seen,c,l,f,d)},r.onAfterShadow=(i,l,c,f,d,h)=>{this.draw(n,n.cast,f,null,d,h)},this.root.add(r)}gather(t,a){const o=this.casting?t.cast:t.seen,{proxy:s,takes:r,blend:n}=t,{look:i}=t,{members:l,balls:c,lent:f,sent:d}=i,h=a.planes,{on:u,frame:p,flat:v}=this;if(this.near=h[5],o.length=0,!u){if(!i.free){i.free=!0;for(const m of l)m.mesh.layers.mask=1}return!1}if(i.free){i.free=!1;for(const m of l)m.mesh.layers.mask=0}let g=0;for(let m=0;m<f.length;m++){const b=f[m];b.alone===p?f[g++]=b:b.mesh.layers.mask=0}f.length=g;for(let m=0;m<6;m++){const{normal:b,constant:y}=h[m];v[m*4]=b.x,v[m*4+1]=b.y,v[m*4+2]=b.z,v[m*4+3]=y}for(let m=0;m<l.length;m++){const b=m*4,y=c[b],M=c[b+1],D=c[b+2],w=c[b+3];let S=0;for(;S<24&&!(v[S]*y+v[S+1]*M+v[S+2]*D+v[S+3]<w);)S+=4;if(S<24&&(d[m]||l[m].mesh.frustumCulled))continue;const C=l[m],{mesh:A}=C;if(C.alone===p)continue;const T=A.parent;if(!A.visible||!T||!T.visible||!T.parent||!T.parent.visible)continue;const B=A.geometry,k=B.boundingSphere.center;if(C.looked!==p&&!this.clean(C,B)){this.note(C,B),d[m]=1,C.alone=p,A.layers.mask=1,f.push(C);const L=this.homes.get(T)??this.home(T);T.children===L.now&&!L.now.includes(A)&&L.now.push(A),this.casting&&this.casters.add(A),this.stats.alone++;continue}C.looked!==p&&(C.looked=p,++C.quiet===W2&&!Array.isArray(A.material)&&this.shelves.offer(C));const P=this.depth(k);if(r&&!r(C,P))continue;const O=n?-P:C.own?C.material.id??C.material[0].id:P;let R=o.length;for(;R>0&&o[R-1].z>O;)o[R]=o[R-1],R--;C.z=O,o[R]=C}if(!o.length)return!1;const x=o[0].mesh;return s.geometry=Q2(x.geometry),s.material=Array.isArray(x.material)?x.material[0]:x.material,!0}clean(t,a){if(!t.sent||a!==t.geometry||t.mesh.material!==t.material)return!1;const{buffers:o,versions:s,names:r}=t;if(a.index!==o[0]||a.index.version!==s[0])return!1;for(let n=0;n<r.length;n++){const i=a.attributes[r[n]];if(i!==o[n+1]||i.version!==s[n+1])return!1}return!t.own||this.picture(t.own.cover.value)}picture(t){const a=this.renderer.properties.get(t);return a.__webglTexture!==void 0&&a.__version===t.version}note(t,a){this.shelves.drop(t),t.turn++,t.quiet=0,t.shut=!1,t.sent=!0,t.material=t.mesh.material,t.names=Object.keys(a.attributes),t.buffers=[a.index,...t.names.map(o=>a.attributes[o])],t.versions=t.buffers.map(o=>o.version),t.arrays.length=0}draw(t,a,o,s,r,n){if(!a.length)return;const{gl:i,renderer:l,stats:c,open:f}=this,{proxy:d}=t,h=l.properties.get(n).currentProgram,u=l.info.render,p=a[0].own&&h?h.getUniforms().map:null,v=p?.cover&&p.coverBox?p:null,g=v?i.TEXTURE0+v.cover.cache[0]:0,x=t.blend||!!a[0].own;c.groups++;for(let m=0;m<a.length;m++){const b=a[m],y=b.geometry,{arrays:M,shelf:D}=b;if(D&&this.shelves.use){x&&f.length&&f[0]!==D&&this.unload(f,v,g,h),D.list.length||f.push(D),D.list.push(b);continue}f.length&&x&&this.unload(f,v,g,h),v&&this.dress(v,b.own,g);let w=0;for(;w<M.length&&M[w]!==h;)w+=2;if(w<M.length)i.bindVertexArray(M[w+1]);else{const{count:k}=y.drawRange;y.drawRange.count=0,M.push(h,this.lean.direct(o,s,y,n,d,null)),y.drawRange.count=k,c.asked++}const S=b.size===4?i.UNSIGNED_INT:i.UNSIGNED_SHORT,{start:C,count:A}=y.drawRange,T=Math.min(C+A,y.index.count),B=Array.isArray(b.mesh.material)?y.groups:null;if(!B)T>C&&(i.drawElements(i.TRIANGLES,T-C,S,C*b.size),u.calls++,u.triangles+=(T-C)/3,c.drawn++);else for(let k=0;k<B.length;k++){const P=Math.max(C,B[k].start),O=Math.min(T,B[k].start+B[k].count);O>P&&(i.drawElements(i.TRIANGLES,O-P,S,P*b.size),u.calls++,u.triangles+=(O-P)/3,c.drawn++)}}f.length&&this.unload(f,v,g,h),v&&this.dress(v,a[0].own,g),this.lean.away(),a.length=0,s&&(d.geometry=Pi,d.material=zi)}unload(t,a,o,s){const{gl:r,stats:n,shelves:i}=this,{render:l}=this.renderer.info;for(const c of t){const{list:f}=c;r.bindVertexArray(i.arrays(c,s));for(let d=0;d<f.length;d++){const h=f[d],{index:u,drawRange:{start:p,count:v}}=h.geometry,g=Math.min(p+v,u.count)-p;g>0&&(a&&this.dress(a,h.own,o),i.put(c,h.start+p,g),l.triangles+=g/3,n.drawn++,a&&(l.calls+=i.draw(c)))}l.calls+=i.draw(c),f.length=0}t.length=0}dress(t,a,o){const{gl:s,renderer:r}=this;t.coverBox.setValue(s,a.coverBox.value),t.coverMarks?.setValue(s,a.coverMarks?.value??0),r.state.bindTexture(s.TEXTURE_2D_ARRAY,r.properties.get(a.cover.value).__webglTexture,o)}}const kr={corn:["#3f6a34","#5c8244","#7d9c52"],sorghum:["#607e43","#77944e","#91a961"],soybean:["#436739","#658743","#85a453"],cotton:["#516b3d","#748546","#92a061"],vegetable:["#487654","#70a072","#a2bd82"],vineyard:["#566b35","#74883e","#91a154"],grain:["#928e4b","#b5ab68","#cec17c"],hay:["#948251","#bba26a","#d7be82"]};function q2(e,{a:t,n:a,size:o,random:s}){t.scale(o/256,o/256),a.scale(o/256,o/256);const r=kr[e],n=()=>r[Math.floor(s()*r.length)];function i(f,d,h,u,p,v,g,x){t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(h,u,p,v),t.strokeStyle=x,t.lineWidth=g,t.stroke()}function l(f,d,h,u,p,v,g=0){const x=Math.hypot(h,u)||1,m=-u/x*p,b=h/x*p,y=f+h*.52,M=d+u*.52-g;t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(y+m,M+b,f+h,d+u),t.quadraticCurveTo(y-m,M-b,f,d);const D=t.createLinearGradient(f,d,f+h,d+u);D.addColorStop(0,r[0]),D.addColorStop(.48,v),D.addColorStop(.82,v),D.addColorStop(1,r[2]),t.fillStyle=D,t.fill(),i(f,d,y,M,f+h*.93,d+u*.93,Math.max(.55,p*.068),"#94a067")}function c(f,d,h,u,p,v){t.beginPath(),t.ellipse(f,d,h,u,p,0,Math.PI*2),t.fillStyle=v,t.fill()}if(e==="corn"||e==="sorghum")for(const f of[128]){const d=26+s()*12,h=f+s()*12-6;i(f,259,f-2,130,h,d,2.6,"#5d7a45");for(let u=0;u<8;u++){const p=227-u*23,v=u%2?1:-1,g=(1-u*.065)*(82+s()*42);l(f+(h-f)*(256-p)/256,p,v*g,-9+s()*26,3.8+s()*2.6,n(),21+s()*19)}if(e==="sorghum")for(let u=0;u<64;u++){const p=s(),v=Math.sin(Math.PI*p)**.7*9;c(h+(s()-.5)*v*2,d+23*p,2.3,2.8,0,u%3?"#8c5434":"#a26b3e")}else{i(h,d+16,h-1,d+2,h+1,d-12,1.1,"#8f8a58");for(let u=0;u<9;u++){const p=u%2?1:-1,v=d+10-u*1.1,g=p*(3+s()*7);i(h,v,h+g*.7,v-3,h+g,v-5-s()*8,.8,"#97905f")}}}else if(e==="grain"||e==="hay"){const f=e==="hay";for(let d=0;d<(f?175:70);d++){const h=s()*272-8,u=h+(s()-.5)*(f?120:33),p=f?30+s()*207+Math.abs(u-128)*.25:7+s()*62,v=f?p+24+s()*50:258,g=n();if(i(h,v,h+(u-h)*.4,p+(v-p)*.48,u,p,f?2.6:1.9,g),!f){l(h+(u-h)*.5,155,s()*38-19,-39,2.1,g);for(let x=0;x<6;x++)for(const m of[-1,1])l(u,p+17-x*3.4,m*3.7,-5,1.8,"#cfbd7a"),i(u+m*3,p+12-x*3,u+m*4,p+7-x*3,u+m*4.5,p+3-x*3,.8,g)}}}else{const f=e==="vineyard",d=e==="vegetable";for(let h=0;h<(d?12:22);h++){const u=s()*250,p=u+s()*30-15,v=16+s()*90+(d?Math.abs(p-127)*.22:0);i(u,258,u-15,180,p,v,3,f?"#776344":r[0]);for(let g=0;g<7;g++){const x=g/7,m=p+(u-p)*x,b=v+(242-v)*x,y=g%2?1:-1,M=d?18:f?11:10,D=y*(12+s()*24);if(l(m,b,D,-12-s()*20,M,n(),d?13:2),e==="soybean"&&l(m+D*.45,b-9,D*.72,3,M*.82,n()),e==="cotton"&&s()<.16)for(const w of[-3,0,3])c(m+D*.55+w,b-10-Math.abs(w),3.7,4.5,w*.24,"#e7e3ca")}}}a.drawImage(t.canvas,0,0,256,256),a.globalCompositeOperation="source-in",a.fillStyle="rgb(133,147,161)",a.fillRect(0,0,256,256)}const ri=Object.fromEntries(Object.keys(kr).map(e=>["crop_"+e,t=>q2(e,t)]));for(const e of Object.keys(kr))ri["cropMass_"+e]=t=>{const{a,n:o,size:s,random:r}=t,n=kr[e];a.scale(s/256,s/256);for(let i=0;i<(e==="vineyard"?850:420);i++){const l=r()*280-12,c=13+r()*230,f=Math.abs(c-128)/128;if(r()<f**5*.9)continue;const d=(e==="corn"||e==="sorghum"?18:e==="hay"?23:9)*(1+r());a.beginPath(),a.ellipse(l,c,d,(e==="grain"||e==="hay"?1.2:3.8)*(1+r()),r()*Math.PI,0,Math.PI*2),a.fillStyle=n[i%3],a.fill()}o.drawImage(a.canvas,0,0,s,s),o.globalCompositeOperation="source-in",o.fillStyle="rgb(128,141,158)",o.fillRect(0,0,s,s)};ri.cropLeaf=e=>{const{a:t,n:a,size:o}=e;for(const[s,r,n]of[[t,"#557b39","#8a9b4c"],[a,"rgb(117,128,175)","rgb(140,129,170)"]]){s.scale(o/256,o/256);for(let i=0;i<2;i++){const l=i?1:-1;s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+l*108,140,149,4),s.quadraticCurveTo(132,124,125,255);const c=s.createLinearGradient(115,246,148,9);if(c.addColorStop(0,r),c.addColorStop(.43,i?n:r),c.addColorStop(.73,i?r:n),c.addColorStop(1,n),s.fillStyle=c,s.fill(),s===t)for(let f=0;f<6;f++)s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+l*(13+f*12),141,149,4),s.strokeStyle="rgba(101,126,70,.45)",s.lineWidth=1.1,s.stroke()}}};const ks=Math.PI*2,Kt=(e,t,a)=>e+(t-e)*a,wo=([e,t,a],o=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,e*o)))},${Math.round(Math.max(0,Math.min(255,t*o)))},${Math.round(Math.max(0,Math.min(255,a*o)))})`,Sa=(e,t,a=230)=>`rgb(${Math.round(128+e*110)},${Math.round(128+t*110)},${a})`,Y2={oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]],birch:[[0,0],[.06,.5],[.22,.95],[.38,1],[.5,.86],[.62,.7],[.8,.36],[1,0]],maple:[[0,0],[.05,.3],[0,.62],[.14,.6],[.16,.98],[.32,.72],[.4,.98],[.5,.66],[.56,.42],[.68,.6],[.76,.34],[.86,.28],[1,0]],oak:[[0,0],[.08,.2],[.18,.5],[.24,.3],[.36,.82],[.44,.46],[.56,1],[.64,.54],[.76,.82],[.86,.42],[.94,.3],[1,0]]};function j2(e,t,a,o,s){const r=Y2[t];if(e.beginPath(),e.moveTo(0,0),t==="maple"||t==="oak")for(const[n,i]of r)e.lineTo(n*a,i*o*s);else{e.moveTo(0,0);for(let n=1;n<r.length-1;n++){const[i,l]=r[n],[c,f]=r[n+1];e.quadraticCurveTo(i*a,l*o*s,(i+c)/2*a,(l+f)/2*o*s)}e.lineTo(a,0)}e.lineTo(0,0),e.closePath()}function ss({a:e,n:t},a,o,s,r,n,i,l,c,f){const d=Kt(.6,1.04,f)*(.9+.2*a()),h=(a()-.5)*16,u=[c[0]+h,c[1]+h*.35,c[2]-h*.4],p=.55+.45*a(),v=(a()-.5)*1.5,g=(a()-.5)*1.5,x=i*p;for(const m of[-1,1]){const b=m*Math.sin(r)>0?1.06:.9;for(const[y,M]of[[e,wo(u,d*b)],[t,Sa(v*.6-Math.sin(r)*m*.35,g*.6+Math.cos(r)*m*.35)]])y.save(),y.translate(o,s),y.rotate(r),y.fillStyle=M,j2(y,l,n,x,m),y.fill(),y.restore()}if(e.save(),e.translate(o,s),e.rotate(r),e.strokeStyle=wo([u[0]*1.2+18,u[1]*1.12+14,u[2]*1.1+10],d),e.lineWidth=Math.max(.8,n*.028),e.beginPath(),e.moveTo(0,0),e.lineTo(n*.92,0),n>44)for(const m of[-1,1])for(const b of[.25,.45,.65])e.moveTo(b*n,0),e.lineTo((b+.2)*n,m*x*.6);e.globalAlpha=.32,e.stroke(),e.restore()}function Da({a:e,n:t,w:a},o,s,r,n){for(const[i,l,c]of[[e,wo(n),1],[t,Sa(0,0,30),1],...a?[[a,"#fff",1]]:[]]){i.strokeStyle=l,i.lineCap="round";for(let f=1;f<o.length;f++)i.lineWidth=Kt(s,r,f/o.length)*c,i.beginPath(),i.moveTo(...o[f-1]),i.lineTo(...o[f]),i.stroke()}}function So({shape:e,length:t,width:a,colour:o,shoots:s=7,per:r=6,wood:n=[92,78,58],spread:i=1}){return l=>{const{size:c,random:f}=l,d=c/512,h=[],u=[];for(let x=0;x<=8;x++)u.push([c*.5+Math.sin(x*.9)*7*d,c*(.985-x*.07)]);const p=[[u,6*d,2.4*d]];for(let x=0;x<s;x++){const m=.12+.86*x/(s-1),b=u[Math.min(8,Math.round(m*8))],y=x%2?1:-1,M=-Math.PI/2+y*(1.25-.75*m)*i+(f()-.5)*.25,D=c*(.43-.1*m)*(.85+.25*f()),w=[];for(let S=0;S<=4;S++)w.push([b[0]+Math.cos(M+y*S*.04)*D*S/4,b[1]+Math.sin(M)*D*S/4+S*S*1.2*d]);p.push([w,3*d,1.2*d]);for(let S=0;S<r;S++){const C=(S+.7)/r,A=w[Math.min(4,Math.round(C*4))],T=M+(S%2?1:-1)*(.5+.6*f())*(1-C*.6);h.push([A[0]+(f()-.5)*14*d,A[1]+(f()-.5)*14*d,T])}}for(let x=0;x<4;x++)h.push([u[8][0],u[8][1]+x*10*d,-Math.PI/2+(x-1.5)*.5]);h.sort(()=>f()-.5);const v=Math.floor(h.length*.4),g=(x,m)=>ss(l,f,x[0],x[1],x[2],t*d*(.75+.4*f()),a*d*(.8+.35*f()),e,o,m);h.slice(0,v).forEach(x=>g([x[0],x[1],x[2]+(f()-.5)*.8],.15+.35*f()));for(const[x,m,b]of p)Da({a:l.a,n:l.n},x,m,b,n);Tl(l,f,"twig"),h.slice(v).forEach((x,m)=>g(x,.5+.5*m/(h.length-v)))}}function Xa({shape:e,length:t,width:a,colour:o,count:s=170,fill:r=.8}){return n=>{const{size:i,random:l}=n,c=i/512,f=[];for(let d=0;d<7;d++){const h=d/7*ks+l()*.5,u=i*(.2+.07*l());f.push([i*.5+Math.cos(h)*u,i*.5+Math.sin(h)*u*.92,i*(.17+.05*l())])}f.push([i*.5,i*.5,i*.2]);for(let d=0;d<s;d++){const h=d/s,[u,p,v]=f[Math.floor(l()*f.length)],g=l()*ks,x=v*Math.sqrt(l())*(h<.4?r:1.04),m=u+Math.cos(g)*x,b=p+Math.sin(g)*x,y=Math.atan2(b-i*.52,m-i*.5);ss(n,l,m,b,y+(l()-.5)*1.9,t*c*(.7+.5*l()),a*c*(.75+.45*l()),e,o,h**1.2)}Tl(n,l,"clump")}}function Tl({w:e,size:t},a,o){if(!e)return;const s=t/512,r=2.1*s,n=(l,c)=>Math.hypot(l-t*.5,c-t*.5)>t*.495;e.strokeStyle="#fff",e.lineCap="round";const i=(l,c,f,d,h,u)=>{const p=u>1?5:u?4:2,v=d/p;let g=f,x=a()<.5?1:-1;for(let m=0;m<p;m++){g+=(a()-.5)*.3+Math.cos(g)*-.04;const b=l+Math.cos(g)*v,y=c+Math.sin(g)*v;if(n(b,y)&&y<t*.9)return;e.lineWidth=Math.max(r,h*(1-.6*(m+.5)/p)),e.beginPath(),e.moveTo(l,c),e.lineTo(b,y),e.stroke(),l=b,c=y,u&&m<p-1&&(i(l,c,g+x*(.42+.38*a()),d*(1-(m+1)/p)*(.62+.4*a()),h*(1-.6*(m+1)/p)*.62,u-1),x=-x)}};if(o==="twig")i(t*.5,t*.99,-Math.PI/2+(a()-.5)*.12,t*.95,7*s,2);else for(const l of[-.62,-.2,.2,.62])i(t*.5,t*.99,-Math.PI/2+l+(a()-.5)*.14,t*(.95-.2*Math.abs(l))*(.88+.2*a()),5*s,2)}function Ys({a:e,n:t},a,o,s,r,n,i,l,c,f,d){for(let h=0;h<i;h++){const u=h/i,p=o+Math.cos(r)*n*u,v=s+Math.sin(r)*n*u,g=h%2?1:-1,x=r+g*(.55+.45*a()),m=l*(.75+.4*a())*(1-.35*u),b=Kt(.62,1.08,f)*(.82+.34*a());for(const[y,M]of[[e,wo(c,b)],[t,Sa(Math.cos(x)*.5+(a()-.5)*.5,Math.sin(x)*.5+(a()-.5)*.5,150)]])y.strokeStyle=M,y.lineWidth=d,y.lineCap="round",y.beginPath(),y.moveTo(p,v),y.lineTo(p+Math.cos(x)*m,v+Math.sin(x)*m),y.stroke()}}function js({colour:e,reach:t,width:a,pairs:o=13,angle:s=.95,wood:r=[84,66,50],density:n=1,droop:i=.1}){return l=>{const{size:c,random:f}=l,d=c/512,h=[];for(let u=0;u<=10;u++)h.push([c*.5+Math.sin(u*.7)*4*d,c*(.99-u*.094)]);for(const u of[0,1]){for(let p=0;p<o;p++)for(const v of[-1,1]){if(u===0&&f()<.35)continue;const g=(p+.4+.4*f())/o,x=h[Math.min(10,Math.floor(g*10))],m=Kt(c*.97,c*.1,g),b=c*.47*Math.min(1,(1-g)*1.25+.1)*(.85+.25*f())*(g<.12?.75:1),y=-Math.PI/2+v*(s+(f()-.5)*.25-.25*g),M=[x[0]+Math.cos(y)*b*.5,m+Math.sin(y)*b*.5],D=y+v*i;u&&Da(l,[[x[0],m],M],2.2*d,1.2*d,r),Ys(l,f,x[0],m,y,b*.55,Math.round(b*.2/d*n),t*d,e,u?.5+.5*f():.1+.2*f(),a*d),Ys(l,f,M[0],M[1],D,b*.5,Math.round(b*.2/d*n),t*d*.95,e,u?.6+.4*f():.15,a*d);for(const w of[-1,1])Ys(l,f,M[0],M[1],D+w*.7,b*.3,Math.round(b*.1/d*n),t*d*.85,e,u?.5+.5*f():.2,a*d)}u||Da(l,h,5*d,2*d,r)}Ys(l,f,h[8][0],h[8][1],-Math.PI/2,c*.17,34,t*d,e,.9,a*d)}}function Li({colour:e,shoots:t,length:a,reach:o,width:s,rows:r=30}){return n=>{const{size:i,random:l}=n,c=i/512,f=[];for(let d=0;d<t;d++){const h=-Math.PI/2+((d+l())/t-.5)*ks*.86,u=i*(.03+.24*l());f.push([i*.5+Math.cos(h)*u,i*.56+Math.sin(h)*u,h+(l()-.5)*.5])}for(let d=f.length-1;d>0;d--){const h=Math.floor(l()*(d+1));[f[d],f[h]]=[f[h],f[d]]}f.forEach(([d,h],u)=>{u%4===0&&Da(n,[[i*.5,i*.97],[Kt(i*.5,d,.45),Kt(i*.8,h,.55)],[d,h]],4*c,1.8*c,[96,72,52])}),f.forEach(([d,h,u],p)=>{const v=p/t,g=a*c*(.8+.4*l());Da(n,[[d,h],[d+Math.cos(u)*g*.8,h+Math.sin(u)*g*.8]],2.4*c,1.4*c,[104,82,54]);for(let x=0;x<r;x++)for(const m of[-1,1]){const b=(x+l())/r,y=u+m*(.62-.36*b+.2*l()),M=o*c*(.62+.5*l())*(1-.45*b),D=Kt(.58,1.1,v)*(.8+.34*l()),w=d+Math.cos(u)*g*b,S=h+Math.sin(u)*g*b;for(const[C,A]of[[n.a,wo(e,D)],[n.n,Sa(Math.cos(y)*.6,Math.sin(y)*.6,150)]])C.strokeStyle=A,C.lineWidth=s*c,C.lineCap="round",C.beginPath(),C.moveTo(w,S),C.lineTo(w+Math.cos(y)*M,S+Math.sin(y)*M),C.stroke()}})}}function Fi({colour:e,fronds:t,leaflets:a,length:o,width:s,spread:r=1.5,wood:n=[96,88,58]}){return i=>{const{size:l,random:c}=i,f=l/512;for(let d=0;d<t;d++){const h=d/t,u=-Math.PI/2+(c()-.5)*2*r,p=l*(.3+.16*c()),v=l*.5+(c()-.5)*l*.3*Math.min(1,r),g=l*(.93-.36*c()),x=(c()-.5)*.6,m=b=>[v+Math.cos(u+x*b)*p*b,g+Math.sin(u+x*b)*p*b];Da(i,[[l*.5,l*.97],[v,g]],3*f,1.6*f,n),Da(i,[m(0),m(.35),m(.7),m(1)],2*f,1*f,n);for(let b=0;b<a;b++)for(const y of[-1,1]){const M=.12+.88*b/a,[D,w]=m(M);ss(i,c,D,w,u+x*M+y*1.1,o*f*(1-.35*M),s*f,"narrow",e,.3+.7*h)}}}}function K2(e){const{size:t,random:a}=e,o=t/512,s=[86,108,58];for(const r of[0,1])for(let n=0;n<42;n++)for(const i of[-1,1]){const l=(n+a()*.7)/42,c=t*(.97-.93*l),f=t*.46*Math.sin(Math.PI*Math.min(1,.2+l*.78))**.7*(.74+.32*a()),d=-Math.PI/2+i*(1.12-.5*l+(a()-.5)*.3);ss(e,a,t*.5,c,d,f,(r?5.6:4.4)*o,"narrow",s,r?.6+.4*a():.2)}Da(e,[[t*.5,t],[t*.5,t*.5],[t*.5,t*.05]],7*o,2*o,[142,146,86])}function X2(e){const{size:t,random:a}=e,o=t/512,s=t*.5,r=t*.62;Da(e,[[s,t],[s,r]],9*o,7*o,[132,140,78]);for(let n=0;n<46;n++){const i=n/45,l=-Math.PI/2+(i-.5)*4.6,c=t*(.36+.09*Math.cos((i-.5)*3))*(.92+.12*a());ss(e,a,s,r,l,c,11*o,"narrow",[94,114,68],n%2?.95:.6)}}function Z2(e){const{size:t,random:a}=e,o=t/512;for(let s=0;s<120;s++){const r=t*(.5+(a()-.5)*.34),n=-Math.PI/2+(r/t-.5)*2.6+(a()-.5)*.5,i=t*(.5+.4*a()),l=Kt(.6,1.1,s/120);for(const[c,f]of[[e.a,wo([134,134,76],l*(.85+.3*a()))],[e.n,Sa(Math.cos(n)*.6,-.3,200)]])c.strokeStyle=f,c.lineWidth=(2.4+1.6*a())*o,c.lineCap="round",c.beginPath(),c.moveTo(r,t*.995),c.quadraticCurveTo(r+Math.cos(n)*i*.45,t-i*.62,r+Math.cos(n)*i*.95,t*.99+Math.sin(n)*i),c.stroke()}}function J2(e){const{size:t,random:a}=e,o=t/512;for(let r=0;r<70;r++)ss(e,a,t*(.5+(a()-.5)*.5),t*(.95-.4*a()),-Math.PI/2+(a()-.5)*2,60*o,12*o,"oval",[84,112,50],r/70);const s=[[206,92,104],[222,188,84],[226,222,214],[162,110,178]];for(let r=0;r<44;r++){const n=t*(.5+(a()-.5)*.74),i=t*(.12+.55*a()),l=s[Math.floor(a()*4)],c=(15+9*a())*o;for(let f=0;f<6;f++){const d=f/6*ks;for(const[h,u]of[[e.a,wo(l,.85+.25*a())],[e.n,Sa(Math.cos(d)*.4,Math.sin(d)*.4,190)]])h.fillStyle=u,h.beginPath(),h.ellipse(n+Math.cos(d)*c*.6,i+Math.sin(d)*c*.6,c*.55,c*.34,d,0,ks),h.fill()}}}function _2(e){const{a:t,n:a,size:o}=e,s=t.createLinearGradient(o*.2,0,o*.8,0);s.addColorStop(0,"rgb(96,120,96)"),s.addColorStop(.5,"rgb(142,164,134)"),s.addColorStop(1,"rgb(90,112,92)");const r=a.createLinearGradient(o*.2,0,o*.8,0);r.addColorStop(0,Sa(-.8,0,60)),r.addColorStop(.5,Sa(0,0,60)),r.addColorStop(1,Sa(.8,0,60));for(const[n,i]of[[t,s],[a,r]])n.fillStyle=i,n.beginPath(),n.moveTo(o*.3,o),n.quadraticCurveTo(o*.1,o*.5,o*.5,o*.01),n.quadraticCurveTo(o*.9,o*.5,o*.7,o),n.fill();t.strokeStyle="rgb(112,104,70)",t.lineWidth=o*.012,t.beginPath(),t.moveTo(o*.3,o),t.quadraticCurveTo(o*.1,o*.5,o*.5,o*.01),t.quadraticCurveTo(o*.9,o*.5,o*.7,o),t.stroke()}function Ft(e,t){const a=new Float32Array(t*t).map(()=>e()),o=(s,r)=>a[(r%t+t)%t*t+(s%t+t)%t];return(s,r)=>{const n=Math.floor(s),i=Math.floor(r),l=s-n,c=r-i,f=l*l*(3-2*l),d=c*c*(3-2*c);return Kt(Kt(o(n,i),o(n+1,i),f),Kt(o(n,i+1),o(n+1,i+1),f),d)}}function rs(e,t,a){const{a:o,n:s,size:r}=e,n=o.createImageData(r,r),i=s.createImageData(r,r),l=new Float32Array(r*r);for(let c=0;c<r;c++)for(let f=0;f<r;f++)l[c*r+f]=t(f/r,c/r);for(let c=0;c<r;c++)for(let f=0;f<r;f++){const d=c*r+f,h=d*4,u=l[d],p=(l[c*r+(f+1)%r]-l[c*r+(f+r-1)%r])*r/90,v=(l[(c+1)%r*r+f]-l[(c+r-1)%r*r+f])*r/90,g=a(u,f/r,c/r);n.data.set([g[0],g[1],g[2],255],h),i.data.set([128-Math.max(-1,Math.min(1,p))*100,128-Math.max(-1,Math.min(1,v))*100,0,255],h)}o.putImageData(n,0,0),s.putImageData(i,0,0)}function $2(e){const{a:t,n:a,size:o,random:s,bark:r,barkNormal:n}=e;if(r&&n){t.drawImage(r,0,0,o,o),a.drawImage(n,0,0,o,o),a.globalCompositeOperation="multiply",a.fillStyle="rgb(255,255,0)",a.fillRect(0,0,o,o),a.globalCompositeOperation="source-over";return}const i=Ft(s,16),l=Ft(s,64);rs(e,(c,f)=>.6*Math.abs(i(c*16,f*4)-.5)*2+.4*l(c*64,f*32),c=>[78+c*70,68+c*62,56+c*52])}function ef(e){const t=Ft(e.random,16),a=Ft(e.random,64),o=Ft(e.random,32);rs(e,(s,r)=>a(s*64,r*64)*.2+(t(s*4,r*64)>.8?0:.5),(s,r,n)=>{const i=o(r*8,n*32)*.6+t(r*4,n*64)*.4,l=i>.64?.3:i>.58?.7:1,c=t(r*4+3,n*4),f=(.78+.2*a(r*64,n*64))*l*(.74+.34*c);return[184*f,173*f,156*f-10*c]})}function tf(e){const t=Ft(e.random,16),a=Ft(e.random,64);rs(e,(o,s)=>.5*t(o*16,s*8)+.3*a(o*64,s*64),(o,s,r)=>{const n=t(s*8,r*4);return[96+n*38-o*34,89+n*32-o*32,78+n*24-o*28]})}function af(e){const t=Ft(e.random,32);rs(e,(a,o)=>{const s=(o*14+t(a*8,o*8)*.35)%1;return Math.min(1,s*1.6)*.6+t(a*32,o*32)*.4},a=>[90+a*61,83+a*57,73+a*52])}function of(e){const t=Ft(e.random,16),a=Ft(e.random,64);rs(e,(o,s)=>{const r=Math.abs(t(o*16+t(o*8,s*4)*1.4,s*5.333)-.5)*2;return Math.min(1,r*2.4)*.75+a(o*64,s*64)*.25},o=>[72+o*66,60+o*50,50+o*42])}function sf(e){const t=Ft(e.random,16),a=Ft(e.random,64);rs(e,(o,s)=>t(o*16,s*16)*.6+a(o*64,s*64)*.4,o=>{const s=150+o*80;return[s,s,s]})}const Ye={maple:[90,114,56],oak:[86,106,56],oval:[88,112,58],fine:[100,122,60],birch:[104,126,62],narrow:[100,120,82],spruce:[69,94,64],pine:[76,96,58],cedar:[68,91,50],pinnate:[116,134,74],shrub:[84,114,50]},rf={...ri,twigMaple:So({shape:"maple",length:40,width:23,colour:Ye.maple,shoots:13,per:13}),twigOak:So({shape:"oak",length:40,width:17,colour:Ye.oak,shoots:13,per:14}),twigOval:So({shape:"oval",length:36,width:14,colour:Ye.oval,shoots:13,per:14}),twigFine:So({shape:"oval",length:32,width:10,colour:Ye.fine,shoots:13,per:15}),twigBirch:So({shape:"birch",length:36,width:17,colour:Ye.birch,shoots:12,per:13,wood:[84,62,48]}),twigNarrow:So({shape:"narrow",length:98,width:9,colour:Ye.narrow,shoots:9,per:8,spread:.9}),twigSpruce:js({colour:Ye.spruce,reach:19,width:2.5,pairs:15,angle:.92}),twigPine:Li({colour:Ye.pine,shoots:34,length:118,reach:42,width:2.6,rows:26}),twigCedar:js({colour:Ye.cedar,reach:13,width:4,pairs:16,angle:.74,droop:-.15,wood:[88,74,52],density:1.15}),frond:K2,fan:X2,twigPinnate:Fi({colour:Ye.pinnate,fronds:24,leaflets:15,length:24,width:5}),clumpMaple:Xa({shape:"maple",length:28,width:16,colour:Ye.maple,count:780}),clumpOak:Xa({shape:"oak",length:29,width:13,colour:Ye.oak,count:860}),clumpOval:Xa({shape:"oval",length:26,width:10,colour:Ye.oval,count:900}),clumpFine:Xa({shape:"oval",length:28,width:8.5,colour:Ye.fine,count:620}),clumpBirch:Xa({shape:"birch",length:23,width:11,colour:Ye.birch,count:900}),clumpNarrow:Xa({shape:"narrow",length:60,width:6,colour:Ye.narrow,count:430}),clumpSpruce:js({colour:Ye.spruce,reach:24,width:3.6,pairs:13,angle:.85,density:1.1}),clumpPine:Li({colour:Ye.pine,shoots:64,length:88,reach:30,width:3,rows:18}),clumpCedar:js({colour:Ye.cedar,reach:18,width:5,pairs:14,angle:.7,droop:-.15,wood:[88,74,52],density:1.15}),clumpPinnate:Fi({colour:Ye.pinnate,fronds:52,leaflets:13,length:24,width:5.5,spread:2.6}),shrub:Xa({shape:"oval",length:30,width:11,colour:Ye.shrub,count:560,fill:.95}),grass:Z2,flower:J2,blade:_2,barkRough:$2,barkBirch:ef,barkSmooth:tf,barkPalm:af,barkPine:of,solid:sf},nf=e=>Math.log2(e)+1;function Ni(e,t){const a=t/2,o=new Uint8ClampedArray(a*a*4);for(let s=0;s<a;s++)for(let r=0;r<a;r++){let n=0,i=0,l=0,c=0,f=0,d=0,h=0;for(let p=0;p<4;p++){const v=((s*2+(p>>1))*t+r*2+(p&1))*4,g=e[v+3];n+=e[v]*g,i+=e[v+1]*g,l+=e[v+2]*g,c+=g,f+=e[v],d+=e[v+1],h+=e[v+2]}const u=(s*a+r)*4;c>0?(o[u]=n/c,o[u+1]=i/c,o[u+2]=l/c):(o[u]=f/4,o[u+1]=d/4,o[u+2]=h/4),o[u+3]=c/4}return o}function lf(e,t){const a=t/2,o=new Uint8ClampedArray(a*a);for(let s=0;s<a;s++)for(let r=0;r<a;r++){const n=s*2*t+r*2;o[s*a+r]=(e[n]+e[n+1]+e[n+t]+e[n+t+1])/4}return o}function El(e,t){let a=0;for(let o=3;o<e.length;o+=4)e[o]*t>=127.5&&a++;return a/(e.length/4)}function cf(e,t){let a=.25,o=8;for(let n=0;n<12;n++){const i=(a+o)/2;El(e,i)<t?a=i:o=i}const s=new Uint8ClampedArray(e),r=(a+o)/2;for(let n=3;n<s.length;n+=4)s[n]=e[n]*r;return s}function Oi(e,t,a){const o=nf(e),s=[];for(let n=0;n<o;n++){const i=e>>n;s.push({data:new Uint8Array(i*i*4*t),width:i,height:i,depth:t})}const r=new ec(s,e,e,t,qt,jt);return r.colorSpace=a?at:Ns,r.minFilter=Xo,r.magFilter=Ge,r.wrapS=r.wrapT=Ds,r.generateMipmaps=!1,r.anisotropy=1,{texture:r,mips:s}}function Ui(e,t){let a=0,o=0,s=0,r=0;for(let i=0;i<e.length;i+=4)e[i+3]>200&&(a+=e[i],o+=e[i+1],s+=e[i+2],r++);const n=r?[a/r,o/r,s/r]:t;for(let i=0;i<e.length;i+=4)e[i+3]<24&&(e[i]=n[0],e[i+1]=n[1],e[i+2]=n[2]);return n}async function Hi(e){try{const t=await fetch(e);return t.ok?await createImageBitmap(await t.blob()):null}catch{return null}}async function ff({size:e=512,base:t="assets/vegetation/"}={}){const a=e/2,o=Di.length,s=Oi(e,o,!0),r=Oi(a,o,!1),n=()=>new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0}),i=new OffscreenCanvas(a,a).getContext("2d",{willReadFrequently:!0}),[l,c]=await Promise.all([Hi(t+"bark-color.jpg"),Hi(t+"bark-normal.jpg")]),f={},d=n();return Di.forEach((h,u)=>{const p=n(),v=n(),g=d;g.clearRect(0,0,e,e),rf[h]({a:p,n:v,w:g,size:e,random:_e(u*7919+13),bark:l,barkNormal:c});const x=Gc.has(h);let m=p.getImageData(0,0,e,e).data;f[h]=Ui(m,[90,110,60]);const b=x?1:El(m,1);for(let D=0;D<s.mips.length;D++){const w=e>>D,S=D&&!x?cf(m,b):m;s.mips[D].data.set(S,u*w*w*4),w>1&&(m=Ni(m,w))}i.globalCompositeOperation="copy",i.drawImage(v.canvas,0,0,a,a);let y=i.getImageData(0,0,a,a).data;Ui(y,[128,128,160]),i.drawImage(g.canvas,0,0,a,a);let M=i.getImageData(0,0,a,a).data.filter((D,w)=>w%4===3);for(let D=0;D<y.length;D+=4)y[D+3]=255;for(let D=0;D<r.mips.length;D++){const w=a>>D,S=y.slice();for(let C=0;C<w*w;C++)S[C*4+3]=x?255:M[C];r.mips[D].data.set(S,u*w*w*4),w>1&&(y=Ni(y,w),M=lf(M,w))}}),s.texture.needsUpdate=r.texture.needsUpdate=!0,{albedo:s.texture,surface:r.texture,means:f}}const ni=12,Bl=".65",kl=`float vegBareGrown(float s) {return max(s,min(s*1.65,1.75));}
`,df=".3",hf=256,Rl=`
/** Texels of the twig mask across one pixel. */
float vegFoot(vec2 uv) {return max(length(dFdx(uv)),length(dFdy(uv)))*${hf}.;}
/** How much of a pixel twigs cover: cut from the mask near by, further off the share of the pixel they fill, for they are thinner than it. */
float vegTwigCover(float twigs,float foot) {return mix(clamp((twigs-${df})/max(.45*foot,.06)+.5,0.,1.),min(1.,twigs*1.15),smoothstep(.6,1.5,foot));}
`,Il=`float vegTwigShown(float c) {return 1.-(1.-c)*(1.-c)*(1.-.5*c);}
`,Hs=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`,Pl=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(float d) {
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`,zl=kl+`
attribute vec4 vegRoot;
attribute float vegRank;
uniform vec4 uDetail;
float vegKeep(float d) {return uDetail.x>0.?clamp(pow(uDetail.x/max(d,uDetail.x),uDetail.y),uDetail.w,1.):1.;}
float vegGrown(vec2 fade,float keep,float scaleY,float limb,float leaf) {
  float k=keep*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (leaf>0.) {
    s*=pow(keep,-uDetail.z);
    if (fade.x<1. || fade.y<1.) {
      float r=fract(sin(dot(vegRoot.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
      s*=smoothstep(0.,1.,(fade.x*1.6-r)/.6)*smoothstep(0.,1.,(fade.y*1.6-(1.-r))/.6);
    }
  }
  // Wood: the impostor's trunk stands where this one is; this one thins to nothing within it.
  else s*=fade.y;
  // Over a walk or a lane the low clumps are pruned, with the limbs that bore them.
  if (limb>0. && vegRoot.w>=2.) s*=smoothstep(-.35,.15,(vegRoot.w-2.)*scaleY-limb);
  return s;
}
`,_o=`
uniform float uAutumn;
uniform float uLeaf;
uniform float uBloom;
vec2 vegSeason(float code,float height) {
  float c=floor(code),r=fract(code);
  if (c<.5) return vec2(1.,0.);
  // Exposed tall crowns turn earlier. Preserve the summer and winter
  // endpoints across the colour, depth and shadow passes.
  float exposure=smoothstep(6.,22.,height)-.5;
  // uAutumn and uLeaf are how far all the trees of the place have got; one tree goes through its own turn in a third of that way. Oaks are
  // the last to turn and to drop. Each kind's place as the leaf records have it (render/season-climate.js).
  float turn=clamp(r-exposure*.12+(c==4.?.2:c==5.?.04:c==6.?0.:c==7.?.1:-.05),0.,1.)*.66;
  float turned=smoothstep(turn,turn+.34,uAutumn);
  float shed=clamp(r-exposure*.09+(c==4.?.155:c==6.?-.04:0.),0.,1.)*.66;
  float leaf=1.-smoothstep(shed,shed+.34,1.-uLeaf);
  // Young oaks (and beeches) hold some dead leaves all winter, old ones hardly ever; desert leaflets drop only half.
  if (c==4.) leaf=max(leaf,.42*smoothstep(.7,.8,r-.2*smoothstep(7.,15.,height))*smoothstep(.6,1.,uAutumn));
  if (c==7.) leaf=max(leaf,.45);
  // Pears, cherries and crabapples flower on bare wood before they leaf.
  if (c==5. || c==6.) leaf=max(leaf,uBloom*.85);
  return vec2(leaf,turned);
}
// How much of what lies on open ground a crown still has. Wind and sun clear one within a day or two of a fall, the ground takes weeks:
// most days with snow about the woods stand dark over it, patches left on evergreen boughs and next to none on bare twigs.
float vegSnowHold(float code,float leaf) {return code<1.?.47:mix(.12,.27,1.-leaf);}
// Needles show beneath snowy boughs. Thin bare sprays hold a dusting,
// with bark visible even when the open ground is completely white.
float vegSnowRetention(float code,float ao,float up) {
  float openSky=smoothstep(.32,.94,ao)*smoothstep(.0,.72,up);
  return code<1.?mix(.24,.86,openSky):mix(.18,.62,openSky);
}
`,Ll=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
${Rl}${Il}vec2 vegShed(float leafCover,float twigs,float foot,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  float n=vegShedNoise(uv*4.+card*37.),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  return vec2(leafCover*kept,vegTwigShown(vegTwigCover(twigs,foot))*(1.-kept));
}
`,Fl=`
uniform float uMoss;
// Moss and lichen on the bark of the rainy Northwest, seen once the leaves are down.
vec3 vegMossy(vec3 bark) {return mix(bark,vec3(1.02,1.12,.5)*(.02+dot(bark,vec3(.3,.6,.1))),uMoss*.48);}
vec3 vegTwigTone(float code) {float c=floor(code);return vegMossy((c==2.?vec3(.088,.063,.055):c==5.||c==6.?vec3(.077,.06,.055):vec3(.08,.069,.058))*(.8+.4*fract(code)));}
float vegBareAo(float ao,float twig) {return mix(ao,.45+.55*ao,twig);}
`,Nl=`
vec3 vegTurn(vec3 leafy,float code,vec2 s,float patchy,float ao) {
  float c=floor(code),r=fract(code);
  // Not turned, in full leaf, no blossom: every step below gives back the leaf as it is.
  if (c<.5 || s.y<=0. && s.x>=.9 && uBloom<=0.) return leafy;
  float flush=clamp(.65*patchy+.95*(ao-.68),-1.,1.);
  float gold=clamp(r-.28*flush,0.,1.);
  // Dull, as a whole crown is: beside the bright leaves of a close-up it holds shade, brown edges and leaves still green. Among red
  // maples as many go orange and yellow as red.
  vec3 hue=c<1.5?mix(vec3(.76,.42,.13),vec3(.6,.21,.1),r):c<2.5?mix(vec3(.68,.42,.13),vec3(.57,.17,.095),smoothstep(.2,.8,r)):c<3.5?mix(vec3(.7,.48,.14),vec3(.6,.54,.18),gold)
    :c<4.5?mix(vec3(.44,.26,.115),vec3(.34,.2,.1),r):c<5.5?mix(vec3(.5,.15,.11),vec3(.36,.12,.14),r):c<6.5?vec3(.7,.45,.13):vec3(.5,.5,.18);
  hue=mix(hue,vec3(.3,.19,.095),(1.-s.x)*.45);
  float light=dot(leafy,vec3(.2126,.7152,.0722))*3.05*(1.+flush*.15);
  // Not all at once inside one crown: the outer, sunnier leaves first.
  vec3 turned=mix(leafy,hue*light,smoothstep(.18,.82,s.y+flush*.17));
  turned=mix(turned*mix(vec3(1.22,1.16,.72),vec3(1.),smoothstep(.2,.9,s.x)),turned,step(.05,uAutumn));
  if ((c==5. || c==6.) && uBloom>0.) turned=mix(turned,(c==6.?vec3(.78,.46,.56):vec3(.8,.8,.74))*(.72+.27*flush),uBloom*smoothstep(-.2,.5,flush+.3));
  return turned;
}
`,Ol=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`,Ul=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`,Hl=`
vec3 vegThrough=vec3(0.);
const vec3 vegFilter=vec3(1.34,1.16,.58);
float vegAo=1.;
float vegLeaf=0.;
// The share of the pixel that is bare twigs: round sticks lying every way, lit alike on every side of the crown.
float vegSticks=0.;
vec3 vegIrradiance=vec3(0.);
uniform vec3 uMinAmbient;
uniform float uNight;
void RE_Direct_Veg(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  float nl=dot(geometryNormal,directLight.direction);
  float lit=mix(saturate(nl),pow2(saturate((nl+.3)/1.3))*.86+.14*saturate(nl),vegLeaf);
  lit=mix(lit,.3+.12*nl,vegSticks);
  // The outer leaves transmit a low sun. Several layers inside the crown
  // absorb it. Keep the waxy grazing reflection broad and in the shadow test.
  float toward=saturate(dot(geometryViewDir,-directLight.direction));
  float thin=vegAo*vegAo;
  float back=thin*saturate(.5-.65*nl)*(.17+.83*pow3(toward));
  float rim=1.-abs(dot(geometryNormal,geometryViewDir));
  float sheen=.08*min(.2,vegThrough.g)*thin*lit*rim*rim;
  vec3 light=material.diffuseColor*(lit*(.1+.9*vegAo))+vegThrough*back;
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*(light+sheen);
}
void RE_IndirectDiffuse_Veg(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  // By day the crown's own sky (bent normals) adds to the probe's; by night that is a second sky the ground beside it has not got, and grass and
  // shrubs would glow in the dark: then the crown's own alone.
  // Under cloud there is nothing but sky, and a crown that takes it twice stands paler than its lawn. In photographs it is the darkest thing there.
  float twice=1.15;
#if NUM_DIR_LIGHTS > 0
  twice=mix(.76,1.15,smoothstep(.2,1.5,directionalLights[0].color.g));
#endif
  vec3 sky=max(mix((irradiance+vegIrradiance)*twice,vegIrradiance*1.05,uNight),uMinAmbient)*(.3+.7*vegAo);
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  // Normals in the light loop are in view space. Use world up even when the camera pitches.
  float up=dot(geometryNormal,viewMatrix[1].xyz);
  sky+=directionalLights[0].color*mix(.3,1.,vegLeaf)*(.03+.14*vegAo)*(.7+.3*up);
#endif
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*(.21*vegAo));
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`,Gl=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  // Cooler sheltered clusters and warmer growing tips, on the same scale in the atlas.
  vec3 leafy=texel*tint*mix(vec3(.77,.89,1.12),vec3(1.12,1.045,.89),ao)*(1.+patchy*vec3(.13,.045,-.065));
  // Summer leaves in full sun read darker and greyer than their scans, the green ones most: photographs of real streets show two
  // thirds of the scans' colour. Red and purple leaves and blossom keep theirs.
  float green=clamp((leafy.g-max(leafy.r,leafy.b))/max(leafy.g,.0001)*4.,0.,1.);
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,mix(.86,.6,green))*mix(vec3(.7,.69,.72),vec3(.69,.69,.74),green);
  return mix(texel*mix(vec3(1.),tint,.15)*vec3(.66,.63,.6),leafy,leaf);
}
`;function uf(){const e=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];return{uEye:{value:new K},uTime:{value:0},uWind:{value:new ne(.8,.45)},uSun:{value:new K(.5,.7,.4).normalize()},uMinAmbient:{value:new K(.16,.18,.2)},uAutumn:he.uAutumn,uLeaf:he.uLeaf,uBloom:he.uBloom,uCrop:he.uCrop,uMoss:he.uMoss,uNight:he.uNight,uHorizon:{value:new ne(520,640)},uFarLimit:{value:new ne(2500,3e3)},uSky:{value:e.map(t=>new K(...t))}}}const Wl={alphaToCoverage:!0},da=(e,t)=>{for(const[a,o]of Object.entries(t)){if(!e.includes(a))throw new Error(`vegetation shader: ${a} not found`);e=e.replace(a,()=>o)}return e},Ql=`
uniform float uTime;
uniform vec2 uWind;
vec3 vegSway(vec3 p,vec3 root,float seed,float flex,float height,float calm) {
  float h=p.y/height,t=uTime,phase=seed*6.283+dot(root.xz,vec2(.05,.041));
  float gust=.55+.45*sin(t*.37+dot(root.xz,vec2(.021,.017)));
  vec2 lean=uWind*(sin(t*1.05+phase)*.6+.4*sin(t*1.9+phase*1.7))*h*h*height*.011*gust;
  float f=flex*calm*.055*gust;
  vec3 q=p;
  q.xz+=lean*calm;
  q+=f*vec3(sin(t*3.3+phase+p.y*1.7+p.x*2.3),.6*sin(t*2.7+phase+p.z*2.9),sin(t*3.9+phase+p.x*2.1+p.z*1.3));
  return q;
}
`,ii=`mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));
`,Vl=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(vegD);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vSeason=vec4(vegSeason(iTint.w,uSize.x*iScale.y),iTint.w,fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453));
float vegFraction=vegKeep(vegD);
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
// The far ridges retain their full width while sinking into the painted rows.
if (iScale.w<0. && uDetail.w==1.) vegG=vegF.x;
// Bare, a plant keeps half of its cards, for their twigs, each reaching back to its limb (atlas.js bakes the same).
if (vegLeafy>0. && vSeason.x<1.) vegG*=smoothstep(0.,1.,(${Bl}+.5*vSeason.x-vSeason.w)/.15);
if (vegLeafy>0. && uSize.y>5.) vegG=mix(vegBareGrown(vegG),vegG,vSeason.x);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
// Crop roots have w=1. Tree pruning uses positive variants too,
// so identify trellises by their two atlas layers.
if (vegData.x==${me.crop_vineyard}. || vegData.x==${me.cropMass_vineyard}.) {
  if (iScale.w>0.) transformed.x=vegRoot.x+(transformed.x-vegRoot.x)*iScale.w;
}
if (vegCalm>0.) transformed=vegSway(transformed,iPlace.xyz,fract(iTint.w),vegData.z/255.,uSize.x,vegCalm);
transformed*=iScale.xyz;
vec3 vegCropTint=vec3(1.);
if (iScale.w<0.) {
  // Up in spring, tan when ripe, stubble after the harvest, nothing until the next is sown.
  float growth=uCrop.x;
  float vigor=(iScale.w+2.)*growth;
  transformed.y*=mix(.075*uCrop.z,1.,growth)*(1.+.23*vigor);
  if (uDetail.w==1.) transformed.y=mix(-.09,transformed.y,vegF.y);
  // Same dry-to-green ramp as the ground, about its midtone. A unit
  // of vigor shifts the ground condition by 70/255 before the 1.1 gain.
  vec3 shift=vec3(.48,.22,.02)*(70./255.*1.1*vigor);
  vegCropTint=1.-shift/vec3(1.,1.01,.99);
  // (Told to the pixel by a class below nought: how far the leaf has gone to straw.)
  vSeason.z=-max(uCrop.y,uCrop.z);
}
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);
`,ql=`#include <project_vertex>
if (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`;function Pn({textures:e,uniforms:t,size:a,range:o,detail:s=new ye,wind:r=!0,gain:n=[1,1,1],prepass:i=!1,spread:l=0,field:c=!1}){const f=new pt({side:c?Kn:Ve,color:16777215,depthWrite:!i,...c?{alphaTest:.5}:Wl});f.name="vegetation-foliage";const d={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:o},uSize:{value:a},uDetail:{value:s},uAnimate:{value:r?1:0},uSpread:{value:l},uGain:{value:new K(...n)}};return f.userData.uniforms=d,f.onBeforeCompile=h=>{Object.assign(h.uniforms,t,d),h.vertexShader=da(h.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Hs}${Pl}${zl}${Ql}${Ul}${_o}
attribute vec4 vegData;
uniform vec3 uSun;
uniform float uAnimate;
uniform vec3 uCrop;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${c?"varying float vFieldVisibility;":""}`,"#include <beginnormal_vertex>":`${ii}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,"#include <begin_vertex>":`${Vl}
vLeaf=vec4(iTint.rgb*vegCropTint,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegFraction)/(1.-uDetail.w):uDetail.w);
vIrradiance=vegSky(objectNormal);
${c?`// Height alone cannot hide a horizontal canopy seen from above.
float rowDistance=length(uEye-transformed)/vegStretch(iScale.y);
vFieldVisibility=1.-smoothstep(.68*uRange.z,.91*uRange.w,rowDistance);`:""}`,"#include <project_vertex>":ql,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(uSpread>0.?.35+(vegData.w>0.?uSpread*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`}),h.fragmentShader=da(h.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform vec3 uGain;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${c?"varying float vFieldVisibility;":""}
${Ol}${Gl}${_o}${Ll}${Nl}${Fl}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${Hl}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
vec4 vegTexel=texture(uAlbedo,vegUv);
vec4 vegSurface=texture(uSurface,vegUv);
float vegA=vegCover(vegTexel.a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
float vegFeet=vegFoot(vLeafUv.xy);
vec2 vegOn=vLeaf.a>.5?vegShed(vegA,vegSurface.a,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;
${c?`// Fade coverage into the actual ground material without blending or another pass.
float rowNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
if (vFieldVisibility<=rowNoise) discard;`:""}
float vegTwig=vegOn.y/(vegOn.x+vegOn.y+1e-4);
vegLeaf=vLeaf.a*(1.-vegTwig);
vegAo=vTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vLeaf.a,vegAo,vTone.y)*mix(vec3(1.),uGain,vLeaf.a*vTone.z);
if (vLeaf.a>.5) diffuseColor.rgb=mix(vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vTone.y,vegAo),vegTwigTone(vSeason.z)*(.9+.2*vSeason.w),vegTwig);
else if (vSeason.z>=1.) diffuseColor.rgb=vegMossy(diffuseColor.rgb);
vegAo=vegBareAo(vegAo,vegTwig);
if (vSeason.z<0.) diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(2.5,2.05,1.4),-vSeason.z);
vegSticks=vegTwig*vLeaf.a;
${c?"diffuseColor.rgb*=mix(vec3(.69,.55,.55),vec3(.86,.76,.75),vFieldVisibility);":""}
vegThrough=diffuseColor.rgb*vegFilter*(vegLeaf*vegSurface.b);
#ifdef SEASON_LIVE
// Snow anywhere in sight (season-shade.js): the same for every pixel, so most of the year all of it is passed by.
if (rectAreaLights[6].color.x>=.5) {
  // Snow lies on what faces up (vegSnowHold: how much of it a crown keeps).
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch on the pixel (see SHED).
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegUp=(vec4(normalize(vNormal),0.)*viewMatrix).y;
    float vegSnow=snowCover(vegLie*vegSnowHold(vSeason.z,vegLeaf),snowField(vegAt.xz+vegAt.y*.37,vegPx),vegUp,.18);
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegUp);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`
// Keep the painted tilt fixed in the world as the view turns. Let the
// bent crown normal take over as the model thins into its atlas.
vec2 vegTilt=(vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.39-.17*vTone.z,vegLeaf);
vec3 normal=normalize(normalize(vNormal)+viewMatrix[0].xyz*vegTilt.x+viewMatrix[1].xyz*vegTilt.y);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},f.customProgramCacheKey=()=>"vegetation-foliage-17"+(c?"-field":""),f}function pf({textures:e,uniforms:t,size:a,range:o,detail:s=new ye,wind:r=!0}){const n=new Qr({side:Ve,colorWrite:!1,alphaToCoverage:!0,polygonOffset:!0,polygonOffsetFactor:.5,polygonOffsetUnits:2});n.name="vegetation-prepass";const i={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:o},uSize:{value:a},uDetail:{value:s},uAnimate:{value:r?1:0}};return n.onBeforeCompile=l=>{Object.assign(l.uniforms,t,i),l.vertexShader=da(l.vertexShader,{"#include <common>":`#include <common>
${Hs}${Pl}${zl}${Ql}${_o}
attribute vec4 vegData;
uniform float uAnimate;
uniform vec3 uCrop;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,"#include <begin_vertex>":ii+Vl+"vLeafy=vegData.w/255.;","#include <project_vertex>":ql}),l.fragmentShader=da(l.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform float uLeaf;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${Ol}${Ll}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
diffuseColor.a=vegA;
// At full leaf every species keeps every card. This branch is uniform,
// so the texture gradients stay valid during shedding.
if (uLeaf<1.) {
  float vegTwigs=texture(uSurface,vegUv).a,vegFeet=vegFoot(vLeafUv.xy);
  vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
  diffuseColor.a=max(vegOn.x,vegOn.y);
}
if (diffuseColor.a<=0.) discard;`})},n.customProgramCacheKey=()=>"vegetation-prepass-10",n}function vf({textures:e,uniforms:t}){const a=new ul({side:Ve});return a.name="vegetation-depth",a.onBeforeCompile=o=>{Object.assign(o.uniforms,t,{uAlbedo:{value:e.albedo}}),o.vertexShader=da(o.vertexShader,{"#include <common>":`#include <common>
${Hs}
attribute vec4 vegData;
uniform vec3 uEye;
varying vec3 vLeafUv;`,"#include <begin_vertex>":`${ii}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),o.fragmentShader=da(o.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;`,"#include <map_fragment>":"if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;"})},a.customProgramCacheKey=()=>"vegetation-depth-2",a}const mr=8,Nt=[0,.35,.75,1.25],It=128,gf=e=>Math.hypot(e.height*.5,e.radius),mf=`
precision highp float;
in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;in vec4 vegRoot;in float vegRank;
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform vec4 uView;uniform vec2 uThin;
uniform float uBare;
${kl}out vec3 vUvw;out vec3 vN;out vec2 vTone;out float vDepth;
void main() {
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  // The model as it stands where the impostor takes over (glsl.js vegGrown at that distance): the two then share one outline.
  float k=uThin.x*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (vegData.w>127.5 && vegRoot.w>=.9) s*=pow(uThin.x,-uThin.y);
  // Bare, the same cards are let go as in the near tier (materials.js STAND).
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s*=smoothstep(0.,1.,(${Bl}-fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453))/.15);
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s=vegBareGrown(s);
  vec3 p=vegRoot.w>.5?mix(vegRoot.xyz,position,s):position;
  vDepth=dot(p-vec3(0.,uView.w,0.),uView.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,xf=`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform sampler2DArray uSurface;uniform float uMode;uniform float uSpan;
in vec3 vUvw;in vec3 vN;in vec2 vTone;in float vDepth;
${Rl}vec2 octahedral(vec3 n) {
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 q=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);
  return q*.5+.5;
}
out vec4 colour;
void main() {
  vec4 t=texture(uAlbedo,vec3(vUvw.xy,floor(vUvw.z+.5)));
  // Bare: of a leaf card only its twigs, wood whole. Twigs are far thinner than a texel here, so each card hides its share of what is behind
  // it (glsl.js SHED has the same share) and the cards multiply, in any order (the blending below): nothing is cut.
  if (uMode>1.5) {
    colour=vec4(vTone.y>.5?vegTwigCover(texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5))).a,vegFoot(vUvw.xy)):1.);
    return;
  }
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)) discard;
  colour=uMode<.5?vec4(sqrt(t.rgb),1.):vec4(octahedral(normalize(vN)),clamp(.5+.5*vDepth/uSpan,0.,1.),vTone.x);
}`,bf="in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",wf=`
precision highp float;
uniform sampler2D uSource;uniform sampler2D uCover;uniform vec4 uMean;
in vec2 vUv;out vec4 colour;
void main() {
  vec2 px=.5/vec2(textureSize(uSource,0));
  vec4 sum=vec4(0.);float w=0.;
  for (int k=0;k<4;k++) {
    vec2 q=vUv+px*vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.);
    float a=texture(uCover,q).a;
    sum+=texture(uSource,q)*a;w+=a;
  }
  colour=w>0.?sum/w:uMean;
  // Normals off the leaves are those of the leaves nearest, so filtering at an edge never brings in a sky-facing normal.
  if (w==0. && uMean.a>.5) {
    vec4 near=vec4(0.);float n=0.;
    for (int k=0;k<16;k++) {
      vec2 q=vUv+px*2.*vec2(cos(float(k)*.3927),sin(float(k)*.3927))*(1.+float(k&3));
      float a=texture(uCover,q).a;
      near+=texture(uSource,q)*a;n+=a;
    }
    if (n>0.) colour=near/n;
    // ...but not their depth: off the leaves the impostor's parallax read must not move (impostor.js vegRead), or it finds the
    // edge leaves again outside the crown, a ragged second outline.
    colour.z=.5;
  }
  // Colour is kept premultiplied by its cover, so filtering never brings in what lies outside the leaves.
  if (uMean.a<.5) colour=vec4(sum.rgb*.25,w*.25);
  if (uMean.a<-.5) colour=vec4(w*.25);
}`;function yf(e,t,a){const o=mr*It,s=Nt.length*It,r=t.length,n=()=>{const D=new wi(o,s,r,{depthBuffer:!1,generateMipmaps:!0,minFilter:Xo,magFilter:Ge});return D.texture.anisotropy=1,D},i=n(),l=n(),c=new wi(o,s,r,{depthBuffer:!1,format:Cs,generateMipmaps:!0,minFilter:Xo,magFilter:Ge}),f=()=>new Oe(o*2,s*2,{minFilter:Ge,magFilter:Ge}),d=f(),h=f(),u=new Tn({glslVersion:Tr,vertexShader:mf,fragmentShader:xf,side:Ve,uniforms:{uAlbedo:{value:a.albedo},uSurface:{value:a.surface},uMode:{value:0},uView:{value:new ye},uSpan:{value:1},uThin:{value:new ne(1,0)},uBare:{value:0}},blendSrc:ac,blendDst:tc}),p=new Tn({glslVersion:Tr,vertexShader:bf,fragmentShader:wf,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new ye}}}),v=new po,g=new Je(t[0].geometry,u),x=new Zo;g.frustumCulled=!1,v.add(g);const m=new po,b=new Je(new Va(2,2),p),y=new Zo(-1,1,1,-1,0,1);b.frustumCulled=!1,m.add(b);const M={target:e.getRenderTarget(),clear:e.getClearColor(new ot).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping};return e.shadowMap.autoUpdate=!1,e.toneMapping=Xn,e.autoClear=!1,t.forEach((D,w)=>{g.geometry=D.geometry,u.uniforms.uThin.value.set(D.keep??1,D.grow??0);const S=(T,B)=>{u.uniforms.uMode.value=T,B.scissorTest=!1,B.viewport.set(0,0,o*2,s*2),e.setRenderTarget(B),e.setClearColor(0,0),e.clear(),Nt.forEach((k,P)=>{for(let O=0;O<mr;O++){const R=O/mr*Math.PI*2,L=D.radius,N=Math.cos(k)*D.height*.5+Math.sin(k)*L,te=D.height+D.radius*2;x.left=-L,x.right=L,x.top=N,x.bottom=-N,x.near=.1,x.far=te*3,x.updateProjectionMatrix(),x.position.set(Math.cos(R)*Math.cos(k)*te,D.height*.5+Math.sin(k)*te,Math.sin(R)*Math.cos(k)*te),x.lookAt(0,D.height*.5,0),u.uniforms.uView.value.set(Math.cos(R)*Math.cos(k),Math.sin(k),Math.sin(R)*Math.cos(k),D.height*.5),u.uniforms.uSpan.value=gf(D),B.viewport.set(O*It*2,P*It*2,It*2,It*2),B.scissor.set(O*It*2,P*It*2,It*2,It*2),B.scissorTest=!0,e.setRenderTarget(B),e.render(v,x)}})};S(0,d),S(1,h);const C=D.mean??[.4,.5,.28],A=(T,B,k,P)=>{p.uniforms.uSource.value=T.texture,p.uniforms.uCover.value=B.texture,p.uniforms.uMean.value.set(...P),e.setRenderTarget(k,w),e.render(m,y)};A(d,d,i,[...C,0]),A(h,d,l,[.5,.5,.5,.7]),Object.assign(u,{blending:Zn,transparent:!0,depthTest:!1,depthWrite:!1}),u.uniforms.uBare.value=1,S(2,h),Object.assign(u,{blending:oc,transparent:!1,depthTest:!0,depthWrite:!0}),u.uniforms.uBare.value=0,A(h,h,c,[0,0,0,-1])}),e.setRenderTarget(M.target),e.setClearColor(M.clear,M.alpha),e.autoClear=M.auto,e.shadowMap.autoUpdate=M.shadows,e.toneMapping=M.tone,d.dispose(),h.dispose(),u.dispose(),p.dispose(),b.geometry.dispose(),{albedo:i.texture,normal:l.texture,bare:c.texture,targets:[i,l,c],index:Object.fromEntries(t.map((D,w)=>[D.name,w])),forms:t.map((D,w)=>new ye(D.height,D.radius,D.reference,w)),gain:t.map(D=>new K(...D.gain??[1,1,1])),dispose(){i.dispose(),l.dispose(),c.dispose()}}}const ra=mr.toFixed(1),xr=Nt.length.toFixed(1),li=(Nt.length-1).toFixed(1),Af=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
// The shadow of an oval crown narrows as the light swings along it.
float vegAzimuth=atan(vegTo.z,vegTo.x)+iPlace.w;
vec2 vegAlong=vec2(cos(vegAzimuth),sin(vegAzimuth));
float vegWide=vegForm.y*length(vegAlong.yx*iScale.xz);
float vegDeep=vegForm.y*length(vegAlong*iScale.xz);
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegDeep;
float vegStep=fract(vegAzimuth/6.2831853)*${ra};
float vegRow=0.;
${Nt.slice(1).map((e,t)=>`vegRow+=clamp((vegEl-${Nt[t].toFixed(4)})/${(e-Nt[t]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`,Mf=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${ra}),min(floor(row+.5),${li}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${ra},${xr}),floor(vLayer+.5));
}
`,Yl=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
float vegRetained(vec2 quad,float code,float leaf) {
  if (leaf>=.999) return 1.;
  float n=vegBlots(quad*1.7,fract(code)+.5);
  return smoothstep(n-.08,n+.08,leaf*1.16-.08);
}
`,Sf=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${ra})/${ra}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${li});
  return ${Nt.map((e,t)=>`r<${t}.5?${e.toFixed(4)}:`).join("")}${Nt.at(-1).toFixed(4)};
}
// -> (u0,v0) where the ray crosses the frame's middle plane, (du,dv) per unit of stored depth, in frame units 0..1.
vec4 vegFrame(vec3 q,vec3 ray,float az,float row,vec4 form) {
  float el=vegRowAngle(row);
  vec3 d=vegFrameDir(az,el),x=normalize(vec3(d.z,0.,-d.x)),y=cross(d,x);
  float r=form.y,h=cos(el)*form.x*.5+sin(el)*r,span=length(vec2(form.x*.5,r)),along=dot(ray,d);
  along=along<0.?min(along,-.05):max(along,.05);
  vec3 p=q-ray*dot(q,d)/along;
  return vec4(.5+.5*dot(p,x)/r,.5+.5*dot(p,y)/h,.5*span*dot(ray,x)/along/r,.5*span*dot(ray,y)/along/h);
}
`;function Df(){const e=new vo(new Uint8Array([255,255,255,255]),1,1);return e.needsUpdate=!0,e}function Gi({atlas:e,uniforms:t,range:a,far:o=!1}){const s=new pt({side:Ve,color:16777215,...Wl}),r=e.forms.length;s.name="vegetation-impostor";const n={uAtlas:{value:e.albedo},uAtlasNormal:{value:e.normal},uAtlasBare:{value:e.bare},uRange:{value:a},uForm:{value:e.forms},uGain:{value:e.gain},uIn:{value:e.fades}};return o&&Object.assign(n,{uShown:{value:Df()},uShownAt:{value:new ne},uShownSpan:{value:1}}),s.userData.uniforms=n,s.onBeforeCompile=i=>{Object.assign(i.uniforms,t,n),i.vertexShader=da(i.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Hs}
attribute float iForm;
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uHorizon;
uniform vec2 uFarLimit;
uniform vec3 uSun;
${o?`uniform sampler2D uShown;
uniform vec2 uShownAt;
uniform float uShownSpan;`:""}
uniform vec4 uForm[${r}];
uniform vec4 uIn[${r}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec3 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${_o}
${Sf}
${Dc}`,"#include <fog_vertex>":`#include <fog_vertex>
${Sc}`,"#include <beginnormal_vertex>":"vec3 objectNormal=vec3(0.,1.,0.);","#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
float vegAway=distance(uEye.xz,iPlace.xz);
vec4 vegIn=uIn[int(iForm+.5)];
${o?`float vegHere=smoothstep(uHorizon.x,uHorizon.y,vegAway);
if (vegHere<1.) {
  // A tile that is late has no trees of its own yet.
  vec2 vegTile=(iPlace.xz-uShownAt)/uShownSpan;
  if (all(greaterThan(vegTile,vec2(0.))) && all(lessThan(vegTile,vec2(1.))) && textureLod(uShown,vegTile,0.).r<.5) vegHere=1.;
}
vFade=vec3(vegHere,1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);`:`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(vegIn.x,vegIn.y,vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
// All four corners agree. Skip the four parallax projections entirely
// for trees hidden by the full model or on the wrong side of the ring.
if (vFade.x<=0. || vFade.y<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
// A stand can straddle the frustum. Test the card's circumsphere
// against the four side planes before calculating the atlas rays.
vec4 vegCentre=projectionMatrix*(viewMatrix*vec4(vegMid,1.));
float vegRadius=length(vec2(vegForm.x*.5*iScale.y,1.5*vegForm.y*max(iScale.x,iScale.z)));
vec2 vegPad=vec2(abs(projectionMatrix[0][0])+1.,abs(projectionMatrix[1][1])+1.)*vegRadius;
if (any(greaterThan(abs(vegCentre.xy),vegCentre.ww+vegPad))) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegTo=uEye-vegMid;
// The viewer as the tree's own frame sees it.
float vegC=cos(iPlace.w),vegS=sin(iPlace.w);
vec3 vegOwn=vec3(vegC*vegTo.x-vegS*vegTo.z,vegTo.y,vegS*vegTo.x+vegC*vegTo.z)/max(iScale.xyz,vec3(.01));
vec3 vegRay=normalize(vegOwn);
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegRay.y,length(vegRay.xz)),0.,1.45);
float vegWide=vegForm.y*max(iScale.x,iScale.z)*1.04;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${ra};
float vegRow=0.;
${Nt.slice(1).map((l,c)=>`vegRow+=clamp((vegEl-${Nt[c].toFixed(4)})/${(l-Nt[c]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 vegCorner=vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
vec3 transformed=vegMid+vegCorner;
vec3 vegQ=vec3(vegC*vegCorner.x-vegS*vegCorner.z,vegCorner.y,vegS*vegCorner.x+vegC*vegCorner.z)/max(iScale.xyz,vec3(.01));
vA=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z,vegForm);
vB=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z,vegForm);
vC=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z+1.,vegForm);
vD=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z+1.,vegForm);
vTintSeed=iTint;
vTurn=vec2(vegC,vegS);
vCover=vegIn.z;
vSeason=vec3(vegSeason(iTint.w,${ni}.0*vegForm.x*iScale.y/vegForm.z),iTint.w);
vPrune=vec3(transformed.y-iPlace.y,${o?"0.":"iScale.w*step(vegEl,.8)"},max(.35,vegForm.x*iScale.y*.03)/vegWide);`,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(vegWide+.35);
#endif`}),i.fragmentShader=da(i.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasNormal;
uniform sampler2DArray uAtlasBare;
uniform vec3 uGain[${r}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec3 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${Ul}${Yl}${Gl}${_o}${Nl}${Fl}${Il}
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${ra}),min(floor(row+.5),${li}));
  return vec3((cell+clamp(uv,.004,.996))/vec2(${ra},${xr}),floor(vLayer+.5));
}
vec4 vegNormal;
float vegBare;
// One frame: its depth where the ray crosses its middle, then its colour where the ray meets that depth. Off the frame it is empty.
vec4 vegRead(vec4 f,float az,float row,vec2 dx,vec2 dy,float w) {
  if (w<=0.) return vec4(0.);
  vec4 n=textureGrad(uAtlasNormal,vegCellAt(f.xy,az,row),dx,dy);
  vec2 uv=f.xy+f.zw*(n.z*2.-1.);
  vec4 c=textureGrad(uAtlas,vegCellAt(uv,az,row),dx,dy);
  c.rgb/=max(c.a,.004);
  c.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vegNormal+=n*w*c.a;
  // The tree bare, where the season has taken leaves.
  #ifndef SEASON_LEAN
  if (vSeason.x<.999) vegBare+=w*textureGrad(uAtlasBare,vegCellAt(uv,az,row),dx,dy).r*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  #endif
  return c;
}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${Hl}`,"#include <fog_pars_fragment>":Cc,"#include <map_fragment>":`
vec2 vegDx=dFdx(vA.xy),vegDy=dFdy(vA.xy);
float vegTexels=sqrt(dot(vegDx,vegDx)+dot(vegDy,vegDy))*${It.toFixed(1)};
vegDx/=vec2(${ra},${xr});
vegDy/=vec2(${ra},${xr});
// Over a walk the low leaves are pruned (glsl.js); the trunk stands. With the fade, known before any texel is read: what neither keeps costs nothing more.
float vegKeep=1.;
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) vegKeep=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vTintSeed.w)-.5)*.8);
if (vFade.x<1. || vFade.y<1.) vegKeep*=vegMelt(vFade.xy,vegBlots(vQuad,vTintSeed.w));
if (vegKeep<=.12) discard;
#ifdef VEG_EARLY
// (lod.setImpostorEarly) Where the nearest frame is empty even at its mip-4 cover (16 texels square), the pixel is left before the eight
// reads below: two thirds of impostor fragments are discarded, most of them in such gaps.
{
  bool vegR=vFrames.y>=.5,vegU=vFrames.w>=.5;
  vec4 vegF=vegR?(vegU?vD:vB):(vegU?vC:vA);
  if (textureLod(uAtlas,vegCellAt(vegF.xy,vFrames.x+(vegR?1.:0.),vFrames.z+(vegU?1.:0.)),4.).a<.02) discard;
}
#endif
vec4 vw=vec4((1.-vFrames.y)*(1.-vFrames.w),vFrames.y*(1.-vFrames.w),(1.-vFrames.y)*vFrames.w,vFrames.y*vFrames.w);
// The faintest of the four frames is let go: three at most, and the weights still change smoothly. A tree whose frame is under
// about 35 pixels lets the third go too (two frames, four reads), from about 50 pixels gradually: no switch, nothing to see.
float vegSmall=smoothstep(3.6,5.2,vegTexels);
float vegFourth=min(min(vw.x,vw.y),min(vw.z,vw.w)),vegThird=0.;
if (vegSmall>0.) {
  float hi=max(max(vw.x,vw.y),max(vw.z,vw.w)),second=max(min(max(vw.x,vw.y),max(vw.z,vw.w)),max(min(vw.x,vw.y),min(vw.z,vw.w)));
  vegThird=vw.x+vw.y+vw.z+vw.w-vegFourth-hi-second;
}
vw=max(vw-mix(vegFourth,vegThird,vegSmall),0.);
vw/=max(vw.x+vw.y+vw.z+vw.w,1e-4);
vegNormal=vec4(0.);
vegBare=0.;
vec4 ta=vegRead(vA,vFrames.x,vFrames.z,vegDx,vegDy,vw.x),tb=vegRead(vB,vFrames.x+1.,vFrames.z,vegDx,vegDy,vw.y);
vec4 tc=vegRead(vC,vFrames.x,vFrames.z+1.,vegDx,vegDy,vw.z),td=vegRead(vD,vFrames.x+1.,vFrames.z+1.,vegDx,vegDy,vw.w);
vw*=vec4(ta.a,tb.a,tc.a,td.a);
float vegLeafCover=vw.x+vw.y+vw.z+vw.w,vegKept=1.;
#ifndef SEASON_LEAN
vegKept=vegRetained(vQuad,vSeason.z,vSeason.x);
#endif
float vegTwigs=vegBare*(1.-vegKept);
#ifndef SEASON_LEAN
// The atlas knows how many twigs there are, not each. Half cover against a bright sky comes out all but white and full cover dark, so a grove
// stood as flat patches of the two. So twigs are drawn: a grain of streaks rising out of the bole, fixed to the tree, one to three pixels fine at
// every distance (two octaves, the one going over into the other), cut where it gives the share of twigs.
// Half the cover stays an even haze: the twigs too fine to draw.
if (vegTwigs>.02 && vegTexels>.7) {
  float vegLift=vQuad.y+.3,vegOctave=-log2(max(vegTexels*${(1.4/It).toFixed(5)}/vegLift,1e-4)),vegWhole=floor(vegOctave);
  vec2 vegStem=vec2((vQuad.x-.5)/vegLift,vQuad.y*.45)*exp2(vegWhole)/7.;
  float vegGrain=mix(vegBlots(vegStem,fract(vSeason.z)),vegBlots(vegStem*2.,fract(vSeason.z*7.)),vegOctave-vegWhole);
  // Where the model hands over it is as smooth as the model.
  float vegSharp=smoothstep(.7,1.8,vegTexels);
  vegTwigs=mix(vegTwigs,clamp((vegGrain-mix(.85,.25,min(vegTwigs*1.1,1.)))*1.2+.5,0.,1.)*smoothstep(.02,.1,vegTwigs),.5*vegSharp);
}
#endif
float vegAlpha=vegLeafCover*vegKept*vCover;
// The outline is coverage: cut where a texel is larger than a pixel, the share of each pixel it covers where it is smaller, as the
// leaves of the model it was baked from are drawn.
diffuseColor.a=mix(clamp((vegAlpha-.46)/max(fwidth(vegAlpha),.18)+.5,0.,1.),clamp((vegAlpha-.18)*1.5,0.,1.),smoothstep(.45,1.1,vegTexels));
#ifndef SEASON_LEAN
// A bare crown is a haze of twigs, each far thinner than a texel: its cover is the share of the sky they hide, not an outline.
diffuseColor.a=max(diffuseColor.a,vegTwigShown(clamp(vegTwigs*vCover,0.,1.)));
#endif
diffuseColor.a*=vegKeep;
if (diffuseColor.a<=.12) discard;
// Normalise by the samples before shedding. Dividing by the remaining
// coverage would brighten a thinning crown and rotate its snow normals.
vw/=max(vegLeafCover,1e-4);
vec3 vegTexel=ta.rgb*ta.rgb*vw.x+tb.rgb*tb.rgb*vw.y+tc.rgb*tc.rgb*vw.z+td.rgb*td.rgb*vw.w;
vec4 vegN=vegNormal/max(vegLeafCover,1e-4);
// Bark is lit and coloured as the model's wood is: its texels are not green.
float vegGreen=smoothstep(-.004,.02,vegTexel.g-vegTexel.r);
vegLeaf=vegGreen;
vegAo=vegN.a;
diffuseColor.rgb=vegColour(vegTexel,vTintSeed.rgb,vegGreen,vegAo,0.)*mix(vec3(1.),uGain[int(vLayer+.5)],vegGreen);
// In full leaf, not turning and nothing in flower (summer) every step below gives the colour back as it is: passed by, its noise not worked;
// the summer build (SEASON_LEAN, season-variants.js 'leaf') leaves it out.
#ifndef SEASON_LEAN
if (vSeason.z>=1. && (vSeason.y>0. || vSeason.x<.999 || uBloom>0.)) {
  // Leaves turn; bark does not.
  float vegPatch=(vegBlots(vQuad*1.5,fract(vSeason.z))-.5)*(1.-smoothstep(1.8,5.,vegTexels));
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vegPatch,vegAo),vegGreen);
  float vegTwig=vegTwigs/(vegLeafCover*vegKept+vegTwigs+1e-4);
  // The trunk that stood clear below the leaves keeps its bark.
  diffuseColor.rgb=mix(vegMossy(diffuseColor.rgb),diffuseColor.rgb,vegGreen);
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTwigTone(vSeason.z),vegTwig*(1.-(1.-vegGreen)*smoothstep(.5,.95,vegLeafCover)));
  vegAo=vegBareAo(vegAo,vegTwig);
  vegSticks=vegTwig;
  vegLeaf*=1.-vegTwig;
}
#endif
vegThrough=diffuseColor.rgb*vegFilter*(.75*vegLeaf);
vec2 vegOct=vegN.xy*2.-1.;
vec3 vegObject=vec3(vegOct.x,1.-abs(vegOct.x)-abs(vegOct.y),vegOct.y);
if (vegObject.y<0.) vegObject.xz=(1.-abs(vegObject.zx))*vec2(vegObject.x>=0.?1.:-1.,vegObject.z>=0.?1.:-1.);
vegObject.xz=vec2(vTurn.x*vegObject.x+vTurn.y*vegObject.z,-vTurn.y*vegObject.x+vTurn.x*vegObject.z);
vegObject=normalize(vegObject);
vegIrradiance=vegSky(vegObject);
#ifdef SEASON_LIVE
if (rectAreaLights[6].color.x>=.5) {
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch: with one inside it every pixel pays for the snow.
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegSnow=snowCover(vegLie*vegSnowHold(vSeason.z,vegLeaf),snowField(vegAt.xz+vegAt.y*.37,vegPx),vegObject.y,.18);
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegObject.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`vec3 normal=normalize((viewMatrix*vec4(vegObject,0.)).xyz);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},s.customProgramCacheKey=()=>`vegetation-impostor-24-${r}-${o}`,s.defines={...s.defines},Sl(s,"leaf")}function Cf({atlas:e,uniforms:t}){const a=new ul({side:Ve}),o=e.forms.length;return a.name="vegetation-impostor-shadow",a.onBeforeCompile=s=>{Object.assign(s.uniforms,t,{uAtlas:{value:e.albedo},uAtlasBare:{value:e.bare},uForm:{value:e.forms}}),s.vertexShader=da(s.vertexShader,{"#include <common>":`#include <common>
${Hs}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${o}];
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${_o}`,"#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
vLeafOn=vec2(vegSeason(iTint.w,${ni}.0*vegForm.x*iScale.y/vegForm.z).x,iTint.w);
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${Af}
// The nearest azimuth is constant across the entire card.
vFrames.x=floor(vFrames.x+vFrames.y+.5);
vPrune=vec3(transformed.y-iPlace.y,iScale.w*step(vegEl,.8),max(.35,vegForm.x*iScale.y*.03)/vegWide);`}),s.fragmentShader=da(s.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${Yl}
${Mf}`,"#include <map_fragment>":`
float vegAz=vFrames.x;
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
float vegCast=mix(texture(uAtlas,vegP).a,texture(uAtlas,vegQ).a,vFrames.w);
// A bare tree throws the thin shadow of its wood.
#ifndef SEASON_LEAN
if (vLeafOn.x<.999) {
  float retained=vegRetained(vQuad,vLeafOn.y,vLeafOn.x);
  float bare=mix(texture(uAtlasBare,vegP).r,texture(uAtlasBare,vegQ).r,vFrames.w);
  vegCast=max(bare*(1.-retained),vegCast*retained);
}
#endif
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) vegCast*=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vLeafOn.y)-.5)*.8);
#ifndef SEASON_LEAN
// The shade of twigs is a haze: speckled, fixed to the tree, and smoothed by the shadow's own filter.
if (vLeafOn.x<.999) {if (vegCast<=.1+.75*vegBlot(floor(vQuad*vec2(72.,88.))+floor(vLeafOn.y*97.))) discard;}
else
#endif
if (vegCast<.4) discard;`})},a.customProgramCacheKey=()=>`vegetation-impostor-shadow-4-${o}`,Sl(a,"leaf")}const qr={maple:{far:[1,1.127,1.089,1.228],impostor:[1.487,1.072,1.026,1.129],grow:.384},oak:{far:[1,1.054,1.001,1.018],impostor:[1.252,.957,.917,.916],grow:.559},elm:{far:[1,1.216,1.142,1.264],impostor:[1.127,1.087,1.023,1.094],grow:.508},linden:{far:[1,.908,.905,.889],impostor:[1.468,.81,.8,.769],grow:.484},birch:{far:[1,1.11,1.072,1.151],impostor:[1.485,.958,.923,.968],grow:.45},cottonwood:{far:[1,.911,.917,.923],impostor:[1.279,.849,.855,.83],grow:.437},ornamental:{far:[1,1.016,1.007,1.045],impostor:[1.455,.884,.858,.863],grow:.509},liveoak:{far:[1,1.122,1.072,1.208],impostor:[1.6,.989,.937,1.023],grow:.495},eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,.961],grow:.406},mesquite:{far:[1,1.167,1.172,1.212],impostor:[1.6,1.043,1.047,1.072],grow:.355},spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,.935,.954,.967],grow:.121},pine:{far:[1,1.028,1.141,1.121],impostor:[1.586,.92,.964,.929],grow:.509},tallpine:{far:[1,1.078,1.1,1.077],impostor:[1.6,.805,.931,.903],grow:.421},fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,.98,1.008,1.014],grow:.177},fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.56,1.049,1.09,1.07]},featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.454,.903,.968,.793]},saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,.5,.5,.5]},boxwood:{far:[1,1.239,1.243,1.253],grow:.16},shrub:{far:[1,1.308,1.301,1.341],grow:.318},juniper:{far:[1,1.537,1.541,1.557],grow:.16},hedge:{far:[1,1.218,1.205,1.211],grow:.244},bunchgrass:{far:[1,1.203,1.185,1.175],grow:.089},flowers:{far:[1,1.189,1.175,1.246],grow:.257},fern:{far:[1,1.142,1.14,1.105],grow:.23},sapling:{far:[1,1.173,1.206,1.202],grow:.397},thicket:{far:[1,1.035,1.031,1.038],grow:.341},whips:{far:[1,.964,.972,.975],grow:.512},bramble:{far:[1,1.128,1.124,1.123],grow:.212},thornbrush:{far:[1,1.122,1.116,1.126],grow:.453},agave:{far:[1,1.337,1.343,1.317],grow:.159},creosote:{far:[1,1.183,1.215,1.235],grow:.352},barrel:{far:[1.187,.979,.976,.971]},rock:{far:[1.123,.81,.811,.765]},yucca:{far:[1,1.539,1.743,1.711],grow:.366},mulch:{far:[1.047,1.053,1.036,1.013]},skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.498,.732,.889,.831]},royalpalm:{far:[1,.956,.993,.931],impostor:[1.285,.92,.964,.863]},coconutpalm:{far:[1,.984,1.007,.957],impostor:[1.6,.924,.961,.844]},datepalm:{far:[1,.981,1.059,1.03],impostor:[1.6,1.068,1.119,1.089]}},Jr=(e,t)=>qr[e]?.[t]?.[0]??1,Wi=e=>qr[e]?.grow??(/palm|skyduster|saguaro/.test(e)?0:/spruce|fir|cypress/.test(e)?.25:.42),Tf=e=>qr[e]?.impostor?.[0]??1,Rr=(e,t)=>qr[e]?.[t]?.slice(1)??[1,1,1],_r=[.94,.7,.46,.82],jl=(e,t)=>2+Math.max(0,e.p[1]-e.size*.6*t);function Ef(e){const{H:t,R:a,base:o,profile:s,clumps:r,clumpSize:n=.3,flat:i=.8,seed:l,trunkRadius:c,lean:f=.02,fork:d=.62,tier:h=0}=e,u=_e(l),p=t*o,v=t-p,g=[0,p+v*.46,0],x=[];for(let A=0;A<r;A++){let T=null,B=-1;for(let k=0;k<14;k++){let P=u();h&&(P=Jo((Math.floor(P*h)+.5+(u()-.5)*.3)/h,0,1)),A<_r.length&&(P=_r[A]);const O=a*s(P),R=u()*Math.PI*2,L=Math.max(0,A%6===0?.3:.62+.38*u()**.6)*(A<_r.length?.12:1)*O,N=1+.13*Math.sin(R*3+l)+.09*Math.sin(R*5+P*7+l*1.7),te=a*n*(.78+.44*u())*(.72+.28*Math.min(1,O/a*1.15)),ve=Math.max(0,Math.min(L*N,O*N-te*.62)),I=[Math.cos(R)*ve,p+te*.5+P*(v-te*1.15),Math.sin(R)*ve];let z=1/0;for(const U of x){const G=U.p[0]-I[0],F=(U.p[1]-I[1])*1.15,X=U.p[2]-I[2],H=U.size+te;if(z=Math.min(z,(G*G+F*F+X*X)/(H*H)),z<=B)break}x.length||(z=1),z>B&&(B=z,T={p:I,size:te,t:P})}x.push(T)}for(const A of x){let T=null,B=1/0;for(const k of x)if(k!==A){const P=ba(aa(k.p,A.p))-(k.size+A.size)*.72;P<B&&(B=P,T=k)}B>0&&(A.p=xo(A.p,T.p,B/ba(aa(T.p,A.p))))}const m=t*(o+(1-o)*d),b=[],y=u()*6.28;for(let A=0;A<=6;A++){const T=A/6;b.push([Math.sin(y+T*2.4)*f*t*T,m*T,Math.cos(y+T*2.1)*f*t*T])}const M=b.map((A,T)=>({p:A,parent:T?T-1:-1,trunk:!0,load:0})),D=[];for(const A of x.slice().sort((T,B)=>ba(aa(T.p,g))-ba(aa(B.p,g)))){let T=-1,B=1/0;M.forEach((I,z)=>{if(I.p[1]<p*.62||I.tip)return;const U=aa(A.p,I.p),G=ba(U),F=U[1]/(G||1),X=Math.max(0,.18-F),H=G*(1+X*2.2)+(I.trunk?0:.12*a)+(I.depth??0)*.35;H<B&&(B=H,T=z)});const k=M[T],P=aa(A.p,k.p),O=k.parent>=0?$(aa(k.p,M[k.parent].p)):[0,1,0],R=ba(P),L=ue(ue(k.p,O,R*.14),$([P[0],Math.max(P[1],0)+R*.12,P[2]]),R*.36),N=oi(k.p,L,A.p,5).map((I,z)=>z===0||z===5?I:ue(I,Lt(u,R*.025)));let te=T;const ve=[T];for(let I=1;I<N.length;I++)M.push({p:N[I],parent:te,depth:(k.depth??0)+1,load:0,tip:I===5}),te=M.length-1,ve.push(te);D.push({ids:ve,clump:A})}const w=Math.max(.012,a*.0045);M.forEach(A=>{A.area=A.tip?w**2.3*6:w**2.3});for(let A=M.length-1;A>0;A--)M[M[A].parent].area+=M[A].area;const S=c/M[1].area**(1/2.3);return M.forEach(A=>{A.r=Math.max(w,A.area**(1/2.3)*(A.trunk?S:Math.min(1,S*1.05)))}),{spec:e,clumps:x,nodes:M,trunk:b,limbs:D,centre:g,crownBottom:p,crownHeight:v,crownShade:A=>{const T=[A[0]/a,(A[1]-g[1])/(v*.54),A[2]/a];return{out:$([A[0]/a,(A[1]-g[1])/(v*.5)*.8+.12,A[2]/a]),depth:ba(T)}},flat:i,top:m}}function Bf(e,t,a){const o=Array.from({length:5+Math.floor(a()*2)},()=>$(ue($(Lt(a,1)),t,.55))),s=o.map(()=>.85+.4*a());return r=>{let n=0;for(let i=0;i<o.length;i++){const l=r[0]*o[i][0]+r[1]*o[i][1]+r[2]*o[i][2];l>0&&(n=Math.max(n,l**5*s[i]))}return .64+.68*n}}function kf(e,t){const{flat:a,crownShade:o}=e,s=qe(.12,.85,t.t),r=.43+.16*s,n=.89+.17*s;return i=>{const l=aa(i,t.p);l[1]/=a;const c=ba(l)/t.size,{out:f,depth:d}=o(i),h=$(ue([f[0]*(1-r),f[1]*(1-r)+.06,f[2]*(1-r)],$(l),r*Math.min(1,c*1.2))),u=qe(.15,1,d),p=.62+.38*qe(.2,1.05,c),v=.84+.16*qe(-.8,.35,l[1]/t.size);return{normal:h,ao:(.34+.66*u)*p*v*n}}}function Rf(e,t,{trunkSides:a,limbSides:o,steps:s,minRadius:r=0,flare:n=1.55}){const{spec:i,nodes:l,trunk:c,limbs:f,crownShade:d}=t,h=me[i.bark],u=i.barkTile??1.1,p=i.H,v=A=>.5+.5*qe(.1,1,d(A).depth),g=l[1].r,x=l[0].p,m=A=>[x[0],A,x[2]],b=[],y=[],M=[[-.4,n*1.25],[0,n],[g*.55,n*.8],[g*1.6,1.12],[g*3.4,1.02]];for(const[A,T]of M)b.push(m(A)),y.push(g*T);const D=c.map((A,T)=>T).slice(1);for(const A of D)l[A].p[1]>b.at(-1)[1]+.05&&(b.push(l[A].p),y.push(l[A].r));const w=c.length-1;let S=null;for(const A of f)A.ids[0]===w&&l[A.ids.at(-1)].p[1]>l[w].p[1]&&!(S&&l[A.ids[1]].r<=l[S.ids[1]].r)&&(S=A);if(S)for(const A of[2,5])b.push(l[S.ids[A]].p),y.push(A===5?l[S.ids[5]].r*.42:l[S.ids[A]].r);else y[y.length-1]*=.5;const C=M.length-1;e.at=0,e.tube(b,y,a,h,{tile:u,flex:A=>A*A*.12,ao:A=>A<.05?.55:A<.2?.78:.98,lobes:A=>A<C?[5,.13*(1-A/C),i.seed]:null}),i.roots!==0&&Kl(e,g*n,h,u,_e(i.seed+7));for(const A of f){const{ids:T,clump:B}=A;if(A===S||l[T[2]].r<r)continue;const k=T.filter((R,L)=>L===0||L===T.length-1||L%Math.max(1,Math.round((T.length-1)/s))===0),P=k.map(R=>l[R].p),O=k.map((R,L)=>L===0?Math.min(l[R].r,l[T[1]].r*1.15):L===k.length-1?l[R].r*.42:l[R].r);e.at=ai(l[T[2]].r),e.tube(P,O,o,h,{tile:u,hold:jl(B,t.flat),flex:R=>.1+.28*R*Math.min(1,P[0][1]/p+.4),ao:R=>v(xo(P[0],P.at(-1),R))})}}function Kl(e,t,a,o,s,r=5){for(let n=0;n<r;n++){const i=(n+.25+.5*s())/r*Math.PI*2,l=t*(1.1+1.1*s()),c=i+(s()-.5)*.5,f=t*(.17+.07*s()),d=t*.9+l,h=c*.5+i*.5,u=(p,v,g)=>[Math.cos(p)*v,g,Math.sin(p)*v];e.at=ai(f*.5),e.tube([u(i,t*.42,t*.55),u(i,t*.9,f*.35),u(h,t*.9+l*.45,-f*.25),u(c,d,-f*1.1)],[f*1.7,f*1.15,f*.8,f*.45],5,a,{tile:o,ao:p=>.5+.14*p,lobes:p=>[2,.32,i]})}}function If(e){const{spec:t,clumps:a,nodes:o,limbs:s,flat:r}=e,n=new Tt,i=_e(t.seed+1),l=me[t.twig],c=me[t.clump];Rf(n,e,{trunkSides:11,limbSides:4,steps:5});const f=a.reduce((d,h)=>d+h.size**2,0);for(const{ids:d,clump:h}of s){const u=jl(h,r),p=kf(e,h),v=Math.max(8,Math.round(t.leaves*h.size**2/f)),g=o[d.at(-1)],x=t.sideTwigs??3;n.at=ai(g.r*.5);for(let M=0;M<x;M++){const D=o[d.at(-2)].p,w=$(ue(ue($(Lt(i,1)),$(aa(g.p,D)),.75),[0,.2,0])),S=xo(D,g.p,.25+.6*(M+i())/x),C=[h.p[0]+w[0]*h.size*.75,h.p[1]+w[1]*h.size*.75*r,h.p[2]+w[2]*h.size*.75];n.tube(oi(S,ue(xo(S,C,.5),[0,h.size*.08,0]),C,2),[g.r*.6,g.r*.4,g.r*.14],3,me[t.bark],{tile:1,hold:u,flex:A=>.35+.2*A,ao:()=>.62})}const m=Math.ceil(v/t.massEvery),b=i(),y=Bf(h,$(aa(g.p,o[d.at(-3)].p)),_e(t.seed*31+Math.round(h.t*997)));for(let M=0;M<v;M++){const D=1-2*(M+.5)/v,w=M*2.39996+h.t*9,S=Math.sqrt(1-D*D),C=$(ue([Math.cos(w)*S,D,Math.sin(w)*S],Lt(i,.35))),A=t.twigSize*(.8+.4*i()),T=h.size*(.42+.42*i())*y(C),B=M%t.massEvery===0,k=Math.floor(M/t.massEvery);n.at=B?ca(k,b)*m/v:m/v+ca(M-k-1,b)*(v-m)/v;const P=[h.p[0]+C[0]*T,h.p[1]+C[1]*T*r,h.p[2]+C[2]*T],{out:O}=e.crownShade(P),R=$(ue(ue(C,O,.45),[0,t.droop??-.05,0],1)),L=$(ue([0,1,0],Lt(i,.75)));let N=bo(R,L);N=ba(N)<.2?Wc(R,i()*6.28):$(N),n.card(ue(P,R,-A*.35),R,N,A,A*(t.twigWide??.95),B?c:l,p,{flex:.45+.35*i(),bend:t.bend??.08,segments:M%3===0?2:1,hold:u,pivot:.8})}}return n.arrays()}function Pf(e){const{H:t,R:a,base:o,whorls:s,perWhorl:r,seed:n,taper:i=1,slope:l=-.25,tipLift:c=.35}=e,f=_e(n),d=[],h=Array.from({length:s},()=>.52+f()*.96),u=h.reduce((g,x)=>g+x,0);let p=0;for(let g=0;g<s;g++){const x=(p+.25*h[g])/u,m=t*(o+(1-o)*x**.94)*.985;p+=h[g];const b=a*((1-x)**i*(.82+.18*qe(0,.16,x))*.98+.07),y=Math.max(3,Math.round(r*(.6+.4*(1-x)))),M=g*2.39996+f()*.95,D=.86+.22*f();for(let w=0;w<y;w++){const S=M+w/y*Math.PI*2+(f()-.5)*.54,C=Math.cos(S+n+x*3),A=x<.72&&f()<.09-.06*C,T=b*D*(A?.45+.22*f():.82+.28*f()+.075*C),B=l+.77*x*x+(f()-.5)*.32;d.push({y:m+(f()-.5)*t*(1-o)/s*1.25,a:S,l:T,dip:B,t:x,lift:c*(.72+.72*f())})}}return{spec:e,boughs:d,shade:g=>{const x=Jo((g[1]/t-o)/(1-o),0,1),m=Math.max(.05*a,a*(1-x)**i),b=Math.hypot(g[0],g[2])/m;return{normal:$([g[0]/(m+.2),.42+.25*x,g[2]/(m+.2)]),ao:(.3+.7*qe(.1,1,b))*(.88+.12*x)}}}}function zf(e,{spec:t},a,o){const{H:s,trunkRadius:r}=t,n=[],i=[];e.at=0;for(const[c,f]of[[-.4,1.75],[0,1.45],[r*1.1,1.16],[r*3,1.02]])n.push([0,c,0]),i.push(r*f);const l=n.length-1;for(let c=1;c<=o;c++){const f=c/o;s*.97*f>n.at(-1)[1]+.05&&(n.push([0,s*.97*f,0]),i.push(Math.max(.012,r*(1-f)**.85)))}e.tube(n,i,10,me[t.bark],{tile:t.barkTile??1.1,ao:c=>c<.06?.6:c<t.base+.1?.85:.6,flex:c=>c*c*.12,lobes:c=>c<l?[5,.16*(1-c/l),t.seed]:null}),t.base>.1&&Kl(e,r*1.45,me[t.bark],t.barkTile??1.1,_e(t.seed+7),4),e.at=0}function Ks(e,t,a,{layer:o,width:s,segments:r,roll:n=0,reach:i=1,start:l=.04,flex:c=.5,hang:f=0}){const{shade:d}=t,h=$([Math.cos(a.a),a.dip,Math.sin(a.a)]),u=$([-Math.sin(a.a),0,Math.cos(a.a)]),p=$(bo(u,h)),v=$(ue([u[0]*Math.cos(n),u[1]*Math.cos(n),u[2]*Math.cos(n)],p,Math.sin(n))),g=[Math.cos(a.a)*a.l*l,a.y-f*a.l,Math.sin(a.a)*a.l*l],x=g[1]+Math.min(0,h[1])*a.l*i-Math.abs(Math.sin(n))*s*.5;e.card(g,h,v,a.l*i,s,o,d,{segments:r,bend:-a.lift*.5+.12,flex:c,anchor:0,strip:!0,widen:!0,hold:2+Math.max(0,x)})}function Lf(e){const{spec:t,boughs:a}=e,o=new Tt,s=_e(t.seed+1),r=me[t.twig];return zf(o,e,7,8),a.forEach((n,i)=>{const l=n.l*t.boughWide,c=ca(i,.37);o.at=c*.5;const f=.34+s()*.42;if(Ks(o,e,n,{layer:r,width:l,segments:3,roll:f,flex:.35}),Ks(o,e,n,{layer:r,width:l,segments:3,roll:-f,flex:.35}),o.at=.5+c*.25,n.l>t.R*.2&&Ks(o,e,{...n,a:n.a+.22*(s()-.5),l:n.l*.8},{layer:r,width:l*.72,segments:2,roll:1.35,hang:.06,flex:.4}),o.at=.75+c*.25,n.l>t.R*.42)for(const d of[-1,1])Ks(o,e,{...n,a:n.a+d*.3,l:n.l*.72,dip:n.dip-.12},{layer:r,width:l*.62,segments:2,roll:d*.25,start:.12,flex:.4})}),o.at=0,Ff(o,e,r,4),o.arrays()}function Ff(e,{spec:t,shade:a},o,s){for(let r=0;r<s;r++){const n=r/s*Math.PI;e.card([0,t.H*.88,0],[0,1,0],[Math.cos(n),0,Math.sin(n)],t.H*.125,t.R*.3,o,a,{flex:.3})}}function Nf(e,t,a,o){const{H:s,R:r,seed:n}=e,i=new Tt,l=_e(n),c=me[o],f=h=>r*Math.sin(Math.PI*Jo(.14+.82*h**.85,0,1))**.62,d=h=>{const u=Jo(h[1]/s,0,1),p=Math.hypot(h[0],h[2])/(f(u)+.05);return{normal:$([h[0]/r,.3,h[2]/r]),ao:(.4+.6*qe(.35,1.05,p))*(.82+.18*u)}};i.at=0,i.tube([[0,-.25,0],[0,s*.3,0],[0,s*.8,0]],[.11*r,.08*r,.02*r],6,me[e.bark],{tile:.8,ao:()=>.6});for(let h=0;h<t;h++){i.at=ca(h,.21);const u=(h+.5)/t,p=h*2.39996,v=s*(.03+.82*u),g=f(u)*(.5+.22*l()),x=[Math.cos(p),0,Math.sin(p)],m=$(ue([x[0]*.3,1,x[2]*.3],Lt(l,.14))),b=$(ue([-x[2],0,x[0]],Lt(l,.5))),y=s*a*(.8+.4*l())*(1-.35*u);i.card([x[0]*g,v-y*.3,x[2]*g],m,b,y,r*(1.1+.3*l())*(1-.2*u)*Math.min(1.5,a/.19),c,d,{flex:.25,segments:2,bend:-.1,strip:!0,widen:!0})}return i.arrays()}const Of={fanpalm:{bark:"barkPalm",trunk:.17,foot:1.15,lean:.25,fronds:46,rise:[1.45,-.75],long:1,stalk:.95,blade:1.25,dead:.07,seed:181},skyduster:{bark:"barkPalm",trunk:.15,foot:2.1,lean:.35,fronds:38,rise:[1.45,-.55],long:.85,stalk:.75,blade:1.15,dead:0,skirt:1.9,seed:187},featherpalm:{bark:"solid",grey:.62,trunk:.15,foot:1.35,lean:.2,fronds:24,rise:[1.4,-.45],long:4.1,droop:1.75,wide:.5,hang:1.05,seed:173},royalpalm:{bark:"solid",grey:.84,trunk:.24,foot:1.3,lean:.1,bulge:.22,shaft:1.9,fronds:22,rise:[1.4,-.6],long:4.2,droop:1.35,wide:.56,hang:.85,seed:191},coconutpalm:{bark:"solid",grey:.66,trunk:.13,foot:1.9,lean:1.5,curve:1,fronds:30,rise:[1.35,-.8],long:5,droop:1.2,wide:.52,hang:.7,seed:193},datepalm:{bark:"barkPalm",trunk:.27,foot:1.1,lean:.1,fronds:56,rise:[1.45,-.6],long:3.9,droop:.75,wide:.36,hang:.3,seed:197}},Xl=(e,t)=>t-(e.long+(e.stalk??0))*(e.stalk?.86:e.droop>1.5?.5:.62);function Zl(e,t,a,o){const s=_e(t.seed+5),r=s()*6.28,n=t.curve?9:7,i=[],l=[],c=o-(t.shaft??0);for(let u=0;u<=n;u++){const p=u/n,v=t.lean*(t.curve?Math.sin(p*Math.PI*.62)/Math.sin(Math.PI*.62):p*p),g=1+(t.foot-1)*Math.max(0,1-p/.16)**2;i.push([Math.cos(r)*v,p?c*p:-.3,Math.sin(r)*v]),l.push(t.trunk*g*(1-.2*p+(t.bulge??0)*Math.sin(Math.PI*Math.min(1,p*1.15))))}e.tube(i,l,9,me[t.bark],{tile:1.2,flex:u=>u*u*.2,ao:u=>(t.grey??1)*(u>.93&&!t.shaft?.6:1)});const f=i.at(-1);if(!t.shaft)return f;const d=l.at(-1),h=[[0,d*1.02],[.12,d*1.16],[.7,d*.95],[1,d*.62]].map(([u,p])=>[u,p].concat(Array.from({length:10},(v,g)=>{const x=g/9*Math.PI*2,m=[Math.cos(x),.05,Math.sin(x)];return e.vertex([f[0]+m[0]*p,f[1]+t.shaft*u,f[2]+m[2]*p],m,.5,.62-.3*u,me.blade,.95,.2,1,[f[0],f[1]+t.shaft*u,f[2]],.75)})));for(let u=1;u<h.length;u++)for(let p=2;p<11;p++)e.quadIndex(h[u-1][p],h[u][p],h[u][p+1],h[u-1][p+1]);return[f[0],f[1]+t.shaft,f[2]]}function Uf(e,t,a){const o=new Tt,s=_e(e.seed),r=Zl(o,e,t,Xl(e,t)),n=e.fronds,i=n>40?4:7;for(let l=0;l<n;l++){const c=(l+.5)/n,f=l*2.39996+(s()-.5)*.3,d=e.rise[0]+(e.rise[1]-e.rise[0])*c**.85,h=e.long*(.9+.2*s())*(1-.12*(1-c)),u=[Math.cos(f),0,Math.sin(f)],p=[-u[2],0,u[0]],v=(s()-.5)*.5,g=ue(r,u,e.trunk*.5),x=[g],m=e.droop*(.75+.5*s())*(.55+.45*Math.cos(d*.8));for(let y=1;y<=i;y++){const M=(y-.5)/i,D=Math.max(-1.45,d-m*M**1.35);x.push(ue(ue(x[y-1],u,Math.cos(D)*h/i),[0,1,0],Math.sin(D)*h/i))}const b=y=>({normal:$([(y[0]-r[0])/a,.7,(y[2]-r[2])/a]),ao:(.48+.52*qe(.05,.5,Math.hypot(y[0]-r[0],y[1]-r[1],y[2]-r[2])/a))*(1-.2*c)});for(const y of[-1,1]){const M=x.map((D,w)=>{const S=w/i,C=e.hang*(.55+.45*S)+y*v,A=e.wide*(.55+.45*Math.sin(Math.PI*Math.min(1,.25+S*.6))),T=ue(ue(D,p,y*A*Math.cos(C)),[0,1,0],-A*Math.sin(C)),B=b(D),k=b(T);return[o.vertex(D,B.normal,.5,1-S*.97,me.frond,B.ao,.25+.6*S,1,g,1),o.vertex(T,$(ue(k.normal,p,y*.35)),y<0?.03:.97,1-S*.97,me.frond,k.ao,.3+.6*S,1,g,1)]});for(let D=0;D<i;D++)o.quadIndex(M[D][0],M[D][1],M[D+1][1],M[D+1][0])}}return o.arrays()}function Hf(e,t){const a=new Tt,o=_e(e.seed),s=Zl(a,e,t,Xl(e,t)),r=e.fronds,n=e.stalk+e.long,i=e.skirt?14:0,l=9,c=(f,d)=>h=>{const u=[h[0]-s[0],h[1]-s[1],h[2]-s[2]],p=Math.hypot(...u);return{normal:$([u[0]/n,u[1]/n*.6+.5,u[2]/n]),ao:f?.4:(.4+.6*qe(.2,.9,p/n))*(1-.2*d)}};a.tube([s,ue(s,[0,1,0],.3),ue(s,[0,1,0],.75)],[e.trunk*1.05,e.trunk*.95,e.trunk*.3],7,me.barkPalm,{tile:1.2,flex:()=>.2,ao:()=>.55});for(let f=-l;f<r;f++){const d=f<0,h=d?(f+l+.5)/l*.75:(f+.5)/r,u=f*2.39996,p=e.rise[0]+(e.rise[1]-e.rise[0])*h**.8,v=n*(d?.62:1)*(.88+.24*o()),g=$([Math.cos(u)*Math.cos(p),Math.sin(p),Math.sin(u)*Math.cos(p)]),x=$(ue($(bo(g,[0,1,.01])),[0,(o()-.5)*1.1,0]));a.card(s,g,x,v,e.blade*1.25,me.fan,c(h>1-e.dead,h),{segments:3,bend:.16+.26*h,flex:.3+.3*o(),strip:!0})}for(let f=0;f<i;f++){const d=f*2.39996,h=[Math.cos(d),0,Math.sin(d)],u=.1+.9*(f/i);a.card(ue(ue(s,h,e.trunk*.9),[0,1,0],-u*e.skirt*.45),$([h[0]*.34,-1,h[2]*.34]),[-h[2],0,h[0]],e.skirt*.72,e.blade*.95,me.fan,c(!0,1),{segments:1,flex:.1,strip:!0,leaf:.35})}return a.arrays()}function Qi(e,t,a,o){const s=new Tt;s.tube([[0,-.16,0],[.07,e*.32,0],[0,e*.63,.08]],[.22,.16,.11],a,me.barkRough);for(let r=0;r<6;r++){const n=r*2.4,i=Math.cos(n)*t,l=Math.sin(n)*t,c=e*(.31+.054*r),f=r===5?.12:.48+.1*(r%3),d=[i*f,c+.99+.18*(r%2),l*f];s.at=0,s.tube([[0,c,0],[d[0]*.82,c+.38,d[2]*.82],d],[.14,.117,.09],a,me.barkRough);for(let h=0;h<o;h++){s.at=ca(h,.38);const u=(h+.5)/o,p=h*2.4+n,v=$([Math.cos(p),2.7*u-.67,Math.sin(p)]);s.card(d,v,[-Math.sin(p),0,Math.cos(p)],.6,a===4?.24:.13,me.blade,()=>({normal:v,ao:.48+.48*u}),{flex:.08,leaf:.65})}}return s.arrays()}function Gf(e,t){const{H:a,seed:o}=e,s=new Tt,r=_e(o),n=[6,10,16][t],i=[3,5,8][t],l=e.fill[t]??1,c=(f,d)=>s.tube(f,f.map((h,u)=>d*l*(u===0?.8:u===f.length-1?.5:1)),n,me.solid,{tile:1.4,flute:.07,cap:!0,leaf:1,ao:h=>.75+.25*h});c(Array.from({length:i+1},(f,d)=>[0,d?a*d/i:-.2,0]),.26);for(let f=0;f<3;f++){const d=f*2.2+r(),h=a*(.3+.13*f),u=.62+.1*r(),p=[Math.cos(d),0,Math.sin(d)],v=a*(.22+.14*r()),g=[[p[0]*.1,h,p[2]*.1],[p[0]*u*.8,h+.12,p[2]*u*.8],[p[0]*u,h+.55,p[2]*u],[p[0]*u,h+.55+v*.6,p[2]*u],[p[0]*u,h+.55+v,p[2]*u]];c(g,.18)}return s.arrays()}function Do({rx:e,ry:t,rz:a,y:o,seed:s,layer:r,size:n,box:i=0,stems:l=0,lumpy:c=0},f){const d=new Tt,h=_e(s),u=me[r],p=v=>{const g=[v[0]/e,(v[1]-o)/t,v[2]/a],x=Math.hypot(...g);return{normal:$(ue($([g[0]/e,g[1]/t+.22,g[2]/a]),[0,.1,0])),ao:(.36+.64*qe(.3,1,x))*(.74+.26*qe(-.9,.4,g[1]))}};for(let v=0;v<l;v++){const g=v*2.4,x=[Math.cos(g)*e*.5,o,Math.sin(g)*a*.5];d.at=.5,d.tube([[Math.cos(g)*.05,-.1,Math.sin(g)*.05],xo([0,0,0],x,.6),x],[.028,.02,.01],3,me.barkRough,{tile:.6,ao:()=>.5,flex:m=>.2*m})}for(let v=0;v<f;v++){d.at=ca(v,.13);const g=1-2*(v+.5)/f,x=v*2.39996,m=Math.sqrt(1-g*g);let b=[Math.cos(x)*m,g,Math.sin(x)*m];i&&(b=b.map(T=>Math.sign(T)*Math.abs(T)**(1-i*.62))),b[1]<-.6&&(b[1]=-.6);const y=1+c*(.6*Math.sin(x*2.2+s)*Math.cos(g*3+s)+.4*Math.sin(x*3.7-g*4)),M=(.66+.2*h())*y,D=[b[0]*e*M,o+b[1]*t*M,b[2]*a*M],w=$(ue(ue($([b[0]/e,b[1]/t+.15,b[2]/a]),Lt(h,.55)),[0,.05,0])),S=$(bo(w,$(Lt(h,1)))),C=$(bo(w,S)),A=n*(.8+.4*h());d.card(D,C,S,A,A,u,p,{anchor:.5,flex:.25+.2*h()})}return d.arrays()}function Xs({H:e,R:t,seed:a,layer:o,size:s,stems:r,cards:n,arch:i=.3,low:l=.3,wood:c=.016,deep:f=.8}){const d=new Tt,h=_e(a),u=me[o],p=[],v=g=>{const x=Math.hypot(g[0]/t,g[2]/t),m=Jo(g[1]/e,0,1);return{normal:$([g[0]/t*.8,.55+.5*m,g[2]/t*f]),ao:.4+.6*Math.max(qe(.15,.95,m),qe(.45,1.05,x)*.85)}};for(let g=0;g<r;g++){const x=g*2.39996+h()*.7,m=e*(g%3===0?.86+.14*h():.42+.44*h()),b=t*(.3+.7*Math.sqrt(h()))*(1.15-.35*m/e),y=.16*t,M=[Math.cos(x+1)*y*h(),-.08,Math.sin(x+1)*y*h()],D=[Math.cos(x),0,Math.sin(x)*f],w=ue([0,m*(1-i*.72),0],D,b),S=oi(M,ue([0,m*(.72+.55*i),0],D,b*(.12+.5*i)),w,4);p.push(S),d.at=ca(g,.4)*.5,d.tube([S[0],S[2],S[4]],[c*1.5,c,c*.45],3,me.barkRough,{tile:.6,ao:C=>.45+.4*C,flex:C=>.2*C})}for(let g=0;g<n;g++){const x=p[g%r],m=l+(1-l)*Math.sqrt((Math.floor(g/r)+h())/Math.ceil(n/r)),b=m*4,y=Math.min(3,Math.floor(b)),M=xo(x[y],x[y+1],b-y);d.at=ca(g,.13);const D=s*(.62+.7*h())*(1.12-.35*m),w=ue(M,Lt(h,.16*t)),S=$(ue([w[0]/t,.35,w[2]/t],Lt(h,.7))),C=$(bo(S,$(Lt(h,1)))),A=$(bo(S,C));w[1]=Math.max(D*.3,w[1]),d.card(w,A,C,D,D,u,v,{anchor:.5,flex:.3+.3*m})}return d.arrays()}function Wf({H:e,R:t,seed:a}){const o=new Tt,s=_e(a),r=me.barkRough,n=e*.16,i=l=>[(l*2-1)*t,e*(.1+.17*l),t*.12*Math.sin(l*2.6)];o.at=.02,o.tube([0,.3,.65,1].map(i),[n,n*.92,n*.66,n*.3],6,r,{tile:1,cap:!0,ao:l=>.62+.2*l});for(let l=0;l<5;l++){const c=.35+.13*l,f=i(c),d=l%2?1:-1,h=t*(.3-.03*l)*(.8+.4*s()),u=[f[0]+h*.55,f[1]+h*(.15+.55*s()),f[2]+d*h*.8];o.at=.2+.1*l,o.tube([f,xo(ue(f,[0,h*.12,0]),u,.5),u],[n*.42,n*.28,n*.08],3,r,{tile:.8,ao:()=>.75})}return o.arrays()}function $r({r:e,h:t,seed:a,layer:o,cards:s,lean:r=.35,wide:n=1,segments:i=2}){const l=new Tt,c=_e(a),f=d=>({normal:$([d[0]/e*.5,.9,d[2]/e*.5]),ao:.42+.58*qe(0,.6,d[1]/t)});for(let d=0;d<s;d++){l.at=ca(d,.29);const h=d*2.39996,u=Math.cos(h),p=Math.sin(h),v=d/s,g=e*.35*Math.sqrt(v),x=r*(.25+1.25*v),m=$([u*x,1,p*x]);l.card([u*g,-.04,p*g],m,$([-p,(c()-.5)*.3,u]),t*(.93+.24*c()-.11*v),e*1.5*n,me[o],f,{segments:i,bend:.035+.21*v,flex:.45+.21*v})}return l.arrays()}function Vi({r:e,h:t,seed:a,blades:o,width:s,up:r=.2,stem:n=0}){const i=new Tt,l=_e(a);n&&i.tube([[0,-.1,0],[0,n,0]],[.12,.1],6,me.barkPalm,{tile:.5});for(let c=0;c<o;c++){i.at=ca(c,.41)*.8;const f=(c+.5)/o,d=c*2.39996,h=r+1.2*(1-f),u=$([Math.cos(d)*Math.cos(h),Math.sin(h),Math.sin(d)*Math.cos(h)]),p=v=>({normal:$([v[0]/e*.7,.8,v[2]/e*.7]),ao:.5+.5*qe(.05,.7,Math.hypot(v[0],v[1]-n,v[2])/e)});i.card([0,n+.02,0],u,[-Math.sin(d),0,Math.cos(d)],Math.max(e,t)*(.85+.25*l()),s,me.blade,p,{segments:2,bend:-.1+.22*f,flex:.1,leaf:.4})}return i.arrays()}function Co({r:e,h:t,seed:a,rough:o=.2,ribs:s=0,leaf:r=0},n,i){const l=new Tt,c=_e(a),f=Array.from({length:5},()=>c()*6.28),d=[];for(let h=0;h<=n;h++){const u=[],p=h/n*Math.PI*.62;for(let v=0;v<=i;v++){const g=v/i*Math.PI*2,x=1+o*(.5*Math.sin(g*2+f[0]+p*2)+.3*Math.sin(g*3+f[1]-p*3)+.2*Math.sin(g*5+f[2]+p*5))+(s?.09*Math.cos(g*s):0),m=[Math.cos(g)*Math.sin(p),Math.cos(p),Math.sin(g)*Math.sin(p)];u.push(l.vertex([m[0]*e*x,m[1]*t*x,m[2]*e*x],$([m[0]/e,m[1]/t,m[2]/e]),v/i*2,h/n,r?me.solid:me.barkSmooth,.6+.4*Jo(m[1]+.4,0,1),0,r,[0,t*.2,0],.75))}d.push(u)}for(let h=0;h<n;h++)for(let u=0;u<i;u++)l.quadIndex(d[h][u],d[h][u+1],d[h+1][u+1],d[h+1][u]);return l.arrays()}const qi=e=>Math.sin(Math.PI*(.08+.84*e**.9))**.55,Qf=e=>Math.sin(Math.PI*(.12+.82*e**.72))**.6,Vf=e=>(.34+.66*qe(0,.62,e))*(1-.42*qe(.78,1,e)),en=e=>Math.sin(Math.PI*(.12+.72*e**.8))**.42,Yi=e=>Math.sin(Math.PI*(.1+.82*e))**.5*(.82+.18*qe(0,.4,e)),qf=e=>Math.sin(Math.PI*(.1+.86*e**.8))**.65,Yf=e=>(.42+.58*qe(0,.4,e))*(1-.55*qe(.62,1,e)),jf=e=>(1-.72*e)*(.62+.38*qe(0,.22,e)),Jl={maple:{base:.2,profile:qi,clumps:34,clumpSize:.32,trunkRadius:.23,bark:"barkRough",twig:"twigMaple",clump:"clumpMaple",leaves:1180,twigSize:1.15,massEvery:4,seed:11},oak:{base:.2,profile:en,clumps:36,clumpSize:.3,trunkRadius:.3,bark:"barkRough",twig:"twigOak",clump:"clumpOak",leaves:1140,twigSize:1.25,massEvery:4,seed:23,fork:.5,lean:.03},elm:{base:.24,profile:Vf,clumps:34,clumpSize:.28,trunkRadius:.25,bark:"barkRough",twig:"twigFine",clump:"clumpFine",leaves:1150,twigSize:1.25,massEvery:3,droop:-.3,seed:31,fork:.38,flat:.72},linden:{base:.16,profile:Qf,clumps:32,clumpSize:.36,trunkRadius:.19,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:1150,twigSize:1.02,massEvery:3,seed:43,fork:.78},birch:{base:.24,profile:qf,clumps:28,clumpSize:.36,trunkRadius:.12,bark:"barkBirch",twig:"twigBirch",clump:"clumpBirch",leaves:1050,twigSize:.88,massEvery:4,droop:-.35,seed:53,fork:.86,barkTile:.7},cottonwood:{base:.24,profile:Yi,clumps:38,clumpSize:.3,trunkRadius:.38,bark:"barkRough",twig:"twigBirch",clump:"clumpBirch",leaves:1120,twigSize:1.35,massEvery:3,seed:61,fork:.6,barkTile:1.5},ornamental:{base:.18,profile:qi,clumps:24,clumpSize:.36,trunkRadius:.1,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:950,twigSize:.72,massEvery:3,seed:71,fork:.45,barkTile:.6},liveoak:{base:.2,profile:en,clumps:42,clumpSize:.25,trunkRadius:.38,bark:"barkRough",twig:"twigOval",clump:"clumpOval",leaves:1137,twigSize:1.42,massEvery:3,seed:83,fork:.3,flat:.7,lean:.04},eucalyptus:{base:.3,profile:Yi,clumps:30,clumpSize:.27,trunkRadius:.27,bark:"barkSmooth",twig:"twigNarrow",clump:"clumpNarrow",leaves:1250,twigSize:1.35,massEvery:3,droop:-.5,seed:97,fork:.6,flat:.85,lean:.035},mesquite:{base:.2,profile:en,clumps:28,clumpSize:.3,trunkRadius:.13,bark:"barkRough",twig:"twigPinnate",clump:"clumpPinnate",leaves:1e3,twigSize:.95,massEvery:2,droop:-.15,seed:101,fork:.22,flat:.62,lean:.08,barkTile:.7},tallpine:{base:.62,profile:Yf,clumps:27,clumpSize:.33,trunkRadius:.2,bark:"barkPine",twig:"twigPine",clump:"clumpPine",leaves:820,twigSize:1.12,massEvery:3,droop:.05,seed:127,fork:.95,flat:.6,lean:.012},pine:{base:.3,profile:jf,clumps:36,clumpSize:.31,trunkRadius:.23,bark:"barkPine",twig:"twigPine",clump:"clumpPine",leaves:1150,twigSize:1.08,massEvery:3,droop:.12,seed:113,fork:.96,flat:.56,lean:.012,tier:9}},_l={spruce:{base:.04,whorls:27,perWhorl:8,taper:.86,slope:-.36,tipLift:.36,boughWide:.78,trunkRadius:.17,bark:"barkRough",twig:"twigSpruce",clump:"clumpSpruce",seed:131,midStep:1},fir:{base:.14,whorls:36,perWhorl:8,taper:.74,slope:-.5,tipLift:.24,boughWide:1,trunkRadius:.42,bark:"barkPine",twig:"twigCedar",clump:"clumpCedar",seed:149,midSkirt:4,barkTile:1.6}};function Kf(e){const[t,a]=na[e];return{near:If(Ef({...Jl[e],H:t,R:a}))}}function Xf(e){const[t,a]=na[e];return{near:Lf(Pf({..._l[e],H:t,R:a}))}}const ht=e=>({near:e}),Zs=(e,t)=>({near:e,far:t}),Zf={...Object.fromEntries(Object.entries(Qc()).map(([e,t])=>[e,t.build])),cypress(e,t){return{near:Nf({H:e,R:t,seed:163,bark:"barkRough"},150,.19,"twigCedar")}},...Object.fromEntries(Object.entries(Of).map(([e,t])=>[e,(a,o)=>({near:t.stalk?Hf(t,a):Uf(t,a,o)})])),joshua:(e,t)=>Zs(Qi(e,t,8,28),Qi(e,t,4,10)),saguaro(e,t){return{near:Gf({H:e,seed:191,fill:[]},2)}},boxwood:(e,t)=>ht(Do({rx:t,ry:e*.5,rz:t,y:e*.5,seed:3,layer:"shrub",size:.62},90)),shrub:(e,t)=>ht(Do({rx:t,ry:e*.5,rz:t,y:e*.54,seed:5,layer:"shrub",size:.8,stems:5,lumpy:.34},110)),juniper:(e,t)=>ht(Do({rx:t,ry:e*.5,rz:t,y:e*.42,seed:7,layer:"twigCedar",size:.8},80)),hedge:(e,t)=>ht(Do({rx:t,ry:e*.5,rz:.42,y:e*.5,seed:9,layer:"shrub",size:.6,box:1},96)),sapling:(e,t)=>ht(Do({rx:t,ry:e*.44,rz:t,y:e*.55,seed:13,layer:"twigFine",size:1.1,stems:4,lumpy:.5},88)),thicket:(e,t)=>ht(Xs({H:e,R:t,seed:33,layer:"clumpFine",size:1.12,stems:9,cards:54,arch:.3,low:.12,deep:.85})),whips:(e,t)=>ht(Xs({H:e,R:t,seed:41,layer:"twigFine",size:.86,stems:8,cards:46,arch:.08,low:.3,wood:.014})),bramble:(e,t)=>ht(Xs({H:e,R:t,seed:43,layer:"clumpOval",size:.8,stems:12,cards:56,arch:.95,low:.15,wood:.009})),thornbrush:(e,t)=>ht(Xs({H:e,R:t,seed:47,layer:"clumpPinnate",size:1.08,stems:10,cards:58,arch:.42,low:.1,wood:.024})),deadfall:(e,t)=>ht(Wf({H:e,R:t,seed:37})),creosote:(e,t)=>ht(Do({rx:t,ry:e*.5,rz:t,y:e*.52,seed:15,layer:"clumpPinnate",size:.95,stems:6},58)),bunchgrass:(e,t)=>ht($r({r:t,h:e,seed:17,layer:"grass",cards:16})),flowers:(e,t)=>ht($r({r:t,h:e,seed:19,layer:"flower",cards:9,lean:.5,wide:.75})),fern:(e,t)=>ht($r({r:t,h:e,seed:21,layer:"twigPinnate",cards:13,lean:.8,wide:.85})),agave:(e,t)=>ht(Vi({r:t,h:e,seed:23,blades:30,width:.2})),yucca:(e,t)=>ht(Vi({r:t,h:t,seed:25,blades:44,width:.07,up:-.3,stem:e*.5})),barrel:(e,t)=>Zs(Co({r:t,h:e*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),Co({r:t*Jr("barrel","far"),h:e*.9,seed:27,rough:.03,leaf:1},4,9)),mulch:(e,t)=>Zs(Co({r:t,h:e,seed:31,rough:.2,leaf:1},4,14),Co({r:t*Jr("mulch","far"),h:e,seed:31,rough:.2,leaf:1},3,9)),rock:(e,t)=>Zs(Co({r:t,h:e*.8,seed:29,rough:.42},6,12),Co({r:t*Jr("rock","far"),h:e*.8,seed:29,rough:.42},3,7))},Jf={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};function _f(e){return Jl[e]?Kf(e):_l[e]?Xf(e):Zf[e](...na[e])}const zn={high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]}},balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]}},low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]}}},$f={tree:ni,shrub:2},ed=1.6,td={tree:.05,shrub:.16},ji=(e,t,a)=>/^(spruce|fir|cypress)$/.test(e)?{full:a.full*1.15,thin:1,least:.3}:{full:a.full,thin:ed,least:td[t]},Ki=(e,{full:t,thin:a,least:o})=>Math.min(1,Math.max(o,(t/Math.max(e,t))**a)),ad={high:{cuts:[34,50],out:[76,90],impostor:[64,76]},balanced:{cuts:[26,38],out:[54,64],impostor:[45,54]},low:{cuts:[18,28],out:[40,47],impostor:[33,40]}},Xi=(e,t)=>/^(spruce|fir|cypress)$/.test(t)?{...e.tree,...ad[Object.keys(zn).find(a=>zn[a]===e)??"balanced"]}:e.tree;function Zi(e){const t=new Le,a=e.position.length/3,o=new Int8Array(a*4);for(let s=0;s<a;s++)o.set(e.normal.subarray(s*3,s*3+3),s*4);return t.setAttribute("position",new xe(e.position,3)),t.setAttribute("normal",new xe(o,4,!0)),t.setAttribute("uv",new xe(e.uv,2)),t.setAttribute("vegRoot",new xe(e.root,4)),t.setAttribute("vegData",new xe(e.data,4,!1)),t.setAttribute("vegRank",new xe(e.rank??new Float32Array(a),1)),t.setIndex(new xe(e.index,1)),t}function od(e,t){const a=new Le;for(const o of Object.keys(e.attributes))a.setAttribute(o,e.getAttribute(o));return a.setIndex(new xe(e.index.array.subarray(0,t*3),1)),a}function sd(e,t){let a=0,o=e.length;for(;a<o;){const s=a+o>>1;e[s]<t?a=s+1:o=s}return a}function rd(e){let t=0,a=0;for(let o=0;o<e.position.length;o+=3)t=Math.max(t,Math.hypot(e.position[o],e.position[o+2])),a=Math.max(a,e.position[o+1]);return{r:t,h:a}}async function nd({renderer:e,uniforms:t=uf(),base:a="assets/vegetation/",textureSize:o=512,quality:s="balanced",tiers:r=zn[s]}={}){const n=performance.now(),i=await ff({size:o,base:a}),l=performance.now(),c={},f=[],d={triangles:{}};for(const v of[...Rn,...Vc]){const g=Rn.includes(v)?"tree":"shrub",x=_f(v),[m]=na[v],b=g==="tree"?Xi(r,v):r[g],y=Object.hasOwn(qc,v.replace(/End$/,"")),M=y?m:$f[g],D=new ne(m,M),w=[],S=g==="tree",C=g==="tree"?na[v][1]:0,A=(T,B,k,P,O=new ye,{wind:R=!0,field:L=!1,fade:N=B}={})=>w.push({name:T,range:B,geometry:k,triangles:P,material:Pn({textures:i,uniforms:t,size:D,range:N,detail:O,wind:R,prepass:S,field:L,gain:Rr(v,"far"),spread:C}),prepass:S?pf({textures:i,uniforms:t,size:D,range:N,detail:O,wind:R}):null});if(x.far)for(const T of["near","far"]){const B=new ye(...b[T]);y&&s==="balanced"&&(T==="near"?B.set(0,0,8,16):B.set(8,16,74,145)),v.startsWith("vineyard")&&T==="far"&&(B.z=320,B.w=420),A(T,B,Zi(x[T]),x[T].triangles,new ye(0,0,0,T==="far"?1:0),{wind:T==="near",field:y&&T==="far"})}else{const T=Zi(x.near),{ranks:B}=x.near,k=ji(v,g,b),P=new ye(k.full,k.thin,Wi(v),k.least),O=[0,...b.cuts,b.out[1]];for(let R=1;R<O.length;R++){const L=Ki(O[R-1],k)*1.28,N=Math.min(B.length,sd(B,L+1e-4)),te=R===O.length-1,ve=new ye(O[R-1],O[R-1],O[R],O[R]);A(R===1?"near":`d${O[R-1]}`,ve,R===1?T:od(T,N),N,P,{fade:new ye(0,0,te?b.out[0]:0,te?b.out[1]:0)})}}if(d.triangles[v]=Object.fromEntries(w.map(T=>[T.name,T.triangles])),c[v]={name:v,group:g,height:m,radius:na[v][1],reference:M,tiers:w,tint:Jf[v]??null,shadow:g==="shrub"&&!y?{geometry:w[Math.min(1,w.length-1)].geometry,depth:vf({textures:i,uniforms:t})}:null},g==="tree"){const{r:T,h:B}=rd(x.near),k=Ki((b.impostor[0]+b.out[1])/2,ji(v,g,b));f.push({name:v,height:B,radius:x.far?T:T*1.04+.25,reference:M*B/m,geometry:w[0].geometry,gain:Rr(v,"impostor"),keep:x.far?1:k,grow:x.far?0:Wi(v)})}}const h=performance.now(),u=yf(e,f,i);u.fades=f.map(v=>new ye(...Xi(r,v.name).impostor,Tf(v.name),0));const p={index:u.index,atlas:u,range:new ne(...r.tree.impostor),material:Gi({atlas:u,uniforms:t,range:new ye}),farMaterial:Gi({atlas:u,uniforms:t,range:new ye,far:!0}),shadow:Cf({atlas:u,uniforms:t})};return d.ms={paint:l-n,geometry:h-l,bake:performance.now()-h},{forms:c,impostor:p,uniforms:t,textures:i,stats:d,renderer:e,dispose(){i.albedo.dispose(),i.surface.dispose(),u.dispose(),p.material.dispose(),p.farMaterial.dispose(),p.shadow.dispose();for(const v of Object.values(c)){v.shadow?.depth.dispose();for(const g of v.tiers)g.geometry.dispose(),g.material.dispose(),g.prepass?.dispose()}}}}const id=e=>111132.92-559.82*Math.cos(2*e)+1.175*Math.cos(4*e),ld=e=>111412.84*Math.cos(e)-93.5*Math.cos(3*e),tn=new WeakMap;function cd(e){if(!e?.mPerDegLon)return{sx:1,sz:1,ox:0,oz:0};if(tn.has(e))return tn.get(e);const t=(e.band??Math.floor(e.centerLat)+.5)*Math.PI/180,a=ld(t),o=id(t),s={sx:a/e.mPerDegLon,sz:o/e.mPerDegLat,ox:e.centerLon*a,oz:-e.centerLat*o};return tn.set(e,s),s}function fd(e,t=8192){const a=cd(e),o=s=>s-Math.floor(s/t)*t;return[a.sx,a.sz,o(a.ox),o(a.oz)]}const $o={value:new ye(1,1,0,0)},mv=e=>$o.value.set(...fd(e)),Ke=256;function dd(){const e=[];let t=7;const a=()=>(t=t*16807%2147483647,t/2147483647);for(let u=0;u<88;u++){const p=1.6+20*a()**1.7,v=(a()-.5)*2.5,g=Math.round(Math.cos(v)*p),x=Math.round(Math.sin(v)*p),m=Math.hypot(g,x);m&&e.push({kx:g,kz:x,amp:m**-1.45,slope:m*m/(m*m+18),phase:a()*6.283})}const o=new Float32Array(Ke*Ke),s=new Float32Array(Ke*Ke),r=new Float32Array(Ke*Ke),n=Math.PI*2/Ke,i=Float32Array.from({length:Ke*4},(u,p)=>Math.sin(p*n/4));for(const u of e)for(let p=0;p<Ke;p++)for(let v=0;v<Ke;v++){const g=Math.round((u.kx*v+u.kz*p+u.phase/n)*4),x=(g%(Ke*4)+Ke*4)%(Ke*4),m=i[x],b=i[(x+Ke)%(Ke*4)]*u.slope,y=p*Ke+v;r[y]+=m*u.amp,o[y]+=b*u.amp*u.kx,s[y]+=b*u.amp*u.kz}let l=0,c=0;for(let u=0;u<r.length;u++)l+=o[u]*o[u]+s[u]*s[u],c+=r[u]*r[u];l=Math.sqrt(l/r.length/2),c=Math.sqrt(c/r.length);const f=new Uint8Array(Ke*Ke*4),d=u=>Math.max(0,Math.min(255,Math.round(127.5+u*127.5)));for(let u=0;u<r.length;u++)f[u*4]=d(o[u]/l/3.2),f[u*4+1]=d(s[u]/l/3.2),f[u*4+2]=d(r[u]/c/3),f[u*4+3]=255;const h=new vo(f,Ke,Ke);return Object.assign(h,{wrapS:Ds,wrapT:Ds,minFilter:Xo,magFilter:Ge,generateMipmaps:!0,anisotropy:4}),h.needsUpdate=!0,h}const Fa={mirror:{value:null},mirrorMatrix:{value:new Ae},mirrorY:{value:0},mirrorOn:{value:0}};let hd=null;const ud=()=>hd??={waves:{value:dd()}},an=(e,t)=>`${e}[10](${t.map(a=>a.toFixed(3)).join(",")})`,pd=[1,1.6,1.1,1.5,1,1.3,.8,.45,.2,1.1],vd=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25],gd=`
varying vec3 vGround;
#ifndef FAR_WATER
varying vec4 vBody,vMotion,vRimA,vRimB;
#endif
varying vec4 vTone;
uniform float time,wRain,wWet;
uniform vec4 uAnchor;
uniform sampler2D waves;
#ifdef WATER_MIRROR
uniform sampler2D mirror;uniform mat4 mirrorMatrix;uniform float mirrorY,mirrorOn;
#endif
// Blue, green, brown; each paler where the water carries silt.
vec3 wTone(vec2 t){
  vec3 c=t.x<1.?mix(vec3(.011,.034,.046),vec3(.026,.050,.037),t.x):mix(vec3(.026,.050,.037),vec3(.060,.054,.031),t.x-1.);
  return c*mix(.5,2.3,t.y);
}
const float wExtinct[10]=${an("float",pd)};
const float wWind[10]=${an("float",vd)};
const float wFreeze[10]=${an("float",kc)};
float wIce=0.,wIceSnow=0.,wDrift=.5,wMargin=0.,wBed=0.,wContact=0.;
vec4 wBody,wMove;vec2 wLeaf=vec2(.5);float wSlack,wFoam,wSpread,wMat,wFine;
// One explicit level for every lookup, so a layer that cannot be seen can be skipped outright.
vec4 wT(vec2 uv,float scale){return textureLod(waves,uv,max(0.,wFine-log2(scale)));}
vec2 wSlope;
float wHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
vec2 wRot(vec2 p,float c,float s){return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
// The footprint of a grazing pixel is long in just one direction. Keep its
// short axis sharp, even in a conditional sample. Transform slopes back to
// lake coordinates so the crests agree with their direction of travel.
vec2 wDx,wDy;
vec2 wLayer(vec2 p,float scale,vec2 drift,vec2 turn){
  mat2 r=mat2(turn,vec2(-turn.y,turn.x));
  vec2 slope=textureGrad(waves,r*p/scale+drift*time,r*wDx/scale,r*wDy/scale).xy*2.-1.;
  return (slope*r)*3.2;
}
// Two phases of the same pattern carried by the current, cross-faded, so it streams without stretching.
vec2 wCarried(vec2 p,float scale,vec2 flow,vec2 drift,vec2 turn){
  float span=3.2,a=fract(time/span),b=fract(time/span+.5);
  return mix(wLayer(p-flow*(a-.5)*span,scale,drift,turn),wLayer(p-flow*(b-.5)*span+scale*.37,scale,drift,turn),abs(a*2.-1.));
}
// Torn foam at three unrelated scales, carried by the current.
float wLace(vec2 p,vec2 flow){
  float span=2.6,a=fract(time/span),b=fract(time/span+.5);
  vec2 u=p-flow*(a-.5)*span*1.6,v=p-flow*(b-.5)*span*1.6+3.7;
  float x=wT(u/3.7,3.7).z*.4+wT(wRot(u,.6,.8)/9.1,9.1).z*.35+wT(wRot(u,.28,-.96)/29.,29.).z*.25;
  float y=wT(v/3.7,3.7).z*.4+wT(wRot(v,.6,.8)/9.1,9.1).z*.35+wT(wRot(v,.28,-.96)/29.,29.).z*.25;
  return mix(x,y,abs(a*2.-1.));
}
#ifndef FAR_WATER
float wRimAt(int i){i=i&7;return i<4?vRimA[i]:vRimB[i-4];}
#endif
`,md=`
  {
    float range=length(vViewPosition);
    #ifdef FAR_WATER
      wBody=vec4(9.,-60.,floor(vTone.w*255.+.5),1.);wMove=vec4(0.);
    #else
      wBody=vBody;wMove=vMotion;
    #endif
    int code=int(clamp(wBody.z+.5,0.,9.));
    vec2 p=vGround.xz;
    wDx=dFdx(p);wDy=dFdy(p);
    vec2 foot=vec2(length(wDx),length(wDy));
    #if NUM_RECT_AREA_LIGHTS > 7
    {
      // Ice in metres as season.js iceAt has it: thickest by the shore, none on the sea, little on running water.
      float k=wFreeze[code],off0=max(0.,-wBody.y),deep=max(.1,wBody.x),depth=rectAreaLights[7].color.y;
      #ifdef FAR_WATER
      off0=60.;deep=3.;
      #endif
      if (depth>0. && k>0.) {
        float thick=depth*k*(1.+.12*exp(-off0/9.))-.05*(1.-exp(-off0/30.))*min(1.4,deep/3.)*(k<1.?1.6:1.)-length(wMove.xy)*.3;
        float px0=max(foot.x,foot.y),rag=mix(snNoise(p*.09+3.)*.6+snNoise(p*.43)*.4,.5,smoothstep(2.,12.,px0));
        wIce=smoothstep(.0,.03,thick+(rag-.5)*.036);
        if (wIce>0.) {
          // Long drifts stay legible farther out than the loose snow streaks.
          // The rough margin retains a broken band of darker refrozen slush.
          vec2 wind=wRot(p*uAnchor.xy+uAnchor.zw,.8,.6);
          float broad=mix(snNoise(wind*vec2(.009,.032)),.5,smoothstep(9.,36.,px0));
          float streak=mix(snNoise(wind*vec2(.042,.31)+broad*2.),.5,smoothstep(.8,4.,px0));
          wDrift=broad*.54+streak*.24+rag*.22;
          wMargin=1.-smoothstep(.3,1.6+rag*3.+broad*2.,off0);
          float held=snowCover(snowLie(vGround),snowField(p,px0),1.,.4)*smoothstep(.04,.12,thick);
          float scoured=smoothstep(.28,.65,wDrift);
          wIceSnow=held*(.18+.77*scoured)*(1.-.7*wMargin)*(1.-.22*wWet*(1.-scoured));
        }
      }
    }
    #endif
    float wide=max(max(foot.x,foot.y),1e-4),thin=max(min(foot.x,foot.y),1e-4),px=exp2(mix(log2(thin),log2(wide),.6)),off=-wBody.y;
    wFine=log2(px*256.);
    // Wind builds with fetch and drops in the lee of the bank.
    vec2 windField=vec2(wT(p/190.+time*vec2(.0035,.0012),190.).z,wT(wRot(p,.77,.64)/437.-time*vec2(.0011,.0016),437.).z);
    float gust=dot(windField,vec2(.5));
    // Beyond the horizon of detail the gust pattern settles too, so its repeat is never seen.
    gust=mix(gust,.5,smoothstep(420.,1500.,range));
    float amp=wWind[code]*mix(.42,1.,smoothstep(.0,.55,wBody.w))*mix(.5,1.,smoothstep(0.,22.,off))*mix(.55,1.35,smoothstep(.3,.72,gust));
    vec2 flow=wMove.xy;
    float pace=length(flow);
    // Long swells steer the short ripples. Perturb phase in metres, with
    // different bearings for each band, so neighbouring repeats drift apart.
    vec2 swell=windField-.5;
    vec2 q=p+vec2(1.8,3.2)*swell;
    vec2 s=vec2(0.);
    float near=1.-smoothstep(60.,190.,range),mid_=1.-smoothstep(130.,400.,range),big=1.-smoothstep(170.,640.,range);
    #ifndef FAR_WATER
    if (near>0. && wIce<1.) {
      vec2 riff=q+wRot(swell,.28,-.96)*1.3;
      vec2 fine=pace>.04?wCarried(riff,2.39,flow,vec2(.05,.018),vec2(.96,-.28)):wLayer(riff,2.39,vec2(.14,-.034),vec2(.96,-.28));
      vec2 mid=pace>.04?wCarried(q,6.13,flow,vec2(.02,.03),vec2(.8,.6)):wLayer(q,6.13,vec2(.068,.052),vec2(.8,.6));
      s+=(fine*.044+mid*.041)*near;
      if (wRain>.01 && range<80.) {
        float drops=wRain*(1.-smoothstep(32.,80.,range))*(1.-smoothstep(.03,.19,px));
        s+=wLayer(riff,.93,vec2(.31,-.27),vec2(.6,-.8))*.085*drops;
      }
    }
    if (mid_>0. && wIce<1.) s+=wLayer(p-wRot(swell,.6,.8)*2.1,19.7,vec2(.029,.013),vec2(.94,-.34))*.034*mid_;
    if (big>0. && wIce<1.) s+=(wLayer(q,53.,vec2(.011,.008),vec2(.8,.6))+wLayer(p,89.,vec2(.007,-.009),vec2(-.36,.93)))*.017*big*mix(.4,1.5,gust);
    #endif
    s*=amp*(1.-wIce);
    s*=1.+wMove.z*2.2;
    // Slope lost to the pixel or to distance comes back as roughness.
    float lost=.00194*smoothstep(.1,.7,px/.58)+.00168*smoothstep(.1,.7,px/1.5)+.00116*smoothstep(.1,.7,px/4.8)+.0007*smoothstep(.1,.7,px/15.);
    lost=max(lost,(1.-near)*.00362+(1.-mid_)*.00116+(1.-big)*.0007)*amp*amp;
    wSpread=sqrt(lost)*2.2;
    // Breakers: crests roll in, steepen and spill.
    wFoam=0.;
    wMat=0.;
    #ifndef FAR_WATER
    #ifndef DEEP_WATER
    float beach=wMove.w;
    vec2 toShore=vec2(dFdx(wBody.y),dFdy(wBody.y)),gx=dFdx(p),gy=dFdy(p);
    float det=gx.x*gy.y-gx.y*gy.x;
    vec2 grad=abs(det)>1e-9?clamp(vec2(toShore.x*gy.y-toShore.y*gx.y,toShore.y*gx.x-toShore.x*gy.x)/det,-1.,1.):vec2(0.);
    if (off<16.) {
      float shallows=(1.-smoothstep(.12,1.85,wBody.x))*(1.-smoothstep(6.,16.,off));
      wBed=(vTone.w*2.-1.)*shallows;
      // Sediment collects in the lee of a bank. Keep it off the surf
      // and fade before its uneven edge falls below a pixel. Use an
      // Earth-fixed field so wind and mirror motion cannot drag it.
      if (off<2. && near>0. && beach<1.) {
        float silt=wNoise((p*uAnchor.xy+uAnchor.zw)*.69);
        wContact=near*(1.-beach)*(1.-smoothstep(.1,.49+1.35*silt,off))*
          (1.-smoothstep(.2,1.2,wide))*(.48+.52*silt);
      }
      // Ripples turn parallel to the bank and die among emergent vegetation.
      s=mix(s,grad*dot(grad,s),shallows*.39);
      s*=1.+min(0.,wBed)*.55-.21*wContact;
    }
    if (beach>.02 && off>-10.) {
      float bend=wT(p/131.,131.).z;
      float phase=off/12.5+time*.145+bend*.75,crest=fract(phase),set=textureLod(waves,vec2(floor(phase)*.137,p.x*.004+p.y*.003),0.).z;
      float zone=smoothstep(29.,15.,off)*smoothstep(-1.,3.,off),lace=wT(p/5.3+time*.012,5.3).z*.42+wT(wRot(p,.6,.8)/1.9-time*.02,1.9).z*.36+wT(wRot(p,.28,-.96)/.83+time*.03,.83).z*.26*near+.13*(1.-near);
      float spill=smoothstep(.0,.05,crest)*(1.-smoothstep(.06,mix(.22,.75,smoothstep(26.,4.,off)),crest));
      wFoam=beach*zone*spill*smoothstep(.5,.68,lace+spill*.26)*smoothstep(.25,.5,set)*(1.-smoothstep(260.,620.,range)*.65);
      s+=grad*beach*zone*(smoothstep(.0,.06,crest)-smoothstep(.86,1.,crest)*.6-.12)*.16;
    }
    if (wMove.z>.01) wFoam=max(wFoam,min(.8,wMove.z)*smoothstep(.47,.7,wLace(p,flow)+wMove.z*.07)*mix(1.,.6,smoothstep(120.,420.,range)));
    #endif
    // A breath of foam where waves lap an open shore.
    if (wBody.x<.3 && near>0.) wFoam=max(wFoam,near*.55*amp*smoothstep(.4,.9,wBody.w)*smoothstep(.17,.02,abs(wBody.x-.05-.035*sin(time*1.3+gust*21.)))*smoothstep(.46,.62,wT(p/1.3+time*.03,1.3).z));
    // Floating plants: rafts with ragged rims that fray into specks and lie still. The outline comes from noise at four
    // unrelated scales, so neither the mesh nor the reading shows; each scale settles to its mean with distance.
    if (vTone.z>.012 && wIce<1.) {
      vec2 pa=p*uAnchor.xy+uAnchor.zw; // fixed on the Earth (render/anchor.js)
      float broad=wNoise(pa*.031)*.5+wNoise(pa*.083+7.)*.32+wNoise(pa*.21+3.)*.18,fray=mix(.5,wNoise(pa*.74+11.)*.6+wNoise(pa*2.1)*.4,1.-smoothstep(.2,1.2,px));
      float speck=px<.3?mix(wNoise(pa*7.3+5.)*.55+wNoise(pa*19.)*.45,.5,smoothstep(.03,.3,px)):.5;
      float field=min(vTone.z,.73)+(broad-.5)*1.23+(fray-.5)*.68,soft=.095+.23*smoothstep(.15,2.5,px);
      float raft=smoothstep(.5-soft,.5+soft,field+(speck-.5)*.2);
      // Loose leaves round the rafts.
      float loose=smoothstep(.22,.5,field)*smoothstep(.6,.72,speck)*(1.-smoothstep(.04,.25,px));
      wMat=max(raft*mix(.58,.94,smoothstep(.25,.71,fray*.65+speck*.35)),loose*.75)*smoothstep(.012,.1,vTone.z);
      wLeaf=vec2(speck,broad*.6+fray*.4);
      s*=1.-wMat*.9;
    }
    #endif
    wFoam*=1.-wIce;wMat*=1.-wIce;
    wSlope=s;
    vec3 tx=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,tz=(viewMatrix*vec4(0.,0.,1.,0.)).xyz,up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    // Of the unseen facets, those leaning toward the eye show: the mean normal leans with them.
    vec3 eye=normalize(vViewPosition),flat_=normalize(eye-up*dot(eye,up)+1e-5);
    float graze=1.-abs(dot(eye,up));
    normal=normalize(up-tx*s.x-tz*s.y+flat_*wSpread*.8*graze*graze);
    if (!gl_FrontFacing) normal=-normal;
    float body=wBody.x;
    #ifndef FAR_WATER
      vec3 tone=wTone(vTone.xy);
      // Shallow water over sand is paler; stirred-up water off a beach is greener.
      tone=mix(tone,tone*1.5+vec3(.012,.022,.016),(1.-smoothstep(.2,2.4,body))*step(0.,body)*(code==2 || code>5?1.:.2));
      tone=mix(tone,vec3(.037,.053,.022),max(0.,-wBed)*.67);
      tone+=vec3(.032,.037,.012)*max(0.,wBed);
      // A short green path through clear shallows. Silt, plants and
      // deep water keep the tint read from the overhead survey.
      float shallows=(1.-smoothstep(.5,3.,body))*(1.-smoothstep(.24,1.16,vTone.x));
      tone+=vec3(.002,.034,.019)*shallows*smoothstep(.04,.42,body);
      if (code==7) tone=mix(tone,vec3(.032,.105,.094),(1.-smoothstep(4.,60.,off))*.62);
      tone*=mix(.86,1.12,gust);
      if (wMat>0.) tone=mix(tone,mix(mix(vec3(.07,.112,.028),vec3(.128,.172,.045),smoothstep(.3,.7,wLeaf.x)),vec3(.145,.145,.06),smoothstep(.5,.72,wLeaf.y)*.55),wMat);
      diffuseColor.rgb=mix(tone,vec3(.74,.77,.78),wFoam);
    #else
      // Far out the sky is nearly all that is seen of it: every water takes one colour before the outer ring, which knows none, begins.
      diffuseColor.rgb=mix(wTone(mix(vTone.xy,vec2(.5,.2),smoothstep(700.,2700.,range)))*mix(.86,1.12,gust),vec3(.098,.145,.04),vTone.z*.5);
    #endif
  }
`,xd=`
  vec3 geometryNormal=normal,geometryViewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  roughnessFactor=mix(min(.42,sqrt(roughness*roughness+wSpread*wSpread*.35)),.9,max(wFoam,wMat));
  roughnessFactor=mix(roughnessFactor,mix(.21,.86,wIceSnow),wIce);
  // ambientLightColor carries the down-sun horizon in this renderer.
  // Adding it here would light the lake twice and turn it orange at dusk.
  vec3 irradiance=vec3(0.),radiance=vec3(0.),sunColor=vec3(0.);
  #if defined( USE_LIGHT_PROBES )
    irradiance=getLightProbeIrradiance(lightProbe,geometryNormal);
  #else
    irradiance=getAmbientLightIrradiance(ambientLightColor);
  #endif
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 l=directionalLights[0].direction,h=normalize(l+geometryViewDir);
    sunColor=directionalLights[0].color;
    float nl=saturate(dot(geometryNormal,l)),nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(l,h)),a=roughnessFactor*roughnessFactor,a2=a*a,d=nh*nh*(a2-1.)+1.;
    float f=.02+.98*pow(clamp(1.-lh,0.,1.),5.);
    // GGX with the Karis visibility approximation.
    reflectedLight.directSpecular=sunColor*(nl*f*a2*RECIPROCAL_PI/(d*d)/(4.*max(.1,lh*lh)*(a+.5)));
    reflectedLight.directDiffuse=sunColor*diffuseColor.rgb*(nl*RECIPROCAL_PI);
  }
  #endif
`,bd=`
  {
    vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    vec3 bounce=reflect(-geometryViewDir,geometryNormal),world=(vec4(bounce,0.)*viewMatrix).xyz;
    // A facet that would look down sees another wave, which shows the sky low down.
    world.y=sqrt(world.y*world.y+.0009);
    world=normalize(world);
    bounce=normalize((viewMatrix*vec4(world,0.)).xyz);
    radiance=getIBLRadiance(bounce,bounce,max(.15,roughnessFactor*.8));
    vec3 amb=irradiance*RECIPROCAL_PI;
    #ifndef FAR_WATER
    {
      float range=length(vViewPosition),flatLen=length(world.xz),el=world.y/max(flatLen,1e-3);
      float turn=atan(world.z,world.x)*1.2732395;
      if (turn<0.) turn+=8.;
      int i=int(turn);
      float rim=mix(wRimAt(i),wRimAt(i+1),fract(turn));
      rim*=rim;
      // Nothing to do where the reflected ray clears the tallest crown.
      if (rim>.002 && el<rim*1.6+.03+wSpread && range<610.) {
        vec2 land=vGround.xz+world.xz/max(flatLen,1e-3)*min(260.,9./max(rim,.01));
        float crown=wT(land/57.,57.).z*.65+wT(land/19.,19.).z*.35,top=rim*mix(.45,1.35,crown);
        float soft=.012+wSpread*.5+top*.12;
        float band=smoothstep(top+soft,top-soft,el)*(1.-smoothstep(330.,610.,range));
        vec3 trees=mix(vec3(.026,.036,.018),vec3(.05,.062,.034),crown)*(amb*2.2+sunColor*.16);
        radiance=mix(radiance,trees,band*.88*(1.-wFoam));
      }
    }
    #endif
    #if defined(WATER_MIRROR) && !defined(FAR_WATER)
    {
      // Ripples smear the mirror image mostly toward the eye.
      float range=length(vViewPosition),hold=mirrorOn*(1.-smoothstep(.12,.5,abs(vGround.y-mirrorY)))*(1.-smoothstep(260.,520.,range))*(1.-wFoam)*(1.-wIce);
      if (hold>.01) {
        vec4 m=mirrorMatrix*vec4(vGround,1.);
        vec2 uv=m.xy/m.w+wSlope*vec2(.35,.85)*min(1.,9./range+.12);
        vec3 seen=texture2D(mirror,clamp(uv,.002,.998)).rgb;
        radiance=mix(radiance,seen,hold);
      }
    }
    #endif
    float cosine=saturate(dot(geometryNormal,geometryViewDir)),fresnel=.02+.98*pow(1.-cosine,5.)/(1.+wSpread*3.);
    if (!gl_FrontFacing) fresnel=.12;
    fresnel*=(1.-wFoam)*(1.-wMat*.85);
    vec3 gleam=radiance*fresnel+reflectedLight.directSpecular*(1.-wFoam);
    vec3 scatter=reflectedLight.directDiffuse+amb*diffuseColor.rgb;
    float haze=1.;
    #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      int code=int(clamp(wBody.z+.5,0.,9.));
      float off=-wBody.y,beach=wMove.w;
      float slant=sqrt(1.-.56*(1.-cosine*cosine));
      haze=1.-exp(-wExtinct[code]*(1.-.36*wBed)*max(0.,wBody.x)*(.55+.75/slant));
      haze=max(haze,max(smoothstep(17.,27.,off),max(wFoam,wMat*.96)));
      float edge=smoothstep(.0,.075,wBody.x);
      if (beach>.02) {
        // Swash: a thin sheet that climbs the sand and slides back.
        vec2 p=vGround.xz;
        float lag=wT(p/37.,37.).z*5.,run=1.6+1.9*sin(time*.97+lag)+.9*sin(time*.41+lag*2.);
        float sheet=smoothstep(0.,.8,run+off);
        float lip=smoothstep(.55,.12,abs(run+off-.3))*smoothstep(.36,.6,wT(p/1.3+time*.015,1.3).z*.45+wT(p/4.7,4.7).z*.35+wT(wRot(p,.6,.8)/.6,.6).z*.2);
        edge=max(edge,sheet*beach*smoothstep(-8.6,-6.,off));
        wFoam=max(wFoam,lip*beach*.8);
        haze=max(haze,lip*beach*.7);
        scatter=mix(scatter,(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.01))+amb)*vec3(.74,.77,.78),lip*beach*.8);
      }
      float cover=(1.-(1.-fresnel)*(1.-haze));
      diffuseColor.a=cover*edge;
      wSlack=max(cover,.02);
    #else
      wSlack=1.;
    #endif
    // Reflection sits on the surface whatever shows through it.
    totalWater=(gleam+scatter*haze*(1.-fresnel))/wSlack;
    totalWater*=1.-wContact*vec3(.22,.23,.29);
    if (wIce>0.) {
      // Black ice where it is new, grey where it is old and white where snow lies on it; it holds the sky dully.
      vec2 p=vGround.xz;
      float seam=(1.-smoothstep(.0,.032,abs(wNoise(p*.35)-.5)))*(1.-smoothstep(.1,1.,exp2(wFine)/256.));
      vec3 albedo=mix(vec3(.045,.083,.1),vec3(.19,.29,.36),smoothstep(.24,.77,wDrift))*(1.-.26*seam);
      albedo=mix(albedo,vec3(.062,.096,.118),wMargin*.7);
      albedo=mix(albedo,vec3(.58,.67,.75),wIceSnow);
      vec3 sunLit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.002));
      vec3 iceLit=albedo*(sunLit+amb)+radiance*mix(.06,.01,wIceSnow);
      totalWater=mix(totalWater,iceLit,wIce);
      #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      diffuseColor.a=mix(diffuseColor.a,smoothstep(-.025,.04,wBody.x),wIce);
      wSlack=1.;
      #endif
    }
  }
`;function ci(e,{far:t=!1,deep:a=!1,mirror:o=!1}={}){const s=new ha({color:"#ffffff",roughness:.07,metalness:0,envMapIntensity:1,transparent:!t&&!a,side:Ve});s.forceSinglePass=!0;const r={time:e,uAnchor:$o,wRain:he.uRain,wWet:he.uWet,...ud(),...o?Fa:{}};return o&&(s.defines={...s.defines,WATER_MIRROR:""}),t&&(s.defines={...s.defines,FAR_WATER:""}),a&&(s.defines={...s.defines,DEEP_WATER:""}),s.onBeforeCompile=n=>{Object.assign(n.uniforms,r),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      #ifndef FAR_WATER
      attribute vec4 aBody,aMotion,aRimA,aRimB;
      varying vec4 vBody,vMotion,vRimA,vRimB;
      #endif
      attribute vec4 aTone;varying vec4 vTone;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
      vGround=(modelMatrix*vec4(transformed,1.)).xyz;
      vTone=vec4(aTone.x*2.,aTone.yzw);
      #ifndef FAR_WATER
      vBody=aBody;vMotion=aMotion;vRimA=aRimA;vRimB=aRimB;
      #endif`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
${gd}`).replace("#include <normal_fragment_maps>",md).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;").replace("#include <lights_physical_fragment>","").replace("#include <lights_fragment_begin>",xd).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>",`vec3 totalWater;
${bd}`).replace("#include <opaque_fragment>",`outgoingLight=totalWater;
#include <opaque_fragment>`)},s.customProgramCacheKey=()=>`water${t?"-far":a?"-deep":""}${o?"-mirror":""}`,s.name=t?"water.far":a?"water.deep":"water",s.userData.far=t?null:()=>ci(e,{far:!0}),s}const Ji=[.8,.45],wd=`
vec3 flagWave(vec3 p,float yaw,float t){
  float r=max(p.x,0.);
  if (r<=0.) return p;
  // Turn the cloth about its pole so it streams downwind, whatever way the piece was set.
  float th=atan(-${Ji[1].toFixed(3)},${Ji[0].toFixed(3)})-yaw,c=cos(th),s=sin(th);
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  float phase=yaw*3.7,g=.75+.25*sin(t*.7+phase);
  float wave=sin(t*7.3-r*9.+phase)*.55+sin(t*11.1-r*14.+phase*1.3)*.25;
  q+=vec3(s,0.,c)*wave*r*.16*g;
  q.y-=r*r*.06*(1.-g);
  return q;
}`,yd=`
float kHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
// Coverage of a stroke of half width w at distance d, never thinner than a pixel: it pales instead.
float kInk(float d,float w,float px){float e=max(w,px*.7);return clamp((e-abs(d))/max(px,1e-4)+.5,0.,1.)*min(1.,w/e);}
float kBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
`;function Ad(){const e=new ha({roughness:.15,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),t={uIce:he.uIce,uSnow:he.uSnow};return e.onBeforeCompile=a=>{Object.assign(a.uniforms,t),a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aRink;uniform float uIce;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vRink=aRink;vLocal=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;
        // Ice thickens as it freezes; with none at all there is nothing to draw.
        transformed.y+=uIce*.04;
        if (uIce<.002) transformed=vec3(0.,-1e5,0.);`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
${yd}
uniform float uIce,uSnow;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <color_fragment>",`
      float kRough=.14;
      {
        vec2 q=vLocal,w=vAt.xz;
        float px=max(length(fwidth(q)),1e-4),hu=vRink.x,hv=vRink.y,rr=vRink.z,code=floor(vRink.w+.001),seed=fract(vRink.w);
        float pond=step(3.5,code),lines=code-4.*pond;
        float edge=-kBox(q,vec2(hu,hv),rr);
        // Freezes from the edges in, in patches; a pond freezes last in its middle.
        float n=kNoise(w*.17+seed*13.)*.6+kNoise(w*.6)*.25+.15*clamp(1.-edge/8.,0.,1.);
        if (uIce*1.25-.12<n+.02*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
        // Ice over a pale floor: grey blue, clouded by scratches; snow dust thickest against the boards.
        vec3 ice=vec3(.44,.52,.57);
        float scratch=kNoise(vec2(dot(w,vec2(.8,.6))*1.3,dot(w,vec2(-.6,.8))*9.))*.5+kNoise(w*2.7)*.5;
        scratch=mix(scratch,.5,smoothstep(.04,.2,px));
        ice=mix(ice,vec3(.66,.71,.74),scratch*.45);
        kRough=mix(.06,.32,scratch);
        if (lines>.5 && pond<.5) {
          float k=min(1.,hu/30.5),goal=hu-3.35*k,blue=7.62*k,face=goal-6.1*k,dot2=6.7*min(1.,hv/12.95),R=4.57*min(1.,hv/12.95);
          vec3 red=vec3(.42,.035,.03),navy=vec3(.03,.08,.3);
          float au=abs(q.x),av=abs(q.y);
          float r=kInk(q.x,.15,px)*mix(1.,.55,step(.5,fract(q.y*.5))*step(1.5,lines));   // centre line, dashed on a full sheet
          r=max(r,kInk(au-goal,.025,px)*step(av,hv-1.));
          float b=kInk(au-blue,.15,px)*step(1.5,lines);
          // Circles: centre in blue, end zones in red with their hash marks, the dots between.
          b=max(b,kInk(length(q)-R,.025,px)*step(1.5,lines));
          vec2 c=vec2(au-face,av-dot2);
          r=max(r,kInk(length(c)-R,.025,px)*step(1.5,lines));
          r=max(r,(1.-smoothstep(.3-px,.3+px,length(c)))*step(1.5,lines));
          r=max(r,(1.-smoothstep(.3-px,.3+px,length(vec2(au-(blue-1.5),av-dot2))))*step(1.5,lines));
          // Goal crease: a light blue half disc on the goal line, ringed red.
          vec2 g=vec2(goal-au,q.y);
          float crease=step(0.,g.x)*(1.-smoothstep(1.83-px,1.83+px,length(g)));
          ice=mix(ice,vec3(.22,.38,.62),crease*.7);
          r=max(r,kInk(length(g)-1.83,.025,px)*step(0.,g.x));
          ice=mix(ice,navy,b*.9);ice=mix(ice,red,r*.9);
        }
        // The sheet is cleared: snow lies only in a drift against the boards and as a little dust where skates threw it.
        float dust=uSnow*(.04+.75*(1.-smoothstep(0.,1.2,edge)))*(.6+.6*kNoise(w*1.9));
        ice=mix(ice,vec3(.78,.81,.86),clamp(dust,0.,.9));
        kRough=mix(kRough,.8,clamp(dust,0.,1.));
        diffuseColor.rgb=ice;
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=kRough;")},e.customProgramCacheKey=()=>"rec-rink",e.name="rink",e}const Md=`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`,Sd=()=>{const e=[];for(const t of In)for(const a of t)e.push(new K(...Jc(a)));return e};function ns(e,t,{vertexPars:a="",vertex:o="",pars:s="",color:r="",rough:n="",uniforms:i={}}){e.onBeforeCompile=c=>{Object.assign(c.uniforms,i),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
${a}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${o}`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
${Md}
${s}
float gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`).replace("#include <color_fragment>",r).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gGlow;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);")},e.customProgramCacheKey=()=>"rec-"+t,e.name=t;const l={piece:"thing",build:"thing",surface:"land",paint:"marks"}[t];return l?fa(e,l):e}function $l(){const e={uScheme:{value:Sd()},uNight:he.uNight,uTime:he.uTime};return ns(new ha({vertexColors:!0}),"piece",{uniforms:e,vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${In.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${wd}`,vertex:`
      vTone=color;vClass=uv.y;vLocal=position;
      #ifdef USE_INSTANCING
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${In.length-1}.)+.5)*6+int(uv.x-.5)];
      #ifdef USE_INSTANCING_COLOR
      vTone*=instanceColor;
      #endif`,pars:"varying vec3 vTone;varying float vClass;varying vec3 vLocal;uniform float uNight;",color:`
      {
        float px=fwidth(vLocal.x)+fwidth(vLocal.y)+fwidth(vLocal.z);
        float broad=rNoise(vLocal.xz*2.1+vLocal.y*1.7);
        vec3 c=mix(vTone,vec3(dot(vTone,vec3(.3,.6,.1))),.12)*(.93+.14*broad)*.74;
        if (vClass<.5) {gRough=.62;}
        else if (vClass<1.5) {gRough=.42;gMetal=.35;}
        else if (vClass<2.5) {gRough=.36;c*=.97+.06*broad;}
        else if (vClass<3.5) {
          float g=rFine(vec2((vLocal.x+vLocal.z)*3.,vLocal.y*70.+vLocal.x*40.*step(abs(vLocal.y),-1.)),px*40.);
          float b=rFine(vec2(vLocal.x*55.,vLocal.z*55.+vLocal.y*3.),px*40.);
          c*=.84+.18*g+.14*b;gRough=.86;
        }
        else if (vClass<4.5) {gRough=.9;}
        else if (vClass<5.5) {c*=.86+.28*rFine(vLocal.xz*31.+vLocal.y*23.,px*22.);gRough=.94;}
        else if (vClass<6.5) {gRough=.8;}
        else if (vClass<7.5) {gRough=.25;gGlow=vTone*uNight*vec3(3.4,3.2,2.8);}  // lamp glass
        else {gRough=.9;}                                                    // flag cloth
        // Contact grime just above the ground.
        c*=mix(.72,1.,smoothstep(-.02,.22,vLocal.y));
        diffuseColor.rgb=c;
      }`})}function e1({instanced:e=!1}={}){const t=new ha({transparent:!0,depthWrite:!1,side:Ve,vertexColors:!1});return ns(t,e?"fabric-i":"fabric",{vertexPars:e?"attribute vec2 aVariant;varying vec3 vNet;":"attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;",vertex:e?`
      { vec3 sx=vec3(instanceMatrix[0].xyz),sy=vec3(instanceMatrix[1].xyz);
        vNet=vec3(uv.x*length(sx),uv.y*length(sy),floor(aVariant.x+.5)); }`:`
      vNet=vec3(uv,aPattern);vNetAt=(modelMatrix*vec4(position,1.)).xyz;vNetN=normalize(mat3(modelMatrix)*objectNormal);
      float far=distance(vNetAt,cameraPosition);
      // Range netting stands forty metres tall and is seen from as far as the tiles go.
      vFar=aPattern>6.5?1.-smoothstep(1900.,2600.,far):1.-smoothstep(255.,355.,far);`,pars:"varying vec3 vNet;"+(e?"":"varying vec3 vNetAt,vNetN;varying float vFar;"),color:`
      {
        float kind=floor(vNet.z+.5);
        vec2 p=vNet.xy;
        float cell=kind<.5?.055:kind<1.5?.045:kind<2.5?.12:kind<3.5?.018:kind<4.5?.06:kind<5.5?.02:kind<6.5?.115:.028;
        float wire=kind<.5?.1:kind<1.5?.16:kind<2.5?.045:kind<3.5?.2:kind<4.5?.08:kind<5.5?.5:kind<6.5?.15:.1;
        vec2 q=kind<.5?vec2(p.x+p.y,p.x-p.y)*.7071/cell:p/cell;
        vec2 w=fwidth(q);
        float a=1.-(1.-rLine(q.x,wire,w.x))*(1.-rLine(q.y,wire,w.y));
        vec3 tone=kind<.5?vec3(.42,.44,.45):kind<1.5?vec3(.02):kind<2.5?vec3(.85):kind<3.5?vec3(.025):kind<4.5?vec3(.03):kind<5.5?vec3(.02,.07,.045):kind<6.5?vec3(.012):vec3(.055,.058,.055);
        if (kind>6.5) {
          // Range netting: inch-square knotted mesh of dark twine, a heavier rope every 6 m up it. Seen along its length the
          // strands close up (a pane seen at a slant covers more), so a net reads as dark mesh near and as a haze far off.
          vec2 r=p/vec2(30.,6.1),rw=fwidth(r);
          a=max(a,max(rLine(r.x,.0008,rw.x),rLine(r.y,.004,rw.y)));
          ${e?"":"float c=abs(dot(normalize(cameraPosition-vNetAt),normalize(vNetN)));a=1.-pow(1.-a,1./max(c,.4));"}
          a=min(a,.48);
        }
        else if (kind>5.5) a=rLine(q.x,wire,w.x); else if (kind>4.5) a=.9;
        gRough=kind>6.5?.95:.55;gMetal=kind<.5?.4:0.;
        diffuseColor=vec4(tone,a${e?"":"*vFar"});
      }`})}function t1(){return ns(new ha({vertexColors:!0}),"build",{uniforms:{uSnow:he.uSnow,uIce:he.uIce,uNight:he.uNight},vertexPars:"attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;",vertex:"vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;",pars:"varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;",color:`
      {
        if (vBuild.y>0.) {
          float k=1.-smoothstep(vBuild.y*.72,vBuild.y,distance(vAt,cameraPosition));
          if (k<1. && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
        }
        float code=floor(vBuild.x+.5);
        vec2 p=vUvM;
        float px=max(fwidth(p.x),fwidth(p.y));
        vec3 c=vTone*(.94+.12*rNoise(p*.8+vAt.xz*.21));
        gRough=.7;
        if (code<.5) {}
        else if (code<1.5) {                               // vertical boards
          float b=p.x/.14;
          float id=floor(b),gap=rLine(b,.07,fwidth(b));
          c*=.82+.3*rHash(vec2(id,7.));
          c*=.88+.24*rFine(vec2(p.x*60.,p.y*2.2),px*45.);
          c*=1.-.62*gap;
          c*=mix(.72,1.,smoothstep(0.,.35,p.y));
          gRough=.9;
        } else if (code<2.5) {                             // concrete block
          vec2 q=p/vec2(.4,.2);
          q.x+=.5*mod(floor(q.y),2.);
          vec2 w=fwidth(q);
          float joint=max(rLine(q.x,.03,w.x),rLine(q.y,.06,w.y));
          c*=.93+.14*rHash(floor(q));
          c*=.93+.14*rFine(p*34.,px*28.);
          c*=1.-.3*joint;
          gRough=.95;
        } else if (code<3.5) {                             // vinyl: wide boards, smooth
          float b=p.x/.19;
          c*=1.-.28*rLine(b,.05,fwidth(b));
          gRough=.42;
        } else if (code<4.5) {gRough=.4;gMetal=.45;}       // galvanised
        else if (code<5.5) {                               // stone or concrete edge
          c*=.86+.28*rFine(p*26.,px*22.);
          c*=1.-.3*rLine(p.x/.6,.02,fwidth(p.x/.6));
          gRough=.85;
        } else if (code<6.5) {                             // planks running along uv.y, joints along x
          float b=p.x/.145;
          c*=.8+.34*rHash(vec2(floor(b),3.));
          c*=.88+.24*rFine(vec2(p.x*55.,p.y*2.4),px*40.);
          c*=1.-.7*rLine(b,.06,fwidth(b));
          gRough=.85;
        } else if (code<7.5) {                             // waterline tile
          vec2 q=p/.15,w=fwidth(q);
          c*=.8+.4*rHash(floor(q));
          c=mix(c,vec3(.55,.6,.6),max(rLine(q.x,.06,w.x),rLine(q.y,.06,w.y))*.7);
          gRough=.2;
        } else if (code<8.5) {                             // rough timber
          c*=.8+.35*rFine(vec2(p.x*3.,p.y*60.),px*45.);
          gRough=.92;
        } else if (code>12.5) {                            // lamp panel, sign face: lit after dark
          gRough=.35;gGlow=vTone*uNight*2.6;
        } else if (code>11.5) {                            // banked snow
          c=vec3(.78,.81,.86)*(.86+.2*rFine(vAt.xz*9.,px*9.))*(.92+.1*rNoise(vAt.xz*.8));
          gRough=.95;
        } else if (code>10.5) {                            // dasher boards: panel seams, puck marks low down
          c*=1.-.45*rLine(p.x/2.44,.006,fwidth(p.x/2.44));
          float puck=smoothstep(.62,.8,rNoise(vec2(p.x*3.1,p.y*7.)))*smoothstep(.85,.25,p.y)*smoothstep(.12,.3,px*0.+p.y);
          c*=1.-.35*puck*smoothstep(.08,.02,px);
          gRough=.45;
        } else if (code>9.5) {                             // clipped turf
          c*=.72+.5*rFine(vAt.xz*38.,px*38.);c*=.82+.34*rFbm(vAt.xz*1.6);
          gRough=.97;
        } else {                                           // stucco
          c*=.93+.14*rFine(p*24.,px*20.);
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`})}function Dd(){return ns(new ha({vertexColors:!0,roughness:1}),"surface",{vertexPars:"varying vec3 vTone,vAt;varying vec2 vKind;",vertex:"vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;",pars:"varying vec3 vTone,vAt;varying vec2 vKind;",color:`
      {
        vec2 w=vAt.xz;
        float px=max(sqrt(length(dFdx(w))*length(dFdy(w)))*1.3,1e-4),code=floor(vKind.x+.5);
        bool profiled=vKind.x>15.05 && vKind.x<15.45;
        float seed=profiled || code>100.?0.:vKind.y;
        float broad=rFbm(w*.13+seed),mid=rFbm(w*.9+seed);
        vec3 c=vTone;
        gRough=.9;
        if (code>100.) {                                  // roundabout truck apron
          vec2 q=vKind-vec2(128.,0.);
          float radius=length(q),sector=atan(q.y,q.x)*(24./6.2831853);
          float joint=rLine(sector,.012,min(.5,fwidth(sector)));
          float rim=1.-smoothstep(.016,.026+fwidth(radius),radius-1.);
          c*=1.16+.18*broad+.08*mid-.35*joint+.21*rim;
          c*=1.-.27*rBand(radius,1.026,1.034,fwidth(radius));
        } else if (code<0.) {                              // curb ramp: ten rows of flat-topped domes per 61 cm module
          vec2 panel=vec2(-1.-vKind.x,vKind.y),cell=panel/.061;
          vec2 d=(fract(cell)-.5)*.061,fw=fwidth(panel);
          float r=length(d),aa=max(.0005,.5*max(fw.x,fw.y)),fade=1.-smoothstep(.006,.017,aa);
          float top=1.-smoothstep(.006-aa,.006+aa,r),base=1.-smoothstep(.013-aa,.013+aa,r);
          float rim=1.-smoothstep(.017-aa,.017+aa,r);
          vec2 q=panel/.61;
          float joint=max(rLine(q.x,.012,fwidth(q.x)),rLine(q.y,.012,fwidth(q.y)));
          c*=(.92+.1*mid)*(1.-.58*joint)*(1.+fade*(.17*top-.14*(base-top)-.42*(rim-base)));
          // Rotate the radial slope into the walk's world frame using the local UV gradients.
          vec2 dx=dFdx(w),dy=dFdy(w),g=vec2(dot(d,dFdx(panel)),dot(d,dFdy(panel)));
          float det=dx.x*dy.y-dx.y*dy.x;
          vec2 radial=vec2(g.x*dy.y-g.y*dx.y,g.y*dx.x-g.x*dy.x)*sign(det)/max(abs(det),1e-10);
          gBump=vec3(radial.x,0.,radial.y)*(.7*fade*(base-top)/max(r,.001));
          gRough=.73-.22*top*fade;
        } else if (code==19.) {                           // playground pea gravel
          float stone=rFine(w*33.,px*33.)-.5,cluster=rFine(w*8.,px*8.)-.5;
          c*=.98+.16*(broad-.5)+.7*stone+.32*cluster;
          c*=1.+vec3(.13,.02,-.17)*cluster;
          gBump=vec3(stone,0.,cluster)*.28;gRough=1.;
        } else if (code<.5) {                             // acrylic court
          c*=.92+.14*broad;c*=.95+.1*rFine(w*46.,px*46.);
          c*=1.-.1*smoothstep(.62,.8,mid)*broad;
          gRough=.82;
        } else if (code<1.5) {                            // asphalt
          c*=.84+.26*broad;c*=.8+.4*rFine(w*55.,px*55.);
          float crack=smoothstep(.02,.0,abs(rFbm(w*.23+9.)-.5))*smoothstep(.3,.02,px);
          c*=1.-.35*crack;
        } else if (code<2.5) {                            // concrete, 1.5 m joints
          vec2 q=w/1.5,f=fwidth(q);
          c*=.9+.16*broad;c*=.95+.1*rFine(w*38.,px*38.);
          // Same anchors as the cuts. A few replaced panels stand out
          // from the smaller variations between consecutive pours.
          float pour=rHash(floor(q)),fade=1.-smoothstep(.16,.55,max(f.x,f.y));
          float seam=max(rLine(q.x,.018,f.x),rLine(q.y,.018,f.y));
          c*=1.+fade*(.069*(pour-.5)+.059*step(.946,pour)-.31*seam);
        } else if (code<3.5) {                            // pavers
          vec2 q=w/vec2(.3,.15);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.82+.36*rHash(floor(q)),fade);
          c*=1.-.45*max(rLine(q.x,.05,f.x),rLine(q.y,.08,f.y));
          c*=.92+.14*broad;
        } else if (code<4.5) {                            // brick
          vec2 q=w/vec2(.21,.105);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.78+.44*rHash(floor(q)),fade);
          c=mix(c,vec3(.3,.28,.25),max(rLine(q.x,.06,f.x),rLine(q.y,.1,f.y))*.7);
        } else if (code<5.5) {                            // flagstone
          vec2 q=w*1.35,id=floor(q),best=vec2(9.);vec2 pick=id;
          for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
            vec2 g=id+vec2(float(i),float(j)),o=g+.15+.7*vec2(rHash(g),rHash(g+17.3));
            float d=distance(q,o);
            if (d<best.x) {best.y=best.x;best.x=d;pick=g;} else best.y=min(best.y,d);
          }
          float far=smoothstep(.12,.5,px);
          c*=mix(.8+.4*rHash(pick),1.,far);
          c*=1.-.5*(1.-smoothstep(.03,.07,best.y-best.x))*(1.-far);
        } else if (code<6.5) {                            // raked soil
          c*=.88+.2*broad;c*=.9+.2*mid;c*=.86+.28*rFine(w*42.,px*42.);c*=.93+.14*rFine(w*8.,px*8.);
          gRough=.97;
        } else if (code<7.5) {                            // wood chips
          mat2 m=mat2(.82,-.57,.57,.82);
          float a=rFine(w*vec2(44.,15.),px*40.),b=rFine(m*w*vec2(14.,41.),px*38.),d=rFine(m*m*w*vec2(36.,17.)+7.,px*34.),e=rFine(w*6.3,px*7.);
          float top=max(a,max(b,d));
          c*=.42+.78*top+.22*e;c*=.84+.3*mid;
          // Coarser splinters and clusters remain legible after the fine
          // grain filters away. Both axes fade to the same median tint.
          float sliver=rFine(m*w*vec2(3.,13.),px*13.)-.5;
          float split=rFine(m*m*w*vec2(10.,2.7)+17.,px*10.)-.5;
          float warmth=rFine(w*2.5+13.,px*2.5)-.5;
          c*=1.+.43*sliver+.36*split+vec3(.25,.025,-.32)*(warmth+sliver);
          gRough=1.;gBump=vec3(a-b,0.,b-d)*.55*(1.-smoothstep(.008,.05,px))
            +vec3(sliver,0.,split)*.34;
        } else if (code<8.5) {                            // poured rubber
          float s=rFine(w*95.,px*95.);
          c*=.9+.12*broad;c*=.84+.32*s;c*=.94+.1*rFine(w*7.,px*7.);
          gRough=.92;
        } else if (code<9.5) {                            // sand
          c*=.9+.16*broad;c*=.9+.2*rFine(w*52.,px*52.);c*=.92+.14*rFine(w*9.,px*9.);
          gBump=vec3(rFbm(w*4.)-.5,0.,rFbm(w*4.+31.)-.5)*.35*smoothstep(.12,.02,px);
          gRough=1.;
        } else if (code<10.5) {                           // synthetic turf
          c*=.9+.16*mid;c*=.7+.6*rFine(w*70.,px*70.);c*=.9+.2*rFine(w*13.,px*13.);
        } else if (code<11.5 || code==18.) {              // mown grass, including golf rough
          float tuft=rFine(w*34.,px*34.)-.5;
          c*=.88+.2*broad;c*=1.+.4*tuft;c*=.92+.14*mid;
          c+=c*vec3(.16,.035,-.12)*(mid-.5);
          gBump=vec3(tuft,0.,mid-.5)*(.32*(1.-smoothstep(.015,.09,px)));
        } else if (code<12.5) {                           // gravel
          float s=rFine(w*30.,px*30.);
          c*=.68+.6*s;c*=.9+.16*broad;gRough=1.;
        } else if (code<13.5) {                           // deck boards
          // Boards lie across the way a walk runs, where that is given.
          float way=abs(vKind.y-.4)<.002?1.5708:vKind.y,b=dot(w,vec2(cos(way),sin(way)))/.145;
          c*=.82+.32*rHash(vec2(floor(b),3.))*smoothstep(1.,.3,fwidth(b))+.16*smoothstep(.3,1.,fwidth(b));
          c*=1.-.6*rLine(b,.06,fwidth(b));
        } else if (code<14.5) {c*=.95+.1*mid;gRough=.3;}
        else {                                            // close-mown turf, striped along its own direction
          vec2 dir=vec2(cos(seed),sin(seed)),across=vec2(-dir.y,dir.x);
          bool fair=code<15.5;
          float width=fair?5.2:code<16.5?1.5:2.1;
          float u=(profiled?vKind.y:dot(w,across))/width,fade=1.-smoothstep(.25,.9,fwidth(u));
          if (profiled) fade*=1.-smoothstep(15.1,15.4,vKind.x);
          float s=smoothstep(-.12,.12,abs(fract(u)-.5)-.25)*2.-1.;
          if (code>15.5 && code<16.5) {float t=dot(w,dir)/width;s=(s+(smoothstep(-.12,.12,abs(fract(t)-.5)-.25)*2.-1.))*.5;}
          // Reverse the sheen with the eye across successive mower passes.
          // On curved fairways recover the tangent from the fitted stripe field.
          vec2 dx=dFdx(w),dy=dFdy(w);
          vec2 grad=vec2(dFdx(u)*dy.y-dFdy(u)*dx.y,dFdy(u)*dx.x-dFdx(u)*dy.x);
          vec2 along=vec2(grad.y,-grad.x)*sign(dx.x*dy.y-dx.y*dy.x);
          vec2 look=cameraPosition.xz-w;
          float nap=clamp(dot(along,look)*inversesqrt(max(1.e-16,dot(along,along)*dot(look,look))),-1.,1.);
          c*=1.+s*fade*((fair?.045:.035)+nap*.055);
          float blade=rFine(w*(fair?46.:88.),px*(fair?46.:88.));
          c*=.9+.2*blade;c*=.91+.12*broad;c*=.95+.1*mid;
          c+=c*vec3(.17,.055,-.09)*(broad-.5);
          gBump=vec3(blade-.5,0.,mid-.5)*(.18*(1.-smoothstep(.012,.07,px)));
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`})}function Cd(){return ns(new ha({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"paint",{vertexPars:"attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",vertex:`
      vTone=color*color;vWear=uv.x;vAt=(modelMatrix*vec4(position,1.)).xyz;vCover=1.;vSoft=uv.y;
      float hw=abs(aSide.z);
      if (hw>0.) {
        float d=distance(vAt,cameraPosition);
        vec3 v=(vAt-cameraPosition)/max(d,.01),s=vec3(aSide.x,0.,aSide.y);
        float seen=length(s-dot(s,v)*v),need=.62*d/(projectionMatrix[1][1]*540.)/max(.07,seen),e=min(max(hw,need),hw*9.);
        transformed+=s*sign(aSide.z)*(e-hw);
        vCover=hw/e*(1.-smoothstep(420.,700.,d));
      }`,pars:"varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",color:`
      {
        float px=length(fwidth(vAt.xz));
        float n=rFbm(vAt.xz*1.7)*.6+rFine(vAt.xz*37.,px*37.)*.4;
        // Chalk on grass breaks up; court paint barely does. A fixed world pattern, fading to its mean.
        float keep=vWear<=0.?1.:mix(smoothstep(vWear-.25,vWear+.1,n),1.-vWear*.35,smoothstep(.1,.5,px));
        if (vWear>0. && keep<.3) discard;
        diffuseColor=vec4(vTone*(.94+.1*n),vCover);
        // Trodden patches thin out raggedly toward their rim.
        if (vSoft>.001) {float m=rFbm(vAt.xz*2.3);diffuseColor=vec4(vTone*(.8+.4*rFine(vAt.xz*23.,px*23.)),clamp((1.-vSoft)*(.55+.9*m),0.,1.)*(1.-smoothstep(300.,480.,distance(vAt,cameraPosition))));}
        gRough=.85;
      }`})}function Td(e={}){const t={uTime:e.uTime??e.time??{value:0}};return ns(new ha({roughness:.06,metalness:0}),"pool",{uniforms:t,vertexPars:"attribute vec4 aLaneFrame;attribute vec4 aLaneSize;varying vec4 vLane;varying vec4 vLaneSize;varying vec3 vAt;varying vec2 vPool;",vertex:"vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;",pars:"varying vec3 vAt;varying vec2 vPool;varying vec4 vLane;varying vec4 vLaneSize;uniform float uTime;",color:`
      {
        vec2 w=vAt.xz;
        float t=uTime*.35,px=length(fwidth(w));
        vec2 s=vec2(rNoise(w*1.9+t)+rNoise(w*4.3-t*1.3)*.5,rNoise(w*1.9+37.-t)+rNoise(w*4.3+11.+t*1.2)*.5)-.75;
        s*=smoothstep(.5,.04,px);
        vec3 eye=normalize(vAt-cameraPosition);
        vec3 down=refract(eye,normalize(vec3(s.x*.05,1.,s.y*.05)),.75);
        float depth=mix(.5,vPool.y,smoothstep(0.,3.2,vPool.x));
        vec2 f=w+down.xz/max(.18,-down.y)*depth;
        vec2 q=f/.3,g=fwidth(q);
        float grout=max(rLine(q.x,.05,g.x),rLine(q.y,.05,g.y));
        vec3 tile=vec3(.50,.70,.74)*(.96+.08*rHash(floor(q))*smoothstep(1.,.3,max(g.x,g.y)));
        tile=mix(tile,vec3(.62,.78,.8),grout*.5);
        vec2 axis=vLaneSize.zw,delta=f-w;
        vec2 lane=vLane.xy+vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x))/max(1.,vLaneSize.y));
        if(vLane.w>0. && lane.y>-.48 && lane.y<vLane.w-.52){
          float across=abs(fract(lane.y+.5)-.5);
          float end=vLaneSize.x-abs(lane.x);
          float aa=max(.012,fwidth(lane.y)*.55);
          float stripe=1.-smoothstep(vLane.z*.5-aa,vLane.z*.5+aa,across);
          float tee=(1.-smoothstep(.085,.165,abs(end-1.8)))*(1.-smoothstep(.44,.55,across*vLaneSize.y));
          tile=mix(tile,vec3(.080,.18,.24),.78*max(stripe*smoothstep(1.7,1.9,end),tee));
        }
        float path=depth/max(.2,-down.y)+depth;
        vec3 c=tile*exp(-vec3(.62,.115,.055)*path*1.25);
        // Sun through ripples
        vec2 bend=vec2(rNoise(f*1.3+3.),rNoise(f*1.3+21.))*1.4;
        float k1=abs(rNoise(f*3.1+bend+t)-.5),k2=abs(rNoise(f*3.7-bend-t*1.1+9.)-.5);
        float web=smoothstep(.16,.0,k1)*.6+smoothstep(.13,.0,k2)*.5;
        c*=.96+.17*web*smoothstep(.25,.03,px);
        c*=mix(.62,1.,smoothstep(0.,.35,vPool.x));
        diffuseColor.rgb=c*.95;
        gRough=.07;
        gBump=vec3(s.x,0.,s.y)*.045;
        #if NUM_RECT_AREA_LIGHTS > 7
        {
          // Closed for the season: a cover pulled over, and whatever has fallen on it.
          float shut=rectAreaLights[7].color.x;
          if (shut>.01) {
            vec3 tarp=vec3(.03,.075,.06)*(.85+.3*rFbm(w*.7))*mix(1.,.7,smoothstep(.6,.9,rFbm(w*1.9+4.)));
            float lie=snowCover(snowLie(vAt),snowField(w,px),1.,.4);
            tarp=mix(tarp,snowTone(w,.06),lie);
            diffuseColor.rgb=mix(diffuseColor.rgb,tarp,shut);
            gRough=mix(gRough,.85,shut);gBump*=1.-shut;
          }
        }
        #endif
      }`})}function Ed({uniforms:e={}}={}){return{recSurface:Dd(),recPaint:Cd(),recBuild:t1(),recFabric:e1(),recPool:Td(e),recRink:Ad()}}const Bd=6,kd=.79,Rd=.95,Yo=(e,t,a,o)=>e.x*t+e.y*a+e.z*o;function a1(e,t){return e===!0||t===!0?!0:e?.length?t?.length?e.concat(t):e:t?.length?t:!1}function Id(e,[t,a,o,s],{right:r,top:n,direction:i}){const l=Yo(r,t,a,o),c=Yo(n,t,a,o),f=Yo(i,t,a,o),d=e.half+s+e.texel*3,h=e.w+e.half+450;return Math.abs(l-e.x)<=d&&Math.abs(c-e.y)<=d&&f-s<=h&&f+s>=h-e.far}function _i(e,[t,a,o,s],{right:r,top:n,direction:i},l=0){const c=i.y;if(e.owed||!(c>.05))return!1;const f=Yo(r,t,a,o),d=Yo(n,t,a,o),h=Yo(i,t,a,o),u=kd*e.half-s-3*(l+e.texel);return Math.abs(f-e.x)>u||Math.abs(d-e.y)>u?!1:h-(s+Bd)/c-s*Math.sqrt(1/(c*c)-1)>=e.w+e.half+450-Rd*e.far}const Pd="fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))",o1=new WeakMap;function Gs(e,t){o1.set(e,t);const a=e.onBeforeCompile;e.onBeforeCompile=(s,r)=>{a?.(s,r),s.uniforms.dissolve={value:t},s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
varying float vDissolve;uniform float dissolve;`).replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying float vDissolve;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vDissolve<1. && vDissolve<=${Pd}) discard;`)};const o=e.customProgramCacheKey?.bind(e);return e.customProgramCacheKey=()=>`${o?o():""}|dissolve`,e}const $i=75,zd=125,e0=64,Js=44,Ld=6e3;function Fd(e){if(e.count<4)return[e];const t=new Map,{data:a}=e;for(let n=0;n<e.count;n++){const i=Math.floor(a[n*le]/e0)*8192+Math.floor(a[n*le+2]/e0);t.has(i)||t.set(i,[]),t.get(i).push(n)}const o=a.slice(0,e.count*le),s=[];let r=0;for(const n of t.values()){const i=r;for(const l of n)a.set(o.subarray(l*le,(l+1)*le),r++*le);s.push({...e,count:n.length,data:a.subarray(i*le,r*le)})}return s}class Nd extends Map{add(t){return this.set(t,!0),this}at(t,a,o,s,r){const n=this.get(t);n!==!0&&(n?n.push(a,o,s,r):this.set(t,[a,o,s,r]))}}const t0=new Jn,Od=new Ae,so=new K;function Ud(e,t){const a=e.box,o=e.ys,s=Math.max(0,a[0]-so.x,so.x-a[2]),r=Math.max(0,a[1]-so.z,so.z-a[3]),n=Math.max(0,o[0]-so.y,so.y-o[1]);return s*s+n*n+r*r<=t}function on(e,t,a,o){const s=e.prototypes?.[t],r=Math.max(Math.abs(a[o+4]),Math.abs(a[o+5]),Math.abs(a[o+6]));!s?.tall||s.wire||!Number.isFinite(r)||!e.fresh.at?e.fresh.add(t):e.fresh.at(t,a[o],a[o+1],a[o+2],s.tall*r+.5)}function Hd(e){const t=e.clone(),a=t.attributes.normal;if(a?.itemSize!==3||!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)return t;const o=a.array;for(let r=0;r<o.length;r++)if(o[r]!==0&&o[r]!==1&&o[r]!==-1)return t;const s=new Int8Array(a.count*4);for(let r=0,n=0;r<o.length;r+=3,n+=4)s[n]=o[r]*127,s[n+1]=o[r+1]*127,s[n+2]=o[r+2]*127;return t.setAttribute("normal",new xe(s,4,!0))}class xv{constructor(t,a,o={}){this.scene=t,this.prototypes=a,this.external=o,this.tiles=new Map,this.kinds=new Map,this.missing=new Set,this.dirty=new Set,this.fresh=new Nd,this.eye=null,this.sorted=null,this.view=!0,this.seen=null,this.unprimed=Object.keys(a)}add(t,a,o){const s=[];for(const r of a){const n=Object.entries(this.external).find(([l])=>r.kind.startsWith(l))?.[1];if(n){n.add(t,r,o);continue}if(!this.prototypes[r.kind]){this.missing.has(r.kind)||(this.missing.add(r.kind),console.warn("No prototype for",r.kind));continue}const i=this.prototypes[r.kind].range;for(const l of i&&i<600?Fd(r):[r]){const c=[1/0,1/0,-1/0,-1/0],f=[1/0,-1/0,0];for(let h=0;h<l.count;h++){const u=h*le,p=l.data[u],v=l.data[u+2],g=l.data[u+1];c[0]=Math.min(c[0],p),c[1]=Math.min(c[1],v),c[2]=Math.max(c[2],p),c[3]=Math.max(c[3],v),g>-5e4&&(f[0]=Math.min(f[0],g),f[1]=Math.max(f[1],g)),f[2]=Math.max(f[2],Math.abs(l.data[u+4]),Math.abs(l.data[u+5]),Math.abs(l.data[u+6]))}const d={...l,box:c,ys:f,near:!0,y:l.data[1]};this.eye&&(d.near=this.reach(d)<$i),s.push(d),this.packetChanged(d)}this.dirty.add(r.kind)}this.tiles.set(t,s)}packetChanged({kind:t,box:a,ys:o,count:s}){if(!s)return;const r=this.prototypes[t]?.tall,n=[(a[0]+a[2])/2,(o[0]+o[1])/2,(a[1]+a[3])/2,Math.hypot(a[2]-a[0],o[1]-o[0],a[3]-a[1])/2+(r??0)*o[2]+.5];!r||this.prototypes[t].wire||!n.every(Number.isFinite)?this.fresh.add(t):this.fresh.at(t,...n)}remove(t){for(const a of this.tiles.get(t)??[])this.dirty.add(a.kind),this.packetChanged(a);this.tiles.delete(t);for(const a of new Set(Object.values(this.external)))a.remove(t)}reach({kind:t,box:a}){const o=this.prototypes[t].range;if(!o)return-1/0;const s=Math.max(a[0]-this.eye[0],0,this.eye[0]-a[2]),r=Math.max(a[1]-this.eye[1],0,this.eye[1]-a[3]);return Math.hypot(s,r)-o}update(t){const{x:a,z:o}=t.position;if(!this.eye||Math.hypot(a-this.eye[0],o-this.eye[1])>12){this.eye=[a,o];for(const n of this.tiles.values())for(const i of n){const l=this.reach(i),c=i.near?l<zd:l<$i;c!==i.near&&(i.near=c,this.dirty.add(i.kind))}}this.sort();for(let n=0;n<4&&this.unprimed.length;n++){const i=this.unprimed.pop();this.kinds.has(i)||this.dirty.add(i)}const s=performance.now()+2.2;let r=8;for(const n of this.dirty){if(!r--||r<7&&performance.now()>s)break;this.dirty.delete(n),this.rebuild(n)}this.look(t)}look(t){t.updateMatrixWorld();const a=this.seen?.m??new Float64Array(32);a.set(t.matrixWorldInverse.elements),a.set(t.projectionMatrix.elements,16),this.seen={camera:t,m:a},t0.setFromProjectionMatrix(Od.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse)),so.setFromMatrixPosition(t.matrixWorld);for(const o of this.kinds.values()){const s=o.seen,r=o.packets;if(!r)continue;let n=s.dirty;for(let l=0;l<r.length;l++){const c=r[l],f=!this.view||!c.sphere||t0.intersectsSphere(c.sphere)&&(!o.fade2||Ud(c,o.fade2))?1:0;f!==s.shown[l]&&(s.shown[l]=f,n=!0)}if(!n)continue;s.dirty=!1;let i=0;for(let l=0;l<r.length;l++)if(s.shown[l]){const{at:c,count:f}=r[l];s.matrix.array.set(o.matrix.array.subarray(c*16,(c+f)*16),i*16),s.color.array.set(o.color.array.subarray(c*3,(c+f)*3),i*3),s.variant.array.set(o.variant.array.subarray(c*2,(c+f)*2),i*2),i+=f}s.count=i;for(const l of o.meshes)l.count=i;if(i)for(const l of[s.matrix,s.color,s.variant])l.clearUpdateRanges(),l.addUpdateRange(0,i*l.itemSize),l.needsUpdate=!0}}sees(t){const a=this.seen;if(!this.view||a?.camera!==t)return!1;const o=t.matrixWorldInverse.elements,s=t.projectionMatrix.elements;for(let r=0;r<16;r++)if(o[r]!==a.m[r]||s[r]!==a.m[16+r])return!1;return!0}wholeFor(t,a){const o=t.geometry;let s=!1;const r=()=>{const c=a();t.instanceMatrix=c.matrix,t.instanceColor=c.color,o.attributes.aVariant=c.variant,t.count=c.count,s=!0},n=()=>{if(!s)return;const c=a().seen;t.instanceMatrix=c.matrix,t.instanceColor=c.color,o.attributes.aVariant=c.variant,t.count=c.count,s=!1},i=t.onBeforeShadow,l=t.onAfterShadow;t.onBeforeShadow=function(...c){r(),i.apply(this,c)},t.onAfterShadow=function(...c){l.apply(this,c),n()},t.onBeforeRender=(c,f,d)=>{this.sees(d)||r()},t.onAfterRender=n,t.blank=c=>t.count===0&&this.sees(c)}sort(){const[t,a]=_c(),o=$c(),s=this.sorted;if(!Number.isFinite(t))return;const r=s?Math.hypot(t-s.x,a-s.y):1/0;if(!(s&&s.version===o&&r<Js*.7)){this.sorted={x:t,y:a,version:o};for(const[n,i]of this.kinds)i.heavy&&(this.dirty.add(n),(r>Js||s?.version!==o)&&this.fresh.add(n))}}rebuild(t){const a=[];let o=0;for(const h of this.tiles.values())for(const u of h)u.kind===t&&u.near&&(a.push(u),o+=u.count);const s=this.prototypes[t],r=s.parts??[s];let n=this.kinds.get(t);if(!n||n.capacity<o){if(n)for(const m of n.meshes)this.scene.remove(m),m.dispose(),m.geometry.dispose();const h=Math.ceil(Math.max(32,o)*1.5),u=new wa(new Float32Array(h*16),16),p=new wa(new Float32Array(h*3),3),v=new wa(new Float32Array(h*2),2),g={matrix:new wa(new Float32Array(h*16),16),color:new wa(new Float32Array(h*3),3),variant:new wa(new Float32Array(h*2),2),count:0,shown:null,dirty:!0};s.tall??=Math.max(...r.map(m=>(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere.radius+m.geometry.boundingSphere.center.length())))*1.6,n={capacity:h,matrix:u,color:p,variant:v,seen:g,count:0,casts:r.some(m=>m.castShadow),triangles:r.reduce((m,b)=>m+(b.castShadow?(b.geometry.index?.count??b.geometry.attributes.position.count)/3:0),0),meshes:r.map(m=>{const b=new jn(Hd(m.geometry),m.material,1);b.geometry.setAttribute("aVariant",g.variant);for(const[y,M]of[["wholeMatrix",u],["wholeColor",p],["wholeVariant",v]])b.geometry.setAttribute(y,M);return b.instanceMatrix=g.matrix,b.instanceColor=g.color,Object.assign(b,{frustumCulled:!1,castShadow:!!m.castShadow,receiveShadow:!0,matrixAutoUpdate:!1,renderOrder:m.renderOrder??0}),m.castShadow&&e2(b,()=>this.kinds.get(t)),this.wholeFor(b,()=>this.kinds.get(t)),this.scene.add(b),b})};const x=Math.max(...r.map(m=>o1.get(m.material)??1/0));n.fade2=Number.isFinite(x)?(x+1)**2:0,this.kinds.set(t,n)}const i=n.matrix.array,l=n.color.array,c=n.variant.array;let f=0;if(n.counts=null,n.heavy=n.casts&&o*n.triangles>Ld,n.heavy){const h=[0,0,0,0];for(const u of a){const[p,v,g,x]=u.box,m=Math.hypot(g-p,x-v)/2+s.tall+Js;u.map=t2((p+g)/2,u.y,(v+x)/2,m),h[u.map]+=u.count}a.sort((u,p)=>u.map-p.map),Object.assign(n,{counts:[h[0],h[0]+h[1],h[0]+h[1]+h[2]],at:a2(n.at),room:Js-4})}for(const h of a){if(h.at=f,f+=h.count,h.sphere!==void 0)continue;const[u,p,v,g]=h.box,[x,m,b]=h.ys,y=Math.hypot(v-u,m-x,g-p)/2+s.tall*Math.max(1,b)*1.42+.5;h.sphere=[u,p,v,g,x,m,y].every(Number.isFinite)?new uo(new K((u+v)/2,(x+m)/2,(p+g)/2),y):null}f=0,n.packets=a,n.seen.shown=new Uint8Array(a.length),n.seen.dirty=!0;for(const{data:h,count:u}of a)for(let p=0;p<u;p++,f++){const v=p*le,g=h[v+4],x=h[v+5],m=h[v+6],b=Math.cos(h[v+3]),y=Math.sin(h[v+3]),M=f*16;i[M]=b*(s.wire?1:g),i[M+1]=0,i[M+2]=-y*(s.wire?1:g),i[M+3]=0,i[M+4]=0,i[M+5]=s.wire?1:x,i[M+6]=0,i[M+7]=0,i[M+8]=y*m,i[M+9]=s.wire?x:0,i[M+10]=b*m,i[M+11]=0,i[M+12]=h[v],i[M+13]=h[v+1],i[M+14]=h[v+2],i[M+15]=1,l[f*3]=h[v+8],l[f*3+1]=h[v+9],l[f*3+2]=h[v+10],c[f*2]=h[v+7],c[f*2+1]=h[v+11]}n.count=o;const d=this.fresh.get(t);this.fresh.delete(t)&&n.casts&&(this.changed=a1(this.changed,d));for(const h of n.meshes)h.visible=o>0;if(o)for(const h of[n.matrix,n.color,n.variant])h.clearUpdateRanges(),h.addUpdateRange(0,o*h.itemSize),h.needsUpdate=!0}hide(t,a,o){for(const s of this.tiles.values())for(const r of s)if(r.kind===t)for(let n=0;n<r.count;n++){const i=n*le;if(Math.abs(r.data[i]-a)<.02&&Math.abs(r.data[i+2]-o)<.02)return on(this,t,r.data,i),r.data[i+4]=r.data[i+5]=r.data[i+6]=0,this.dirty.add(t),!0}return!1}hideWithin(t,{ring:a,y0:o,y1:s}){let r=1/0,n=1/0,i=-1/0,l=-1/0;for(const[f,d]of a)r=Math.min(r,f),n=Math.min(n,d),i=Math.max(i,f),l=Math.max(l,d);const c=.7;for(const f of this.tiles.get(t)??[])for(let d=0;d<f.count;d++){const h=d*le,u=f.data[h],p=f.data[h+1],v=f.data[h+2];if(u<r-c||u>i+c||v<n-c||v>l+c||p<o-1||p>s+6||!f.data[h+5])continue;let g=!1,x=1/0;for(let m=0,b=a.length-1;m<a.length;b=m++){const[y,M]=a[b],[D,w]=a[m],S=D-y,C=w-M,A=Math.max(0,Math.min(1,((u-y)*S+(v-M)*C)/(S*S+C*C||1)));M>v!=w>v&&u<(D-y)*(v-M)/(w-M)+y&&(g=!g),x=Math.min(x,Math.hypot(u-y-S*A,v-M-C*A))}!g&&x>c||(on(this,f.kind,f.data,h),f.data[h+4]=f.data[h+5]=f.data[h+6]=0,this.dirty.add(f.kind))}}changedAt(t,a,o=0){on(this,t,a,o)}stats(){return Object.fromEntries([...this.kinds].map(([t,a])=>[t,a.count]))}}const Gd={value:0};function Wd(){const e=new pt({color:"#ffffff"});return e.onBeforeCompile=t=>{t.uniforms.uUnder=Gd,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
uniform float uUnder;varying vec3 vBed;`).replace("#include <project_vertex>",`#include <project_vertex>
vBed=(modelMatrix*vec4(transformed,1.)).xyz;
if (uUnder<.5) gl_Position=vec4(2.,2.,2.,0.);`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vBed;
      float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        // Soft silt with ripples and darker organic patches; the same colour as the shore band's bed far off.
        vec2 w=vBed.xz;
        float broad=bNoise(w*.07)*.6+bNoise(w*.21+3.)*.4,ripple=.5+.5*sin(dot(w,vec2(.8,.6))*3.1+bNoise(w*.5)*4.);
        diffuseColor.rgb=mix(vec3(.105,.085,.058),vec3(.07,.062,.045),smoothstep(.35,.75,broad))*(.9+.14*ripple);
      }`)},e.customProgramCacheKey=()=>"water-deep-bed",e}const ze={c:"#eeeae0",s:7,m:W},Ee={c:"#f5f0df",m:W},de={c:"#273138",m:W},Z={c:"#bbc4c2",m:Y},yt={c:"#e0e3dd",m:Y},He={c:"#b08458",m:dt},Yt={c:"#968d79",m:Me},yo={c:"#eddec4",m:W},Oa={c:"#a98b65",m:W},Qa={c:"#5e7d87",m:Y},Yr={c:"#254961",m:W},s1={c:"#8b9daa",s:7,m:Me},Qd=e=>({c:e,m:sa});function Rs(e,t,a,o){const s=new Le;s.setAttribute("position",new Be(t.flat(),3)),s.setIndex(a),s.computeVertexNormals(),e.add(s,o)}function Ws(e,t,a,o,s=0){const r=e.parts.length,n=t[0].length;for(let i=0;i<n;i++){const l=[],c=[];for(const f of t){const d=l.length;l.push(f[i],f[(i+1)%n]),d&&c.push(d-2,d-1,d,d-1,d+1,d)}Rs(e,l,c,a[i])}if(s){const i=e.parts.slice(r),l=new K,c=new K;for(let f=0;f<n;f++){const d=i[(f+n-1)%n].attributes.normal,h=i[f].attributes.normal;for(let u=0;u<t.length;u++){l.fromBufferAttribute(d,u*2+1),c.fromBufferAttribute(h,u*2);const p=l.clone().add(c).normalize();l.lerp(p,s).normalize(),c.lerp(p,s).normalize(),d.setXYZ(u*2+1,l.x,l.y,l.z),h.setXYZ(u*2,c.x,c.y,c.z)}}}for(const[i,l]of[[t[0],!0],[t.at(-1),!1]]){const c=sc.triangulateShape(i.map(([f,d])=>new ne(f,d)),[]);Rs(e,i,c.flatMap(f=>l?f.reverse():f),o)}}function qa(e,t,a,{deck:o=Ee,inner:s=null,floor:r=.12,rail:n=de,stripe:i=Yr,liner:l=Ee,boot:c=a}={}){const f=t[0][0],d=t.at(-1)[0],h=t.map(([p,v,g,x,m,b=s?.85:.35,y=s?r:g])=>{const M=(p-f)/(d-f),D=-x,w=g-D,S=ta.smoothstep(M,.55,1)*Math.min((d-f)*.081,w*.52),C=(N,te)=>[N,te,p-S*Math.pow(Math.max(0,(g-te)/w),1.55)],A=Math.min(.032,w*.073),T=Math.max(-A,D+w*.12),B=D+(T-D)*.55,k=Math.max(y,D+w*.26),P=ta.clamp((k-B)/(g-B),0,1),O=Math.min(v*b*.9,(m*.98+(v*.98-m*.98)*P)*.93),R=m+(v-m)*.16,L=[C(m*.97,B),C(R,T),C(R+(v-R)*A/(g-T),T+A),C(v*.986,g-A*1.8),C(v,g-A*.65),C(v*.988,g),C(v*b,g+A*.24),C(O,k)];return[C(0,D),...L,...L.slice().reverse().map(([N,te,ve])=>[-N,te,ve])]}),u=[c,c,i,a,n,n,o,l];return Ws(e,h,[...u,s??o,...u.slice().reverse()],a),(e.lids??=[]).push(h.map(p=>{(p.length-1)/2;const v=p[7];return[Math.abs(v[0]),v[1]-.012,v[2]]}).filter(p=>p[0]>.02)),h}function br(e,t,a,o=.006){const[s,r,n]=e[3].map((i,l)=>i+(e[4][l]-i)*a);return[t*(s+o),r,n]}function Se(e,t,a,{x:o=0,side:s=a,bevel:r=.17,soften:n=.64}={}){const i=t.map(([l,c,f,d,h=0])=>{const u=d-f;return[[-.78*c,f],[.78*c,f],[c,f+u*r],[c*.96,d-u*r],[c*(1-r),d],[-c*(1-r),d],[-c*.96,d-u*r],[-c,f+u*r]].map(([p,v])=>[o+h+p,v,l])});Ws(e,i,[s,s,s,a,a,a,s,s],a,n)}function Ze(e,t,a,o,s=yt,r=5){e.bar(t,a,o,s,r,!0)}function Mt(e,t,a,o=yt,s=5){const r=t.map(d=>new K(...d)),n=[],i=[];let l=new K(0,1,0);const c=r[1].clone().sub(r[0]).normalize();Math.abs(l.dot(c))>.9&&l.set(1,0,0);for(let d=0;d<r.length;d++){const h=r[Math.min(r.length-1,d+1)].clone().sub(r[Math.max(d-1,0)]).normalize();l.addScaledVector(h,-l.dot(h)).normalize();const u=new K().crossVectors(h,l);for(let p=0;p<s;p++){const v=p*2*Math.PI/s,g=d*s,x=(p+1)%s;n.push(r[d].clone().addScaledVector(l,a*Math.cos(v)).addScaledVector(u,a*Math.sin(v)).toArray()),d&&i.push(g-s+p,g-s+x,g+p,g-s+x,g+x,g+p)}}const f=(r.length-1)*s;for(let d=1;d<s-1;d++)i.push(0,d+1,d,f,f+d,f+d+1);Rs(e,n,i,o)}function es(e,t,a,o,s=1){e.box(.079*s,.036*s,.21*s,t,a+.018*s,o,yt),e.box(.054*s,.057*s,.085*s,t,a+.055*s,o,yt),e.beam([t,a+.09*s,o-.14*s],[t,a+.09*s,o+.14*s],.048*s,.038*s,yt)}function jr(e,t,a,o,s=.15){e.torus(t,a,o,s,.016,de,{n:4,m:12,flat:!1});for(const r of[.35,2.79,4.71])Ze(e,[t,a,o+.024],[t+s*Math.cos(r),a+s*Math.sin(r),o],.012,Z,4)}function Ao(e,t,a,o,s=.5){function r(n,i){const l=n.map(([f,d,h,u,p])=>{const v=d/2,g=o+h,x=o+u,m=p;return[[-v+m,x],[-v,x+m],[-v,g-m],[-v+m,g],[v-m,g],[v,g-m],[v,x+m],[v-m,x]].map(([b,y])=>[t+b,a+f,y])}),c=e.parts.length;Ws(e,l.map(f=>f.map(([d,h,u])=>[d,-u,h])),[Oa,Oa,i,i,i,Oa,Oa,i],i,.9);for(let f=c;f<e.parts.length;f++){const d=e.parts[f],h=d.attributes.color;if(f<c+8)for(let u=0;u<4;u++){const p=u<2?.57:.9;h.setXYZ(u,h.getX(u)*p,h.getY(u)*p,h.getZ(u)*p)}d.rotateX(-Math.PI/2)}}r([[-.14,s*.87,.18,-.2,.065],[-.09,s,.24,-.23,.09],[-.036,s,.24,-.23,.09],[0,s*.9,.21,-.21,.08]],yo),r([[-.035,s*.89,-.135,-.255,.045],[.12,s,-.15,-.29,.045],[.32,s*.97,-.19,-.32,.045],[.37,s*.79,-.22,-.3,.033]],yo)}function fi(e,t,a,o,s=1){const r=(n,i,l=i)=>Se(e,n.map(([c,f,d,h])=>[a+c*s,f*s,o+d*s,o+h*s]),i,{x:t,side:l});r([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],de);for(const n of[-1,1])Rs(e,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]].map(([i,l,c])=>[t+n*l*s,o+c*s,a+i*s]),[0,1,2,0,2,3],Z);r([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],de),r([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],de),e.box(.34*s,.032*s,.47*s,t,o-.31*s,a-.055*s,de),r([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],de);for(let n=0;n<3;n++){const i=n*2.094;e.box(.09*s,.14*s,.04*s,t+.08*s*Math.sin(i),o-.45*s+.08*s*Math.cos(i),a-.27*s,Z,{rz:-i,ry:.4})}e.box(.18*s,.25*s,.21*s,t,o+.22*s,a+.2*s,Z)}function jo(e,t,a,o,s){const r=(i,l)=>i.map((c,f)=>c+(l[f]-c)*.32);Rs(e,[t,a,r(a,o),r(t,s)],[0,1,2,0,2,3],Qa);const n=e.parts.at(-1).attributes.color;for(let i=0;i<2;i++)n.setXYZ(i,n.getX(i)*.47,n.getY(i)*.55,n.getZ(i)*.59);Mt(e,[t,s,o,a],.021,Z,5),e.beam(t,a,.028,.027,de)}function di(e,t,a,o){for(const s of[-1,1])e.box(.09,.04,.15,s*t,a,o,yt),e.box(.073,.05,.1,s*t,a+.034,o,Qd(s<0?"#337b65":"#bb4737"))}function r1(e,t,a){for(const o of[-1,1]){const s=t.map(([r,n,i])=>[o*r,n+a,i]);Mt(e,s,.019),t.forEach(([r,n,i],l)=>{l%2===0&&Ze(e,[o*r,n,i],s[l],.016)})}}function Vd(e,t,a,o){Se(e,[[t-.2,a*.44,o-.09,o],[t-.12,a*.5,o-.11,o],[t+.24,a*.5,o-.13,o]],Ee);for(let s=-2;s<=2;s++)e.box(a*.165,.018,.32,s*a*.175,o+.01,t+.025,He)}function qd(e,t,a,o){const s=r=>a.map((n,i)=>(i===0?t:1)*(n+(o[i]-n)*r));for(const[r,n]of[[.12,.3],[.4,.79]])e.beam(s(r),s(n),.012,.027,Z)}function Yd(e){const t=qa(e,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],[-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],[1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.7,.31],[1.85,.79,.86,.19,.54,.67,.35],[2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],[2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],ze,{inner:Yt});for(const a of[-1,1]){Ao(e,a*.5,.83,-.35,.55),e.post(a*.5,.14,-.35,.57,.09,Z,5),e.box(.55,.061,.215,a*.5,.394,.12,Yt),Se(e,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],Ee,{x:a*.59}),jo(e,[a*1.08,.74,-.5],[a*1.02,.79,.63],[a*.91,1.15,.43],[a*.99,.82,-.42]),jo(e,[a*1.02,.79,.63],[a*.24,.83,.91],[a*.23,1.23,.61],[a*.91,1.15,.43]),Se(e,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],yo,{x:a*.45,side:Oa}),Mt(e,t.slice(1,-3).map(r=>br(r,a,.18,.009)),.018,Ee,4);const o=br(t[6],1,.67,.013),s=br(t[7],1,.68,.013);qd(e,a,o,s),es(e,a*.98,.59,-2.22,.85)}e.box(1.48,.1,.3,0,.35,-1.53,Ee),Ao(e,0,.81,-2,1.74),e.box(1.59,.57,.4,0,.425,-2,Ee),e.beam([.5,.76,.62],[.5,1.1,.21],.12,.12,de),jr(e,.5,1.1,.2),r1(e,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12),di(e,.27,.85,2.62);for(const a of[-1,1])e.box(.53,.1,.37,a*.68,.245,-2.8,He);fi(e,0,-2.82,.29,.9)}function jd(e){const t=qa(e,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],[-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.5,.23,.75,.8,.47],[1.37,.76,.55,.17,.56,.76,.48],[1.7,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],[2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],{c:"#a6ada4",s:7,m:1},{inner:Yt,rail:Z,stripe:Z,liner:Z});for(const a of[-1,1])for(const o of[.29,.61])Mt(e,t.slice(0,-1).map(s=>br(s,a,o)),.016,Z,5);e.box(.83,.18,.27,0,.57,-1.27,Yt),e.post(0,.27,-1.75,.46,.07,Z,8),Ao(e,.06,.86,-1.75,.48),Se(e,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1],[-.73,.24,.14,.83]],ze,{x:.16}),jo(e,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]),e.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.1,de),jr(e,.16,1.23,-1.26,.135),e.box(.42,.36,1.42,-.64,.306,-.34,Z),Se(e,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],Yt,{x:-.64}),e.box(.82,.024,.57,0,.496,1.29,Yt).box(.12,.015,.034,0,.52,1.12,Z),Ze(e,[-.35,.58,1.23],[-.35,.64,2.06],.026,de),e.box(.14,.12,.29,-.35,.64,1.27,de);for(const a of[-1,1])es(e,a*.79,.426,-2,.75),e.post(a*.86,.43,-1.48,.07,.044,de,7);fi(e,0,-2.33,.24,.82)}function Kd(e){for(const a of[-.91,.91]){const o=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]],s=new En(o.map(r=>new ne(...r)),12);s.rotateX(Math.PI/2).translate(a,.008,0),e.add(s,Z);for(const r of[-2,-.2,1.68])e.box(.31,.28,.16,a,.407,r,Z)}Se(e,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],Yt,{side:Z});const t=(a,o)=>{const s=o[0]-a[0],r=o[1]-a[1],n=Math.hypot(s,r),i=(c,f,d=0)=>[a[0]+s*c+d*r/n,f,a[1]+r*c-d*s/n],l=Math.ceil(n/1.4);e.beam(i(0,.735),i(1,.735),.032,.028,Z),e.beam(i(0,1.26),i(1,1.26),.041,.04,Z);for(let c=0;c<l;c++){const f=Math.min(.09/n,.1),d=c/l+f,h=(c+1)/l-f,u=[i(d,.717,.018),i(h,.717,.018),i(d,.99,.018),i(h,.99,.018),i(d,1.025,.026),i(h,1.025,.026),i(d,1.055,.018),i(h,1.055,.018)],p=new Le;p.setAttribute("position",new Be(u.flat(),3)),p.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]),p.computeVertexNormals(),e.add(p,ze),e.beam(i(c/l,.615),i(c/l,1.26),.04,.042,Z)}};for(const a of[-1,1]){const o=a*1.17;t([o,-2.65],[o,-.24]),t([o,.43],[o,2.13]),t([o,2.13],[a*1.01,2.53]),t([a*1.01,2.53],[a*.32,2.6]),t([o,-2.65],[a*.92,-2.83]),t([a*.92,-2.83],[a*.36,-2.83]);for(const[r,n]of[[o,-.24],[a*.32,2.6]])e.box(.043,.65,.043,r,.945,n,Z);if(a<0){for(const r of[.71,1.2])e.beam([o+.07,r,-.25],[o+.13,r,-.84],.031,.034,Z);e.box(.031,.51,.034,o+.13,.955,-.84,Z),e.box(.065,.053,.075,o+.03,1.16,.43,de)}const s=a<0?.63:.94;e.box(.48,.48,1.64,a*.83,.85,s+.72,Ee),Se(e,[[s-.11,.18,1.08,1.15],[s,.26,1.06,1.17],[s+1.37,.26,1.06,1.17],[s+1.48,.19,1.09,1.17]],yo,{x:a*.84,side:Oa}),Se(e,[[s,.045,1.09,1.36],[s+.11,.082,1.08,1.43],[s+1.28,.082,1.08,1.43],[s+1.43,.049,1.1,1.37]],yo,{x:a*1.04});for(const[r,n,i]of[[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]])e.bar([a*1.16,1.23,r],[a*1.17,i,n],.023,Z,5)}Se(e,[[-2.56,1.05,2.3,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],s1),Se(e,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],Ee,{x:.69}),jr(e,.7,1.38,-.7),Ao(e,.7,1.19,-1.05,.52),e.post(.7,.61,-1.05,.47,.08,Z,6),Ao(e,-.39,1.1,-2.29,1.1),e.box(.98,.39,.47,-.39,.804,-2.29,Ee),fi(e,0,-3.32,.31,.87),di(e,.98,.63,2.69)}function Xd(e){qa(e,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],[-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],[2.85,1.19,1.53,.39,.82,.73,1.55],[3.4,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],[4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],ze,{inner:Yt}),Vd(e,-4.96,2.54,.41),e.box(2.41,.35,.52,0,.67,-4.64,Ee),Ao(e,-.15,1.83,-4.18,1.98),e.box(1.86,.72,.48,-.15,1.36,-4.1,Ee),Se(e,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],Ee);for(const t of[-1,1])Se(e,[[-2.05,.09,1.13,1.43,t*1.41],[-1.62,.15,1.13,1.61,t*1.38],[-.42,.15,1.18,1.83,t*1.35],[.63,.15,1.24,1.93,t*1.28]],Ee),jo(e,[t*1.37,1.85,.56],[t*.62,1.98,1.23],[t*.56,3.37,.4],[t*1.27,3.3,-.25]),jo(e,[t*1.42,1.48,-1.91],[t*1.37,1.85,.56],[t*1.27,3.3,-.25],[t*1.29,3.24,-1.36]),e.beam([t*1.4,1.14,-2.67],[t*1.25,3.31,-1.91],.13,.16,Ee),e.beam([t*1.641,.91,-.11],[t*1.536,1.03,1.18],.035,.14,Qa),e.beam([t*1.528,1.04,1.27],[t*1.419,1.1,1.88],.035,.11,Qa),es(e,t*1.38,1.01,-4);jo(e,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.4],[-.56,3.37,.4]),Se(e,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],Ee,{side:Yr}),Se(e,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],Ee),Ao(e,.6,2.28,.1,.6),e.box(.55,1.15,.46,.6,1.595,.1,Ee),Se(e,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],de,{x:.61}),e.box(1.32,.13,.85,.5,1.805,.46,Yt),e.box(.74,.18,.32,-.39,1.33,-3.74,Ee),jr(e,.6,2.55,.58),r1(e,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44),di(e,.38,1.63,4.51),Se(e,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],Qa)}const Zd={c:"#626363",m:6},Jd={c:"#252c31",m:4},wr={c:"#444b4d",m:4},_d={c:"#c2b29a",m:4},Ir={c:"#a97048",m:3};function $d(e){const t=[[-1.52,.38,-.13,.14,.145,.12,.17],[-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1],[-.44,.592,-.34,.25,.18,.205,.975],[-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],[.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.6,.28,.91],[.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.2,.61],[1.492,.163,-.057,.331,.36,.076,.399],[1.55,.003,.037,.321,.325,.001,.331]],a=t.map(([n,i,l,c,f,d,h])=>{const u=c-.065,p=Math.max(-.032,l+.04),v=ta.smoothstep(n,.39,1.54),g=(w,S)=>[w,S,n-.19*v*((c-S)/(c-l))**2*(S<c?1:0)],x=f+(.745-f)*ta.smoothstep(n,-.98,-.11)*(1-ta.smoothstep(n,.15,.87)),m=ta.smoothstep(n,.19,.87),b=ta.lerp(x+(.105-.095*v)*ta.smoothstep(n,-1.38,-.23),u+.046,m),y=ta.lerp(x,c+.105*(1-v),m),M=ta.lerp(x,h-.038*(1-v),m),D=[g(.77*i,l+(p-l)*.49),g(.89*i,p),g(.9*i,p+.027),g(i,u-.025),g(i*.995,u),g(i*.94,b),g(i*.81,y),g(Math.min(d+.022,i*.74),M),g(d,Math.max(h-.06*(1-v),x+.012)),g(d*.8,h)];return[g(0,l),...D,...D.slice().reverse().map(([w,S,C])=>[-w,S,C])]}),o=[Ee,Ee,Yr,Ee,de,ze,ze,Zd,de,ze],s=e.parts.length;Ws(e,a,[...o,ze,...o.slice().reverse()],Ee,.78);const r=new ot(ze.c);for(const n of[7,8,12,13]){const{uv:i,color:l}=e.parts[s+n].attributes;for(let c=0;c<t.length;c++)if(t[c][0]>=.68)for(const f of[2*c,2*c+1])i.setX(f,7),l.setXYZ(f,r.r,r.g,r.b)}Se(e,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],[-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],[.22,.065,.956,1.045]],Jd,{bevel:.32,soften:1}),Se(e,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.9,1.025]],ze,{side:de}),e.box(.17,.077,.018,0,1.239,.056,Qa,{rx:-.15});for(const n of[-1,1])e.bar([n*.1,1.29,.12],[n*.215,1.49,.07],.022,Z,5),Ze(e,[n*.21,1.49,.07],[n*.31,1.48,-.005],.03,de,6),e.bar([n*.25,1,.43],[n*.415,1.065,.38],.023,de,5),e.add(new Ts(1,7,3).scale(.1,.057,.067).translate(n*.414,1.087,.383),de),e.beam([n*.359,1.085,.321],[n*.47,1.092,.321],.01,.051,Qa)}function eh(e,t,a,o,s){for(const r of[-1,1])Mt(e,[[r*a,o,t],[-r*a*.82,o+.016,t+s],[r*a*.62,o+.012,t+2*s]],.009,de,4)}function th(e){qa(e,[[-1.64,.016,.19,-.08,.009,.4,.19],[-1.25,.19,.16,.045,.14,.6,.19],[-.75,.3,.16,.1,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],[-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.5,.355,.2,.158,.336,.53,.068],[.7,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.8,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],ze,{deck:ze,inner:ze,liner:ze,rail:ze,stripe:de,boot:ze});const t=[[.2,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];for(const o of[-1,1])Mt(e,t.map(([s,r,n])=>[s*o,r,n]),.021,de,5);for(const[o,s,r]of[[-.53,.2,.189],[.59,.113,.226]])Ze(e,[-s,r,o],[s,r,o],.021,de,5);Se(e,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],wr),e.box(.36,.15,.052,0,.14,-.34,wr,{rx:-.25});for(const o of[-1,1])e.beam([o*.185,.192,.3],[o*.14,.206,.47],.061,.035,wr);for(const o of[-1,1])Mt(e,[[o*.175,.293,.73],[-o*.155,.294,.87],[o*.13,.276,1.015]],.009,de,4);const a=new At(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);e.add(a,de)}function ah(e){qa(e,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],[-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],[.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],ze,{deck:Ee,rail:ze,stripe:ze,boot:ze}),Se(e,[[-1.36,.2,.078,.1],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.3,.091,.108],[.56,.22,.094,.104]],wr);for(const t of[-1,1])for(let a=0;a<6;a++)e.beam([t*.048,.11,-1.06+a*.23],[t*.275,.11,-.98+a*.23],.012,.008,Yt);eh(e,.66,.204,.112,.19),e.box(.055,.014,.14,0,.109,-.005,de),Se(e,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],de)}function oh(e){qa(e,[[-2.44,.018,.5,-.065,.009,.44,.48],[-2.12,.151,.4,.042,.084,.68,.24],[-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.3,.155,.33,.91,.035],[0,.46,.29,.17,.36,.91,.033],[.78,.437,.3,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],[2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],ze,{deck:He,inner:Ir,rail:He,liner:Ir,stripe:ze,boot:ze});for(const[t,a]of[[-1.5,.29],[1.2,.35]]){for(const o of[-.13,.13])e.box(a*2,.04,.045,0,.357,t+o,He);for(let o=-2;o<=2;o++)e.box(a*.29,.025,.24,o*a*.34,.365,t,Yt)}for(const[t,a]of[[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]){const o=[[0,.044,t],[a*.65,.053,t],[a*.84,.107,t],[a,.277,t]];for(const s of[-1,1])Mt(e,o.map(([r,n,i])=>[s*r,n,i]),.012,Oa,4)}for(const[t,a]of[[-1.5,.3],[1.2,.35]])for(const o of[-1,1])e.box(.036,.09,.22,o*(a-.038),.321,t,He);e.beam([-.422,.274,0],[.422,.274,0],.079,.033,He)}function a0(e,t=!0){qa(e,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],[-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],[1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],ze,{deck:He,inner:Ir,rail:He,liner:He,stripe:Ee});for(const[a,o,s]of[[-1.24,.57,.3],[-.15,.665,.36],[.92,.545,.32]]){e.box(o*2,.046,.245,0,s-.023,a,He);for(const r of[-1,1])e.beam([r*o*.7,.107,a],[r*o*.85,s-.048,a],.055,.084,He)}e.box(.92,.048,.15,0,.258,-.62,He),Se(e,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],yo,{side:Oa});for(const a of[-1,1])e.post(a*.69,.335,-.52,.061,.029,Z,6),e.torus(a*.69,.43,-.52,.037,.01,Z,{n:4,m:8,flat:!1}),t&&(Ze(e,[a*.33,.34,-1.41],[a*.32,.38,.63],.021,He,7),Se(e,[[.62,.021,.36,.4],[.77,.063,.36,.4],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],He,{x:a*.32}))}function sh(e){qa(e,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.7,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],[-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.8,.72,1.03,.46,.81],[.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.5,.46,.97],[3.55,.37,1,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],ze,{inner:He,stripe:Yr}),Se(e,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],de),Se(e,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],de),Se(e,[[-1.4,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],Ee);for(const o of[-1,1]){e.beam([o*.929,1.18,-1.03],[o*.906,1.19,.05],.025,.105,Qa),e.beam([o*.882,1.19,.19],[o*.773,1.13,.94],.024,.1,Qa),Se(e,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],He,{x:o*.7,side:Ee});const s=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];Mt(e,s.map(([r,n,i])=>[o*r,n+.44,i]),.012,yt,4);for(const[r,n,i]of s)Ze(e,[o*r,n,i],[o*r,n+.44,i],.014,Z,4);es(e,o*.79,.72,-3.62,.8),e.post(o*.99,.777,-1.32,.08,.086,Z,8,.052),e.post(o*.99,.857,-1.32,.045,.052,yt,8,.084);for(const r of[-.107,0,.107])e.box(.012,.011,1.24,o*.7+r,1.435,-2.29,Ir)}e.box(.71,.032,.47,0,1.39,-.93,He),e.box(.67,.3,.045,0,1.09,-1.412,He),Ze(e,[0,.56,-3.6],[.1,1.16,-2.92],.039,He,6),Ze(e,[.1,1.16,-2.92],[.42,1.49,-2.5],.018,Z,6),Ze(e,[0,1.34,.42],[0,9.46,.32],.052,Z,8),Ze(e,[0,2.12,.42],[0,2.21,-2.64],.049,Z);const a=[[-2.7,.045],[-2.42,.11],[-2.04,.1],[-2,.1],[-1.54,.155],[-1.12,.125],[-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]].map(([o,s])=>Array.from({length:8},(r,n)=>{const i=n*Math.PI/4;return[s*Math.cos(i),2.2+s*(1+Math.sin(i))*(1+(o+2.7)*.071),o]}));for(const[o,s]of a.slice(0,-1).entries()){const r=[2,5,8].includes(o)?_d:s1;Ws(e,[s,a[o+1]],Array(8).fill(r),r,.8)}for(const o of[[0,.72,-3.82],[0,1.06,4.01]])Ze(e,o,[0,9.43,.32],.011,yt,4);Ze(e,[0,1.21,3.94],[0,8.86,.58],.042,yo,6);for(const o of[-1,1]){const s=[o*.73,5.09,.37];Ze(e,[0,5.14,.37],s,.025,Z,5),Mt(e,[[o*1.26,.85,.24],s,[0,9.36,.32]],.011,yt,4)}}const Ln={c:"#82705e",s:7,m:3},o0={c:"#eee9de",s:7,m:4},Pr={c:"#bea983",m:4};function rh(e){for(const t of[-1,1]){e.box(.15,.06,.084,t,1.03,.115,yt),e.box(.053,.1,.06,t,1.09,.115,yt),e.box(.22,.055,.05,t,1.15,.115,Z),e.tube([[t,1.13,.115],[t*.92,1.06,.015],[t*.73,.83,-.36],[t*.53,.96,-1.25]],.018,Pr,{n:4,steps:6});const a=t*.85;e.bar([t,1.12,.11],[a,.84,-.103],.012,Pr,4),e.post(a,.2,-.103,.52,.064,{c:"#e0e4dc",m:2},8),e.post(a,.72,-.103,.12,.064,{c:"#2f4568",m:2},8,.029),e.post(a,.12,-.103,.08,.04,{c:"#2f4568",m:2},8,.064)}}function nh(e){e.lathe([[.113,0],[.106,.97]],Ln,11);const t=e.parts.at(-1).attributes.color;for(let a=0;a<t.count;a+=2)t.setXYZ(a,t.getX(a)*.42,t.getY(a)*.5,t.getZ(a)*.45);e.lathe([[.106,.908],[.116,.91],[.116,.931],[.106,.933]],Z,11),e.lathe([[.106,.966],[.119,.97],[.114,.99]],de,11),e.lathe([[.114,.99],[.037,1],[0,1]],Z,11)}function ih(e){const a=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],[.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]],o={c:"#ede9d7",s:7,m:2},s={c:"#be563a",m:2},r=a.map(i=>new ne(...i)),n=new En(r,28);for(const[i,l,c]of[[0,3,de],[3,6,o],[6,8,s],[8,11,o]]){const f=new En(r.slice(i,l+1),28);for(let d=0;d<=28;d++)for(let h=i;h<=l;h++){const u=d*r.length+h,p=n.attributes.normal;f.attributes.normal.setXYZ(d*(l-i+1)+h-i,p.getX(u),p.getY(u),p.getZ(u))}e.add(f,c)}e.torus(0,.386,0,.047,.012,yt,{n:6,m:16,flat:!1})}function lh(e){for(const s of[-1.45,1.45]){for(const r of[-2.2,2.2])e.box(.091,3.18,.091,s,.1,r,Z),e.box(.43,.048,.43,s,-1.47,r,Z),e.box(.115,.07,.115,s,1.665,r,de),Ze(e,[s,-.43,r],[s,.31,r*.6],.031,Z,4),Ze(e,[s,.28,r],[s*.47,.25,r],.035,Z,5);e.box(.095,.11,4.48,s,.21,0,Z),e.box(.15,.105,4.32,s*.43,.255,0,de,{rz:Math.sign(s)*.19})}for(const s of[-2.2,2.2])e.box(2.97,.12,.1,0,.021,s,Z);const t=1.54,a=1.28,o=2.2;e.box(.15,.21,.23,1.46,a,o,de),e.add(new ys(.37,.023,4,16).rotateY(Math.PI/2).translate(t,a,o),Z);for(let s=0;s<3;s++){const r=2.094*s;Ze(e,[t,a,o],[t,a+.37*Math.sin(r),o+.37*Math.cos(r)],.015,Z,4)}Ze(e,[t,a,o+.32],[t+.12,a,o+.32],.022,de,5)}function ch(e){const t=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.1],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.1],[1.46,2.96],[1.6,2.78]];for(const s of[-2.2,2.2])for(const r of[-1,1]){const n=r*1.425;e.post(n,1.54,s,1.17,.039,Z,8),e.post(n,1.56,s,.1,.065,Z,8),Ze(e,[n,2.37,s],[r*1.13,3.025,s],.024,Z,6)}for(const s of[-3.14,-2.2,0,2.2,3.14])Mt(e,t.map(([r,n])=>[r,n-.087,s]),.026,Z,6);for(const s of[-1.49,0,1.49])e.box(.052,.054,6.4,s,s===0?3.105:2.68,0,Z);function a(s){const r=s.flat(2),n=[],i=s[0].length;for(let c=0;c<s.length-1;c++)for(let f=0;f<i-1;f++){const d=c*i+f;n.push(d,d+i,d+1,d+1,d+i,d+i+1)}const l=new Le;l.setAttribute("position",new Be(r,3)),l.setIndex(n),l.computeVertexNormals(),e.add(l,o0)}const o=Array.from({length:13},(s,r)=>6.6*(r/12-.5));a(o.map(s=>t.map(([r,n])=>[r,n-.027*Math.cos(s*Math.PI/2.2)**2,s])));for(const s of[-1,1]){const r=Array.from({length:49},(n,i)=>{const l=6.6*(i/48-.5),c=2.57+.045*Math.cos(i*Math.PI/4);return[[s*1.6,2.78-.027*Math.cos(l*Math.PI/2.2)**2,l],[s*1.603,c,l]]});a(r),Mt(e,r.map(n=>n[1]),.009,o0,3)}}function fh(e){const t={c:"#304146",m:2};for(const a of[-.77,.77])e.box(.56,.39,2.19,a,-.005,0,t),e.box(.108,.21,2.36,a,.241,0,Ln);for(let a=0;a<14;a++)e.box(.163,.059,2.4,(a-6.5)*.17,.399,0,a%4===1?Ln:He);for(const a of[-1.16,1.16])e.box(2.38,.134,.08,0,.324,a,He);for(const a of[-1.155,1.155]){e.box(.09,.134,2.25,a,.324,0,He);for(const o of[-.75,.75]){const s=new rc(.065,.26,3,8).rotateX(Math.PI/2);e.add(s.translate(a*1.034,.305,o),de)}}for(const a of[-.225,.225])Mt(e,[[a,.427,.83],[a,.74,.83],[a,.84,.92],[a,.84,1.13],[a,.74,1.27],[a,-.53,1.27]],.023,yt,6);for(const a of[-.37,-.1,.17,.44])Ze(e,[-.225,a,1.27],[.225,a,1.27],.024,Z,5);es(e,.98,.43,-.94),es(e,-.98,.43,.77,.86);for(let a=0;a<3;a++){const o=new ys(.095+a*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);e.add(o.translate(.79,.438,-.68),Pr)}Mt(e,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,Pr,5)}const n1={runabout:Yd,pontoon:Kd,fishing:jd,rowboat:a0,jetski:$d,kayak:th,canoe:oh,paddleboard:ah,sailboat:sh,cruiser:Xd,rowed:e=>a0(e,!1),pile:nh,lift:lh,canopy:ch,raft:fh,buoy:ih,tackle:rh,stone(e){const t=new qo(1,4),a=t.attributes.position,o=new Map;e.add(t,{c:"#9e9585",s:7,m:vt});const s=t.attributes.color,r=new ot("#766f63"),n=new ot("#c8bdab"),i=[];for(let f=0;f<a.count;f++){const d=a.getX(f),h=a.getY(f),u=a.getZ(f),p=.94+.09*Math.sin(3*d+2*h-.7*u)+.065*Math.sin(4*u-3*h)+.033*Math.cos(6*d+4*u),v=Math.min(h*p,.72+.17*d-.19*u);a.setXYZ(f,d*p*.91+.15*h,v*.59-.12*d+.035*u,u*p*.69+.09*d*h);const g=.5+.5*Math.sin(19*h+8*d+2*Math.sin(3*u+2*d)),x=r.clone().lerp(n,.16*g+.28*g**6);s.setXYZ(f,x.r,x.g,x.b);const m=[d,h,u].map(b=>Math.round(b*1e5)).join(",");i.push(m),o.has(m)||o.set(m,new K)}t.computeVertexNormals();const l=t.attributes.normal,c=new K;for(let f=0;f<l.count;f++)o.get(i[f]).add(c.fromBufferAttribute(l,f));for(let f=0;f<l.count;f++)c.fromBufferAttribute(l,f).lerp(o.get(i[f]).normalize(),.88).normalize(),l.setXYZ(f,c.x,c.y,c.z)},reeds(e){s0(e,34,.62,1.5,.02,"#46561f","#76803a",3);for(let t=0;t<7;t++){const a=t*2.4,o=.12+.35*(t*37%10/10),s=Math.cos(a)*o,r=Math.sin(a)*o,n=1.28+.29*(t*5%7/6),i=.08+.15*(t%3),l=c=>[s*(1+c*i),n*c,r*(1+c*i)];e.bar(l(0),l(1.05),.006,{c:"#7d8446",m:pe},3),e.bar(l(.82),l(1),.019,{c:t%3?"#573b22":"#815435",m:pe},5,!0)}},cordgrass(e){s0(e,42,.8,.95,.018,"#566326","#8e8a4a",3)},lily(e){for(let t=0;t<9;t++){const a=t*2.39996,o=.16+.2*Math.sqrt(t)*.95,s=.15+.07*(t*53%10/10),r=new Es(s,10,.3,Math.PI*2-.5),n=r.attributes.position;for(let l=1;l<n.count;l++)n.setZ(l,.005+.007*Math.sin(l*2.1+a)+(l===1||l===n.count-1?.018:0));r.computeVertexNormals(),r.applyMatrix4(new Ae().makeRotationX(-Math.PI/2).premultiply(new Ae().makeRotationY(a*1.7)).premultiply(new Ae().makeTranslation(Math.cos(a)*o,.004*t%.015,Math.sin(a)*o))),e.add(r,{c:t%3?"#4d7a35":"#5f8a3e",m:pe});const i=r.attributes.color;i.setXYZ(0,i.getX(0)*.55,i.getY(0)*.67,i.getZ(0)*.55)}for(let t=0;t<5;t++){const a=t*2*Math.PI/5,o=new Ts(1,4,2).scale(.03,.078,.038).rotateZ(-.82).rotateY(-a);e.add(o.translate(.2+Math.cos(a)*.05,.067,.1+Math.sin(a)*.05),{c:"#efe6ea",m:pe})}e.ball(.2,.08,.1,.035,{c:"#e7bd4c",m:pe},5,4)}};function s0(e,t,a,o,s,r,n,i){const l=[],c=[],f=[],d=new ot(r),h=new ot(n),u=new ot("#b99a56"),p=new ot;for(let g=0;g<t;g++){const x=g*2.39996,m=a*Math.sqrt((g+.5)/t),b=Math.cos(x)*m,y=Math.sin(x)*m,M=o*(.62+.38*(g*71%17/17)),D=.18+.3*(g*29%11/11),w=x+g,S=l.length/3,C=g%7===2,A=C?u:h;for(let T=0;T<=i;T++){const B=T/i,k=D*B*B*M*(C?1.1:.6),P=s*(1-B*.92),O=b+Math.cos(w)*k,R=y+Math.sin(w)*k;if(p.lerpColors(d,A,B),l.push(O-Math.sin(w)*P,M*B,R+Math.cos(w)*P,O+Math.sin(w)*P,M*B,R-Math.cos(w)*P),c.push(p.r,p.g,p.b,p.r,p.g,p.b),T<i){const L=S+T*2;f.push(L,L+1,L+2,L+1,L+3,L+2)}}}const v=new Le;v.setAttribute("position",new Be(l,3)),v.setAttribute("normal",new Be(l.flatMap((g,x)=>x%3===0?[g*.5,.86,l[x+2]*.5]:[]),3)),v.setIndex(f),e.add(v,{c:"#ffffff",m:pe}),e.parts.at(-1).setAttribute("color",new Be(c,3))}const dh={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,tackle:135,stone:150,reeds:150,cordgrass:150,lily:110},Fn=new Set(["runabout","pontoon","fishing","rowboat","jetski","kayak","canoe","paddleboard","sailboat","cruiser"]),i1=new Map;function l1(e){const t=new Ot;return n1[e](t),(Fn.has(e)||e==="rowed")&&i1.set(e,t.lids??[]),t}function hh(e){return l1(e).build()}function uh(e){const t=i1.get(e)??l1(e).lids??[],a=[],o=[];for(const r of t){if(r.length<2)continue;const n=a.length/3;for(const[i,l,c]of r)a.push(-i,l,c,i,l,c);for(let i=0;i+1<r.length;i++){const l=n+i*2;o.push(l,l+2,l+1,l+1,l+2,l+3)}}if(!o.length)return null;const s=new Le;return s.setAttribute("position",new Be(a,3)),s.setIndex(o),s}function ph(e){return Gs(new Qr({colorWrite:!1,side:Ve}),e)}function vh(e){const t=$l(),a=t.onBeforeCompile;return t.side=Ve,t.onBeforeCompile=(o,s)=>{a(o,s),o.uniforms.uFloat=e,o.uniforms.uFloatIce=he.uIce,o.fragmentShader=o.fragmentShader.replace("diffuseColor.rgb=c;",`
      if (vClass>3.2 && vClass<3.3) {
        // The wet collar stays a few centimetres high on a tall pier.
        float band=1.-smoothstep(.015,.17,vLocal.y+.13*(broad-.5));
        c*=mix(vec3(1.),vec3(.41,.54,.43),band);
        gRough=mix(gRough,.46,band);
      }
      if (vClass>.5 && vClass<1.5 && vTone.b>1.85*vTone.r && vTone.g>1.5*vTone.r) {
        gRough=.115;gMetal=.78;c=mix(c,vec3(.31,.39,.42),.44);
      }
      if (vClass>4.5 && vClass<5.5) {
        vec2 grain=vec2(vLocal.x*.7+vLocal.z,vLocal.y-vLocal.x*.45);
        float mica=rFine(grain*116.,px*85.);
        c*=.77+.45*mica;
        c+=vec3(.075,.072,.065)*smoothstep(.62,.83,mica);
      }
      if (vClass>5.5 && vClass<6.5) {
        float pitch=(vLocal.z+.25*abs(vLocal.x))/.075;
        c*=1.-.4*rLine(pitch,.23,fwidth(pitch))*(1.-smoothstep(.28,.55,vLocal.z));
        gRough=mix(.82,.36,smoothstep(.28,.68,vLocal.z));
      }
      diffuseColor.rgb=c;`),o.vertexShader=o.vertexShader.replace("attribute vec2 aVariant;","attribute vec2 aVariant;uniform float uFloat,uFloatIce;").replace("vTone*=instanceColor;","vTone=uv.x>6.5?color*instanceColor:color;").replace("if (uv.x>.5) vTone=","if (uv.x>.5 && uv.x<6.5) vTone=").replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
        if (uv.y==5.) {
          float lean=.23*mod(floor(aVariant.x+.5),3.);
          objectNormal=normalize(vec3(normal.x,normal.y-lean*normal.x,normal.z));
        }
        #endif`).replace("#include <project_vertex>",`
        #ifdef USE_INSTANCING
        // Pile shafts use their free palette index for the signed distance
        // from foot to water. Keep hardware, dry posts and boats unchanged.
        if (aVariant.x<0. && uv.y==3.) {
          vClass=3.25;
          vLocal.y=position.y*instanceMatrix[1].y+aVariant.x;
        }
        if (uv.y==5.) transformed.x+=transformed.y*.23*mod(floor(aVariant.x+.5),3.);
        // Tackle has the hull's origin for ownership but stays on the dock.
        if (aVariant.y<0.) transformed.z-=aVariant.y;
        if (aVariant.y>0.) {
          float seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53,k=aVariant.y*(1.-smoothstep(.02,.45,uFloatIce));
          float roll=sin(uFloat*1.13+seed)*.028*k,pitch=sin(uFloat*.83+seed*1.7)*.016*k;
          transformed.y+=sin(uFloat*.95+seed*.6)*.035*k+transformed.x*roll+transformed.z*pitch;
          transformed.x-=transformed.y*roll;
        }
        #endif
        #include <project_vertex>`)},t.customProgramCacheKey=()=>"water-float",t}function gh(e){const t=new Map,a={};for(const o of Object.keys(n1)){const s=dh[o];if(!s)continue;t.has(s)||t.set(s,Gs(vh(e),s));const r=hh(o),n=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(o),i=Fn.has(o)?uh(o):null;i&&!t.has("lid"+s)&&t.set("lid"+s,ph(s)),a[`${Fn.has(o)?"boat":"water"}.${o}`]=i?{parts:[{geometry:r,material:t.get(s),castShadow:n},{geometry:i,material:t.get("lid"+s),castShadow:!1,renderOrder:.5}],range:s}:{geometry:r,material:t.get(s),range:s,castShadow:n}}return a}function mh(e,{mirror:t=!1}={}){return{waterDock:fa(t1(),"deck"),waterDeep:ci(e,{deep:!0,mirror:t}),bedDeep:Wd(),poolShell:new pt({color:"#8fb9c2"})}}function is(e,t,a=!1){if(!a){const o=ft([[e*1.2,-.29],[e*1.14,.08]],E.concrete,8,0,"top"),s=ft([[e*.79,.126],[e*.79,.174,E.iron],[e*.68,.21],[e*.66,.47],[e*.49,.56]],t,8,0,"top"),r=[];for(const n of[-1,1])for(const i of[-1,1])r.push(ft([[.021,.128],[.021,.157]],E.iron,5,0,"top").translate(n*e*.68,0,i*e*.68));return[o,s,...r,q(e*1.72,.05,e*1.72,t,0,.103,0),q(e*.57,.19,.021,E.iron,0,.333,e*.642),Ti(e*.49,.168,t,0,.333,e*.642+.012),Ti(.025,.015,E.black,0,.393,e*.642+.014)]}return[ft([[e*1.2,-.29],[e*1.14,.08]],E.concrete,8,0,"top"),q(e*1.72,.05,e*1.72,t,0,.103,0),...[-1,1].flatMap(o=>[-1,1].map(s=>Ga(.023,E.iron,0,0,0,6).rotateX(-Math.PI/2).translate(o*e*.68,.13,s*e*.68))),ft([[e*.72,.126],[e*.69,.48],[e*.49,.56]],t,8,0,"open"),q(e*.64,.19,.022,E.steel,0,.31,e*.66)]}function xh(e,t,a){const o=ft([[.13,0],[.18,.046],[.12,.12]],E.steel,6,0,"top").scale(1,1,1.85),s=ft([[.075,-.065],[.14,0]],E.lens,6,0,"both").scale(1,1,1.55);return[o,s].map(r=>r.scale(a,a,a).translate(0,e,t))}function c1(e,t,a=1,o=!0){const s=ft([[.16,0],[.215,.045,E.dark],[.21,.105],[.145,.17,E.galv],[.05,.185]],E.steel,10).scale(.94,1,1.82),r=ft([[.065,-.075],[.135,-.048],[.152,.004,"#bfbbab"]],E.lens,10,o?5:0).scale(.94,1,1.46);return[s,r].map(n=>n.scale(a,a,a).translate(0,e+.035,t))}function r0(e,t,a=!1){const o=e-.55,s=[...is(.235,E.galv),Qe(.114,.069,o-.43,E.galv,0,.48,0,10,0,!0),Bs([[0,o-.03,0],[0,o+.19,.14],[0,e+.08,t*.61],[0,e+.09,t-.12]],.054,E.galv,5,7)];return a?[...s,Wa(Br(.38,.12,.034),.82,E.steel,0,e+.075,t),q(.31,.035,.62,E.lens,0,e+.002,t,0,5),...[-.19,0,.19].map(r=>q(.38,.021,.035,E.dark,0,e+.135,t+r))]:[...s,...c1(e,t)]}function bh(){return[...is(.16,E.dark),Qe(.073,.046,4.42,E.dark,0,.49,0,8,0,!0),ft([[.05,4.86],[.13,4.94],[.15,4.98]],E.dark,6),Qe(.123,.19,.36,E.lens,0,5.15-.18,0,6,5,!0),...Array.from({length:6},(t,a)=>{const o=a*Math.PI/3,s=Math.sin(o),r=Math.cos(o);return Pe([s*.124,4.97,r*.124],[s*.19,5.33,r*.19],.014,E.dark,4)}),ft([[.219,5.328],[.228,5.356,"#786649"],[.083,5.495],[.035,5.51],[.016,5.56,"#98805a"]],E.dark,6)]}function wh(){const e=[Qe(.31,.295,1.12,E.concrete,0,-.36,0,12),q(.28,.045,.28,E.steel,0,.783,0),q(.16,7.13,.16,E.dark,0,4.356,0),q(.077,.24,.013,E.steel,0,1.08,.081),q(1.63,.095,.093,E.dark,0,7.916,0)];for(const t of[-.78,.78])e.push(Wa(Br(.44,.15,.03),.55,E.dark,t,7.89,0),q(.36,.035,.45,E.lens,t,7.81,0,0,5),...[-.13,0,.13].map(a=>q(.39,.023,.025,E.steel,t,7.974,a)));return e}function yh(){const e=[...is(.32,E.galv),Qe(.19,.116,15.25,E.galv,0,.47,0,10,0,!0),q(3.14,.13,.16,E.steel,0,15.64,0)];for(const t of[-1.21,-.61,0,.61,1.21])e.push(Pe([t,15.64,0],[t,15.81,.045],.046,E.iron,5),Vt(q(.52,.41,.18,E.dark),t,15.838,.114,.41,t*.1),Vt(q(.445,.325,.015,E.lens,0,0,.094,0,5),t,15.838,.114,.41,t*.1));return e}function Ah(){const e=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]],t=new At(1,1,1,7,e.length-1,!0).rotateZ(Math.PI/2),a=t.attributes.position;for(let i=0;i<a.count;i++){const[l,c,f]=e[Math.round((.5-a.getX(i))*(e.length-1))];a.setXYZ(i,-l,c+a.getY(i)*f,a.getZ(i)*f)}t.computeVertexNormals();const o=si(t,E.galv,9),s=Bs([[0,5.99,0],[0,6.55,.14],[0,6.91,.76],[0,6.91,1.59]],.066,E.galv,4,5),{position:r,normal:n}=s.attributes;for(let i=0;i<r.count;i++){const l=.029*Math.min(1,Math.max(0,r.getZ(i)/1.59));r.setXYZ(i,r.getX(i)-n.getX(i)*l,r.getY(i)-n.getY(i)*l,r.getZ(i)-n.getZ(i)*l)}return[...is(.29,E.dark,!0),ft([[.153,.47],[.143,1.26,E.dark],[.095,6.13]],E.galv,8,0,"open"),o,Qe(.13,.128,.25,E.dark,0,5.61,0,8),s,...xh(6.82,1.68,1.1),q(.43,.45,.26,E.dark,.2,2.94,.13),io(.355,.365,21,.2,2.94,.265),q(.43,.045,.18,E.black,.2,3.167,.31),q(.12,.23,.065,E.yellow,0,1.06,.15),Ga(.036,E.edge,0,1.045,.185),q(.4,.83,.27,E.steel,-.12,1.8,-.16),r2(.35,.74,.02,E.galv,-.12,1.8,-.306,"rludb")]}function Mh(){const e=[Wa(Br(.635,1.345,.082),.026,"#353c3b",0,0,-.11),Wa(Br(.372,1.108,.053),.245,"#ad7727"),Pe([0,.5,0],[0,.72,0],.047,E.steel,6),q(.15,.07,.14,E.galv,0,.696,0)];for(const[t,a]of[[.35,1],[0,2],[-.35,3]]){e.push(Ga(.162,E.black,0,t,.125,12),Ga(.14,"#252b2b",0,t,.135,14,a));const o=new At(.159,.164,1,7,1,!0,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2),s=o.attributes.position;for(let i=0;i<s.count;i++)s.setZ(i,s.getZ(i)>0?.115+.18*(s.getY(i)/.164+1)*.5:0);o.computeVertexNormals();const r=si(o,E.black),n=r.clone().scale(-1,1,1);e.push(r.translate(0,t,.131),n.translate(0,t,.131))}return e}function Sh(){return[...is(.16,E.dark,!0),Qe(.074,.062,3.17,E.galv,0,0,0,7),q(.49,.5,.24,E.dark,0,2.71,.15),io(.405,.415,21,0,2.71,.277),q(.48,.04,.22,E.black,0,2.97,.32),q(.12,.22,.07,E.yellow,0,1.07,.09),Ga(.038,E.edge,0,1.07,.13)]}function Dh(){return[...is(.28,E.dark,!0),Qe(.154,.092,6.95,E.galv,0,0,0,8),Qe(.13,.13,.16,E.dark,0,6.42,0,8),Qe(.12,.12,.08,E.steel,0,6.94,0,8)]}function _s({arms:e=!0,can:t=!1}={}){const a=[Qe(.174,.103,10.62,"#82786c",0,-.52,0,9),q(.09,.12,.27,E.steel,0,7.62,0),q(.07,.09,.28,E.iron,0,6.6,0),q(.07,.11,.3,E.iron,0,6.26,0),Pe([-.13,-.2,0],[-.13,7.52,0],.02,E.steel,4)],o=(s,r)=>a.push(ft([[.044,r-.135],[.067,r-.09],[.041,r-.063],[.051,r-.039],[.037,r-.002]],"#8a9c90",4,0,"top").translate(s,0,0));if(e){a.push(q(2.52,.14,.145,"#7b7063",0,9.105,0),...[-1,1].map(s=>Pe([0,8.53,.04],[s*.83,9.1,.045],.022,E.steel,4)));for(const s of[-1.1,-.45,.45,1.1])o(s,9.305)}else a.push(Qe(.03,.03,.18,E.iron,0,10.08,0,5)),o(0,10.36);return t&&a.push(ft([[.194,8.02],[.222,8.05],[.216,8.72],[.237,8.75],[.225,8.79]],"#9fa69d",7,0,"top").translate(.34,0,0),q(.18,.55,.1,E.steel,.15,8.42,0),Qe(.04,.032,.16,E.iron,.34,8.78,0,6),Pe([.34,8.95,0],[.05,e?9.1:10.1,0],.011,E.black,3),Pe([.42,8.5,.1],[.04,7.62,.1],.013,E.black,3)),a}function Ch(){return[Bs([[0,7.14,.1],[0,7.46,.5],[0,7.72,1.2],[0,7.74,1.86]],.032,E.galv,5,5),q(.1,.3,.05,E.steel,0,7.14,.13),...c1(7.62,2.02,.72)]}function Th(){return[Pe([0,8.85,.08],[0,-.15,3.9],.012,E.steel,4),Pe([0,2.3,2.84],[0,.1,3.79],.028,"#c6a854",5)]}function Eh(){const e=[];for(const t of[-1,1])for(const a of[-1,1])e.push(q(.42,.56,.42,E.concrete,t*2.4,-.14,a*2.4),Pe([t*2.4,.08,a*2.4],[t*.34,27,a*.34],.11,E.galv,5));for(const[t,a]of[[.1,5],[5,10],[10,15],[15,20],[20,25]]){const o=2.4-2.06*t/27,s=2.4-2.06*a/27;for(const[r,n,i,l]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])e.push(Pe([r*o,t,n*o],[i*s,a,l*s],.068,E.galv,4))}for(const[t,a]of[[21,5.5],[25,4]]){e.push(q(a*2,.16,.2,E.galv,0,t,0));for(const o of[-1,1])e.push(Pe([o*.64,t-1.56,0],[o*a,t,0],.084,E.galv,4),Qe(.094,.08,.63,E.iron,o*(a-.12),t-.64,0,6))}return e}function Bh(e){return{"lamp.street":e(r0(8.75,2.2),420),"lamp.highway":e(r0(11.9,3,!0),520),"lamp.residential":e(bh(),260),"lamp.lot":e(wh(),380),"lamp.flood":e(yh(),600),"signal.mast":e(Ah(),420),"signal.head":e(Mh(),420),"signal.span":e(Dh(),420),"signal.walk":e(Sh(),320),"pole.line":e(_s(),430),"pole.utility":e(_s({can:!0}),430),"pole.single":e(_s({arms:!1}),430),"pole.tap":e(_s({arms:!1,can:!0}),430),"pole.arm":e(Ch(),430),"pole.guy":e(Th(),160,!1),pylon:e(Eh(),1200)}}function kh(){const e=[q(1.92,.12,.12,E.galv,0,.39,-1.62),q(.13,.12,1.55,E.steel,0,.45,3.31),q(.16,.15,.28,E.black,0,.49,4.02),q(.08,.61,.09,E.galv,0,.76,2.64),Pe([-.99,.31,0],[.99,.31,0],.07,E.iron)];for(const o of[-1,1])e.push(q(.1,.14,3.15,E.galv,o*.78,.41,-.08),Pe([o*.78,.41,1.47],[0,.45,3.12],.075,E.galv,4),Pe([o*.84,.31,0],[o*1.06,.31,0],.31,E.rubber,12,.31,!1),Pe([o*1.06,.31,0],[o*1.08,.31,0],.17,E.edge,8,.17,!1),q(.3,.065,.87,E.steel,o*.95,.67,0),q(.2,.12,.07,E.red,o*.82,.44,-1.71),q(.11,.15,3.1,E.wood,o*.45,.55,-.04));const t=[[-.8,-1.54],[.8,-1.54],[.8,1.1],[.58,1.96],[0,2.56],[-.58,1.96],[-.8,1.1]],a=(o,s,r,n)=>Vt(Wa(o,s,n),0,r,0,Math.PI/2);e.push(a(t,.49,.86,"#e3e3d9"),a(t,.07,1.14,E.blue),a(t.map(([o,s])=>[o*.89,s*.91]),.022,1.18,E.dark));for(const o of[-1,.19,1.26])e.push(q(1.46,.09,.35,E.edge,0,1.23,o));return e}function Rh(e){const t=(i,l,c,f,d,h)=>[q(i+.055,l+.066,.115,E.dark,f,d,h-.059),io(i,l,c,f,d,h)],a=[];for(const i of[-1.22,1.22])a.push(Pe([i,-.51,-2.39],[i,2.46,-2.39],.037,E.galv,4),Vt(Wa([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,E.galv),i,0,0,0,-Math.PI/2),Pe([i,.47,-2.39],[i,.47,2.4],.027,E.galv,4));a.push(Pe([-1.22,.98,2.38],[1.22,.98,2.38],.035,E.galv,4),Pe([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,E.galv,4),...t(1.5,.42,Ka.corral,0,2.23,-2.32),io(1.5,.42,Ka.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));const o=-.4,s=.49,r=[[-.41,.94],[.38,.855],[.3,.58],[-.32,.58]];for(const i of[-1,1]){const l=o+i*s/2,c=Ei(r,31,0,0,0);a.push(Vt(c,l,0,0,0,-Math.PI/2),Vt(Ei(r.map(([d,h])=>[-d,h]),31,0,0,0),l,0,0,0,Math.PI/2));const f=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];a.push(Vt(Wa(f,.033,E.steel),l,0,0,0,-Math.PI/2));for(const d of[-.39,.32])a.push(Vt(ft([[.078,0],[.078,.041]],E.rubber,5,0,"top"),l,.075,d,0,0,-i*Math.PI/2))}for(const[i,l,c]of[[-.41,.94,-.32],[.38,.855,.3]]){const f=io(s,l-.58,31,0,0,0),d=f.attributes.position;for(let h=0;h<d.count;h++)d.getY(h)<0&&d.setZ(h,c-i);f.computeVertexNormals(),a.push(f.clone().scale(-1,1,1).translate(o,(l+.58)/2,i),f.translate(o,(l+.58)/2,i))}a.push(Pe([o-.28,.94,-.41],[o+.28,.94,-.41],.028,E.red,4,.028,!0));const n=Vt(Wa([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,"#b5b2a6"),0,0,0,0,Math.PI/2);return{"lot.accessible":e([n2(1.92,!0),q(.31,.46,.017,E.galv,0,1.75,.006),io(.31,.46,Ka.accessible,0,1.75,.016),ft([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],E.yellow,8).translate(0,0,-.03)],120),"lot.stop":e([n,...[-.68,.68].map(i=>Qe(.019,.019,.009,E.iron,i,.145,0,6)),...[-.46,.46].map(i=>Vt(q(.24,.009,.057,"#d5ba71"),i,.103,.094,1.13))],95,!1),"lot.trailer":e(kh(),190,!1),"lot.corral":e(a,170),"lot.menu":e([q(2.62,.42,.58,E.concrete,0,-.12,-.1),...[-.95,.95].map(i=>q(.13,1.05,.14,E.dark,i,.58,-.1)),...[-.88,0,.88].flatMap((i,l)=>t(.79,1.33,l===2?Ka.special:Ka.menu,i,1.66,.02)),q(2.76,.075,.46,E.dark,0,2.385,-.025),q(2.61,.091,.12,E.steel,0,1.18,-.164)],190),"lot.speaker":e([q(.49,.27,.43,E.concrete,0,-.075,0),q(.3,1.3,.23,E.dark,0,.71,0),Vt(q(.352,.052,.3,E.black),0,1.39,0,-.09),q(.24,.32,.018,"#606a6c",0,1.12,.122),...[0,1,2,3,4].map(i=>q(.177,.014,.013,E.black,0,1.03+i*.042,.137)),Ga(.03,E.edge,.072,.854,.118,8),q(.151,.08,.016,"#6f8a89",0,.723,.122)],120),"lot.clearance":e([Qe(.135,.13,.42,E.concrete,0,-.3,0),Qe(.082,.07,3,E.yellow,0,.095,0),Pe([0,3.02,0],[2.9,3.02,0],.055,E.yellow,8,.048,!1),Pe([0,2.64,0],[.57,3.02,0],.03,E.yellow,5),...[.7,2.2].map(i=>Pe([i,3,0],[i,2.82,0],.011,E.iron,4)),...t(2,.18,Ka.clearance,1.45,2.735,.042)],170),"lot.air":e([q(1.08,.39,.71,E.concrete,0,-.113,0),q(.6,1.32,.41,"#a3aba9",0,.756,0),q(.65,.106,.46,E.red,0,1.468,0),io(.445,.4,Ka.air,0,1.19,.208),Ga(.082,E.edge,0,.802,.207,10),Ga(.062,"#344545",0,.802,.209,10),Bs([[.29,.96,.08],[.48,.76,.17],[.47,.31,.2],[.34,.29,.2],[.31,.76,.16]],.024,E.black,7,5),Bs([[-.29,1,.08],[-.47,.72,.18],[-.48,.27,.2],[-.35,.28,.2],[-.31,.72,.15]],.031,E.rubber,7,5)],130),"lot.bollard":e([Qe(.134,.127,.26,E.concrete,0,-.22,0,10),ft([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],E.yellow,10),Qe(.087,.087,.055,"#eee2ac",0,.84,0,10,0,!0)],130)}}const Qs=e=>!!e?.length&&e.every(t=>/^(left|sharp_left|reverse)$/.test(t)),f1=e=>Ml(String(e))%1e3/1e3,Nn=(e,t)=>(e%t+t)%t,Is=e=>e.green+e.yellow+e.clear,zr=e=>e.reduce((t,a)=>t+Is(a),0),n0=[0,1].map(e=>({phase:e,left:!1,green:16,yellow:3.6,clear:1.6}));let d1=new Map;function Ih(e){const t=[];for(const a of[0,1]){const o=e.filter(c=>c.signal.phase===a);let s=1,r=9,n=0;for(const c of o)s=Math.max(s,c.count||1),r=Math.max(r,c.speed||0),n=Math.max(n,c.aadt||0);const i=r>17?2:1.6;o.some(c=>Qs(c.turns))&&t.push({phase:a,left:!0,green:s>=3?8:6,yellow:3,clear:i});const l=Math.min(30,12+2*(s-1)+(a?0:3)+Math.round(Math.min(5,n/6e3)));t.push({phase:a,left:!1,green:l,yellow:r>17?4.5:r>12?3.8:3,clear:i})}return t}function h1(e,t){let a=Nn(t+f1(e.node)*e.cycle,e.cycle);for(e.i=0;e.i<e.stages.length-1&&a>=Is(e.stages[e.i]);)a-=Is(e.stages[e.i++]);e.since=t-a,e.green=e.stages[e.i].green}function Ph(e,t){(t<e.time||t-e.time>2*e.cycle)&&h1(e,t),e.time=t;let a=e.stages[e.i];for(;t>=e.since+e.green+a.yellow+a.clear;)e.since+=e.green+a.yellow+a.clear,++e.i===e.stages.length&&(e.i=0,e.pending&&(e.stages=e.pending,e.cycle=zr(e.stages),e.pending=null)),a=e.stages[e.i],e.green=a.green,a.left||(e.green=Math.max(e.green,e.calls[a.phase]),e.calls[a.phase]=0);e.stage=a;const o=t-e.since;if(o>=e.green-2&&o<e.green&&e.green<a.green+6)for(const s of e.lanes){if(s.signal.phase!==a.phase||Qs(s.turns)!==a.left)continue;const r=s.cars[0];if(r&&s.length-r.s<Math.max(18,r.v*2.5)&&(r.v>1||s.cars.length>1)){e.green=Math.min(a.green+6,e.green+2);break}}e.color=o<e.green?"green":o<e.green+a.yellow?"yellow":"red"}function u1(e,t,a){return e.stage.phase===t&&e.stage.left===a?e.color:"red"}function zh(e,t,a,o,s){const r=d1.get(e),n=r?.stages??n0,i=r?.cycle??zr(n0);let l=Nn(a+f1(e)*i,i),c=0;if(r&&a>=r.since)if(l=a-r.since,c=r.i,l>=r.green+r.stage.yellow+r.stage.clear)l=Nn(l-r.green-r.stage.yellow-r.stage.clear,i),c=(c+1)%n.length;else return r.stage.phase!==t||r.stage.left!==o?"red":l<r.green?"green":l<r.green+r.stage.yellow?"yellow":"red";for(;l>=Is(n[c]);)l-=Is(n[c]),c=(c+1)%n.length;const f=n[c];return f.phase!==t||f.left!==o?s?0:"red":l<f.green?"green":l<f.green+f.yellow?"yellow":"red"}const Lh=(e,t,a,o=!1)=>zh(e,t,a,o,!1);function bv(e,t){const a=e.controller,o=Qs(e.turns);return a&&a.time===t?u1(a,e.signal.phase,o):Lh(e.signal.node,e.signal.phase,t,!!a&&o)}function wv(e){const t=new Map,a={};let o=-1,s=0;function r(c){const f=new Map;for(const d of e.list)if(d.signal&&d.control==="signal"){const h=d.signal.node;f.has(h)||f.set(h,[]),f.get(h).push(d)}for(const d of t.keys())f.has(d)||t.delete(d);for(const[d,h]of f){let u=t.get(d);const p=Ih(h);u?u.pending=p:(u={node:d,stages:p,cycle:zr(p),calls:[0,0],time:c},t.set(d,u),h1(u,c)),u.lanes=h;for(const v of h){v.controller=u;const g=p.find(m=>m.phase===v.signal.phase&&m.left===Qs(v.turns)),x=1800*Math.max(1,g.green-1)/zr(p);v.signalCapacity!==x&&(v.demandKey=null),v.signalCapacity=x}}o=e.rebuilt,s++}function n(c){o!==e.rebuilt&&r(c),d1=t;for(const f of t.values())Ph(f,c)}function i(c,f,d,h,u,p=1.2){let v=null,g=12;for(const M of e.nearby(c+d*u/2,f+h*u/2,25)){if(!M.controller||(e.at(M,M.stopAt||M.length,a),Math.abs(a.dx*d+a.dz*h)>.65))continue;const D=Math.max(0,Math.min(u,(a.x-c)*d+(a.z-f)*h)),w=Math.hypot(a.x-c-d*D,a.z-f-h*D);w<g&&(g=w,v=M)}if(!v)return!0;const x=v.controller,m=1-v.signal.phase,b=x.time-x.since,y=u/Math.max(.75,p)+1;return u1(x,m,!1)==="green"&&b<6&&x.green-b>=y?!0:(x.calls[m]=Math.max(x.calls[m],Math.min(45,Math.ceil(y)+6)),!1)}function l(){t.clear(),o=-1}return{nodes:t,update:n,canCross:i,clear:l,get revision(){return s}}}const fo=64,Lr=fo*fo,On=12,xa=new Float32Array(Lr*4),hi=new vo(xa,fo,fo,qt,go);hi.needsUpdate=!0;let i0,l0;function yv(e){let t=!1;if(i0!==e||l0!==e.revision){xa.fill(0),t=!0,i0=e,l0=e.revision;for(const a of e.nodes.values()){a.heads=[];const o=new Map;for(const s of a.lanes){const r=Ml(a.node+"|"+s.edge);let n=o.get(r);if(!n){const i=r&65535,l=(r>>>16)+1;let c=0;for(;c<On&&xa[4*((i+c)%Lr)+1];)c++;if(c===On)continue;const f=4*((i+c)%Lr);xa[f]=i,xa[f+1]=l,n={row:f,phase:s.signal.phase,allLeft:!0},o.set(r,n),a.heads.push(n)}Qs(s.turns)?xa[n.row+2]|=1<<s.index:n.allLeft=!1}for(const s of a.heads)s.allLeft&&(xa[s.row+2]|=32)}}for(const a of e.nodes.values())for(const o of a.heads){const r=(o.phase!==a.stage.phase||a.color==="red"?1:a.color==="green"?3:2)*(a.stage.left?-1:1);xa[o.row+3]!==r&&(t=!0,xa[o.row+3]=r)}t&&(hi.needsUpdate=!0)}const Fh=`
if (uv.x == -1. && uv.y>.5 && uv.y<4. && aVariant.x>=8.) {
  float lane=mod(aVariant.x,8.);
  float hi=floor(aVariant.x/8.);
  vKind=vec2(0.,-1.);
  for (int i=0;i<${On};i++) {
    float slot=mod(aVariant.y+float(i),${Lr}.);
    vec2 at=vec2(mod(slot,${fo}.),floor(slot/${fo}.));
    vec4 row=texture2D(uSignals,(at+.5)/${fo}.);
    if (row.y==0.) break;
    if (row.y!=hi || row.x!=aVariant.y) continue;
    bool arrow=mod(floor(row.z/exp2(lane)),2.)>.5;
    vKind=vec2(arrow?1.:0.,arrow==(row.w<0.)?-abs(row.w):-1.);
    break;
  }
}`;function Nh(){const e=i2(),t=new ha({vertexColors:!0,roughness:.55,metalness:.15});t.onBeforeCompile=r=>{r.uniforms.atlas={value:e},r.uniforms.clock=a,r.uniforms.uSignals={value:hi},r.uniforms.uNight=he.uNight,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
`+Bn+"uniform highp sampler2D uSignals;varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;attribute vec2 aVariant;").replace("#include <begin_vertex>",`#include <begin_vertex>
        if (uv.x == -1. && uv.y == 9.) transformed.x *= aVariant.x;
        if (uv.x <= -6.) {
          float slot = aVariant.x;
          if ((uv.x == -7. || uv.x == -9. || uv.x == -10.) && slot > .5) {
            float crown = max(0.,position.y-1.16);
            if (slot < 1.5) {
              transformed.x *= 1.16;
              transformed.y -= crown*.48;
            } else {
              transformed.x *= 1.22;
              transformed.y += smoothstep(1.025,1.15,position.y)*.075-smoothstep(.008,.068,crown)*.052;
              transformed.z *= 1.12;
            }
          }
          if ((uv.x == -9. && (slot < .5 || slot > 1.5)) || (uv.x == -8. && slot < 1.5)) transformed = vec3(0.,1.13,0.);
        }`).replace("#include <color_vertex>",`#include <color_vertex>
        if (uv.x == -7. && aVariant.x > .5)
          vColor.rgb *= aVariant.x < 1.5 ? vec3(2.35,2.24,2.02) : vec3(.52,.78,.74);
        if (uv.x == -6. && aVariant.x > 1.5) vColor.rgb *= vec3(.48,1.11,2.47);`).replace("#include <uv_vertex>",`#include <uv_vertex>
        vSheet=uv;vKind=aVariant;vOptic=vec2(position.x,position.y-(2.-uv.y)*.35);
        #ifdef USE_INSTANCING
        if (uv.x == -1. && uv.y == 5.) vOptic.x=lampTurn((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);
        #endif
        ${Fh}
        // The worker sends mph; the atlas stores the normal road speeds first.
        if (uv.x >= .5 && uv.x < .75 && uv.y >= 0. && uv.y < 1./${Xr}. && aVariant.x>0.) {
          float mph=clamp(floor(aVariant.x/5.+.5)*5.,10.,85.);
          float cell=mph<25.?22.+(mph-10.)/5.:mph<=55.?1.+(mph-25.)/5.:25.+(mph-60.)/5.;
          vSheet=vec2((mod(cell,4.)+fract(uv.x*4.))*.25,(floor(cell/4.)+fract(uv.y*${Xr}.))/${Xr}.);
        }`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
`+Bn+"varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;uniform sampler2D atlas;uniform float clock;uniform float uNight;").replace("#include <color_fragment>",`#include <color_fragment>
        if (abs(vSheet.x+3.)<.05) {
          vec2 punch=vec2(vSheet.x+3.,mod(vSheet.y+.0127,.0254)-.0127);
          float hole=.0048*(1.-smoothstep(.006,.016,fwidth(vSheet.y)));
          if (length(punch)<hole) discard;
        }
        if (vSheet.x>=0.) {
          vec4 ink=texture2D(atlas,vSheet);
          if (vSheet.x>.75 && vSheet.y>.875 && ink.a<.38) discard;
          diffuseColor.rgb=ink.rgb;
        }`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>.5 && vSheet.y<4.) {
          // Only stand-alone catalogue heads carry a preview clock.
          float s=mod(clock+vKind.y+vKind.x*21.2,42.4);
          float state=vKind.y<0.?-vKind.y:(s<16.?3.:s<19.6?2.:1.);
          float lit=abs(vSheet.y-state)<.25?1.:0.;
          if (vKind.y<0. && vKind.x>.5) {
            vec2 p=vOptic/.14;
            // Broaden the strokes as the lens approaches a few pixels.
            // Keep the arrow inside the selected lens at every distance.
            float pixel=clamp(fwidth(p.x),.05,.58);
            float stroke=.16+.22*pixel;
            float shaft=max(abs(p.y)-stroke,abs(p.x)-.77);
            float head=max(abs(abs(p.y)-p.x-.71)-1.34*stroke,p.x+.055);
            lit*=1.32*(1.-smoothstep(-.6*pixel,.6*pixel,min(shaft,head)));
          }
          // The dark lens reflects light under the visor. Only the
          // selected LEDs emit, with less drive after dark so the
          // film curve keeps red distinct from amber.
          vec3 hue=vSheet.y<1.5?vec3(1.,.004,.002):vSheet.y<2.5?vec3(1.,.36,.006):vec3(.008,1.,.29);
          float radial=length(vOptic)/.14;
          vec2 dots=fract(vOptic/.016+.5)-.5;
          float cells=mix(1.,1.-smoothstep(.20,.46,length(dots)),1.-smoothstep(.005,.013,fwidth(vOptic.x)));
          float optic=(1.-.38*smoothstep(.62,1.,radial))*(.79+.21*cells);
          diffuseColor.rgb=vec3(.006)+hue*(.012+.02*optic);
          totalEmissiveRadiance+=hue*lit*mix(2.65,.81,uNight)*optic;
        }
        // 5: lamp lenses, lit after dark. Boards in the fourth row of the sheet are lit from within.
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>4.5 && vSheet.y<5.5) totalEmissiveRadiance+=vec3(1.,.86,.66)*lampOn(vOptic.x,uNight)*3.2;
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`)},t.customProgramCacheKey=()=>"props";const a={value:0},o=new Map;function s(r,n,i=!0,l={},c=!1){const f=c?"glass":n;if(!o.has(f)){const d=t.clone();d.onBeforeCompile=t.onBeforeCompile,d.customProgramCacheKey=t.customProgramCacheKey,c&&Object.assign(d,{transparent:!0,opacity:.23,depthWrite:!1,side:Ve,forceSinglePass:!0,roughness:.18,metalness:.03}),o.set(f,Gs(c?d:fa(d,"thing"),n))}return{geometry:f2(r),material:o.get(f),range:n,castShadow:i,...l}}return{kinds:{...c2(s),...Bh(s),...l2(s),...Rh(s),...Object.fromEntries(Object.entries(d2).map(([r,{at:n,sag:i}])=>[r,s($s(n,i),300,!1,{wire:!0})])),"wire.contact":s($s([0],.06,.015,3),300,!1,{wire:!0}),"wire.trolley":s($s([-.3,.3],.06,.015,4),300,!1,{wire:!0}),"wire.hanger":s([Pe([0,0,0],[0,1,0],.013,E.black,3)],130,!1),"wire.span":s($s([0],.22,.012,5),300,!1,{wire:!0}),"pole.catenary":s(Oh(),430)},clock:a}}function Oh(){return[Qe(.13,.09,8.3,E.dark,0,0,0,8),Qe(.2,.2,.5,E.dark,0,0,0,8),Qe(.1,.06,.2,E.dark,0,8.3,0,6),q(.1,.1,.5,E.steel,0,7.35,.25)]}function $s(e,t,a=.014,o=8){const s=[];for(const[r,n=0,i=a]of e.map(l=>Array.isArray(l)?l:[l])){const l=[];for(let c=0;c<=o;c++){const f=c/o;l.push([r,n-t*4*f*(1-f),f])}for(let c=0;c<o;c++){const f=l[c],d=l[c+1],h=new Le;h.setAttribute("position",new xe(new Float32Array([f[0],f[1]+i,f[2],f[0],f[1]-i,f[2],d[0],d[1]-i,d[2],f[0],f[1]+i,f[2],d[0],d[1]-i,d[2],d[0],d[1]+i,d[2],f[0],f[1]+i,f[2],d[0],d[1]-i,d[2],f[0],f[1]-i,f[2],f[0],f[1]+i,f[2],d[0],d[1]+i,d[2],d[0],d[1]-i,d[2]]),3)),h.setAttribute("normal",new xe(new Float32Array(36).map((u,p)=>p%3===1?-1:0),3)),s.push(si(h,E.black))}}return s}const p1=360,Uh={mcdonalds:[7.3,"#c51823"],culvers:[4.8,"#064e99"],starbucks:[8.6,"#006241"],walgreens:[6.4,"#fffaf0"],cvs:[8,"#fffdf7"],dollargeneral:[9.2,"#ffda16"],subway:[5.6,"#006b37"],tacobell:[6.8,"#512182"],wendys:[5.4,"#c92337"],burgerking:[7,"#ffe8bc"],chickfila:[6.8,"#fffdf7"],walmart:[5.5,"#0955ac"],target:[5.4,"#fffdf8"],kwiktrip:[6,"#bf1227"],caseys:[5.3,"#bd1423"],shell:[3.5,"#ffcf0b"],speedway:[6.9,"#ca112a"],autozone:[6.9,"#fffdf7"],oreilly:[8.4,"#007339"],seveneleven:[5.9,"#fffdf7"],dunkin:[5,"#fffdf7"],arbys:[3.8,"#fffdf7"],kfc:[2.6,"#c8102e"],pizzahut:[5.6,"#b41525"],dominos:[6.1,"#075d96"]},Hh=Object.keys(Uh),Un=1024,v1=78,Fr=512,Nr=68,Or=420,ae="#fffdf7",je="#db1024",er="#ffca09",Zt="#201d1b",Ra="#00754a",g1='900 64px "Arial Black", Arial, sans-serif',To="italic "+g1,Eo='italic bold 64px "Brush Script MT", "Segoe Script", "URW Chancery L", cursive',tr="italic bold 64px Georgia, serif";function Gh(e,t,a){const o=(f,d,h,u,p)=>{e.fillStyle=p,e.fillRect(f,d,h,u)},s=(f,d,h,u,p)=>{e.beginPath(),e.ellipse(f,d,h,u,0,0,2*Math.PI),e.fillStyle=p,e.fill()},r=(f,d,h,u)=>s(f,d,h,h,u),n=(f,d,h=0)=>{const u=new Path2D(f);h?(e.strokeStyle=d,e.lineWidth=h,e.stroke(u)):(e.fillStyle=d,e.fill(u))},i=(f,d,h=4,u=16,p=92,v=68,g=g1)=>{e.save(),e.font=g;const x=e.measureText(f);e.translate(h,u),e.scale(p/(x.actualBoundingBoxRight+x.actualBoundingBoxLeft),v/(x.actualBoundingBoxAscent+x.actualBoundingBoxDescent)),e.fillStyle=d,e.fillText(f,x.actualBoundingBoxLeft,x.actualBoundingBoxAscent),e.restore()},l=f=>{for(const d of[1,-1])e.save(),e.translate(50,0),e.scale(d,1),f(),e.restore()},c=h2(t).text;if(t==="culvers"){s(50,50,50,49,ae),s(50,50,48,46,"#00549f"),a?i(c,ae,11,20,78,56,Eo):i("C",ae,21,16,61,65,Eo),n("M25 79 Q49 75 74 80 Q43 78 25 82Z",ae);return}if(a){switch(t){case"walgreens":case"chickfila":i(c,je,1,9,98,82,Eo);break;case"wendys":case"pizzahut":i(c,ae,2,10,96,80,Eo);break;case"arbys":i(c,je,2,11,96,78,tr);break;case"cvs":i("CVS",je,0,16,38,68),i("pharmacy",je,40,30,60,53);break;case"subway":i("SUB",er,1,17,43,66),i("WAY",ae,45,17,54,66);break;case"burgerking":i("BURGER KING","#ce3013");break;case"target":i(c,"#ce0019");break;case"speedway":i(c,ae,1,12,98,76,To);break;case"autozone":i(c,"#ed261b",0,16,99,68,To);break;case"dollargeneral":i(c,Zt,1,14,98,72);break;case"oreilly":i("O'Reilly",ae,1,8,62,84,tr),i("AUTO",ae,66,13,32,32),i("PARTS",ae,64,54,35,32);break;case"seveneleven":i("7",je,1,14,13,72),i("ELEVEN",Ra,16,18,83,64);break;case"dunkin":i("DUN","#ff6815",1,16,48,68),i("KIN'","#ed1685",50,16,49,68);break;case"shell":i(c,je);break;case"kfc":i(c,ae,2,13,96,74,tr);break;case"kwiktrip":i(c,ae,1,17,98,66,To);break;default:i(c,ae,1,16,98,68)}return}switch(t){case"mcdonalds":l(()=>n("M-5 89 C-5 42 5 3 23 3 C40 3 48 44 49 94 L36 94 C35 44 30 13 23 13 C16 13 7 47 6 89 Z",er));break;case"target":r(50,50,49,"#cf0017"),r(50,50,33,ae),r(50,50,16,"#cf0017");break;case"shell":n("M6 62 C-11 -13 111 -13 94 62 L72 80 L71 92 H57 L50 97 L43 92 H29 L28 80 Z","#dd1820"),n("M13 58 C1 -5 99 -5 87 58 L67 74 L64 85 H36 L33 74 Z","#ffd300"),l(()=>{for(const[f,d]of[[7,10],[20,15],[33,26],[41,42]])n("M3 78 L"+(f-3)+" "+d+" H"+(f+2)+" Z",je)});break;case"starbucks":r(50,50,49,ae),r(50,50,46,"#00754a"),l(()=>{n("M1 32 C25 27 10 65 33 73 M6 25 C31 23 16 53 40 60 M5 56 Q21 80 24 85",ae,4),n("M28 35 Q35 30 40 24 L40 39 Q47 45 41 57 Q32 53 28 35 M4 24 L15 17 L13 28 L0 27 Z",ae)}),n("M50 7 L53 14 L61 14 L55 19 L57 26 L50 22 L43 26 L45 19 L39 14 L47 14 Z",ae),s(50,43,11,14,ae),r(45,41,1.8,Ra),r(55,41,1.8,Ra),n("M46 49 Q50 52 54 49",Ra,1.7),n("M39 60 Q50 67 61 60 L68 89 Q50 99 32 89 Z",ae);break;case"walgreens":r(50,50,48,je),i("W",ae,10,18,80,64,Eo);break;case"cvs":n("M50 93 L3 46 V26 L22 7 H35 L50 22 L65 7 H78 L97 26 V46Z","#cd001b");break;case"dollargeneral":o(1,10,98,80,Zt),o(5,14,90,72,"#ffda16"),i("DG",Zt,9,22,82,56);break;case"subway":n("M0 25 L21 8 V18 H63 Q83 18 83 36 H66 Q66 32 60 32 H21 V43 Z",er),n("M100 75 L79 92 V82 H37 Q17 82 17 64 H34 Q34 68 40 68 H79 V57 Z",ae),n("M21 27 C16 58 84 40 78 75",er,14);break;case"tacobell":e.translate(50,50),e.rotate(-.33),n("M-43 25 Q-31 15 -29 -9 C-26 -51 25 -51 29 -9 Q32 13 43 25 Z",ae),s(0,25,44,12,ae),s(0,24,38,8,"#a77bd3"),r(0,29,12,ae),r(0,-38,6,ae);break;case"burgerking":r(50,50,49,"#ffe8bc"),n("M11 31 C14 -3 86 -3 89 31 Z M11 69 C14 103 86 103 89 69 Z","#ff8620"),i("BURGER","#ce3013",8,32,84,17),i("KING","#ce3013",12,51,76,17);break;case"wendys":case"kfc":{const f=t==="wendys",d=f?"#db252b":ae;if(!f){o(3,2,94,96,ae);for(const h of[7,78])o(h,2,15,96,je)}r(50,50,44,ae),r(50,45,34,Zt),r(50,44,32,d),f&&l(()=>{r(32,52,14,d),r(40,61,9,d),r(30,44,6,"#399acc")}),s(50,49,24,26,f?"#ffe2c0":ae),l(()=>{r(10,44,3,Zt),f?n("M0 20 Q13 38 25 36 L25 20 Z",d):(s(11,44,11,9,Zt),s(11,44,8,6,ae),r(10,44,2,Zt))}),n("M40 60 Q50 69 60 60",Zt,2.7),f||n("M26 60 Q50 47 74 60 Q50 57 26 60 M44 68 L50 80 L56 68Z",Zt),n("M28 74 L50 80 L72 74 L70 89 L50 83 L30 89Z",f?"#2695d1":Zt);break}case"chickfila":i("C",je,15,24,74,72,Eo),r(61,44,5,je);for(const[f,d,h]of[[24,22,5],[35,13,7],[52,10,8],[69,13,7]])r(f,d,h,je);n("M78 31 Q96 32 96 47 L80 43 Z",je);break;case"walmart":e.translate(50,50);for(let f=0;f<6;f++)e.rotate(Math.PI/3),n("M-5 -17 L-8 -40 Q-8 -49 0 -49 Q8 -49 8 -40 L5 -17 Q0 -14 -5 -17Z","#ffc220");break;case"kwiktrip":s(50,50,50,39,ae),s(50,50,46,34,je),i("KT",ae,14,29,70,42,To);break;case"caseys":n("M3 43 L17 20 L50 4 L83 20 L97 43 H90 V92 H10 V43Z",ae),n("M10 40 L21 24 L50 10 L79 24 L90 40 H85 V87 H15 V40Z",je),i("CASEY'S",ae,18,43,64,22);break;case"speedway":for(const f of[9,22,35,48,61,74,87])o(3,f,94,5,ae);i("S",je,13,5,74,90,To),i("S",ae,22,12,56,76,To);break;case"autozone":for(let f=0;f<5;f++)e.translate(13,0),n("M-12 82 L19 18 H28 L-3 82Z",f<3?"#ff7a10":"#ec2718");break;case"oreilly":r(50,50,47,ae),r(50,50,42,je),r(50,50,36,ae);for(const[f,d]of[[50,34],[36,52],[64,52]])r(f,d,13,Ra);n("M50 48 Q50 72 60 77",Ra,6);break;case"seveneleven":o(3,2,94,96,Ra),n("M12 9 H88 L82 90 H18Z",ae),n("M22 15 H78 V30 H22Z","#ff7a12"),n("M78 30 Q54 44 54 84 H34 Q34 53 57 30 Z",je),o(17,47,66,18,ae),i("ELEVEN",Ra,18,49,64,14);break;case"dunkin":n("M28 28 L37 94 H70 L78 28 Z","#ff7014"),n("M20 31 H84 L79 19 H25Z","#ed1685"),o(29,43,48,32,ae),i("D","#ff7014",33,48,18,22),i("D","#ed1685",53,48,18,22);break;case"arbys":n("M27 67 C30 -14 70 -14 73 67 Q97 66 96 78 C96 98 4 98 4 78 Q3 66 27 67Z",je,7),i("Arby's",je,15,57,70,19,tr);break;case"pizzahut":r(50,50,48,ae),r(50,50,44,je),n("M8 60 Q32 54 36 30 L65 25 Q70 49 93 53 Q58 76 8 60 M23 70 Q48 81 79 65 Q50 88 23 70Z",ae);break;case"dominos":e.translate(50,50),e.rotate(Math.PI/4),o(-24,-45,48,90,ae),o(-21,-42,42,40,"#e31937"),o(-21,2,42,40,"#006491");for(const[f,d]of[[0,-22],[-10,12],[10,32]])r(f,d,7,ae);break}}function Wh(){const e=document.createElement("canvas");e.width=e.height=Un;const t=e.getContext("2d");Hh.forEach((o,s)=>{for(const r of[!1,!0])t.save(),t.translate(s%2*Fr+(r?Fr-Or-5:5),Math.floor(s/2)*v1+5),t.scale((r?Or:Nr)/100,Nr/100),t.beginPath(),t.rect(0,0,100,100),t.clip(),Gh(t,o,r),t.restore()});const a=new pl(e);return a.colorSpace=at,a}function Qh(e){return Ta("chain-emblem",{uniforms:{...e,uMarks:{value:Wh()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:"attribute vec2 aVariant; varying vec2 vMark;",vertexMain:`
      float w=mix(${Nr}.,${Or}.,aVariant.y);
      vec2 cell=vec2(mod(aVariant.x,2.)*${Fr}.,floor(aVariant.x*.5)*${v1}.);
      vec2 corner=cell+vec2(mix(5.,${Fr-Or-5}.,aVariant.y),5.);
      vMark=(corner+vec2(uv.x,1.-uv.y)*vec2(w,${Nr}.))/${Un}.;
      vMark.y=1.-vMark.y;
      // Program warmup also draws a plain mesh with this material.
      #ifdef USE_INSTANCING
      vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #endif
    `,pars:"uniform sampler2D uMarks; varying vec2 vMark;",surface:`
      // Limit the last mip to avoid bleeding from adjacent signs.
      float level=min(4.,log2(max(.001,length(fwidth(vMark))*${Un}.*.65)));
      vec4 ink=textureLod(uMarks,vMark,level);
      float fade=1.-smoothstep(.68,1.,distance(vWPos,cameraPosition)/${p1}.);
      if (ink.a<.39 || fade<=bDither(gl_FragCoord.xy)) discard;
      diffuseColor.rgb=ink.rgb;
      gRough=.50;
      gEmissive=ink.rgb*(.23+uNight*1.4);
    `})}const Vh=`
varying vec2 vUV2;
varying vec2 vWallA;
${xl}
// Masonry cell: x id, returns (mortar coverage, cell id.xy, shade)
vec4 masonry(vec2 p,vec2 size,float joint,vec2 fw) {
  float row=floor(p.y/size.y);
  vec2 q=vec2(p.x+size.x*.5*mod(row,2.),p.y)/size;
  vec2 id=floor(q),f=q-id;
  vec2 t=joint/size;
  float mx=bLine(q.x,t.x,fw.x*1.7/size.x),my=bLine(q.y,t.y,fw.y*1.7/size.y);
  return vec4(1.-(1.-mx)*(1.-my),id,0.);
}
vec2 masonryBevel(vec2 p,vec2 size,float joint) {
  float row=floor(p.y/size.y);
  vec2 f=fract(vec2(p.x+size.x*.5*mod(row,2.),p.y)/size)*size;
  vec2 d=min(f,size-f),s=sign(f-size*.5);
  return s*(1.-smoothstep(joint*.35,joint*1.1,d));
}
`,qh=`
{
  float pk=floor(vWallA.y+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Joints are about a centimetre: their bevels vanish before they are thinner than a pixel.
  float joint=1.-smoothstep(.003,.0095,px);
  vec3 base=vTone;
  float large=bNoise(p*vec2(.17,.11)+seed*57.)*.6+(px<.5?bNoise(p*.77+seed*31.):.5)*.4;
  float fine=px<.03?bNoise(p*38.):.5;
  float tone=1.;
  gRough=.82;
  if (code<.5) {                                   // lap siding
    float e=seed<.45?.115:seed<.8?.15:.19;
    float y=p.y/e,f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float row=floor(y);
    float shadow=bStripe(y,.85,.985,w);
    tone*=1.-shadow*.56+.095*keep*(.5-f);
    tone*=1.+(bHash(vec2(row,seed*91.))-.5)*.079*keep;
    // Butt joints every few metres, staggered by course.
    float jx=(p.x+bHash(vec2(row,seed*17.))*3.66)/3.66;
    tone*=1.-bLine(jx,.0009,fw.x/3.66)*.22*keep*(1.-smoothstep(.004,.02,fw.x));
    gNm.y=keep*(.09-shadow*.3);
    tone*=1.+(fine-.5)*.03+(px<.02?(bNoise(vec2(p.x*3.,p.y*90.))-.5)*.035:0.);
    gRough=.62;
  } else if (code<1.5) {                           // brick
    vec2 size=vec2(.213,.0762);
    vec4 m=masonry(p,size,.0105,fw);
    float keep=1.-smoothstep(.16,.5,fw.y/size.y),kx=1.-smoothstep(.13,.45,max(fw.x/size.x,fw.y/size.y));
    float h=bHash(m.yz+seed*13.),h2=bHash(m.yz*1.7+4.+seed*9.);
    vec3 brick=base*(1.+(h-.5)*.5*kx)*mix(vec3(1.),vec3(1.08,.95,.88),(h2-.5)*kx);
    brick*=mix(1.,.62,step(.93,h2)*kx);
    brick*=1.+(fine-.5)*.22;
    vec3 mortar=mix(vec3(.36,.34,.31),base,.3);
    diffuseColor.rgb=mix(brick*.94,mortar*(.92+.16*fine),m.x*.78);
    vec2 bev=masonryBevel(p,size,.0105);
    gNm.xy=bev*.5*joint+vec2(0.,(fine-.5)*.12*keep);
    tone*=1.-m.x*.19*keep;
    tone*=.93+.14*large;
    // Corbelled courses catch a line of sun below masonry parapet caps.
    // Fade the relief before a course becomes narrower than a pixel.
    float drop=vWallA.x;
    if (drop<.85 && p.y>3.8) {
      float belt=bBand(drop,.24,.39,fw.y)+bBand(drop,.53,.61,fw.y);
      float recess=bBand(drop,.39,.49,fw.y)+bBand(drop,.61,.72,fw.y);
      tone*=1.+(.19*belt-.30*recess)*(1.-smoothstep(.06,.19,fw.y));
    }
    base=diffuseColor.rgb;
    gRough=.9;
  } else if (code<2.5) {                           // stucco
    float k1=1.-smoothstep(.008,.022,px),k2=1.-smoothstep(.004,.011,px);
    float n1=k1>0.?bNoise(p*47.):.5,n2=k2>0.?bNoise(p*104.):.5;
    tone*=1.+(large-.5)*.06+((n1-.5)*k1+(n2-.5)*k2)*.05;
    if (k1>0.) gNm.xy=vec2(n1-bNoise(p*47.+vec2(.4,0.)),n1-bNoise(p*47.+vec2(0.,.4)))*.3*k1+vec2(n2-.5,.5-n2)*.1*k2;
    gRough=.94;
  } else if (code<3.5) {                           // board and batten
    float e=.406,x=p.x/e,w=fw.x/e,keep=1.-smoothstep(.14,.45,w),f=fract(x);
    float bat=bBand(f,.43,.57,w);
    float edge=bBand(f,.57,.61,w)+bBand(f,.39,.43,w)*.35;
    tone*=1.-edge*.28*keep+bat*.03;
    gNm.x=keep*(bBand(f,.565,.59,w)-bBand(f,.41,.435,w))*.7;
    tone*=1.+(bHash(vec2(floor(x),seed*31.))-.5)*.03*keep;
    gRough=.68;
  } else if (code<4.5) {                           // ledge stone
    // Four course heights repeat, stones of differing length in each.
    float cy=fract(p.y/.56)*.56,base4=floor(p.y/.56)*4.;
    vec2 cr=cy<.1?vec2(0.,.1):cy<.27?vec2(.1,.17):cy<.4?vec2(.27,.13):vec2(.4,.16);
    float r0=base4+(cy<.1?0.:cy<.27?1.:cy<.4?2.:3.);
    vec2 size=vec2(.2+.22*bHash(vec2(r0,seed*7.)),cr.y);
    vec2 sp=vec2(p.x+bHash(vec2(r0,3.+seed))*3.,cy-cr.x);
    float qx=sp.x/size.x;
    vec4 m=vec4(1.-(1.-bLine(qx,.014/size.x,fw.x*1.7/size.x))*(1.-bLine(sp.y/size.y,.014/size.y,fw.y*1.7/size.y)),floor(qx),r0,0.);
    float h=bHash(m.yz+seed*3.),h2=bHash(m.yz*2.3+1.7),kx=1.-smoothstep(.16,.5,max(fw.x/size.x,fw.y/size.y)),keep=1.-smoothstep(.16,.5,fw.y/size.y);
    vec3 st=base*(1.+(h-.5)*.5*kx)*mix(vec3(.94,.98,1.06),vec3(1.1,1.,.86),mix(.5,h2,kx));
    st*=1.+((px<.04?bNoise(p*17.+m.yz*3.):.5)-.5)*.28;
    diffuseColor.rgb=mix(st,base*.5,m.x*.85);
    vec2 sf=vec2(fract(qx)*size.x,sp.y),sd=min(sf,size-sf);
    gNm.xy=sign(sf-size*.5)*(1.-smoothstep(.006,.022,sd))*.6*joint+((px<.04?vec2(bNoise(p*14.),bNoise(p*14.+7.)):vec2(.5))-.5)*.4;
    base=diffuseColor.rgb;
    gRough=.92;
  } else if (code<5.5) {                           // shakes
    float e=.178,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float x=(p.x+bHash(vec2(row,3.+seed*5.))*.7)/.16,id=floor(x),kx=1.-smoothstep(.16,.5,max(fw.x/.16,w));
    float h=bHash(vec2(id,row)+seed*23.);
    tone*=1.+(h-.5)*.16*kx;
    tone*=1.-bStripe(y,.84,.98,w)*.5;
    tone*=1.-bLine(x,.05,fw.x/.16)*.35*keep;
    gNm.y=.1*keep;
    gRough=.85;
  } else if (code<6.5) {                           // EIFS with reveals
    float n1=px<.025?mix(bNoise(p*55.),.5,smoothstep(.006,.025,px)):.5;
    float ry=bLine(p.y/1.22+.06,.018/1.22,fw.y/1.22),rx=bLine(p.x/3.05,.018/3.05,fw.x/3.05);
    float r=max(ry,rx);
    tone*=(1.+(n1-.5)*.07)*(1.-r*.42);
    gNm.xy=vec2(n1-.5,.5-n1)*.2;
    gRough=.92;
  } else if (code<7.5) {                           // ribbed metal
    float x=p.x/.305,w=fw.x/.305,f=fract(x),keep=1.-smoothstep(.25,.7,w);
    float up=bBand(f,.06,.12,w),down=bBand(f,.26,.32,w);
    float minor=bBand(f,.5,.53,w)+bBand(f,.75,.78,w);
    gNm.x=keep*(down-up)*.75;
    tone*=1.-keep*(down*.1+minor*.07)-.015;
    float lap=bLine(p.y/6.1,.004,fw.y/6.1);
    tone*=1.-lap*.2;
    tone*=1.+(bNoise(vec2(p.x*.5,p.y*.1))-.5)*.05;
    gRough=.42;
  } else if (code<8.5) {                           // tilt-up concrete
    float jx=bLine(p.x/7.6,.02/7.6,fw.x/7.6),jy=bLine(p.y/2.9+.02,.02/2.9,fw.y/2.9);
    float slab=bHash(vec2(floor(p.x/7.6),seed*67.));
    tone*=(1.-jx*.55-jy*.2)*(1.+(slab-.5)*.085);
    tone*=1.+(large-.5)*.09+(fine-.5)*.04;
    gNm.x=sign(fract(p.x/7.6)-.5)*jx*.38*joint;
    gRough=.9;
  } else if (code<9.5) {                           // painted block
    vec2 size=vec2(.406,.203);
    vec4 m=masonry(p,size,.011,fw);
    float keep=1.-smoothstep(.25,.75,fw.y/size.y);
    tone*=1.-m.x*.22*keep-.02;
    tone*=1.+(bHash(m.yz)-.5)*.05*keep+(fine-.5)*.08;
    gNm.xy=masonryBevel(p,size,.013)*.4*joint;
    gRough=.88;
  } else if (code<10.5) {                          // cast concrete
    // Repeating form boards, with recessed tie holes at the corners.
    vec2 form=vec2(2.44,1.22),q=p/form;
    float seam=max(bLine(q.x,.004,fw.x/form.x),bLine(q.y,.006,fw.y/form.y));
    vec2 tie=min(fract(q),1.-fract(q))*form-.18;
    float hole=(1.-smoothstep(.009,.022+px,length(tie)))*(1.-smoothstep(.009,.045,px));
    tone*=(1.+(large-.5)*.14+(fine-.5)*.1)*(1.-seam*.24-hole*.50);
    gNm.xy=tie*(hole*18.);
    gRough=.93;
  } else {                                         // fibre-cement panels
    vec2 size=vec2(1.22,2.44);
    vec2 q=p/size;
    float j=max(bLine(q.x+floor(q.y)*.5,.012/size.x,fw.x/size.x),bLine(q.y,.012/size.y,fw.y/size.y));
    tone*=1.-j*.5;
    tone*=1.+(bHash(floor(vec2(q.x+floor(q.y)*.5,q.y))+seed*5.)-.5)*.04;
    gRough=.6;
  }
  // Weather: rain streaks, splash above the foundation, soft shade tucked under the roof.
  float streak=bNoise(vec2(p.x*1.9,p.y*.11+seed*43.));
  float head=max(0.,vWallA.x);
  tone*=wallWeather(large,streak,p.y,head,px);
  float under=exp(-head*2.05);
  float toe=1.-smoothstep(0.,.44,p.y);
  gAO=1.-.5*under-.19*toe;
  tone*=1.-.19*under-.15*bBand(head,-.08,.055,px)-.08*toe;
  gRough=clamp(gRough+(large-.5)*.075,.36,1.);
  diffuseColor.rgb=base*tone;
  gNm=normalize(gNm);
}
`,Yh=e=>Ta("wall",{uniforms:e,vertexPars:`attribute vec2 aWall;
varying vec2 vWallA;
varying vec2 vUV2;
`,vertexMain:`vWallA=aWall;vUV2=uv;
`,pars:Vh,surface:qh}),jh=`
varying vec2 vUV2;
varying float vRoofA;
`,Kh=`
{
  float pk=floor(vRoofA+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Frame along the slope: gT across, gB up.
  float large=bNoise(p*(code>2.5?.098:.22)+seed*61.)*.62+bNoise(p*1.1+seed*17.)*.38;
  float tone=1.+(large-.5)*.23;
  gRough=.92;
  if (code<.5) {                                   // laminated shingles
    float e=.143,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.12,.42,w);
    float x=(p.x+bHash(vec2(row,seed*37.))*.9)/.17,id=floor(x),kx=1.-smoothstep(.14,.45,max(fw.x/.17,w));
    float h=bHash(vec2(id,row)+seed*11.),tab=step(.45,bHash(vec2(id,row)*1.31+seed*7.));
    float k=keep*kx;
    // Packs span several courses. Keep this larger change of value when
    // the individual cutouts have disappeared at driving distance.
    float pack=bHash(vec2(floor(p.x/.94+.5*mod(floor(y/2.),2.)),floor(y/2.))+seed*27.);
    float blend=1.-smoothstep(.23,.86,max(w*.5,fw.x/.94));
    tone*=.86+(h-.5)*.41*k+(pack-.5)*.19*blend;
    tone*=1.-tab*.1*k;
    // Shadow line where the course above ends, deeper under the laminated tabs.
    float lap=bStripe(y,.86,.99,w);
    tone*=1.-lap*mix(.36,.26+.2*tab,k);
    tone*=1.-bLine(x,.035,fw.x/.17)*.12*k;
    float grit=px<.006?bHash(floor(p*260.)):.5;
    tone*=1.+(grit-.5)*.3*(1.-smoothstep(.0015,.006,px));
    gNm.y=(.055-.29*lap)*keep;
    // Streaks that follow the water down.
    float run=bNoise(vec2(p.x*1.1+seed*9.,p.y*.07));
    tone*=1.-smoothstep(.49,.93,run)*(.14+.13*(1.-large));
    gRough=.95;
  } else if (code<1.5) {                           // barrel tile
    float per=.29,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.12,.42,w),f=fract(x);
    float cy=p.y/.36,row=floor(cy),g=fract(cy),ky=1.-smoothstep(.12,.45,max(fw.y/.36,w));
    float a=f*6.28318;
    float crown=.5+.5*cos(a);
    float h=bHash(vec2(floor(x),row)+seed*19.),k=keep*ky;
    tone*=1.+(h-.5)*.36*k;
    tone*=mix(.88,.68+.38*crown,keep);
    gNm.x=sin(a)*.62*keep;
    tone*=1.-bStripe(cy,.87,.99,fw.y/.36)*.45;
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(1.06,.97,.9),(bHash(vec2(floor(x)+9.,row))-.5)*k);
    gRough=.78;
  } else if (code<2.5) {                           // standing seam
    float per=.41,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.25,.7,w),f=fract(x);
    float rib=bBand(f,.46,.54,w);
    gNm.x=keep*(bBand(f,.53,.57,w)-bBand(f,.43,.47,w))*.8;
    tone*=1.-keep*bBand(f,.54,.62,w)*.25+rib*.04;
    // Slight crown between folded ribs catches a broader highlight.
    gNm.x+=keep*(fract(x+.5)-.5)*.09;
    // Its paint is matt: at the slant a street sees it, a glossy one is a strip of blue sky and no longer the colour it was given.
    gRough=.57+(large-.5)*.055;gMetal=.05;
  } else if (code<3.5) {                           // single-ply membrane
    // Overlapped rolls with staggered end welds and slight sheet variation.
    float x=p.x/3.05+seed,roll=bHash(vec2(floor(x),seed*13.));
    float s=bLine(x,.066/3.05,fw.x/3.05),s2=bLine(p.y/30.+roll,.08/30.,fw.y/30.);
    float keep=1.-smoothstep(.46,1.6,fw.x);
    tone*=(1.-max(s,s2)*.26)*(1.+(roll-.5)*.085*keep);
    float pond=smoothstep(.56,.8,bNoise(p*.16+seed*91.)),dirt=bNoise(p*.55+seed*13.);
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.86,.83,.78),pond*.6+dirt*.18);
    tone*=1.+((px<.2?bNoise(p*4.):.5)-.5)*.05;
    tone*=1.-.16*pond-.065*(1.-large);
    gRough=.81-.19*pond;
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    tone*=1.+(g-.5)*.5+(g2-.5)*.14;
    float pond=smoothstep(.55,.85,bNoise(p*.13+seed*71.));
    tone*=1.-pond*(.13+.12*(1.-large));
    gRough=.97-.13*pond;
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5?diffuseColor.rgb:vTone)*tone;
  gNm=normalize(gNm);
}
`,Xh=e=>Ta("roof",{uniforms:e,options:{side:Ve},vertexPars:`attribute float aRoof;
varying float vRoofA;
varying vec2 vUV2;
`,vertexMain:`vRoofA=aRoof;vUV2=uv;
`,pars:jh,surface:Kh}),m1=`
${bl}
vec3 glassOutside(vec3 ray,vec2 lateral,float elevation) {
  vec2 horizon=normalize(ray.xz+lateral+vec2(.00001));
  float mass=bNoise(horizon*12.),leaf=bNoise(horizon*57.);
  float crown=.012+.155*mass+.041*(leaf-.5);
  float y=ray.y+elevation;
  // A broken band at the horizon, then the sky probe's own ground
  // (including snow) under it. Keep some reflected light in low panes.
  float canopy=(1.-smoothstep(crown-.018,crown+.018,y))*smoothstep(-.19,-.035,y);
  vec3 radiance=vec3(.12,.18,.23)*(1.-.98*uNight);
  #ifdef ENVMAP_TYPE_CUBE_UV
  radiance=textureCubeUV(envMap,envMapRotation*ray,.10).rgb*envMapIntensity;
  #endif
  vec3 farTint=mix(vec3(1.),vec3(.27,.32,.32)*(.65+.7*leaf),canopy);
  float closePane=1.-smoothstep(27.,63.,distance(cameraPosition,vWPos));
  if (closePane>.001 && localBox.w>0.) {
    vec2 hit=localBlock(vWPos+gN*.6,ray);
    return radiance*mix(farTint,min(farTint,localTint(hit)),closePane);
  }
  return radiance*farTint;
}
`,Zh=`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;
${wl}
${yl}
${Us}
${Al}
${m1}
// Bars of half width t centred on k equal divisions of [0,1].
float bars(float x,float n,float t,float w) {
  float q=x*n,s=(q-floor(q+.5))/n;
  return step(.5,q)*step(q,n-.5)*bBand(s,-t,t,w);
}
float rim(vec2 p,vec2 a,vec2 b,float t,float px) {
  float e=min(min(p.x-a.x,b.x-p.x),min(p.y-a.y,b.y-p.y));
  return step(0.,e)*(1.-clamp((e-t)/px+.5,0.,1.));
}
// Raised panel: returns bevel normal in xy and edge shade in z.
vec3 raised(vec2 p,vec2 a,vec2 b,float t,float px) {
  vec2 dl=p-a,dh=b-p;
  float e=min(min(dl.x,dl.y),min(dh.x,dh.y));
  if (e<0.) return vec3(0.);
  float k=1.-smoothstep(t*.6,t+px,e),edge=1.-smoothstep(0.,t*.35+px,e);
  vec2 n=e==dl.x?vec2(-1.,0.):e==dh.x?vec2(1.,0.):e==dl.y?vec2(0.,-1.):vec2(0.,1.);
  return vec3(n*k,edge);
}
`,Jh=`
{
  roomCoverage=0.;
  float w=vOpen.x,h=vOpen.y,depth=vOpen.w;
  float pk=floor(vOpen.z+.5),code=floor(pk/256.),seedI=pk-code*256.,seed=seedI/255.;
  float style=mod(code,32.),muntin=floor(code/32.);
  float closeUp=1.-smoothstep(38.,96.,distance(vWPos,cameraPosition));
  bool windowStyle=style<5.5 || style==17.;
  bool entry=style==6. || style==7. || style==16.;
  vec2 p0=vUV2;
  float px=max(max(fwidth(p0.x),fwidth(p0.y)),1e-4);
  float out0=min(min(p0.x,w-p0.x),min(p0.y,h-p0.y));
  if (vCase.y>0. && out0<0.) {
    // Painted casing or masonry sill.
    float kind=floor(vCase.y*.5),pc=floor(vCase.x+.5);
    vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
    float underHead=bBand(p0.y,h-.007,h+.014,px);
    float leg=min(abs(p0.x),abs(p0.x-w));
    diffuseColor.rgb=cc*cc*(.95+.08*bNoise(p0*2.))*(1.-.35*underHead-.23*bBand(leg,0.,.014,px));
    float lip=bBand(p0.y,-.022,0.,px),drip=bBand(p0.y,-.085,-.062,px);
    diffuseColor.rgb*=1.+.12*lip-.25*drip;
    gNm.y=.36*lip-.18*drip;
    if (kind==0. && closeUp>0.) {
      float jamb=max(-p0.x,p0.x-w),width=vCase.y;
      float bead=bBand(jamb,width-.020,width-.013,px)*step(0.,p0.y)*step(p0.y,h);
      diffuseColor.rgb*=1.-.13*bead*closeUp;
    }
    gRough=kind<.5?.58:.92;
  } else {
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),dot(V,gN));
  rd.z=min(rd.z,-.04);
  vec3 frameTone=vTone;
  // Follow the ray into the reveal.
  float near=1.-smoothstep(.02,.12,px);
  float d=(depth+(windowStyle?.035:0.)*closeUp)*near;
  vec2 p=p0+rd.xy/(-rd.z)*d;
  bool jamb=d>1e-4 && (p.x<0. || p.y<0. || p.x>w || p.y>h);
  vec3 sun=sunLocal();
  float glass=0.;
  vec3 tone=frameTone;
  float rough=.5;
  vec2 nrm=vec2(0.),paneIndex=vec2(0.);
  float shade=1.;
  bool deepRoom=false,dark=false;
  if (jamb) {
    gRough=.7;
    shadeReveal(diffuseColor.rgb,p0,p,vec2(0.),vec2(w,h));
  } else {
    p=clamp(p,vec2(0.),vec2(w,h));
    vec2 q=p/vec2(w,h);
    float f=0.,fr=.045;
    vec2 wq=vec2(px)/vec2(w,h);
    float sashLine=0.;
    if (style<5.5 || style>16.5 && style<17.5) {                               // windows
      f=rim(p,vec2(0.),vec2(w,h),fr,px);
      float mun=0.,mx=2.,my=2.;
      float m2=.014;
      vec2 divisions=vec2(1.);
      if (style<.5) {                                            // double hung
        float mid=bBand(q.y,.5-.022/h,.5+.026/h,wq.y);
        f=max(f,mid);
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        mx=w>.85?3.:2.;my=2.;
        divisions=muntin>.5?vec2(mx,4.):vec2(1.,2.);
        float half2=fract(q.y*2.);
        mun=max(bars(q.x,mx,m2/w,wq.x),1.-clamp((abs(half2-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<1.5) {                                    // mulled pair
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        f=max(f,bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        divisions=muntin>.5?vec2(4.):vec2(2.);
        mun=max(bars(q.x,4.,m2/w,wq.x),1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<2.5) {                                    // picture with flankers
        float a=.24;
        f=max(f,max(bBand(q.x,a-.045/w,a+.045/w,wq.x),bBand(q.x,1.-a-.045/w,1.-a+.045/w,wq.x)));
        float outer=step(q.x,a)+step(1.-a,q.x);
        f=max(f,outer*bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        float ax=q.x<a?q.x/a:q.x>1.-a?(q.x-1.+a)/a:(q.x-a)/(1.-2.*a);
        float nx=outer>.5?2.:4.,ow=outer>.5?a:1.-2.*a;
        paneIndex=vec2(q.x<a?0.:q.x>1.-a?8.:3.,0.);
        paneIndex+=floor(vec2(ax,q.y)*(muntin>.5?vec2(nx,4.):vec2(1.,outer>.5?2.:1.)));
        mun=max(bars(ax,nx,m2/(w*ow),wq.x/ow),outer>.5?1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.):bars(q.y,4.,m2/h,wq.y));
      } else if (style<3.5) {                                    // slider
        f=max(f,bBand(q.x,.5-.03/w,.5+.03/w,wq.x));
        sashLine=bBand(q.x,.5+.03/w,.5+.055/w,wq.x)*.5;
        divisions=muntin>.5?vec2(4.,2.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<4.5) {                                    // small fixed
        divisions=vec2(muntin>.5?2.:1.);
        mun=max(bars(q.x,2.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<5.5) {                                    // patio slider
        f=max(f,rim(p,vec2(0.),vec2(w,h),.075,px));
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        divisions=vec2(2.,1.);
        mun=0.;
        deepRoom=true;
      } else {                                                   // casements
        f=max(f,bBand(q.x,.5-.055/w,.5+.055/w,wq.x));
        divisions=muntin>.5?vec2(4.,3.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,3.,m2/h,wq.y));
      }
      paneIndex+=floor(q*divisions);
      // The inner sash sits behind its stop. Its bevel and the rubber glazing bead
      // follow the rail, including a narrow shadow below the meeting rail.
      float edgeDist=min(min(p.x,w-p.x),min(p.y,h-p.y));
      float sash=rim(p,vec2(0.),vec2(w,h),fr+.028,px);
      float bead=bBand(edgeDist,fr+.023,fr+.032,px);
      f=mix(f,max(f,sash),closeUp);
      glass=1.-max(f,muntin*mun*.95);
      tone*=1.-closeUp*(.17*bBand(edgeDist,fr-.004,fr+.007,px)+.48*bead);
      nrm.y+=closeUp*.32*bBand(p.y,.5*h-.025,.5*h-.012,px)*step(style,1.);
      shade=1.-sashLine*(1.-smoothstep(.01,.05,px));
      // Frame profile.
      float e=min(min(p.x,w-p.x),min(p.y,h-p.y));
      shade*=1.-.22*bBand(e,fr-.012,fr+.004,px)*(1.-glass);
    } else if (style<7.5 || style>15.5 && style<16.5) {          // entry doors
      vec2 a=vec2(0.),b=vec2(w,h);
      bool sideLight=style>15.5;
      if (sideLight) {
        float lite=min(.565,w*.365);
        float in0=step(w-lite,p.x);
        vec3 tr=vec3(.82);
        float g=in0*(1.-rim(p,vec2(w-lite,.0),vec2(w,h),.06,px))*step(.35,p.y);
        float transomBar=bBand(p.y,h-.32,h-.285,px);
        glass=g*(1.-transomBar);tone=mix(tone,tr,in0);
        float divider=bBand(p.x,w-lite-.032,w-lite+.006,px);
        glass*=1.-divider;
        tone=mix(tone,frameTone*.58,divider*closeUp);
        b.x=w-lite-.04;
      }
      if (p.x<b.x) {
        vec2 dq=(p-a)/(b-a);
        float dw=b.x-a.x;
        vec3 n3=vec3(0.);
        if (style<6.5 || sideLight) {
          // Six panels.
          for (int j=0;j<3;j++) for (int i=0;i<2;i++) {
            float y0=j==0?.12:j==1?.42:.80,y1=j==0?.37:j==1?.76:.93;
            vec2 pa=vec2(a.x+dw*(i==0?.13:.55),h*y0),pb=vec2(a.x+dw*(i==0?.45:.87),h*y1);
            n3+=raised(p,pa,pb,.03,px);
            n3-=raised(p,pa+.035,pb-.035,.014,px)*(.65*closeUp);
            shade*=1.-.16*closeUp*rim(p,pa+.028,pb-.028,.008,px);
          }
        } else {
          vec2 ga=vec2(a.x+dw*.17,h*.46),gb=vec2(b.x-dw*.17,h*.93);
          float g=step(ga.x,p.x)*step(p.x,gb.x)*step(ga.y,p.y)*step(p.y,gb.y);
          float rr=rim(p,ga,gb,.03,px);
          vec2 gq=(p-ga)/(gb-ga);
          if (seed<.5) paneIndex=floor(gq*3.);
          float mb=seed<.5?max(bars(gq.x,3.,.012/(gb.x-ga.x),px/(gb.x-ga.x)),bars(gq.y,3.,.012/(gb.y-ga.y),px/(gb.y-ga.y))):0.;
          glass=max(glass,g*(1.-rr)*(1.-mb));
          n3+=raised(p,vec2(a.x+dw*.15,h*.1),vec2(b.x-dw*.15,h*.38),.035,px);
        }
        // A moulded panel has a field, a recessed groove and a lit bevel.
        tone*=1.-.15*n3.z*closeUp;
        nrm=n3.xy*(.55+.35*closeUp)*near;
        shade*=1.-.28*n3.z*near;
      }
      // Subtle vertical grain in the stiles; horizontal grain on the rails.
      float onRail=1.-step(.065,min(abs(p.y-.79),abs(p.y-1.62)));
      vec2 grain=mix(p,p.yx,onRail)*vec2(170.,2.3);
      tone*=1.+closeUp*(bNoise(grain)-.5)*.065*(1.-smoothstep(.003,.012,px));
      // A glazed storm leaf in front of the painted door.
      if (style==6. && mod(seedI,3.)<1. && closeUp>0.) {
        vec2 face=p0;
        float metal=max(rim(face,vec2(0.),vec2(w,h),.044,px),
                        bBand(face.y,.76,.795,px));
        float sheen=.045+.09*pow(1.-clamp(-rd.z,0.,1.),2.);
        tone=mix(tone,vec3(.30,.39,.46),closeUp*sheen*(1.-metal));
        tone=mix(tone,mix(frameTone,vec3(.64,.63,.58),.56),metal*closeUp);
        #ifdef ENVMAP_TYPE_CUBE_UV
        vec3 skyRay=reflect(V,gN);
        gEmissive+=min(textureCubeUV(envMap,envMapRotation*skyRay,.18).rgb,vec3(2.))*envMapIntensity*sheen*closeUp*(1.-metal);
        #endif
        nrm*=1.-metal*closeUp;
      }
      float gap=rim(p,vec2(0.),vec2(w,h),.01,px);
      shade*=1.-.6*gap;
      rough=.42;
    } else if (style<9.5) {                                      // sectional garage door
      // Forms: 0 and 1 short raised panels, 2 long panels, 3 carriage boards, 4 flush with a column of lites.
      float form=muntin;
      if (vCase.y>0.) {
        float pc=floor(vCase.x+.5);
        vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
        tone=mix(tone,cc*cc,.17*closeUp);
      }
      float rows=4.,y=q.y*rows,row=floor(y),fy=fract(y);
      float cols=form>1.5 && form<2.5?max(1.,floor(w/1.22+.5)):form>2.5 && form<3.5?max(2.,floor(w/1.2+.5)):max(2.,floor(w/.62+.5)),x=q.x*cols,fx=fract(x);
      vec2 cell=vec2(w/cols,h/rows),cp=vec2(fx,fy)*cell;
      float seam=bLine(y,.014/cell.y,px/cell.y);
      bool lites=style>8.5 && row>2.5 && form<3.5 || form>3.5 && p.x>.35 && p.x<.95;
      if (lites) {
        vec2 gl=form>3.5?vec2(p.x-.35,cp.y):cp,gc=form>3.5?vec2(.6,cell.y):cell;
        float g=step(.07,gl.x)*step(gl.x,gc.x-.07)*step(.1,gl.y)*step(gl.y,gc.y-.1);
        float r2=rim(gl,vec2(.07,.1),gc-vec2(.07,.1),.025,px);
        float gasket=rim(gl,vec2(.092,.122),gc-vec2(.092,.122),.013,px);
        float grid=form==3.?bBand(gl.x,gc.x*.5-.012,gc.x*.5+.012,px):0.;
        glass=g*(1.-max(r2,max(gasket,grid)*closeUp));
        tone=mix(tone,vec3(.056,.059,.06),gasket*closeUp);
        shade*=1.-.2*r2*near;
        paneIndex=vec2(floor(x),row);
        dark=true;
      } else if (form>3.5) {
        shade*=1.;
      } else if (form>2.5) {
        float bd=bLine(p.x/.14,.05,px/.14),brace=rim(cp,vec2(0.),cell,.07,px);
        shade*=1.-.3*bd*(1.-brace)*near-.06*brace;
        float leaf=w>3.5?2.:1.;
        float u=fract(q.x*leaf)*w/leaf,side=min(u,w/leaf-u);
        float strap=bBand(side,.065,.43,px)*bBand(fy,.38,.49,px/cell.y)*step(.6,abs(row-1.));
        float pull=bBand(abs(u-.5*w/leaf),.061,.10,px)*bBand(p.y,.79,1.05,px);
        tone=mix(tone,vec3(.026,.024,.022),max(strap,pull)*near);
        shade*=1.-.38*bLine(q.x*leaf*2.,.022*leaf*2./w,px*leaf*2./w);
      } else {
        vec3 n3=raised(cp,vec2(.06,.075),cell-vec2(.06,.075),.032,px);
        nrm=n3.xy*.5*near;
        shade*=1.-.22*n3.z*near;
      }
      shade*=1.-.55*seam*step(.4,y)*step(y,rows-.4);
      shade*=1.-.35*(1.-smoothstep(0.,.05,p.y));
      // Compressible jamb and bottom seal, and the recessed lift grip.
      float jambSeal=bBand(min(p.x,w-p.x),0.,.027,px);
      float bottom=bBand(p.y,0.,.036,px);
      vec2 handle=vec2(p.x-w*.5,p.y-h*.255);
      float grip=bBand(abs(handle.x),0.,.086,px)*bBand(abs(handle.y),0.,.022,px);
      float lowerLip=bBand(abs(handle.x),0.,.077,px)*bBand(handle.y,-.02,-.009,px);
      float gasket=max(max(jambSeal,bottom),grip);
      tone=mix(tone,mix(vec3(.036,.032,.029),vec3(.20),lowerLip),closeUp*gasket);
      rough=.45;
    } else if (style<10.5 || style>17.5) {                       // shopfront and lobby glazing
      float bay=max(1.,floor(w/1.45+.5)),x=q.x*bay;
      paneIndex=vec2(floor(x),step(2.31,p.y)*step(2.75,h));
      float t=.03;
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bLine(x,t*2./(w/bay),px/(w/bay))*step(.5,x)*step(x,bay-.5));
      f=max(f,bBand(p.y,.0,.16,px));
      if (h>2.75) f=max(f,bBand(p.y,2.28,2.34,px));
      glass=1.-f;deepRoom=true;rough=.35;
    } else if (style<11.5) {                                     // hollow metal door
      float frame=rim(p,vec2(0.),vec2(w,h),.075,px);
      float edge=rim(p,vec2(.055),vec2(w,h)-.055,.021,px);
      float plate=bBand(p.y,.08,.29,px)*bBand(p.x,.10,w-.10,px);
      float lever=bBand(p.x,w-.36,w-.15,px)*bBand(p.y,.97,1.01,px);
      tone=mix(tone,vec3(.36,.35,.33),max(lever,plate));
      shade*=1.-.33*frame-.55*edge;
      if (seed>.48 && h>1.9) {
        float lite=bBand(abs(p.x-w*.64),0.,.12,px)*bBand(p.y,1.23,1.79,px);
        tone=mix(tone,vec3(.038,.062,.079),lite);
      }
      rough=.45;
    } else if (style<12.5) {                                     // roll-up dock door
      float y=p.y/.076,k=1.-smoothstep(.3,.8,px/.076);
      nrm.y=cos(fract(y)*6.283)*.35*k;
      shade*=1.-.18*k*step(.75,fract(y));
      shade*=1.-.4*rim(p,vec2(0.),vec2(w,h),.03,px);
      if (h>2.6 && w<5. && depth<.5) {
        float edge=min(p.x,w-p.x);
        float channel=max(bBand(edge,0.,.095,px),bBand(p.y,h-.16,h,px));
        float seal=bBand(p.y,0.,.09,px);
        tone=mix(tone,vec3(.046,.05,.055),max(channel,seal));
        float panel=bLine(p.y/.46,.045,px/.46);
        shade*=1.-.35*panel;
        if (seed>.38) {
          float lite=bBand(abs(p.x-w*.5),.24,w*.38,px)*bBand(p.y,1.44,1.78,px);
          tone=mix(tone,vec3(.036,.06,.078),lite);
        }
      }
      // Some grade-level service bays have a folding security grille
      // stacked against the jamb. The vehicle opening remains clear.
      if (h>2.6 && w>2.8 && seed>.57 && closeUp>0.) {
        float edge=min(p.x,w-p.x);
        float gate=bBand(edge,.045,.24,px)*bBand(p.y,.04,h-.14,px);
        float links=max(bLine((p.y+edge*2.)/.34,.095,px*5.),bLine((p.y-edge*2.)/.34,.095,px*5.));
        tone=mix(tone,mix(vec3(.036),vec3(.36,.34,.30),links),gate*closeUp);
      }
      rough=.5;
    } else if (style<13.5) {                                     // punched commercial window
      float n=max(1.,floor(w/1.3+.5));
      paneIndex=vec2(floor(q.x*n),step(.28,q.y)*step(1.5,h));
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bars(q.x,n,.025/w,wq.x));
      if (h>1.5) f=max(f,bBand(p.y,h*.28-.022,h*.28+.022,px));
      glass=1.-f;rough=.4;
    } else if (style<14.5) {                                     // glazed double entrance
      f=rim(p,vec2(0.),vec2(w,h),.07,px);
      bool pair=w>1.55;
      float centre=abs(p.x-w*.5);
      if (pair) f=max(f,bBand(centre,0.,.055,px));
      if (w>2.55) f=max(f,bBand(centre,1.02,1.11,px));
      float dh=min(h-.1,2.25);
      paneIndex=vec2(pair?step(.5,q.x):0.,step(dh,p.y));
      f=max(f,bBand(p.y,dh,dh+.07,px));
      f=max(f,bBand(p.y,0.,.2,px));
      float pull=bBand(p.y,.79,1.38,px)*(pair?bBand(centre,.10,.145,px):bBand(p.x,w-.20,w-.15,px));
      tone=mix(tone,vec3(.68,.66,.61),pull);
      f=max(f,pull);
      glass=1.-f;deepRoom=true;rough=.35;
    } else {                                                     // louvers
      float y=p.y/.048,k=1.-smoothstep(.3,.8,px/.048);
      float fl=fract(y);
      float r2=rim(p,vec2(0.),vec2(w,h),.045,px);
      nrm.y=mix(.5,0.,r2)*k;
      shade*=1.-(1.-r2)*mix(.2,step(.6,fl)*.55,k);
      rough=.6;
    }
    // Reveal shadow of the wall on what lies behind it.
    if (depth>.015 && sun.z>.02) {
      vec2 s=p+sun.xy/sun.z*depth;
      float e=min(min(s.x,w-s.x),min(s.y,h-s.y));
      gSun=mix(clamp(e/max(px,.012)+.5,0.,1.),1.-.35*clamp(depth*2.5,0.,.5),1.-near);
    }
    float edge=min(min(p.x,w-p.x),h-p.y);
    gAO=1.-.35*(1.-smoothstep(0.,depth*1.6+.02,edge));
    diffuseColor.rgb=tone*shade;
    gRough=rough;
    gNm=normalize(vec3(nrm,1.));
    if (glass>.001) {
      // Room behind.
      // One room per pane, however wide: its corner names it, the same from everywhere.
      vec3 cq=vWPos-gT*vUV2.x-gB*vUV2.y;cq.xz=cq.xz*uAnchor.xy+uAnchor.zw;
      vec3 corner=floor(cq*2.+.5);
      float id=seedI+mod(corner.x*7.+corner.z*13.+corner.y*5.,977.);
      if (windowStyle || entry || dark) id=seedI+style*83.;
      bool pickup=style==13. && vCase.y<0.;
      bool shop=style==10. || style==14. || style==18. || pickup;
      bool suite=shop && vCase.y<0.;
      float floorY=suite?-max(0.,vCase.x):shop || entry || style>4.5 && style<5.5?0.:-.85;
      float roomH=max(suite?3.15:2.5,h+.6-floorY);
      float packedUnit=suite?floor(-.5-vCase.y):seedI;
      float layoutId=floor(packedUnit/512.),unit=packedUnit-512.*layoutId;
      bool reception=layoutId==1.;
      float trade=shopTrade(unit);
      bool cafe=suite && unit>=256.;
      bool stocked=layoutId==2. || (layoutId==0. && !cafe && trade<.24);
      // One back wall and shade drop across the door, sidelights and
      // transom. Keep the pane-specific id for bow and reflected light.
      float roomId=suite?unit:id;
      float r1=bHash(vec2(roomId,3.1)),r2b=bHash(vec2(roomId,7.7)),r3=bHash(vec2(id,13.3));
      vec3 lo=vec3(-.9-r1,floorY,-(shop?4.25+2.6*r1:3.6+2.*r3)),hi=vec3(w+.9+r2b,floorY+roomH,0.);
      bool deep=px<.07;
      vec3 ro=vec3(p,0.),rdir=rd+vec3(1e-5);
      vec3 t3=(mix(lo,hi,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*(shop?.12:.36));
      vec3 wallCol=mix(vec3(.62,.58,.5),vec3(.5,.55,.58),r2b);
      vec3 room=wallCol*.16;
      bool commercial=!(windowStyle || entry || dark);
      if (!deep && commercial) fall=.6;
      else if (th==t3.y) room=rdir.y>0.?vec3(.2):mix(vec3(.16,.11,.07),vec3(.13,.125,.12),r1);
      else if (th==t3.z) {
        // A dark suggestion of furniture against the back wall.
        float band=step(hit.y-floorY,.85+.5*step(.5,bHash(vec2(floor(hit.x*1.1),id))));
        room=mix(wallCol*.14,vec3(.07,.06,.055)*(.6+bHash(vec2(floor(hit.x*1.7),id+3.))),band);
        if (style==10. && stocked) {
          float shelf=step(.3,fract((hit.y-floorY)*2.3))*step(hit.y-floorY,1.9)*(1.-smoothstep(.02,.09,px));
          vec2 it=vec2(floor(hit.x*5.1),floor((hit.y-floorY)*2.3));
          room=mix(room,vec3(.06)+.1*bHash(it)+.04*vec3(bHash(it+5.),bHash(it+7.),bHash(it+9.)),shelf*.75);
        }
      }
      room*=.18+.82*fall;
      if (commercial) {
        float distant=smoothstep(.042,.07,px);
        room=mix(room,vec3(.047)+.018*r2b,distant);
        fall=mix(fall,.6,distant);
      }
      if (shop && deep && h>1.25) {
        // Recessed wall, mid-room fixture and display at different depths.
        // Clip each card where the ray meets a side wall or the floor first.
        float aa=max(.006,px*1.7),detail=1.-smoothstep(.041,.07,px);
        vec3 decor=room;
        vec2 slope=rd.xy/(-rd.z);
        if (th==t3.y && rdir.y>0.) {
          float strip=bStripe(-hit.z*.48,.26,.42,aa)*bBand(hit.x,-.25,w+.25,aa);
          decor+=vec3(.9,.79,.59)*strip;
        } else if (th==t3.y && style==14.) {
          decor*=1.-.66*bBand(hit.z,-2.,-.12,aa)*bBand(hit.x,.08,w-.08,aa);
        } else if (th!=t3.y) {
          float along=th==t3.z?hit.x:-hit.z;
          float panel=bStripe(along*.51+.7*r2b,.06,.85,aa)*bBand(hit.y-floorY,1.18,2.41,aa);
          float wash=.36+.64*smoothstep(.95,2.5,hit.y-floorY);
          decor+=panel*mix(vec3(.16,.19,.19),vec3(.31,.18,.09),trade)*wash*(.45+.55*fall)+.022;
        }
        float depthDesk=style==14.?3.25:1.55+1.6*trade;
        if (style==18. || reception || (style==14. && !suite)) {
          // A recessed timber feature wall and a suspended light over the
          // reception desk. Stop both at the first room boundary.
          float depth=3.85;
          vec2 wall=p+slope*depth-vec2(0.,floorY);
          float visible=smoothstep(depth,depth+.15,-hit.z);
          float panel=bBand(wall.x,-.45,w+.45,aa)*bBand(wall.y,.13,2.87,aa);
          float slats=bStripe(wall.x*7.5,.13,.93,aa*7.5);
          vec3 oak=mix(vec3(.041,.022,.014),vec3(.19,.102,.052),slats);
          float wash=bBand(wall.y,2.63,2.72,aa);
          decor=mix(decor,oak*(.61+.64*smoothstep(1.4,2.62,wall.y))+vec3(.74,.61,.42)*wash,panel*visible);
          float span=depthDesk-.25;
          vec2 bar=p+slope*span-vec2(0.,floorY);
          float light=bBand(bar.x,.15,w-.15,aa)*bBand(bar.y,2.27,2.34,aa);
          decor+=vec3(1.,.88,.73)*light*smoothstep(span,span+.16,-hit.z);
        }
        vec2 desk=p+slope*depthDesk-vec2(0.,floorY);
        float mask=smoothstep(depthDesk,depthDesk+.10,-hit.z);
        if (pickup) {
          // Through the sliding sash, shelves against a lit kitchen wall,
          // a stainless pass and a small terminal behind the counter.
          float row=bBand(desk.y,1.09,2.13,aa);
          float pile=bHash(vec2(floor(desk.x*4.),id));
          float stack=bStripe(desk.x*4.,.09,.87,aa*4.)*bBand(desk.y,1.23,1.31+.37*pile,aa);
          float hood=bBand(desk.y,1.86,2.13,aa);
          vec3 steel=mix(vec3(.068,.068,.059),vec3(.28,.29,.27),hood);
          steel+=vec3(.27,.25,.22)*bBand(desk.y,1.17,1.23,aa);
          decor=mix(decor,mix(steel,vec3(.39,.33,.23),stack),row*mask);
          decor+=vec3(.73,.64,.48)*mask*bBand(desk.y,1.81,1.86,aa);
          vec2 till=p+slope*.48;
          float registerMask=bBand(till.x,.09,.54,aa)*bBand(till.y,.0,.39,aa);
          decor=mix(decor,vec3(.012,.021,.026),registerMask*smoothstep(.48,.55,-hit.z));
        } else if (style!=10. || cafe) {
          float left=r1<.5?-.7:.39*w,right=r1<.5?.61*w:w+.7;
          // Keep the entry aisle clear. The service counter starts to
          // one side, beyond the mat, even on a narrow single door.
          if (style==14.) {
            if (r1<.5) right=max(.0,w*.5-.65);
            else left=min(w,w*.5+.65);
          }
          float span=mask*bBand(desk.x,left,right,aa);
          float counter=bBand(desk.y,0.,1.03,aa);
          float screen=bBand(desk.x,.5*(left+right)-.22,.5*(left+right)+.22,aa)*bBand(desk.y,1.03,1.36,aa);
          decor=mix(decor,vec3(.106,.056,.032),span*counter);
          decor=mix(decor,vec3(.018,.025,.028),span*screen);
          decor+=vec3(.32,.28,.21)*span*bBand(desk.y,.955,1.03,aa);
          decor+=vec3(.13,.072,.032)*span*bStripe(desk.x*6.,.13,.88,aa*6.)*bBand(desk.y,.18,.89,aa);
          if (cafe && style==14.) {
            // Backlit menu panels high on the rear wall, behind the till.
            vec2 menu=p+slope*4.45-vec2(0.,floorY);
            float board=bBand(menu.y,1.76,2.46,aa)*bStripe(menu.x,.025,.975,aa)*smoothstep(4.45,4.6,-hit.z);
            float row=bStripe(menu.y*10.,.23,.48,aa*10.)*bStripe(menu.x,.12,.76,aa);
            vec3 strip=mix(vec3(.8,.31,.09),vec3(.09,.48,.45),trade);
            decor=mix(decor,vec3(.025)+row*.34+strip*bBand(menu.y,2.32,2.46,aa),board);
          } else if (cafe) {
            float x=abs(fract(desk.x*.6+trade*.7)-.5);
            float shade=bBand(x,0.,.16-(desk.y-2.)*.31,aa)*bBand(desk.y,2.03,2.24,aa);
            float wire=bBand(x,0.,.009,aa)*bBand(desk.y,2.24,3.35,aa);
            decor=mix(decor,vec3(.024,.019,.014),mask*max(shade,wire));
            decor+=vec3(1.1,.69,.3)*mask*bBand(x,0.,.145,aa)*bBand(desk.y,1.99,2.05,aa);
            // Booth backs at the glass, with a lower table between them.
            // A second depth plane lets them move past the counter as the
            // viewer walks. The entrance and high transoms stay clear.
            if (style==10. && floorY<-.5) {
              vec2 seat=p+slope*.79-vec2(0.,floorY);
              float dx=abs(fract(seat.x*.48+trade)-.5);
              float back=bBand(dx,.38,.5,aa)*bBand(seat.y,.16,1.14,aa);
              float table=bBand(dx,0.,.28,aa)*bBand(seat.y,.7,.81,aa);
              float trim=bBand(seat.y,1.06,1.12,aa);
              vec3 booth=mix(vec3(.09,.034,.016),vec3(.22,.14,.084),max(table,trim));
              decor=mix(decor,booth,max(back,table)*smoothstep(.79,.89,-hit.z));
            }
          }
        } else if (!stocked && layoutId==0. && trade<.58) {
          // A quiet street-facing suite. Frost the lower glass and
          // leave its upper light open to the full depth of the room.
          float frosting=bBand(p.y-floorY,.28,1.23,aa);
          float reveal=bBand(p.y-floorY,1.29,1.34,aa);
          decor=mix(decor,vec3(.23,.25,.245),.67*frosting+.46*reveal);
        } else if (!stocked) {
          // An open display with staggered plinths. One layout per suite.
          float x=abs(fract(desk.x*.66+trade)-.5);
          float high=step(.5,fract(desk.x*.33+trade*.5));
          float top=.48+.29*high;
          float stand=bBand(x,0.,.245,aa)*bBand(desk.y,0.,top,aa);
          float vase=bBand(x,0.,.09+.025*high,aa)*bBand(desk.y,top,top+.41,aa);
          decor=mix(decor,mix(vec3(.28,.24,.20),vec3(.055,.092,.093),vase),mask*max(stand,vase));
        } else {
          float cell=desk.x*.82+r1;
          float shelf=mask*bStripe(cell,.05,.97,aa)*bBand(desk.y,.12,1.74,aa);
          float tint=bHash(floor(vec2(desk.x*4.,desk.y*2.52))+id);
          float goods=bStripe(desk.y*2.52,.08,.49+.43*tint,aa*2.52)*bStripe(desk.x*4.,.09,.97,aa*4.);
          vec3 stock=mix(vec3(.036,.11,.135),vec3(.39,.143,.044),tint);
          stock+=vec3(.21,.19,.14)*bStripe(desk.y*2.52,.22,.38,aa*2.52);
          decor=mix(decor,vec3(.019)+goods*stock,shelf);
          decor+=vec3(.32,.27,.18)*shelf*bStripe(desk.y*2.52,.01,.09,aa*2.52);
          vec2 stand=p+slope*.66-vec2(0.,floorY);
          float base=bBand(stand.x,.14*w,.52*w,aa)*bBand(stand.y,0.,.64,aa);
          float item=bBand(stand.x,.22*w,.39*w,aa)*bBand(stand.y,.64,.95+.43*r1,aa);
          decor=mix(decor,mix(vec3(.25,.22,.18),vec3(.038,.04,.041),item),max(base,item)*smoothstep(.66,.79,-hit.z));
        }
        room=mix(room,decor,detail);
      }
      if (entry) {
        // See the edge of the hall opening through the lite. A jamb behind the
        // glass moves against the sash when the viewer crosses the doorstep.
        float inset=1.2+.6*r2b;
        vec2 hall=p+rd.xy/max(.04,-rd.z)*inset;
        vec2 jamb=vec2(abs(hall.x-(w*.54+.14*(r3-.5)))-.39,hall.y-2.03);
        float edge=max(jamb.x,jamb.y),aa=max(px,.009);
        float outside=smoothstep(-aa,aa,edge),casing=1.-smoothstep(.025-aa,.047+aa,abs(edge));
        vec3 foyer=mix(room*.40,vec3(.065,.054,.041),outside);
        room=mix(room,mix(foyer,vec3(.105,.080,.055),casing),smoothstep(.0,.3,th*(-rd.z)-inset));
      }
      if (dark) room=vec3(.012);
      // Blinds and curtains hang just inside.
      vec2 c=p+rd.xy/(-rd.z)*.07*near;
      float cover=0.;
      vec3 cloth=mix(vec3(.62,.6,.55),vec3(.52,.5,.46),r3);
      if (style==18. && r1<.4) {
        float above=c.y-floorY;
        cover=smoothstep(-px,px,above-(suite?1.61+.85*r2b:h*(.56+.31*r2b)))*.75;
        cloth*=.77+.18*bStripe(above/.06,.12,.84,px/.06);
      } else if (reception && style==18. && r1>.66) {
        // Etched privacy film with one clear reveal above the kick plate.
        cover=bBand(c.y-floorY,.44,1.32,px)*.68;
      }
      if (!shop && !dark && style>-.5 && (style<5.5 || style>16.5)) {
        if (r1<.42) {                                            // blinds
          float drop=.14+.66*r2b;
          float slat=bStripe(c.y/.035,.14,.82,px/.035);
          cover=smoothstep(-px,px,c.y-h*(1.-drop))*(.28+.72*slat);
        } else if (r1<.8) {                                      // drapes
          float side=.13+.16*r2b+.015*sin(c.y*3.);
          float fromEdge=min(c.x,w-c.x)/w;
          cover=1.-smoothstep(side-px/w,side+px/w,fromEdge);
          cloth*=.8+.22*sin(c.x*46.+sin(c.y*2.)*.8)*(1.-smoothstep(.01,.05,px));
          cloth*=mix(vec3(1.),vec3(.8,.84,.9),step(.6,r3));
        }
      }
      // One reflected probe sample. Only the frame receives the exterior
      // diffuse light, so a sunlit wall cannot bleach out its shop displays.
      roomCoverage=glass;
      if (glass>.999) gRough=.8;
      vec2 tilt=vec2(bHash(paneIndex+id),bHash(paneIndex+id+37.))-.5;
      vec2 bow=deep?vec2(bNoise(p*1.2+id),bNoise(p*.9+id+31.))-.5:vec2(0.);
      vec2 slopeGlass=tilt*.023+bow*.012*(1.-smoothstep(.03,.07,px));
      vec3 paneNormal=normalize(gN+gT*slopeGlass.x+gB*slopeGlass.y);
      float fresnel=(shop?.115:.085)+.84*pow(1.-clamp(-dot(V,paneNormal),0.,1.),5.);
      vec3 radiance=glassOutside(reflect(V,paneNormal),gT.xz*(p.x-w*.5)/18.,(p.y-h*.50)/18.);
      vec3 inside;
      if (!commercial) {
        vec3 daylight=room*.58+vec3(.009,.013,.016)*(.65+.7*r2b);
        inside=mix(daylight,cloth*.30,cover)*(1.-.98*uNight);
        float shift=tenantLight(r3,true);
        float occupied=dark ? 1.-step(1.,mod(seedI,8.)) : mix(step(.95,r2b),step(.48,r2b),shift);
        vec3 warmth=mix(vec3(1.,.54,.26),vec3(1.,.82,.57),r2b);
        inside+=occupied*duskLight(r3,uNight)*warmth*mix(.045+fall*.14+room*.56,cloth*.38,cover)*(dark?.48:1.);
      } else {
        vec3 behind=mix(room,cloth*.42,cover);
        // Lobbies keep security light. Shop doors and displays dim together,
        // with a later close for dining and a low overnight display light.
        float shift=tenantLight(shop?trade:r3,shop);
        float lit=shop?shopLight(unit,trade):mix(step(.92,r1),step(.62,r1),shift);
        if (!suite && (style==18. || style==14.)) lit=mix(.38,.93,shift);
        vec3 lamp=mix(vec3(1.,.67,.38),vec3(1.,.92,.82),shop?trade:r2b);
        vec3 glow=lamp*(.023+.94*min(behind,vec3(.79))+.045*fall);
        // By day a room is far darker than the street before it: what a passer-by sees in the glass is the street.
        inside=lit*uNight*glow+(.014+behind*(shop?.24:.17))*(1.-uNight);
      }
      float seal=1.-smoothstep(.045,.125+px,min(edge,p.y));
      float recess=(.42+.58*gAO)*(1.-.22*seal)*shade;
      gEmissive+=glass*recess*mix(inside,radiance,fresnel);
    }
  }
  }
}
`,_h=e=>Ta("opening",{uniforms:e,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec4 aOpen;
attribute vec2 aCase;
varying vec4 vOpen;
varying vec2 vCase;
varying vec2 vUV2;
`,vertexMain:`vOpen=aOpen;vCase=aCase;vUV2=uv;
`,pars:Zh,surface:Jh,afterLights:`float sashCoverage=1.-roomCoverage;
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`}),$h=`
varying vec2 vUV2;
varying vec4 vFac;
${wl}
${yl}
${xl}
${Us}
`,eu=`
{
  float floorH=vFac.x,height=vFac.y,bay=vFac.z;
  float pk=floor(vFac.w+.5),code=floor(pk/256.),sid=pk-code*256.,seed=sid/255.;
  float clad=floor(code/16.),style=code-clad*16.;
  float u=vUV2.x,v=vUV2.y;
  vec2 st=vec2(u*bay,v);
  vec2 fw=max(fwidth(st),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Wall surface.
  vec3 wall=vTone;
  float large=bNoise(st*.11+seed*57.)*.6+bNoise(st*.5+seed*31.)*.4;
  float tone=1.;
  gRough=.85;
  if (clad>.5 && clad<1.5) {
    vec2 size=vec2(.213,.0762),q=st/size;
    q.x+=.5*mod(floor(q.y),2.);
    float keep=1.-smoothstep(.13,.45,max(fw.y/size.y,fw.x/size.x)),m=max(bLine(q.x,.05,fw.x*1.7/size.x),bLine(q.y,.14,fw.y*1.7/size.y));
    tone*=1.+(bHash(floor(q)+seed)-.5)*.34*keep;
    wall=mix(wall,vec3(.42,.4,.37),m*.6);
    gRough=.92;
  } else if (clad>1.5 && clad<2.5) {
    vec2 q=st/vec2(max(1.2,bay),floorH);
    float m=max(bLine(q.x,.014,fw.x/max(1.2,bay)),bLine(q.y,.012,fw.y/floorH));
    tone*=1.-m*.4;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.06;
    gRough=.5;gMetal=.1;
  } else if (clad>2.5) {
    vec2 q=st/vec2(bay*.5,floorH*.5);
    float m=max(bLine(q.x,.012,fw.x/(bay*.5)),bLine(q.y,.014,fw.y/(floorH*.5)));
    float seat=bLine(q.y-.017,.022,fw.y/(floorH*.5));
    tone*=1.-m*.38+seat*.095;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.105+(bNoise(st*2.)-.5)*.075;
    gRough=.8;
  }
  float streak=bNoise(vec2(st.x*1.7,v*.08+seed*40.));
  // Negative rows are also used for uninterrupted dressed stone.
  tone*=wallWeather(large,streak,abs(v),height-v,px);
  tone*=1.-.14*(1.-smoothstep(0.,.28,height-v));
  diffuseColor.rgb=wall*tone;

  float fy0=v/floorH,row=floor(fy0),col=floor(u);
  float rows=floor(height/floorH+.02);
  float fx=fract(u),fy=fract(fy0);
  // Window rectangle in metres within one bay.
  vec4 r=vec4(.22*bay,.78*bay,.85,2.25);
  float reveal=.14;
  float mullions=1.;
  bool glassSpandrel=false;
  if (style<.5) {r=vec4(bay*.5-.62,bay*.5+.62,.82,2.3);if (bay>3.4) {r.x=bay*.5-.95;r.y=bay*.5+.95;mullions=2.;}}
  else if (style<1.5) {r=vec4(bay*.14,bay*.86,.86,min(2.65,floorH-.5));mullions=max(1.,floor(bay*.72/1.2+.5));reveal=.18;}
  else if (style<2.5) {r=vec4(-.01,bay+.01,.92,min(2.75,floorH-.55));mullions=max(1.,floor(bay/1.5+.5));reveal=.1;}
  else if (style<3.5) {r=vec4(0.,bay,0.,floorH);mullions=1.;reveal=.0;glassSpandrel=true;}
  else if (style<4.5) {r=vec4(.2,bay-.2,0.,floorH);mullions=max(1.,floor((bay-.4)/1.4+.5));reveal=.28;glassSpandrel=true;}
  else if (style<5.5) {r=vec4(bay*.09,bay*.91,.75,floorH-.45);mullions=max(2.,floor(bay/1.1+.5));reveal=.2;}
  else if (style<6.5) {r=vec4(.16,bay-.16,1.08,floorH-.55);reveal=0.;}
  else if (style<7.5) {r=vec4(bay*.5-.85,bay*.5+.85,.62,2.2);mullions=2.;}
  else if (style==10.) {r=vec4(.34,bay-.34,row<.5?.16:1.04,floorH-.62);reveal=0.;}
  else {r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;}
  r.w=min(r.w,floorH-.12);
  float valid=step(0.,v)*step(row,rows-.5);
  vec2 pm=vec2(fx*bay,fy*floorH);
  bool ribbon=style>1.5 && style<2.5;
  if (reveal>.01 && !glassSpandrel && r.z>.15 && valid>.5 && pm.y<r.z+fw.y) {
    // Sill drip edge, contact underneath and runoff at the two ends.
    float below=r.z-pm.y;
    float sill=ribbon?1.:bBand(pm.x,r.x-.065,r.y+.065,fw.x);
    float lip=bBand(below,0.,.058,fw.y),under=bBand(below,.058,.155,fw.y);
    float endDist=min(abs(pm.x-r.x),abs(pm.x-r.y));
    float run=ribbon?0.:(1.-smoothstep(.02,.16+fw.x,endDist))*bBand(below,.10,.76,fw.y)*(.14/max(.14,fw.x));
    diffuseColor.rgb*=1.+sill*(.15*lip-.26*under)-run*.15*streak;
    gAO=1.-.16*sill*under;
  }
  // Pixel filtered coverage of the opening.
  float inside=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (ribbon) inside=bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (glassSpandrel) inside=(style>3.5?bBand(pm.x,r.x,r.y,fw.x):1.)*valid;
  float far=smoothstep(.12,.45,px/min(bay,floorH)*1.6);
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),min(dot(V,gN),-.05));
  vec3 sun=sunLocal();
  if (style==9.) {
    // Look through a single corridor instead of projecting a separate room
    // and blinds into every pane. Stop the sightline at the ceiling.
    vec2 slope=rd.xy/(-rd.z);
    vec2 rear=st+slope*(sid*.1);
    float open=bBand(rear.y,.94,floorH-.55,fw.y);
    float farBar=bLine(rear.x/bay,.07/bay,fw.x/bay);
    float post=bLine(u,.07/bay,fw.x/bay);
    float rail=bBand(v+.16*slope.y,1.12,1.19,fw.y);
    float frame=max(post,rail);
    float light=bBand(v+slope.y*.55,floorH-.71,floorH-.62,fw.y)*(1.-frame);
    diffuseColor.rgb=mix(vTone*.64,vec3(.034,.039,.043),frame);
    gRough=mix(.09,.38,frame);
    gF0=mix(.13,.04,frame);
    gEmissive=(1.-frame)*open*(1.-farBar*.83)*vec3(.19,.28,.32)*(1.-.88*uNight)
      +light*vec3(1.,.86,.63)*(.16+.76*uNight)+vec3(.07,.064,.05)*uNight*(1.-frame);
  } else if (style==10.) {
    // Recessed circulation deck. Project a second line of columns behind
    // the outer piers, disappearing under the soffit as the viewer approaches.
    vec2 rear=pm+rd.xy/(-rd.z)*2.6;
    float colBack=bLine(rear.x/bay,.65/bay,fw.x/bay);
    float voidBack=bBand(rear.y,.05,floorH-.8,fw.y)*(1.-colBack*.68);
    float rail=bBand(pm.y,1.,1.08,fw.y)*step(.5,row);
    float opening=inside*(1.-rail);
    diffuseColor.rgb=mix(diffuseColor.rgb,vTone*(.24-.18*voidBack),opening);
    gAO=1.-opening*.48;
    gEmissive=opening*uNight*vec3(.17,.15,.11)*(.2+.8*voidBack);
  } else if (style>5.5 && style<6.5) {
    // Open deck: spandrel walls, dark slots, cars' roofs lost in shade, columns at bay lines.
    float slot=inside;
    float back=.05+.05*bNoise(vec2(st.x*.7,row*3.));
    float slab=bBand(pm.y,0.,.3,fw.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-slab*.12),vec3(back)*vec3(1.,.98,.94),slot*.93);
    gAO=1.-.35*slot;
    gRough=.92;
    gEmissive=slot*uNight*vec3(.35,.33,.28)*.4;
  } else if (inside>.001) {
    bool home=style<.5 || style>6.5;
    float suite=floor(col/(home?2.:style<1.5?3.:6.));
    float tenant=bHash(vec2(suite+sid,row+53.));
    // The same two-bay room must have the same blinds on both sides of
    // its central mullion. Occupancy still follows the whole suite.
    float roomCol=style>1.5 && style<4.5?floor(col*.5)*2.:col;
    vec2 room=vec2(roomCol+mod(sid,61.)*17.,row+mod(sid,53.)*13.);
    float d=reveal*(1.-smoothstep(.015,.08,px));
    vec2 p=pm+rd.xy/(-rd.z)*d;
    vec2 lo=r.xz,hi=r.yw;
    if (ribbon) {lo.x=-1e3;hi.x=1e3;}
    bool jamb=d>.001 && (p.x<lo.x || p.x>hi.x || (!glassSpandrel && (p.y<lo.y || p.y>hi.y)));
    float gsun=1.;
    if (reveal>.01 && sun.z>.02) {
      vec2 s=pm+rd.xy/(-rd.z)*d+sun.xy/sun.z*reveal;
      float e=min(s.x-lo.x,hi.x-s.x);
      if (!glassSpandrel) e=min(e,min(s.y-lo.y,hi.y-s.y));
      gsun=mix(clamp(e/max(px,.02)+.5,0.,1.),.75,smoothstep(.04,.12,px));
    }
    if (jamb) {
      if (glassSpandrel) {lo.y=-1e3;hi.y=1e3;}
      shadeReveal(diffuseColor.rgb,pm,p,lo,hi);
    } else {
      p=clamp(p,lo,hi);
      vec2 span=hi-lo;
      if (ribbon) {lo.x=0.;span.x=bay;p.x=clamp(p.x,0.,bay);}
      float mx=(p.x-lo.x)/span.x*mullions;
      float frame=0.;
      float ft=.035;
      if (style>2.5 && style<3.5) {
        frame=max(bLine(u,.07/bay,fw.x/bay),bLine(fy0,.07/floorH,fw.y/floorH));
        frame=max(frame,bBand(pm.y,.94,1.,fw.y));
      } else {
        float e=min(p.y-lo.y,hi.y-p.y);
        if (!ribbon) e=min(e,min(p.x-lo.x,hi.x-p.x));
        frame=1.-clamp((e-.055)/max(px,1e-4)+.5,0.,1.);
        float bar=bLine(mx,ft*2.*mullions/span.x,fw.x*mullions/span.x);
        frame=max(frame,ribbon?bar:bar*step(.4,mx)*step(mx,mullions-.4));
        if (style>4.5 && style<5.5) {float my=(p.y-lo.y)/span.y*4.;frame=max(frame,bLine(my,.1,fw.y*4./span.y));}
        if (style<.5 || style>6.5) frame=max(frame,style>7.5?0.:bBand(p.y,lo.y+span.y*.5-.025,lo.y+span.y*.5+.025,fw.y));
      }
      float spandrel=0.;
      if (glassSpandrel) spandrel=style>3.5?bBand(pm.y,0.,.85,fw.y)+bBand(pm.y,floorH-.35,floorH+1.,fw.y):bBand(pm.y,-1.,.94,fw.y)+0.*pm.x;
      spandrel=clamp(spandrel,0.,1.);
      float glass=inside*(1.-frame);
      // Room box.
      float roomW=style>1.5 && style<4.5?bay*2.:bay;
      float ux=style>1.5 && style<4.5?fract(u*.5)*2.*bay:pm.x;
      // A curtain wall extends above the suspended ceiling. Start just
      // inside it so upward rays cannot hit the room *behind* the eye.
      vec3 ro=vec3(ux,min(pm.y,floorH-.351),0.),rdir=rd+vec3(1e-5);
      vec3 b0=vec3(0.,0.,-4.3-tenant*2.4),b1=vec3(roomW,floorH-.35,0.);
      vec3 t3=(mix(b0,b1,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*.28);
      float r1=bHash(room),r2=bHash(room+7.7),r3=bHash(room+3.1);
      vec3 wc=mix(vec3(.6,.56,.48),vec3(.5,.54,.58),r1);
      vec3 inr=wc*.15;
      if (th==t3.y) {
        // Recessed ceiling panels repeat into the room, visible in parallax.
        vec2 cell=abs(fract(hit.xz*vec2(.82,.55))-.5);
        float panel=(1.-smoothstep(.18,.23+px,max(cell.x,cell.y)))*(1.-far);
        inr=rdir.y>0.?vec3(.182+.17*panel):vec3(.10,.095,.09);
      }
      else if (th==t3.z) inr=mix(wc*.14,vec3(.06),step(hit.y,.8+.4*step(.5,bHash(vec2(floor(hit.x*1.3),row)))));
      inr*=.2+.8*fall;
      float blindOn=style<.5 || style>6.5?step(.45,r2):step(.62,r2);
      float drop=blindOn*(style<.5 || style>6.5?mix(.25,1.,r3):mix(.1,.55,r3));
      float wy=(pm.y-lo.y)/max(.1,span.y);
      vec3 cloth=mix(vec3(.6,.58,.53),vec3(.48,.49,.5),r1);
      float blind=smoothstep(1.-drop-fw.y/span.y,1.-drop+fw.y/span.y,wy)*blindOn*(1.-spandrel);
      inr=mix(inr,cloth*(.28+.12*wy),blind);
      inr=mix(inr,vec3(.085),far);
      vec3 glassTint=style>1.5 && style<4.5?mix(vec3(.55,.68,.74),mix(vec3(.6,.66,.66),vec3(.5,.6,.72),step(.6,fract(seed*7.3))),fract(seed*3.7)):vec3(.95,1.,.98);
      vec3 frameCol=fract(seed*3.3)<.55?vec3(.045,.045,.045):vec3(.42,.42,.41);
      if (style<.5) frameCol=fract(seed*5.1)<.6?vec3(.66,.65,.62):vec3(.09,.08,.07);
      vec3 spCol=mix(vec3(.03,.04,.045),vTone*.35,fract(seed*11.)*.6);
      inr=mix(inr,spCol,spandrel);
      vec3 paneCol=inr*glassTint*(.77+.19*r1);
      diffuseColor.rgb=mix(diffuseColor.rgb,frameCol,inside*frame);
      diffuseColor.rgb=mix(diffuseColor.rgb,paneCol,glass);
      gRough=mix(gRough,.4,inside*frame);
      gRough=mix(gRough,mix(.067+.042*r1,.17,far),glass);
      // Coated glass mirrors more of the sky than clear glass.
      float f0=style>1.5 && style<4.5?mix(.16,.34,fract(seed*9.1)):.085;
      // One plane of coated glass catches the sky, even across suites.
      gF0=mix(.04,f0*(.92+.17*smoothstep(-.15,.7,V.y)),glass);
      gSun=mix(1.,gsun,inside);
      float lintel=glassSpandrel?0.:1.-smoothstep(.03,.20+reveal,hi.y-p.y);
      float jambEdge=ribbon?0.:1.-smoothstep(.035,.12+reveal,min(p.x-lo.x,hi.x-p.x));
      float recess=1.-step(.01,reveal)*max(.32*lintel,.22*jambEdge);
      gAO=mix(gAO,recess,inside);
      vec2 pane=vec2(floor(mx)+col*7.,row+seed*91.);
      // A slight bow inside the glazing gasket. Reuse the weather fields
      // already sampled on this wall in place of two more texture reads.
      vec2 tilt=(vec2(bHash(pane),bHash(pane+5.))-.5)*.026+(vec2(large,streak)-.5)*.012;
      vec2 bend=vec2(fract(mx),wy)-.5;
      tilt+=bend*(.01+.06*dot(bend,bend));
      gNm=normalize(mix(vec3(0.,0.,1.),vec3(tilt*(1.-far*.6),1.),glass));
      // Give adjacent rooms a suite and a common schedule. A small
      // overnight shift stays in contiguous rooms on a few floors.
      float shift=tenantLight(tenant,home);
      float floorUse=bHash(vec2(row*3.+sid,5.));
      float occupied=home?step(.39,tenant):step(.29,floorUse)*step(.12,tenant);
      float late=home?step(.957,tenant):step(.65,floorUse)*step(.78,tenant);
      float lit=mix(late*.68,occupied,shift)*(home?duskLight(tenant,uNight):uNight)*(1.-spandrel)*mix(.66,1.,r2);
      vec3 lamp=home?mix(vec3(1.,.62,.32),vec3(1.,.85,.62),tenant):mix(vec3(1.,.84,.62),vec3(.88,.94,.92),step(.7,tenant));
      gEmissive=glass*lit*lamp*(.065+.14*fall+inr*.45)*(1.-.45*blind)*recess;
      // A trace of transmitted daylight when the glass reflects dark ground.
      float skyFill=1.-smoothstep(-.18,.16,V.y);
      gEmissive+=glass*(1.-uNight)*(1.-spandrel)*recess*skyFill*vec3(.011,.015,.018)*(.65+.7*r1);
    }
  }
}
`,tu=e=>Ta("facade",{uniforms:e,vertexPars:`attribute vec4 aFacade;
varying vec4 vFac;
varying vec2 vUV2;
`,vertexMain:`vFac=aFacade;vUV2=uv;
`,pars:$h,surface:eu}),au=`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`,ou=`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`,su=e=>`
{
  float code=floor(vTrim.x+.5);
  ${e?au:""}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float wear=bNoise(st*.7)-.5;
  float tone=1.+wear*.085;
  gRough=.6;
  ${e?ou:""}
  if (code<-.5) {
    // Negative detail codes carry the same suite as the doorway. A
    // head lamp and a small pool of warm light on its paved landing.
    float id=mod(-code-1.,512.),trade=shopTrade(id);
    bool lamp=code< -512.;
    gEmissive=vTone*vec3(1.,.83,.59)*uNight*shopLight(id,trade)*(lamp?1.55:.145);
    gRough=lamp?.4:.89;
  } else if (code<.5) {gRough=.58+.09*wear;}
  else if (code<1.5) {gRough=.40+.09*wear;}
  else if (code<2.5) {gRough=.34+.14*wear;gMetal=.75;}
  else if (code<3.5) {
    tone*=1.+(bNoise(st*2.3)-.5)*.14+((px<.02?bNoise(st*31.):.5)-.5)*.14;
    gRough=.93;
  } else if (code<4.5) {                           // boards
    float x=abs(gN.y)>.9?dot(vWPos,vec3(.6,0.,.8)):st.y,w=fwidth(x),b=x/.14;
    tone*=1.-bLine(b,.06,w/.14)*.5;
    tone*=1.+(bHash(vec2(floor(b),3.))-.5)*.2;
    tone*=1.+((px<.02?bNoise(vec2(dot(vWPos,vec3(1.,1.,.7))*2.,x*60.)):.5)-.5)*.2;
    gRough=.85;
  } else if (code<5.5) {
    gRough=.8;
    if (vTrim.y==110. && gN.y>.96 && px<.035) {
      vec2 fibre=vec2(st.x*155.+st.y*57.,st.y*88.);
      float coarse=bNoise(st*48.),fine=bNoise(fibre);
      tone*=1.+.65*(coarse-.5)+.95*(fine-.5)*(1.-smoothstep(.004,.025,px));
      gRough=.97;
    }
  }
  else if (code<6.5) {
    vec3 viewRay=normalize(vWPos-cameraPosition);
    float fresnel=.082+.85*pow(1.-clamp(-dot(viewRay,gN),0.,1.),5.);
    gEmissive=glassOutside(reflect(viewRay,gN),vec2(0.),0.)*fresnel+vTone*.06*(1.-uNight);
    tone=0.;gF0=0.;gRough=.82;
  }
  else if (code<7.5) {gEmissive=vTone*uNight*1.5;gRough=.4;}
  else if (code>8.5) {gEmissive=vTone*uNight*.42;gRough=.4;}   // sign cabinet
  // Undersides are lit by the ground in front of them, which no probe here records.
  diffuseColor.rgb=min(vTone*tone*mix(1.,2.18,smoothstep(.35,.95,-gN.y)),vec3(.95));
}
`,x1=(e,t)=>a=>Ta(e,{uniforms:a,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec2 aTrim;
varying vec2 vTrim;
`,vertexMain:`vTrim=aTrim;
`,surface:su(t),pars:`varying vec2 vTrim;
`+m1+Us+Al}),ru=x1("trim",!1),nu=x1("detail",!0);function c0(e,t,a){return Object.assign(Ta("prop-"+e,{uniforms:{...t,uFade:{value:a}},pars:`uniform float uFade;
varying vec3 vPartPos;
`,vertexPars:`uniform float uFade;
varying vec3 vPartPos;
`,vertexMain:`vPartPos=position;
#ifdef USE_INSTANCING
vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
// Every vertex of an instance takes the same decision.
if (distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)>uFade+6.) transformed=vec3(0.);
#endif
#ifdef USE_INSTANCING_COLOR
vTone*=instanceColor;
#endif
`,surface:`
{
  float k=1.-smoothstep(uFade*.68,uFade*.98,distance(vWPos,cameraPosition));
  if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  float n=bNoise((vWPos.xz*uAnchor.xy+uAnchor.zw)*3.+vWPos.y*5.);
  diffuseColor.rgb=vTone*(.95+.1*n);
  gRough=.5;gMetal=.1;
  gEmissive=step(1.2,vTone.r+vTone.g)*step(vTone.b,vTone.g*.86)*vTone*uNight*2.;
  if (uFade<=120. && vTone.r+vTone.g>1.2 && vTone.b<vTone.g*.86) {
    float across=abs(vPartPos.x)>.062?vPartPos.z-.1075:vPartPos.x;
    float bulb=exp(-dot(vec2(across*29.,(vPartPos.y+.022)*15.),vec2(across*29.,(vPartPos.y+.022)*15.)));
    float socket=smoothstep(.044,.059,vPartPos.y);
    diffuseColor.rgb*=.72+.27*bulb-.18*socket;
    gEmissive=vTone*vec3(1.,.81,.55)*lampOn(lampTurn(vWPos.xz),uNight)*(.65+2.15*bulb);
    gRough=.23;
  }
}`}),{customProgramCacheKey:()=>"bldg-prop-8"})}function ar(e){const t=e.onBeforeCompile,a=e.customProgramCacheKey.bind(e);return e.defaultAttributeValues={...e.defaultAttributeValues,aPorchBulb:[0,0,0]},e.customProgramCacheKey=()=>a()+"-porch",e.onBeforeCompile=(o,s)=>{t.call(e,o,s),o.vertexShader=`attribute vec3 aPorchBulb; varying vec3 vPorchBulb;
`+o.vertexShader,o.vertexShader=o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPorchBulb=aPorchBulb;`),o.fragmentShader=`varying vec3 vPorchBulb;
`+o.fragmentShader,o.fragmentShader=o.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(1.05*lampOn(lampTurn(vPorchBulb.xz),uNight)*pool);
      }`)},e}const iu=`
varying vec2 vUV2;
varying vec4 vFar;
${Us}
`,lu=`
{
  float kind=floor(vFar.w*255.+.5);
  gRough=kind>1.5 && kind<2.5?.93:.8;
  if (kind>.5 && kind<1.5 || kind>3.5) {
    vec2 w=max(fwidth(vUV2),vec2(1e-4)),f=fract(vUV2);
    vec2 size=vFar.xy,lo=vec2((1.-size.x)*.5,vFar.z);
    vec2 c0=vec2(bStripe(vUV2.x,lo.x,lo.x+size.x,w.x),bStripe(vUV2.y,lo.y,lo.y+size.y,w.y));
    float inside=c0.x*c0.y*step(0.,vUV2.y);
    // Casing and frame take about a third of the opening.
    vec2 s2=kind>3.5?size*.96:size*vec2(.78,.84),l2=lo+(size-s2)*.5;
    float glass=bStripe(vUV2.x,l2.x,l2.x+s2.x,w.x)*bStripe(vUV2.y,l2.y,l2.y+s2.y,w.y)*step(0.,vUV2.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,kind>3.5?vec3(.08):vec3(.5),inside*.55);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.078,.08),glass);
    gF0=mix(.04,.085,glass);
    gRough=mix(gRough,.2,glass*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.25,.235),step(vUV2.y,-.02));
    vec2 room=floor(vUV2)+floor((vWPos.xz*uAnchor.xy+uAnchor.zw)*.05);
    float shift=tenantLight(bHash(floor(room*vec2(.33,1.))),kind<1.5);
    float lit=mix(step(.96,bHash(room)),step(.55,bHash(room)),shift);
    gEmissive=glass*lit*uNight*vec3(.18,.14,.095);
  }
}
`,cu=e=>Ta("far",{uniforms:e,options:{side:Ve},vertexPars:`attribute vec4 aFar;
varying vec4 vFar;
varying vec2 vUV2;
`,vertexMain:`vFar=aFar;vUV2=uv;
`,pars:iu,surface:lu}),fu="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@",Jt={columns:9,rows:9,cell:96};function du(){const e=document.createElement("canvas");e.width=Jt.columns*Jt.cell,e.height=Jt.rows*Jt.cell;const t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,e.width,e.height),t.textBaseline="alphabetic",t.textAlign="center",t.globalCompositeOperation="lighter";for(const[o,s]of[[700,"#f00"],[500,"#0f0"]])t.fillStyle=s,t.font=`${o} ${Jt.cell*.8}px Arial, Helvetica, sans-serif`,[...fu].forEach((r,n)=>{const i=(n%Jt.columns+.5)*Jt.cell,l=(Math.floor(n/Jt.columns)+.82)*Jt.cell;t.fillText(r,i,l,Jt.cell*.92)});const a=new pl(e);return a.colorSpace=Ns,a.anisotropy=8,a.generateMipmaps=!0,a.minFilter=Xo,a}function hu(e){return Ta("sign",{uniforms:{...e,uGlyphs:{value:du()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:`varying vec2 vUV2;
`,vertexMain:`vUV2=uv;
`,pars:`varying vec2 vUV2;
uniform sampler2D uGlyphs;
`,surface:`
{
  float a=vUV2.x>1.?texture2D(uGlyphs,vUV2-vec2(1.,0.)).g:texture2D(uGlyphs,vUV2).r;
  if (a<.45) discard;
  diffuseColor.rgb=vTone;
  gRough=.45;
  gEmissive=vTone*uNight*1.6;
}`})}function uu({uniforms:e={}}={}){const t={uNight:e.uNight??he.uNight,uHour:e.uHour??he.uHour,uAnchor:$o};return{bldgWall:ar(Yh(t)),bldgRoof:Xh(t),bldgOpening:ar(_h(t)),bldgFacade:tu(t),bldgTrim:ar(ru(t)),bldgDetail:ar(nu(t)),bldgSign:hu(t),bldgEmblem:Qh(t),bldgFar:cu(t),bldgPropFine:c0("fine",t,120),bldgPropLarge:c0("large",t,520)}}class Xt{constructor(){this.p=[],this.n=[],this.c=[],this.i=[]}quad(t,a,o,s,r){const n=[a[0]-t[0],a[1]-t[1],a[2]-t[2]],i=[s[0]-t[0],s[1]-t[1],s[2]-t[2]],l=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]],c=Math.hypot(...l)||1,f=this.p.length/3;for(const d of[t,a,o,s])this.p.push(...d),this.n.push(l[0]/c,l[1]/c,l[2]/c),this.c.push(...r.map(h=>Math.sqrt(h)));this.i.push(f,f+1,f+2,f,f+2,f+3)}box(t,a,o,s,r,n,i,l=""){return l.includes("f")||this.quad([t,o,n],[a,o,n],[a,s,n],[t,s,n],i),l.includes("b")||this.quad([a,o,r],[t,o,r],[t,s,r],[a,s,r],i),l.includes("l")||this.quad([t,o,r],[t,o,n],[t,s,n],[t,s,r],i),l.includes("r")||this.quad([a,o,n],[a,o,r],[a,s,r],[a,s,n],i),l.includes("u")||this.quad([t,s,n],[a,s,n],[a,s,r],[t,s,r],i),l.includes("d")||this.quad([t,o,r],[a,o,r],[a,o,n],[t,o,n],i),this}tube(t,a,o,s,r,n,i,l,c=!0){for(let f=0;f<i;f++){const d=-f/i*Math.PI*2,h=-(f+1)/i*Math.PI*2,u=[Math.cos(d),Math.sin(d)],p=[Math.cos(h),Math.sin(h)];this.quad([t+u[0]*r,o,a+u[1]*r],[t+p[0]*r,o,a+p[1]*r],[t+p[0]*n,s,a+p[1]*n],[t+u[0]*n,s,a+u[1]*n],l)}return c&&this.disc(t,a,s,n,i,l),this}disc(t,a,o,s,r,n){for(let i=0;i<r;i+=2){const l=c=>[t+Math.cos(-c/r*Math.PI*2)*s,o,a+Math.sin(-c/r*Math.PI*2)*s];this.quad([t,o,a],l(i),l(i+1),l(i+2),n)}}build(){const t=new Le;return t.setAttribute("position",new Be(this.p,3)),t.setAttribute("normal",new Be(this.n,3)),t.setAttribute("color",new Be(this.c,3)),t.setIndex(this.i),t.computeBoundingSphere(),t}}const st=e=>[e,e,e];function b1(e,t,a,o,s){e.disc(t,0,a,o,16,st(.032)),e.disc(t,0,a+.004,o*.24,6,st(.18));for(let r=0;r<s;r++){const n=r*Math.PI/s,i=Math.cos(n)*o,l=Math.sin(n)*o,c=(f,d)=>[t+i*f-l*d,a+.009,l*f+i*d];e.quad(c(1,.037),c(1,-.037),c(-1,-.037),c(-1,.037),st(.31))}}const pu=()=>{const e=new Xt;e.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);const t=[.42,.42,.4],a=st(.07);e.box(-.36,.36,.06,.82,-.36,.36,a,"ud");for(const[o,s]of[[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]])e.box(o-.03,o+.03,.06,.84,s-.03,s+.03,t,"d");for(let o=0;o<9;o++){const s=.1+o*.08;e.box(-.375,.375,s,s+.03,-.375,.375,t,"ud")}return e.box(-.39,.39,.8,.86,-.39,.39,t,"d"),b1(e,0,.865,.3,5),e.build()},vu=()=>{const e=new Xt,t=[.46,.46,.43],a=[.3,.3,.29];e.box(-.5,.5,0,.14,-.5,.5,st(.16),"d"),e.box(-.48,.48,.14,.92,-.48,.48,t,"du"),e.box(-.5,.5,.9,1,-.5,.5,a,"d"),e.box(-.45,-.12,.24,.8,-.486,.486,st(.055),"udlr");for(let o=0;o<5;o++){const s=.284+o*.108;e.box(-.441,-.129,s,s+.042,-.492,.492,st(.205),"udlr")}e.box(.06,.07,.2,.86,-.486,.486,st(.14),"udlr"),e.box(.46,.62,.3,.7,-.28,.28,a,"l");for(const o of[-.255,.2])b1(e,o,1.006,.198,3);return e.build()},gu=()=>{const e=new Xt;return e.box(-.42,.42,0,.22,-.42,.42,st(.3),"d"),e.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],!1).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],!1).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]),e.build()},mu=()=>{const e=new Xt;return e.tube(0,0,-.3,.36,.045,.045,8,st(.12)),e.tube(0,0,-.06,.1,.15,.05,8,st(.05),!1),e.build()},xu=()=>{const e=new Xt;return e.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],"d"),e.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],""),e.build()},bu=()=>{const e=new Xt,t=st(.03);e.box(-.06,.06,-.08,.12,0,.02,t,"b"),e.box(-.02,.02,.1,.13,.02,.13,t,""),e.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],"ud");for(const[a,o]of[[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]])e.box(a-.008,a+.008,-.13,.1,o-.008,o+.008,t,"ud");return e.box(-.085,.085,.08,.1,.025,.19,t,""),e.box(-.05,.05,.1,.14,.06,.155,t,"d"),e.box(-.07,.07,-.14,-.12,.04,.175,t,""),e.build()},wu=()=>{const e=new Xt,t=st(.34);return e.box(-.16,.16,-.3,.24,0,.12,t,"b"),e.box(-.11,.11,-.03,.19,.12,.18,st(.095),"b"),e.box(-.094,.094,-.014,.174,.18,.186,[.58,.61,.56],"budlr"),e.box(-.059,.059,.071,.121,.186,.191,st(.042),"budlr"),e.box(-.074,.074,-.202,-.172,.12,.126,[.57,.21,.055],"budlr"),e.box(-.03,.03,.24,1.1,.02,.08,t,"bud"),e.box(-.02,.02,-1.5,-.3,.02,.06,t,"bud"),e.build()},yu=()=>{const e=new Xt,t=st(.05);return e.box(-.18,.18,-.06,.12,0,.16,t,"bd"),e.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]),e.build()},Au=()=>{const e=new Xt,t=st(.02);for(const a of[-1.62,1.35])e.box(a,a+.27,0,3.1,.02,.42,t,"b");e.box(-1.62,1.62,3.1,3.5,.02,.42,t,"b");for(const a of[-.95,.7])e.box(a,a+.25,-.42,-.05,.02,.17,t,"b");return e.build()},Mu=()=>{const e=new Xt,t=st(.2);for(const a of[-.22,.2])e.box(a,a+.02,0,1,.1,.12,t,"ud");return e.build()},sn=e=>{const t=new Xt,a=.022,o=st(.035),s=12;for(let r=0;r<s;r++){const n=r/s,i=(r+1)/s,l=c=>-e*4*c*(1-c);t.quad([-a,l(n),n],[a,l(n),n],[a,l(i),i],[-a,l(i),i],o),t.quad([a,l(n),n],[-a,l(n),n],[-a,l(i),i],[a,l(i),i],o),t.quad([0,l(n)-a,n],[0,l(i)-a,i],[0,l(i)+a,i],[0,l(n)+a,n],o),t.quad([0,l(n)-a,n],[0,l(n)+a,n],[0,l(i)+a,i],[0,l(i)-a,i],o)}return t.build()};function Su(){const e=(t,a,o,s)=>({lods:[{distance:o,parts:[{geometry:t,material:a,castShadow:s}]}]});return{bldgEmblem:e(new Va(1,1),"bldgEmblem",p1,!1),bldgCondenser:e(pu(),"bldgPropFine",120,!0),bldgPipe:e(mu(),"bldgPropFine",120,!1),bldgBoxVent:e(xu(),"bldgPropFine",120,!1),bldgLamp:e(bu(),"bldgPropFine",120,!1),bldgMeter:e(wu(),"bldgPropFine",120,!1),bldgWallPack:e(yu(),"bldgPropFine",120,!1),bldgDockGear:e(Au(),"bldgPropLarge",520,!1),bldgLadder:e(Mu(),"bldgPropFine",120,!1),bldgRTU:e(vu(),"bldgPropLarge",520,!0),bldgFan:e(gu(),"bldgPropLarge",520,!0),bldgWireA:{...e(sn(2.2),"bldgPropLarge",520,!1),wire:!0},bldgWireB:{...e(sn(4.6),"bldgPropLarge",520,!1),wire:!0},bldgWireC:{...e(sn(8.5),"bldgPropLarge",520,!1),wire:!0}}}function Du(e){return Object.fromEntries(Object.entries(Su()).map(([t,{lods:[{distance:a,parts:[o]}],wire:s}])=>[t,{geometry:o.geometry,material:e[o.material],range:a,castShadow:o.castShadow,...s?{wire:s}:{}}]))}const Za=1.2,Cu={s:3,m:W},rn={s:6,m:Y},Tu={s:6,m:W},f0={c:"#a9afb3",m:Y},Eu={slideBanked(e){const t=[];for(let a=0;a<=9;a++){const o=a/9,s=.24+.96*(1-o*o*(3-2*o)),r=.18*Math.sin(o*Math.PI*2);t.push([[r+.28,s+.19,2.45*o],[r+.19,s+.035,2.45*o],[r-.16,s,2.45*o],[r-.28,s+.16,2.45*o]])}e.sheet(t,.04,Cu),e.post(0,-.08,1.25,.77,.047,f0,6),e.post(0,-.08,2.34,.33,.047,f0,6),e.bar([-.31,Za+.06,.02],[-.31,Za+.63,.02],.034,rn,6),e.bar([.31,Za+.06,.02],[.31,Za+.63,.02],.034,rn,6)},climbRungs(e){for(const t of[-.42,.42])e.bar([t,-.1,1.05],[t,Za+.16,0],.038,rn,6);for(let t=1;t<=5;t++){const a=t/6;e.bar([-.42,a*Za,1-a],[.42,a*Za,1-a],.032,Tu,6)}}},se={s:1,m:Y},Ia={s:2,m:pe},et={s:3,m:W},ua={s:4,m:W},Rt={s:5,m:W},we={s:6,m:W},Ne={s:6,m:Y},Dt={c:"#a9afb3",m:Y},w1={c:"#878d91",m:Y},lo={c:"#1b1c1e",m:Me},Ja={c:"#1f3a5c",m:Me},Bu={c:"#c9b58f",m:pe},Bo={c:"#8a6b48",m:dt},Hn={c:"#a8a298",m:vt},oe=1.2,Pa=.6,Ie=Math.PI*2,ut=(e,t,a,o=3)=>{const s=[];for(const[r,n,i]of[[e/2-a,t/2-a,0],[-e/2+a,t/2-a,1],[-e/2+a,-t/2+a,2],[e/2-a,-t/2+a,3]])for(let l=0;l<=o;l++){const c=(i+l/o)*Math.PI/2;s.push([r+Math.cos(c)*a,n+Math.sin(c)*a])}return s},ko=(e,t,a,o=12)=>Array.from({length:o},(s,r)=>[e+Math.cos(r/o*Ie)*a,t+Math.sin(r/o*Ie)*a]),yr=(e,t,a)=>e.map(([o,s])=>[o+t,s+a]);function nn(e,t,a,o,s,r,n,{holes:i=[],r:l=.08,depth:c=.045,ry:f=0,frame:d=n}={}){e.plate(ut(t,a,l),c,o,s,r,n,{holes:i,ry:f});const h=ut(t-.05,a-.05,l),u=h.map(([p,v])=>f?[o+Math.sin(f)*0,s+v,r-p]:[o+p,s+v,r]);e.tube(u,.032,d,{n:5,steps:24,closed:!0})}const Ro=(e,t,a,o,s=Dt)=>e.post(t,a-.035,o,.07,.078,s,8),ku={...Eu,posts(e){for(const t of[-Pa,Pa])for(const a of[-Pa,Pa])e.bar([t,0,a],[t,.985,a],.0635,se,10),e.bar([t,.965,a],[t,.985,a],.07,we,10),e.add(e.place(cs(.07),t,.985,a),we),e.bar([t,0,a],[t,.06,a],.079,Ia,9)},deck(e){e.plate(ut(1.22,1.22,.05,2),.05,0,-.03,0,Ia,{rx:-Math.PI/2});for(const a of[-1,1])e.box(1.1,.12,.05,0,-.085,a*.585,Ia),e.box(.05,.12,1.1,a*.585,-.085,0,Ia);const t=[];for(let a=-5;a<=5;a++)for(let o=0;o<5;o++){const s=(o-2)*.188+a%2*.026,r=a*.092;t.push([[s-.067,-.003,r+.014],[s+.067,-.003,r+.014],[s+.067,-.003,r-.014],[s-.067,-.003,r-.014]])}e.faces(t,{c:"#26292c",m:Wo});for(const a of[-.5,.5])for(const o of[-.5,.5])e.disc(a,-.002,o,.023,Dt,8);for(const a of[-Pa,Pa])for(const o of[-Pa,Pa])Ro(e,a,-.07,o,Ia)},rail(e){e.bar([-.56,.98,0],[.56,.98,0],.03,se,8),e.bar([-.56,.1,0],[.56,.1,0],.03,se,8);for(let t=-4;t<=4;t++)e.bar([t*.115,.1,0],[t*.115,.98,0],.0155,Ne,6);for(const t of[-1,1])for(const a of[.1,.98])Ro(e,t*.6,a,0)},panel(e){const t=Array.from({length:10},(a,o)=>{const s=o/10*Ie+Math.PI/2,r=o%2?.085:.19;return[-.26+Math.cos(s)*r,.06+Math.sin(s)*r]});nn(e,1.06,.92,0,.53,0,Rt,{holes:[ko(.24,.08,.19,16),t]}),e.add(e.place(new Ts(.2,14,8,0,Ie,0,Math.PI/2),.24,.61,0,Math.PI/2),{c:"#93a7ad",m:W}),e.plate(Array.from({length:16},(a,o)=>{const s=o/16*Ie,r=o%2?.085:.11;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,-.02,.24,.02,we),e.plate(Array.from({length:16},(a,o)=>{const s=o/16*Ie,r=o%2?.06:.08;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,.15,.2,.02,et);for(const a of[-1,1])for(const o of[.2,.86])Ro(e,a*.6,o,0)},beadPanel(e){e.bar([-.56,.98,0],[.56,.98,0],.032,se,8),e.bar([-.56,.1,0],[.56,.1,0],.032,se,8);for(const t of[.3,.54,.78]){e.bar([-.56,t,0],[.56,t,0],.014,Dt,6);for(let a=0;a<6;a++)e.add(e.place(new At(.075,.075,.1,10),-.44+a*.12+(a>2?.2:0),t,0,0,0,Math.PI/2),[we,et,Rt][(a+Math.round(t*10))%3])}for(const t of[-1,1])for(const a of[.1,.98])Ro(e,t*.6,a,0)},panelTicTacToe(e){for(const a of[.1,.98]){e.bar([-.56,a,0],[.56,a,0],.032,se,8);for(const o of[-1,1])Ro(e,o*.6,a,0)}const t=[];for(let a=0;a<3;a++){const o=(a-1)*.326;e.bar([o,.1,0],[o,.98,0],.016,Dt,6);for(let s=0;s<3;s++){const r=.54+(1-s)*.27,n=["XO "," OX","X O"][s][a];e.plate(ut(.27,.19,.045,1),.23,o,r,0,n==="X"?et:n==="O"?Rt:we,{rx:-Math.PI/2});for(const i of[-1,1]){const l=(c,f,d=.097)=>[o+i*c,r+f,i*d];if(n==="X")for(const c of[-1,1])t.push([[-.087,-.014],[.087,-.014],[.087,.014],[-.087,.014]].map(([f,d])=>l((f-c*d)*.707,(d+c*f)*.707,.098+c*.001)));if(n==="O"){const c=(f,d)=>l(Math.cos(f*Ie/10)*d,Math.sin(f*Ie/10)*d);for(let f=0;f<10;f++)t.push([c(f,.074),c(f+1,.074),c(f+1,.046),c(f,.046)])}}}}e.faces(t,{c:"#22292d",m:pe})},arch(e){const t=[];for(let a=0;a<=8;a++){const o=a/8*Math.PI;t.push([Math.cos(o)*.43,.86+Math.sin(o)*.38,0])}e.tube([[.43,.02,0],...t,[-.43,.02,0]],.03,Ne,{n:7,steps:20});for(const a of[-1,1])for(const o of[.15,.62])e.bar([a*.43,o,0],[a*.56,o,0],.022,Ne,6)},roofPeak(e){const a=[[-.9,0,-.9],[.9,0,-.9],[.9,0,.9],[-.9,0,.9]];for(let o=0;o<4;o++){const s=a[o],r=a[(o+1)%4],n=[];for(let i=0;i<=5;i++){const l=i/5,c=.72*Math.pow(l,.78),f=[];for(let d=0;d<=4;d++){const h=d/4,u=.035*Math.sin(h*Math.PI)*(1-l);f.push([(s[0]+(r[0]-s[0])*h)*(1-l),c-u,(s[2]+(r[2]-s[2])*h)*(1-l)])}n.push(f)}e.sheet(n,.045,ua),e.bar(s,r,.036,ua,7),e.tube(n.map(i=>[i[0][0]*1.01,i[0][1]+.015,i[0][2]*1.01]),.03,we,{n:6,steps:10})}e.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],we,14);for(const o of[-1,1])e.bar([-.6,-.02,o*.6],[.6,-.02,o*.6],.032,se,7),e.bar([o*.6,-.02,-.6],[o*.6,-.02,.6],.032,se,7)},roofBarrel(e){const t=[];for(let a=0;a<=12;a++){const o=Math.PI*(a/12);t.push([.88,.44,0,-.44,-.88].map(s=>[s,Math.sin(o)*.56,Math.cos(o)*.84]))}e.sheet(t,.045,ua);for(const a of[-.88,-.3,.3,.88])e.tube(Array.from({length:11},(o,s)=>{const r=Math.PI*(s/10);return[a,Math.sin(r)*.58,Math.cos(r)*.86]}),.032,a*a>.5?we:ua,{n:6,steps:18});for(const a of[-1,1])e.plate([[-.78,0],...Array.from({length:9},(o,s)=>{const r=Math.PI*(1-(s+1)/10);return[Math.cos(r)*.78,Math.sin(r)*.52]}),[.78,0]],.04,a*.74,0,0,Rt,{ry:Math.PI/2,holes:[ko(0,.24,.12,12)]});for(const a of[-1,1])e.bar([-.6,-.02,a*.6],[.6,-.02,a*.6],.032,se,7)},roofLeaf(e){const a=[];for(let o=0;o<=9;o++){const s=o/9*2-1,r=.92*Math.sqrt(Math.max(.02,1-s*s*.72));a.push([1,.5,0,-.5,-1].map(n=>[n*r,.28+.16*s-.1*n*n,s*1.02]))}e.sheet(a,.04,ua),e.tube(a.map(o=>[o[2][0],o[2][1]-.06,o[2][2]]),.04,se,{n:7,steps:12});for(const[o,s]of[[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]])e.bar([o,-.02,s],[o*.12,.22+s*.12,s*.75],.03,se,6)},slideStraight(e){or(e,0),sr(e,0,.58)},slideDouble(e){or(e,-.31),or(e,.31),sr(e,0,1.1)},slideWave(e){or(e,0,[[0,oe],[.22,oe-.01],[.42,oe-.13],[.75,.86],[1,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]),sr(e,0,.58)},slideSpiral(e){const t=[];for(let r=0;r<=30;r++){const n=r/30,i=-Math.PI/2+n*1.18*Ie,l=oe-.02-(oe-.36)*Math.min(1,n*1.04),c=[];for(const[f,d]of[[.74+.4,.27],[.74+.41,.2],[.74+.35,.05],[.74+.14,0],[.74-.14,0],[.74-.33,.05],[.74-.38,.18],[.74-.37,.23]])c.push([f*Math.cos(i),l+d,.97+f*Math.sin(i)*.98]);t.push(c)}e.sheet(t,.04,et);for(const r of[[.74+.405,.27],[.74-.375,.23]])e.tube(t.map((n,i)=>{const l=i/30,c=-Math.PI/2+l*1.18*Ie,f=oe-.02-(oe-.36)*Math.min(1,l*1.04);return[r[0]*Math.cos(c),f+r[1],.97+r[0]*Math.sin(c)*.98]}),.03,et,{n:6,steps:40});e.post(0,0,.97,oe+.95,.0635,se,10),e.add(e.place(cs(.07),0,oe+.95,.97),we);for(const r of[.2,.45,.7,.92]){const n=-Math.PI/2+r*1.18*Ie,i=oe-.08-(oe-.36)*r;e.bar([0,i,.97],[Math.cos(n)*.74,i,.97+Math.sin(n)*.74],.028,Dt,6),Ro(e,0,i,.97)}const s=-Math.PI/2+1.18*Ie;e.post(Math.cos(s)*(.74+.1),0,.97+Math.sin(s)*(.74+.1),.33,.05,se,8),sr(e,0,.6)},slideTube(e){const t=(o,s,r,n,i=.4)=>Array.from({length:15},(l,c)=>{const f=-c/14*Ie;return[o+Math.cos(f)*i,s+Math.sin(f)*i*Math.cos(n),r+Math.sin(f)*i*Math.sin(n)]}),a=[[0,oe+.4,0,0],[0,oe+.38,.28,.15],[0,oe+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];e.sheet(a.map(([o,s,r,n])=>t(o,s,r,n)),.035,et);for(const o of[1,2,3,4,5]){const[,s,r,n]=a[o];e.add(e.place(new ys(.425,.035,5,16),0,s,r,n),we);for(let i=0;i<8;i++){const l=i*Ie/8,c=.452*Math.sin(l);e.add(e.place(new nc(.021),.452*Math.cos(l),s+c*Math.cos(n),r+c*Math.sin(n),n),Dt)}}e.add(e.place(new ys(.43,.045,7,22),0,.52,2.55),et),nn(e,1.08,1,0,.58+oe-.06,-.02,Rt,{holes:[ko(0,0,.4,18)]}),e.post(0,0,1.5,.36,.055,se,8),e.post(0,0,2.3,.16,.05,se,8)},stairs(e){for(let t=0;t<5;t++)e.plate(ut(.94,.29,.03,1),.05,0,oe-.2-t*.2,.15+t*.26,Ia,{rx:-Math.PI/2}),e.box(.9,.15,.012,0,oe-.29-t*.2,.03+t*.26,{c:"#26292c",m:Wo});for(const t of[-1,1]){e.beam([t*.48,oe-.12,.02],[t*.48,.1,1.4],.035,.2,se),e.tube([[t*.5,oe+.9,0],[t*.5,oe+.78,.14],[t*.5,1.02,1.26],[t*.5,.74,1.44],[t*.5,0,1.46]],.03,Ne,{n:7,steps:16});for(const a of[.42,.9])e.bar([t*.5,oe+.05-a*.82,a],[t*.5,oe+.86-a*.82,a],.02,Ne,6);e.bar([t*.5,oe+.42,.05],[t*.5,.48,1.44],.022,Ne,6)}},climbWall(e){const t=[],a=(s,r)=>.035*Math.sin(s*9+r*5)+.03*Math.sin(r*11-s*4);for(let s=0;s<=8;s++){const r=s/8*1.3,n=r>1?.54-(r-1)*.35:.54;t.push([1,.5,0,-.5,-1].map(i=>[i*n,r*.945,.44-r*.343+(i*i<1?a(i,r):0)]))}e.sheet(t,.07,Rt),[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]].forEach(([s,r],n)=>e.add(e.place(new qo(.075,0),s,r*.944,.44-r*.343+.05),[we,ua,et][n%3]));for(const s of[-1,1])e.tube([[s*.4,1.1,.1],[s*.4,1.5,.14],[s*.4,1.62,.02]],.026,Ne,{n:6,steps:8})},climbNet(e){for(const a of[-1,1])e.tube([[a*.5,0,1.02],[a*.5,.6,.62],[a*.5,oe+.02,.06],[a*.5,oe+.7,0]],.045,se,{n:8,steps:14});const t=(a,o)=>[a,o*oe,1-.93*o];for(let a=1;a<=6;a++)e.bar(t(-.5,a/6.5),t(.5,a/6.5),.018,Ja,5);for(let a=-2;a<=2;a++)e.bar(t(a*.17,0),t(a*.17,1),.018,Ja,5);for(let a=1;a<=6;a++)for(let o=-2;o<=2;o++){const s=t(o*.17,a/6.5);e.ball(s[0],s[1],s[2],.03,{c:"#12161b",m:W},6,4)}},climbArch(e){const t=a=>[[a*.38,0,1.25],[a*.38,.7,1.12],[a*.38,1.12,.72],[a*.38,oe+.12,.3],[a*.38,oe+.02,.02]];for(const a of[-1,1])e.tube(t(a),.036,Ne,{n:8,steps:18}),e.tube([[a*.42,.5,1.28],[a*.42,1.2,1.05],[a*.42,1.78,.4],[a*.42,1.9,.02]],.024,Ne,{n:6,steps:12});for(const[a,o]of[[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]])e.bar([-.38,a,o],[.38,a,o],.028,Ne,7)},podSteps(e){for(const[t,a,o]of[[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1,.36]])e.post(t,0,o,a-.06,.055,se,9),e.lathe([[.05,a-.09],[.2,a-.06],[.21,a-.02],[.17,a],[0,a]],we,14,t,0,o);for(const t of[-1,1])e.tube([[t*.52,0,1.6],[t*.52,1,1.5],[t*.52,oe+.75,.5],[t*.52,oe+.7,0]],.03,Ne,{n:7,steps:14})},firePole(e){e.bar([0,0,.6],[0,oe+1.12,.6],.03,Dt,9,!0),e.tube([[0,oe+1.1,.6],[0,oe+1.05,.22],[0,oe+1,0]],.03,Dt,{n:8,steps:9});const t=[];for(let a=0;a<=26;a++){const o=a/26*Ie*2.2;t.push([Math.cos(o)*.26,.15+a/26*(oe+.3),.6+Math.sin(o)*.26])}e.tube(t,.022,Ne,{n:6,steps:46})},bridge(e){for(let t=0;t<8;t++){const a=-.525+t*.15,o=-.1*(1-(a/.6)**2);e.box(.9,.05,.125,0,o-.025,a,Ia)}for(const t of[-1,1]){const a=o=>.95-.1*(1-(o/.6)**2);e.tube([[t*.5,a(-.6),-.6],[t*.5,a(0),0],[t*.5,a(.6),.6]],.03,se,{n:7,steps:9}),e.tube([[t*.47,-.03,-.6],[t*.47,-.14,0],[t*.47,-.03,.6]],.026,se,{n:7,steps:9});for(let o=-4;o<=4;o++){const s=o*.13;e.bar([t*.48,-.1*(1-(s/.6)**2),s],[t*.5,a(s),s],.0145,se,5)}}},tunnel(e){const t=a=>Array.from({length:17},(o,s)=>{const r=-s/16*Ie;return[Math.cos(r)*.42,.46+Math.sin(r)*.42,a]});e.sheet([t(-.6),t(-.2),t(.2),t(.6)],.035,et);for(const a of[-.58,0,.58])e.add(e.place(new ys(.44,.032,6,22),0,.46,a),we);for(const a of[-1,1])e.add(e.place(new Es(.14,14),a*.43,.5,-.3,0,a*Math.PI/2),{c:"#1c2226",m:Wo});e.box(.5,.06,1.2,0,-.02,0,Ia)},monkeyBars(e){for(const t of[-1.5,1.5])for(const a of[-1,1])e.post(a*.5,0,t,2.28,.0635,se,10),e.add(e.place(cs(.07),a*.5,2.28,t),we);for(const t of[-1.5,1.5])for(const a of[.35,.75,1.15])e.bar([-.5,a,t],[.5,a,t],.026,Ne,7);for(const t of[-1,1])e.tube([[t*.5,2.12,-1.56],[t*.5,2.22,-.75],[t*.5,2.25,0],[t*.5,2.22,.75],[t*.5,2.12,1.56]],.036,Ne,{n:8,steps:16});for(let t=-4;t<=4;t++)e.bar([-.5,2.25-.008*t*t,t*.3],[.5,2.25-.008*t*t,t*.3],.022,Dt,7)},swingBay(e){d0(e,!1)},swingToddler(e){d0(e,!0)},basketSwing(e){for(const t of[-1,1])e.tube([[t*1.7,0,-1],[t*1.62,1.5,-.4],[t*1.5,2.5,0],[t*1.62,1.5,.4],[t*1.7,0,1]],.055,se,{n:8,steps:20});e.bar([-1.5,2.5,0],[1.5,2.5,0],.06,se,10,!0),e.torus(0,.55,.06,.56,.06,lo,{n:7,m:26});for(let t=0;t<7;t++){const a=-.48+t*.16,o=Math.sqrt(.31-a*a);e.bar([a,.54,.06-o],[a,.54,.06+o],.011,Ja,4),e.bar([-o,.53,.06+a],[o,.53,.06+a],.011,Ja,4)}for(const[t,a]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([t*.39,.58,.06+a*.39],[t*.62,2.44,0],.014,w1,5)},dome(e){const a=[0,.42,.78,1.12,1.42],o=[],s=(n,i,l,c)=>[1.75*Math.sin(n)*Math.cos((i+c)/l*Ie),Math.max(0,1.75*Math.cos(n)-.2),1.75*Math.sin(n)*Math.sin((i+c)/l*Ie)];a.forEach((n,i)=>{o.push(i===0?[[0,1.75-.2,0]]:Array.from({length:8},(l,c)=>s(n,c,8,i%2*.5)))});const r=(n,i)=>e.bar(n,i,.024,Ne,6);for(let n=1;n<o.length;n++)for(let i=0;i<8;i++)n<o.length-1&&r(o[n][i],o[n][(i+1)%8]),n===1?i%2===0&&r(o[0][0],o[1][i]):(r(o[n][i],o[n-1][i]),r(o[n][i],o[n-1][(i+(n%2?1:7))%8]));for(let n=0;n<8;n++){const i=o[4][n];e.bar(i,[i[0]*1.01,0,i[2]*1.01],.026,Ne,6),e.ball(...o[2][n],.05,se,7,5)}e.ball(0,1.75-.2,0,.075,we,9,6)},netTower(e){const t=[0,3.9,0],a=6,o=2;e.post(0,0,0,3.95,.085,se,12),e.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],we,14);const s=(r,n)=>{const i=n/a*Ie,l=o*(1-r)+.1*r;return[l*Math.cos(i),.05+r*3.75,l*Math.sin(i)]};for(let r=0;r<a;r++){e.bar(s(0,r),t,.022,Ja,6);for(const i of[.1,.22,.34,.46,.58,.7,.82])e.bar(s(i,r),s(i,r+1),.016,Ja,4),i<.6&&e.ball(...s(i,r),.035,{c:"#12161b",m:W},6,4);for(const i of[.1,.34,.58])e.bar(s(i,r),[0,.2+i*3.4,0],.015,Ja,4);const n=s(0,r);e.post(n[0],-.05,n[2],.22,.075,se,9)}},spinner(e){e.lathe([[0,.18],[1,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1,.33],[0,.33]],et,28),e.lathe([[.32,0],[.32,.18]],se,14);for(let t=0;t<6;t++)e.box(.5,.006,.02,Math.cos(t*1.047)*.66,.333,Math.sin(t*1.047)*.66,{c:"#26292c",m:Wo},{ry:-t*1.047});for(let t=0;t<4;t++){const a=t/4*Ie,o=Math.cos(a),s=Math.sin(a);e.tube([[o*.2,.33,s*.2],[o*.24,1,s*.24],[o*.6,1.07,s*.6],[o*.93,.84,s*.93],[o*.97,.33,s*.97]],.03,Ne,{n:7,steps:14})}e.post(0,.33,0,.68,.07,se,10),e.add(e.place(cs(.075),0,1.01,0),we)},springRider(e){const t=[];for(let o=0;o<=30;o++){const s=o/30*Math.PI*8;t.push([Math.cos(s)*.12,.03+o/30*.34,Math.sin(s)*.12])}e.tube(t,.026,{c:"#2a2c2f",m:Y},{n:5,steps:52}),e.post(0,0,0,.03,.22,Dt,12),e.box(.26,.05,.72,0,.39,0,Rt);const a=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];for(const o of[-1,1])e.plate(a,.05,o*.13,0,0,et,{ry:-Math.PI/2});for(const o of[-1,1]){e.plate([[.26,.9],[.26,1.08],[.4,.985]],.038,o*.13,0,0,et,{ry:-Math.PI/2});for(const[s,r,n,i,l]of[[.158,.859,.46,.058,"#f7f4da"],[.162,.86,.473,.032,"#171b23"],[.158,.725,.565,.019,"#784331"]])e.add(e.place(new Es(i,8),o*s,r,n,0,o*Math.PI/2),l)}e.plate(ut(.3,.34,.08),.06,0,.66,-.1,we,{rx:-Math.PI/2}),e.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,et,{ry:-Math.PI/2}),e.bar([-.28,.84,.24],[.28,.84,.24],.024,Ne,8,!0),e.bar([-.26,.47,.14],[.26,.47,.14],.024,Ne,8,!0)},seesaw(e){for(const a of[-1,1])e.bar([a*.26,0,0],[a*.07,.62,0],.05,se,9);e.bar([-.18,.62,0],[.18,.62,0],.065,se,10,!0);const t=a=>.66+a*.1;e.beam([0,t(-1.6),-1.6],[0,t(1.6),1.6],.12,.1,we);for(const a of[-1,1])e.plate(ut(.34,.36,.09),.06,0,t(a*1.44)+.08,a*1.44,et,{rx:-Math.PI/2}),e.tube([[-.2,t(a*1.16)+.02,a*1.14],[-.2,t(a*1.16)+.34,a*1.14],[.2,t(a*1.16)+.34,a*1.14],[.2,t(a*1.16)+.02,a*1.14]],.024,Ne,{n:7,steps:14}),e.bar([0,t(a*1.5)-.05,a*1.5],[0,t(a*1.5)-.24,a*1.5],.07,lo,8,!0)},balanceBeam(e){for(const t of[-1.15,0,1.15])e.post(0,0,t,.28,.0635,se,9);e.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,we,{n:8,steps:20})},boulder(e){const t=new qo(1,2),a=t.attributes.position;for(let i=0;i<a.count;i++){const l=a.getX(i),c=a.getY(i),f=a.getZ(i),d=1+.13*Math.sin(l*3.1+c*2.3)+.1*Math.sin(f*4.2-c*3.7)+.06*Math.sin(l*7.1+f*6.3);a.setXYZ(i,l*d*.95,Math.max(-.1,c*d*.72+.42),f*d*.78)}const o=t.attributes.normal;t.deleteAttribute("normal"),t.computeVertexNormals();const s=t.attributes.normal,r=new K,n=new K;for(let i=0;i<a.count;i++)r.fromBufferAttribute(o,i).multiplyScalar(.68).addScaledVector(n.fromBufferAttribute(s,i),.32).normalize(),s.setXYZ(i,r.x,r.y,r.z);e.add(t,{c:"#8d867a",m:vt});for(const i of[[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]]){const l=new K(...i),c=new K;let f=1/0;for(let d=0;d<a.count;d+=3){r.fromBufferAttribute(a,d).add(n.fromBufferAttribute(a,d+1)).add(n.fromBufferAttribute(a,d+2)).multiplyScalar(1/3);const h=r.distanceToSquared(l);h<f&&(f=h,c.copy(r))}e.add(e.place(new qo(.09,0),c.x,c.y,c.z),we)}},sandbox(e){for(const t of[-1,1])e.box(1.06,.3,.07,0,.13,t*.5,Bo),e.box(.07,.3,1,t*.5,.13,0,Bo);e.box(1.1,.03,.12,0,.29,.49,Bo).box(1.1,.03,.12,0,.29,-.49,Bo).box(.12,.03,1,.49,.288,0,Bo).box(.12,.03,1,-.49,.288,0,Bo),e.box(.96,.02,.96,0,.16,0,Bu)},playHouse(e){for(const a of[-.8,.8])for(const o of[-.64,.64])e.post(a,0,o,1.5,.0635,se,9);nn(e,1.5,.82,0,.5,-.64,Rt,{holes:[ko(-.35,.06,.18,14),yr(ut(.36,.36,.05),.35,.06)]});for(const a of[-1,1])e.plate(ut(1.18,.82,.06,2),.045,a*.8,.5,0,Rt,{ry:Math.PI/2,holes:[ko(0,.08,.2,14)]});e.plate(ut(1.5,.34,.05,2),.05,0,.68,.6,we,{rx:-Math.PI/2}),((a,o)=>e.sheet([[[a,1.42,-.88],[o,2.08,-.88]],[[a,1.42,0],[o,2.06,0]],[[a,1.42,.88],[o,2.08,.88]]],.05,ua))(1.04,0),e.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,ua),e.bar([0,2.09,-.9],[0,2.09,.9],.045,we,8,!0),e.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,Rt,{holes:[ko(0,1.68,.11,12)]})},music(e){for(const t of[-1,1])e.post(t*.62,0,0,1.35,.055,se,9);e.bar([-.62,1.3,0],[.62,1.3,0],.04,se,8,!0),e.bar([-.62,.45,0],[.62,.45,0],.03,se,8);for(let t=0;t<7;t++)e.bar([-.48+t*.16,1.24,0],[-.48+t*.16,1.1-.07*t,0],.045,[we,et,ua][t%3],9,!0)},shadeSail(e){const s=[];for(const[r,n,i]of[[-3,-3,3.7],[3,-3,3],[3,3,3.7],[-3,3,3]])e.bar([r*1.06,0,n*1.06],[r,i+.1,n],.1,se,11,!0),e.post(r*1.06,0,n*1.06,.12,.2,Hn,12);for(let r=0;r<=10;r++){const n=[],i=r/10;for(let l=0;l<=10;l++){const c=1-l/10,f=.42*(4*c*(1-c))*((i-.5)*2)**2*Math.sign(.5-i),d=.42*(4*i*(1-i))*((c-.5)*2)**2*Math.sign(.5-c),h=(1-c)*(1-i)*3.7+c*(1-i)*3+c*i*3.7+(1-c)*i*3;n.push([-3+6*c+d,h-.16*Math.sin(c*Math.PI)*Math.sin(i*Math.PI),-3+6*i+f])}s.push(n)}e.sheet(s,.014,{s:4,m:Me})},ruleSign(e){for(const t of[-1,1])e.post(t*.46,0,0,1.8,.0635,se,9),e.add(e.place(cs(.07),t*.46,1.8,0),we);e.plate(ut(.98,.78,.06,2),.04,0,1.32,0,Rt),e.plate(ut(.84,.52,.03,1),.048,0,1.25,0,{c:"#ece8dc",m:pe}),e.box(.74,.08,.049,0,1.6,0,we);for(let t=0;t<5;t++)e.box(.64-t%2*.12,.018,.052,-.04+t%2*-.05,1.44-t*.085,0,{c:"#4b5358",m:pe})},ramp(e){e.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,Hn,{ry:-Math.PI/2});for(const t of[-1,1])e.box(.07,.12,1.7,t*.76,.1,0,{c:"#3c4044",m:pe})},sprayArch(e){const t=[];for(let a=0;a<=12;a++){const o=a/12*Math.PI;t.push([Math.cos(o)*1.1,1.25+Math.sin(o)*1,0])}e.tube([[1.1,0,0],...t,[-1.1,0,0]],.075,Ne,{n:9,steps:34});for(let a=1;a<8;a++){const o=a/8*Math.PI,s=Math.cos(o)*1.04,r=1.25+Math.sin(o)*.94;e.bar([s,r,0],[s*.96,.03,.12],.006,{c:"#cfe2ea",m:W},3)}},sprayPost(e){e.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],Ne,12);for(let t=0;t<6;t++){const a=t/6*Ie,o=Math.cos(a),s=Math.sin(a);e.tube([[o*.12,1.62,s*.12],[o*.5,1.75,s*.5],[o*.85,1.1,s*.85],[o*1,.02,s*1]],.006,{c:"#cfe2ea",m:W},{n:3,steps:8})}},sprayFlower(e){e.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:"#3f8d4b",m:W},{n:8,steps:14});for(let t=0;t<6;t++){const a=t/6*Ie;e.add(e.place(new Ts(.26,9,6),.05+Math.cos(a)*.34,2.22,Math.sin(a)*.34),t%2?et:we)}e.ball(.05,2.28,0,.2,{c:"#e9c126",m:W},10,6,.7);for(let t=0;t<5;t++){const a=t/5*Ie;e.bar([.05+Math.cos(a)*.3,2.1,Math.sin(a)*.3],[.05+Math.cos(a)*.42,.02,Math.sin(a)*.42],.006,{c:"#cfe2ea",m:W},3)}},sprayBucket(e){e.post(-.9,0,0,3.6,.1,se,11),e.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,Ne,{n:8,steps:12}),e.lathe([[0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],et,18,.35,0,0),e.torus(.35,3.12,0,.51,.03,we,{n:5,m:22});for(const t of[-1,1])e.bar([.35,3.1,t*.5],[.35,3.62,t*.12],.02,Dt,6)}};function d0(e,t){e.bar([-1.7,2.45,0],[1.7,2.45,0],.06,se,11,!0);for(const s of[-1,1]){for(const r of[-1,1])e.bar([s*1.7,2.45,0],[s*(1.7+.02),0,r*1.08],.052,se,9),e.post(s*(1.7+.02),0,r*1.08,.05,.11,Hn,9);e.ball(s*1.7,2.45,0,.1,we,10,7)}for(const[s,r]of[[-.8,.1],[.8,-.06]]){const n=t?.2:.25;for(const i of[-1,1]){e.post(s+i*n,2.45-.14,0,.1,.03,Dt,7);const l=13;for(let c=0;c<l;c++){const f=c/l,d=(c+1.04)/l,h=u=>[s+i*(n+(t?.02:-.01)*u),2.45-.13-(2.45-.13-.66)*u,r*u];e.bar(h(f),h(d),c%2?.015:.011,w1,4)}e.bar([s+i*n,.7,r],[s+i*n,.6,r],.02,{c:"#17181a",m:W},6)}if(t){const i=(l,c,f,d=0,h=Ie)=>Array.from({length:f+1},(u,p)=>{const v=d-p/f*h;return[s+Math.cos(v)*c,l,r+Math.sin(v)*c*.86]});e.sheet([i(.83,.21,16),i(.81,.225,16),i(.71,.217,16)],.018,lo),e.sheet([i(.72,.217,12,.45,Math.PI+.9),i(.55,.198,12,.45,Math.PI+.9),i(.48,.175,12,.45,Math.PI+.9)],.018,lo),e.plate(ut(.36,.3,.13,3),.035,s,.485,r,lo,{rx:-Math.PI/2}),e.beam([s,.48,r+.13],[s,.74,r+.18],.06,.024,lo);for(const l of[-1,1])e.bar([s+l*.21,.76,r],[s+l*.23,.76,r],.024,Dt,7,!0)}else{const i=[];for(let l=0;l<=6;l++){const c=l/6*2-1;i.push([[s+c*.25,.61-.11*(1-c*c),r-.085],[s+c*.25,.6-.11*(1-c*c),r],[s+c*.25,.61-.11*(1-c*c),r+.085]])}e.sheet(i,.026,lo)}}}function or(e,t,a=[[0,oe],[.22,oe-.01],[.38,oe-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]){const s=a.map(([r,n],i)=>{const l=i===0?.17:i===a.length-1?.1:.23;return[[t+.24+.055,n+l-.02,r],[t+.24+.04,n+l,r],[t+.24+.005,n+l*.6,r],[t+.24-.06,n,r],[t-.24+.06,n,r],[t-.24-.005,n+l*.6,r],[t-.24-.04,n+l,r],[t-.24-.055,n+l-.02,r]]});e.sheet(s,.035,et,{ends:!0});for(const r of[1,6])e.tube(s.map(n=>n[r]),.03,et,{n:6,steps:16});for(const r of[-1,1])e.post(t+r*.17,0,2.2,.25,.045,se,8),e.bar([t+r*.22,a[4][1]-.02,a[4][0]],[t+r*.22,0,a[4][0]+.06],.036,se,7)}function sr(e,t,a){const o=ut(a+.34,1,.16),s=yr(ut(a-.02,.74,.2),0,-.13);e.plate(yr(o,t,oe+.52),.05,0,0,.02,Rt,{holes:[yr(s,t,oe+.52)]}),e.tube([[t-a/2-.06,oe+.78,.1],[t-a/2+.02,oe+.86,.16],[t+a/2-.02,oe+.86,.16],[t+a/2+.06,oe+.78,.1]],.026,Ne,{n:6,steps:10})}function cs(e){return new Ts(e,10,3,0,Ie,0,Math.PI/2)}const Ru={slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,panelTicTacToe:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240},Iu=new Set(["arch","ruleSign","ramp"]);function Pu(e){const t={};for(const[a,o]of Object.entries(ku)){const s=new Ot;o(s),t["play."+a]=e(s.build(),Ru[a],!Iu.has(a))}return t}const ln={c:"#e8e8e4",m:W},h0={c:"#d2541c",m:Y};function y1(e,t=!1){const a=t?.65:.915,o=t?.43:.535,s=t?3.36:3.425,r=t?.029:.048;e.box(a*2,o*2,.03,0,s,0,ln);const n=[];for(const[c,f,d]of[[a-.006,s-o+.006,s+o-.006],[.305,3.05,3.505]])for(const[h,u,p,v]of[[-c,f,c,f+r],[-c,d-r,c,d],[-c,f+r,-c+r,d-r],[c-r,f+r,c,d-r]])n.push([[h,u,.018],[p,u,.018],[p,v,.018],[h,v,.018]]);e.faces(n,t?{s:3,m:W}:{c:"#b0302a",m:W}),e.torus(0,3.05,.38,.2286,.014,h0,{n:5,m:t?16:20}),e.box(.16,.1,.17,0,3.025,.09,h0);const i=t?8:10,l=(c,f,d)=>{const h=c*Math.PI*2/i;return[Math.cos(h)*d,f,.38+Math.sin(h)*d]};for(let c=0;c<i;c++){const f=l(c+.5,2.83,.147);for(const d of[c,c+1])e.bar(l(d,3.04,.226),f,.005,ln,3),e.bar(f,l(d,2.635,.127),.005,ln,3)}}const gt={s:1,m:Y},Fe={c:"#a5abae",m:Y},_a={c:"#25282b",m:Y},$e={c:"#e8e8e4",m:W},cn={c:"#d2541c",m:Y},$a={c:"#b9bec1",m:Y},fs={c:"#1f3a2c",m:Y},pa={c:"#a29d93",m:vt},zu={c:"#a98a64",m:vt},ds={c:"#e0b01c",m:Y},hs={c:"#7d6146",m:dt},Lu={netPost(e){e.post(0,0,0,1.07,.045,fs,9),e.ball(0,1.07,0,.047,fs,8,5),e.box(.09,.14,.07,0,.62,.05,_a)},netPostTall(e){e.post(0,0,0,2.5,.05,gt,9),e.ball(0,2.5,0,.052,gt,8,5),e.post(0,0,0,1.7,.09,{c:"#26456b",m:Me},10)},netBand(e){e.box(1,.065,.012,0,0,0,$e)},centreStrap(e){e.box(.05,.9,.014,0,.45,0,$e)},hoop(e){e.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.025]],.07,gt,{n:9,steps:14});for(const t of[-1,1])e.bar([0,2.75,-1.14],[t*.46,3.5,-.015],.03,gt,6);e.box(.23,.38,.045,0,3.2,-.035,gt),y1(e)},soccerGoal(e){for(const s of[-1,1])e.post(s*3.66,0,0,2.44+.06,.06,$e,9),e.bar([s*3.66,2.44,0],[s*3.66,2.44,-.9],.03,$e,6),e.bar([s*3.66,2.44,-.9],[s*3.66,.03,-2],.03,$e,6),e.bar([s*3.66,.03,0],[s*3.66,.03,-2],.03,$e,6);e.bar([-3.66,2.44,0],[3.66,2.44,0],.06,$e,9),e.bar([-3.66,.03,-2],[3.66,.03,-2],.03,$e,6)},footballGoal(e){e.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3,-.8],[0,3.05,0]],.09,ds,{n:9,steps:16}),e.bar([-3.55,3.05,0],[3.55,3.05,0],.07,ds,9,!0);for(const t of[-1,1])e.post(t*3.55,3,0,6.1,.05,ds,8);e.post(0,0,-1.9,1.8,.26,{c:"#2a4a7a",m:Me},12)},lacrosseGoal(e){for(const a of[-1,1])e.post(a*.915,0,0,1.83,.025,cn,7),e.bar([a*.915,1.83,0],[0,.03,-2.1],.012,$e,5),e.bar([a*.915,.03,0],[0,.03,-2.1],.02,cn,6);e.bar([-.915,1.83,0],[.915,1.83,0],.025,cn,7,!0)},hockeyGoal(e){const o={c:"#b3211f",m:Y};for(const s of[-1,1])e.post(s*.915,0,0,1.22,.03,o,8),e.tube([[s*.915,1.22,0],[s*.915*.9,1.22-.02,-.5],[s*.915*.8,.03,-1.05]],.018,$e,{n:5,steps:6}),e.tube([[s*.915,.03,0],[s*.915,.03,-.7],[s*.915*.55,.03,-1.1],[0,.03,-1.12]],.025,o,{n:6,steps:8});e.bar([-.915,1.22,0],[.915,1.22,0],.03,o,8,!0),e.bar([-.915*.9,1.22-.02,-.5],[.915*.9,1.22-.02,-.5],.018,$e,5)},teamBench(e){e.box(4.5,.045,.28,0,.46,0,$a),e.box(4.5,.22,.04,0,.78,-.2,$a);for(const t of[-2,-.67,.67,2])e.bar([t,0,.12],[t,.46,.02],.025,Fe,6),e.bar([t,0,-.2],[t,.9,-.22],.025,Fe,6),e.bar([t,.44,-.2],[t,.44,.13],.02,Fe,5)},dugout(e){e.box(7,.1,2.3,0,.03,0,pa);for(const a of[-3.5,0,3.5])e.post(a,0,-1.05,2.35,.04,gt,8),e.post(a,0,1.05,2.6,.04,gt,8),e.bar([a,2.35,-1.05],[a,2.6,1.05],.03,gt,6);e.add(e.place(new _n(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:Y}),e.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:Y}),e.box(6.8,.05,.32,0,.5,-.75,$a),e.box(6.8,.24,.04,0,.82,-.98,$a);for(const a of[-3.1,-1,1,3.1])e.box(.06,.48,.3,a,.26,-.75,Fe);e.box(7,.95,.05,0,.55,-1.09,{s:1,m:Y});for(const a of[-1,1])e.box(.05,.95,2.1,a*3.5,.55,0,{s:1,m:Y}),e.bar([a*3.5,1.6,-1.05],[a*3.5,1.6,1.05],.02,gt,5);e.bar([-3.5,1.15,1.05],[-.7,1.15,1.05],.025,gt,6),e.bar([.7,1.15,1.05],[3.5,1.15,1.05],.025,gt,6)},bleacher(e){for(let t=0;t<5;t++){const a=.42+t*.3,o=-t*.62;e.box(4.5,.05,.25,0,a,o,$a),t&&e.box(4.5,.045,.28,0,a-.3,o+.32,$a)}for(const t of[-2,0,2])e.bar([t,.04,.2],[t,.04,-2.75],.03,Fe,5),e.bar([t,.06,.1],[t,1.6,-2.6],.03,Fe,5),e.bar([t,.04,-2.6],[t,2.55,-2.75],.03,Fe,5),e.bar([t,.04,-1.3],[t,1.02,-1.3],.025,Fe,5),e.bar([t,.04,-2.4],[t,1,-1.25],.02,Fe,4);for(const t of[1.95,2.25,2.55])e.bar([-2.25,t,-2.72],[2.25,t,-2.72],.022,Fe,5);for(const t of[-1,1])e.bar([t*2.25,2.55,-2.72],[t*2.25,1.5,-.9],.022,Fe,5),e.bar([t*2.25,1.5,-.9],[t*2.25,.6,-.9],.022,Fe,5)},base(e){e.box(.38,.07,.38,0,.035,0,{c:"#f0efe9",m:Me})},mound(e){e.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],zu,22),e.box(.61,.03,.15,0,.262,0,{c:"#f0efe9",m:W})},foulPole(e){e.post(0,0,0,6.1,.06,ds,8),e.box(.45,3.4,.02,.24,4.2,0,ds)},scoreboard(e){for(const i of[-2.2,2.2])e.box(.2,4.6,.2,i,2.3,-.12,gt);e.box(5.6,2.3,.22,0,3.9,0,{s:4,m:pe});const t={G:[7,4,5,5,7],U:[5,5,5,5,7],E:[7,4,7,4,7],S:[7,4,7,1,7],T:[7,2,2,2,2],H:[5,5,7,5,5],O:[7,5,5,5,7],M:[5,7,7,5,5],R:[7,5,7,6,5],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,2,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7]},a=[],o=[],s=[],r=(i,l,c,f,d)=>[[i-c/2,l-f/2,d],[i+c/2,l-f/2,d],[i+c/2,l+f/2,d],[i-c/2,l+f/2,d]],n=(i,l,c,f)=>{for(let d=0;d<i.length;d++)t[i[d]].forEach((h,u)=>{const p=l+(d-(i.length-1)/2)*4*f,v=c+(2-u)*f;if(h===7)a.push(r(p,v,3*f,f,.119));else for(let g=0;g<3;g++)h&4>>g&&a.push(r(p+(g-1)*f,v,f,f,.119))})};e.box(5.36,1.94,.03,0,3.9,.1,{c:"#1d3038",m:pe}),n("GUEST",-2.16,4.1,.044),n("HOME",-2.16,3.42,.044);for(let i=0;i<12;i++){const l=-1.48+i*.35+(i>=9?.17:0);n("123456789RHE"[i],l,4.63,.048);for(const c of[4.1,3.42]){o.push(r(l,c,.314,.51,.12));for(const f of[-.18,0,.18])s.push(r(l,c+f,.15,.033,.124));for(const f of[-1,1])for(const d of[-1,1])s.push(r(l+f*.09,c+d*.09,.033,.134,.124))}}e.faces(a,$e).faces(o,{c:"#101315",m:W}).faces(s,{c:"#482c21",m:pe});for(const i of[3.06,4.39,4.8])e.box(5.32,.025,.075,0,i,.142,$a)},umpireChair(e){for(const t of[-.4,.4])for(const a of[-.55,.45])e.bar([t,0,a],[t*.6,1.85,a*.35],.028,fs,6);for(const t of[.4,.8,1.2,1.6])e.bar([-.36+t*.06,t,.45-t*.15],[.36-t*.06,t,.45-t*.15],.02,fs,5);e.box(.55,.05,.45,0,1.88,-.05,$e),e.box(.55,.5,.04,0,2.16,-.27,$e),e.box(.6,.04,.4,0,1.7,.12,fs)},gate(e){for(const[t,a]of[[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]])e.bar(t,a,.022,gt,6,!0);e.bar([0,1.05,0],[1.12,1.05,0],.018,gt,6),e.box(.05,.14,.06,1.08,1.1,0,_a)},flag(e){e.post(0,0,0,2.15,.012,{c:"#e9e6da",m:W},6);const t=[];for(let a=0;a<=4;a++){const o=a/4;t.push([[o*.5,2.1-o*.05,Math.sin(o*5)*.05],[o*.5,1.78+o*.04,Math.sin(o*5+.4)*.05]])}e.sheet(t,.004,{s:6,m:Ci}),e.disc(0,.012,0,.055,{c:"#101010",m:pe},12)},cornerFlag(e){e.post(0,0,0,1.5,.014,{c:"#e6c32a",m:W},7);const t=[];for(let a=0;a<=3;a++){const o=a/3;t.push([[o*.36,1.49-o*.02,Math.sin(o*4)*.035],[o*.34,1.2+o*.03,Math.sin(o*4+.5)*.035]])}e.sheet(t,.004,{s:3,m:Ci})},pylon(e){e.box(.1,.46,.1,0,.23,0,{c:"#e2571c",m:W})},rugbyGoal(e){for(const t of[-1,1])e.post(t*2.8,0,0,7.5,.055,$e,9),e.post(t*2.8,0,0,1.8,.2,{c:"#24508a",m:Me},12);e.bar([-2.8,3,0],[2.8,3,0],.05,$e,9)},wicket(e){for(const t of[-.1,0,.1])e.post(t,0,0,.71,.018,hs,7);e.box(.24,.02,.025,0,.72,0,hs)},pitchScreen(e){for(const[t,a]of[[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]])e.bar(t,a,.024,Fe,7,!0);for(const t of[-1,1])e.bar([t,.02,-.5],[t,.02,.5],.024,Fe,6)},stake(e){e.post(0,0,0,.38,.014,Fe,7),e.box(1.1,.06,.06,0,.03,-.6,hs)},archeryTarget(e){for(const o of[-1,1])e.bar([o*.55,0,.1],[o*.2,1.75,-.1],.03,hs,6);e.bar([0,0,-.7],[0,1.6,-.12],.03,hs,6);const t=-.12,a=[["#e8e6df",.61],["#1d1f22",.49],["#2f78b8",.37],["#c2302a",.25],["#e2c02c",.13]];e.box(1.3,1.3,.2,0,1.12,0,{c:"#b89a5c",m:dt},{rx:t}),a.forEach(([o,s],r)=>e.add(e.place(new Es(s,24),0,1.12+.012*r*0,.104+r*.003,t),{c:o,m:pe}))},tableTennis(e){e.box(2.74,.06,1.525,0,.73,0,{c:"#1f5a86",m:W}),e.box(2.74,.064,.02,0,.732,0,$e);for(const t of[-1,1])e.box(.03,.066,1.525,t*1.355,.731,0,$e),e.box(2.74,.066,.02,0,.731,t*.752,$e),e.box(.16,.7,1.1,t*.85,.35,0,pa);e.box(.02,.15,1.6,0,.83,0,{c:"#70767a",m:Y})},lightPole(e){e.post(0,0,0,1.1,.34,pa,12,.32),e.post(0,1,0,17,.2,Fe,10,.11);for(const t of[17.2,18]){e.box(3.4,.12,.12,0,t,0,Fe);for(const a of[-1.4,-.47,.47,1.4])e.box(.56,.46,.3,a,t+.06,.2,_a,{rx:.42}),e.add(e.place(new Va(.48,.38),a,t,.37,.42),{c:"#f4f0e2",m:sa})}e.box(.5,.8,.3,0,2.2,-.3,_a)},courtLight(e){e.post(0,0,0,.6,.22,pa,10),e.post(0,.5,0,6.6,.09,_a,9,.06),e.bar([0,7,0],[0,7.15,1.1],.04,_a,6),e.box(.62,.12,.5,0,7.12,1.25,_a),e.add(e.place(new Va(.54,.42),0,7.055,1.25,Math.PI/2),{c:"#f4f0e2",m:sa})},skateQuarter(e){const t=[];for(let a=0;a<=7;a++){const o=a/7*1.2,s=1.95;t.push([[1.8,s-Math.cos(o)*s,1.82-Math.sin(o)*s],[-1.8,s-Math.cos(o)*s,1.82-Math.sin(o)*s]])}e.sheet(t.reverse(),.03,pa),e.box(3.6,.06,.9,0,1.22,-.45,pa),e.bar([-1.8,1.25,0],[1.8,1.25,0],.03,Fe,7,!0),e.box(3.6,1.2,.06,0,.6,-.9,pa);for(const a of[-1,1])e.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,a*1.8,0,0,pa,{ry:-Math.PI/2}),e.bar([a*1.75,1.25,-.88],[a*1.75,2.2,-.88],.02,Fe,5);e.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,Fe,5)},skateBox(e){e.box(3.2,.42,1.1,0,.21,0,pa);for(const t of[-1,1])e.bar([-1.6,.42,t*.55],[1.6,.42,t*.55],.028,Fe,6,!0)},skateRail(e){e.bar([-1.6,.42,0],[1.6,.42,0],.03,Fe,8,!0);for(const t of[-1.3,1.3])e.bar([t,0,0],[t,.42,0],.025,Fe,6),e.box(.2,.01,.2,t,.006,0,Fe)}},Fu={netPost:150,netPostTall:180,netBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,foulPole:320,scoreboard:420,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130},Nu=new Set(["netBand","centreStrap","base","mound","pylon","stake","gate"]),Ou={net(e){e([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]])},soccerNet(e){e([[-3.66,.02,-2],[3.66,.02,-2],[3.66,2.44,-.9],[-3.66,2.44,-.9]],[[0,0],[7.3,0],[7.3,2.7],[0,2.7]]),e([[-3.66,2.44,-.9],[3.66,2.44,-.9],[3.66,2.44,0],[-3.66,2.44,0]],[[0,0],[7.3,0],[7.3,.9],[0,.9]]);for(const o of[-1,1])e([[o*3.66,0,0],[o*3.66,0,-2],[o*3.66,2.44,-.9],[o*3.66,2.44,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]])},hockeyNet(e){e([[-.9*.9,.02,-1.08],[.9*.9,.02,-1.08],[.9*.9,1.2,-.5],[-.9*.9,1.2,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]),e([[-.9*.9,1.2,-.5],[.9*.9,1.2,-.5],[.9,1.2,0],[-.9,1.2,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);for(const o of[-1,1])e([[o*.9,.02,0],[o*.9*.9,.02,-1.08],[o*.9*.9,1.2,-.5],[o*.9,1.2,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]])},lacrosseNet(e){for(const a of[-1,1])e([[a*.915,0,0],[0,0,-2.1],[0,.01,-2.1],[a*.915,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);e([[-.915,1.83,0],[.915,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]])},dugoutNet(e){for(const[a,o]of[[-3.5,-.7],[.7,3.5]])e([[a,1.15,1.05],[o,1.15,1.05],[o,2.55,1.05],[a,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);for(const a of[-1,1])e([[a*3.5,1,-1.05],[a*3.5,1,1.05],[a*3.5,2.55,1.05],[a*3.5,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);for(const[a,o]of[[-3.5,-.7],[.7,3.5]])e([[a,.1,1.05],[o,.1,1.05],[o,1.15,1.05],[a,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]])},gateNet(e){e([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]])}},Uu={net:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};function Hu(e){const t=[],a=[],o=[],s=[];e((n,i)=>{const l=new K(...n[0]),c=new K(...n[1]),f=new K(...n[3]),d=new K().crossVectors(c.sub(l),f.sub(l)).normalize(),h=t.length/3;n.forEach((u,p)=>{t.push(...u),a.push(d.x,d.y,d.z),o.push(...i[p])}),s.push(h,h+1,h+2,h,h+2,h+3)});const r=new Le;return r.setAttribute("position",new Be(t,3)),r.setAttribute("normal",new Be(a,3)),r.setAttribute("uv",new Be(o,2)),r.setAttribute("color",new Be(new Float32Array(t.length).fill(1),3)),r.setIndex(s),r.computeBoundingSphere(),r}function Gu(e,t){const a={};for(const[o,s]of Object.entries(Lu)){const r=new Ot;s(r),a["sport."+o]=e(r.build(),Fu[o],!Nu.has(o))}for(const[o,s]of Object.entries(Ou))a["sport."+o]=t(Hu(s),Uu[o]);return a}const Xe={s:1,m:Y},_t={c:"#8a6a49",m:dt},u0={c:"#a5abae",m:Y},Io={c:"#222528",m:Y},rr={c:"#a8a298",m:vt},Ht={c:"#c9cfd2",m:Y},va={c:"#eceae4",m:W},p0={c:"#8a8378",m:vt},Wu={bench(e){for(const t of[-.16,-.02,.12])e.box(1.8,.04,.12,0,.45,t,_t);for(const[t,a]of[[.62,-.27],[.76,-.3],[.9,-.33]])e.box(1.8,.11,.035,0,t,a,_t,{rx:-.2});for(const t of[-.72,.72])e.bar([t,0,.16],[t,.44,.14],.026,Xe,6),e.bar([t,0,-.24],[t,.96,-.35],.026,Xe,6),e.bar([t,.42,-.26],[t,.42,.16],.022,Xe,6),e.tube([[t,.44,.14],[t,.66,.17],[t,.68,-.05],[t,.66,-.29]],.018,Xe,{n:5,steps:8})},picnicTable(e){for(let t=-2;t<=2;t++)e.box(1.85,.04,.14,0,.75,t*.15,_t);for(const t of[-1,1])for(const a of[-.07,.08])e.box(1.85,.04,.13,0,.45,t*.72+a,_t);for(const t of[-.62,.62]){for(const a of[-1,1])e.beam([t,.73,a*.18],[t,.02,a*.62],.04,.09,Xe);e.box(.05,.07,1.62,t,.41,0,Xe)}e.beam([-.62,.4,0],[0,.72,0],.04,.05,Xe),e.beam([.62,.4,0],[0,.72,0],.04,.05,Xe)},grill(e){e.post(0,0,0,.82,.05,Io,8),e.box(.5,.04,.4,0,.84,0,Io),e.box(.5,.2,.03,0,.94,-.19,Io),e.box(.03,.2,.4,.25,.94,0,Io),e.box(.03,.2,.4,-.25,.94,0,Io);for(let t=-4;t<=4;t++)e.bar([t*.052,1,-.18],[t*.052,1,.2],.007,u0,4);e.bar([.25,1,.2],[.36,1,.26],.012,u0,5)},bin(e){e.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],Xe,14);for(let t=0;t<14;t++){const a=t/14*Math.PI*2;e.box(.03,.72,.012,Math.cos(a)*.302,.48,Math.sin(a)*.302,Xe,{ry:-a+Math.PI/2})}e.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],Io,14),e.disc(0,.9,0,.14,{c:"#0c0d0e",m:pe},12)},shelter(e){e.box(8.2,.14,6.2,0,0,0,rr);for(const s of[-3.6,0,3.6])for(const r of[-2.6,2.6])e.box(.24,2.6,.24,s,1.3,r,_t),e.box(.5,.6,.5,s,.3,r,p0);for(const s of[-2.6,2.6])e.box(8.2,.26,.2,0,2.7,s,_t);const t=2.78,a=4.35,o=3.5;for(const s of[-1,1])e.sheet([[[s*4.5,t-.15,s*o],[-s*4.5,t-.15,s*o]],[[s*4.5,a,0],[-s*4.5,a,0]]].reverse(),.09,{s:4,m:Y},{inner:{s:4,m:Y}});for(const s of[-3.6,0,3.6]){for(const r of[-1,1])e.beam([s,t-.12,r*2.75],[s,a-.14,0],.12,.2,_t);e.box(.12,.2,5.2,s,2.72,0,_t),e.beam([s,2.8,0],[s,a-.2,.001],.12,.12,_t)}for(const s of[-1,1])e.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,s*4.2,0,0,_t,{ry:Math.PI/2})},canopy(e){for(const[o,s]of[[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]])e.post(o,0,s,3.05,.06,{c:"#cfd2d3",m:Y},8),e.box(.3,.02,.3,o,.01,s,{c:"#9aa0a2",m:Y});for(const[o,s]of[[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]])e.bar(o,s,.04,{c:"#cfd2d3",m:Y},6);const t=[0,4.05,0],a=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];for(let o=0;o<4;o++)e.sheet([[a[o],a[(o+1)%4]],[t,t]],.012,{s:4,m:Me});e.box(.5,.25,.5,0,4.05,0,{s:4,m:Me})},parkSign(e){for(const t of[-1,1])e.box(.42,1.35,.42,t*1.25,.67,0,p0),e.box(.5,.08,.5,t*1.25,1.38,0,rr);e.box(2.2,.85,.12,0,.86,0,{c:"#6b4d33",m:dt}),e.box(2,.66,.14,0,.86,0,{s:1,m:pe});for(const[t,a]of[[1.4,.99],[1,.83]])e.box(t,.09,.15,0,a,0,{c:"#e6dcc0",m:pe});e.box(.5,.05,.15,0,.68,0,{c:"#e6dcc0",m:pe})},bikeRack(e){for(let t=-2;t<=2;t++)e.tube([[t*.62,0,-.02],[t*.62,.72,0],[t*.62+.14,.84,0],[t*.62+.28,.72,0],[t*.62+.28,0,.02]],.025,Xe,{n:5,steps:10})},fountain(e){e.box(.3,.86,.3,0,.43,0,Xe),e.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],Ht,12),e.bar([0,.92,-.1],[0,.99,-.02],.012,Ht,5)},lounger(e){for(const a of[-1,1]){e.bar([a*.28,.3,-.95],[a*.28,.3,.95],.02,Xe,6);for(const o of[-.75,.8])e.bar([a*.28,0,o],[a*.28,.3,o],.02,Xe,6)}const t=[];for(let a=0;a<15;a++){const o=a>=9,s=o?.36+(a-9)*.085:.315,r=o?-.42-(a-9)*.09:-.28+a*.14,n=(i,l)=>[i,s+(o?.036*l:0)-(i===0?.018:0),r-(o?.04:.059)*l];for(const i of[-.28,0]){const l=[n(i,-1),n(i+.28,-1),n(i+.28,1),n(i,1)];t.push(l,l.slice().reverse())}}e.faces(t,{s:5,m:Me});for(const a of[-.28,.28])e.bar([a,.31,-.36],[a,.86,-.95],.018,Xe,5),e.bar([a,.3,-.9],[a,.635,-.71],.014,Xe,5);e.bar([-.28,.86,-.95],[.28,.86,-.95],.018,Xe,5)},umbrella(e){e.lathe([[0,.1],[.26,.08],[.28,0]].reverse(),rr,12),e.bar([0,.05,0],[0,2.64,0],.024,va,7);const t=8,a=1.45;for(let o=0;o<t;o++){const s=o/t*Math.PI*2,r=(o+1)/t*Math.PI*2,n=(s+r)/2,i=a*.955,l={s:o%2?4:6,m:Me},c=[[Math.cos(r)*a,2.12,Math.sin(r)*a],[Math.cos(n)*i,2.1,Math.sin(n)*i],[Math.cos(s)*a,2.12,Math.sin(s)*a]];e.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(r)*a*.5,2.46,Math.sin(r)*a*.5],[Math.cos(n)*i*.5,2.43,Math.sin(n)*i*.5],[Math.cos(s)*a*.5,2.46,Math.sin(s)*a*.5]],c],.008,l);const f=c.map(([d,h,u],p)=>[d,h-(p===1?.13:.085),u]);e.faces([[c[0],f[0],f[1],c[1]],[c[1],f[1],f[2],c[2]]],l)}e.lathe([[.065,2.61],[0,2.71]],va,8)},table(e){e.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:W},16),e.post(0,0,0,.7,.03,Xe,6),e.lathe([[.3,0],[.28,.03],[0,.05]],Xe,12);for(let t=0;t<4;t++){const a=t/4*Math.PI*2+.4,o=Math.cos(a)*.85,s=Math.sin(a)*.85;e.box(.42,.03,.42,o,.43,s,{s:5,m:Me},{ry:-a}),e.box(.04,.42,.42,o+Math.cos(a)*.21,.66,s+Math.sin(a)*.21,{s:5,m:Me},{ry:-a});for(const[r,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([o+r*.17,0,s+n*.17],[o+r*.17,.42,s+n*.17],.015,Xe,4)}},poolLadder(e){for(const t of[-1,1])e.tube([[t*.24,0,-.35],[t*.24,.55,-.3],[t*.24,.82,0],[t*.24,.6,.3],[t*.24,-.5,.32]],.022,Ht,{n:7,steps:16});for(const t of[-.15,-.4])e.box(.46,.03,.08,0,t,.32,Ht)},handRail(e){for(const t of[0])e.tube([[t,0,-.4],[t,.8,-.35],[t,.86,-.2],[t,.3,.8],[t,-.3,.9]],.022,Ht,{n:7,steps:16})},diveBoard(e){e.box(.5,.05,3.2,0,.62,.2,va),e.box(.46,.56,.5,0,.3,-1,rr);for(const t of[-1,1])e.bar([t*.22,0,-.2],[t*.22,.6,-.2],.03,Ht,6),e.tube([[t*.28,.6,-1.3],[t*.28,1.3,-1.2],[t*.28,1.3,-.1],[t*.28,.6,0]],.02,Ht,{n:6,steps:10})},poolSlide(e){const t=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1],[0,.42,1.4]].map(([a,o,s])=>[[a+.3,o+.22,s],[a+.26,o+.02,s],[a,o-.05,s],[a-.26,o+.02,s],[a-.3,o+.22,s]]);e.sheet(t,.02,{c:"#4f93c0",m:W});for(const a of[-1,1])e.bar([a*.28,0,-1.7],[a*.28,1.7,-1.15],.025,Ht,6),e.bar([a*.28,0,-.7],[a*.28,1.6,-.8],.025,Ht,6),e.tube([[a*.28,1.7,-1.15],[a*.28,2.25,-1.25],[a*.28,2.2,-.75],[a*.28,1.75,-.7]],.02,Ht,{n:6,steps:10});for(let a=1;a<6;a++)e.box(.56,.03,.1,0,a*.28,-1.7+a*.092,Ht)},guardChair(e){for(const t of[-.45,.45])for(const a of[-.6,.6])e.bar([t*1.3,0,a],[t*.75,1.9,a*.5],.035,va,6);e.box(.75,.06,.6,0,1.9,-.02,va),e.box(.75,.6,.05,0,2.22,-.3,va);for(const t of[.45,.9,1.35])e.box(1-t*.2,.05,.1,0,t,.6-t*.15,va)},pile(e){e.post(0,0,0,1,.13,{c:"#5c4a3a",m:dt},9,.12)},dockBox(e){e.box(.9,.5,.5,0,.25,0,va),e.box(.96,.06,.56,0,.52,0,va)}},Qu={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,poolSlide:170,guardChair:160,pile:220,dockBox:120},Vu=new Set(["poolLadder","handRail"]);function qu(e){const t={};for(const[a,o]of Object.entries(Wu)){const s=new Ot;o(s),t["site."+a]=e(s.build(),Qu[a],!Vu.has(a))}return t}function ie(e,t,a,o,s,r,n,{rx:i=0,ry:l=0,rz:c=0}={}){return e.add(e.place(new Va(t,a),o,s,r,i,l,c),n)}const ga={c:"#8c9296",m:Y},$t={c:"#25282b",m:Y},Yu={c:"#ecebe6",m:W},v0={c:"#2f5a35",m:Me},nr={c:"#1a1b1d",m:pe},A1={c:"#6f5238",m:dt},ju=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function Ku(e,t,a,o,s,r,n,i=.012){const l=r*.56,c=r*.17,f=l+c*1.3;[...String(t)].forEach((d,h,u)=>{const p=a+(h-(u.length-1)/2)*f,v=(g,x,m)=>e.box(m?l:c,m?c:r/2,i,p+g,o+x,s,n);for(const g of ju[Number(d)]??"")({a:()=>v(0,r/2-c/2,!0),d:()=>v(0,-r/2+c/2,!0),g:()=>v(0,0,!0),b:()=>v(l/2-c/2,r/4,!1),c:()=>v(l/2-c/2,-r/4,!1),f:()=>v(-l/2+c/2,r/4,!1),e:()=>v(-l/2+c/2,-r/4,!1)})[g]()})}const M1={netPole(e){e.post(0,0,0,40,.42,ga,10,.2),e.box(1.1,.25,1.1,0,.1,0,{c:"#9c978c",m:vt}),e.bar([-.9,39.6,0],[.9,39.6,0],.07,ga,6),e.ball(0,40.05,0,.22,ga,8,5)},flood(e){e.bar([0,20,0],[0,20,.7],.06,$t,6);for(const t of[-.55,.55])e.box(.7,.55,.3,t,20.1,.85,$t,{rx:.5}),e.add(e.place(new Va(.6,.45),t,19.98,1,.5),{c:"#f6f2e2",m:sa})},target(e){const t={s:6,m:W},a={c:"#bfc3bd",m:Me};e.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],t,40),e.lathe([[.915,.4],[.66,.29]],a,40),e.lathe([[.66,.29],[.6,.265]],t,40),e.lathe([[.6,.265],[.31,.14]],a,40),e.lathe([[.31,.14],[.27,.122]],{c:"#f1f0ea",m:W},40),e.lathe([[.27,.122],[.09,.05]],a,32),e.lathe([[.09,.05],[.07,.03],[0,.03]],{c:"#16171a",m:pe},16);for(let o=0;o<16;o++){const s=o/16*Math.PI*2,r=Math.cos(s),n=Math.sin(s);e.bar([r*.91,.405,n*.91],[r*.1,.06,n*.1],.004,{c:"#9fa39d",m:W},3)}},balls(e){let t=7;const a=()=>(t=t*16807%2147483647,t/2147483647);for(let o=0;o<36;o++){const s=a()*6.283,r=Math.sqrt(a())*3.2;e.ball(Math.cos(s)*r,.021,Math.sin(s)*r,.021,{c:o%9?"#f2f1ea":"#e9c43a",m:W},5,3)}},picker(e){const t={c:"#3d6b3e",m:W};for(const a of[-.5,.5])for(const o of[-.75,.8])e.add(e.place(new At(.24,.24,.18,12),a,.24,o,0,0,Math.PI/2),nr);e.box(1.15,.12,2.1,0,.34,0,$t),e.box(1.1,.5,.8,0,.62,.6,t),e.box(1,.14,.5,0,.74,-.25,{c:"#d9d3c4",m:Me});for(const a of[-.55,.55])for(const o of[-.75,.95])e.bar([a,.4,o],[a,1.9,o*.95],.025,ga,5);for(const a of[1.2,1.6,1.9])e.bar([-.55,a,-.75],[.55,a,-.75],.015,ga,4),e.bar([-.55,a,.95],[.55,a,.95],.015,ga,4),e.bar([-.55,a,-.75],[-.55,a,.95],.015,ga,4),e.bar([.55,a,-.75],[.55,a,.95],.015,ga,4);e.box(1.2,.04,1.8,0,1.92,.1,ga),e.bar([0,.3,-1.05],[0,.3,-1.7],.03,$t,5);for(const a of[-1.05,0,1.05])e.add(e.place(new At(.22,.22,.9,10),a,.22,-2.1,0,0,Math.PI/2),{c:"#b9bec0",m:Y}),e.bar([a,.45,-2.1],[0,.32,-1.7],.02,$t,4)},bay(e){e.box(1.6,.03,1.6,0,.015,.6,v0),e.post(0,.03,.6,.05,.02,nr,5),e.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:W}),e.box(.47,.36,.06,-1.5,1.27,.391,$t),ie(e,.405,.282,-1.5,1.27,.426,{c:"#2c4f6e",m:sa}),ie(e,.29,.15,-1.5,.43,.434,nr),e.box(1.16,.7,.055,1.4,1.55,-.93,$t),e.bar([1.4,0,-.93],[1.4,1.31,-.93],.038,$t,6),ie(e,1.074,.614,1.4,1.55,-.896,{c:"#33597a",m:sa}),ie(e,.33,.56,1.73,1.55,-.89,{c:"#183448",m:sa});for(const t of[1.39,1.51,1.63,1.75])ie(e,.24,.027,1.73,t,-.884,{c:"#68b9ae",m:sa});e.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:Me}),e.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:Me}),e.box(1.2,.05,.6,0,.45,-1.7,A1),e.bar([0,0,-1.7],[0,.43,-1.7],.05,$t,6)},stall(e){e.box(1.5,.025,1.5,0,.0125,0,v0),e.post(0,.025,.2,.04,.018,nr,6),e.box(.4,.12,.3,-.55,.06,-.45,{c:"#2a2c2f",m:W});for(let t=0;t<7;t++)e.ball(-.65+t%4*.07,.15,-.5+Math.floor(t/4)*.08,.021,{c:"#f2f1ea",m:W},5,3);e.box(.05,1.05,1.3,1.5,.52,-.1,{c:"#5a6a5e",m:W}),e.box(.08,.06,1.32,1.5,1.07,-.1,$t)}};for(const e of[50,75,100,125,150,175,200,250,300])M1[`yard${e}`]=t=>{for(const a of[-1,1])t.box(.12,1.9,.12,a*1.15,.95,0,A1);t.box(2.8,1.4,.08,0,1.95,0,Yu),t.box(2.84,.12,.1,0,2.7,0,{c:"#b3271f",m:W});for(const a of[.045,-.045])Ku(t,e,0,1.9,a,.95,{c:"#151719",m:pe},.014)};const Xu={windmill(e){e.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:dt},8),e.lathe([[.34,1.6],[0,2.05]],{s:4,m:W},8);for(let t=0;t<4;t++){const a=t*Math.PI/2+.3;e.box(.12,.9,.03,Math.cos(a)*0,1.55+Math.sin(a)*.45,.4,{s:6,m:dt},{rx:0})}e.box(.36,.5,.05,0,.25,.5,{c:"#141516",m:pe})},bridge(e){e.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:dt});for(const t of[-.72,.72])e.tube([[t,.3,-.9],[t,.75,0],[t,.3,.9]],.03,{s:1,m:dt},{n:5,steps:8})},rocks(e){for(const[t,a,o]of[[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]])e.ball(t,o*.55,a,o,{c:"#8a8378",m:vt},7,5,.75)},lighthouse(e){e.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:"#e8e6e0",m:W},12);for(const t of[.4,1])e.lathe([[.43-t*.075,t],[.4-t*.075,t+.25]],{c:"#b3271f",m:W},12);e.post(0,1.7,0,.35,.22,{c:"#f6f2e2",m:sa},10),e.lathe([[.26,2.05],[0,2.35]],{c:"#b3271f",m:W},10)}},Zu={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};function Ju(e){const t={};for(const[a,o]of Object.entries(M1)){const s=new Ot;o(s),t["range."+a]=e(s.build(),Zu[a]??420,!/balls|target/.test(a))}for(const[a,o]of Object.entries(Xu)){const s=new Ot;o(s),t["mini."+a]=e(s.build(),160,!0)}return t}function ui(){const e=new Map,t=new Map,a=(s,r,n)=>(s.has(r)||s.set(r,Gs(n(),r)),s.get(r)),o=s=>Math.round(s/20)*20;return{make:(s,r,n=!0)=>({geometry:s,material:a(e,o(r),$l),range:o(r),castShadow:n}),makeNet:(s,r)=>({geometry:s,material:a(t,o(r),()=>e1({instanced:!0})),range:o(r),castShadow:!1})}}function _u(e=ui()){const{make:t,makeNet:a}=e;return{...Pu(t),...Gu(t,a),...qu(t),...Zc(t),...Ju(t)}}const Gt={c:"#9a7350",m:dt},us={c:"#6a4d36",m:dt},Po={c:"#e6e3dc",m:pe},zo={c:"#a5abae",m:Y},Bt={c:"#222528",m:Y},eo={c:"#9aa09f",m:Y},$u={c:"#5a5652",m:vt},e5={c:"#8d867b",m:vt},t5={c:"#3d2e22",m:vt},a5={c:"#48683a",m:pe},o5={c:"#57a9b8",m:W},to={s:5,m:pe},ma={s:1,m:pe},s5=(e,t,a)=>[[-e/2,0],[e/2,0],[e/2,t],[0,a],[-e/2,t]],S1={shed(e){e.plate(s5(2.4,1.9,2.65),3,0,.08,0,to),e.box(2.4+.1,.1,3+.1,0,.05,0,us);for(const l of[-1,1])e.sheet([[[l*(2.4/2+.16),1.9-.03,3/2+.16],[l*(2.4/2+.16),1.9-.03,-3/2-.16]],[[0,2.65+.14,3/2+.16],[0,2.65+.14,-3/2-.16]]].map(c=>l>0?c:c.slice().reverse()),.06,$u);for(const l of[-1,1])for(const c of[-1,1])e.box(.09,1.9,.09,l*(2.4/2),.08+1.9/2,c*(3/2),ma);const r=3/2+.015;e.box(1.34,1.72,.04,0,.96,r,ma);const n=[],i=[];for(const l of[-1,1]){e.box(.6,1.62,.05,l*.31,.95,r+.012,to),e.beam([l*.56,.2,r+.045],[l*.06,1.7,r+.045],.02,.07,ma),e.box(.05,.12,.06,l*.06,.98,r+.04,Bt);for(const c of[.32,1.58]){const f=(h,u)=>[l*h,c+u,r+.043],d=[f(.39,-.012),f(.65,-.025),f(.65,.025),f(.39,.012)];i.push(l>0?d:d.reverse())}for(let c=0;c<7;c++){const f=l*1.2029999999999998,d=.35+c*.24;n.push([[f,d,l*1.45],[f,d,-l*1.45],[f,d+.012,-l*1.45],[f,d+.012,l*1.45]])}e.box(.055,.12,3+.32,l*(2.4/2+.14),1.9-.08,0,ma),e.beam([0,2.65+.115,3/2+.16],[l*(2.4/2+.15),1.9-.05,3/2+.16],.05,.085,ma)}e.faces(n,{c:"#4c4a46",m:pe}).faces(i,Bt),e.box(.5,.42,.03,-2.4/2,1.3,.1,{c:"#39464c",m:W},{ry:Math.PI/2}).box(.58,.5,.02,-2.4/2,1.3,.1,ma,{ry:Math.PI/2}),e.box(.025,.45,.024,-2.4/2-.015,1.3,.1,ma).box(.024,.024,.5,-2.4/2-.015,1.3,.1,ma),e.box(.09,.045,.64,-2.4/2-.03,1.04,.1,ma)},trampoline(e){e.disc(0,.88,0,1.95-.28,{c:"#121315",m:Me},28),e.lathe([[1.95-.3,.88+.01],[1.95-.28,.88+.04],[1.95+.06,.88+.045],[1.95+.08,.88+.005]].reverse(),{s:3,m:Me},24),e.torus(0,.88-.03,0,1.95,.028,zo,{n:4,m:24});for(let o=0;o<4;o++){const s=o/4*Math.PI*2+.39,r=s+.62,n=i=>[Math.cos(i)*1.95,0,Math.sin(i)*1.95];e.bar([n(s)[0],.03,n(s)[2]],[n(r)[0],.03,n(r)[2]],.024,zo,5);for(const i of[s,r])e.bar([n(i)[0],.03,n(i)[2]],[n(i)[0],.88-.03,n(i)[2]],.024,zo,5)}for(let o=0;o<8;o++){const s=o/8*Math.PI*2+.39,r=Math.cos(s),n=Math.sin(s);e.tube([[r*(1.95+.02),.2,n*(1.95+.02)],[r*(1.95+.06),1.2,n*(1.95+.06)],[r*(1.95+.02),2.4,n*(1.95+.02)],[r*(1.95-.16),2.62,n*(1.95-.16)]],.024,{c:"#26282b",m:Me},{n:4,steps:6})}e.torus(0,2.6,0,1.95-.16,.014,{c:"#26282b",m:Me},{n:3,m:24})},trampolineNet:null,roundPool(e){e.lathe([[1,.03],[1,1.28]],{s:5,m:Y},32),e.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.25]],Po,32),e.lathe([[.95,1.25],[.95,1.14]],{c:"#34759b",m:W},32),e.lathe([[1,0],[1.008,.065]],eo,32),e.disc(0,1.16,0,.965,o5,32);for(let t=0;t<12;t++){const a=t/12*Math.PI*2;e.box(.035,1.28,.05,Math.cos(a)*1.012,.64,Math.sin(a)*1.012,Po,{ry:-a})}},poolSteps(e){for(const t of[-1,1])e.bar([t*.28,0,-.45],[t*.28,2,-.02],.022,Po,6),e.bar([t*.28,0,.4],[t*.28,2,.1],.022,Po,6);for(let t=1;t<5;t++)e.box(.54,.03,.11,0,t*.27,-.45+t*.06,Po),e.box(.54,.03,.11,0,t*.27,.4-t*.045,Po)},playset(e){for(const a of[-.7,.7])for(const o of[-.7,.7])e.box(.1,2.5,.1,a-1.3,1.25,o,Gt);for(let a=-4;a<=4;a++)e.box(1.5,.035,.15,-1.3,1.35,a*.165,Gt);for(const a of[-.72,.72]){for(const o of a<0?[0,1,2,3,4,5]:[0,1,4,5])e.box(.1,.75,.025,-1.9+o*.24,1.75,a,Gt);if(a<0)e.box(1.5,.07,.07,-1.3,2.12,a,us);else for(const o of[-1,1])e.box(.43,.07,.07,-1.3+o*.535,2.12,a,us)}for(const a of[-1,1])e.box(.025,.75,.18,-2.02,1.75,a*.5,Gt),e.box(.07,.07,.4,-2.02,2.12,a*.54,us);for(const a of[-1,1])e.sheet([[[.2,2.42,a*1],[-2.8+0,2.42,a*1]],[[.2,3.1,0],[-2.8,3.1,0]]].map(o=>a>0?o:o.slice().reverse()),.03,{s:4,m:Me});const t=[[1.38,.75],[1.34,.95],[1,1.4],[.55,2],[.25,2.5],[.2,2.9]].map(([a,o])=>[[-1.04,a+.14,o],[-1.06,a,o],[-1.54,a,o],[-1.56,a+.14,o]]);e.sheet(t,.018,{s:3,m:W},{ends:!0});for(const a of[-1,1])e.beam([-2.05-.65,0,a*.28],[-2.02,1.35,a*.28],.05,.09,Gt);for(let a=1;a<5;a++)e.box(.04,.05,.6,-2.7+a*.14,a*.28,0,Gt);e.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,Gt);for(const a of[-1,1])e.beam([2.55,2.28,0],[2.75,0,a*1.15],.1,.1,Gt);e.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,Gt);for(const a of[.45,1.7]){for(const o of[-1,1])e.bar([a+o*.22,2.24,0],[a+o*.22,.55,0],.01,zo,4);e.box(.46,.03,.16,a,.54,0,{s:6,m:W})}},gardenBed(e){for(const t of[-1,1])e.box(1.02,.3,.04,0,.15,t*.49,Gt),e.box(.03,.3,.96,t*.495,.15,0,Gt);e.box(.96,.02,.94,0,.25,0,t5);for(let t=0;t<10;t++){const a=-.4+t%5*.2,o=t<5?-.22:.22,s=.16+t*37%7*.03;e.add(e.place(new qo(.1,0),a,.25+s*.5,o),t%3?a5:{c:"#5d7d3c",m:pe})}},firePit(e){e.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),e5,14),e.disc(0,.1,0,.4,{c:"#191715",m:pe},14);for(const t of[0,1.1,2.2])e.bar([Math.cos(t)*-.3,.12,Math.sin(t)*-.3],[Math.cos(t)*.3,.2,Math.sin(t)*.3],.05,us,6,!0)},lawnChair(e){for(let t=0;t<4;t++)e.box(.5,.025,.1,0,.36-t*.02,.2-t*.12,to,{rx:.16});for(let t=-2;t<=2;t++)e.box(.1,.75,.022,t*.11,.66,-.34,to,{rx:-.38});for(const t of[-1,1])e.box(.13,.025,.66,t*.32,.56,-.02,to),e.box(.07,.56,.025,t*.31,.28,.26,to),e.beam([t*.27,.4,.28],[t*.27,.08,-.42],.025,.11,to)},acUnit(e){e.box(1,.1,1,0,.02,0,{c:"#a39e94",m:vt}),e.box(.76,.74,.76,0,.46,0,eo);const t=[];for(let a=0;a<15;a++)for(const o of[-1,1]){const s=.14+a*.043,r=o*.388,n=o*.346;t.push([[-n,s,r],[n,s,r],[n,s+.026,r],[-n,s+.026,r]],[[r,s,n],[r,s,-n],[r,s+.026,-n],[r,s+.026,n]])}e.faces(t,Bt);for(const a of[-1,1])for(const o of[-1,1])e.box(.056,.75,.056,a*.36,.465,o*.36,eo);e.box(.8,.045,.8,0,.81,0,eo),e.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],Bt,18),e.disc(0,.838,0,.3,{c:"#191a1b",m:pe},18);for(let a=0;a<4;a++)e.box(.62,.01,.012,0,.865,0,Bt,{ry:a*Math.PI/4});e.post(0,.84,0,.035,.068,eo,10);for(let a=0;a<3;a++){const o=a*Math.PI*2/3;e.box(.21,.009,.075,Math.cos(o)*.17,.847,Math.sin(o)*.17,eo,{ry:-o+.42})}e.bar([.3,.3,-.38],[.3,.3,-.8],.02,zo,5)},cart(e){const t=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]],a=([o,s,r])=>[[s,o,r],[-s,o,r],[-s,o,-r],[s,o,-r],[s,o,r]];e.sheet(t.map(a),.015,{s:1,m:W}),e.box(.62,.06,.74,0,1,0,{s:1,m:W},{rx:.04}),e.box(.5,.04,.06,0,1,-.39,{s:1,m:W});for(const o of[-1,1])e.add(e.place(new At(.12,.12,.05,12),o*.24,.12,-.27,0,0,Math.PI/2),Bt);e.box(.3,.2,.02,0,.72,.315,{c:"#d8d6cf",m:pe},{rx:-.08})},driveHoop(e){e.bar([0,0,-.45],[0,2.6,-.45],.06,Bt,8),e.bar([0,2.55,-.45],[0,3.35,-.014],.045,Bt,7),e.bar([0,2.2,-.45],[0,3.02,-.014],.03,Bt,6),y1(e,!0)},grill(e){e.box(1.2,.05,.5,0,.86,0,Bt),e.box(.66,.28,.52,0,.98,0,Bt),e.add(e.place(new At(.26,.26,.66,10,1,!1,0,Math.PI),0,1.1,0,0,0,Math.PI/2),eo),e.bar([-.22,1.2,.28],[.22,1.2,.28],.014,zo,5),e.box(.7,.56,.46,0,.46,0,{c:"#33373a",m:Y});for(const t of[-1,1])for(const a of[-.2,.2])e.box(.04,.84,.04,t*.5,.42,a,Bt)},patioSet(e){e.box(1.5,.04,.95,0,.72,0,{s:1,m:Y});for(const t of[-.65,.65])for(const a of[-.4,.4])e.box(.05,.72,.05,t,.36,a,{s:1,m:Y});for(const[t,a,o]of[[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]){const s=o?1:-1;e.box(.46,.05,.46,t,.43,a,{s:5,m:Me}),e.box(.46,.5,.04,t,.7,a+s*.23,{s:5,m:Me});for(const r of[-1,1])for(const n of[-1,1])e.box(.03,.42,.03,t+r*.2,.21,a+n*.2,{s:1,m:Y})}}};delete S1.trampolineNet;const r5={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};function n5(e=ui()){const t={};for(const[c,f]of Object.entries(S1)){const d=new Ot;f(d),t["yard."+c]=e.make(d.build(),r5[c],!0)}const a=1.95,o=24,s=[],r=[],n=[],i=[];for(let c=0;c<=o;c++){const f=c/o*Math.PI*2,d=Math.cos(f),h=Math.sin(f);for(const[u,p]of[[.92,a-.16],[2.6,a-.16]])s.push(d*p,u,h*p),r.push(d,0,h),n.push(f*a,u);if(c<o){const u=c*2;i.push(u,u+1,u+2,u+1,u+3,u+2)}}const l=new Le;return l.setAttribute("position",new Be(s,3)),l.setAttribute("normal",new Be(r,3)),l.setAttribute("uv",new Be(n,2)),l.setAttribute("color",new Be(new Float32Array(s.length).fill(1),3)),l.setIndex(i),l.computeBoundingSphere(),t["yard.trampolineNet"]=e.makeNet(l,160),t}const i5=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]],l5=(e,t,a)=>"table"+e+"x"+t+(a?"Poly":"Mono"),Te={c:"#959c9c",m:Y},D1={s:1,m:Y},oa={c:"#343a3c",m:Wo},g0="#eceee6",c5={c:"#bdc8bf",m:W},ir={c:"#c3d4d4",m:W},ct={c:"#7f8581",m:Y};function f5(e,t,a,o){const s={c:o?"#263f62":"#242e39",m:W};e.sheet([-.5,.5].map(i=>[.5,-.5].map(l=>[l,-i,i])),.012,D1);for(const i of[-.46,.46])e.beam([i,.485,-.5],[i,-.515,.5],.013,.04,Te);const r=[],n=(i,l)=>[i,.018-l,l];for(let i=0;i<t;i++)for(let l=0;l<a;l++){const c=-.5+(l+.012)/a,f=-.5+(l+.985)/a,d=-.5+(i+.017)/t,h=-.5+(i+.975)/t;r.push([n(f,d),n(c,d),n(c,h),n(f,h)])}e.faces(r,s)}function m0(e,t){e.box(1,1.08,t?.037:.028,0,.46,0,Te),e.box(t?1.55:1.25,.075,.07,0,.015,0,ct),e.box(1.35,.033,.055,0,.986,0,Te),e.beam([0,.99,t?-.77:-.47],[0,.91,t?.2:.47],.55,.045,Te),e.beam([0,.44,0],[0,.96,t?-.54:.39],.48,.035,Te)}function Gn(e,t,a,o,s,r,n){ie(e,s,r,t,a,o,oa);for(let i=0;i<n;i++)ie(e,s*.96,r*.61/n,t,a+r*((i+.5)/n-.5),o+.014,ct,{rx:-.42})}function lr(e,t,a=t){e.box(.94,.13,.92,0,.065,0,ct),e.box(1,.76,1,0,.49,0,{s:1,m:Y}),e.box(1.025,.065,1.025,0,.9,0,Te),t?(Gn(e,0,.47,.504,.9,.52,7),ie(e,.018,.54,0,.47,.534,Te)):(Gn(e,-.15,.48,.504,.6,.51,6),ie(e,.258,.56,.318,.48,.505,oa),ie(e,.235,.525,.318,.48,.509,Te),ie(e,.023,.088,.244,.48,.514,oa));for(const o of a?[-.24,.24]:[0]){const s=a?.22:.34;e.lathe([[s,.925],[s,1.005],[s*.88,1.015]],Te,16,o),e.disc(o,1.015,0,s*.88,oa,16),e.disc(o,1.019,0,s*.23,ct,8);for(let r=0;r<4;r++)ie(e,s*1.8,.012,o,1.023,0,Te,{rx:-Math.PI/2,rz:r*Math.PI/4})}}function fn(e,t){const a=t==="gable"?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:t==="gothic"?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:Array.from({length:11},(o,s)=>[-Math.cos(s*Math.PI/10)*.5,Math.sin(s*Math.PI/10)]);e.plate(a,1,0,-.012,0,{s:1,m:W});for(const o of[-.5,-.25,0,.25,.5])for(let s=1;s<a.length;s++){const[r,n]=a[s-1],[i,l]=a[s];e.beam([r,n,o],[i,l,o],.009,.009,D1)}for(const[o,s]of[a[1],a[Math.floor(a.length/2)],a.at(-2)])e.box(.012,.016,1.003,o,s,0,Te);for(const o of[-.496,.496])e.box(.016,.1,1,o,.035,0,ct)}const C1={rackBent:e=>m0(e,!1),carportBent:e=>m0(e,!0),inverter(e){e.box(1,.12,1,0,.06,0,"#b2aba0"),e.box(.82,.8,.8,0,.52,0,c5),e.box(.87,.08,.87,0,.95,0,Te),Gn(e,0,.36,.405,.64,.28,5),ie(e,.26,.125,0,.72,.405,oa),ie(e,.17,.053,-.015,.73,.41,ir)},fence(e){for(const t of[-.49,0])e.box(.012,1.06,.5,t,.47,0,Te);for(const t of[.12,.51,.92])e.box(1,.018,.16,0,t,0,Te);for(let t=0;t<8;t++){const a=-.5+t/8;e.beam([a,.12,0],[a+.125,.51,0],.003,.009,Te),e.beam([a,.51,0],[a+.125,.12,0],.003,.009,Te)}},hvac:e=>lr(e,!1),hvacTwin:e=>lr(e,!1,!0),coolingCell:e=>lr(e,!0),coolingSingle:e=>lr(e,!0,!1),duct(e){e.box(1,.68,.84,0,.61,0,Te);for(const t of[-.43,0,.43])e.box(.023,.73,.91,t,.61,0,ct),e.box(.063,.23,1,t,.115,0,oa)},walkway(e){for(const t of[-.375,-.125,.125,.375])e.box(.236,.98,1,t,.5,0,"#a29f93")},stack(e){e.box(1,.08,1,0,.04,0,ct),e.post(0,.06,0,.8,.24,Te,10),e.post(0,.87,0,.11,.4,ct,10,.25),e.disc(0,.985,0,.2,oa,10)},curb(e){e.box(1,1,1,0,.5,0,ct),e.box(1.05,.15,1.05,0,.08,0,oa)},hoodStack(e){e.box(1,.08,1,0,.04,0,ct),e.post(-.16,.06,0,.72,.23,Te,10),e.box(.75,.3,.54,.02,.81,0,Te),e.box(.37,.38,.56,.23,.68,0,ct)},dome(e){e.box(1,.27,1,0,.135,0,ct),e.box(.96,.1,.96,0,.31,0,Te),e.ball(0,.34,0,.47,ir,10,5,1.3)},flatLight(e){e.box(1,.66,1,0,.33,0,ct),e.box(.91,.25,.91,0,.77,0,ir),e.box(.024,.05,.93,0,.91,0,Te)},ridgeLight(e){e.box(1,.23,1,0,.115,0,ct),e.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,ir),e.box(.026,.05,1,0,.985,0,Te)},planting(e){e.box(1,.4,1,0,.2,0,"#635e4e"),e.box(.985,.48,.985,0,.63,0,"#68804f");for(let t=0;t<7;t++)e.ball(Math.sin(t*41)*.39,.82,Math.cos(t*69)*.35,.082,t%2?"#7e8b55":"#597249",5,3,1.1)},terrace(e){e.box(1,.16,1,0,.08,0,"#b9b0a1");for(const t of[-.36,.34])e.box(.17,.46,.25,t,.38,-.33,"#8e8272"),e.ball(t,.69,-.33,.098,"#61724e",7,4,2.6);e.post(0,.16,.15,.52,.018,Te,6),e.post(0,.68,.15,.05,.105,"#897461",10);for(const t of[-.16,.16])e.box(.083,.09,.15,t,.49,.15,ct),e.box(.02,.38,.15,t*1.23,.62,.15,ct),e.box(.045,.3,.085,t,.31,.15,Te)},pool(e){e.box(1,.8,1,0,.4,0,"#d0c7ae"),e.box(.94,.05,.9,0,.81,0,"#3c9ca9");for(const t of[-.44,.44])e.box(.94,.07,.013,0,.85,t,"#6dafa9")},helipad(e){e.post(0,0,0,.5,.5,"#747979",36),e.torus(0,.58,0,.431,.009,"#e3c75c",{m:36,n:3});for(const t of[-.095,.095])e.box(.045,.08,.32,t,.63,0,g0);e.box(.17,.08,.045,0,.63,0,g0)},gable:e=>fn(e,"gable"),gothic:e=>fn(e,"gothic"),tunnel:e=>fn(e,"tunnel"),endDoor(e){e.box(1,1,1,0,.5,0,ct);for(const t of[-.24,.24])ie(e,.454,.946,t,.487,.521,oa),ie(e,.419,.397,t,.73,.54,"#58787a"),ie(e,.419,.415,t,.267,.54,"#476569"),e.box(.019,.15,.14,t*.22,.486,.596,Te)},ridgeVent(e){e.box(1,.55,1,0,.275,0,oa),e.box(1.14,.19,1.03,0,.8,0,Te,{rz:.24})}};for(const[e,t]of i5)for(const a of[!1,!0])C1[l5(e,t,a)]=o=>f5(o,e,t,a);const d5=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;function h5({make:e}){const t={};for(const[a,o]of Object.entries(C1)){const s=new Ot;o(s);const r=d5.test(a);t["roof."+a]=e(s.build(),a.startsWith("table")||["gable","gothic","tunnel"].includes(a)?850:r?280:400,!r)}return t}const V={c:"#f4f2eb",m:Y},Q={c:"#989e9c",m:Y},ee={c:"#414749",m:Y},Qo={c:"#292c2c",m:Wo},wt={c:"#384f59",m:W},bt={c:"#d0cabc",m:vt},ya={c:"#b09473",m:dt},Wn={c:"#f4e1a4",m:sa},Ur={s:1,m:Y},x0={c:"#50655e",m:W};function Ua(e,t,a=1.16,o=.49,s=!1){const r=o,n=s?ee:Qo,i=s?.09:.22;e.bar([-a,r,t],[a,r,t],o*.26,ee,6);for(const l of[-1,1])e.bar([l*(a-i),r,t],[l*(a+.015),r,t],o,n,10,!0),s||e.bar([l*(a+.018),r,t],[l*(a+.045),r,t],o*.48,Q,6,!0)}function T1(e,t,a,o,s=V){e.bar([0,t,-a/2+o*.52],[0,t,a/2-o*.52],o,s,14);for(const r of[-1,1]){const n=r*(a/2-o*.52);e.bar([0,t,n],[0,t,n+r*o*.35],o*.92,s,14,!0),e.bar([0,t,n+r*o*.34],[0,t,n+r*o*.52],o*.63,s,12,!0)}}function E1(e,t,a,o,s=.05){e.box(t,a,o,0,s+a/2,0,V).box(t+.16,.15,o+.18,0,s+a+.035,0,Q);const r=-t*.22,n=Math.min(2.08,a-.2),i=o/2;ie(e,1.04,n,r,s+n/2,i+.008,ee),ie(e,.92,n-.08,r,s+n/2-.016,i+.014,Q),ie(e,.49,.48,r,s+1.56,i+.021,wt),ie(e,.14,.055,r+.335,s+1.01,i+.023,ee);const l={ry:Math.PI/2};for(const c of[-.25,.24]){const f=s+a*.61;ie(e,o*.2,.86,t/2+.009,f,o*c,ee,l);for(const d of[-1,1])ie(e,o*.1-.065,.758,t/2+.015,f,o*c+d*o*.05,wt,l);ie(e,o*.2+.06,.044,t/2+.022,f-.437,o*c,Q,l)}}function pi(e,t,a,o,s,r,n,i,l=!1){const c=[],f=[];for(let d=-a;d<=a;d++){const h=d*o,u=[[s,.078],[s+.064,.043],[s+.064,-.043],[s,-.078]].map(([v,g])=>[t*v,r,h+t*g]),p=u.map(([v,g,x])=>[v,g+n,x]);for(let v=0;v<3;v++)c.push([u[v],u[v+1],p[v+1],p[v]]);l&&c.push(p),d%2===0&&f.push([[.07,-.032],[.07,.032],[.34,.032],[.34,-.032]].map(([v,g])=>[t*(s+.069),r+v,h-t*g]))}e.faces(c,i).faces(f,"#eeb542")}function ro(e,t){e.box(2.84,.26,t-.65,0,1.25,0,ee);for(const a of[-1,1])e.box(.27,.24,.61,0,.9,a*(t/2-.15),ee)}function b0(e,t,a,o){for(const s of[-1,1])e.box(.12,a,t-.62,s*1.48,1.4+a/2,0,V),e.box(3.04,a,.13,0,1.4+a/2,s*(t/2-.36),V),pi(e,s,4,(t-.9)/8,1.54,1.4,a,Q,o);o||e.box(3.1,.19,t-.56,0,1.4+a,0,Q)}function w0(e,t,a){ro(e,t);for(const o of[-1,1])e.plate([[o*.62,1.24],[o*1.5,2.37],[o*1.48,2.58],[o*.56,1.44]],t-.84,0,0,0,V),e.box(.13,1.45,t-.8,o*1.49,3.02,0,V),e.box(2.94,2.19,.16,0,2.64,o*(t/2-.46),V),pi(e,o,3,t*.127,1.555,2.295,1.45,Q,!a);a&&(e.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],t-.83,0,0,0,V),e.box(.95,.16,t-2,0,4.48,0,Q))}const u5={hopperBay(e){e.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,V),e.box(1.12,.16,2.69,0,.13,0,ee)},bulkLoad(e){e.plate([[-1.36,0],[1.36,0],[.9,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:"#555354",m:5})},wearPatch(e){for(const[t,a]of[[0,0],[1,.21],[2,-.16],[3,.24],[4,-.1]])e.box(.045,.29,.59,0,.29+a,(t-2)*.49,{c:t%2?"#cbac85":"#bdbfb3",m:0},{rx:t%2?.19:-.12})},truck(e){for(const t of[-.92,.92])Ua(e,t,.76,.46,!0);for(const t of[-1,1])e.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,t*.92,0,0,ee,{ry:Math.PI/2});e.box(1.9,.32,1,0,.92,0,ee)},boxcar(e){const t=Dl.boxcar.l;ro(e,t),b0(e,t,3,!1);for(const a of[-1,1]){e.box(.14,2.69,3.65,a*1.57,2.86,0,V).box(.08,.1,6.4,a*1.65,4.22,-1.2,ee);for(let o=-2;o<=2;o++)ie(e,3.46,.047,a*1.646,2.86+.45*o,0,ee,{ry:a*Math.PI/2});e.bar([a*1.67,1.54,1.34],[a*1.67,4.18,1.34],.036,Q,5),ie(e,.51,.093,a*1.649,2.29,1.13,Q,{ry:a*Math.PI/2})}},gondola(e){ro(e,16),b0(e,16,1.66,!0),e.box(2.85,.12,15.3,0,1.4,0,ya)},openHopper:e=>w0(e,15,!1),coveredHopper:e=>w0(e,17.7,!0),tankCar(e){ro(e,17.5),T1(e,2.78,16.5,1.48),e.post(0,4.17,0,.29,.46,Q,10),e.box(.95,.08,2.25,.42,4.12,0,ee);for(const t of[-1,1])e.beam([1.48,1.31,t],[.93,4.28,t],.065,.07,Q);for(let t=0;t<8;t++)e.box(.08,.065,2,1.47-t*.071,1.53+t*.35,0,Q)},wellCar(e){ro(e,18.3),e.box(2.95,.15,17.5,0,1.46,0,ya)},autorack(e){ro(e,26.8),e.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],26.8-.75,0,0,0,Q);for(const a of[-1,1]){pi(e,a,6,2,1.53,1.38,3.66,V);for(const o of[1.55,2.81,4.12,5.04])e.box(.09,.12,26.8-.78,a*1.55,o,0,V)}},locomotive(e){ro(e,21),e.box(3.04,.34,20.25,0,1.55,0,V).box(1.93,2.43,13.5,0,2.91,-2.6,V),e.box(2.95,2.77,2.68,0,3.02,5.11,V).box(2.99,.17,3.1,0,4.46,5.11,Q),e.box(1.96,1.52,2.52,0,2.48,7.6,V).box(2.66,.67,2.7,0,3.84,5.11,ee);for(const t of[-1,1]){const a={ry:t*Math.PI/2};ie(e,12.6,.52,t*.97,2.57,-2.5,Ur,a),ie(e,13.2,.19,t*.97,2.06,-2.6,Ur,a),ie(e,1.73,.7,t*1.483,3.85,5.01,ee,a);for(const o of[4.61,5.41])ie(e,.746,.59,t*1.49,3.85,o,wt,a);e.box(1.19,.56,2.72,t*.645,3.84,5.11,wt),e.box(.21,.16,2.54,t*.72,2.96,7.6,"#ede3cb");for(let o=0;o<5;o++)ie(e,.72,.96,t*.98,3.39,-7.5+o*.93,ee,a);for(let o=0;o<4;o++)ie(e,4.46,.036,t*.99,3.12+.18*o,-5.64,Q,a);e.bar([t*1.46,2.6,-9.8],[t*1.46,2.6,3.6],.04,Q,5);for(const o of[-9.7,-5,-.6,3.5])e.bar([t*1.46,1.68,o],[t*1.46,2.6,o],.045,Q,5)}for(const t of[-6.8,-4.7,-2.6])e.post(0,4.11,t,.18,.72,ee,10)}};function Ar(e,t,a=!1){e.box(a?.55:1.05,.34,t-.45,0,1.13,0,ee);for(const o of[-t/2+2.05,-t/2+3.36])Ua(e,o);for(const o of[-1,1])e.box(.13,1.18,.17,o*.84,.62,t*.26,Q).box(.37,.07,.33,o*.84,.035,t*.26,ee),e.box(.1,.65,.11,o*.87,.83,-t/2+.18,ee);e.box(2.3,.14,.13,0,.48,-t/2+.14,Q)}function y0(e,t=!1){Ar(e,16.15),e.box(2.56,2.62,16.15,0,2.75,0,V),e.box(2.59,.1,16.15,0,4.06,0,Q).box(2.59,.15,16.15,0,1.44,0,Q);for(const o of[-1,1])for(let s=-6.9;s<7.8;s+=2.14)e.box(.026,2.39,.035,o*1.284,2.78,s,Q);t&&e.bar([-.91,.81,2.15],[.91,.81,2.15],.29,Q,8,!0)}function cr(e,t,a,o,s=!1,r=!1,n=!1){const i=s?1.65:n?.66:.18,l=t-i,c=s?1.61:r?1.4:1.32;for(const d of[-t*.3,t*.31])Ua(e,d,a/2-.035,n?.36:.48);e.box(a,.72,t-.2,0,.9,0,V),e.box(a,o-1.12,l,0,(o+1.12)/2,-i/2,V),e.box(a+.015,.13,l-.05,0,o-.06,-i/2,Q);const f=t/2-i+.02;e.box(a*.89,o*.24,.045,0,o*.71,f,wt),i>.5&&e.box(a*.95,.44,i,0,1.37,t/2-i*.5,V);for(const d of[-1,1]){const h=r?3:n?1:8,u=n?1.15:l*.91/h;for(let p=0;p<h;p++)e.box(.034,.71,u*.88,d*a/2,c+.41,n?f-.65:-t/2+l*.044+(p+.5)*u,wt);e.box(.035,s?.21:.24,l*.97,d*a/2,1.35,-i/2,Ur),e.box(.27,.18,.06,d*a*.35,1.09,t/2-.07,Wn)}if(r){for(const d of[-1,1]){e.box(.13,.16,l*.66,d*a*.51,o-.2,-.4,V);for(const h of[-2.3,-.7,.9])e.box(.04,.46,1.35,d*a*.5,.95,h,Q)}e.box(a*.91,.89,.11,0,o*.73,f+.06,wt,{rx:-.1}),e.box(1.18,.28,1.36,0,o+.14,2.2,V)}if(s||e.box(a*.52,.22,t*.23,0,o+.08,-.8,Q),s){e.box(a*.53,.53,.06,0,1.33,t/2,ee),e.box(.94,1.75,.04,0,1.89,-t/2,ee).box(.78,.73,.054,0,2.27,-t/2,wt);for(const d of[-1,1])e.box(.52,.7,.04,d*.84,2.26,-t/2,wt),e.box(.2,.15,.05,d*1.01,2.91,-t/2,{c:"#952c22"}),e.box(.15,.14,.05,d*.98,1.13,-t/2,{c:"#952c22"})}}const p5={dryVan:e=>y0(e),reefer:e=>y0(e,!0),flatbed(e){Ar(e,16.15),e.box(2.59,.21,16.15,0,1.4,0,ya)},chassis(e){Ar(e,16.15,!0);for(const t of[-7.92,-2.35,5,7.92])e.box(2.43,.15,.22,0,1.31,t,Q)},tanker(e){Ar(e,16.15),T1(e,2.49,15.75,1.18),e.box(.57,.13,9.8,0,3.66,0,Q);for(const t of[-3,2.9])e.post(0,3.62,t,.18,.29,ee,8)},reeferUnit(e){e.box(1.95,1.78,.59,0,.9,0,V);for(let t=0;t<5;t++)e.box(1.4,.11,.045,0,.45+t*.21,.3,ee)},rollDoor(e){e.box(2.46,2.64,.08,0,1.33,0,V);for(let t=0;t<9;t++)e.box(2.35,.034,.05,0,.2+t*.28,-.044,Q);e.box(.48,.12,.09,0,.42,-.064,ee)},doors(e){for(const t of[-1,1])e.box(1.21,2.61,.07,t*.62,1.35,0,V),e.box(.043,2.5,.09,t*.59,1.35,-.042,Q),e.box(.3,.06,.1,t*.49,.71,-.07,ee)},container(e){e.box(2.41,2.52,12.15,0,1.295,0,V);for(const t of[-1,1]){for(let a=0;a<20;a++)e.box(.045,2.3,.095,t*1.199,1.29,-5.64+a*.591,V);for(const a of[.062,2.526])e.box(.08,.124,12.19,t*1.18,a,0,Q);e.box(.04,2.34,.08,t*.66,1.29,-6.065,Q)}},schoolBus:e=>cr(e,11.6,2.55,3.2,!0),transitBus:e=>cr(e,12.2,2.59,3.18),rv:e=>cr(e,9,2.5,3.17,!1,!0),cargoVan:e=>cr(e,6.1,2.03,2.63,!1,!1,!0),boat(e){Ua(e,-.6,.99,.32),e.beam([0,.42,3.65],[0,.42,-3],.21,.14,ee);const t=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];for(const a of[-1,1])e.sheet(t.map(([o,s,r])=>[[0,r,o],[a*s,1.63,o]]),.09,V);e.box(2.1,.16,3.4,0,1.49,-.55,Q).box(1.55,.52,1.8,0,1.77,.11,V),e.box(1.51,.52,.11,0,2.23,.82,wt,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,Qo)}},Wt={c:"#dce1e2",m:1},A0={c:"#b3ada2",m:2};function ps(e,t,a,o,s){e.post(t,a,o,s,.15,A0,6);for(const r of[.32,.77])e.post(t,a+r*s,o,.09,.25,A0,6)}const v5={mast(e){e.post(0,-.35,0,15.35,.25,Wt,8,.055)},dropLine(e){for(const t of[-3,0,3]){const a=Array.from({length:7},(o,s)=>{const r=s/6;return[t,-6*r*(1-r),(r-.5)*36]});for(let o=1;o<a.length;o++)e.bar(a[o-1],a[o],.065,ee,5)}},switchBank(e){e.box(5.8,.2,1.4,0,.04,0,bt);for(const t of[-2,0,2]){e.post(t,.1,0,1.65,.13,Wt,6),e.box(.28,.22,1.4,t,1.8,0,Wt);for(const a of[-.54,.54])ps(e,t,1.91,a,1.1);e.beam([t,3,-.54],[t,3.68,.39],.11,.12,Wt)}},portal(e){for(const t of[-5,5]){for(const a of[-.47,.47])e.beam([t+a,-.21,0],[t+a*.51,7.9,0],.12,.15,Wt);for(let a=0;a<5;a++)e.beam([t+(a%2?.36:-.36),a*1.52,0],[t+(a%2?-.36:.36),(a+1)*1.52,0],.08,.09,Wt)}for(const t of[7.15,7.95])e.box(10.9,.15,.39,0,t,0,Wt);for(const t of[-3.1,0,3.1])ps(e,t,6.14,0,1)},busBay(e){for(const t of[-3,3]){for(const a of[-4.5,4.5])e.box(.18,3.9,.21,a,1.84,t,Wt);e.box(9.55,.22,.3,0,3.8,t,Wt);for(const a of[-1,1])e.beam([a*4.5,2.52,t],[a*3.05,3.76,t],.09,.12,Wt);for(const a of[-3,0,3])ps(e,a,3.89,t,1.22)}for(const t of[-3,0,3])e.bar([t,5.16,-3.47],[t,5.16,3.47],.086,Wt,8,!0)},transformer(e){e.box(5.4,.33,5.75,0,.06,0,bt).box(3.3,2.9,4.3,0,1.7,0,V);for(const t of[-1,1]){for(let a=-3;a<=3;a++)e.box(.79,2.1,.145,t*1.9,1.67,a*.49,Q);for(const a of[.72,2.62])e.bar([t*1.94,a,-1.47],[t*1.94,a,1.47],.107,ee,5)}e.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,V,12,!0);for(const t of[-1,0,1])ps(e,t,3.11,1.04,1.56)},breaker(e){e.box(4.8,.25,1.9,0,.025,0,bt).box(4.4,.23,.68,0,1.27,0,Q),e.box(.98,.82,.62,-.69,.91,.3,V);for(const t of[-1.7,1.7])e.box(.17,1.23,.23,t,.68,0,Q);for(const t of[-1.46,0,1.46])e.post(t,1.34,0,.64,.32,V,8),ps(e,t,1.97,0,1.16)},controlHouse:e=>E1(e,4.9,3.18,8.85),padGear(e){e.box(1.6,.19,1.25,0,.04,0,bt).box(1.47,1.36,1.12,0,.8,0,V),ie(e,.022,1.24,.05,.81,.566,ee),ie(e,.044,.18,.12,.81,.57,Q);for(let t=0;t<3;t++)ie(e,.42,.023,-.335,.35+t*.068,.57,ee);ie(e,.17,.09,.48,1.19,.57,{c:"#e7b553"})},basinDeck(e){e.box(24,2.8,32,0,-.99,0,bt)},clarifier(e){e.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],bt,40),e.disc(0,.29,0,11.65,x0,40).post(0,.1,0,1.4,.9,Q,12),e.box(1.02,.18,11.95,0,1.53,5.77,Q);for(const t of[-.46,.46]){e.bar([t,2.36,-.2],[t,2.36,11.8],.034,Q,5);for(let a=0;a<=4;a++)e.post(t,1.61,2.89*a,.76,.038,Q,5)}},aeration(e){e.box(12.52,.13,27.51,0,.2,0,x0);for(const t of[-1,1])e.box(.32,2.76,28,t*6.34,-1,0,bt),e.box(12.45,2.76,.32,0,-1,t*13.84,bt);for(const t of[-7,0,7])e.box(12.62,.26,.44,0,.4,t,bt);for(const t of[-4,0,4])e.box(.16,.07,26.7,t,.21,0,Q)},digester(e){e.bar([0,-.55,0],[0,5,0],9,bt,32),e.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[.24,7.05]],V,32),e.lathe([[.24,7.05],[.24,7.39],[.45,7.39],[.32,7.52]],Q,8),e.disc(0,7.52,0,.32,ee,8)},pipeRack(e){for(const t of[-5,0,5]){for(const a of[-1.58,1.58])e.box(.15,3.63,.2,a,1.7,t,ee);e.box(3.51,.18,.24,0,3.46,t,Q)}for(const t of[-1.05,-.36,.4,1.04])e.bar([t,3.78,-6],[t,3.78,6],.22,Q,9,!0)}};function M0(e,t,a){e.box(t,1.01,12,0,.145,0,V);for(const o of a?[-1,1]:[-1])e.box(.53,.018,11.996,o*(t/2-.3),.658,0,{c:"#f1be51"})}const g5={platform:e=>M0(e,4,!1),island:e=>M0(e,6,!0),ramp(e){e.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,bt,{ry:-Math.PI/2})},canopy(e){for(const t of[-4,4]){e.box(.19,3.3,.22,0,1.65,t,Q);for(const a of[-1,1])e.beam([0,2.67,t],[a*1.79,3.69,t],.11,.14,Q)}for(const t of[-1,1])e.box(2.17,.13,12,t*1.04,3.69,0,V,{rz:t*.075})},bench(e){for(const t of[-.69,.69])e.box(.46,.49,.12,0,.235,t,ee);for(const t of[-.18,0,.18])e.box(.15,.085,2.08,t,.49,0,t===0?{...ya,c:"#9b7651"}:ya);e.box(.085,.36,2.08,.265,.696,0,ya,{rz:-.105})},stationSign(e){for(const t of[-.94,.94])e.box(.075,2.24,.075,0,1.08,t,Q);e.box(.16,.53,2.5,0,2.085,0,ee);for(const t of[-1,1])ie(e,2.49,.064,t*.084,1.858,0,Ur,{ry:t*Math.PI/2}),ie(e,.36,.36,t*.084,2.11,t*.997,"#255879",{ry:t*Math.PI/2}),ie(e,.24,.066,t*.088,2.11,t*.997,"#f4f1e2",{ry:t*Math.PI/2})},lamp(e){e.post(0,-.21,0,5.46,.092,Q,8,.06),e.box(1.13,.13,.31,.46,5.25,0,ee);for(const t of[.46,.81])ie(e,.3,.24,t,5.18,0,Wn,{rx:Math.PI/2})},shelter(e){for(const t of[-.69,.69])for(const a of[-1.62,1.62])e.bar([t,-.025,a],[t,2.34,a],.05,Q,4);e.box(.044,1.58,3.18,.69,1.27,0,wt).box(1.62,.16,3.57,0,2.41,0,V),e.box(.47,.11,2.8,.3,.53,0,ya).box(.24,.13,3.26,.597,.49,0,ee),ie(e,3.14,.06,.662,1.38,0,Q,{ry:-Math.PI/2}),ie(e,1.64,.13,-.22,2.325,0,Wn,{rx:Math.PI/2})}};function S0(e,t){const a=[];for(let o=0;o<=18;o++){const s=2*Math.PI*(o%18)/18,r=Math.cos(s),n=Math.sin(s),i=(t?5:6)+.18*Math.sin(3*s)+.14*Math.cos(7*s),l=t?Math.sign(n)*5:0,c=t?3.3:4;a.push([[r*i,-.12,n*i+l],[r*i*.72,c*.28,n*i*.71+l],[r*i*.33-.27,c*.67,n*i*.33+l*.92],[r*.22-.47,c+.09*Math.cos(s),n*.26+l*.77]])}e.sheet(a,.02,{c:"#eee9db",m:5}),t&&e.box(.45,.095,7.9,-.46,3.26,0,V)}function dn(e,t,a,o,s=1.36){e.box(s,1.49,1.65,t,a,o,V).box(s+.035,.85,1.47,t,a+.14,o,wt).box(s+.12,.13,1.83,t,a+.8,o,V)}const m5={pile:e=>S0(e,!1),windrow:e=>S0(e,!0),conveyor(e){for(const t of[-.72,.72]){e.beam([t,.76,-7.4],[t,4.6,7.4],.13,.22,Q);for(const a of[-4,1,6]){const o=.8+(a+7.4)*.26;e.beam([t,-.17,a-.91],[t,o,a],.11,.13,ee),e.beam([t,-.17,a+.91],[t,o,a],.11,.13,ee)}}e.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,Qo),Ua(e,.85,.94,.42),e.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,V)},bin(e){const t=[[-.4,-.18],[.4,-.18],[.4,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.4,.4]];for(const a of[-1,1])e.plate(t,7,a*2.35,0,0,bt);e.plate(t,4.52,0,0,-3.15,bt,{ry:Math.PI/2})},excavator(e){for(const t of[-.99,.99])e.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,t,0,-.73,Qo,{ry:Math.PI/2});e.post(0,.79,-.7,.45,.97,ee,10).box(2.75,1.04,2.82,0,1.69,-1.25,V),dn(e,-.63,2.42,-.39,1.12),e.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,V).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,V),e.bar([.57,1.84,.33],[.57,3.81,1.66],.105,Q,7),e.plate([[-.71,1.11],[.3,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,ee,{ry:Math.PI/2})},loader(e){for(const t of[-1.73,1.43])Ua(e,t,1.32,.73);e.box(1.97,1.26,3.63,0,1.3,-.38,V),dn(e,0,2.56,-.91);for(const t of[-.77,.77])e.beam([t,1.96,.32],[t,1.01,2.51],.19,.28,V);e.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,Q,{ry:Math.PI/2})},dumpTruck(e){for(const t of[-2.71,-1.42,2.61])Ua(e,t,1.19,.49);e.box(1.65,.37,7.76,0,1.02,0,ee),dn(e,0,1.99,2.57,2.32),e.box(2.34,.61,1.24,0,1.52,3.44,V).box(2.58,.21,4.91,0,1.42,-1.35,Q);for(const t of[-1,1])e.box(.13,1.45,5.01,t*1.23,2.15,-1.35,V),e.box(2.48,1.49,.13,0,2.15,-1.35+t*2.44,V)},siteTrailer(e){E1(e,2.94,2.44,9.84,.68),Ua(e,-1.82,1.25,.4);for(const t of[-1,1])e.post(t*1.1,-.13,3.5,.83,.095,Q,6)},toilet(e){e.box(1.12,2.06,1.12,0,1.03,0,V).post(0,2.03,0,.19,.78,Q,4,.68),e.box(.79,1.77,.046,0,.99,.568,V).box(.1,.12,.06,.27,1.07,.603,ee)},siltFence(e){e.box(.035,.71,6,0,.31,0,Qo);for(const t of[-2.95,0,2.95])e.box(.065,1.02,.07,.045,.36,t,ya)},lumber(e){for(let t=0;t<5;t++)e.box(2.12,.233,5,0,.19+t*.27,0,ya);for(const t of[-1.65,1.65])e.box(2.14,1.38,.065,0,.7,t,ee)},pipes(e){for(let t=0;t<3;t++)for(let a=0;a<3-t;a++){const o=(a-(2-t)/2)*.79,s=.42+t*.65;e.bar([o,s,-3],[o,s,3],.4,Q,10),e.bar([o,s,-2.95],[o,s,2.95],.358,ee,10,!0)}},rtg(e){const t={c:"#f5bf47",m:1},a={c:"#468ab2",m:1};for(const o of[-8.6,8.6]){e.box(.9,1.24,76,o,15.9,0,t);for(const s of[-36,36]){e.beam([o,1,s],[o,15.5,s*.96],.64,.78,a),e.beam([o,7.2,s],[o,15.3,s*.82],.36,.44,t),e.box(2.05,.95,4,o,1.3,s,a);for(const r of[-1.23,1.23])e.bar([o-.85,.74,s+r],[o+.85,.74,s+r],.74,Qo,10,!0)}}for(const o of[-35,0,35])e.box(18.3,.94,.92,0,15.72,o,t);e.box(18.6,1.18,4.7,0,16.55,2.1,a).box(2.1,2.5,2.7,7.4,14.2,2.2,wt);for(const o of[-5.7,5.7])for(const s of[.9,3.3])e.post(o,8.1,s,7.55,.055,ee,5);e.box(12.1,.45,2.5,0,8.08,2.1,t)},crane(e){for(const t of[-.83,.83])for(const a of[-.83,.83])e.box(.14,29,.14,t,14.38,a,V);for(let t=0;t<6;t++)for(const a of[-1,1])e.beam([-.83,t*4.76,a*.83],[.83,(t+1)*4.76,a*.83],.12,.12,V),e.beam([a*.83,t*4.76,.83],[a*.83,(t+1)*4.76,-.83],.12,.12,V);for(const t of[-.87,.87])e.box(.12,.18,38,t,29.1,9.5,V);e.box(.13,.17,38,0,30.4,9.5,V);for(let t=-9;t<28;t+=4.5)for(const a of[-1,1])e.beam([a*.87,29.1,t],[0,30.4,t+1.5],.09,.09,V);e.box(2.44,2.1,3.14,0,28.82,-7.4,bt).box(1.15,1.62,1.51,-1.05,28.39,1.15,wt);for(const t of[-8,21])e.bar([0,33.6,0],[0,30.5,t],.065,ee,5);e.post(0,29.3,0,4.3,.16,Q,6).post(0,15,18,14,.045,ee,5)}};function x5({make:e}){const t={};for(const[a,o]of Object.entries({...p5,...u5,...g5,...v5,...m5})){const s=Dl[a];for(const r of u2(a)??[s.l]){const n=new Ot;if(o(n),r!==s.l){const l=Math.min(s.l*.22,2),c=f=>{const d=Math.min(1,Math.abs(f)/(s.l/2-l));return f+Math.sign(f)*d*(r-s.l)/2};for(const f of n.parts){f.computeBoundingBox();const{min:d,max:h}=f.boundingBox,u=(d.z+h.z)/2;if(h.z-d.z<s.l*.38)f.translate(0,0,c(u)-u);else{const v=f.attributes.position;for(let g=0;g<v.count;g++)v.setZ(g,c(v.getZ(g)));f.computeVertexNormals()}}}const i=e(n.build(),s.l>=9||s.h>6?500:320);(a==="dropLine"||s.group==="freight"||s.group==="fleet"&&!["doors","rollDoor","reeferUnit"].includes(a))&&(i.wire=!0),t[p2(a,r)]=i}}return t}const re={c:"#a6aaa7",m:1},no={c:"#807052",m:3},ts={c:"#302e29",m:6},B1="#b69852",Ps=(e,t,a,o,s,r)=>e.bar([t-r/2,a,o],[t+r/2,a,o],s,ts,10,!0),k1={plasticulture:["#44423b","#687447"],bare:["#81684c","#906b49"]},As={};function Mr(e,t,a=0,o=!0,s=!1){const r=k1[t].map(f=>new ot(f)),n=[],i=[],l=(f,d,h,u)=>{for(const p of[f,d,h]){n.push(...p);const v=r[0].clone().lerp(r[1],u);i.push(v.r,v.g,v.b)}};for(let f=0;f<(s?1:6);f++){const d=f-(s?0:2.5),h=o?3:1;let u=null;for(let p=0;p<=h;p++){const v=p/h-.5,g=p===0||p===h?.92:.8+.18*Math.sin(f*3+p+a),x=[[d-.4,-.12,v],[d-.23,g,v],[d+.23,g,v],[d+.4,-.12,v]];if(u)for(let m=0;m<3;m++){const b=m===1?.84:.27;l(u[m],x[m],u[m+1],b),l(u[m+1],x[m],x[m+1],b)}u=x}}const c=new Le;c.setAttribute("position",new Be(n,3)),c.computeVertexNormals(),e.add(c,"#ffffff"),c.setAttribute("color",new Be(i,3))}for(const e of Object.keys(k1))As[e]=t=>Mr(t,e),As[e+"B"]=t=>Mr(t,e,7),As[e+"End"]=t=>Mr(t,e,0,!0,!0);function fr(e,t,a){for(const o of a){for(const s of[-.25,.25])e.add(new At(.06,.06,1.08,3,1,!0).scale(1,1,1/12).translate(o,.48,s),no),t&&e.box(.65,.055,.009,o,.85,s,re);for(const s of[-4,0,4]){const r=e.parts.length,n={c:"#574b3c",m:3};e.bar([o+.045,-.12,s],[o,.85,s+.05],.05,n,3);for(let i=r;i<e.parts.length;i++)e.parts[i].scale(1,1/1.7,1/12)}for(const s of t?[-.28,.28]:[0])e.bar([o+s,.44,-.5],[o+s,.44,.5],.01,re,3)}}Object.assign(As,{vine:e=>fr(e,!1,[0]),vineDouble:e=>fr(e,!0,[0]),vineBlock:e=>fr(e,!1,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:e=>fr(e,!0,[-4.5,-1.5,1.5,4.5]),pivotHead(e){e.box(2.4,.32,2.4,0,.08,0,"#a39e8d"),e.post(0,.15,0,3.65,.14,re,10);for(const t of[-1,1])for(const a of[-1,1])e.bar([t,.18,a],[0,3.5,0],.065,re,5);e.box(.55,.74,.29,.48,1.43,.24,"#757a6e")},pivotSpan(e){e.bar([0,3.8,-24],[0,3.8,24],.11,re,8);for(const t of[-1,1])for(let a=0;a<6;a++){const o=-24+a*8,s=r=>3.8-Math.sin(Math.PI*r/6)*1.05;e.bar([t*.46,s(a),o],[t*.46,s(a+1),o+8],.038,re,4),e.bar([t*.46,s(a),o],[0,3.8,o+4],.03,re,4),e.bar([0,3.8,o+4],[t*.46,s(a+1),o+8],.03,re,4)}for(let t=0;t<8;t++){const a=-21+t*6;e.bar([0,3.8,a],[.12,.87,a+.1],.025,ts,4),e.post(.12,.76,a+.1,.12,.1,"#434c47",5)}},pivotTower(e){for(const t of[-1,1])e.bar([t*1.65,.61,0],[0,3.8,0],.11,re,6),e.bar([t*1.58,.62,-.2],[t*1.58,.62,.2],.66,ts,12,!0),e.bar([t*1.58,.62,-.215],[t*1.58,.62,.215],.28,re,10,!0);e.bar([-1.65,.61,0],[1.65,.61,0],.15,re,6)},endGun(e){e.bar([0,0,-.2],[0,.31,.18],.1,re,6),e.bar([0,.31,.18],[0,.58,1.13],.07,"#947658",7,!0)}});const Ha="#d7d8cf",hn="#536c75",Qn={s:1,m:1};function b5(e,t){const a=t==="businessJet"||t==="airliner",o=t==="airliner",s=o?35:a?15:t==="twin"?13:10,r=o?37:a?16:t==="twin"?10:8,n=o?1.84:a?.86:.62,i=o?3.7:a?1.74:1.2,l=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]],c=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.7,.98],[.88,.95],[1,.92]],f=(u,p,v,g,x,m,b,y)=>{const M=y?y.map(([A,T])=>[T*g,A*m]):Array.from({length:7},(A,T)=>[Math.sin(T/6*Math.PI)*g,(T/6-.5)*2*m]),D=a?8:t==="twin"?7:12,w=M.map(([A,T])=>Array.from({length:D+1},(B,k)=>[u+Math.cos(-k/D*2*Math.PI)*A,p+Math.sin(-k/D*2*Math.PI)*A*x/g,v+T])),S=[],C=[];w.forEach((A,T)=>A.forEach((B,k)=>{if(S.push(...B),T&&k){const P=T*(D+1)+k;C.push(P-1,P,P-D-2,P,P-D-1,P-D-2)}})),e.add(D0(S,C),b)},d=[[-1,.06],[-.81,.2],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.3]];if(f(0,i,0,n,n,r*.5,Ha,o?l:a?null:d),e.box(n*(a?1.82:1.66),a?.16:.085,r*.5,0,i+.05,-r*.03,Qn),o){const u=(p,v,g,x)=>e.add(D0([...p,...v,...g,...x],[0,1,2,0,2,3]),hn);for(const p of[-1,1]){for(let b=0;b<13;b++){const y=r*(-.24+b*.042),M=[p*n*.974,i+n*.2,y-.16],D=[p*n*.974,i+n*.2,y+.16],w=[p*n*.924,i+n*.33,y+.16],S=[p*n*.924,i+n*.33,y-.16];p>0?u(S,w,D,M):u(M,D,w,S)}const v=[p*n*.79,i+n*.31,r*.395],g=[p*n*.58,i+n*.48,r*.413],x=[p*n*.1,i+n*.62,r*.432],m=[p*n*.12,i+n*.67,r*.403];p>0?u(m,x,g,v):u(v,g,x,m)}}else if(a)f(0,i+n*.68,r*.19,n*.79,n*.47,r*.047,hn);else{f(0,i+n*.62,r*.096,n*.93,n*.88,r*.165,hn,[[-1,.2],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);for(const u of[-1,1])e.bar([u*n*.93,i+.4,r*.09],[u*n*.72,i+.87,r*.075],.032,Ha,4)}const h=i+(t==="highWing"?n*.9:-n*.57);for(const u of[-1,1]){const p=u*s*.5,v=r*(a?.16:.12),g=a?-r*.19:-.32,x=a?[[0,v],[p*.82,g+v*.48],[p,g+v*.25],[p,g-v*.22],[u*s*.17,-v*.8],[0,-v]]:[[0,.78],[p*.82,.78],[p,.52],[p,-.52],[p*.8,-.75],[0,-.86]];e.plate(x,a?.22:.13,0,h,0,Ha,{rx:Math.PI/2}),e.plate([[0,-r*.31],[p*.36,-r*.41],[p*.36,-r*.46],[0,-r*.46]],.15,0,i+n*.35,0,Ha,{rx:Math.PI/2});const m=o?.6:a?.3:.23;if(e.bar([u*n*.6,i-.28,-.15*r],[u*n*1.55,m,-.14*r],o?.13:.055,re,5),Ps(e,u*n*1.55,m,-r*.14,m,m*.68),a||t==="twin"){const b=u*(o?s*.22:a?n*1.36:s*.21),y=a&&!o?-r*.23:r*.09,M=o?h-.78:i,D=r*(o?.058:.105);f(b,M,y,n*.5,n*.52,D,"#c8c9c6",o?c:null),o&&e.bar([b,M,y+D-.04],[b,M,y+D+.015],n*.425,"#414749",8,!0),a||e.box(.09,1.55,.09,b,i,y+r*.1,ts,{rz:.33})}t==="highWing"&&e.bar([u*.43,i-.35,0],[u*s*.28,h,-.15],.045,re,5)}e.plate([[-r*.04,0],[r*.035,0],[r*.078,r*.145],[r*.045,r*.15],[-r*.064,r*.037]],.18,0,i,-r*.39,Qn,{ry:Math.PI/2}),e.bar([0,i-.28,r*.28],[0,.24,r*.29],.064,re,6),Ps(e,0,o?.49:.22,r*.29,o?.49:.22,o?.27:.15),!a&&t!=="twin"&&e.box(.13,1.75,.1,0,i,r*.495,ts,{rz:.4})}function D0(e,t){const a=new Le;return a.setAttribute("position",new Be(e,3)),a.setIndex(t),a.computeVertexNormals(),a}const vi=Object.fromEntries(["highWing","lowWing","twin","businessJet","airliner"].map(e=>[e,t=>b5(t,e)]));for(const[e,t]of Object.entries({edgeBlue:"#315fb4",edgeAmber:"#e6b455",edgeLight:"#ede8c8",thresholdLight:"#47966d"}))vi[e]=a=>{a.post(0,-.09,0,.35,.065,"#cda742",6),a.post(0,.25,0,.12,.092,{c:t,m:7},8,.06)};Object.assign(vi,{papi(e){e.box(.9,.35,.67,0,.48,0,Ha),e.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for(const t of[-.32,.32])e.post(t,-.06,0,.46,.05,re,6)},windsock(e){e.post(0,-.15,0,5.6,.075,re,8);for(let t=0;t<5;t++){const a=.2+t*.52;e.bar([0,5.44-a*.25,a],[0,5.44-(a+.53)*.25,a+.53],.34-t*.045,t%2?Ha:Qn,8)}},airSign(e){e.box(1.65,.62,.27,0,.45,0,"#4e4640"),e.box(1.52,.47,.28,0,.46,0,"#ad372c");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,re,6),e.box(.19,.28,.29,t,.46,0,Ha)},locationSign(e){e.box(1.65,.62,.27,0,.45,0,"#d4aa43"),e.box(1.54,.5,.28,0,.45,0,"#272a29");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,re,6);for(const t of[-.11,.11])e.box(.045,.3,.29,t,.46,0,"#ecc149",{rz:t*2});e.box(.2,.045,.3,0,.44,0,"#ecc149")},tieDown(e){e.disc(0,.018,0,.24,"#9c9789",10),e.torus(0,.034,0,.1,.023,re,{flat:!1,n:4,m:8})},beacon(e){e.post(0,-.15,0,9,.13,re,8),e.box(1.1,.38,.48,0,8.95,0,"#747d73");for(const t of[-1,1])e.box(.13,.26,.36,t*.54,8.96,0,t<0?"#a3c9aa":Ha)}});const Qt={c:"#ddd9cd",m:5},xs={c:"#bcb8ae",m:5},Oo={s:1,m:1},vs=(e,t=.78,a=.42)=>e.box(t,.2,a,0,.06,0,xs),w5=e=>{e.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,Qt)},R1=e=>e.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.1,0,0,0,{c:"#f4f2e9",m:5}),un=(e,t,a,o,s)=>{Ps(e,t,a,o,s,s*.46),e.bar([t-s*.25,a,o],[t+s*.25,a,o],s*.48,"#b8ab7d",8,!0)};function C0(e,t){const a=t?"#e3e1d7":B1;e.bar([-.66,.69,0],[.66,.69,0],.72,a,14,!0);for(const o of[-.47,.47])e.bar([o-.018,.69,0],[o+.018,.69,0],.728,t?"#c7c6ba":"#91794b",14);if(!t)for(const o of[-1,1])for(const s of[.28,.52])e.bar([o*.664,.69,0],[o*.672,.69,0],s,s>.3?"#bc9d5b":"#a5864b",12,!0)}function T0(e,t){const a=t?7.8:6.2;e.box(2.34,1.94,a,0,1.47,0,"#d7d4c7"),e.box(2.22,.2,a-.12,0,2.51,0,"#e4e0d6"),e.box(2.36,.13,a-.12,0,1.24,0,Oo),e.box(.84,.19,1.15,0,2.67,.3,"#aaa99b");for(const o of[-1,1]){for(const s of[-a*.27,a*.12])e.box(.03,.57,1.28,o*1.18,1.94,s,"#536065");for(const s of t?[-2.3,2.5]:[-.9,-.12])Ps(e,o*1.04,.38,s,.39,.23)}if(t)e.box(1.99,.74,.04,0,1.94,a*.5,"#45565c");else for(const o of[-1,1])e.beam([o*.84,.48,a*.47],[0,.44,a*.71],.07,.09,re)}function I1(e,t,a,o,s,r,n,i){const l=new qo(1,0),c=l.attributes.position,f=i*2.4,d=Math.cos(f),h=Math.sin(f);for(let u=0;u<c.count;u++){const p=c.getX(u),v=c.getY(u),g=c.getZ(u),x=1+.19*Math.sin(8*p-11*g+i);c.setXYZ(u,t+(d*p+h*g)*s*x,a+v*r+.16*p*r,o+(d*g-h*p)*n*x)}l.computeVertexNormals(),e.add(l,{c:["#afb3af","#d0cdc1","#929b99","#c1c1b8"][Math.abs(i)%4],m:5})}function E0(e,t){e.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,"#757a73");for(let a=0;a<t;a++)for(let o=0;o<3;o++){const s=(o-1)*.33,r=(a+.5+(o%2-.5)*.24)/t-.5,n=a*13+o*7;I1(e,s+.039*Math.sin(n),.43-s+.12*Math.sin(n+1),r,.23,.38,(.58+.09*Math.sin(n))/t,n)}}const Hr={veteranTablet:R1,tablet:w5,slant(e){vs(e),e.plate([[-.23,.14],[.23,.14],[.23,.6],[-.11,.72]],.67,0,0,0,Qt,{ry:Math.PI/2})},marker(e){e.box(.65,.15,.39,0,.045,0,xs),e.box(.5,.024,.29,0,.131,0,"#89826b")},cross(e){vs(e),e.box(.16,1.08,.16,0,.62,0,Qt),e.box(.6,.15,.17,0,.89,0,Qt)},obelisk(e){vs(e,.84,.78),e.box(.58,.38,.55,0,.29,0,Qt),e.post(0,.46,0,1.5,.32,Qt,4,.19),e.post(0,1.96,0,.25,.19,Qt,4,0)},family(e){vs(e,1.5,.56),e.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,Qt)},columbarium(e){vs(e,3.25,.91),e.box(3.1,1.67,.76,0,.94,0,xs);for(let t=0;t<3;t++)for(let a=0;a<6;a++)e.box(.47,.46,.78,(a-2.5)*.51,.45+t*.51,0,Qt);e.box(3.3,.14,.94,0,1.85,0,xs)},mausoleum(e){e.box(3.4,2.72,4.2,0,1.28,0,xs),e.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,Qt),e.box(.97,1.97,.08,0,.96,2.13,"#59615a");for(const t of[-1.37,1.37])e.post(t,-.03,2.14,2.7,.17,Qt,8)},flag(e){e.post(0,-.12,0,6.2,.066,re,7),e.box(1.32,.74,.025,.69,5.55,0,"#d8d3c5");for(let t=0;t<6;t++)e.box(1.32,.064,.032,.69,5.23+t*.12,0,"#9b4a43");e.box(.57,.4,.04,.31,5.71,0,"#445873")},bollard(e){e.post(0,-.11,0,.92,.11,"#aaa386",10),e.post(0,.56,0,.1,.115,"#d5b457",10)},launchSign(e){e.post(0,-.08,0,1.94,.048,re,6),e.box(.64,.55,.045,0,1.6,0,"#436174"),e.box(.36,.13,.05,0,1.58,0,"#dedccd",{rz:-.17})},cap(e){e.box(1,1,1,0,.5,0,"#a4a196")},jettyLight(e){e.post(0,-.12,0,2.15,.13,re,8),e.post(0,1.88,0,.52,.22,"#c8c5ac",8),e.post(0,2.4,0,.12,.25,"#8f5043",8,.12)},rubble(e){e.box(.8,1.16,1,0,-.12,0,"#797d76");for(let t=0;t<3;t++)for(const a of[-1,1]){const o=t*7+a;I1(e,a*.23+.035*Math.sin(o),.76+.12*Math.sin(o*2),(t-1+a*.13)/3,.34,.4,.208,o)}},armour:e=>E0(e,3),armourFine:e=>E0(e,5),roundBale:e=>C0(e,!1),wrappedBale:e=>C0(e,!0),squareStack(e){for(let t=0;t<3;t++)for(let a=0;a<3-t;a++){const o=(a-(2-t)/2)*1.04,s=.34+t*.72;e.box(1.01,.69,2.1,o,s,0,B1);for(const r of[-.67,.67])e.box(1.02,.7,.025,o,s,r,"#867443")}},binFittings(e){e.lathe([[1.025,.999],[.078,1.354]],re,28),e.post(0,1.35,0,.04,.087,"#737d7c",8,.066);for(let t=1;t<9;t++)e.bar([0,t/9,0],[0,t/9+.009,0],1.006,"#939a96",28);for(const t of[-.055,.055])e.bar([t,.025,1.028],[t,1.06,1.028],.007,re,4);for(let t=0;t<12;t++)e.bar([-.055,.06+t*.083,1.028],[.055,.06+t*.083,1.028],.005,re,4)},grainBin(e){for(let t=0;t<6;t++){const a=t*Math.PI/3,o=2.1*Math.cos(a),s=2.1*Math.sin(a);e.bar([o,-.15,s],[o,1.35,s],.13,re,5)}e.lathe([[.35,.19],[.35,.38],[2.68,1.37]],re,20),e.bar([0,1.37,0],[0,5.9,0],2.68,re,20),e.lathe([[2.68,5.9],[2.81,5.94],[.24,7.23]],"#9b9d98",20),e.post(0,7.21,0,.12,.27,"#717c7e",10,.23);for(let t=0;t<6;t++)e.bar([0,1.71+t*.75,0],[0,1.76+t*.75,0],2.7,"#89908d",20);for(const t of[-.23,.23])e.bar([t,.28,2.73],[t,6.12,2.73],.033,re,5);for(let t=0;t<14;t++)e.bar([-.23,.53+t*.37,2.73],[.23,.53+t*.37,2.73],.025,re,4)},trough(e){e.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],re,12),e.disc(0,.5,0,.65,"#697773",12)},feedBunk(e){for(const t of[-1.6,1.6])e.box(.86,.48,.18,0,.19,t,"#99968b");e.box(.84,.14,4.2,0,.46,0,"#968d73");for(const t of[-.43,.43])e.box(.12,.42,4.2,t,.62,0,"#aaa291",{rz:t*.65})},panel(e){for(const t of[-1.65,1.65])e.post(0,-.12,t,1.64,.055,re,6);for(let t=0;t<5;t++)e.bar([0,.29+t*.28,-1.65],[0,.29+t*.28,1.65],.035,re,5)},windmill(e){for(const t of[-1,1])for(const a of[-1,1])e.bar([t,-.12,a],[t*.18,6.85,a*.18],.06,re,5);for(let t=0;t<12;t++){const a=t*Math.PI/6;e.box(.29,1.32,.05,-Math.sin(a)*.93,7.05+Math.cos(a)*.93,.34,re,{rz:a})}e.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,re),e.box(.08,.81,.95,0,7,-2.07,"#989b92")},silage(e){for(const t of[-3.2,3.2])e.box(.24,1.86,11,t,.84,0,"#aaa698");e.box(6.4,1.86,.24,0,.84,-5.42,"#aaa698"),e.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,"#80816b")},tractor(e){e.box(1.35,.82,2.8,0,.98,0,Oo),e.box(1.25,.73,1.44,0,1.53,.73,Oo),e.box(1.44,1.06,1.38,0,2.06,-.67,"#63777a"),e.box(1.57,.13,1.51,0,2.66,-.67,Oo);for(const t of[-1,1])un(e,t*.86,.8,-.8,.81),un(e,t*.76,.51,.98,.52);e.post(.4,1.77,.45,.78,.068,ts,6)},wagon(e){e.box(2.36,.21,5,0,1.03,0,no);for(const t of[-1.13,1.13])e.box(.13,.69,4.95,t,1.47,0,no);for(const t of[-1,1])for(const a of[-1.56,1.55])un(e,t*1.01,.5,a,.51)},planter(e){e.box(5.8,.22,.29,0,.91,0,re);for(let t=0;t<6;t++){const a=(t-2.5)*.91;e.post(a,.82,0,.62,.19,Oo,6,.32),Ps(e,a,.31,-.35,.32,.16)}e.beam([0,.87,0],[0,.55,1.65],.18,.17,re)},tent(e){e.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,Oo),e.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,"#4e5246")},trailer:e=>T0(e,!1),motorhome:e=>T0(e,!0),hookup(e){e.post(0,-.1,0,.74,.09,re,6),e.box(.36,.46,.25,0,.76,0,"#9eaa94"),e.box(.16,.15,.04,0,.77,.14,"#626962")},lifeguard(e){for(const t of[-1,1])for(const a of[-.82,.82])e.box(.14,2.36,.14,t,1.07,a,no);e.box(2.75,.19,2.46,0,2.21,0,no),e.box(2.28,1.37,1.86,0,2.93,0,"#babca4"),e.box(2.31,.53,1.9,0,3.44,0,"#617779"),e.box(2.92,.18,2.54,0,3.87,0,"#b6a792",{rz:.09});for(let t=0;t<7;t++)e.box(.81,.09,.15,0,.25+t*.3,1.78-t*.085,no)},duneFence(e){for(let t=0;t<13;t++)e.box(.055,.89,.036,(t-6)*.12,.39,0,no,{rz:.014*Math.sin(t)});for(const t of[.23,.64])e.bar([-.8,t,0],[.8,t,0],.012,re,4)}};for(const e of["tablet","slant","marker","cross","family","obelisk"])Hr[e+"Row"]=t=>{for(const a of[-2.35,0,2.35]){const o=t.parts.length;Hr[e](t);for(const s of t.parts.slice(o))s.translate(a,0,0)}};Hr.veteranRow=e=>{for(let t=0;t<6;t++){const a=e.parts.length;R1(e),e.parts[a].rotateY(Math.PI/2).translate(0,0,(t-2.5)*2.35)}};const B0=new WeakSet;function k0(e){const t=e.geometry.attributes.uv;for(let r=0;r<t.count;r++)t.setY(r,-1);const a=e.material;if(!a||B0.has(a))return e;B0.add(a);const o=a.onBeforeCompile,s=a.customProgramCacheKey.bind(a);return a.onBeforeCompile=function(r,n){o.call(this,r,n),r.vertexShader=r.vertexShader.replace("#include <project_vertex>",`if (uv.y<-.5) transformed.y+=position.z*aVariant.y;
#include <project_vertex>`).replace("vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;","vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;").replace("if (vDissolve<=0.)","if (uv.y>=-.5 && vDissolve<=0.)")},a.customProgramCacheKey=()=>s()+"|ruralRow",e}function y5({make:e}){const t={};for(const[a,o]of Object.entries({...As,...vi,...Hr})){const s=new Ot;o(s);const r=/^(plasticulture|bare)(B|End)?$/.test(a),n=r||a.startsWith("vine")?125:a.startsWith("veteran")?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(a)?560:/Wing|twin|windmill|mausoleum/.test(a)?360:180,i=e(s.build(),n,!r);if(r){const[,l,c]=a.match(/^(plasticulture|bare)(B|End)?$/),f=new Ot;Mr(f,l,0,!1,c==="End"),i.parts=[k0(e(f.build(),125,!1)),k0(e(i.geometry,100,!1))]}(a==="pivotSpan"||a==="veteranRow")&&(i.wire=!0),t["rural."+a]=i}return t}const A5=["triangle","sail","hip","gable","umbrella","pavilion","gazebo","pergola","bandshell"],M5=e=>e==="triangle"?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:e==="umbrella"?[[-2.75,0]]:e==="gazebo"?Array.from({length:8},(t,a)=>[2.85*Math.cos(a*Math.PI/4),2.85*Math.sin(a*Math.PI/4)]):e==="bandshell"?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],S5=(e,t)=>e==="triangle"||e==="sail"?3+(t%2?-.36:.36):e==="umbrella"?3.55:3,lt={c:"#a6b0b2",m:Y},Pt={c:"#41484d",m:Y},pn={c:"#95754f",m:dt},vn={s:4,m:Me},D5={s:3,m:Y},C5={s:3,m:W},R0={c:"#b5b1a7",m:vt};function T5(e,t){const a=(s,r,n)=>e.sheet([[s,r],[n,n]],.045,vn);if(t==="pergola"){const s={s:4,m:dt};for(const r of[-2.9,2.9])e.box(6.3,.2,.15,0,3.03,r,s);for(let r=-5;r<=5;r++)e.box(.13,.23,6.4,r*.58,3.22,0,s);return}if(t==="bandshell"){const s=[];for(let r=0;r<=9;r++){const n=r*Math.PI/9;s.push([[-3*Math.cos(n),.08+3.95*Math.sin(n),3],[-2.95*Math.cos(n),.08+3.75*Math.sin(n),-.5],[-2.7*Math.cos(n),.08+3*Math.sin(n),-3]])}e.sheet(s,.09,vn);for(let r=1;r<9;r++)a(s[r][2],s[r+1][2],[0,0,-3]);return}if(t==="sail"||t==="triangle"){const s=M5(t),r=s.map(([i,l],c)=>[i,S5(t,c),l]),n=[0,2.88,t==="triangle"?-1:0];for(let i=0;i<s.length;i++){const l=r[i],c=r[(i+1)%s.length],f=l.map((d,h)=>(d+c[h])*.5);f[0]*=.89,f[2]*=.89,f[1]-=.13,a(l,f,n),a(f,c,n)}return}if(t==="umbrella"||t==="gazebo"){for(let s=0;s<8;s++){const r=n=>[3*Math.cos(n*Math.PI/4),3,3*Math.sin(n*Math.PI/4)];a(r(s),r(s+1),[0,3.95,0]),e.bar(r(s),[0,3.91,0],.033,Pt,4)}t==="umbrella"&&e.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,Pt);return}const o=t==="hip"?1.35:3.14;for(const s of[-1,1])e.sheet([[[-3.14,3,3.14*s],[3.14,3,3.14*s]],[[-o,4,0],[o,4,0]]],.07,t==="pavilion"?{s:4,m:Y}:vn);for(const s of[-1,1]){t==="hip"&&a([s*3.14,3,-3.14],[s*3.14,3,3.14],[s*o,4,0]),e.beam([s*2.9,2.95,-3],[s*2.9,2.95,3],.12,.14,Pt);for(const r of[-1,1])e.beam([s*2.9,3,r*2.9],[s*o,3.94,0],.09,.12,Pt)}}function E5(e,t){for(let a=0;a<t;a++){const o=(t/2-a-.5)*.76,s=.45+a*.285;e.box(5.96,.085,.29,0,s,o,D5),e.box(5.96,.065,.39,0,s-.27,o+.23,lt)}for(const a of[-2.6,0,2.6])e.beam([a,.08,t*.38],[a,t*.285+.08,-t*.38],.095,.13,Pt),e.box(.11,t*.285,.11,a,t*.1425,-t*.38+.2,Pt),e.box(.08,1.05,.08,a,t*.285+.63,-t*.38,lt);for(const a of[.72,1.14])e.box(6,.055,.055,0,t*.285+a,-t*.38,lt)}function B5(e,t){const a=[],o=t?10:7;for(let s=0;s<=14;s++){const r=s/14,n=.38+4.1*(1-r*r*(3-2*r)),i=1.35*Math.sin(r*Math.PI*2),l=10*r,c=1.35*Math.PI*2*Math.cos(r*Math.PI*2),f=Math.hypot(c,10);a.push(Array.from({length:o+1},(d,h)=>{const u=t?h/o*Math.PI*2:(h/o-.5)*Math.PI*1.05,p=.66*Math.sin(u);return[i+p*10/f,n+.66*(1-Math.cos(u)),l-p*c/f]})),[0,4,8,12].includes(s)&&e.post(i,-.16,l,n+.14,.095,lt,6)}e.sheet(a,.055,C5)}function k5(e){for(const[t,a,o,s,r,n]of[[-.11,-.08,.39,.61,0,"#647b3f"],[.22,-.04,.31,.45,2,"#70884c"],[.02,.23,.29,.36,4,"#859551"]]){const i=[],l=[],c=[],f=(u,p,v,g)=>{i.push(u,p,v),c.push(g)};for(let u=0;u<6;u++){const p=u*Math.PI/3+r,v=Math.cos(p),g=Math.sin(p),x=o*(.88+.12*Math.cos(5*p+r)),m=s*(.62+.17*Math.sin(p*2+r));f(t+v*x,-.035,a+g*x,.32),f(t+v*x*.85,m,a+g*x*.85,.77+.14*v);const b=u*2,y=(b+2)%12;l.push(b,b+1,y,y,b+1,y+1,b+1,12,y+1)}f(t+.045,s,a-.035,1.15);for(let u=0;u<4;u++){const p=u*Math.PI/2+r,v=Math.cos(p),g=Math.sin(p),x=o*.51,m=s*(.34+.08*g),b=c.length;f(t+v*x+.066*g,m,a+g*x-.066*v,.73),f(t+v*x-.066*g,m,a+g*x+.066*v,.84),f(t+v*o,s*(.89+.14*v),a+g*o,1.38),l.push(b,b+2,b+1)}const d=new Le;d.setAttribute("position",new Be(i,3)),d.setIndex(l),e.add(d,n);const h=d.attributes.color.array;for(let u=0;u<h.length;u++)h[u]*=c[Math.floor(u/3)]}}function R5({make:e}){const t={},a=(o,s,r=340)=>{const n=new Ot;s(n),t[o]=e(n.build(),r,!0)};for(const o of A5)a("shade."+o,s=>T5(s,o),460);a("shade.post",o=>o.post(0,0,0,1,.095,Pt,8)),a("shade.timberPost",o=>o.box(.18,1,.18,0,.5,0,pn));for(const o of[3,5,10,15])a("grandstand.rows"+o,s=>E5(s,o),530);a("grandstand.access",o=>{o.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,lt);for(let s=0;s<5;s++)o.box(2,.18,.35,0,.43+s*.19,-1.02-s*.34,lt);for(const s of[-1,1]){for(const[r,n]of[[.02,2.45],[.35,-.8],[1.24,-2.46]])o.post(.88*s,r,n,.84,.033,lt,5);o.bar([.88*s,.86,2.45],[.88*s,1.19,-.8],.036,lt,6),o.bar([.88*s,1.19,-.8],[.88*s,2.08,-2.46],.036,lt,6)}}),a("street.noticeboard",o=>{for(const s of[-1,1])o.box(.13,2.15,.13,s*.85,.89,0,pn);o.box(1.8,1.12,.13,0,1.32,0,pn),o.box(1.58,.9,.025,0,1.32,.078,"#64573e");for(const[s,r,n,i]of[[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]])o.box(n,i,.014,s,r,.102,"#d8cfb2");o.box(2.04,.12,.44,0,1.94,0,Pt)}),a("grandstand.pressBox",o=>{o.box(5.1,2.15,2.1,0,1.08,0,R0),o.box(4.75,.85,.04,0,1.28,1.065,Pt),o.box(5.45,.14,2.5,0,2.22,0,lt)}),a("street.flexPost",o=>{o.post(0,-.03,0,.1,.13,Pt),o.post(0,.06,0,.79,.05,{s:1,m:W}),o.post(0,.63,0,.12,.052,"#b9bfbc")},150),a("street.separator",o=>o.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,R0),180),a("street.chevron",o=>{o.post(0,-.2,0,1.65,.044,lt,6),o.box(.67,.75,.04,0,1.45,0,"#e3b325"),o.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,"#28292b")},250),a("street.treegrate",o=>{const s={c:"#2f2d2a",m:Y};o.box(1.34,.012,1.34,0,.006,0,"#3a3029");for(const r of[-1,1])o.box(1.42,.03,.06,0,.015,r*.68,s),o.box(.06,.03,1.42,r*.68,.015,0,s);for(let r=-4;r<=4;r++)Math.abs(r)>1&&o.box(1.3,.022,.035,0,.011,r*.14,s);for(const r of[-1,1])o.box(.42,.022,.035,r*.44,.011,-.14,s),o.box(.42,.022,.035,r*.44,.011,.14,s),o.box(.42,.022,.035,r*.44,.011,0,s);o.torus(0,.012,0,.24,.025,s,{n:4,m:16})},140),a("street.shrub",k5,200),a("aquatic.block",o=>{o.box(.44,.48,.43,0,.24,0,lt),o.box(.67,.08,.72,0,.53,0,{s:3,m:W},{rx:.1}),o.bar([-.2,.38,.28],[.2,.38,.28],.024,Pt)});for(const o of[!0,!1])a(o?"aquatic.tube":"aquatic.flume",s=>B5(s,o));return a("aquatic.tower",o=>{for(const s of[-.85,.85])for(const r of[-.85,.85])o.post(s,-.22,r,4.72,.075,lt,6);o.box(1.95,.14,1.95,0,4.45,0,Pt);for(const s of[-.92,.92])o.box(.04,1,.04,s,5,-.9,lt),o.box(.04,1,.04,s,5,.9,lt),o.box(.06,.06,1.9,s,5.5,0,lt);for(let s=0;s<14;s++)o.box(.8,.05,.25,0,.28+s*.3,-3.5+s*.19,lt)}),t}const I5=`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;function gn(e,t,a){fa(e,t==="railPanel"?"walk":"thing");const o=t==="bridge",s=o?"varying vec2 vWallEdge;":"";return o&&(e.defaultAttributeValues={aWallEdge:[0,0]}),e.onBeforeCompile=r=>{r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vPlace;varying vec3 vFace;`+s+(o?"attribute vec2 aWallEdge;":"")).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;`+(o?"vWallEdge=aWallEdge*.01;":"")),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
${I5}${s}`).replace("#include <color_fragment>",`#include <color_fragment>
{${a}}`)},e.customProgramCacheKey=()=>t,e}function P5(){const e=fa(new ha({color:"#6f6a64",roughness:.42,metalness:.6}),"wall");return e.defaultAttributeValues={uv:[0,0]},e.onBeforeCompile=t=>{t.vertexShader=`varying vec2 vGroove;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vGroove=uv;`),t.fragmentShader=`varying vec2 vGroove;
`+t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float blur=clamp(.5*fwidth(vGroove.x),.015,.5);
      if(vGroove.y>.5) {
        float head=1.-smoothstep(.18-blur,.18+blur,abs(vGroove.x-.65));
        float seal=mix(.26,.045,smoothstep(.12,.22,vGroove.x));
        diffuseColor.rgb*=mix(seal,1.75,head);
      }`)},e.customProgramCacheKey=()=>"railSteel",e}function z5(){return{bridge:gn(new pt({color:"#b4afa4"}),"bridge",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      float far=smoothstep(60.,220.,length(vViewPosition));
      float grain=bNoise(w*3.1),broad=bNoise(w*.35+3.);
      float run=bNoise(vec2(w.x*1.3,w.y*.12))*step(f.y,.7);
      float shelter=1.-.24*smoothstep(.45,.95,-vFace.y);
      if (vWallEdge.x+vWallEdge.y>.1) {
        // Continuous cap, recessed drip line and damp base. Group pours
        // on the world grid, so a new tile never resets a wall's joints.
        float px=clamp(fwidth(w.x),.008,.35),d=vWallEdge.y;
        vec2 seam=abs(fract(w.x/vec2(3.,12.)+.5)-.5)*vec2(3.,12.);
        vec2 joint=(1.-smoothstep(vec2(.008),vec2(.025+px),seam))*(1.-smoothstep(.025,.2,px));
        float cap=1.-smoothstep(.15,.22,d);
        float lip=1.-smoothstep(.025,.09+px*.4,abs(d-.23));
        float foot=1.-smoothstep(.58,.96,vWallEdge.x);
        shelter*=max(.42,1.+.23*cap-.36*lip-.32*foot-(1.-cap)*dot(joint,vec2(.22,.27)));
      } else grain=.5*(grain+bNoise(w*9.));
      diffuseColor.rgb*=shelter*mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),railSteel:P5(),bridgeSteel:gn(new pt({vertexColors:!0}),"bridgeSteel",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),railPanel:gn(new pt({color:"#aca69a",polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),"railPanel",`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`)}}const zs=(e,t)=>{e=e.index?e.toNonIndexed():e;const a=new ot(t),o=e.attributes.position.count,s=new Float32Array(o*3);for(let r=0;r<o;r++)s.set([a.r,a.g,a.b],r*3);return e.setAttribute("color",new xe(s,3)),e.deleteAttribute("uv"),e},Ls=(e,t,a,o,s=0,r=0,n=0)=>e.applyMatrix4(new Ae().compose(new K(t,a,o),new vl().setFromEuler(new ic(s,r,n)),new K(1,1,1))),Ms=(e,t,a,o,s=0,r=0,n=0,i=0,l=0,c=0)=>Ls(zs(new _n(e,t,a),o),s,r,n,i,l,c),mn=(e,t,a,o=0,s=0,r=0,n=10)=>Ls(zs(new At(e,e,t,n),a),o,s+t/2,r);function L5(e){const t=new _n(2.6,.14,.23),a=[...t.index.array];return a.splice(18,6),t.setIndex(a),Ls(zs(t,"#4f4136"),0,-.035,e)}const I0=e=>[1,-1].flatMap(t=>[Ms(1.22,.23,.025,"#efeee8",0,e,.07,0,0,t*.785),Ms(1.22,.03,.027,"#a6161c",0,e,.071,0,0,t*.785)]);function F5(){const e=o=>fa(Gs(new pt({vertexColors:!0}),o),"thing"),t=(o,s,r=!0)=>{const n=g2(o);return n.computeBoundingSphere(),{geometry:n,material:e(s),range:s,castShadow:r}},a=[-.42,.42].flatMap(o=>[Ls(zs(new At(.21,.21,.03,18),"#111214"),o,2.35,.1,Math.PI/2),Ls(zs(new At(.1,.1,.06,14),"#5a0f12"),o,2.35,.13,Math.PI/2)]);return{"rail.ties":t([0,1,2,3].map(o=>L5((o-1.5)*.56)),230,!1),"rail.crossbuck":t([mn(.045,3.1,"#9ba0a2"),...I0(2.75)],170),"rail.gate":t([mn(.3,.32,"#8f8d87",0,-.05),mn(.075,3.5,"#a9adad"),...I0(3.15),Ms(1.05,.08,.08,"#222427",0,2.35,.02),...a,Ms(.34,.62,.3,"#b9bcbc",.2,1.05,0),Ms(.5,.2,.04,"#efeee8",0,2.78,.07)],320)}}async function Av({scene:e,renderer:t,base:a,quality:o,radius:s,crew:r,begun:n=null}){const i=new Fc({scene:e,renderer:t,radius:s,crew:r});n?.(i)&&await i.awake(),i.together=new V2({renderer:t,scene:e});try{const[l,c,f]=await Promise.all([Tc(t,e,{base:a+"assets/sky/"}),Nc(t,a+"assets/ground/"),nd({renderer:t,quality:o,base:a+"assets/vegetation/"})]);return{world:i,sky:l,textures:c,prototypes:f}}catch(l){i.writer?.terminate();for(const c of[...i.workers,...i.distance,...i.scouts,i.net])c.terminate();throw l}}function Mv(e,t){const a={...z5(),water:ci(e,{mirror:t}),...mh(e,{mirror:t}),...uu({uniforms:{uNight:he.uNight}}),...Ed({uniforms:{uTime:e,uNight:he.uNight}})},o=Nh(),s=ui(),r={...o.kinds,...Du(a),..._u(s),...n5(s),...h5(s),...x5(s),...y5(s),...R5(s),...F5(),...gh(e)};return{materials:a,props:o,kinds:r}}function Sv(e,t,a){S2(e,[...new Set([...Object.entries(t).filter(([o])=>!/^bldgProp/.test(o)).map(([,o])=>o),...Oc.map(o=>a.get(o,null)),a.paint,a.wear])].filter(o=>o?.isMaterial).map(o=>({material:o,rgba:o===a.wear})))}const P0=typeof location>"u"?null:new URLSearchParams(location.search).get("sky"),Dv=(e,t=Rc())=>{const a=Ec(e.centerLat,e.centerLon,t);return Bc[P0]?{...a,name:P0}:a};function Cv({scene:e,sky:t,sun:a,view:o,plants:s}){s.measureSky=function(){this.environment=e.environment,this.intensity=e.environmentIntensity,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>t.probe.sh.getIrradianceAt(new K(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(t.probe.intensity))};const r=s.prototypes.uniforms.uMinAmbient.value.clone();return(n,i)=>{t.setHour(n,i?.centerLat??40),a.set(t.light.direction,t.light.colour,t.light.intensity),o.light(t),s.setSun(t.light.direction),s.prototypes.uniforms.uMinAmbient.value.copy(r).multiplyScalar(1-t.night*.82),s.measureSky()}}const z0={low:[[34,1024],[130,1024],[420,1024]],balanced:[[38,2048],[150,2048],[520,2048]],high:[[42,4096],[170,4096],[640,4096]]},L0=.005,N5=[1,1,3],O5=64;function Tv(e,t,a="balanced",o=[1,.95,.86],s=3.4,{rests:r=!1}={}){const n=z0[a]??z0.balanced;t=t.clone();const i=new K,l=new K,c=()=>{i.crossVectors(Math.abs(t.y)>.99?new K(0,0,1):new K(0,1,0),t).normalize(),l.crossVectors(t,i).normalize()};c();const f=n.map(([g,x],m)=>{const b=new lc(new ot(...o),m===0?s:1e-6);b.castShadow=!0,b.shadow.mapSize.set(x,x);const y=b.shadow.camera;return y.left=y.bottom=-g,y.right=y.top=g,y.near=1,y.far=Math.min(g*2+900,g*3+450),b.shadow.bias=-4e-5-12e-5*m,b.shadow.normalBias=g*2/x*1.35,b.shadow.autoUpdate=!1,b.shadow.needsUpdate=!0,e.add(b,b.target),{light:b,half:g,size:x,texel:g*2/x,x:NaN,y:NaN,w:NaN,again:0,behind:y.far-g-450,far:y.far,drawn:-1e9,stale:[],owed:!1}});o2(f,i,l,t);const d=new K,h={right:i,top:l,direction:t};let u=0,p=!1;const v=(g,x,m,b)=>{Object.assign(g,{x,y:m,w:b,drawn:u,owed:!1}),g.stale.length=0,g.light.target.position.set(0,0,0).addScaledVector(i,x).addScaledVector(l,m).addScaledVector(t,b),g.light.position.copy(g.light.target.position).addScaledVector(t,g.half+450),g.light.target.updateMatrixWorld(),g.light.updateMatrixWorld(),g.light.shadow.needsUpdate=!0};return{cascades:f,direction:t,set(g,x,m){const b=!t.equals(g);t.copy(g),b&&c();for(const[y,M]of f.entries())M.light.color.copy(x),y===0&&(M.light.intensity=m),(b||p&&m>=L0)&&(M.x=M.y=M.w=NaN);p=r&&m<L0,b&&s2()},update(g,x,...m){if(u++,p&&f.every(w=>w.light.shadow.map))return;const b=m.reduce(a1,!1),y=b===!0,M=b||null;let D=!1;f.forEach((w,S)=>{d.copy(g).addScaledVector(x,w.half*(S===0?.45:.4));const C=w.texel*(S===0?1:S===1?w.size/32:32),A=d.dot(i),T=d.dot(l),B=Math.round(A/C)*C,k=Math.round(T/C)*C,P=Math.round(d.dot(t)/24)*24;S===1&&(w.light.shadow.radius=1+(A-B)/w.half,f[2].light.shadow.radius=1+(T-k)/w.half);const O=B!==w.x||k!==w.y||P!==w.w;if(Math.hypot(B-w.x,k-w.y)<C*1.6||(w.again=3),S===1&&(D=O),S===2&&O&&D&&P===w.w&&!b&&!w.again&&!w.owed&&!w.stale.length&&!w.deferred){w.deferred=!0;return}if(w.deferred=!1,S===0||O||y||w.again){w.again&&w.again--,v(w,B,k,P);return}const R=f.slice(0,S);if(M)for(let L=0;L<M.length;L+=4){const N=M.slice(L,L+4);Id(w,N,h)&&(R.some(te=>_i(te,N,h,w.texel))?w.stale.push(N):w.owed=!0)}!w.owed&&w.stale.some(L=>!R.some(N=>_i(N,L,h,w.texel)))&&(w.owed=!0),(w.owed&&u-w.drawn>=N5[S]||w.stale.length>O5)&&v(w,B,k,P)})},dispose(){for(const{light:g}of f)e.remove(g,g.target),g.dispose()}}}function U5(e,t,a){let o=!1;for(let s=0,r=a.length-1;s<a.length;r=s++){const n=a[s],i=a[r];n[1]>t!=i[1]>t&&e<(i[0]-n[0])*(t-n[1])/(i[1]-n[1])+n[0]&&(o=!o)}return o}function H5(e){let t=null;for(let a=0;a<e.length;a++){const o=e[a],s=e[(a+1)%e.length],r=Math.hypot(s[0]-o[0],s[1]-o[1]);if(r<.4)continue;const n=(s[0]-o[0])/r,i=(s[1]-o[1])/r;let l=1/0,c=-1/0,f=1/0,d=-1/0;for(const[u,p]of e){const v=u*n+p*i,g=-u*i+p*n;l=Math.min(l,v),c=Math.max(c,v),f=Math.min(f,g),d=Math.max(d,g)}const h=(c-l)*(d-f);if(!t||h<t.area-1e-6){const u=(l+c)/2,p=(f+d)/2;t={area:h,angle:Math.atan2(i,n),cx:u*n-p*i,cz:u*i+p*n,w:c-l,d:d-f}}}if(!t){const[a,o]=e[0];t={area:0,angle:0,cx:a,cz:o,w:0,d:0}}return t.d>t.w&&(t.angle+=Math.PI/2,[t.w,t.d]=[t.d,t.w]),t}function G5(e,t,a){const o=Math.cos(a),s=Math.sin(a);return{cx:e,cz:t,c:o,s,angle:a,world:(r,n)=>[e+r*o-n*s,t+r*s+n*o],local:(r,n)=>[(r-e)*o+(n-t)*s,-(r-e)*s+(n-t)*o],dir:(r,n)=>[r*o-n*s,r*s+n*o],localDir:(r,n)=>[r*o+n*s,-r*s+n*o]}}const xn=1.5;function W5({data:e,size:t,bounds:a},o,s){const r=(a[2]-a[0])/t,n=(o-a[0])/r,i=(s-a[1])/r,l=Math.max(0,Math.min(t-1,Math.floor(n))),c=Math.max(0,Math.min(t-1,Math.floor(i))),f=t*t*4,d=(c*t+l)*4;if(e.length<f*4)return{bed:-xn,trunk:null,edge:4};const h=g=>{const x=Math.max(0,Math.min(t-2,Math.floor(n-.5))),m=Math.max(0,Math.min(t-2,Math.floor(i-.5))),b=Math.max(0,Math.min(1,n-.5-x)),y=Math.max(0,Math.min(1,i-.5-m)),M=(D,w)=>e[g+(w*t+D)*4];return(M(x,m)*(1-b)+M(x+1,m)*b)*(1-y)+(M(x,m+1)*(1-b)+M(x+1,m+1)*b)*y},u=f*3+d,p=e[u+2];let v=null;if(p%51){const g=a[0]+(l+.5)*r+(e[u]-128)/32,x=a[1]+(c+.5)*r+(e[u+1]-128)/32;v={d:Math.hypot(o-g,s-x),r:((p-1)%51+1)/20,kind:Math.floor((p-1)/51)+1}}return{bed:h(f*3+3)/255*2*xn-xn,trunk:v,edge:(h(f*2+2)-128)/32}}const ls=(e,t,a)=>({key:e,label:t,type:"choice",choices:a.map(o=>({label:o,value:o})),default:a[0],set:"seeded"});ls("paint","Paint",["green","red","blue","cream"]);ls("film","Wrapping film",["white","green","black"]);ls("finish","Finish",["galvanized","weathered","painted"]);ls("face","Sign face",["holding","location"]);ls("phase","Rotor position",["broadside","diagonal","end-on"]);ls("fabric","Fabric",["blue","sage","red","sand"]);const Q5=`
    if (B.w>.02) {
      float rowContrast=0.;
      if (coverMarks>0.) {
        vec2 texel=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 cell=ivec2(clamp(floor(texel),vec2(0.),vec2(coverMarks-1.)));
        vec3 row=floor(texelFetch(cover,ivec3(cell,3),0).rgb*255.+.5);
        if (row.b==0. && row.g>0.) {
          float angle=row.r*.01745329252;
          vec2 normalRow=vec2(cos(angle),-sin(angle))*(100./row.g);
          float across=dot(w,normalRow);
          float widthRow=abs(dot(gDx,normalRow))+abs(dot(gDy,normalRow));
          rowContrast=cos(6.2831853*across)*(1.-smoothstep(.17,.65,widthRow));
        }
      }
      // Fields keep their own year (render/season-climate.js cropYear): green, tan as they ripen, then stubble and litter over the soil, thin
      // or ploughed in on some land and thick on other, and bare earth about sowing. The change from land to land is slow, for the far
      // country, which knows no parcels, to agree with the near.
      vec3 cStraw=vec3(.268,.234,.158)*mix(.84,1.12,patchy)*mix(.94,1.06,broad);
      cCrop=mix(cCrop,cStraw*vec3(.92,.9,.86),uCrop.y)*(1.+.19*rowContrast);
      float gKept=mix(.6,.98,smoothstep(.3,.56,gNoise(w*.0043+3.)))*uCrop.z;
      // Close by the litter is pale husks and stalks lying across dark ground.
      float gHusk=max(length(gDx),length(gDy));
      if (gHusk<.07 && gKept>0.) cStraw*=1.+(smoothstep(.42,.74,gNoise(w*vec2(9.,13.)+gNoise(w*3.)*2.))*1.15-.42)*(1.-smoothstep(.02,.07,gHusk));
      // Worked soil is greyer than the clods and cut banks the palette's earth is of.
      vec3 cBare=mix(mix(dot(pal[4],vec3(.3,.6,.1))*vec3(1.05,1.,.84),pal[4],.35)*mix(.87,1.07,macro),cStraw*(1.+.34*rowContrast),gKept);
      cCrop=mix(cBare,cCrop,.13*(1.-max(uCrop.y,uCrop.z))+(.87+.13*max(uCrop.y,uCrop.z))*uCrop.x);
    }`,bs={uIncident:{value:0},uSignal:{value:new ye},uSignalColor:{value:new ot},uBlaze:{value:new ye},uFlare:{value:new ye}};function Ev(){bs.uIncident.value=0;for(const e of[bs.uSignal,bs.uBlaze,bs.uFlare])e.value.set(0,0,0,0)}const V5=`
uniform float uIncident;
uniform vec4 uSignal,uBlaze,uFlare;
uniform vec3 uSignalColor;

// An elongated reflection along the projected view ray, broken by the
// street normal. Reject a light below this deck or on the far side of a hill.
float streetLight(vec4 source,vec3 eye,vec3 surface,float grit) {
  vec3 path=source.xyz-surface;
  float range2=dot(path,path);
  if(source.w<.001 || range2>1156. || path.y<-.8 || path.y>9.) return 0.;
  vec2 bearing=normalize(eye.xz+vec2(.00001));
  float beyond=-dot(path.xz,bearing);
  float offset=dot(path.xz,vec2(bearing.y,-bearing.x));
  float spread=.21+.068*max(0.,beyond);
  float across=(offset+.34*spread*grit)/spread;
  float lobe=1./(1.+across*across);
  float grazing=smoothstep(-.4,1.8,beyond)*(1.-smoothstep(13.,32.,beyond));
  float falloff=1./(1.+.17*range2);
  return source.w*(.19*falloff+grazing*lobe*lobe*(.48+.39*grit)/(.85+.012*range2));
}
`,q5=`
if (uIncident>.001 && length(vViewPosition)<90.) {
  vec3 sight=normalize(cameraPosition-vGround);
  vec2 uvLocal=vGround.xz*uAnchor.xy+uAnchor.zw;
  float distFade=1.-smoothstep(46.,90.,length(vViewPosition));
  float grainFade=1.-smoothstep(.035,.26,max(length(gDx),length(gDy)));
  float ridges=(gNoise(uvLocal*vec2(9.,23.))-.5)*2.*grainFade;
  float erosion=gFbm(uvLocal*.88)+.14*gNoise(uvLocal*4.7)+.04*ridges;
  float pool=smoothstep(.56,.69,erosion);
  float wet=uIncident*distFade;
  #if NUM_RECT_AREA_LIGHTS > 6
    wet*=1.-snowShelter(vGround);
  #endif
  #ifdef SEASON_LIVE
    wet*=1.-smoothstep(.01,.18,snowOpen(vGround));
  #endif
  float gloss=wet*(.16+.84*pool);
  float graze=pow(1.-clamp(sight.y,0.,1.),3.);
  vec3 reflected=mix(vec3(.105,.132,.169),vec3(.33,.203,.151),.5+.5*sight.x);
  #if NUM_RECT_AREA_LIGHTS > 6
    float heading=rectAreaLights[3].color.z;
    float lobe=.5-.5*dot(normalize(sight.xz+.0001),vec2(cos(heading),sin(heading)));
    reflected=mix(rectAreaLights[0].color,rectAreaLights[1].color,lobe*lobe);
    if (pool>.05 && localBox.w>0. && length(vViewPosition)<58.) {
      vec3 ray=vec3(-sight.x,sight.y,-sight.z);
      vec2 hit=localBlock(vGround,normalize(ray+.022*ridges));
      reflected*=mix(vec3(1.),localTint(hit),1.-smoothstep(36.,58.,length(vViewPosition)));
    }
  #endif
  float visibleFilm=1.-min(1.,roadFilm);
  outgoingLight*=1.-visibleFilm*(.24*wet+.22*gloss);
  outgoingLight=mix(outgoingLight,reflected,gloss*(.06+.5*graze)*visibleFilm);
  vec3 streak=uSignalColor*streetLight(uSignal,sight,vGround,ridges);
  streak+=vec3(2.9,.48,.053)*streetLight(uBlaze,sight,vGround,ridges);
  streak+=vec3(.095,1.38,.76)*streetLight(uFlare,sight,vGround,ridges);
  outgoingLight+=streak*gloss*(.44+.56*graze);
}
`,F0=`
varying vec2 vLane;varying vec4 vSheet;varying vec2 vPlace;varying float vRange;`,Y5=`
uniform vec4 uAnchor;uniform float uWet,uSnow;
float lHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lHash(i),lHash(i+vec2(1,0)),f.x),mix(lHash(i+vec2(0,1)),lHash(i+vec2(1,1)),f.x),f.y);}
/** The share of a pixel of size px that a line of this width covers, d from its middle. */
float laid(float d,float width,float px){return clamp((.5*(width+px)-abs(d))/px,0.,min(1.,width/px));}
float darkness(){
  float busy=vSheet.r,age=vSheet.g,side=vSheet.a*16.;
  int what=int(vSheet.b*255.+.5);
  bool slab=(what&2)!=0;
  float lane=float(what>>3);
  // Where a lane ends at a crossing its marks pale out over the last metres, as its traffic does.
  float whole=(what&4)!=0?1.:smoothstep(0.,.05,busy);
  vec2 n=vPlace*uAnchor.xy+uAnchor.zw;
  float px=max(.002,fwidth(vLane.x)),pz=max(.002,fwidth(vLane.y)),fine=max(px,pz);
  float u=vLane.x,v=vLane.y,keep=1.;
  // Oil, soot and rubber dust drop between the wheels; the wheels scour and polish their own two paths.
  float slow=lNoise(vec2(v*.045,3.)),swing=(lNoise(vec2(v*.021,9.))-.5)*.3;
  float oil=exp(-pow((u+swing*.5)/.46,2.)),paths=exp(-pow((abs(u)-.92)/.34,2.));
  float blot=fine<.25?mix(lNoise(n*1.7),.5,smoothstep(.08,.25,fine)):.5;
  keep*=1.-busy*(.30*oil*(.55+.9*slow)*(.75+.5*blot)+.07*(1.-paths));
  // Long, faint streaks the way everything rolls.
  keep*=1.-(.08*lNoise(vec2(u*2.6+lane*9.,v*.12))*(1.-smoothstep(.15,.4,px))+.055*lNoise(vec2(u*7.3+lane*9.,v*.31))*(1.-smoothstep(.05,.14,px)));
  float old=smoothstep(.22,.62,age),worn=smoothstep(.45,.85,age);
  if (slab) {
    // Sawn joints fifteen feet apart, filled and stained; one slab in ten has cracked across.
    float id=floor(v/4.57),at=abs(fract(v/4.57)-.5)*4.57-2.285;
    keep*=1.-.62*laid(at,.012,pz)-.16*laid(at,.11,pz);
    keep*=1.-.05*lHash(vec2(id,2.));
    if (lHash(vec2(id,17.))>.9) keep*=1.-.5*laid(fract(v/4.57)*4.57-2.2-(lNoise(n*1.3)-.5)*.7,.01,pz);
    if ((what&1)!=0) keep*=1.-.55*laid(u-side,.012,px)-.12*laid(u-side,.09,px);
  } else if (old>0. && vRange<190.) {
    float ragged=lNoise(n*1.9)-.5,rough=fine<.09?(lNoise(n*9.)-.5)*(1.-smoothstep(.03,.09,fine)):0.;
    // One lane in five of an old road has been laid anew, or worn faster, from one cut across to the next.
    float strip=v/160.+.37*lane,piece=floor(strip);
    if (lHash(vec2(piece,41.+lane))<.22*worn) keep*=1.-(.07+.13*lHash(vec2(piece,43.+lane)))*clamp((.5-abs(strip-piece-.5))*160./pz,0.,1.);
    // The joint between two passes of the paver, a hand beside the painted line; along some stretches it has been sealed.
    if ((what&1)!=0) {
      float at=u-side+.17+.05*ragged+.014*rough,tar=smoothstep(.52,.6,lNoise(vec2(v*.031,51.))),gap=smoothstep(.3,.42,lNoise(vec2(v*.17,33.)));
      keep*=1.-old*(gap*.5*laid(at,.012,px)*(1.-tar)+tar*.56*laid(at,.055+.03*rough,px));
    }
    // Cracks straight across, where the cold has pulled the mat apart: one every fifteen metres or so of an old road, none in a new one.
    float cell=v/13.,id=floor(cell),pick=lHash(vec2(id,5.));
    if (pick<.25+.6*worn) {
      float at=(cell-id)*13.-2.5-8.*lHash(vec2(id,8.))-(lNoise(n*.45+id*3.1)-.5)*1.1-.2*ragged-.035*rough;
      float tar=step(.42,lHash(vec2(id,12.)));
      keep*=1.-old*mix(.5*laid(at,.011,pz),.58*laid(at,.05+.045*rough,pz),tar);
    }
    // Wandering cracks along the wheel paths.
    float run=lNoise(vec2(v*.023,71.+lane*3.));
    if (run>.56) {
      float at=u-.95*sign(lHash(vec2(floor(v/90.),4.+lane))-.5)-(lNoise(vec2(v*.21,14.))-.5)*.8-.10*ragged-.03*rough;
      keep*=1.-worn*smoothstep(.56,.62,run)*.55*laid(at,.045+.04*rough,px);
    }
    // A square cut out and filled again.
    float plot=v/41.+.31*lane,q=floor(plot)+lane*57.;
    if (lHash(vec2(q,23.))<.10+.22*worn) {
      vec2 size=vec2(.75+1.1*lHash(vec2(q,24.)),1.2+5.*pow(lHash(vec2(q,25.)),2.)),at=vec2(u-(lHash(vec2(q,26.))-.5)*1.6,fract(plot)*41.-10.-20.*lHash(vec2(q,27.)));
      vec2 d=abs(at)-size,cover=clamp(.5-d/vec2(px,pz),0.,1.);
      float in_=cover.x*cover.y,rim=max(laid(d.x,.04,px)*step(d.y,0.),laid(d.y,.04,pz)*step(d.x,0.));
      keep*=1.-old*(in_*(.10+.16*lHash(vec2(q,28.)))+.4*rim);
    }
  }
  float seen=(1.-smoothstep(150.,260.,vRange))*(1.-.4*uWet)*(1.-smoothstep(.02,.3,uSnow));
  return (1.-mix(1.,clamp(keep,0.,1.),whole))*seen;
}`;function j5(){const e=new Qr({vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:Zn,blendEquation:dc,blendSrc:fc,blendDst:cc});return e.onBeforeCompile=t=>{Object.assign(t.uniforms,{uAnchor:$o,uWet:he.uWet,uSnow:he.uSnow}),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
`+F0).replace("#include <project_vertex>",`#include <project_vertex>
vRange=-mvPosition.z;vLane=uv;
#ifdef USE_COLOR_ALPHA
vSheet=color;
#else
vSheet=vec4(0.);
#endif
vPlace=(modelMatrix*vec4(transformed,1.)).xz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
`+F0+Y5).replace("#include <color_fragment>","diffuseColor=vec4(0.,0.,0.,darkness());")},e.customProgramCacheKey=()=>"ground:lane-sheet",e.name="ground.wear",e.lies={over:null},e}const Ut={default:{lush:[.12,.135,.082],parched:[.244,.214,.134],rough:[.102,.108,.066],forest:[.09,.071,.042],soil:[.128,.104,.075],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.098,.118,.06],bed:[.098,.062,.04]},desert:{lush:[.128,.141,.086],parched:[.245,.201,.13],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.109,.123,.07],bed:[.33,.235,.165]},southeast:{lush:[.116,.135,.078],parched:[.216,.199,.114],rough:[.097,.109,.063],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.098,.118,.059],bed:[.135,.07,.036]},florida:{lush:[.123,.141,.082],parched:[.235,.219,.138],rough:[.107,.119,.072],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.101,.122,.064],bed:[.13,.078,.045]},california:{lush:[.124,.138,.083],parched:[.259,.215,.13],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.1,.118,.063],bed:[.115,.074,.047]},northwest:{lush:[.105,.127,.074],parched:[.197,.184,.106],rough:[.085,.103,.059],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.093,.114,.059],bed:[.07,.044,.03]},mountain:{lush:[.122,.135,.085],parched:[.238,.209,.137],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.1,.118,.063],bed:[.125,.085,.055]}};Ut.south={...Ut.southeast,forest:[.112,.08,.048],soil:[.15,.117,.081]};Ut.silt={...Ut.southeast,forest:[.118,.086,.053],soil:[.168,.136,.098]};Ut.highdesert=Ut.desert;Ut.hawaii=Ut.florida;Ut.plains=Ut.mountain;const K5=e=>Ut[e]??Ut.default,N0=["lush","parched","rough","forest","soil","gravel","sand","crop","bed"],X5=`
varying vec3 vGround;
${bl}
uniform float dropTime;
uniform vec4 uAnchor;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform float roadFilm,roadRain;
uniform vec3 uRest,uCrop;uniform vec4 uWild; // the season's grass and fields (environment.js)
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
vec2 gDx,gDy;float gNear;
float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
vec4 coverAt(vec2 w,float layer){return texture(cover,vec3((w-coverBox.xy)*coverBox.zw,layer));}
// Two rotated scales of a layer, mixed by slow noise, hide the repeat. Gradients
// are explicit so a layer can be skipped where it does not show.
vec3 detail(vec2 w,float scale,float layer){
  float k=smoothstep(.36,.64,gNoise(w*.23+layer*9.));
  vec3 a=vec3(0.),b=vec3(0.);
  if (k<.99) a=textureGrad(detailColor,vec3(w/scale,layer),gDx/scale,gDy/scale).rgb;
  if (k>.01) {
    mat2 m=mat2(.809,-.588,.588,.809);
    b=textureGrad(detailColor,vec3(m*w/(scale*1.63)+.37,layer),m*gDx/(scale*1.63),m*gDy/(scale*1.63)).rgb;
  }
  vec3 c=mix(a,b,k);
  c*=c*4.;
  return mix(vec3(dot(c,vec3(.3,.59,.11))),c,.4);
}
/** The stones of the asphalt scan: its brightness over that of the half hand round them. Two turned scales, picked by slow noise, hide the repeat. */
float stones(vec2 w){
  const vec3 Y=vec3(.3,.59,.11);
  float k=smoothstep(.4,.6,gNoise(w*.23+45.)),o=0.;
  if (k<.99) {vec3 a=textureGrad(detailColor,vec3(w/1.9,5.),gDx/1.9,gDy/1.9).rgb,b=textureLod(detailColor,vec3(w/1.9,5.),5.).rgb;o+=(1.-k)*dot(a*a,Y)/dot(b*b,Y);}
  if (k>.01) {vec2 r=mat2(.809,-.588,.588,.809)*w/1.61+.37;vec3 a=textureGrad(detailColor,vec3(r,5.),gDx/1.61,gDy/1.61).rgb,b=textureLod(detailColor,vec3(r,5.),5.).rgb;o+=k*dot(a*a,Y)/dot(b*b,Y);}
  return o;
}
/** Single pale stones and dark pits, a few to the hand. They stand up from the mat, so seen aslant they stay as tall as they are wide;
 *  one thinner than a pixel pales instead of flickering, and near the eye, where the scan has its own, they step back. */
float grit(vec2 w){
  float a=length(gDx),b=length(gDy),thin=max(1e-5,min(a,b)),wide=max(a,b),fade=(1.-smoothstep(.0035,.011,thin))*(.3+.7*smoothstep(.0008,.004,thin));
  if (fade<=0.) return 0.;
  vec2 along=(b>a?gDy:gDx)/max(1e-5,wide),q=w*38.,c=floor(q);
  float h=gHash(c),r=.08+.15*pow(fract(h*173.3),2.),shown=max(r,thin*38.);
  vec2 d=q-c-.32-.36*vec2(fract(h*17.31),fract(h*71.7)),e=abs(q-c-.5);
  d.x*=.7+.8*fract(h*37.9);
  float at=length(vec2(dot(d,vec2(-along.y,along.x)),dot(d,along)/min(2.2,wide/thin)))/shown;
  return fade*r*r/(shown*shown)*clamp(1.25-at,0.,1.)*(1.-smoothstep(.4,.5,max(e.x,e.y)))*(fract(h*311.7)*1.7-1.05);
}
vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}
`,O0=`
      float px=max(length(gDx),length(gDy)),fade=1.-smoothstep(44.,112.,range);
      float wear=gNoise(n*.29+11.);
      near=flatColor*(1.+.05*(wear-.5)+.08*(gNoise(n*1.7+4.)-.5)*(1.-smoothstep(.2,.6,px)));
      float stony=1.-smoothstep(.03,.1,px);
      if (stony>0.) near*=(1.+(stones(n)-1.)*stony*(.9+.7*age))*(1.+.05*(gNoise(n*4.3)-.5)*stony)*(1.+(.42+.36*age)*grit(n));
      // Paler and more open along the edge, where no wheel runs and the binder goes first.
      float rim=step(0.,seasonEdge)*(1.-smoothstep(.06,.62,seasonEdge+.5*(gNoise(n*.9+4.)-.5)));
      near*=1.+rim*fade*.16*(.4+.6*age);`,U0={ground:{range:[70,240],body:`
    // Break class outlines with blade-scale noise so kits interlock instead of blurring.
    vec2 j=w;
    if (f<1.) j+=(vec2(gNoise(w*1.7),gNoise(w*1.7+31.))-.5)*1.1*(1.-f);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.),C=coverAt(w,2.);
    float macro=gFbm(w*.06),patchy=gNoise(w*.31+5.)*.66+gNoise(w*.71+12.)*.34,broad=gNoise(w*.017+17.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    // Dry patches: the read condition shifted by noise at three scales, so their edges wander like real ones.
    float wet=clamp(C.r*1.1-.03+(patchy-.5)*.3+(macro-.5)*.2,0.,1.);
    vec3 turf=mix(pal[1],mix(mix(pal[1],pal[0],.62)*vec3(1.04,1.,.9),pal[0],smoothstep(.42,.8,wet)),smoothstep(.12,.5,wet));
    float gRest=0.;
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // At rest: lawns dull to olive and straw as growth stops, the thin and dry patches first and furthest, and green again in spring
    // (grass.js does the same to the blades). What is fed and watered keeps some green under the straw.
    float gRich=clamp(wet*1.15-.2+(patchy-.5)*.7,0.,1.);
    gRest=seasonDormant()>0.?smoothstep(0.,.3+.27*gRich,seasonDormant())*(1.-.25*gRich):0.;
    turf=mix(turf,uRest*mix(.84,1.14,patchy),gRest);
    #endif
    // Dormant turf: straw with living tufts through it, down to the grain of the tufts where that can be seen.
    vec3 dryTurf=mix(pal[1],turf,.5);
    if (A.y>.02) {
      float fine=1.-smoothstep(45.,130.,range),tuft=gNoise(w*.23+4.)*.55+mix(.5,gNoise(w*1.15+8.)*.6+gNoise(w*3.3)*.4,fine)*.45;
      dryTurf=mix(pal[1]*vec3(.94,.95,.97),turf,.24+.52*smoothstep(.3,.72,tuft));
    }
    // Finer grain only where something uses it.
    float clump=.5,strawy=0.;
    if (A.z+A.w>.02 || coverMarks>0. && range<150.) {
      clump=gNoise(w*.8+2.)*.64+gNoise(w*1.9+9.)*.36;
      clump=mix(.5,clump,max(1.-smoothstep(105.,150.,range),smoothstep(.02,.08,A.z+A.w)));
    }
    if (A.z>.02) strawy=smoothstep(.45,.75,gNoise(w*.19+9.)*.62+gNoise(w*.44+3.)*.38);
    // Keep visible variation across mown yards even after individual
    // blades have faded into the ground. Dry and shaded patches differ.
    vec3 cLawn=turf*mix(.81,1.17,macro)*mix(.92,1.07,broad)*mix(.89,1.07,patchy);
    vec3 cDry=dryTurf*mix(.78,1.15,macro)*mix(.87,1.1,patchy);
    cLawn*=mix(mix(vec3(.89,.99,.94),vec3(.68,.96,.83),smoothstep(.22,.68,wet)),vec3(.93),gRest);
    cDry*=vec3(.93,.98,.92);
    vec3 cRough=mix(mix(pal[2],pal[0],wet*.3),pal[1]*.8,strawy*.42*(1.15-wet))*mix(.72,1.2,clump)*mix(.92,1.08,broad);
    // Tall grass stands dead and tan from autumn until the new growth has hidden it.
    vec3 gTall=pal[2];
    if (uWild.a>0.) {
      cRough=mix(cRough,uWild.rgb*mix(.66,1.22,clump)*mix(.9,1.1,broad)*mix(vec3(.97,1.03,1.),vec3(1.05,.95,.92),strawy),uWild.a*mix(.96,.74,wet*(1.-strawy)));
      gTall=mix(gTall,uWild.rgb*.72,uWild.a*.8);
    }
    vec3 cForest=mix(mix(pal[3],gTall,.22)*1.2,gTall*.86,.12+.62*smoothstep(.4,.72,clump))*mix(.82,1.16,patchy);
    vec3 cSoil=pal[4]*mix(.82,1.14,patchy),cGravel=pal[5]*mix(.88,1.1,patchy)*mix(.95,1.05,macro),cSand=pal[6]*mix(.9,1.07,macro),cCrop=pal[7]*mix(.85,1.15,macro)*mix(vec3(1.24,1.12,1.),vec3(.76,.9,.98),wet);
    // Light deposits on earth and worn-through pockets of stone. Reuse
    // the same anchored fields at all distances, including the horizon.
    float deposit=smoothstep(.32,.7,.52*macro+.31*broad+.17*patchy);
    cSoil=mix(cSoil*.91,cGravel,.38*deposit);
    cGravel=mix(cGravel*1.04,pal[4],.34*(1.-deposit));
    ${Q5}
    // Mowing leaves faint stripes; each lawn its own way.
    if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+.083*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.2,.6,wet)*(1.-smoothstep(35.,69.,range))*step(.25,gHash(id+5.));
    }
    // Where the last drawn trees end, a wood is its crowns seen from far off, not its floor.
    if (A.w>.02 && range>1700.) {
      vec3 gCrowns=mix(vec3(.054,.077,.042),pal[2]*.62,.3);
      #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
      // The same season as the drawn crowns before it: turned, then grey-brown wood as the leaves lie.
      gCrowns=mix(mix(gCrowns,vec3(.085,.055,.022),seasonWet().y*.65),vec3(.052,.046,.04),seasonWet().z*.55);
      #endif
      cForest=mix(cForest,gCrowns*mix(.78,1.2,macro),smoothstep(1700.,2600.,range));
    }
    flatColor=cLawn*A.x+cDry*A.y+cRough*A.z+cForest*A.w+cSoil*B.x+cGravel*B.y+cSand*B.z+cCrop*B.w;
    float bed=0.,bare=0.,feet=0.,needle=0.,under=0.;
    if (coverMarks>0.) {
      float px=max(length(gDx),length(gDy)),edgeD=(C.b*255.-128.)/32.;
      seasonEdge=edgeD+1.8*(1.-B.x-B.y);
      // Planting beds: mulch with a cut edge.
      float bd=coverAt(w,3.).a*3.-1.5;
      if (bd>-.6 && range<150.) bd+=(gNoise(w*3.1)-.5)*.14;
      bed=smoothstep(-max(.035,px*.7),max(.035,px*.7),bd);
      if (range<150.) {
        float close=1.-smoothstep(105.,150.,range);
        // Along curbs and walks: a thin trodden line, then turf that leans over it.
        if (edgeD<.45) bare=smoothstep(.3,.02,edgeD+(gNoise(w*5.3)-.5)*.2)*(A.x+A.y+A.z*.6)*close*.42;
        // Round every trunk: what falls there, what is spread there, and the shade at its foot.
        vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
        vec4 m=texelFetch(cover,ivec3(ij,3),0);
        float code=floor(m.b*255.+.5);
        if (code>0.) {
          vec2 centre=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(floor(m.rg*255.+.5)-128.)/32.,rim=min(tx-4.,coverMarks-4.-tx);
          float d=distance(w,centre),kind=floor((code-1.)/51.),r=(mod(code-1.,51.)+1.)*.05,inTile=smoothstep(0.,.8,min(rim.x,rim.y))*close;
          if (mod(code,51.)<.5) {
            flatColor*=1.-.45*(1.-smoothstep(0.,.64,max(0.,d-code/510.)))*inTile;
          } else {
            under=exp(-max(0.,d-.4)*.5)*smoothstep(min(3.7,r+1.5),min(3.7,r+1.5)-1.,d)*inTile;
            // Past r*1.6+.6 no outline, lip or chip reaches (each term below is zero there): their noise is not worked out.
            if (d<r*1.6+.6) {
              vec2 spoke=normalize(w-centre+1e-4);
              // Spread by hand: a lobed, uneven outline, a soft lip where turf leans over it, and chips kicked out onto the grass.
              float ragged=r*(1.+(kind>3.5?.26:.5)*(gNoise(spoke*1.6+centre*3.)-.5)+(kind>3.5?.1:0.)*(gNoise(spoke*4.3+centre*7.)-.5))+(gNoise(w*2.6)-.5)*(kind>3.5?.12:.34);
              float soft=kind>3.5?.09:kind<.5?.1:.34*r;
              float ring=smoothstep(ragged+soft,ragged-soft,d)*inTile;
              if (kind>3.5) bed=max(bed,max(ring,smoothstep(.72,.86,gNoise(w*9.)*.6+gNoise(w*23.)*.4)*smoothstep(ragged+.45,ragged+.05,d)*inTile*.85));
              else if (kind>2.5) needle=ring*.86;
              else if (kind>1.5) {bare=max(bare,ring*.5);feet=ring*.6;}
              else if (kind>.5) bare=max(bare,ring*.8);
              else bare=max(bare,ring*.35);
            }
            // Contact: the ground darkens into the foot.
            flatColor*=1.-.5*exp(-max(0.,d-.16)*3.2)*inTile;
          }
        }
      }
      flatColor=mix(flatColor,mix(pal[3]*1.15,cSoil,.35),feet);
      flatColor=mix(flatColor,cSoil*.82,bare);
      flatColor=mix(flatColor,pal[3]*vec3(1.42,1.16,.95)*mix(.85,1.15,clump),needle);
      flatColor=mix(flatColor,pal[8]*mix(.8,1.18,clump),bed);
      // The edge is cut a little below the turf.
      flatColor*=1.-.3*smoothstep(.12,.0,abs(bd))*(1.-smoothstep(20.,60.,range));
    }
    if (f<1.) {
      vec3 blades=vec3(1.),worn=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);
      float green=(1.-bed)*(1.-needle)*(1.-bare);
      if (A.x+A.y+A.z+B.w>.02) blades=detail(w,1.55,0.);
      if (A.y+A.z>.02) worn=mix(blades,detail(w,2.4,1.),.6);
      if (A.w+bed+needle>.02) litter=detail(w,1.7,4.);
      if (B.x+B.y+bare>.02) grit=detail(w,1.9,2.);
      if (B.z>.02) grain=detail(w,2.2,3.);
      vec3 grown=blades*A.x+worn*(A.y+A.z)+litter*A.w+grit*(B.x+B.y)+grain*B.z+blades*B.w;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      near=flatColor*grown;
      slope=detailSlope(w,1.55,0.)*(A.x+A.y+A.z+B.w)*green+detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z+1.-green);
      slope.xy*=1.+(.52-.42*deposit)*B.y-.38*B.x-.45*B.z;
    }
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Fallen leaves: thick under crowns and in woods, a few blown across open lawn.
    float gLitter=seasonWet().z*clamp(.07+.65*under+.9*A.w+.3*A.z,0.,1.);
    if (gLitter>.002) {leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);leafLay(flatColor,w,1.,gLitter);}
    #endif`},street:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.035);
    seasonEdge=(128.-C.b*255.)/32.;
    // Asphalt reflects about .05 new and .15 to .2 when its binder has worn off the stone, and the older the warmer: stone and dust
    // give back a tenth more red than blue. Age runs on smoothly from street to street (gen/ground/age.js).
    // Held against 170 street-level photographs an aerial tells old from new only a little: most streets are the middle grey of
    // worn asphalt whatever it reads, and paving younger than the picture reads as pale as what it replaced. So the range is narrow.
    float tone=mix(.1,.185,smoothstep(.06,.94,age))*mix(.9,1.1,drift);
    flatColor=mix(vec3(1.,1.,.985),vec3(1.,.992,.945),smoothstep(.15,.8,age))*tone;
    // The great roads are resurfaced more often: in 46 street photos, exposed by their paint, the middle one gives back 13 % of the light
    // against 17 % on lesser streets. Half of that difference is taken, for the two overlap widely.
    #ifndef GROUND_DECK
      flatColor*=1.+vec3(-.14,-.13,-.12)*smoothstep(.59,.85,C.r);
    #endif
    if (f<1.) {
      ${O0}
      // A cut between old and reinstated pavement follows the local pair
      // of ages. The ordinary gradual blend between streets has no join.
      if (range<92. && age>.39 && age<.76) {
        vec3 atAge=vec3((w-coverBox.xy)*coverBox.zw,2.);
        vec2 across=vec2(textureLodOffset(cover,atAge,0.,ivec2(1,0)).g,textureLodOffset(cover,atAge,0.,ivec2(-1,0)).g);
        vec2 along=vec2(textureLodOffset(cover,atAge,0.,ivec2(0,1)).g,textureLodOffset(cover,atAge,0.,ivec2(0,-1)).g);
        bool lateral=abs(across.x-across.y)>abs(along.x-along.y);
        vec2 ends=lateral?across:along;
        float delta=abs(ends.x-ends.y);
        // Darker joint at the reinstatement's ends and along the strip,
        // broken by missing sealant. Reuse the measured edge direction
        // for filtering, so a long seam remains visible at grazing angles.
        vec2 footprint=abs(gDx)+abs(gDy);
        float width=max(.025,lateral?footprint.x:footprint.y);
        float cut=abs((age-.5*(ends.x+ends.y))/max(.01,delta)+.09*(wear-.5));
        float bead=clamp((.5*width+.04-cut)/width,0.,min(1.,.08/width));
        float edge=(1.-smoothstep(.025,.18,cut))*.18;
        near*=1.-(.44*bead+edge)*smoothstep(.14,.24,delta)*smoothstep(.1,.43,wear)*fade;
      }
    }
    // Fresh seals hold a smoother film. The full season pass supplies
    // wet darkening and sky reflection. Summer has no such pass.
    if (roadFilm>.004) {
      float exposed=1.;
      #if NUM_RECT_AREA_LIGHTS > 6
        exposed-=snowShelter(vGround);
      #endif
      float film=roadFilm*exposed*(1.-.32*age)*(.72+.28*drift);
      // Water settles in shallow depressions and next to the gutter.
      // Reuse the pavement grain and repair mask, even as the film dries.
      float gutter=1.-smoothstep(.1,1.1,abs(seasonEdge));
      // Follow the same pair of outer wheel paths as snow clearance.
      // The signed distance saturates at 4 m, so this never draws
      // invented lanes across a wide junction. Filter before grazing.
      float lateral=abs(seasonEdge-1.83+(drift-.5)*.14);
      float track=(1.-smoothstep(.13,.41,abs(lateral-.78)))*(1.-smoothstep(.14,.65,max(length(gDx),length(gDy))));
      float basin=drift+.17*gutter+.14*track;
      float pool=smoothstep(.60,.87,basin+.19*film);
      roadSheen=film*(.52+.48*pool)*(1.-smoothstep(65.,165.,range));
      float shade=1.-.10*film-.23*roadSheen;
      #ifdef SEASON_LEAN
        shade*=1.-.38*film;
        float grazing=1.-abs(dot(normalize(vViewPosition),viewMatrix[1].xyz));
        shade+=.24*film*grazing*grazing;
      #endif
      near*=shade;
      flatColor*=shade;
      slope.xy*=1.-film*(.55+.18*track-.2*roadRain);
    }`},lot:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.045+5.);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=mix(.1,.195,smoothstep(.1,.9,age))*mix(.9,1.1,drift);
    flatColor=mix(vec3(1.,1.,.985),vec3(1.,.992,.945),smoothstep(.15,.8,age))*tone;
    if (f<1.) {
      ${O0}
      // Where engines stood: a few soft drips, never an outline.
      if (range<75.) {
        vec2 spot=n/2.7,id=floor(spot);
        float pick=gHash(id+41.);
        if (pick>.84) {
          vec2 at=(fract(spot)-.3-.4*vec2(gHash(id+7.),gHash(id+19.)))*2.7;
          float d=length(at*vec2(1.,.8))+(gNoise(w*5.1)-.5)*.16;
          near*=1.-.17*(pick-.84)*6.2*smoothstep(.62,.05,d)*(1.-smoothstep(25.,75.,range));
        }
      }
    }`},driveAsphalt:{range:[80,260],body:`
    flatColor=vec3(1.,.988,.935)*mix(.072,.11,gFbm(w*.06))*mix(.94,1.05,gFbm(w*.5));
    if (f<1.) {
      float px=max(length(gDx),length(gDy)),stony=1.-smoothstep(.03,.1,px);
      near=flatColor*(stony>0.?(1.+(stones(n)-1.)*stony*1.4)*(1.+.6*grit(n)):1.);
    }`},driveConcrete:{range:[80,260],body:`
    flatColor=vec3(1.,.982,.915)*mix(.265,.355,gFbm(w*.06))*mix(.94,1.04,gFbm(w*.5));
    if (f<1.) {near=flatColor*detail(w,2.4,6.);slope=detailSlope(w,2.4,6.)*vec3(.67,.67,1.);}`},apron:{range:[90,300],body:`
    float stain=gFbm(w*.021+9.);
    flatColor=vec3(1.,.982,.92)*mix(.25,.36,gFbm(w*.05+2.))*mix(.8,1.04,smoothstep(.3,.62,stain))*mix(.95,1.04,gFbm(w*.5));
    if (f<1.) {
      float grit=gNoise(n*1.9);
      near=flatColor*detail(n,2.4,6.)*mix(.94,1.05,grit);
      // Integrate the narrow saw cut over the pixel. Its stained edges
      // stay soft without turning distant slabs into a heavy grid.
      vec2 slab=n/6.1,dist=(.5-abs(fract(slab)-.5))*6.1;
      vec2 wide=max(abs(gDx)+abs(gDy),vec2(.001));
      vec2 line=clamp((.5*wide+.009-dist)/wide,vec2(0.),min(vec2(1.),.018/wide));
      float joint=max(line.x,line.y),dirt=1.-smoothstep(.012,.11,min(dist.x,dist.y));
      float close=1.-smoothstep(25.,75.,range);
      near*=1.+close*(.064*(gHash(floor(slab))-.5)-.38*joint-.10*dirt*(1.-grit));
      slope=detailSlope(n,2.4,6.)*vec3(.52,.52,1.);
    }`},gravelYard:{range:[70,240],body:`
    // Crushed aggregate over a packed base. Patch colour and relief
    // change together as fines fill the voids between the stones.
    float worn=gFbm(w*.07+3.),packed=smoothstep(.31,.71,worn);
    flatColor=mix(pal[5]*.89,pal[4]*1.1,.39*packed)*mix(.84,1.1,gNoise(w*.33))*mix(.94,1.06,gNoise(w*.017));
    if (f<1.) {
      float relief=1.13-.58*packed;
      near=flatColor*mix(vec3(1.),detail(w,1.9,2.),relief);
      slope=detailSlope(w,1.9,2.)*vec3(relief,relief,1.);
    }`},dirtYard:{range:[70,240],body:`
    float track=gFbm(w*.09+7.);
    flatColor=mix(pal[4],pal[5]*.8,.35*smoothstep(.42,.68,track))*mix(.84,1.12,gFbm(w*.27));
    if (f<1.) {near=flatColor*detail(w,2.1,2.)*mix(.9,1.08,gFbm(w*1.3));slope=detailSlope(w,2.1,2.)*vec3(.8,.8,1.);}`},concrete:{range:[70,240],body:`
    // Weathered concrete, not fresh: a third of the light, a little warm.
    float tone=mix(.29,.4,gFbm(w*.12));
    flatColor=vec3(1.,.982,.915)*tone;
    #ifdef GROUND_CURB
      // Curb UVs measure distance along the sweep and up its profile.
      // Use the actual arc length even around a rolled corner.
      float toe=1.-smoothstep(.035,.2,vUv.y);
      float cut=abs(fract(vUv.x/3.05+.5)-.5)*3.05;
      float width=max(.001,fwidth(vUv.x));
      float joint=clamp((.5*width+.007-cut)/width,0.,min(1.,.014/width));
      float pour=gHash(vec2(floor(vUv.x/3.05),13.));
      // Years of road film: a kerb is a good deal duller than the walk behind it.
      flatColor*=.72;
      flatColor*=1.+(.075*(pour-.5)+.064*step(.945,pour))*(1.-smoothstep(34.,85.,range));
    #endif
    if (f<1.) {
      float grit=mix(gNoise(n*1.7),gNoise(n*6.4+9.),.32*gNear);
      near=flatColor*mix(.91,1.08,grit)*detail(n,2.2,6.);
      #ifdef GROUND_CURB
        near*=1.-(toe*(.24-.16*grit)+.45*joint)*(1.-smoothstep(28.,78.,range));
      #endif
      slope=detailSlope(n,2.2,6.)*vec3(.52,.52,1.);
    }`},gutter:{range:[60,200],body:`
    float stain=gFbm(w*.2);
    flatColor=vec3(1.,.982,.915)*mix(.2,.3,stain);
    if (f<1.) {
      float grit=gNoise(w*2.1);
      near=flatColor*mix(.89,1.07,grit)*detail(w,2.,6.);
      // Interrupted silt beds, distinct from wet darkening.
      float sediment=1.-smoothstep(.28,.53,stain*.78+grit*.22);
      near*=1.-vec3(.32,.35,.39)*sediment;
      slope=detailSlope(w,2.,6.)*vec3(.4,.4,1.);
    }`},ballast:{range:[60,220],body:`
    flatColor=vec3(1.,.96,.9)*mix(.15,.2,gFbm(w*.3));
    if (f<1.) {near=flatColor*detail(w,.95,2.)*mix(.85,1.1,gNoise(w*6.));slope=detailSlope(w,.95,2.);}`},trail:{range:[60,200],body:`
    flatColor=vec3(1.,.985,.96)*mix(.075,.115,gFbm(w*.1+4.));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.6,.6,1.);}`},bed:{range:[60,200],body:`
    vec4 A=coverAt(w,0.),B=coverAt(w,1.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.))),patchy=gFbm(w*.31+5.);
    B/=total;
    flatColor=mix(vec3(.085,.078,.052),pal[6]*.82*B.z+pal[5]*.62*B.y+pal[4]*.72*B.x,clamp(B.x+B.y+B.z,0.,1.))*mix(.8,1.12,patchy);
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`}},Z5=new Set(["gravelYard","dirtYard","ballast","concrete","gutter","trail","driveAsphalt","driveConcrete"]),J5=`
    if (coverMarks>0. && range<90.) {
      vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
      ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
      vec3 m=floor(texelFetch(cover,ivec3(ij,3),0).rgb*255.+.5);
      if (m.b>0.) {
        vec2 foot=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(m.rg-128.)/32.;
        float radius=mod(m.b,51.)<.5?m.b/510.:.16;
        diffuseColor.rgb*=1.-.46*(1.-smoothstep(radius,radius+.64,distance(w,foot)))*(1.-smoothstep(48.,90.,range));
      }
    }`,_5={street:"road",deck:"road",lot:"lot",apron:"lot",driveAsphalt:"walk",driveConcrete:"walk",sidewalk:"walk",concrete:"walk",trail:"walk",curb:"bank",gutter:"bank",gravelYard:"land",dirtYard:"land",ballast:"land",ground:"land",bed:"land"},$5=`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`,H0=e=>e.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,"$1(n").replace("w/38.","n/38.").replace("dot(w,vec2","dot(n,vec2"),e3=`
    if (vFinish>.5 && vFinish<2.5) {
      // Crushed stone and earth: the region's own, as light as the aerial shows this road (age). Wheels pack fines into two
      // pale smooth paths a lane and throw the loose stone into the ridge between them and out to the edges.
      float at=vAcross>32.?abs(abs(vAcross-64.)-1.5):abs(vAcross);
      at+=(gNoise(n*.11+3.)-.5)*.42;
      float path=smoothstep(.62,.18,abs(at-.79))*clamp((vFinish-floor(vFinish+.05))*2.5,0.,1.);
      float worn=clamp(path*.85+.5*(gFbm(n*.16+5.)-.42),0.,1.);
      vec3 stone=mix(pal[5],pal[4],.22),earth=mix(pal[4],pal[5],.25);
      flatColor=(vFinish<1.5?stone:earth)*mix(.8,1.22,smoothstep(.1,.9,age))*(.86+.2*gFbm(n*.35))*mix(.93,1.13,worn);
      near=flatColor;
      if (f<1.) {
        float relief=vFinish<1.5?mix(.92,.4,worn):mix(.7,.34,worn);
        near*=mix(vec3(1.),detail(n,1.27,2.),relief);
        slope=detailSlope(n,1.27,2.)*vec3(relief,relief,1.);
      }
    } else if (vFinish>2.5 && vFinish<5.5) {
      bool slab=vFinish<3.5,brick=vFinish>4.5;
      vec3 tone=slab?vec3(.32,.306,.28):brick?vec3(.235,.088,.051):vec3(.216,.20,.177);
      flatColor=tone*(.88+.24*gFbm(n*.18));
      near=flatColor;
      if (f<1.) {
        float px=max(length(gDx),length(gDy));
        float grain=gNoise(n*22.)-.5;
        near*=(1.+grain*(slab?.06:.20)*(1.-smoothstep(.025,.16,px)))*(slab?1.+.22*grit(n):1.);
        vec2 cell=slab?vec2(3.66,4.57):brick?vec2(.204,.102):vec2(.30,.15);
        vec2 q=n/cell;
        if (!slab) q.x+=.5*mod(floor(q.y),2.);
        vec2 d=(.5-abs(fract(q)-.5))*cell;
        float r=slab?.009:.004,aa=max(.001,px*.55);
        float joint=1.-smoothstep(max(0.,r-aa),r+aa,min(d.x,d.y));
        float fade=1.-smoothstep(.22,.86,px/min(cell.x,cell.y));
        // A street's cuts run with its lanes (lane-sheet.js); only a yard's lie square to the world.
        if (slab && LANED) fade=0.;
        near*=1.+((gHash(floor(q))-.5)*(slab?.07:.23)-.55*joint*min(1.,r/aa))*fade;
      }
    }
    if ((vFinish>5.5 || vFinish>.5 && vFinish<2.5) && seasonEdge<.9 && range<160.) {
      // No kerb holds this edge. It crumbles in bites a hand to a stride long, and grit from the verge lies over what is left.
      float bite=.05+.30*smoothstep(.34,.74,gNoise(n*.83+2.))+.13*(gNoise(n*3.7+6.)-.4),over=1.-smoothstep(bite-.05,bite+.05,seasonEdge);
      float dust=(1.-smoothstep(0.,.55,seasonEdge-bite))*.34*gNoise(n*2.1+8.),lay=clamp(over*.94+dust,0.,1.)*(1.-smoothstep(110.,160.,range));
      vec3 verge=mix(pal[5],pal[4],.42)*mix(.7,.95,gNoise(n*1.3));
      flatColor=mix(flatColor,verge,lay*.8);
      near=mix(near,verge*(f<1.?mix(vec3(1.),detail(n,1.27,2.),.8):vec3(1.)),lay);
    }`,t3=e=>`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${U0[e].range.map(t=>t.toFixed(1)).join(",")},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${H0(U0[e].body)}
    ${e==="street"||e==="lot"?e3.replace("LANED",String(e==="street")):""}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${e==="concrete"||e==="lot"||e==="apron"?J5:""}
    ${e==="ground"||e==="bed"?H0($5):""}
    if (localBox.w>0. && range<95.) {
      vec2 uv=(w-localBox.xz)*localBox.w;
      float fade=localFade(uv)*(1.-smoothstep(54.,95.,range));
      // Sky blocked by the nearest wall and the broader canopy. The
      // two footprints come from the same filtered map as reflections.
      vec4 contact=textureLod(localHeights,uv,1.15);
      vec4 area=textureLod(localHeights,uv,3.05);
      float trees=area.b*(.24+.76*localLeaves);
      ${e==="ground"?`
      // A gap in the near crown admits diffuse sky even in the shade
      // of a larger stand. Leave the trunk and mulch contacts alone.
      trees*=1.-.53*(1.-contact.b)*(A.x+A.y)*(1.-under)*(1.-bed);`:""}
      float shade=.46*(contact.a-contact.b)+.36*(area.a-area.b)+.31*trees;
      float above=area.r*255.-(vGround.y-localBox.y)*area.a;
      diffuseColor.rgb*=1.-shade*fade*smoothstep(-.2,.8,above)*vec3(1.,.92,.79);
    }
    groundSlope=slope.xy*gNear;
  }
`,a3=".11";function P1(e,t){const a=["street","lot","driveAsphalt","apron"].includes(t);a&&Object.assign(e.uniforms,bs),e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${X5}
vec2 groundSlope=vec2(0.);float roadSheen=0.;`).replace("#include <map_fragment>",t3(t)).replace("#include <normal_fragment_maps>",`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`),t==="concrete"&&(e.fragmentShader=e.fragmentShader.replace("#include <lights_fragment_end>",`
    #if defined(GROUND_CURB) && NUM_DIR_LIGHTS > 0
      irradiance+=directionalLights[0].color*max(0.,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)*BOUNCE*(1.-smoothstep(.04,.2,vUv.y));
    #endif
    #include <lights_fragment_end>`.replace("BOUNCE",a3))),(t==="street"||t==="lot")&&(e.vertexShader=e.vertexShader.replace("varying vec3 vGround;","varying vec3 vGround; varying float vFinish,vAcross;").replace("vGround=(modelMatrix","vFinish=uv.x; vAcross=uv.y; vGround=(modelMatrix"),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vFinish,vAcross;`)),a&&(e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
`+V5).replace("#include <opaque_fragment>",`
    #if NUM_RECT_AREA_LIGHTS > 6
    ${t==="street"?"":`if (roadFilm>.004) {
      float basin=gFbm((vGround.xz*uAnchor.xy+uAnchor.zw)*1.28);
      roadSheen=roadFilm*(1.-snowShelter(vGround))*(.28+.41*smoothstep(.51,.8,basin))*(1.-smoothstep(40.,100.,length(vViewPosition)));
    }`}
    if (roadSheen>.001) {
      // Return the sky on the reflected bearing. Limit the lobe where
      // the view becomes nearly parallel to a road on the horizon.
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      // A drop briefly tips a ring of normals. Integrate out rings
      // smaller than a pixel rather than sparkling down the street.
      float closeRain=roadRain*(1.-smoothstep(.017,.08,max(length(gDx),length(gDy))));
      if (closeRain>.01) {
        vec2 cell=(vGround.xz*uAnchor.xy+uAnchor.zw)*2.25;
        vec2 id=floor(cell);
        float seed=gHash(id),age=fract(dropTime*1.7+seed);
        vec2 r=fract(cell)-.5-.39*(vec2(gHash(id+seed),gHash(id+6.))-.5);
        float radius=length(r);
        float wave=(radius-age*.32)*29.;
        float ripple=wave*exp(-wave*wave)*smoothstep(.0,.16,age)*(1.-age);
        ray=normalize(ray+vec3(r.x,.55,r.y)*ripple*.39*closeRain);
      }
      float az=rectAreaLights[3].color.z;
      float alignment=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az)));
      vec3 reflection=mix(rectAreaLights[0].color,rectAreaLights[1].color,alignment*alignment);
      float graze=1.-clamp(dot(normal,eye),0.,1.);
      // Below twilight the sky is too dark to resolve these silhouettes.
      // Lamp reflections still come from the live light field.
      float skyWeight=smoothstep(.035,.12,reflection.r+reflection.g);
      if (skyWeight>0. && localBox.w>0. && length(vViewPosition)<68.) {
        vec2 hit=localBlock(vGround,ray);
        reflection*=mix(vec3(1.),localTint(hit),skyWeight*(1.-smoothstep(42.,68.,length(vViewPosition))));
      }
      float film=roadSheen*(.054+.62*pow4(graze))*smoothstep(-.15,.04,ray.y);
      #ifdef SEASON_LIVE
        film*=1.-smoothstep(.01,.22,snowOpen(vGround));
      #endif
      outgoingLight=mix(outgoingLight,reflection,film);
    }
    #endif
    ${q5}
    #include <opaque_fragment>`))}function Bv(e){const t=new Map,a=new hc(new Uint8Array([255,0,0,0,0,0,0,0,150,110,0,255]),1,1,3);a.needsUpdate=!0;const o={uAnchor:$o,...Ic,dropTime:he.uTime,roadFilm:he.uWet,roadRain:he.uRain,uRest:he.uRest,uWild:he.uWild,uCrop:he.uCrop,detailColor:{value:e.color},detailNormal:{value:e.normal},pal:{value:N0.map(()=>new K)}};function s(i,l){const c={...o,cover:{value:l?.cover??a},coverMarks:{value:l?.cover?.image?.depth>3?l.cover.image.width:0},coverBox:{value:l?new ye(l.bounds[0],l.bounds[1],1/(l.bounds[2]-l.bounds[0]),1/(l.bounds[3]-l.bounds[1])):new ye(0,0,1,1)}},f=new pt;i==="deck"&&(f.defines={GROUND_DECK:1}),i==="curb"&&(f.defines={USE_UV:1,GROUND_CURB:1},f.polygonOffset=!0,f.polygonOffsetFactor=-1,f.polygonOffsetUnits=-2);const d=i==="curb"||i==="sidewalk"?"concrete":i==="deck"?"street":i;f.onBeforeCompile=u=>{Object.assign(u.uniforms,c),P1(u,d)};const h=_5[i];return h&&fa(f,h),f.customProgramCacheKey=()=>`ground:${d}`,f.name=`ground.${i}`,l&&(f.own={look:f.name,uniforms:c}),f}const r=new pt({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6});r.onBeforeCompile=i=>{i.uniforms.uAnchor=$o,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      uniform vec4 uAnchor;
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        float r=length(vViewPosition);
        vec2 n=vGround.xz*uAnchor.xy+uAnchor.zw;
        // Subpixel flecks resolve to their mean. Keep low-frequency scuffing
        // in sight after the grain fades and skip distant noise altogether.
        float px=max(length(dFdx(n)),length(dFdy(n)));
        float coverage=.92;
        if (r<52.) {
          float fine=px<.07?mix(pNoise(n*23.),.5,smoothstep(.018,.07,px)):.5;
          float coarse=px<.19?mix(pNoise(n*7.),.5,smoothstep(.06,.19,px)):.5;
          float wear=coarse*.47+fine*.23+pNoise(n*.35)*.30;
          coverage=mix(.92,smoothstep(.16,.36,wear)*.9,1.-smoothstep(14.,52.,r));
        }
        diffuseColor.a*=coverage;
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));
        diffuseColor.rgb*=.78;
      }`)},fa(r,"paint"),r.customProgramCacheKey=()=>"ground:paint",r.name="ground.paint";const n=Uc("wear")?j5():null;return r.lies={over:n},{paint:r,wear:n,uniforms:o,turf(i,l){const c=o.pal.value.map(v=>[v.x,v.y,v.z]),f=(v,g,x)=>{const m=Math.max(0,Math.min(1,(x-v)/(g-v)));return m*m*(3-2*m)},d=(v,g,x)=>v.map((m,b)=>m+(g[b]-m)*x),h=Math.max(0,Math.min(1,i*1.1-.03)),u=d(c[1],c[0],.62).map((v,g)=>v*[1.04,1,.9][g]),p=d(c[1],d(u,c[0],f(.42,.8,h)),f(.12,.5,h));return l===1?d(c[1],p,.3):l===2?d(d(c[2],c[0],h*.3),c[1].map(v=>v*.8),.16*(1.15-h)):l===3?d(c[3],c[2],.2):p},coverAt(i,l,c,f=!1,d=!1){const{data:h,size:u,bounds:p}=i,v=(p[2]-p[0])/u,g=u*u*4,x=Math.max(0,Math.min(u-1,Math.floor((l-p[0])/v))),b=(Math.max(0,Math.min(u-1,Math.floor((c-p[1])/v)))*u+x)*4,y=b+g,M=y+g;if(h[M+2]<128||h[y+3]>127&&h[M+1]<253)return null;const D=Math.max(0,Math.min(u-1.001,(l-p[0])/v-.5)),w=Math.max(0,Math.min(u-1.001,(c-p[1])/v-.5)),S=Math.floor(D),C=Math.floor(w),A=D-S,T=w-C,B=(C*u+S)*4,k=B+4,P=B+u*4,O=P+4,R=(1-A)*(1-T),L=A*(1-T),N=(1-A)*T,te=A*T,ve=H=>h[B+H]*R+h[k+H]*L+h[P+H]*N+h[O+H]*te;let I=0,z=-1;for(let H=0;H<8;H++){const j=ve((H<4?0:g)+H%4);j>I&&(I=j,z=H)}let U=[1,6,2,3,0,f?4:0,0,5][z]??0;const{bed:G,trunk:F,edge:X}=W5(i,l,c);if(G>-.05||X<.16)U=0;else if(F){const H=[0,.12,.8,.5,.75,.97][F.kind]*F.r;F.d<H?U=0:(U===1||U===6)&&F.d<H+.42&&F.kind!==5&&(U=7)}return U===1&&X<.3&&(U=8),d?U:{tint:this.turf(ve(g*2)/255,z),class:U}},setRegion(i){const l=typeof i=="string"?{[i]:1}:Yc(i);N0.forEach((c,f)=>{const d=o.pal.value[f].setScalar(0);for(const[h,u]of Object.entries(l))d.addScaledVector(new K(...K5(h)[c]),u)})},get(i,l){const c=Z5.has(i)||i==="curb",f=`${i}|${c?"":l?.key??"none"}`;return t.has(f)||t.set(f,s(i,c?null:l)),t.get(f)},release(i){for(const[l,c]of t)l.endsWith(`|${i.key}`)&&(c.dispose(),t.delete(l))}}}const o3=.003;function kv({renderer:e,scene:t,camera:a,world:o,skip:s=()=>[],scale:r=.5,reach:n=700}){const i=new ne,l=new Oe(4,4,{type:Go,samples:2}),c=new $n,f=new uc,d=new K(0,1,0),h=new K,u=new ye,p=new ye,v=new K,g=new K,x=new Ae().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let m=null,b=0;Fa.mirror.value=l.texture;function y(){a.getWorldDirection(v);const M=Math.hypot(v.x,v.z)||1;for(const D of[0,6,14,28,50,85,130,190])for(const w of D?[0,.35,-.35]:[0]){const S=Math.cos(w),C=Math.sin(w),A=(v.x*S-v.z*C)/M,T=(v.x*C+v.z*S)/M,B=o.waterAt?.(a.position.x+A*D,a.position.z+T*D);if(B&&!B.pool&&!(B.ice>.04))return B.y}return null}return{target:l,update(){--b<0&&(b=12,m=y());const M=m!==null&&a.position.y>m+.15&&a.position.y<m+90;if(Fa.mirrorOn.value=M?1:0,!M)return;e.getDrawingBufferSize(i);const D=Math.max(4,Math.round(i.x*r)),w=Math.max(4,Math.round(i.y*r));(l.width!==D||l.height!==w)&&l.setSize(D,w);const S=a.position;c.copy(a,!1),c.far=n,c.position.set(S.x,2*m-S.y,S.z),a.getWorldDirection(g),g.y=-g.y,c.up.set(0,1,0).applyQuaternion(a.quaternion),c.up.y=-c.up.y,c.up.negate(),c.lookAt(h.copy(c.position).add(g)),c.updateMatrixWorld(),c.updateProjectionMatrix(),Fa.mirrorMatrix.value.copy(x).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse),Fa.mirrorY.value=m,f.setFromNormalAndCoplanarPoint(d,h.set(S.x,m,S.z)).applyMatrix4(c.matrixWorldInverse),p.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const C=c.projectionMatrix.elements;u.set((Math.sign(p.x)+C[8])/C[0],(Math.sign(p.y)+C[9])/C[5],-1,(1+C[10])/C[14]),p.multiplyScalar(2/p.dot(u)),C[2]=p.x,C[6]=p.y,C[10]=p.z+1-o3,C[14]=p.w;const A=[],T=P=>{P?.visible&&(P.visible=!1,A.push(P))};for(const P of s())T(P);t.traverse(P=>{P.isMesh&&P.visible&&/^water(\.|$)/.test(P.material.name??"")&&T(P)});const B=e.shadowMap.autoUpdate,k=e.getRenderTarget();e.shadowMap.autoUpdate=!1,Fa.mirrorOn.value=0,e.setRenderTarget(l),e.clear(),e.render(t,c),e.setRenderTarget(k),e.shadowMap.autoUpdate=B,Fa.mirrorOn.value=1;for(const P of A)P.visible=!0},dispose(){Fa.mirrorOn.value=0,l.dispose()}}}var s3=(()=>{const e=new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t=new Float32Array([0,0,2,0,0,2]),a=new Le;return a.setAttribute("position",new xe(e,3)),a.setAttribute("uv",new xe(t,2)),a})(),St=class Vn{static get fullscreenGeometry(){return s3}constructor(t="Pass",a=new po,o=new Zo){this.name=t,this.renderer=null,this.scene=a,this.camera=o,this.screen=null,this.rtt=!0,this.needsSwap=!0,this.needsDepthBlit=!1,this.needsDepthTexture=!1,this.enabled=!0}get renderToScreen(){return!this.rtt}set renderToScreen(t){if(this.rtt===t){const a=this.fullscreenMaterial;a!==null&&(a.needsUpdate=!0),this.rtt=!t}}set mainScene(t){}set mainCamera(t){}setRenderer(t){this.renderer=t}isEnabled(){return this.enabled}setEnabled(t){this.enabled=t}get fullscreenMaterial(){return this.screen!==null?this.screen.material:null}set fullscreenMaterial(t){let a=this.screen;a!==null?a.material=t:(a=new Je(Vn.fullscreenGeometry,t),a.frustumCulled=!1,this.scene===null&&(this.scene=new po),this.scene.add(a),this.screen=a)}getFullscreenMaterial(){return this.fullscreenMaterial}setFullscreenMaterial(t){this.fullscreenMaterial=t}getDepthTexture(){return null}setDepthTexture(t,a=os){}render(t,a,o,s,r){throw new Error("Render method not implemented!")}setSize(t,a){}initialize(t,a,o){}dispose(){for(const t of Object.keys(this)){const a=this[t];(a instanceof Oe||a instanceof ml||a instanceof Er||a instanceof Vn)&&this[t].dispose()}this.fullscreenMaterial!==null&&this.fullscreenMaterial.dispose()}},r3=class extends St{constructor(){super("ClearMaskPass",null,null),this.needsSwap=!1}render(e,t,a,o,s){const r=e.state.buffers.stencil;r.setLocked(!1),r.setTest(!1)}},n3=`#ifdef COLOR_WRITE
#include <common>
#include <dithering_pars_fragment>
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#endif
#ifdef DEPTH_WRITE
#include <packing>
#ifdef GL_FRAGMENT_PRECISION_HIGH
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
return unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
return texture2D(depthBuffer,uv).r;
#endif
}
#endif
#ifdef USE_WEIGHTS
uniform vec4 channelWeights;
#endif
uniform float opacity;varying vec2 vUv;void main(){
#ifdef COLOR_WRITE
vec4 texel=texture2D(inputBuffer,vUv);
#ifdef USE_WEIGHTS
texel*=channelWeights;
#endif
gl_FragColor=opacity*texel;
#ifdef COLOR_SPACE_CONVERSION
#include <colorspace_fragment>
#endif
#include <dithering_fragment>
#else
gl_FragColor=vec4(0.0);
#endif
#ifdef DEPTH_WRITE
gl_FragDepth=readDepth(vUv);
#endif
}`,gi="varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.0,1.0);}",z1=class extends Ue{constructor(){super({name:"CopyMaterial",defines:{COLOR_SPACE_CONVERSION:"1",DEPTH_PACKING:"0",COLOR_WRITE:"1"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),channelWeights:new J(null),opacity:new J(1)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:n3,vertexShader:gi}),this.depthFunc=mc}get inputBuffer(){return this.uniforms.inputBuffer.value}set inputBuffer(e){const t=e!==null;this.colorWrite!==t&&(t?this.defines.COLOR_WRITE=!0:delete this.defines.COLOR_WRITE,this.colorWrite=t,this.needsUpdate=!0),this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){const t=e!==null;this.depthWrite!==t&&(t?this.defines.DEPTH_WRITE=!0:delete this.defines.DEPTH_WRITE,this.depthTest=t,this.depthWrite=t,this.needsUpdate=!0),this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}get colorSpaceConversion(){return this.defines.COLOR_SPACE_CONVERSION!==void 0}set colorSpaceConversion(e){this.colorSpaceConversion!==e&&(e?this.defines.COLOR_SPACE_CONVERSION=!0:delete this.defines.COLOR_SPACE_CONVERSION,this.needsUpdate=!0)}get channelWeights(){return this.uniforms.channelWeights.value}set channelWeights(e){e!==null?(this.defines.USE_WEIGHTS="1",this.uniforms.channelWeights.value=e):delete this.defines.USE_WEIGHTS,this.needsUpdate=!0}setInputBuffer(e){this.uniforms.inputBuffer.value=e}getOpacity(e){return this.uniforms.opacity.value}setOpacity(e){this.uniforms.opacity.value=e}},L1=class extends St{constructor(e,t=!0){super("CopyPass"),this.fullscreenMaterial=new z1,this.needsSwap=!1,this.renderTarget=e,e===void 0&&(this.renderTarget=new Oe(1,1,{minFilter:Ge,magFilter:Ge,stencilBuffer:!1,depthBuffer:!1}),this.renderTarget.texture.name="CopyPass.Target"),this.autoResize=t}get resize(){return this.autoResize}set resize(e){this.autoResize=e}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}setAutoResizeEnabled(e){this.autoResize=e}render(e,t,a,o,s){this.fullscreenMaterial.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){this.autoResize&&this.renderTarget.setSize(e,t)}initialize(e,t,a){a!==void 0&&(this.renderTarget.texture.type=a,a!==jt?this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1":e!==null&&e.outputColorSpace===at&&(this.renderTarget.texture.colorSpace=at))}},G0=new ot,mi=class extends St{constructor(e=!0,t=!0,a=!1){super("ClearPass",null,null),this.needsSwap=!1,this.color=e,this.depth=t,this.stencil=a,this.overrideClearColor=null,this.overrideClearAlpha=-1}setClearFlags(e,t,a){this.color=e,this.depth=t,this.stencil=a}getOverrideClearColor(){return this.overrideClearColor}setOverrideClearColor(e){this.overrideClearColor=e}getOverrideClearAlpha(){return this.overrideClearAlpha}setOverrideClearAlpha(e){this.overrideClearAlpha=e}render(e,t,a,o,s){const r=this.overrideClearColor,n=this.overrideClearAlpha,i=e.getClearAlpha(),l=r!==null,c=n>=0;l?(e.getClearColor(G0),e.setClearColor(r,c?n:i)):c&&e.setClearAlpha(n),e.setRenderTarget(this.renderToScreen?null:t),e.clear(this.color,this.depth,this.stencil),l?e.setClearColor(G0,i):c&&e.setClearAlpha(i)}},i3=class extends St{constructor(e,t){super("MaskPass",e,t),this.needsSwap=!1,this.clearPass=new mi(!1,!1,!0),this.inverse=!1}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get inverted(){return this.inverse}set inverted(e){this.inverse=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getClearPass(){return this.clearPass}isInverted(){return this.inverted}setInverted(e){this.inverted=e}render(e,t,a,o,s){const r=e.getContext(),n=e.state.buffers,i=this.scene,l=this.camera,c=this.clearPass,f=this.inverted?0:1,d=1-f;n.color.setMask(!1),n.depth.setMask(!1),n.color.setLocked(!0),n.depth.setLocked(!0),n.stencil.setTest(!0),n.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),n.stencil.setFunc(r.ALWAYS,f,4294967295),n.stencil.setClear(d),n.stencil.setLocked(!0),this.clearPass.enabled&&(this.renderToScreen?c.render(e,null):(c.render(e,t),c.render(e,a))),this.renderToScreen?(e.setRenderTarget(null),e.render(i,l)):(e.setRenderTarget(t),e.render(i,l),e.setRenderTarget(a),e.render(i,l)),n.color.setLocked(!1),n.depth.setLocked(!1),n.stencil.setLocked(!1),n.stencil.setFunc(r.EQUAL,1,4294967295),n.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),n.stencil.setLocked(!0)}};function l3(e,t){const a=e.getContext();if(t<=0||typeof a.renderbufferStorageMultisample!="function")return 0;const o=a.getParameter(a.MAX_SAMPLES),s=Math.min(t,o);if(s<=0)return 0;const r=a.getParameter(a.RENDERBUFFER_BINDING),n=a.createRenderbuffer();try{return a.bindRenderbuffer(a.RENDERBUFFER,n),a.renderbufferStorageMultisample(a.RENDERBUFFER,s,a.RGBA8,1,1),s}catch{return 0}finally{a.bindRenderbuffer(a.RENDERBUFFER,r),a.deleteRenderbuffer(n)}}var bn=1/1e3,c3=1e3,f3=class{constructor(){this.startTime=performance.now(),this.previousTime=0,this.currentTime=0,this._delta=0,this._elapsed=0,this._fixedDelta=1e3/60,this.timescale=1,this.useFixedDelta=!1,this._autoReset=!1}get autoReset(){return this._autoReset}set autoReset(e){typeof document<"u"&&document.hidden!==void 0&&(e?document.addEventListener("visibilitychange",this):document.removeEventListener("visibilitychange",this),this._autoReset=e)}get delta(){return this._delta*bn}get fixedDelta(){return this._fixedDelta*bn}set fixedDelta(e){this._fixedDelta=e*c3}get elapsed(){return this._elapsed*bn}update(e){this.useFixedDelta?this._delta=this.fixedDelta:(this.previousTime=this.currentTime,this.currentTime=(e!==void 0?e:performance.now())-this.startTime,this._delta=this.currentTime-this.previousTime),this._delta*=this.timescale,this._elapsed+=this._delta}reset(){this._delta=0,this._elapsed=0,this.currentTime=performance.now()-this.startTime}getDelta(){return this.delta}getElapsed(){return this.elapsed}handleEvent(e){document.hidden||(this.currentTime=performance.now()-this.startTime)}dispose(){this.autoReset=!1}},d3=class{constructor(e=null,{depthBuffer:t=!0,stencilBuffer:a=!1,multisampling:o=0,frameBufferType:s=jt}={}){this.renderer=null,this.inputBuffer=this.createBuffer(t,a,s,o),this.outputBuffer=this.inputBuffer.clone(),this.copyPass=new L1,this.depthRenderTarget=null,this.passes=[],this.timer=new f3,this.autoRenderToScreen=!0,this.setRenderer(e)}get stableDepthTexture(){return this.depthRenderTarget===null?null:this.depthRenderTarget.depthTexture}get multisampling(){return this.inputBuffer.samples}set multisampling(e){const t=this.renderer===null?e:l3(this.renderer,e);this.multisampling!==t&&(this.inputBuffer.samples=t,this.outputBuffer.samples=t,this.inputBuffer.dispose(),this.outputBuffer.dispose())}getTimer(){return this.timer}getRenderer(){return this.renderer}setRenderer(e){if(this.renderer=e,e!==null){const t=e.getSize(new ne),a=e.getContext().getContextAttributes().alpha,o=this.inputBuffer.texture.type;o===jt&&e.outputColorSpace===at&&(this.inputBuffer.texture.colorSpace=at,this.outputBuffer.texture.colorSpace=at,this.inputBuffer.dispose(),this.outputBuffer.dispose());const s=this.multisampling;this.multisampling=s,e.autoClear=!1,this.setSize(t.width,t.height);for(const r of this.passes)r.initialize(e,a,o)}}replaceRenderer(e,t=!0){const a=this.renderer,o=a.domElement.parentNode;return this.setRenderer(e),t&&o!==null&&(o.removeChild(a.domElement),o.appendChild(e.domElement)),a}createDepthTexture(){const e=new gr;e.name="EffectComposer.InputDepth",this.inputBuffer.stencilBuffer?(e.format=pc,e.type=vc):e.type=go;const t=new gr;t.format=e.format,t.type=e.type,t.name="EffectComposer.OutputDepth";const a=new gr;a.format=e.format,a.type=e.type,a.name="EffectComposer.StableDepth",this.inputBuffer.depthTexture=e,this.outputBuffer.depthTexture=t,this.inputBuffer.dispose(),this.outputBuffer.dispose();const{width:o,height:s}=this.inputBuffer;this.depthRenderTarget=new Oe(o,s,{depthBuffer:!0,stencilBuffer:this.inputBuffer.stencilBuffer,depthTexture:a})}blitDepthBuffer(e){const t=this.renderer,a=this.depthRenderTarget,o=t.properties,s=t.getContext();t.setRenderTarget(a);const r=o.get(e).__webglFramebuffer,n=o.get(a).__webglFramebuffer,i=e.stencilBuffer?s.DEPTH_BUFFER_BIT|s.STENCIL_BUFFER_BIT:s.DEPTH_BUFFER_BIT;s.bindFramebuffer(s.READ_FRAMEBUFFER,r),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,n),s.blitFramebuffer(0,0,e.width,e.height,0,0,a.width,a.height,i,s.NEAREST),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),t.setRenderTarget(null)}deleteDepthTexture(){const e=this.stableDepthTexture;for(const t of this.passes)t.getDepthTexture()===e&&t.setDepthTexture(null);this.depthRenderTarget!==null&&(this.depthRenderTarget.dispose(),this.depthRenderTarget=null),this.inputBuffer.depthTexture!==null&&(this.inputBuffer.depthTexture.dispose(),this.inputBuffer.depthTexture=null),this.outputBuffer.depthTexture!==null&&(this.outputBuffer.depthTexture.dispose(),this.outputBuffer.depthTexture=null)}createBuffer(e,t,a,o){const s=this.renderer,r=s===null?new ne:s.getDrawingBufferSize(new ne),n=new Oe(r.width,r.height,{minFilter:Ge,magFilter:Ge,samples:o,stencilBuffer:t,depthBuffer:e,type:a});return a===jt&&s!==null&&s.outputColorSpace===at&&(n.texture.colorSpace=at),n.texture.name="EffectComposer.Buffer",n.texture.generateMipmaps=!1,n}setMainScene(e){for(const t of this.passes)t.mainScene=e}setMainCamera(e){for(const t of this.passes)t.mainCamera=e}addPass(e,t){const a=this.passes,o=this.renderer,s=o.getDrawingBufferSize(new ne),r=o.getContext().getContextAttributes().alpha,n=this.inputBuffer.texture.type;if(e.renderer=o,e.setSize(s.width,s.height),e.initialize(o,r,n),this.autoRenderToScreen&&(a.length>0&&(a[a.length-1].renderToScreen=!1),e.renderToScreen&&(this.autoRenderToScreen=!1)),t!==void 0?a.splice(t,0,e):a.push(e),this.autoRenderToScreen&&(a[a.length-1].renderToScreen=!0),e.needsDepthTexture||this.depthRenderTarget!==null)if(this.depthRenderTarget===null){this.createDepthTexture();for(const i of a)i.setDepthTexture(this.stableDepthTexture)}else e.setDepthTexture(this.stableDepthTexture)}removePass(e){const t=this.passes,a=t.indexOf(e);if(a!==-1&&t.splice(a,1).length>0){const r=this.stableDepthTexture;if(r!==null){const n=(l,c)=>l||c.needsDepthTexture;t.reduce(n,!1)||(e.getDepthTexture()===r&&e.setDepthTexture(null),this.deleteDepthTexture())}this.autoRenderToScreen&&a===t.length&&(e.renderToScreen=!1,t.length>0&&(t[t.length-1].renderToScreen=!0))}}removeAllPasses(){const e=this.passes;this.deleteDepthTexture(),e.length>0&&(this.autoRenderToScreen&&(e[e.length-1].renderToScreen=!1),this.passes=[])}render(e){const t=this.renderer,a=this.copyPass;let o=this.inputBuffer,s=this.outputBuffer,r,n=!1;e===void 0&&(this.timer.update(),e=this.timer.getDelta());for(const i of this.passes)if(i.enabled){if(i.render(t,o,s,e,n),i.needsDepthBlit&&this.depthRenderTarget!==null&&this.blitDepthBuffer(o),i.needsSwap){if(n){a.renderToScreen=i.renderToScreen;const l=t.getContext(),c=t.state.buffers.stencil;c.setFunc(l.NOTEQUAL,1,4294967295),a.render(t,o,s,e,n),c.setFunc(l.EQUAL,1,4294967295)}r=o,o=s,s=r}i instanceof i3?n=!0:i instanceof r3&&(n=!1)}}setSize(e,t,a){const o=this.renderer,s=o.getSize(new ne);(e===void 0||t===void 0)&&(e=s.width,t=s.height),(s.width!==e||s.height!==t)&&o.setSize(e,t,a);const r=o.getDrawingBufferSize(new ne);this.inputBuffer.setSize(r.width,r.height),this.outputBuffer.setSize(r.width,r.height),this.depthRenderTarget!==null&&this.depthRenderTarget.setSize(r.width,r.height);for(const n of this.passes)n.setSize(r.width,r.height)}reset(){this.dispose(),this.autoRenderToScreen=!0}dispose(){for(const e of this.passes)e.dispose();this.deleteDepthTexture(),this.inputBuffer.dispose(),this.outputBuffer.dispose(),this.copyPass.dispose(),this.timer.dispose(),this.passes=[],St.fullscreenGeometry.dispose()}},la={NONE:0,DEPTH:1,CONVOLUTION:2},ge={FRAGMENT_HEAD:"FRAGMENT_HEAD",FRAGMENT_MAIN_UV:"FRAGMENT_MAIN_UV",FRAGMENT_MAIN_IMAGE:"FRAGMENT_MAIN_IMAGE",VERTEX_HEAD:"VERTEX_HEAD",VERTEX_MAIN_SUPPORT:"VERTEX_MAIN_SUPPORT"},h3=class{constructor(){this.shaderParts=new Map([[ge.FRAGMENT_HEAD,null],[ge.FRAGMENT_MAIN_UV,null],[ge.FRAGMENT_MAIN_IMAGE,null],[ge.VERTEX_HEAD,null],[ge.VERTEX_MAIN_SUPPORT,null]]),this.defines=new Map,this.uniforms=new Map,this.blendModes=new Map,this.extensions=new Set,this.attributes=la.NONE,this.varyings=new Set,this.uvTransformation=!1,this.readDepth=!1,this.colorSpace=gl}},wn=!1,W0=class{constructor(e=null){this.originalMaterials=new Map,this.material=null,this.materials=null,this.materialsBackSide=null,this.materialsDoubleSide=null,this.materialsFlatShaded=null,this.materialsFlatShadedBackSide=null,this.materialsFlatShadedDoubleSide=null,this.setMaterial(e),this.meshCount=0,this.replaceMaterial=t=>{if(t.isMesh){let a;if(t.material.flatShading)switch(t.material.side){case Ve:a=this.materialsFlatShadedDoubleSide;break;case Vs:a=this.materialsFlatShadedBackSide;break;default:a=this.materialsFlatShaded;break}else switch(t.material.side){case Ve:a=this.materialsDoubleSide;break;case Vs:a=this.materialsBackSide;break;default:a=this.materials;break}this.originalMaterials.set(t,t.material),t.isSkinnedMesh?t.material=a[2]:t.isInstancedMesh?t.material=a[1]:t.material=a[0],++this.meshCount}}}cloneMaterial(e){if(!(e instanceof Ue))return e.clone();const t=e.uniforms,a=new Map;for(const s in t){const r=t[s].value;r.isRenderTargetTexture&&(t[s].value=null,a.set(s,r))}const o=e.clone();for(const s of a)t[s[0]].value=s[1],o.uniforms[s[0]].value=s[1];return o}setMaterial(e){if(this.disposeMaterials(),this.material=e,e!==null){const t=this.materials=[this.cloneMaterial(e),this.cloneMaterial(e),this.cloneMaterial(e)];for(const a of t)a.uniforms=Object.assign({},e.uniforms),a.side=Kn;t[2].skinning=!0,this.materialsBackSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.side=Vs,o}),this.materialsDoubleSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.side=Ve,o}),this.materialsFlatShaded=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o}),this.materialsFlatShadedBackSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o.side=Vs,o}),this.materialsFlatShadedDoubleSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o.side=Ve,o})}}render(e,t,a){const o=e.shadowMap.enabled;if(e.shadowMap.enabled=!1,wn){const s=this.originalMaterials;this.meshCount=0,t.traverse(this.replaceMaterial),e.render(t,a);for(const r of s)r[0].material=r[1];this.meshCount!==s.size&&s.clear()}else{const s=t.overrideMaterial;t.overrideMaterial=this.material,e.render(t,a),t.overrideMaterial=s}e.shadowMap.enabled=o}disposeMaterials(){if(this.material!==null){const e=this.materials.concat(this.materialsBackSide).concat(this.materialsDoubleSide).concat(this.materialsFlatShaded).concat(this.materialsFlatShadedBackSide).concat(this.materialsFlatShadedDoubleSide);for(const t of e)t.dispose()}}dispose(){this.originalMaterials.clear(),this.disposeMaterials()}static get workaroundEnabled(){return wn}static set workaroundEnabled(e){wn=e}},za=-1,ia=class extends ei{constructor(e=null,t=za,a=za,o=1){super(),e!==null&&this.addEventListener("change",()=>e.setSize(this.baseSize.width,this.baseSize.height)),this.baseSize=new ne(1,1),this.preferredSize=new ne(t,a),this.target=this.preferredSize,this.s=o,this.effectiveSize=new ne,this.addEventListener("change",()=>this.updateEffectiveSize()),this.updateEffectiveSize()}updateEffectiveSize(){const e=this.baseSize,t=this.preferredSize,a=this.effectiveSize,o=this.scale;t.width!==za?a.width=t.width:t.height!==za?a.width=Math.round(t.height*(e.width/Math.max(e.height,1))):a.width=Math.round(e.width*o),t.height!==za?a.height=t.height:t.width!==za?a.height=Math.round(t.width/Math.max(e.width/Math.max(e.height,1),1)):a.height=Math.round(e.height*o)}get width(){return this.effectiveSize.width}set width(e){this.preferredWidth=e}get height(){return this.effectiveSize.height}set height(e){this.preferredHeight=e}getWidth(){return this.width}getHeight(){return this.height}get scale(){return this.s}set scale(e){this.s!==e&&(this.s=e,this.preferredSize.setScalar(za),this.dispatchEvent({type:"change"}))}getScale(){return this.scale}setScale(e){this.scale=e}get baseWidth(){return this.baseSize.width}set baseWidth(e){this.baseSize.width!==e&&(this.baseSize.width=e,this.dispatchEvent({type:"change"}))}getBaseWidth(){return this.baseWidth}setBaseWidth(e){this.baseWidth=e}get baseHeight(){return this.baseSize.height}set baseHeight(e){this.baseSize.height!==e&&(this.baseSize.height=e,this.dispatchEvent({type:"change"}))}getBaseHeight(){return this.baseHeight}setBaseHeight(e){this.baseHeight=e}setBaseSize(e,t){(this.baseSize.width!==e||this.baseSize.height!==t)&&(this.baseSize.set(e,t),this.dispatchEvent({type:"change"}))}get preferredWidth(){return this.preferredSize.width}set preferredWidth(e){this.preferredSize.width!==e&&(this.preferredSize.width=e,this.dispatchEvent({type:"change"}))}getPreferredWidth(){return this.preferredWidth}setPreferredWidth(e){this.preferredWidth=e}get preferredHeight(){return this.preferredSize.height}set preferredHeight(e){this.preferredSize.height!==e&&(this.preferredSize.height=e,this.dispatchEvent({type:"change"}))}getPreferredHeight(){return this.preferredHeight}setPreferredHeight(e){this.preferredHeight=e}setPreferredSize(e,t){(this.preferredSize.width!==e||this.preferredSize.height!==t)&&(this.preferredSize.set(e,t),this.dispatchEvent({type:"change"}))}copy(e){this.s=e.scale,this.baseSize.set(e.baseWidth,e.baseHeight),this.preferredSize.set(e.preferredWidth,e.preferredHeight),this.dispatchEvent({type:"change"})}static get AUTO_SIZE(){return za}},ce={ADD:0,ALPHA:1,AVERAGE:2,COLOR:3,COLOR_BURN:4,COLOR_DODGE:5,DARKEN:6,DIFFERENCE:7,DIVIDE:8,DST:9,EXCLUSION:10,HARD_LIGHT:11,HARD_MIX:12,HUE:13,INVERT:14,INVERT_RGB:15,LIGHTEN:16,LINEAR_BURN:17,LINEAR_DODGE:18,LINEAR_LIGHT:19,LUMINOSITY:20,MULTIPLY:21,NEGATION:22,NORMAL:23,OVERLAY:24,PIN_LIGHT:25,REFLECT:26,SATURATION:27,SCREEN:28,SOFT_LIGHT:29,SRC:30,SUBTRACT:31,VIVID_LIGHT:32},u3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",p3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,src.a*opacity);}",v3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=(dst.rgb+src.rgb)*0.5;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",g3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.xy,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",m3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=mix(step(0.0,b)*(1.0-min(vec3(1.0),(1.0-a)/max(b,1e-9))),vec3(1.0),step(1.0,a));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",x3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=step(0.0,a)*mix(min(vec3(1.0),a/max(1.0-b,1e-9)),vec3(1.0),step(1.0,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",b3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",w3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=abs(dst.rgb-src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",y3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb/max(src.rgb,1e-9);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",A3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-2.0*dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",M3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb,1.0);vec3 b=min(src.rgb,1.0);vec3 c=mix(2.0*a*b,1.0-2.0*(1.0-a)*(1.0-b),step(0.5,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",S3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=step(1.0,dst.rgb+src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",D3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.x,a.yz));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",C3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",T3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=src.rgb*max(1.0-dst.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",E3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",B3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",k3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb+src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",R3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(2.0*src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",I3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.xy,b.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",P3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",z3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-abs(1.0-dst.rgb-src.rgb),0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",L3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,opacity);}",F3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=2.0*src.rgb*dst.rgb;vec3 b=1.0-2.0*(1.0-src.rgb)*(1.0-dst.rgb);vec3 c=mix(a,b,step(0.5,dst.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",N3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 c=mix(mix(src2,dst.rgb,step(0.5*dst.rgb,src.rgb)),max(src2-1.0,vec3(0.0)),step(dst.rgb,src2-1.0));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",O3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb*dst.rgb/max(1.0-src.rgb,1e-9),1.0);vec3 c=mix(a,src.rgb,step(1.0,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",U3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.x,b.y,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",H3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-min(dst.rgb*src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",G3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 d=dst.rgb+(src2-1.0);vec3 w=step(0.5,src.rgb);vec3 a=dst.rgb-(1.0-src2)*dst.rgb*(1.0-dst.rgb);vec3 b=mix(d*(sqrt(dst.rgb)-dst.rgb),d*dst.rgb*((16.0*dst.rgb-12.0)*dst.rgb+3.0),w*(1.0-step(0.25,dst.rgb)));vec3 c=mix(a,b,w);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",W3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return src;}",Q3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",V3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=mix(max(1.0-min((1.0-dst.rgb)/(2.0*src.rgb),1.0),0.0),min(dst.rgb/(2.0*(1.0-src.rgb)),1.0),step(0.5,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",q3=new Map([[ce.ADD,u3],[ce.ALPHA,p3],[ce.AVERAGE,v3],[ce.COLOR,g3],[ce.COLOR_BURN,m3],[ce.COLOR_DODGE,x3],[ce.DARKEN,b3],[ce.DIFFERENCE,w3],[ce.DIVIDE,y3],[ce.DST,null],[ce.EXCLUSION,A3],[ce.HARD_LIGHT,M3],[ce.HARD_MIX,S3],[ce.HUE,D3],[ce.INVERT,C3],[ce.INVERT_RGB,T3],[ce.LIGHTEN,E3],[ce.LINEAR_BURN,B3],[ce.LINEAR_DODGE,k3],[ce.LINEAR_LIGHT,R3],[ce.LUMINOSITY,I3],[ce.MULTIPLY,P3],[ce.NEGATION,z3],[ce.NORMAL,L3],[ce.OVERLAY,F3],[ce.PIN_LIGHT,N3],[ce.REFLECT,O3],[ce.SATURATION,U3],[ce.SCREEN,H3],[ce.SOFT_LIGHT,G3],[ce.SRC,W3],[ce.SUBTRACT,Q3],[ce.VIVID_LIGHT,V3]]),Y3=class extends ei{constructor(e,t=1){super(),this._blendFunction=e,this.opacity=new J(t)}getOpacity(){return this.opacity.value}setOpacity(e){this.opacity.value=e}get blendFunction(){return this._blendFunction}set blendFunction(e){this._blendFunction=e,this.dispatchEvent({type:"change"})}getBlendFunction(){return this.blendFunction}setBlendFunction(e){this.blendFunction=e}getShaderCode(){return q3.get(this.blendFunction)}},Kr=class extends ei{constructor(e,t,{attributes:a=la.NONE,blendFunction:o=ce.NORMAL,defines:s=new Map,uniforms:r=new Map,extensions:n=null,vertexShader:i=null}={}){super(),this.name=e,this.renderer=null,this.attributes=a,this.fragmentShader=t,this.vertexShader=i,this.defines=s,this.uniforms=r,this.extensions=n,this.blendMode=new Y3(o),this.blendMode.addEventListener("change",l=>this.setChanged()),this._inputColorSpace=gl,this._outputColorSpace=Ns}get inputColorSpace(){return this._inputColorSpace}set inputColorSpace(e){this._inputColorSpace=e,this.setChanged()}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e,this.setChanged()}set mainScene(e){}set mainCamera(e){}getName(){return this.name}setRenderer(e){this.renderer=e}getDefines(){return this.defines}getUniforms(){return this.uniforms}getExtensions(){return this.extensions}getBlendMode(){return this.blendMode}getAttributes(){return this.attributes}setAttributes(e){this.attributes=e,this.setChanged()}getFragmentShader(){return this.fragmentShader}setFragmentShader(e){this.fragmentShader=e,this.setChanged()}getVertexShader(){return this.vertexShader}setVertexShader(e){this.vertexShader=e,this.setChanged()}setChanged(){this.dispatchEvent({type:"change"})}setDepthTexture(e,t=os){}update(e,t,a){}setSize(e,t){}initialize(e,t,a){}dispose(){for(const e of Object.keys(this)){const t=this[e];(t instanceof Oe||t instanceof ml||t instanceof Er||t instanceof St)&&this[e].dispose()}}},xi={MEDIUM:2,LARGE:3},j3=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;void main(){vec4 sum=texture2D(inputBuffer,vUv0);sum+=texture2D(inputBuffer,vUv1);sum+=texture2D(inputBuffer,vUv2);sum+=texture2D(inputBuffer,vUv3);gl_FragColor=sum*0.25;
#include <colorspace_fragment>
}`,K3="uniform vec4 texelSize;uniform float kernel;uniform float scale;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;void main(){vec2 uv=position.xy*0.5+0.5;vec2 dUv=(texelSize.xy*vec2(kernel)+texelSize.zw)*scale;vUv0=vec2(uv.x-dUv.x,uv.y+dUv.y);vUv1=vec2(uv.x+dUv.x,uv.y+dUv.y);vUv2=vec2(uv.x+dUv.x,uv.y-dUv.y);vUv3=vec2(uv.x-dUv.x,uv.y-dUv.y);gl_Position=vec4(position.xy,1.0,1.0);}",X3=[new Float32Array([0,0]),new Float32Array([0,1,1]),new Float32Array([0,1,1,2]),new Float32Array([0,1,2,2,3]),new Float32Array([0,1,2,3,4,4,5]),new Float32Array([0,1,2,3,4,5,7,8,9,10])],Z3=class extends Ue{constructor(e=new ye){super({name:"KawaseBlurMaterial",uniforms:{inputBuffer:new J(null),texelSize:new J(new ye),scale:new J(1),kernel:new J(0)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:j3,vertexShader:K3}),this.setTexelSize(e.x,e.y),this.kernelSize=xi.MEDIUM}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.inputBuffer=e}get kernelSequence(){return X3[this.kernelSize]}get scale(){return this.uniforms.scale.value}set scale(e){this.uniforms.scale.value=e}getScale(){return this.uniforms.scale.value}setScale(e){this.uniforms.scale.value=e}getKernel(){return null}get kernel(){return this.uniforms.kernel.value}set kernel(e){this.uniforms.kernel.value=e}setKernel(e){this.kernel=e}setTexelSize(e,t){this.uniforms.texelSize.value.set(e,t,e*.5,t*.5)}setSize(e,t){const a=1/e,o=1/t;this.uniforms.texelSize.value.set(a,o,a*.5,o*.5)}},J3=class extends St{constructor({kernelSize:e=xi.MEDIUM,resolutionScale:t=.5,width:a=ia.AUTO_SIZE,height:o=ia.AUTO_SIZE,resolutionX:s=a,resolutionY:r=o}={}){super("KawaseBlurPass"),this.renderTargetA=new Oe(1,1,{depthBuffer:!1}),this.renderTargetA.texture.name="Blur.Target.A",this.renderTargetB=this.renderTargetA.clone(),this.renderTargetB.texture.name="Blur.Target.B";const n=this.resolution=new ia(this,s,r,t);n.addEventListener("change",i=>this.setSize(n.baseWidth,n.baseHeight)),this._blurMaterial=new Z3,this._blurMaterial.kernelSize=e,this.copyMaterial=new z1}getResolution(){return this.resolution}get blurMaterial(){return this._blurMaterial}set blurMaterial(e){this._blurMaterial=e}get dithering(){return this.copyMaterial.dithering}set dithering(e){this.copyMaterial.dithering=e}get kernelSize(){return this.blurMaterial.kernelSize}set kernelSize(e){this.blurMaterial.kernelSize=e}get width(){return this.resolution.width}set width(e){this.resolution.preferredWidth=e}get height(){return this.resolution.height}set height(e){this.resolution.preferredHeight=e}get scale(){return this.blurMaterial.scale}set scale(e){this.blurMaterial.scale=e}getScale(){return this.blurMaterial.scale}setScale(e){this.blurMaterial.scale=e}getKernelSize(){return this.kernelSize}setKernelSize(e){this.kernelSize=e}getResolutionScale(){return this.resolution.scale}setResolutionScale(e){this.resolution.scale=e}render(e,t,a,o,s){const r=this.scene,n=this.camera,i=this.renderTargetA,l=this.renderTargetB,c=this.blurMaterial,f=c.kernelSequence;let d=t;this.fullscreenMaterial=c;for(let h=0,u=f.length;h<u;++h){const p=(h&1)===0?i:l;c.kernel=f[h],c.inputBuffer=d.texture,e.setRenderTarget(p),e.render(r,n),d=p}this.fullscreenMaterial=this.copyMaterial,this.copyMaterial.inputBuffer=d.texture,e.setRenderTarget(this.renderToScreen?null:a),e.render(r,n)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t);const o=a.width,s=a.height;this.renderTargetA.setSize(o,s),this.renderTargetB.setSize(o,s),this.blurMaterial.setSize(e,t)}initialize(e,t,a){a!==void 0&&(this.renderTargetA.texture.type=a,this.renderTargetB.texture.type=a,a!==jt?(this.blurMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1",this.copyMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1"):e!==null&&e.outputColorSpace===at&&(this.renderTargetA.texture.colorSpace=at,this.renderTargetB.texture.colorSpace=at))}static get AUTO_SIZE(){return ia.AUTO_SIZE}},_3=`#include <common>
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#ifdef RANGE
uniform vec2 range;
#elif defined(THRESHOLD)
uniform float threshold;uniform float smoothing;
#endif
varying vec2 vUv;void main(){vec4 texel=texture2D(inputBuffer,vUv);float l=luminance(texel.rgb);float mask=1.0;
#ifdef RANGE
float low=step(range.x,l);float high=step(l,range.y);mask=low*high;
#elif defined(THRESHOLD)
mask=smoothstep(threshold,threshold+smoothing,l);
#endif
#ifdef COLOR
gl_FragColor=texel*mask;
#else
gl_FragColor=vec4(l*mask);
#endif
}`,$3=class extends Ue{constructor(e=!1,t=null){super({name:"LuminanceMaterial",defines:{THREE_REVISION:Os.replace(/\D+/g,"")},uniforms:{inputBuffer:new J(null),threshold:new J(0),smoothing:new J(1),range:new J(null)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:_3,vertexShader:gi}),this.colorOutput=e,this.luminanceRange=t}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get threshold(){return this.uniforms.threshold.value}set threshold(e){this.smoothing>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.threshold.value=e}getThreshold(){return this.threshold}setThreshold(e){this.threshold=e}get smoothing(){return this.uniforms.smoothing.value}set smoothing(e){this.threshold>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.smoothing.value=e}getSmoothingFactor(){return this.smoothing}setSmoothingFactor(e){this.smoothing=e}get useThreshold(){return this.threshold>0||this.smoothing>0}set useThreshold(e){}get colorOutput(){return this.defines.COLOR!==void 0}set colorOutput(e){e?this.defines.COLOR="1":delete this.defines.COLOR,this.needsUpdate=!0}isColorOutputEnabled(e){return this.colorOutput}setColorOutputEnabled(e){this.colorOutput=e}get useRange(){return this.luminanceRange!==null}set useRange(e){this.luminanceRange=null}get luminanceRange(){return this.uniforms.range.value}set luminanceRange(e){e!==null?this.defines.RANGE="1":delete this.defines.RANGE,this.uniforms.range.value=e,this.needsUpdate=!0}getLuminanceRange(){return this.luminanceRange}setLuminanceRange(e){this.luminanceRange=e}},F1=class extends St{constructor({renderTarget:e,luminanceRange:t,colorOutput:a,resolutionScale:o=1,width:s=ia.AUTO_SIZE,height:r=ia.AUTO_SIZE,resolutionX:n=s,resolutionY:i=r}={}){super("LuminancePass"),this.fullscreenMaterial=new $3(a,t),this.needsSwap=!1,this.renderTarget=e,this.renderTarget===void 0&&(this.renderTarget=new Oe(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="LuminancePass.Target");const l=this.resolution=new ia(this,n,i,o);l.addEventListener("change",c=>this.setSize(l.baseWidth,l.baseHeight))}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}getResolution(){return this.resolution}render(e,t,a,o,s){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t),this.renderTarget.setSize(a.width,a.height)}initialize(e,t,a){a!==void 0&&a!==jt&&(this.renderTarget.texture.type=a,this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},e4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#define WEIGHT_INNER 0.125
#define WEIGHT_OUTER 0.05556
varying vec2 vUv;varying vec2 vUv00;varying vec2 vUv01;varying vec2 vUv02;varying vec2 vUv03;varying vec2 vUv04;varying vec2 vUv05;varying vec2 vUv06;varying vec2 vUv07;varying vec2 vUv08;varying vec2 vUv09;varying vec2 vUv10;varying vec2 vUv11;float clampToBorder(const in vec2 uv){return float(uv.s>=0.0&&uv.s<=1.0&&uv.t>=0.0&&uv.t<=1.0);}void main(){vec4 c=vec4(0.0);vec4 w=WEIGHT_INNER*vec4(clampToBorder(vUv00),clampToBorder(vUv01),clampToBorder(vUv02),clampToBorder(vUv03));c+=w.x*texture2D(inputBuffer,vUv00);c+=w.y*texture2D(inputBuffer,vUv01);c+=w.z*texture2D(inputBuffer,vUv02);c+=w.w*texture2D(inputBuffer,vUv03);w=WEIGHT_OUTER*vec4(clampToBorder(vUv04),clampToBorder(vUv05),clampToBorder(vUv06),clampToBorder(vUv07));c+=w.x*texture2D(inputBuffer,vUv04);c+=w.y*texture2D(inputBuffer,vUv05);c+=w.z*texture2D(inputBuffer,vUv06);c+=w.w*texture2D(inputBuffer,vUv07);w=WEIGHT_OUTER*vec4(clampToBorder(vUv08),clampToBorder(vUv09),clampToBorder(vUv10),clampToBorder(vUv11));c+=w.x*texture2D(inputBuffer,vUv08);c+=w.y*texture2D(inputBuffer,vUv09);c+=w.z*texture2D(inputBuffer,vUv10);c+=w.w*texture2D(inputBuffer,vUv11);c+=WEIGHT_OUTER*texture2D(inputBuffer,vUv);gl_FragColor=c;
#include <colorspace_fragment>
}`,t4="uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv00;varying vec2 vUv01;varying vec2 vUv02;varying vec2 vUv03;varying vec2 vUv04;varying vec2 vUv05;varying vec2 vUv06;varying vec2 vUv07;varying vec2 vUv08;varying vec2 vUv09;varying vec2 vUv10;varying vec2 vUv11;void main(){vUv=position.xy*0.5+0.5;vUv00=vUv+texelSize*vec2(-1.0,1.0);vUv01=vUv+texelSize*vec2(1.0,1.0);vUv02=vUv+texelSize*vec2(-1.0,-1.0);vUv03=vUv+texelSize*vec2(1.0,-1.0);vUv04=vUv+texelSize*vec2(-2.0,2.0);vUv05=vUv+texelSize*vec2(0.0,2.0);vUv06=vUv+texelSize*vec2(2.0,2.0);vUv07=vUv+texelSize*vec2(-2.0,0.0);vUv08=vUv+texelSize*vec2(2.0,0.0);vUv09=vUv+texelSize*vec2(-2.0,-2.0);vUv10=vUv+texelSize*vec2(0.0,-2.0);vUv11=vUv+texelSize*vec2(2.0,-2.0);gl_Position=vec4(position.xy,1.0,1.0);}",a4=class extends Ue{constructor(){super({name:"DownsamplingMaterial",uniforms:{inputBuffer:new J(null),texelSize:new J(new ne)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:e4,vertexShader:t4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},o4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;uniform mediump sampler2D supportBuffer;
#else
uniform lowp sampler2D inputBuffer;uniform lowp sampler2D supportBuffer;
#endif
uniform float radius;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;varying vec2 vUv6;varying vec2 vUv7;void main(){vec4 c=vec4(0.0);c+=texture2D(inputBuffer,vUv0)*0.0625;c+=texture2D(inputBuffer,vUv1)*0.125;c+=texture2D(inputBuffer,vUv2)*0.0625;c+=texture2D(inputBuffer,vUv3)*0.125;c+=texture2D(inputBuffer,vUv)*0.25;c+=texture2D(inputBuffer,vUv4)*0.125;c+=texture2D(inputBuffer,vUv5)*0.0625;c+=texture2D(inputBuffer,vUv6)*0.125;c+=texture2D(inputBuffer,vUv7)*0.0625;vec4 baseColor=texture2D(supportBuffer,vUv);gl_FragColor=mix(baseColor,c,radius);
#include <colorspace_fragment>
}`,s4="uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;varying vec2 vUv6;varying vec2 vUv7;void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,1.0);vUv1=vUv+texelSize*vec2(0.0,1.0);vUv2=vUv+texelSize*vec2(1.0,1.0);vUv3=vUv+texelSize*vec2(-1.0,0.0);vUv4=vUv+texelSize*vec2(1.0,0.0);vUv5=vUv+texelSize*vec2(-1.0,-1.0);vUv6=vUv+texelSize*vec2(0.0,-1.0);vUv7=vUv+texelSize*vec2(1.0,-1.0);gl_Position=vec4(position.xy,1.0,1.0);}",r4=class extends Ue{constructor(){super({name:"UpsamplingMaterial",uniforms:{inputBuffer:new J(null),supportBuffer:new J(null),texelSize:new J(new ne),radius:new J(.85)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:o4,vertexShader:s4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}set supportBuffer(e){this.uniforms.supportBuffer.value=e}get radius(){return this.uniforms.radius.value}set radius(e){this.uniforms.radius.value=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},n4=class extends St{constructor(){super("MipmapBlurPass"),this.needsSwap=!1,this.renderTarget=new Oe(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="Upsampling.Mipmap0",this.downsamplingMipmaps=[],this.upsamplingMipmaps=[],this.downsamplingMaterial=new a4,this.upsamplingMaterial=new r4,this.resolution=new ne}get texture(){return this.renderTarget.texture}get levels(){return this.downsamplingMipmaps.length}set levels(e){if(this.levels!==e){const t=this.renderTarget;this.dispose(),this.downsamplingMipmaps=[],this.upsamplingMipmaps=[];for(let a=0;a<e;++a){const o=t.clone();o.texture.name="Downsampling.Mipmap"+a,this.downsamplingMipmaps.push(o)}this.upsamplingMipmaps.push(t);for(let a=1,o=e-1;a<o;++a){const s=t.clone();s.texture.name="Upsampling.Mipmap"+a,this.upsamplingMipmaps.push(s)}this.setSize(this.resolution.x,this.resolution.y)}}get radius(){return this.upsamplingMaterial.radius}set radius(e){this.upsamplingMaterial.radius=e}render(e,t,a,o,s){const{scene:r,camera:n}=this,{downsamplingMaterial:i,upsamplingMaterial:l}=this,{downsamplingMipmaps:c,upsamplingMipmaps:f}=this;let d=t;this.fullscreenMaterial=i;for(let h=0,u=c.length;h<u;++h){const p=c[h];i.setSize(d.width,d.height),i.inputBuffer=d.texture,e.setRenderTarget(p),e.render(r,n),d=p}this.fullscreenMaterial=l;for(let h=f.length-1;h>=0;--h){const u=f[h];l.setSize(d.width,d.height),l.inputBuffer=d.texture,l.supportBuffer=c[h].texture,e.setRenderTarget(u),e.render(r,n),d=u}}setSize(e,t){const a=this.resolution;a.set(e,t);let o=a.width,s=a.height;for(let r=0,n=this.downsamplingMipmaps.length;r<n;++r)o=Math.round(o*.5),s=Math.round(s*.5),this.downsamplingMipmaps[r].setSize(o,s),r<this.upsamplingMipmaps.length&&this.upsamplingMipmaps[r].setSize(o,s)}initialize(e,t,a){if(a!==void 0){const o=this.downsamplingMipmaps.concat(this.upsamplingMipmaps);for(const s of o)s.texture.type=a;if(a!==jt)this.downsamplingMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1",this.upsamplingMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1";else if(e!==null&&e.outputColorSpace===at)for(const s of o)s.texture.colorSpace=at}}dispose(){super.dispose();for(const e of this.downsamplingMipmaps.concat(this.upsamplingMipmaps))e.dispose()}},i4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D map;
#else
uniform lowp sampler2D map;
#endif
uniform float intensity;void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){outputColor=texture2D(map,uv)*intensity;}`,l4=class extends Kr{constructor({blendFunction:e=ce.SCREEN,luminanceThreshold:t=1,luminanceSmoothing:a=.03,mipmapBlur:o=!0,intensity:s=1,radius:r=.85,levels:n=8,kernelSize:i=xi.LARGE,resolutionScale:l=.5,width:c=ia.AUTO_SIZE,height:f=ia.AUTO_SIZE,resolutionX:d=c,resolutionY:h=f}={}){super("BloomEffect",i4,{blendFunction:e,uniforms:new Map([["map",new J(null)],["intensity",new J(s)]])}),this.renderTarget=new Oe(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="Bloom.Target",this.blurPass=new J3({kernelSize:i}),this.luminancePass=new F1({colorOutput:!0}),this.luminanceMaterial.threshold=t,this.luminanceMaterial.smoothing=a,this.mipmapBlurPass=new n4,this.mipmapBlurPass.enabled=o,this.mipmapBlurPass.radius=r,this.mipmapBlurPass.levels=n,this.uniforms.get("map").value=o?this.mipmapBlurPass.texture:this.renderTarget.texture;const u=this.resolution=new ia(this,d,h,l);u.addEventListener("change",p=>this.setSize(u.baseWidth,u.baseHeight))}get texture(){return this.mipmapBlurPass.enabled?this.mipmapBlurPass.texture:this.renderTarget.texture}getTexture(){return this.texture}getResolution(){return this.resolution}getBlurPass(){return this.blurPass}getLuminancePass(){return this.luminancePass}get luminanceMaterial(){return this.luminancePass.fullscreenMaterial}getLuminanceMaterial(){return this.luminancePass.fullscreenMaterial}get width(){return this.resolution.width}set width(e){this.resolution.preferredWidth=e}get height(){return this.resolution.height}set height(e){this.resolution.preferredHeight=e}get dithering(){return this.blurPass.dithering}set dithering(e){this.blurPass.dithering=e}get kernelSize(){return this.blurPass.kernelSize}set kernelSize(e){this.blurPass.kernelSize=e}get distinction(){return console.warn(this.name,"distinction was removed"),1}set distinction(e){console.warn(this.name,"distinction was removed")}get intensity(){return this.uniforms.get("intensity").value}set intensity(e){this.uniforms.get("intensity").value=e}getIntensity(){return this.intensity}setIntensity(e){this.intensity=e}getResolutionScale(){return this.resolution.scale}setResolutionScale(e){this.resolution.scale=e}update(e,t,a){const o=this.renderTarget,s=this.luminancePass;s.enabled?(s.render(e,t),this.mipmapBlurPass.enabled?this.mipmapBlurPass.render(e,s.renderTarget):this.blurPass.render(e,s.renderTarget,o)):this.mipmapBlurPass.enabled?this.mipmapBlurPass.render(e,t):this.blurPass.render(e,t,o)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t),this.renderTarget.setSize(a.width,a.height),this.blurPass.resolution.copy(a),this.luminancePass.setSize(e,t),this.mipmapBlurPass.setSize(e,t)}initialize(e,t,a){this.blurPass.initialize(e,t,a),this.luminancePass.initialize(e,t,a),this.mipmapBlurPass.initialize(e,t,a),a!==void 0&&(this.renderTarget.texture.type=a,e!==null&&e.outputColorSpace===at&&(this.renderTarget.texture.colorSpace=at))}},Q0=class extends St{constructor(e,t="inputBuffer"){super("ShaderPass"),this.fullscreenMaterial=e,this.input=t}setInput(e){this.input=e}render(e,t,a,o,s){const r=this.fullscreenMaterial.uniforms;t!==null&&r!==void 0&&r[this.input]!==void 0&&(r[this.input].value=t.texture),e.setRenderTarget(this.renderToScreen?null:a),e.render(this.scene,this.camera)}initialize(e,t,a){a!==void 0&&a!==jt&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},c4=class extends St{constructor(e,t,a=null){super("RenderPass",e,t),this.needsSwap=!1,this.needsDepthBlit=!0,this.clearPass=new mi,this.overrideMaterialManager=a===null?null:new W0(a),this.ignoreBackground=!1,this.skipShadowMapUpdate=!1,this.selection=null}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get renderToScreen(){return super.renderToScreen}set renderToScreen(e){super.renderToScreen=e,this.clearPass.renderToScreen=e}get overrideMaterial(){const e=this.overrideMaterialManager;return e!==null?e.material:null}set overrideMaterial(e){const t=this.overrideMaterialManager;e!==null?t!==null?t.setMaterial(e):this.overrideMaterialManager=new W0(e):t!==null&&(t.dispose(),this.overrideMaterialManager=null)}getOverrideMaterial(){return this.overrideMaterial}setOverrideMaterial(e){this.overrideMaterial=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getSelection(){return this.selection}setSelection(e){this.selection=e}isBackgroundDisabled(){return this.ignoreBackground}setBackgroundDisabled(e){this.ignoreBackground=e}isShadowMapDisabled(){return this.skipShadowMapUpdate}setShadowMapDisabled(e){this.skipShadowMapUpdate=e}getClearPass(){return this.clearPass}render(e,t,a,o,s){const r=this.scene,n=this.camera,i=this.selection,l=n.layers.mask,c=r.background,f=e.shadowMap.autoUpdate,d=this.renderToScreen?null:t;i!==null&&n.layers.set(i.getLayer()),this.skipShadowMapUpdate&&(e.shadowMap.autoUpdate=!1),(this.ignoreBackground||this.clearPass.overrideClearColor!==null)&&(r.background=null),this.clearPass.enabled&&this.clearPass.render(e,t),e.setRenderTarget(d),this.overrideMaterialManager!==null?this.overrideMaterialManager.render(e,r,n):e.render(r,n),n.layers.mask=l,r.background=c,e.shadowMap.autoUpdate=f}},N1={COLOR:2},f4={DISABLED:0},Uo={LOW:0,MEDIUM:1,HIGH:2,ULTRA:3},mt={LINEAR:0,REINHARD:1,REINHARD2:2,REINHARD2_ADAPTIVE:3,OPTIMIZED_CINEON:5,CINEON:5,ACES_FILMIC:6,AGX:7,NEUTRAL:8},d4=`varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
#if EDGE_DETECTION_MODE == 1
#include <common>
#endif
#if EDGE_DETECTION_MODE == 0 || PREDICATION_MODE == 1
#ifdef GL_FRAGMENT_PRECISION_HIGH
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
return unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
return texture2D(depthBuffer,uv).r;
#endif
}vec3 gatherNeighbors(){float p=readDepth(vUv);float pLeft=readDepth(vUv0);float pTop=readDepth(vUv1);return vec3(p,pLeft,pTop);}
#elif PREDICATION_MODE == 2
uniform sampler2D predicationBuffer;vec3 gatherNeighbors(){float p=texture2D(predicationBuffer,vUv).r;float pLeft=texture2D(predicationBuffer,vUv0).r;float pTop=texture2D(predicationBuffer,vUv1).r;return vec3(p,pLeft,pTop);}
#endif
#if PREDICATION_MODE != 0
vec2 calculatePredicatedThreshold(){vec3 neighbours=gatherNeighbors();vec2 delta=abs(neighbours.xx-neighbours.yz);vec2 edges=step(PREDICATION_THRESHOLD,delta);return PREDICATION_SCALE*EDGE_THRESHOLD*(1.0-PREDICATION_STRENGTH*edges);}
#endif
#if EDGE_DETECTION_MODE != 0
uniform sampler2D inputBuffer;
#endif
void main(){
#if EDGE_DETECTION_MODE == 0
const vec2 threshold=vec2(DEPTH_THRESHOLD);
#elif PREDICATION_MODE != 0
vec2 threshold=calculatePredicatedThreshold();
#else
const vec2 threshold=vec2(EDGE_THRESHOLD);
#endif
#if EDGE_DETECTION_MODE == 0
vec3 neighbors=gatherNeighbors();vec2 delta=abs(neighbors.xx-vec2(neighbors.y,neighbors.z));vec2 edges=step(threshold,delta);if(dot(edges,vec2(1.0))==0.0){discard;}gl_FragColor=vec4(edges,0.0,1.0);
#elif EDGE_DETECTION_MODE == 1
float l=luminance(texture2D(inputBuffer,vUv).rgb);float lLeft=luminance(texture2D(inputBuffer,vUv0).rgb);float lTop=luminance(texture2D(inputBuffer,vUv1).rgb);vec4 delta;delta.xy=abs(l-vec2(lLeft,lTop));vec2 edges=step(threshold,delta.xy);if(dot(edges,vec2(1.0))==0.0){discard;}float lRight=luminance(texture2D(inputBuffer,vUv2).rgb);float lBottom=luminance(texture2D(inputBuffer,vUv3).rgb);delta.zw=abs(l-vec2(lRight,lBottom));vec2 maxDelta=max(delta.xy,delta.zw);float lLeftLeft=luminance(texture2D(inputBuffer,vUv4).rgb);float lTopTop=luminance(texture2D(inputBuffer,vUv5).rgb);delta.zw=abs(vec2(lLeft,lTop)-vec2(lLeftLeft,lTopTop));maxDelta=max(maxDelta.xy,delta.zw);float finalDelta=max(maxDelta.x,maxDelta.y);edges.xy*=step(finalDelta,LOCAL_CONTRAST_ADAPTATION_FACTOR*delta.xy);gl_FragColor=vec4(edges,0.0,1.0);
#elif EDGE_DETECTION_MODE == 2
vec4 delta;vec3 c=texture2D(inputBuffer,vUv).rgb;vec3 cLeft=texture2D(inputBuffer,vUv0).rgb;vec3 t=abs(c-cLeft);delta.x=max(max(t.r,t.g),t.b);vec3 cTop=texture2D(inputBuffer,vUv1).rgb;t=abs(c-cTop);delta.y=max(max(t.r,t.g),t.b);vec2 edges=step(threshold,delta.xy);if(dot(edges,vec2(1.0))==0.0){discard;}vec3 cRight=texture2D(inputBuffer,vUv2).rgb;t=abs(c-cRight);delta.z=max(max(t.r,t.g),t.b);vec3 cBottom=texture2D(inputBuffer,vUv3).rgb;t=abs(c-cBottom);delta.w=max(max(t.r,t.g),t.b);vec2 maxDelta=max(delta.xy,delta.zw);vec3 cLeftLeft=texture2D(inputBuffer,vUv4).rgb;t=abs(c-cLeftLeft);delta.z=max(max(t.r,t.g),t.b);vec3 cTopTop=texture2D(inputBuffer,vUv5).rgb;t=abs(c-cTopTop);delta.w=max(max(t.r,t.g),t.b);maxDelta=max(maxDelta.xy,delta.zw);float finalDelta=max(maxDelta.x,maxDelta.y);edges*=step(finalDelta,LOCAL_CONTRAST_ADAPTATION_FACTOR*delta.xy);gl_FragColor=vec4(edges,0.0,1.0);
#endif
}`,h4=`uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,0.0);vUv1=vUv+texelSize*vec2(0.0,-1.0);
#if EDGE_DETECTION_MODE != 0
vUv2=vUv+texelSize*vec2(1.0,0.0);vUv3=vUv+texelSize*vec2(0.0,1.0);vUv4=vUv+texelSize*vec2(-2.0,0.0);vUv5=vUv+texelSize*vec2(0.0,-2.0);
#endif
gl_Position=vec4(position.xy,1.0,1.0);}`,u4=class extends Ue{constructor(e=new ne,t=N1.COLOR){super({name:"EdgeDetectionMaterial",defines:{THREE_REVISION:Os.replace(/\D+/g,""),LOCAL_CONTRAST_ADAPTATION_FACTOR:"2.0",EDGE_THRESHOLD:"0.1",DEPTH_THRESHOLD:"0.01",PREDICATION_MODE:"0",PREDICATION_THRESHOLD:"0.01",PREDICATION_SCALE:"2.0",PREDICATION_STRENGTH:"1.0",DEPTH_PACKING:"0"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),predicationBuffer:new J(null),texelSize:new J(e)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:d4,vertexShader:h4}),this.edgeDetectionMode=t}set depthBuffer(e){this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=os){this.depthBuffer=e,this.depthPacking=t}get edgeDetectionMode(){return Number(this.defines.EDGE_DETECTION_MODE)}set edgeDetectionMode(e){this.defines.EDGE_DETECTION_MODE=e.toFixed(0),this.needsUpdate=!0}getEdgeDetectionMode(){return this.edgeDetectionMode}setEdgeDetectionMode(e){this.edgeDetectionMode=e}get localContrastAdaptationFactor(){return Number(this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR)}set localContrastAdaptationFactor(e){this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR=e.toFixed("6"),this.needsUpdate=!0}getLocalContrastAdaptationFactor(){return this.localContrastAdaptationFactor}setLocalContrastAdaptationFactor(e){this.localContrastAdaptationFactor=e}get edgeDetectionThreshold(){return Number(this.defines.EDGE_THRESHOLD)}set edgeDetectionThreshold(e){this.defines.EDGE_THRESHOLD=e.toFixed("6"),this.defines.DEPTH_THRESHOLD=(e*.1).toFixed("6"),this.needsUpdate=!0}getEdgeDetectionThreshold(){return this.edgeDetectionThreshold}setEdgeDetectionThreshold(e){this.edgeDetectionThreshold=e}get predicationMode(){return Number(this.defines.PREDICATION_MODE)}set predicationMode(e){this.defines.PREDICATION_MODE=e.toFixed(0),this.needsUpdate=!0}getPredicationMode(){return this.predicationMode}setPredicationMode(e){this.predicationMode=e}set predicationBuffer(e){this.uniforms.predicationBuffer.value=e}setPredicationBuffer(e){this.uniforms.predicationBuffer.value=e}get predicationThreshold(){return Number(this.defines.PREDICATION_THRESHOLD)}set predicationThreshold(e){this.defines.PREDICATION_THRESHOLD=e.toFixed("6"),this.needsUpdate=!0}getPredicationThreshold(){return this.predicationThreshold}setPredicationThreshold(e){this.predicationThreshold=e}get predicationScale(){return Number(this.defines.PREDICATION_SCALE)}set predicationScale(e){this.defines.PREDICATION_SCALE=e.toFixed("6"),this.needsUpdate=!0}getPredicationScale(){return this.predicationScale}setPredicationScale(e){this.predicationScale=e}get predicationStrength(){return Number(this.defines.PREDICATION_STRENGTH)}set predicationStrength(e){this.defines.PREDICATION_STRENGTH=e.toFixed("6"),this.needsUpdate=!0}getPredicationStrength(){return this.predicationStrength}setPredicationStrength(e){this.predicationStrength=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},p4=`#define sampleLevelZeroOffset(t, coord, offset) texture2D(t, coord + offset * texelSize)
#if __VERSION__ < 300
#define round(v) floor(v + 0.5)
#endif
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
uniform lowp sampler2D areaTexture;uniform lowp sampler2D searchTexture;uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}vec2 decodeDiagBilinearAccess(in vec2 e){e.r=e.r*abs(5.0*e.r-5.0*0.75);return round(e);}vec4 decodeDiagBilinearAccess(in vec4 e){e.rb=e.rb*abs(5.0*e.rb-5.0*0.75);return round(e);}vec2 searchDiag1(const in vec2 texCoord,const in vec2 dir,out vec2 e){vec4 coord=vec4(texCoord,-1.0,1.0);vec3 t=vec3(texelSize,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(coord.z<float(MAX_SEARCH_STEPS_DIAG_INT-1)&&coord.w>0.9)){break;}coord.xyz=t*vec3(dir,1.0)+coord.xyz;e=texture2D(inputBuffer,coord.xy).rg;coord.w=dot(e,vec2(0.5));}return coord.zw;}vec2 searchDiag2(const in vec2 texCoord,const in vec2 dir,out vec2 e){vec4 coord=vec4(texCoord,-1.0,1.0);coord.x+=0.25*texelSize.x;vec3 t=vec3(texelSize,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(coord.z<float(MAX_SEARCH_STEPS_DIAG_INT-1)&&coord.w>0.9)){break;}coord.xyz=t*vec3(dir,1.0)+coord.xyz;e=texture2D(inputBuffer,coord.xy).rg;e=decodeDiagBilinearAccess(e);coord.w=dot(e,vec2(0.5));}return coord.zw;}vec2 areaDiag(const in vec2 dist,const in vec2 e,const in float offset){vec2 texCoord=vec2(AREATEX_MAX_DISTANCE_DIAG,AREATEX_MAX_DISTANCE_DIAG)*e+dist;texCoord=AREATEX_PIXEL_SIZE*texCoord+0.5*AREATEX_PIXEL_SIZE;texCoord.x+=0.5;texCoord.y+=AREATEX_SUBTEX_SIZE*offset;return texture2D(areaTexture,texCoord).rg;}vec2 calculateDiagWeights(const in vec2 texCoord,const in vec2 e,const in vec4 subsampleIndices){vec2 weights=vec2(0.0);vec4 d;vec2 end;if(e.r>0.0){d.xz=searchDiag1(texCoord,vec2(-1.0,1.0),end);d.x+=float(end.y>0.9);}else{d.xz=vec2(0.0);}d.yw=searchDiag1(texCoord,vec2(1.0,-1.0),end);if(d.x+d.y>2.0){vec4 coords=vec4(-d.x+0.25,d.x,d.y,-d.y-0.25)*texelSize.xyxy+texCoord.xyxy;vec4 c;c.xy=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(-1,0)).rg;c.zw=sampleLevelZeroOffset(inputBuffer,coords.zw,vec2(1,0)).rg;c.yxwz=decodeDiagBilinearAccess(c.xyzw);vec2 cc=vec2(2.0)*c.xz+c.yw;movec(bvec2(step(0.9,d.zw)),cc,vec2(0.0));weights+=areaDiag(d.xy,cc,subsampleIndices.z);}d.xz=searchDiag2(texCoord,vec2(-1.0,-1.0),end);if(sampleLevelZeroOffset(inputBuffer,texCoord,vec2(1,0)).r>0.0){d.yw=searchDiag2(texCoord,vec2(1.0),end);d.y+=float(end.y>0.9);}else{d.yw=vec2(0.0);}if(d.x+d.y>2.0){vec4 coords=vec4(-d.x,-d.x,d.y,d.y)*texelSize.xyxy+texCoord.xyxy;vec4 c;c.x=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(-1,0)).g;c.y=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(0,-1)).r;c.zw=sampleLevelZeroOffset(inputBuffer,coords.zw,vec2(1,0)).gr;vec2 cc=vec2(2.0)*c.xz+c.yw;movec(bvec2(step(0.9,d.zw)),cc,vec2(0.0));weights+=areaDiag(d.xy,cc,subsampleIndices.w).gr;}return weights;}float searchLength(const in vec2 e,const in float offset){vec2 scale=SEARCHTEX_SIZE*vec2(0.5,-1.0);vec2 bias=SEARCHTEX_SIZE*vec2(offset,1.0);scale+=vec2(-1.0,1.0);bias+=vec2(0.5,-0.5);scale*=1.0/SEARCHTEX_PACKED_SIZE;bias*=1.0/SEARCHTEX_PACKED_SIZE;return texture2D(searchTexture,scale*e+bias).r;}float searchXLeft(in vec2 texCoord,const in float end){vec2 e=vec2(0.0,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.x>end&&e.g>0.8281&&e.r==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(-2.0,0.0)*texelSize+texCoord;}float offset=-(255.0/127.0)*searchLength(e,0.0)+3.25;return texelSize.x*offset+texCoord.x;}float searchXRight(vec2 texCoord,const in float end){vec2 e=vec2(0.0,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.x<end&&e.g>0.8281&&e.r==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(2.0,0.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e,0.5)+3.25;return-texelSize.x*offset+texCoord.x;}float searchYUp(vec2 texCoord,const in float end){vec2 e=vec2(1.0,0.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.y>end&&e.r>0.8281&&e.g==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=-vec2(0.0,2.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e.gr,0.0)+3.25;return texelSize.y*offset+texCoord.y;}float searchYDown(vec2 texCoord,const in float end){vec2 e=vec2(1.0,0.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;i++){if(!(texCoord.y<end&&e.r>0.8281&&e.g==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(0.0,2.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e.gr,0.5)+3.25;return-texelSize.y*offset+texCoord.y;}vec2 area(const in vec2 dist,const in float e1,const in float e2,const in float offset){vec2 texCoord=vec2(AREATEX_MAX_DISTANCE)*round(4.0*vec2(e1,e2))+dist;texCoord=AREATEX_PIXEL_SIZE*texCoord+0.5*AREATEX_PIXEL_SIZE;texCoord.y=AREATEX_SUBTEX_SIZE*offset+texCoord.y;return texture2D(areaTexture,texCoord).rg;}void detectHorizontalCornerPattern(inout vec2 weights,const in vec4 texCoord,const in vec2 d){
#if !defined(DISABLE_CORNER_DETECTION)
vec2 leftRight=step(d.xy,d.yx);vec2 rounding=(1.0-CORNER_ROUNDING_NORM)*leftRight;rounding/=leftRight.x+leftRight.y;vec2 factor=vec2(1.0);factor.x-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(0,1)).r;factor.x-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,1)).r;factor.y-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(0,-2)).r;factor.y-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,-2)).r;weights*=clamp(factor,0.0,1.0);
#endif
}void detectVerticalCornerPattern(inout vec2 weights,const in vec4 texCoord,const in vec2 d){
#if !defined(DISABLE_CORNER_DETECTION)
vec2 leftRight=step(d.xy,d.yx);vec2 rounding=(1.0-CORNER_ROUNDING_NORM)*leftRight;rounding/=leftRight.x+leftRight.y;vec2 factor=vec2(1.0);factor.x-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(1,0)).g;factor.x-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,1)).g;factor.y-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(-2,0)).g;factor.y-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(-2,1)).g;weights*=clamp(factor,0.0,1.0);
#endif
}void main(){vec4 weights=vec4(0.0);vec4 subsampleIndices=vec4(0.0);vec2 e=texture2D(inputBuffer,vUv).rg;if(e.g>0.0){
#if !defined(DISABLE_DIAG_DETECTION)
weights.rg=calculateDiagWeights(vUv,e,subsampleIndices);if(weights.r==-weights.g){
#endif
vec2 d;vec3 coords;coords.x=searchXLeft(vOffset[0].xy,vOffset[2].x);coords.y=vOffset[1].y;d.x=coords.x;float e1=texture2D(inputBuffer,coords.xy).r;coords.z=searchXRight(vOffset[0].zw,vOffset[2].y);d.y=coords.z;d=round(resolution.xx*d+-vPixCoord.xx);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.zy,vec2(1,0)).r;weights.rg=area(sqrtD,e1,e2,subsampleIndices.y);coords.y=vUv.y;detectHorizontalCornerPattern(weights.rg,coords.xyzy,d);
#if !defined(DISABLE_DIAG_DETECTION)
}else{e.r=0.0;}
#endif
}if(e.r>0.0){vec2 d;vec3 coords;coords.y=searchYUp(vOffset[1].xy,vOffset[2].z);coords.x=vOffset[0].x;d.x=coords.y;float e1=texture2D(inputBuffer,coords.xy).g;coords.z=searchYDown(vOffset[1].zw,vOffset[2].w);d.y=coords.z;d=round(resolution.yy*d-vPixCoord.yy);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.xz,vec2(0,1)).g;weights.ba=area(sqrtD,e1,e2,subsampleIndices.x);coords.x=vUv.x;detectVerticalCornerPattern(weights.ba,coords.xyxz,d);}gl_FragColor=weights;}`,v4="uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void main(){vUv=position.xy*0.5+0.5;vPixCoord=vUv*resolution;vOffset[0]=vUv.xyxy+texelSize.xyxy*vec4(-0.25,-0.125,1.25,-0.125);vOffset[1]=vUv.xyxy+texelSize.xyxy*vec4(-0.125,-0.25,-0.125,1.25);vOffset[2]=vec4(vOffset[0].xz,vOffset[1].yw)+vec4(-2.0,2.0,-2.0,2.0)*texelSize.xxyy*MAX_SEARCH_STEPS_FLOAT;gl_Position=vec4(position.xy,1.0,1.0);}",g4=class extends Ue{constructor(e=new ne,t=new ne){super({name:"SMAAWeightsMaterial",defines:{MAX_SEARCH_STEPS_INT:"16",MAX_SEARCH_STEPS_FLOAT:"16.0",MAX_SEARCH_STEPS_DIAG_INT:"8",MAX_SEARCH_STEPS_DIAG_FLOAT:"8.0",CORNER_ROUNDING:"25",CORNER_ROUNDING_NORM:"0.25",AREATEX_MAX_DISTANCE:"16.0",AREATEX_MAX_DISTANCE_DIAG:"20.0",AREATEX_PIXEL_SIZE:"(1.0 / vec2(160.0, 560.0))",AREATEX_SUBTEX_SIZE:"(1.0 / 7.0)",SEARCHTEX_SIZE:"vec2(66.0, 33.0)",SEARCHTEX_PACKED_SIZE:"vec2(64.0, 16.0)"},uniforms:{inputBuffer:new J(null),searchTexture:new J(null),areaTexture:new J(null),resolution:new J(t),texelSize:new J(e)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:p4,vertexShader:v4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get searchTexture(){return this.uniforms.searchTexture.value}set searchTexture(e){this.uniforms.searchTexture.value=e}get areaTexture(){return this.uniforms.areaTexture.value}set areaTexture(e){this.uniforms.areaTexture.value=e}setLookupTextures(e,t){this.searchTexture=e,this.areaTexture=t}get orthogonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_INT)}set orthogonalSearchSteps(e){const t=Math.min(Math.max(e,0),112);this.defines.MAX_SEARCH_STEPS_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setOrthogonalSearchSteps(e){this.orthogonalSearchSteps=e}get diagonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_DIAG_INT)}set diagonalSearchSteps(e){const t=Math.min(Math.max(e,0),20);this.defines.MAX_SEARCH_STEPS_DIAG_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_DIAG_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setDiagonalSearchSteps(e){this.diagonalSearchSteps=e}get diagonalDetection(){return this.defines.DISABLE_DIAG_DETECTION===void 0}set diagonalDetection(e){e?delete this.defines.DISABLE_DIAG_DETECTION:this.defines.DISABLE_DIAG_DETECTION="1",this.needsUpdate=!0}isDiagonalDetectionEnabled(){return this.diagonalDetection}setDiagonalDetectionEnabled(e){this.diagonalDetection=e}get cornerRounding(){return Number(this.defines.CORNER_ROUNDING)}set cornerRounding(e){const t=Math.min(Math.max(e,0),100);this.defines.CORNER_ROUNDING=t.toFixed("4"),this.defines.CORNER_ROUNDING_NORM=(t/100).toFixed("4"),this.needsUpdate=!0}setCornerRounding(e){this.cornerRounding=e}get cornerDetection(){return this.defines.DISABLE_CORNER_DETECTION===void 0}set cornerDetection(e){e?delete this.defines.DISABLE_CORNER_DETECTION:this.defines.DISABLE_CORNER_DETECTION="1",this.needsUpdate=!0}isCornerRoundingEnabled(){return this.cornerDetection}setCornerRoundingEnabled(e){this.cornerDetection=e}setSize(e,t){const a=this.uniforms;a.texelSize.value.set(1/e,1/t),a.resolution.value.set(e,t)}},V0="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAAeElEQVRYR+2XSwqAMAxEJ168ePEqwRSKhIIiuHjJqiU0gWE+1CQdApcVAMUAuARaMGCX1MIL/Ow13++9lW2s3mW9MWvsnWc/2fvGygwPAN4E8QzAA4CXAB6AHjG4JTHYI1ey3pcx6FHnEfhLDOIBKAmUBK6/ANUDTlROXAHd9EC1AAAAAElFTkSuQmCC",q0="data:image/png;base64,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",m4="uniform sampler2D weightMap;varying vec2 vOffset0;varying vec2 vOffset1;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){vec4 a;a.x=texture2D(weightMap,vOffset0).a;a.y=texture2D(weightMap,vOffset1).g;a.wz=texture2D(weightMap,uv).rb;vec4 color=inputColor;if(dot(a,vec4(1.0))>=1e-5){bool h=max(a.x,a.z)>max(a.y,a.w);vec4 blendingOffset=vec4(0.0,a.y,0.0,a.w);vec2 blendingWeight=a.yw;movec(bvec4(h),blendingOffset,vec4(a.x,0.0,a.z,0.0));movec(bvec2(h),blendingWeight,a.xz);blendingWeight/=dot(blendingWeight,vec2(1.0));vec4 blendingCoord=blendingOffset*vec4(texelSize,-texelSize)+uv.xyxy;color=blendingWeight.x*texture2D(inputBuffer,blendingCoord.xy);color+=blendingWeight.y*texture2D(inputBuffer,blendingCoord.zw);}outputColor=color;}",x4="varying vec2 vOffset0;varying vec2 vOffset1;void mainSupport(const in vec2 uv){vOffset0=uv+texelSize*vec2(1.0,0.0);vOffset1=uv+texelSize*vec2(0.0,1.0);}",b4=class extends Kr{constructor({blendFunction:e=ce.SRC,preset:t=Uo.MEDIUM,edgeDetectionMode:a=N1.COLOR,predicationMode:o=f4.DISABLED}={}){super("SMAAEffect",m4,{vertexShader:x4,blendFunction:e,attributes:la.CONVOLUTION|la.DEPTH,uniforms:new Map([["weightMap",new J(null)]])});let s,r;arguments.length>1&&(s=arguments[0],r=arguments[1],arguments.length>2&&(t=arguments[2]),arguments.length>3&&(a=arguments[3])),this.renderTargetEdges=new Oe(1,1,{depthBuffer:!1}),this.renderTargetEdges.texture.name="SMAA.Edges",this.renderTargetWeights=this.renderTargetEdges.clone(),this.renderTargetWeights.texture.name="SMAA.Weights",this.uniforms.get("weightMap").value=this.renderTargetWeights.texture,this.clearPass=new mi(!0,!1,!1),this.clearPass.overrideClearColor=new ot(0),this.clearPass.overrideClearAlpha=1,this.edgeDetectionPass=new Q0(new u4),this.edgeDetectionMaterial.edgeDetectionMode=a,this.edgeDetectionMaterial.predicationMode=o,this.weightsPass=new Q0(new g4);const n=new gc;n.onLoad=()=>{const i=new Er(s);i.name="SMAA.Search",i.magFilter=rt,i.minFilter=rt,i.generateMipmaps=!1,i.needsUpdate=!0,i.flipY=!0,this.weightsMaterial.searchTexture=i;const l=new Er(r);l.name="SMAA.Area",l.magFilter=Ge,l.minFilter=Ge,l.generateMipmaps=!1,l.needsUpdate=!0,l.flipY=!1,this.weightsMaterial.areaTexture=l,this.dispatchEvent({type:"load"})},n.itemStart("search"),n.itemStart("area"),s!==void 0&&r!==void 0?(n.itemEnd("search"),n.itemEnd("area")):typeof Image<"u"&&(s=new Image,r=new Image,s.addEventListener("load",()=>n.itemEnd("search")),r.addEventListener("load",()=>n.itemEnd("area")),s.src=V0,r.src=q0),this.applyPreset(t)}get edgesTexture(){return this.renderTargetEdges.texture}getEdgesTexture(){return this.edgesTexture}get weightsTexture(){return this.renderTargetWeights.texture}getWeightsTexture(){return this.weightsTexture}get edgeDetectionMaterial(){return this.edgeDetectionPass.fullscreenMaterial}get colorEdgesMaterial(){return this.edgeDetectionMaterial}getEdgeDetectionMaterial(){return this.edgeDetectionMaterial}get weightsMaterial(){return this.weightsPass.fullscreenMaterial}getWeightsMaterial(){return this.weightsMaterial}setEdgeDetectionThreshold(e){this.edgeDetectionMaterial.edgeDetectionThreshold=e}setOrthogonalSearchSteps(e){this.weightsMaterial.orthogonalSearchSteps=e}applyPreset(e){const t=this.edgeDetectionMaterial,a=this.weightsMaterial;switch(e){case Uo.LOW:t.edgeDetectionThreshold=.15,a.orthogonalSearchSteps=4,a.diagonalDetection=!1,a.cornerDetection=!1;break;case Uo.MEDIUM:t.edgeDetectionThreshold=.1,a.orthogonalSearchSteps=8,a.diagonalDetection=!1,a.cornerDetection=!1;break;case Uo.HIGH:t.edgeDetectionThreshold=.1,a.orthogonalSearchSteps=16,a.diagonalSearchSteps=8,a.cornerRounding=25,a.diagonalDetection=!0,a.cornerDetection=!0;break;case Uo.ULTRA:t.edgeDetectionThreshold=.05,a.orthogonalSearchSteps=32,a.diagonalSearchSteps=16,a.cornerRounding=25,a.diagonalDetection=!0,a.cornerDetection=!0;break}}setDepthTexture(e,t=os){this.edgeDetectionMaterial.depthBuffer=e,this.edgeDetectionMaterial.depthPacking=t}update(e,t,a){this.clearPass.render(e,this.renderTargetEdges),this.edgeDetectionPass.render(e,t,this.renderTargetEdges),this.weightsPass.render(e,this.renderTargetEdges,this.renderTargetWeights)}setSize(e,t){this.edgeDetectionMaterial.setSize(e,t),this.weightsMaterial.setSize(e,t),this.renderTargetEdges.setSize(e,t),this.renderTargetWeights.setSize(e,t)}dispose(){const{searchTexture:e,areaTexture:t}=this.weightsMaterial;e!==null&&t!==null&&(e.dispose(),t.dispose()),super.dispose()}static get searchImageDataURL(){return V0}static get areaImageDataURL(){return q0}},w4=`#include <packing>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
uniform lowp sampler2D luminanceBuffer0;uniform lowp sampler2D luminanceBuffer1;uniform float minLuminance;uniform float deltaTime;uniform float tau;varying vec2 vUv;void main(){float l0=unpackRGBAToFloat(texture2D(luminanceBuffer0,vUv));
#if __VERSION__ < 300
float l1=texture2DLodEXT(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#else
float l1=textureLod(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#endif
l0=max(minLuminance,l0);l1=max(minLuminance,l1);float adaptedLum=l0+(l1-l0)*(1.0-exp(-deltaTime*tau));gl_FragColor=(adaptedLum==1.0)?vec4(1.0):packFloatToRGBA(adaptedLum);}`,y4=class extends Ue{constructor(){super({name:"AdaptiveLuminanceMaterial",defines:{MIP_LEVEL_1X1:"0.0"},uniforms:{luminanceBuffer0:new J(null),luminanceBuffer1:new J(null),minLuminance:new J(.01),deltaTime:new J(0),tau:new J(1)},extensions:{shaderTextureLOD:!0},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:w4,vertexShader:gi})}set luminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}setLuminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}set luminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}setLuminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}set mipLevel1x1(e){this.defines.MIP_LEVEL_1X1=e.toFixed(1),this.needsUpdate=!0}setMipLevel1x1(e){this.mipLevel1x1=e}set deltaTime(e){this.uniforms.deltaTime.value=e}setDeltaTime(e){this.uniforms.deltaTime.value=e}get minLuminance(){return this.uniforms.minLuminance.value}set minLuminance(e){this.uniforms.minLuminance.value=e}getMinLuminance(){return this.uniforms.minLuminance.value}setMinLuminance(e){this.uniforms.minLuminance.value=e}get adaptationRate(){return this.uniforms.tau.value}set adaptationRate(e){this.uniforms.tau.value=e}getAdaptationRate(){return this.uniforms.tau.value}setAdaptationRate(e){this.uniforms.tau.value=e}},A4=class extends St{constructor(e,{minLuminance:t=.01,adaptationRate:a=1}={}){super("AdaptiveLuminancePass"),this.fullscreenMaterial=new y4,this.needsSwap=!1,this.renderTargetPrevious=new Oe(1,1,{minFilter:rt,magFilter:rt,depthBuffer:!1}),this.renderTargetPrevious.texture.name="Luminance.Previous";const o=this.fullscreenMaterial;o.luminanceBuffer0=this.renderTargetPrevious.texture,o.luminanceBuffer1=e,o.minLuminance=t,o.adaptationRate=a,this.renderTargetAdapted=this.renderTargetPrevious.clone(),this.renderTargetAdapted.texture.name="Luminance.Adapted",this.copyPass=new L1(this.renderTargetPrevious,!1)}get texture(){return this.renderTargetAdapted.texture}getTexture(){return this.renderTargetAdapted.texture}set mipLevel1x1(e){this.fullscreenMaterial.mipLevel1x1=e}get adaptationRate(){return this.fullscreenMaterial.adaptationRate}set adaptationRate(e){this.fullscreenMaterial.adaptationRate=e}render(e,t,a,o,s){this.fullscreenMaterial.deltaTime=o,e.setRenderTarget(this.renderToScreen?null:this.renderTargetAdapted),e.render(this.scene,this.camera),this.copyPass.render(e,this.renderTargetAdapted)}},M4=`#include <tonemapping_pars_fragment>
uniform float whitePoint;
#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3
uniform float middleGrey;
#if TONE_MAPPING_MODE == 3
uniform lowp sampler2D luminanceBuffer;
#else
uniform float averageLuminance;
#endif
vec3 Reinhard2ToneMapping(vec3 color){color*=toneMappingExposure;float l=luminance(color);
#if TONE_MAPPING_MODE == 3
float lumAvg=unpackRGBAToFloat(texture2D(luminanceBuffer,vec2(0.5)));
#else
float lumAvg=averageLuminance;
#endif
float lumScaled=(l*middleGrey)/max(lumAvg,1e-6);float lumCompressed=lumScaled*(1.0+lumScaled/(whitePoint*whitePoint));lumCompressed/=(1.0+lumScaled);return clamp(lumCompressed*color,0.0,1.0);}
#elif TONE_MAPPING_MODE == 4
#define A 0.15
#define B 0.50
#define C 0.10
#define D 0.20
#define E 0.02
#define F 0.30
vec3 Uncharted2Helper(const in vec3 x){return((x*(A*x+C*B)+D*E)/(x*(A*x+B)+D*F))-E/F;}vec3 Uncharted2ToneMapping(vec3 color){color*=toneMappingExposure;return clamp(Uncharted2Helper(color)/Uncharted2Helper(vec3(whitePoint)),0.0,1.0);}
#endif
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3
outputColor=vec4(Reinhard2ToneMapping(inputColor.rgb),inputColor.a);
#elif TONE_MAPPING_MODE == 4
outputColor=vec4(Uncharted2ToneMapping(inputColor.rgb),inputColor.a);
#else
outputColor=vec4(toneMapping(inputColor.rgb),inputColor.a);
#endif
}`,S4=class extends Kr{constructor({blendFunction:e=ce.SRC,adaptive:t=!1,mode:a=t?mt.REINHARD2_ADAPTIVE:mt.AGX,resolution:o=256,maxLuminance:s=4,whitePoint:r=s,middleGrey:n=.6,minLuminance:i=.01,averageLuminance:l=1,adaptationRate:c=1}={}){super("ToneMappingEffect",M4,{blendFunction:e,uniforms:new Map([["luminanceBuffer",new J(null)],["maxLuminance",new J(s)],["whitePoint",new J(r)],["middleGrey",new J(n)],["averageLuminance",new J(l)]])}),this.renderTargetLuminance=new Oe(1,1,{minFilter:Xo,depthBuffer:!1}),this.renderTargetLuminance.texture.generateMipmaps=!0,this.renderTargetLuminance.texture.name="Luminance",this.luminancePass=new F1({renderTarget:this.renderTargetLuminance}),this.adaptiveLuminancePass=new A4(this.luminancePass.texture,{minLuminance:i,adaptationRate:c}),this.uniforms.get("luminanceBuffer").value=this.adaptiveLuminancePass.texture,this.resolution=o,this.mode=a}get mode(){return Number(this.defines.get("TONE_MAPPING_MODE"))}set mode(e){if(this.mode===e)return;const a=Os.replace(/\D+/g,"")>=168?"CineonToneMapping(texel)":"OptimizedCineonToneMapping(texel)";switch(this.defines.clear(),this.defines.set("TONE_MAPPING_MODE",e.toFixed(0)),e){case mt.LINEAR:this.defines.set("toneMapping(texel)","LinearToneMapping(texel)");break;case mt.REINHARD:this.defines.set("toneMapping(texel)","ReinhardToneMapping(texel)");break;case mt.CINEON:case mt.OPTIMIZED_CINEON:this.defines.set("toneMapping(texel)",a);break;case mt.ACES_FILMIC:this.defines.set("toneMapping(texel)","ACESFilmicToneMapping(texel)");break;case mt.AGX:this.defines.set("toneMapping(texel)","AgXToneMapping(texel)");break;case mt.NEUTRAL:this.defines.set("toneMapping(texel)","NeutralToneMapping(texel)");break;default:this.defines.set("toneMapping(texel)","texel");break}this.adaptiveLuminancePass.enabled=e===mt.REINHARD2_ADAPTIVE,this.setChanged()}getMode(){return this.mode}setMode(e){this.mode=e}get whitePoint(){return this.uniforms.get("whitePoint").value}set whitePoint(e){this.uniforms.get("whitePoint").value=e}get middleGrey(){return this.uniforms.get("middleGrey").value}set middleGrey(e){this.uniforms.get("middleGrey").value=e}get averageLuminance(){return this.uniforms.get("averageLuminance").value}set averageLuminance(e){this.uniforms.get("averageLuminance").value=e}get adaptiveLuminanceMaterial(){return this.adaptiveLuminancePass.fullscreenMaterial}getAdaptiveLuminanceMaterial(){return this.adaptiveLuminanceMaterial}get resolution(){return this.luminancePass.resolution.width}set resolution(e){const t=Math.max(0,Math.ceil(Math.log2(e))),a=Math.pow(2,t);this.luminancePass.resolution.setPreferredSize(a,a),this.adaptiveLuminanceMaterial.mipLevel1x1=t}getResolution(){return this.resolution}setResolution(e){this.resolution=e}get adaptive(){return this.mode===mt.REINHARD2_ADAPTIVE}set adaptive(e){this.mode=e?mt.REINHARD2_ADAPTIVE:mt.REINHARD2}get adaptationRate(){return this.adaptiveLuminanceMaterial.adaptationRate}set adaptationRate(e){this.adaptiveLuminanceMaterial.adaptationRate=e}get distinction(){return console.warn(this.name,"distinction was removed."),1}set distinction(e){console.warn(this.name,"distinction was removed.")}update(e,t,a){this.adaptiveLuminancePass.enabled&&(this.luminancePass.render(e,t),this.adaptiveLuminancePass.render(e,null,null,a))}initialize(e,t,a){this.adaptiveLuminancePass.initialize(e,t,a)}},D4=`#include <common>
#include <packing>
#include <dithering_pars_fragment>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#if DEPTH_PACKING == 3201
uniform lowp sampler2D depthBuffer;
#elif defined(GL_FRAGMENT_PRECISION_HIGH)
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;vec4 sRGBToLinear(const in vec4 value){return vec4(mix(pow(value.rgb*0.9478672986+vec3(0.0521327014),vec3(2.4)),value.rgb*0.0773993808,vec3(lessThanEqual(value.rgb,vec3(0.04045)))),value.a);}float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
float depth=unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
float depth=texture2D(depthBuffer,uv).r;
#endif
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER) || defined(LOG_DEPTH)
float d=pow(2.0,depth*log2(cameraFar+1.0))-1.0;float a=cameraFar/(cameraFar-cameraNear);float b=cameraFar*cameraNear/(cameraNear-cameraFar);depth=a+b/d;
#elif defined(USE_REVERSED_DEPTH_BUFFER)
depth=1.0-depth;
#endif
return depth;}float getViewZ(const in float depth){
#ifdef PERSPECTIVE_CAMERA
return perspectiveDepthToViewZ(depth,cameraNear,cameraFar);
#else
return orthographicDepthToViewZ(depth,cameraNear,cameraFar);
#endif
}vec3 RGBToHCV(const in vec3 RGB){vec4 P=mix(vec4(RGB.bg,-1.0,2.0/3.0),vec4(RGB.gb,0.0,-1.0/3.0),step(RGB.b,RGB.g));vec4 Q=mix(vec4(P.xyw,RGB.r),vec4(RGB.r,P.yzx),step(P.x,RGB.r));float C=Q.x-min(Q.w,Q.y);float H=abs((Q.w-Q.y)/(6.0*C+EPSILON)+Q.z);return vec3(H,C,Q.x);}vec3 RGBToHSL(const in vec3 RGB){vec3 HCV=RGBToHCV(RGB);float L=HCV.z-HCV.y*0.5;float S=HCV.y/(1.0-abs(L*2.0-1.0)+EPSILON);return vec3(HCV.x,S,L);}vec3 HueToRGB(const in float H){float R=abs(H*6.0-3.0)-1.0;float G=2.0-abs(H*6.0-2.0);float B=2.0-abs(H*6.0-4.0);return clamp(vec3(R,G,B),0.0,1.0);}vec3 HSLToRGB(const in vec3 HSL){vec3 RGB=HueToRGB(HSL.x);float C=(1.0-abs(2.0*HSL.z-1.0))*HSL.y;return(RGB-0.5)*C+HSL.z;}FRAGMENT_HEAD void main(){FRAGMENT_MAIN_UV vec4 color0=texture2D(inputBuffer,UV);vec4 color1=vec4(0.0);FRAGMENT_MAIN_IMAGE color0.a=clamp(color0.a,0.0,1.0);gl_FragColor=color0;
#ifdef ENCODE_OUTPUT
#include <colorspace_fragment>
#endif
#include <dithering_fragment>
}`,C4="uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;VERTEX_HEAD void main(){vUv=position.xy*0.5+0.5;VERTEX_MAIN_SUPPORT gl_Position=vec4(position.xy,1.0,1.0);}",T4=class extends Ue{constructor(e,t,a,o,s=!1){super({name:"EffectMaterial",defines:{THREE_REVISION:Os.replace(/\D+/g,""),DEPTH_PACKING:"0",ENCODE_OUTPUT:"1"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),resolution:new J(new ne),texelSize:new J(new ne),cameraNear:new J(.3),cameraFar:new J(1e3),aspect:new J(1),time:new J(0)},blending:Ca,toneMapped:!1,depthWrite:!1,depthTest:!1,dithering:s}),e&&this.setShaderParts(e),t&&this.setDefines(t),a&&this.setUniforms(a),this.copyCameraSettings(o)}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){this.uniforms.depthBuffer.value=e}get depthPacking(){return Number(this.defines.DEPTH_PACKING)}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=os){this.depthBuffer=e,this.depthPacking=t}setShaderData(e){this.setShaderParts(e.shaderParts),this.setDefines(e.defines),this.setUniforms(e.uniforms),this.setExtensions(e.extensions)}setShaderParts(e){return this.fragmentShader=D4.replace(ge.FRAGMENT_HEAD,e.get(ge.FRAGMENT_HEAD)||"").replace(ge.FRAGMENT_MAIN_UV,e.get(ge.FRAGMENT_MAIN_UV)||"").replace(ge.FRAGMENT_MAIN_IMAGE,e.get(ge.FRAGMENT_MAIN_IMAGE)||""),this.vertexShader=C4.replace(ge.VERTEX_HEAD,e.get(ge.VERTEX_HEAD)||"").replace(ge.VERTEX_MAIN_SUPPORT,e.get(ge.VERTEX_MAIN_SUPPORT)||""),this.needsUpdate=!0,this}setDefines(e){for(const t of e.entries())this.defines[t[0]]=t[1];return this.needsUpdate=!0,this}setUniforms(e){for(const t of e.entries())this.uniforms[t[0]]=t[1];return this}setExtensions(e){this.extensions={};for(const t of e)this.extensions[t]=!0;return this}get encodeOutput(){return this.defines.ENCODE_OUTPUT!==void 0}set encodeOutput(e){this.encodeOutput!==e&&(e?this.defines.ENCODE_OUTPUT="1":delete this.defines.ENCODE_OUTPUT,this.needsUpdate=!0)}isOutputEncodingEnabled(e){return this.encodeOutput}setOutputEncodingEnabled(e){this.encodeOutput=e}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}setDeltaTime(e){this.uniforms.time.value+=e}adoptCameraSettings(e){this.copyCameraSettings(e)}copyCameraSettings(e){e&&(this.uniforms.cameraNear.value=e.near,this.uniforms.cameraFar.value=e.far,e instanceof $n?this.defines.PERSPECTIVE_CAMERA="1":delete this.defines.PERSPECTIVE_CAMERA,this.needsUpdate=!0)}setSize(e,t){const a=this.uniforms;a.resolution.value.set(e,t),a.texelSize.value.set(1/e,1/t),a.aspect.value=e/t}static get Section(){return ge}};function Y0(e,t,a){for(const o of t){const s="$1"+e+o.charAt(0).toUpperCase()+o.slice(1),r=new RegExp("([^\\.])(\\b"+o+"\\b)","g");for(const n of a.entries())n[1]!==null&&a.set(n[0],n[1].replace(r,s))}}function E4(e,t,a){let o=t.getFragmentShader(),s=t.getVertexShader();const r=o!==void 0&&/mainImage/.test(o),n=o!==void 0&&/mainUv/.test(o);if(a.attributes|=t.getAttributes(),o===void 0)throw new Error(`Missing fragment shader (${t.name})`);if(n&&(a.attributes&la.CONVOLUTION)!==0)throw new Error(`Effects that transform UVs are incompatible with convolution effects (${t.name})`);if(!r&&!n)throw new Error(`Could not find mainImage or mainUv function (${t.name})`);{const i=/\w+\s+(\w+)\([\w\s,]*\)\s*{/g,l=a.shaderParts;let c=l.get(ge.FRAGMENT_HEAD)||"",f=l.get(ge.FRAGMENT_MAIN_UV)||"",d=l.get(ge.FRAGMENT_MAIN_IMAGE)||"",h=l.get(ge.VERTEX_HEAD)||"",u=l.get(ge.VERTEX_MAIN_SUPPORT)||"";const p=new Set,v=new Set;if(n&&(f+=`	${e}MainUv(UV);
`,a.uvTransformation=!0),s!==null&&/mainSupport/.test(s)){const m=/mainSupport *\([\w\s]*?uv\s*?\)/.test(s);u+=`	${e}MainSupport(`,u+=m?`vUv);
`:`);
`;for(const b of s.matchAll(/(?:varying\s+\w+\s+([\S\s]*?);)/g))for(const y of b[1].split(/\s*,\s*/))a.varyings.add(y),p.add(y),v.add(y);for(const b of s.matchAll(i))v.add(b[1])}for(const m of o.matchAll(i))v.add(m[1]);for(const m of t.defines.keys())v.add(m.replace(/\([\w\s,]*\)/g,""));for(const m of t.uniforms.keys())v.add(m);v.delete("while"),v.delete("for"),v.delete("if"),t.uniforms.forEach((m,b)=>a.uniforms.set(e+b.charAt(0).toUpperCase()+b.slice(1),m)),t.defines.forEach((m,b)=>a.defines.set(e+b.charAt(0).toUpperCase()+b.slice(1),m));const g=new Map([["fragment",o],["vertex",s]]);Y0(e,v,a.defines),Y0(e,v,g),o=g.get("fragment"),s=g.get("vertex");const x=t.blendMode;if(a.blendModes.set(x.blendFunction,x),r){t.inputColorSpace!==null&&t.inputColorSpace!==a.colorSpace&&(d+=t.inputColorSpace===at?`color0 = sRGBTransferOETF(color0);
	`:`color0 = sRGBToLinear(color0);
	`),t.outputColorSpace!==Ns?a.colorSpace=t.outputColorSpace:t.inputColorSpace!==null&&(a.colorSpace=t.inputColorSpace);const m=/MainImage *\([\w\s,]*?depth[\w\s,]*?\)/;d+=`${e}MainImage(color0, UV, `,(a.attributes&la.DEPTH)!==0&&m.test(o)&&(d+="depth, ",a.readDepth=!0),d+=`color1);
	`;const b=e+"BlendOpacity";a.uniforms.set(b,x.opacity),d+=`color0 = blend${x.blendFunction}(color0, color1, ${b});

	`,c+=`uniform float ${b};

`}if(c+=o+`
`,s!==null&&(h+=s+`
`),l.set(ge.FRAGMENT_HEAD,c),l.set(ge.FRAGMENT_MAIN_UV,f),l.set(ge.FRAGMENT_MAIN_IMAGE,d),l.set(ge.VERTEX_HEAD,h),l.set(ge.VERTEX_MAIN_SUPPORT,u),t.extensions!==null)for(const m of t.extensions)a.extensions.add(m)}}var j0=class extends St{constructor(e,...t){super("EffectPass"),this.fullscreenMaterial=new T4(null,null,null,e),this.listener=a=>this.handleEvent(a),this.effects=[],this.setEffects(t),this.skipRendering=!1,this.minTime=1,this.maxTime=Number.POSITIVE_INFINITY,this.timeScale=1}set mainScene(e){for(const t of this.effects)t.mainScene=e}set mainCamera(e){this.fullscreenMaterial.copyCameraSettings(e);for(const t of this.effects)t.mainCamera=e}get encodeOutput(){return this.fullscreenMaterial.encodeOutput}set encodeOutput(e){this.fullscreenMaterial.encodeOutput=e}get dithering(){return this.fullscreenMaterial.dithering}set dithering(e){const t=this.fullscreenMaterial;t.dithering=e,t.needsUpdate=!0}setEffects(e){for(const t of this.effects)t.removeEventListener("change",this.listener);this.effects=e.sort((t,a)=>a.attributes-t.attributes);for(const t of this.effects)t.addEventListener("change",this.listener)}updateMaterial(){const e=new h3;let t=0;for(const n of this.effects)if(n.blendMode.blendFunction===ce.DST)e.attributes|=n.getAttributes()&la.DEPTH;else{if((e.attributes&n.getAttributes()&la.CONVOLUTION)!==0)throw new Error(`Convolution effects cannot be merged (${n.name})`);E4("e"+t++,n,e)}let a=e.shaderParts.get(ge.FRAGMENT_HEAD),o=e.shaderParts.get(ge.FRAGMENT_MAIN_IMAGE),s=e.shaderParts.get(ge.FRAGMENT_MAIN_UV);const r=/\bblend\b/g;for(const n of e.blendModes.values())a+=n.getShaderCode().replace(r,`blend${n.blendFunction}`)+`
`;(e.attributes&la.DEPTH)!==0?(e.readDepth&&(o=`float depth = readDepth(UV);

	`+o),this.needsDepthTexture=this.getDepthTexture()===null):this.needsDepthTexture=!1,e.colorSpace===at&&(o+=`color0 = sRGBToLinear(color0);
	`),e.uvTransformation?(s=`vec2 transformedUv = vUv;
`+s,e.defines.set("UV","transformedUv")):e.defines.set("UV","vUv"),e.shaderParts.set(ge.FRAGMENT_HEAD,a),e.shaderParts.set(ge.FRAGMENT_MAIN_IMAGE,o),e.shaderParts.set(ge.FRAGMENT_MAIN_UV,s);for(const[n,i]of e.shaderParts)i!==null&&e.shaderParts.set(n,i.trim().replace(/^#/,`
#`));this.skipRendering=t===0,this.needsSwap=!this.skipRendering,this.fullscreenMaterial.setShaderData(e)}recompile(){this.updateMaterial()}getDepthTexture(){return this.fullscreenMaterial.depthBuffer}setDepthTexture(e,t=os){this.fullscreenMaterial.depthBuffer=e,this.fullscreenMaterial.depthPacking=t;for(const a of this.effects)a.setDepthTexture(e,t)}render(e,t,a,o,s){for(const r of this.effects)r.update(e,t,o);if(!this.skipRendering||this.renderToScreen){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,r.time+=o*this.timeScale,e.setRenderTarget(this.renderToScreen?null:a),e.render(this.scene,this.camera)}}setSize(e,t){this.fullscreenMaterial.setSize(e,t);for(const a of this.effects)a.setSize(e,t)}initialize(e,t,a){this.renderer=e;for(const o of this.effects)o.initialize(e,t,a);this.updateMaterial(),a!==void 0&&a!==jt&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}dispose(){super.dispose();for(const e of this.effects)e.removeEventListener("change",this.listener),e.dispose()}handleEvent(e){e.type==="change"&&this.recompile()}};function We(e){return e&&e.__esModule?e.default:e}class B4 extends Le{boundingSphere=new uo;constructor(){super(),this.setAttribute("position",new xe(new Float32Array([-1,-1,3,-1,-1,3]),2)),this.setAttribute("uv",new xe(new Float32Array([0,0,2,0,0,2]),2))}computeBoundingSphere(){}}const k4=new B4,R4=new Zo;class Na{constructor(t){this._mesh=new Je(k4,t),this._mesh.frustumCulled=!1}render(t){t.render(this._mesh,R4)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}dispose(){this._mesh.material.dispose(),this._mesh.geometry.dispose()}}const Fs=6,I4=4,P4={uniforms:{sceneDepth:{value:null},levels:{value:[]},baseSize:{value:new ne}},depthWrite:!1,depthTest:!1,vertexShader:`
    void main() {
        gl_Position = vec4(position, 1.0);
    }`,fragmentShader:`
    #define DEPTH_MIP_LEVELS ${Fs}
    uniform highp sampler2D sceneDepth;
    uniform vec4 levels[DEPTH_MIP_LEVELS];
    uniform vec2 baseSize;
    void main() {
        ivec2 atlasTexel = ivec2(gl_FragCoord.xy);
        float depth = 0.0;
        for (int level = DEPTH_MIP_LEVELS - 1; level >= 0; level--) {
            ivec2 texel = atlasTexel - ivec2(levels[level].xy);
            if (any(lessThan(texel, ivec2(0))) || any(greaterThanEqual(texel, ivec2(levels[level].zw)))) {
                continue;
            }
            // Level k + 1 texel (x, y) keeps level k texel (2x + (y & 1 ^ 1), 2y + (x & 1 ^ 1)).
            for (int below = level - 1; below >= -1; below--) {
                ivec2 belowSize = below < 0 ? ivec2(baseSize) : ivec2(levels[max(below, 0)].zw);
                texel = min(2 * texel + ivec2((texel.y & 1) ^ 1, (texel.x & 1) ^ 1), belowSize - 1);
            }
            depth = texelFetch(sceneDepth, texel, 0).x;
            break;
        }
        gl_FragColor = vec4(depth, 0.0, 0.0, 1.0);
    }`};class z4{constructor(){this.levels=Array.from({length:Fs},()=>new ye),this.baseSize=new ne,this.target=null,this.quad=new Na(new Ue(P4))}resize(t,a){if(t=Math.max(1,Math.floor(t)),a=Math.max(1,Math.floor(a)),this.target&&this.baseSize.x===t&&this.baseSize.y===a)return;this.baseSize.set(t,a);let o=t,s=a,r=0;for(let l=0;l<Fs;l++)o=Math.max(1,o>>1),s=Math.max(1,s>>1),l===0?this.levels[l].set(0,0,o,s):(this.levels[l].set(r,this.levels[0].w,o,s),r+=o);const n=Math.max(this.levels[0].z,r),i=this.levels[0].w+this.levels[1].w;this.target?.dispose(),this.target=new Oe(n,i,{type:go,format:Cs,minFilter:rt,magFilter:rt,depthBuffer:!1,generateMipmaps:!1})}update(t,a,o,s){this.resize(o,s);const r=this.quad.material.uniforms;r.sceneDepth.value=a,r.levels.value=this.levels,r.baseSize.value=this.baseSize,t.setRenderTarget(this.target),this.quad.render(t)}dispose(){this.target?.dispose(),this.target=null,this.quad.dispose()}}const L4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},sceneNormal:{value:null},projMat:{value:new Ae},viewMat:{value:new Ae},projViewMat:{value:new Ae},projectionMatrixInv:{value:new Ae},viewMatrixInv:{value:new Ae},cameraPos:{value:new K},resolution:{value:new ne},biasAdjustment:{value:new ne},time:{value:0},samples:{value:[]},bluenoise:{value:null},distanceFalloff:{value:1},radius:{value:5},near:{value:.1},far:{value:1e3},ortho:{value:!1},screenSpaceRadius:{value:!1},frame:{value:0},depthMipAtlas:{value:null},depthMipLevels:{value:[]}},depthWrite:!1,depthTest:!1,vertexShader:`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1);
}`,fragmentShader:`
    #define SAMPLES 16
    #define FSAMPLES 16.0
uniform sampler2D sceneDiffuse;
uniform highp sampler2D sceneNormal;
uniform highp sampler2D sceneDepth;
uniform mat4 projectionMatrixInv;
uniform mat4 viewMatrixInv;
uniform mat4 projMat;
uniform mat4 viewMat;
uniform mat4 projViewMat;
uniform vec3 cameraPos;
uniform vec2 resolution;
uniform vec2 biasAdjustment;
uniform float time;
uniform vec3[SAMPLES] samples;
uniform float radius;
uniform float distanceFalloff;
uniform float near;
uniform float far;
uniform float frame;
uniform bool ortho;
uniform bool screenSpaceRadius;
uniform sampler2D bluenoise;
#ifdef DEPTH_MIP
uniform highp sampler2D depthMipAtlas;
uniform vec4 depthMipLevels[${Fs}];
#endif
    varying vec2 vUv;
    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }
    highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
      return nearZ + (farZ - nearZ) * d;
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
      float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      /*return ortho ? linearize_depth_ortho(
        linDepth,
        nearZ,
        farZ
      ) :linearize_depth(linDepth, nearZ, farZ);*/
       #ifdef ORTHO

       return linearize_depth_ortho(d, nearZ, farZ);

        #else
        return linearize_depth(linDepth, nearZ, farZ);
        #endif
    }

    vec3 getWorldPosLog(vec3 posS) {
      vec2 uv = posS.xy;
      float z = posS.z;
      float nearZ =near;
      float farZ = far;
      float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
      vec4 wpos = projectionMatrixInv * clipVec;
      return wpos.xyz / wpos.w;
    }
    float depthToClipZ(float depth) {
      #ifdef REVERSEDEPTH
        return depth;
      #else
        return depth * 2.0 - 1.0;
      #endif
    }
    bool isBackgroundDepth(float depth) {
      #ifdef REVERSEDEPTH
        return depth == 0.0;
      #else
        return depth == 1.0;
      #endif
    }
    vec3 getWorldPos(float depth, vec2 coord) {
      #ifdef LOGDEPTH
        #ifndef ORTHO
          return getWorldPosLog(vec3(coord, depth));
        #endif
      #endif
      #ifdef ORTHO
        float z = depthToClipZ(depth);
        vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
        vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
        viewSpacePosition.xyz /= viewSpacePosition.w;
        return viewSpacePosition.xyz;
      #else
        vec2 ndc = coord * 2. - 1.;
        float ndcZ = depthToClipZ(depth);
        mat4 Q = projectionMatrixInv;
        vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
        float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
        return view * invW;
      #endif
  }

  vec3 computeNormal(vec3 worldPos, vec2 vUv) {
    ivec2 p = ivec2(vUv * resolution);
    float c0 = texelFetch(sceneDepth, p, 0).x;
    float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
    float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
    float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
    float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
    float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
    float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
    float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
    float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;

    float dl = abs((2.0 * l1 - l2) - c0);
    float dr = abs((2.0 * r1 - r2) - c0);
    float db = abs((2.0 * b1 - b2) - c0);
    float dt = abs((2.0 * t1 - t2) - c0);

    vec3 ce = getWorldPos(c0, vUv).xyz;

    vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                          : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
    vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                          : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;

    return normalize(cross(dpdx, dpdy));
}

mat3 makeRotationZ(float theta) {
	float c = cos(theta);
	float s = sin(theta);
	return mat3(c, - s, 0,
			s,  c, 0,
			0,  0, 1);
  }

void main() {
      vec4 diffuse = texture2D(sceneDiffuse, vUv);
      float depth = texture2D(sceneDepth, vUv).x;
      if (isBackgroundDepth(depth)) {
        gl_FragColor = vec4(vec3(1.0), 1.0);
        return;
      }
      vec3 worldPos = getWorldPos(depth, vUv);
      #ifdef HALFRES
        vec3 normal = texture2D(sceneNormal, vUv).rgb;
      #else
        vec3 normal = computeNormal(worldPos, vUv);
      #endif
      vec4 noise = texture2D(bluenoise, gl_FragCoord.xy / 128.0);
      vec2 harmoniousNumbers = vec2(
        1.618033988749895,
        1.324717957244746
      );
      noise.rg += harmoniousNumbers * frame;
      noise.rg = fract(noise.rg);
        vec3 helperVec = vec3(0.0, 1.0, 0.0);
        if (dot(helperVec, normal) > 0.99) {
          helperVec = vec3(1.0, 0.0, 0.0);
        }
        vec3 tangent = normalize(cross(helperVec, normal));
        vec3 bitangent = cross(normal, tangent);
        mediump mat3 tbn = mat3(tangent, bitangent, normal) *  makeRotationZ( noise.r * 3.1415962 * 2.0) ;

      mediump float occluded = 0.0;
      mediump float totalWeight = 0.0;
      float radiusToUse = screenSpaceRadius ? distance(
        worldPos,
        getWorldPos(depth, vUv +
          vec2(radius, 0.0) / resolution)
      ) : radius;
      float distanceFalloffToUse =screenSpaceRadius ?
          radiusToUse * distanceFalloff
      : radiusToUse * distanceFalloff * 0.2;
      float bias = (min(
        0.1,
        distanceFalloffToUse * 0.1
      ) / near) * fwidth(length(worldPos)) / radiusToUse;
      bias = biasAdjustment.x + biasAdjustment.y * bias;
      mediump float offsetMove = noise.g;
      mediump float offsetMoveInv = 1.0 / FSAMPLES;
      float farTimesNear = far * near;
      float farMinusNear = far - near;
      
      for(int i = 0; i < SAMPLES; i++) {
        mediump vec3 sampleDirection = tbn * samples[i];

        float moveAmt = fract(offsetMove);
        offsetMove += offsetMoveInv;
        vec3 samplePos = worldPos + radiusToUse * moveAmt * sampleDirection;
        vec4 offset = projMat * vec4(samplePos, 1.0);
        offset.xyz /= offset.w;
        offset.xy = offset.xy * 0.5 + 0.5;
        #ifndef REVERSEDEPTH
        offset.z = offset.z * 0.5 + 0.5;
        #endif
        
        // Every sample reads depth (clamped on screen) and off-screen ones are dropped with a
        // select, not a branch, so the compiler can issue all depth reads up front.
        bool insideScreen = all(greaterThan(offset.xyz * (1.0 - offset.xyz), vec3(0.0)));
        {
          vec2 sampleUv = clamp(offset.xy, 0.0, 1.0);
          #ifdef DEPTH_MIP
          // Far samples read a coarser depth level (see DepthMipAtlas.js) to stay in cache.
          vec2 screenDelta = (offset.xy - vUv) * resolution;
          int mipLevel = int(clamp(
            floor(0.5 * log2(max(dot(screenDelta, screenDelta), 1.0))) - ${I4}.0,
            0.0,
            ${Fs}.0
          ));
          float sampleDepth;
          if (mipLevel == 0) {
            sampleDepth = textureLod(sceneDepth, sampleUv, 0.0).x;
          } else {
            vec4 level = depthMipLevels[mipLevel - 1];
            ivec2 texel = min(ivec2(sampleUv * level.zw), ivec2(level.zw) - 1);
            sampleDepth = texelFetch(depthMipAtlas, ivec2(level.xy) + texel, 0).x;
          }
          #else
          float sampleDepth = textureLod(sceneDepth, sampleUv, 0.0).x;
          #endif

          /*#ifdef LOGDEPTH
          float distSample = linearize_depth_log(sampleDepth, near, far);
      #else
          #ifdef ORTHO
              float distSample = near + farMinusNear * sampleDepth;
          #else
              float distSample = (farTimesNear) / (far - sampleDepth * farMinusNear);
          #endif
      #endif*/
      #ifdef REVERSEDEPTH
          float distSample = -getWorldPos(sampleDepth, offset.xy).z;
      #else
        #ifdef ORTHO
          float distSample = near + sampleDepth * farMinusNear;
        #else
          #ifdef LOGDEPTH
              float distSample = linearize_depth_log(sampleDepth, near, far);
          #else
              float distSample = (farTimesNear) / (far - sampleDepth * farMinusNear);
          #endif
        #endif
      #endif
      
      #ifdef REVERSEDEPTH
          float distWorld = -samplePos.z;
      #else
        #ifdef ORTHO
          float distWorld = near + offset.z * farMinusNear;
        #else
          float distWorld = (farTimesNear) / (far - offset.z * farMinusNear);
        #endif
      #endif
          
          mediump float rangeCheck = smoothstep(0.0, 1.0, distanceFalloffToUse / (abs(distSample - distWorld)));
          vec2 diff = gl_FragCoord.xy - floor(offset.xy * resolution);
          occluded += insideScreen ? rangeCheck * float(distSample != distWorld) * float(sampleDepth != depth) * step(distSample + bias, distWorld) * step(
            1.0,
            dot(diff, diff)
          ) : 0.0;
          
          totalWeight += insideScreen ? 1.0 : 0.0;
        }
      }
      float occ = clamp(1.0 - occluded / (totalWeight == 0.0 ? 1.0 : totalWeight), 0.0, 1.0);
      gl_FragColor = vec4(occ, 0.5 + 0.5 * normal);
}`},F4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},transparencyDWFalse:{value:null},transparencyDWTrue:{value:null},transparencyDWTrueDepth:{value:null},transparencyAware:{value:!1},projMat:{value:new Ae},viewMat:{value:new Ae},projectionMatrixInv:{value:new Ae},resolution:{value:new ne},color:{value:new K(0,0,0)},blueNoise:{value:null},downsampledDepth:{value:null},time:{value:0},intensity:{value:5},renderMode:{value:0},gammaCorrection:{value:!1},ortho:{value:!1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1},radius:{value:0},distanceFalloff:{value:1},fog:{value:!1},fogExp:{value:!1},fogDensity:{value:0},fogNear:{value:1/0},fogFar:{value:1/0},colorMultiply:{value:!0},aoTones:{value:0}},depthWrite:!1,depthTest:!1,vertexShader:`
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = vec4(position, 1);
		}`,fragmentShader:`
		uniform sampler2D sceneDiffuse;
    uniform highp sampler2D sceneDepth;
    uniform highp sampler2D downsampledDepth;
    uniform highp sampler2D transparencyDWFalse;
    uniform highp sampler2D transparencyDWTrue;
    uniform highp sampler2D transparencyDWTrueDepth;
    uniform sampler2D tDiffuse;
    uniform sampler2D blueNoise;
    uniform vec2 resolution;
    uniform vec3 color;
    uniform mat4 projectionMatrixInv;
    uniform float intensity;
    uniform float renderMode;
    uniform float near;
    uniform float far;
    uniform float aoTones;
    uniform bool gammaCorrection;
    uniform bool ortho;
    uniform bool screenSpaceRadius;
    uniform bool fog;
    uniform bool fogExp;
    uniform bool colorMultiply;
    uniform bool transparencyAware;
    uniform float fogDensity;
    uniform float fogNear;
    uniform float fogFar;
    uniform float radius;
    uniform float distanceFalloff;
    varying vec2 vUv;
    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }
    highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
      return nearZ + (farZ - nearZ) * d;
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
      float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      return ortho ? linearize_depth_ortho(
        linDepth,
        nearZ,
        farZ
      ) :linearize_depth(linDepth, nearZ, farZ);
    }
    vec3 getWorldPosLog(vec3 posS) {
        vec2 uv = posS.xy;
        float z = posS.z;
        float nearZ =near;
        float farZ = far;
        float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
        float a = farZ / (farZ - nearZ);
        float b = farZ * nearZ / (nearZ - farZ);
        float linDepth = a + b / depth;
        vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
        vec4 wpos = projectionMatrixInv * clipVec;
        return wpos.xyz / wpos.w;
      }
      float depthToClipZ(float depth) {
        #ifdef REVERSEDEPTH
          return depth;
        #else
          return depth * 2.0 - 1.0;
        #endif
      }
      bool isBackgroundDepth(float depth) {
        #ifdef REVERSEDEPTH
          return depth == 0.0;
        #else
          return depth == 1.0;
        #endif
      }
      vec3 getWorldPos(float depth, vec2 coord) {
        #ifdef LOGDEPTH
          #ifndef ORTHO
            return getWorldPosLog(vec3(coord, depth));
          #endif
        #endif
      //  }
        #ifdef ORTHO
          float z = depthToClipZ(depth);
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        #else
          vec2 ndc = coord * 2. - 1.;
          float ndcZ = depthToClipZ(depth);
          mat4 Q = projectionMatrixInv;
          vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
          float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
          return view * invW;
        #endif
    }
  
    vec3 computeNormal(vec3 worldPos, vec2 vUv) {
      ivec2 p = ivec2(vUv * resolution);
      float c0 = texelFetch(sceneDepth, p, 0).x;
      float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
      float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
      float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
      float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
      float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
      float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
      float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
      float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;
  
      float dl = abs((2.0 * l1 - l2) - c0);
      float dr = abs((2.0 * r1 - r2) - c0);
      float db = abs((2.0 * b1 - b2) - c0);
      float dt = abs((2.0 * t1 - t2) - c0);
  
      vec3 ce = getWorldPos(c0, vUv).xyz;
  
      vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                            : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
      vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                            : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;
  
      return normalize(cross(dpdx, dpdy));
  }

#ifdef NEURAL_UPSAMPLE
    __N8AO_NEURAL_UPSAMPLE__
#endif
    #include <common>
    #include <dithering_pars_fragment>
    void main() {
        //vec4 texel = texture2D(tDiffuse, vUv);//vec3(0.0);
        vec4 sceneTexel = texture2D(sceneDiffuse, vUv);
        float depth = texture2D(sceneDepth, vUv).x;
        #ifdef HALFRES 
        vec4 texel = vec4(0.0);
        if (isBackgroundDepth(depth)) {
            texel = vec4(1.0, 0.0, 0.0, 1.0);
        } else {
        vec3 worldPos = getWorldPos(depth, vUv);
        vec3 normal = computeNormal(getWorldPos(depth, vUv), vUv);
       // vec4 texel = texture2D(tDiffuse, vUv);
       // Find closest depth;
       float totalWeight = 0.0;
       float radiusToUse = screenSpaceRadius ? distance(
        worldPos,
        getWorldPos(depth, vUv +
          vec2(radius, 0.0) / resolution)
      ) : radius;
      float distanceFalloffToUse =screenSpaceRadius ?
          radiusToUse * distanceFalloff
      : distanceFalloff;
#ifdef NEURAL_UPSAMPLE
        texel = vec4(neuralUpsample(worldPos, normal), 0.0, 0.0, 1.0);
#else
        ivec2 halfSize = textureSize(tDiffuse, 0);
        ivec2 base = min(ivec2(vUv * resolution * 0.5), halfSize - 1);
        for(int x = -1; x <= 1; x++) {
            for(int y = -1; y <= 1; y++) {
                ivec2 p = clamp(base + ivec2(x, y), ivec2(0), halfSize - 1);
                // Half-res depth and normals describe the half-res pixel's center.
                vec2 pUv = (vec2(p) + 0.5) / vec2(halfSize);
                float sampleDepth = texelFetch(downsampledDepth,p, 0).x;
                vec4 sampleInfo = texelFetch(tDiffuse, p, 0);
                // The AO target keeps only the normal's x and y (its alpha is the accumulation
                // weight), so z is rebuilt facing the camera.
                vec2 normalXY = sampleInfo.gb * 2.0 - 1.0;
                vec3 normalSample = vec3(normalXY, sqrt(max(1.0 - dot(normalXY, normalXY), 0.0)));
                vec3 worldPosSample = getWorldPos(sampleDepth, pUv);
                float tangentPlaneDist = abs(dot(worldPosSample - worldPos, normal));
                float rangeCheck = exp(-1.0 * tangentPlaneDist * (1.0 / distanceFalloffToUse)) * max(dot(normal, normalSample), 0.0);
                float weight = rangeCheck;
                totalWeight += weight;
                texel += sampleInfo * weight;
            }
        }
        if (totalWeight == 0.0) {
            texel = texture2D(tDiffuse, vUv);
        } else {
            texel /= totalWeight;
        }
#endif
    }
        #else
        vec4 texel = texture2D(tDiffuse, vUv);
        #endif

        #ifdef LOGDEPTH
        texel.r = clamp(texel.r, 0.0, 1.0);
        if (texel.r == 0.0) {
          texel.r = 1.0;
        }
        #endif
     
        float finalAo = pow(texel.r, intensity);
        if (aoTones > 0.0) {
            finalAo = ceil(finalAo * aoTones) / aoTones;
        }
        float fogFactor = 0.0;
        if (fog) {
            float fogDepth = -getWorldPos(depth, vUv).z;
            if (fogExp) {
                fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
            } else {
                fogFactor = smoothstep( fogNear, fogFar, fogDepth );
            }
        }
        if (transparencyAware) {
            float transparencyDWOff = texture2D(transparencyDWFalse, vUv).a;
            float transparencyDWOn = texture2D(transparencyDWTrue, vUv).a;
            float adjustmentFactorOff = transparencyDWOff;
            float depthSample = texture2D(sceneDepth, vUv).r;
            float trueDepthSample = texture2D(transparencyDWTrueDepth, vUv).r;
            float adjustmentFactorOn = (1.0 - transparencyDWOn) * (
                trueDepthSample == depthSample ? 1.0 : 0.0
            );
            float adjustmentFactor = max(adjustmentFactorOff, adjustmentFactorOn);
            finalAo = mix(finalAo, 1.0, adjustmentFactor);
        }
        finalAo = mix(finalAo, 1.0, fogFactor);
        vec3 aoApplied = color * mix(vec3(1.0), sceneTexel.rgb, float(colorMultiply));
        if (renderMode == 0.0) {
            gl_FragColor = vec4( mix(sceneTexel.rgb, aoApplied, 1.0 - finalAo), sceneTexel.a);
        } else if (renderMode == 1.0) {
            gl_FragColor = vec4( mix(vec3(1.0), aoApplied, 1.0 - finalAo), sceneTexel.a);
        } else if (renderMode == 2.0) {
            gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
        } else if (renderMode == 3.0) {
            if (vUv.x < 0.5) {
                gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
            } else if (abs(vUv.x - 0.5) < 1.0 / resolution.x) {
                gl_FragColor = vec4(1.0);
            } else {
                gl_FragColor = vec4( mix(sceneTexel.rgb, aoApplied, 1.0 - finalAo), sceneTexel.a);
            }
        } else if (renderMode == 4.0) {
            if (vUv.x < 0.5) {
                gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
            } else if (abs(vUv.x - 0.5) < 1.0 / resolution.x) {
                gl_FragColor = vec4(1.0);
            } else {
                gl_FragColor = vec4( mix(vec3(1.0), aoApplied, 1.0 - finalAo), sceneTexel.a);
            }
        }
        #include <dithering_fragment>
        if (gammaCorrection) {
            gl_FragColor = sRGBTransferOETF(gl_FragColor);
        }
    }
    `},N4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},projMat:{value:new Ae},viewMat:{value:new Ae},projectionMatrixInv:{value:new Ae},viewMatrixInv:{value:new Ae},cameraPos:{value:new K},resolution:{value:new ne},time:{value:0},r:{value:5},blueNoise:{value:null},radius:{value:12},worldRadius:{value:5},index:{value:0},poissonDisk:{value:[]},distanceFalloff:{value:1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = vec4(position, 1.0);
		}`,fragmentShader:`
		uniform sampler2D sceneDiffuse;
    uniform highp sampler2D sceneDepth;
    uniform sampler2D tDiffuse;
    uniform sampler2D blueNoise;
    uniform mat4 projectionMatrixInv;
    uniform mat4 viewMatrixInv;
    uniform vec2 resolution;
    uniform float r;
    uniform float radius;
     uniform float worldRadius;
    uniform float index;
     uniform float near;
     uniform float far;
     uniform float distanceFalloff;
    uniform bool screenSpaceRadius;
    varying vec2 vUv;

    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        highp float z_n = 2.0 * d - 1.0;
        return 2.0 * zNear * zFar / (zFar + zNear - z_n * (zFar - zNear));
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
     float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
     float a = farZ / (farZ - nearZ);
     float b = farZ * nearZ / (nearZ - farZ);
     float linDepth = a + b / depth;
     return linearize_depth(linDepth, nearZ, farZ);
   }
   highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
     return nearZ + (farZ - nearZ) * d;
   }
   float depthToClipZ(float depth) {
     #ifdef REVERSEDEPTH
       return depth;
     #else
       return depth * 2.0 - 1.0;
     #endif
   }
   bool isBackgroundDepth(float depth) {
     #ifdef REVERSEDEPTH
       return depth == 0.0;
     #else
       return depth == 1.0;
     #endif
   }
   vec3 getWorldPosLog(vec3 posS) {
     vec2 uv = posS.xy;
     float z = posS.z;
     float nearZ =near;
     float farZ = far;
     float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
     float a = farZ / (farZ - nearZ);
     float b = farZ * nearZ / (nearZ - farZ);
     float linDepth = a + b / depth;
     vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
     vec4 wpos = projectionMatrixInv * clipVec;
     return wpos.xyz / wpos.w;
   }
    vec3 getWorldPos(float depth, vec2 coord) {
     #ifdef LOGDEPTH
      #ifndef ORTHO
          return getWorldPosLog(vec3(coord, depth));
      #endif
     #endif
        
        #ifdef ORTHO
          float z = depthToClipZ(depth);
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        #else
          vec2 ndc = coord * 2. - 1.;
          float ndcZ = depthToClipZ(depth);
          mat4 Q = projectionMatrixInv;
          vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
          float invW = 1.0 / (Q[2][3] * ndcZ + Q[3][3]);
          return view * invW;
        #endif
    }

#ifdef NEURAL_DENOISE
    __N8AO_NEURAL_DENOISE__

    vec3 neuralSafeNormalize(vec3 value, vec3 fallback) {
        float lengthSquared = dot(value, value);
        return lengthSquared > 1e-12 ? value * inversesqrt(lengthSquared) : fallback;
    }

    mat3 neuralLocalFrame(vec3 inputNormal) {
        vec3 frameNormal = neuralSafeNormalize(inputNormal, vec3(0.0, 0.0, 1.0));
        vec3 helper = abs(frameNormal.z) < 0.999
            ? vec3(0.0, 0.0, 1.0)
            : vec3(0.0, 1.0, 0.0);
        vec3 tangent = neuralSafeNormalize(
            cross(helper, frameNormal),
            vec3(1.0, 0.0, 0.0)
        );
        vec3 bitangent = cross(frameNormal, tangent);
        return transpose(mat3(tangent, bitangent, frameNormal));
    }
#endif

    #include <common>
    #define NUM_SAMPLES __N8AO_DENOISE_SAMPLES__
    uniform vec2 poissonDisk[NUM_SAMPLES];
    void main() {
        const float pi = 3.14159;
        vec2 texelSize = vec2(1.0 / resolution.x, 1.0 / resolution.y);
        vec2 uv = vUv;
        vec4 data = texture2D(tDiffuse, vUv);
        float occlusion = data.r;
        float baseOcc = data.r;
        vec3 normal = data.gba * 2.0 - 1.0;
        float count = 1.0;
        float d = texture2D(sceneDepth, vUv).x;
        if (isBackgroundDepth(d)) {
          gl_FragColor = data;
          return;
        }
        vec3 worldPos = getWorldPos(d, vUv);
        float size = radius;
        float angle;
#ifdef NEURAL_DENOISE
        // The neural material is only bound for denoise iteration two.
        angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).z * PI2;
#else
        if (index == 0.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).w * PI2;
        } else if (index == 1.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).z * PI2;
        } else if (index == 2.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).y * PI2;
        } else {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).x * PI2;
        }
#endif

        mat2 rotationMatrix = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
        float radiusToUse = screenSpaceRadius ? distance(
          worldPos,
          getWorldPos(d, vUv +
            vec2(worldRadius, 0.0) / resolution)
        ) : worldRadius;
        float distanceFalloffToUse =screenSpaceRadius ?
        radiusToUse * distanceFalloff
    : radiusToUse * distanceFalloff * 0.2;

        float invDistance = (1.0 / distanceFalloffToUse);
#ifdef NEURAL_DENOISE
        vec3 neuralNormal = neuralSafeNormalize(normal, vec3(0.0, 0.0, 1.0));
        float neuralInverseRadius = 1.0 / max(radiusToUse, 1e-6);
        float neuralInverseDistance = 1.0 / max(distanceFalloffToUse, 1e-6);
        // View direction in the center's tangent frame, as in training.
        vec3 neuralView = neuralLocalFrame(normal)
            * neuralSafeNormalize(-worldPos, vec3(0.0, 0.0, 1.0));
        float neuralLogRadius = log(max(worldRadius, 1e-6));
        float neuralLogFalloff = log(max(distanceFalloff, 1e-6));
        // Queries come from the center's first-pass AO, which is known before the tap loop.
        float neuralToken[NEURAL_TOKEN_WIDTH];
        neuralEncodeCenter(float[6](
            baseOcc,
            neuralLogRadius,
            neuralLogFalloff,
            neuralView.x,
            neuralView.y,
            neuralView.z
        ), neuralToken);
        float neuralQueries[NEURAL_QUERY_WIDTH];
        neuralMakeQueries(neuralToken, neuralQueries);
        float neuralSummary[NEURAL_QUERY_WIDTH] = NEURAL_ZERO_SUMMARY;
        float neuralDenominator[NEURAL_QUERY_COUNT] = NEURAL_ZERO_DENOMINATOR;
#endif
        for(int i = 0; i < NUM_SAMPLES; i++) {
            vec2 offset = (rotationMatrix * poissonDisk[i]) * texelSize * size;
            vec4 dataSample = texture2D(tDiffuse, uv + offset);
            float occSample = dataSample.r;
            vec3 normalSample = dataSample.gba * 2.0 - 1.0;
            float dSample = texture2D(sceneDepth, uv + offset).x;
            vec3 worldPosSample = getWorldPos(dSample, uv + offset);
            float tangentPlaneDist = abs(dot(worldPosSample - worldPos, normal));
            float rangeCheck = float(!isBackgroundDepth(dSample)) * exp(-1.0 * tangentPlaneDist * invDistance ) * max(dot(normal, normalSample), 0.0);
            occlusion += occSample * rangeCheck;
            count += rangeCheck;
#ifdef NEURAL_DENOISE
            if (!isBackgroundDepth(dSample)) {
                vec3 neuralDelta = worldPosSample - worldPos;
                float neuralHeight = dot(neuralDelta, neuralNormal);
                neuralEncodeTap(float[5](
                    sqrt(max(dot(neuralDelta, neuralDelta) - neuralHeight * neuralHeight, 0.0))
                        * neuralInverseRadius,
                    neuralHeight * neuralInverseRadius,
                    dot(neuralSafeNormalize(normalSample, vec3(0.0, 0.0, 1.0)), neuralNormal),
                    occSample,
                    tangentPlaneDist * neuralInverseDistance
                ), neuralToken);
                neuralAttend(neuralToken, neuralQueries, neuralSummary, neuralDenominator);
            }
#endif
        }
        if (count > 0.0) {
          occlusion /= count;
        }
        occlusion = clamp(occlusion, 0.0, 1.0);
        if (occlusion == 0.0) {
          occlusion = 1.0;
        }
#ifdef NEURAL_DENOISE
        // The center token sees the final bilateral AO and is attended to last.
        neuralEncodeCenter(float[6](
            occlusion,
            neuralLogRadius,
            neuralLogFalloff,
            neuralView.x,
            neuralView.y,
            neuralView.z
        ), neuralToken);
        neuralAttend(neuralToken, neuralQueries, neuralSummary, neuralDenominator);
        occlusion = clamp(occlusion + neuralHead(neuralSummary, neuralDenominator), 0.0, 1.0);
#endif
        gl_FragColor = vec4(occlusion, 0.5 + 0.5 * normal);
    }
    `};var O1={};O1=JSON.parse('{"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.43783164,0.390473098,-0.366750836,0.457545847,1.24783957,0.00699784793],"globalFeatureInverseStandardDeviation":[10.7762499,1.88629949,1.64968634,3.29934478,3.21772695,4.03633451],"globalFeatureMean":[0.919787943,-0.511195958,0.0420053862,-0.00501916651,0.605369925,0.619415224],"globalWeights":[-0.498237908,0.00670673652,0.00152060343,0.00128561188,0.00402788538,0.00678816251,-0.0771772712,-0.0279826578,0.0977897272,0.00205942709,-0.0353725255,-0.182206243,0.190576792,-0.0336237699,-0.00070780341,0.0742666349,0.173491925,0.145801112,-0.329374939,-0.0119222291,-0.0662056282,0.0013825919,0.00677041663,0.0263287611,0.0992663652,0.0201859679,0.0383115783,-0.000026359543,-0.00154593715,-0.0176638458,0.0704428256,0.0043666712,0.0124633005,-0.0001957161,0.0172951035,0.0125593673],"headBias":[-0.18811132,0.0948965773,-0.150786236,-0.428572297,-0.00361282472,-0.0960760415],"headWeights":[-0.349779695,-0.677614272,-3.78093934,1.48417652,1.78316295,0.60994488,-0.288706988,0.444337457,-3.04828668,0.999919236,0.297454536,2.67425728,1.08167505,-0.211544037,1.94777036,-2.04720473,-1.61533034,-1.81531906,-0.268871456,-1.20682883,0.586696744,0.227941558,1.23713028,-0.84190625,0.180674821,0.381884187,0.599859357,0.418890119,-0.745973527,0.140275851,0.912337899,-0.469980091,-1.29117024,-0.33387661,-0.44176051,-0.569980681,-0.0321310423,-0.940412164,1.12141001,0.311931401,-0.0938786566,-0.372619629,-0.846192956,1.06840897,0.411292642,-0.28959462,0.549422562,0.665704966,-1.43473649,-0.926213086,-3.85320234,2.13647246,4.16946936,2.28430319,0.588012576,0.62458235,0.94133085,-0.169601411,0.492336214,-0.474020123,1.69022059,-0.638055801,-1.68348992,-1.15128028,-2.47793055,-1.34734607,0.529119134,-1.73358035,0.523224115,-0.403759301,3.13058639,0.303418279,-0.56067276,-1.78167748,-2.9246037,1.78488731,2.90296459,0.368824869,0.331644475,0.83219707,-0.573884368,-0.00551610626,-0.354529232,1.12002647,0.302889019,0.321854949,-2.37430382,-0.667644799,-1.48869014,-0.385823399,0.0377837978,-1.04985082,1.54539227,0.000523873721,2.00845528,-0.349108458,-0.870733619,-0.272413194,-1.36521316,1.2990303,1.95638001,-0.188038722,2.37597728,-0.85083878,4.10536909,-2.24729896,-2.61444163,-2.2991221,0.985709906,-0.822150469,1.76610732,0.471102774,-0.672168076,2.13004088,-2.19398046,1.77379632,-2.80547023,0.770871639,0.179960966,0.744262457,-0.174077839,-2.23472333,-0.768576086,1.2851423,0.0923231766,3.01212621,-3.76283717,0.036338076,-1.36663747,1.42400813,-0.524636805,1.24904919,3.52172256,0.470047891,4.02753925,-2.8899672,-0.43113178,-1.76285839,1.62054408,0.93694371,-0.310192972,-0.37270534,-0.217828333,-1.79468119],"headWidth":6,"keyProjectionWeights":[-3.33902812,-0.536267698,2.01714158,1.52569818,0.234675318,-0.0199190751,-0.522996366,0.777009666,-2.96427703,-1.68269777,-1.74668443,-1.21742725,-0.149665803,-0.253768742,-0.130375057,-2.44589424,2.78267646,0.564957738,-0.106041111,1.34391129,2.39121079,-1.09815037,-0.0162310768,-0.94102025,0.592346966,-0.877611339,0.822100461,-0.396209598,1.37087905,0.662701786,-0.33238855,1.07927334,1.17617404,2.15566349,0.447210789,-1.01478684],"name":"frame-invariant-w6-10m","outputBias":-0.000645435241,"outputWeights":[-0.372818261,-0.117125496,-0.0229131225,0.205260545,0.0575807579,0.0352538787],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.975692391,-0.855476856,-2.6112597,-1.33616245,0.3828471,3.75650811,-3.08311939,-0.183637097,0.799926639,5.05472469,-0.380684286,1.42757761,-0.550761044,-0.420882851,-2.77289224,0.530017316,0.332260936,6.08533239,-0.96134764,-0.0830586925,-3.43319321,1.98897922,0.527699769,10.3556395,3.0345726,-3.55960488,-1.13525546,-3.76720428,1.21770573,12.4426403,-2.60355425,-2.64093018,0.656545401,4.99599934,1.86864853,-6.22469091,-1.83889711,-0.437748134,0.187218606,4.74110746,2.51226878,8.91660213,-3.11046505,-0.588799357,-0.207253695,2.83699632,0.271253496,18.6212864,1.72839391,-1.38337183,1.96843684,-2.33901262,2.90269828,-1.4839524,-1.8591361,2.04251933,1.77161074,5.4193306,-1.36599183,-3.14757466,-0.182765603,1.29674315,-1.05521429,2.25401402,-0.206811205,-0.963144422,5.71507502,-5.14344263,-0.273849398,-4.3076787,6.69000673,3.99203897,0.315123528,-1.32465971,-3.10114861,-0.0378758125,1.19637573,4.44451952,-3.18032098,1.86546385,-2.12358069,4.2800293,-0.502741039,2.31843925,-6.06618166,2.66684651,4.63418913,9.45241642,-1.13186729,-1.45928359,4.54390574,-3.34962153,4.75198603,-6.77375507,2.47302985,12.7788935,3.34261918,-0.862356305,-1.74229538,-4.1722517,1.20036793,11.4210844,-0.552534938,0.389627963,3.99119306,2.24200583,-0.331534415,-5.28202963,0.189935967,0.173227698,2.12633395,0.24529539,-0.0643746853,3.959975,2.03217721,-1.84745824,0.705346525,-1.83792317,0.959801376,-2.78693771,1.99272621,-1.12983501,1.57759488,-5.68606377,0.390426129,1.56775129,-4.77044725,1.86877048,-1.27339029,8.22656536,-2.00721741,4.65022182,-0.240057006,-1.57647789,0.402640164,1.49630237,1.89653265,-2.45852304,1.37989998,-3.74320769,2.44625449,-2.83335567,6.08127356,-1.23896909],"summaryQueries":[0.105387516,0.454028875,-0.430081159,-0.00702179037,0.264354616,-0.228132203,-0.205108106,-0.776229739,-0.466881812,-0.23857826,0.0964843929,-0.13933751,-0.360518366,-0.146551028,0.245282218,0.021966394,0.156582892,-0.213874325,-0.596480668,-0.122390099,0.559692681,-0.455402851,-0.391503394,0.411942124],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.804488063,0.790003598,2.48642254,10.2363062,0.122284018],"tapFeatureMean":[0.467297286,0.156966567,0.804100096,0.919606507,1.74726188],"tapFeatureVersion":5,"tapInputBias":[0.0971546993,-0.196101248,-0.284570098,-0.523338139,0.00586045114,0.0224223025],"tapInputWeights":[0.00661610765,-0.472614795,-0.0546437837,-0.533988655,-1.52223134,-3.41688681,10.5672903,-0.0541227944,0.0142248608,-3.16285706,-0.262887836,-0.757909834,0.036780443,-0.0345010608,-2.91157413,-0.578761101,0.264023542,0.585413754,-0.157820433,-1.02857625,0.0244998131,0.0972569212,0.384179115,0.0317516029,-1.87528634,-2.34754252,11.6873474,-0.0754929557,-0.0365382731,-3.03491616],"tokenWidth":6,"valueProjectionWeights":[1.72991586,0.549711049,-3.3594563,-2.85523748,0.253419191,-1.82095242,1.27579415,0.107942834,-2.52012038,-1.24624097,-0.0739918947,1.59550142,0.0109700505,-0.268934995,0.866448998,0.158989862,0.0336840302,1.64906037,0.925075948,0.61349386,-3.0673039,-2.29413342,0.776243091,-0.186843738,0.648555934,-0.561347127,0.0298922714,-0.641319573,0.356067508,1.07836664,-0.447507739,-0.293157369,0.91070205,0.472602487,-1.01833785,0.504232585],"viewFeatures":true}');var U1={};U1=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.23487520217895508,0.48950883746147156,-0.30546849966049194,0.3173615634441376,0.40140286087989807,0.13670527935028076],"globalFeatureInverseStandardDeviation":[10.773446083068848,1.9641679525375366,1.6521402597427368,3.2980902194976807,3.2336764335632324,4.083446502685547,2.738823413848877],"globalFeatureMean":[0.9217362403869629,-0.4923144578933716,0.025043003261089325,-0.005237828008830547,0.6033159494400024,0.6232529282569885,2.4497241973876953],"globalWeights":[0.0254850871860981,-0.005317260976880789,-0.007180850952863693,-0.011134599335491657,0.16255147755146027,0.09508438408374786,-0.03838718682527542,-0.3525480031967163,-0.0013057778123766184,-0.16403229534626007,-0.0007288795313797891,0.037009816616773605,-0.009373570792376995,-0.01332339271903038,0.014168626628816128,-0.017612656578421593,-0.03153218328952789,-0.06766011565923691,0.0719003677368164,0.15814851224422455,0.0037323313299566507,-0.07866669446229935,0.06905446946620941,0.19048629701137543,0.02467098832130432,0.16497652232646942,-0.14165738224983215,0.09195740520954132,-0.35943859815597534,0.008146993815898895,0.0015961445169523358,0.0015487642958760262,0.01159310806542635,0.06655143946409225,0.005057391710579395,0.018260549753904343,0.033460550010204315,0.02979891747236252,0.0037130878772586584,0.04297925531864166,0.17526447772979736,0.009302761405706406],"headBias":[-0.49185827374458313,0.01934732310473919,0.0871024876832962,-0.21218806505203247,-0.602699875831604,-0.12136935442686081],"headWeights":[1.1111266613006592,-0.22586572170257568,0.7198730707168579,-1.0440499782562256,0.6581113338470459,-0.5818682909011841,-0.6787620186805725,-0.23400487005710602,1.6469072103500366,0.49851536750793457,-0.30568569898605347,-0.9663941264152527,0.5640100836753845,0.6568309664726257,-1.4944493770599365,-0.6121277809143066,0.026223815977573395,1.0962004661560059,-0.2954123020172119,-0.7416629195213318,-1.0015654563903809,0.1011672243475914,-0.2750880718231201,0.18900208175182343,1.8824331760406494,-0.26637592911720276,1.5055253505706787,-1.4948325157165527,0.7318506240844727,0.6958283185958862,-2.680665969848633,0.649141788482666,-0.4300307631492615,2.736664295196533,-2.1459434032440186,-0.18622294068336487,-0.15705765783786774,0.1756553202867508,-0.8836584687232971,-1.3167157173156738,0.48064854741096497,0.24636563658714294,0.8171942830085754,-0.96866375207901,-0.12311527878046036,0.08907859772443771,1.195731520652771,-0.6010469794273376,-0.31442177295684814,0.06256319582462311,-1.1403552293777466,1.0083950757980347,-0.576816201210022,-0.25378674268722534,0.6654301285743713,0.16491831839084625,-0.6477665305137634,-0.08394690603017807,-1.187951922416687,2.8633618354797363,-1.0537290573120117,-0.6821820735931396,-0.27677592635154724,-0.4933861494064331,0.21415925025939941,-0.6251292824745178,1.0035784244537354,0.8126304745674133,1.3597149848937988,-0.7649092674255371,1.516508936882019,-1.4109125137329102,-0.7758139967918396,-0.0921848714351654,-0.44705119729042053,0.5487695932388306,-0.3681693375110626,-0.3481566309928894,-3.7185323238372803,1.2142832279205322,-0.9279266595840454,2.0219886302948,0.7140060663223267,2.4866034984588623,2.372790575027466,-0.6958968639373779,0.3724961578845978,-0.9226368069648743,-1.1621181964874268,-1.0456132888793945,-0.3726767897605896,-0.6010353565216064,-0.5882084369659424,0.04617524892091751,-1.1128591299057007,-0.7252252697944641,0.13949793577194214,0.21132798492908478,-0.0711992084980011,-0.9696488380432129,0.810234785079956,-0.2613503932952881,-1.744551420211792,-1.3586777448654175,0.23254269361495972,2.1415467262268066,-1.0351390838623047,1.022532343864441,1.313363790512085,0.4526016414165497,-0.748141348361969,-1.034693956375122,0.25396692752838135,-0.07268429547548294,0.5651341676712036,0.349802166223526,0.82906174659729,-0.6540957689285278,1.0928452014923096,-0.6196309924125671,-2.2302732467651367,0.3302135467529297,-2.3436026573181152,2.132598876953125,-0.9235839247703552,-0.6759827136993408,2.1004369258880615,-1.3787437677383423,1.6141383647918701,-3.3350090980529785,3.1086294651031494,0.2884121239185333,0.6482406854629517,-0.13405828177928925,0.6876323819160461,1.7825440168380737,-0.6432068943977356,-0.7366701364517212,0.15928620100021362,1.4169843196868896,0.14321061968803406,-0.9000707268714905,-1.8254214525222778,0.9403988122940063],"headWidth":6,"keyProjectionWeights":[1.968758225440979,0.06029555946588516,1.6496589183807373,0.1969003528356552,0.5812652707099915,-0.49263983964920044,-1.4162286520004272,0.6467267870903015,0.9389017820358276,-0.5666568279266357,0.09210626035928726,0.0154453469440341,1.9790271520614624,-0.6524197459220886,0.3852829337120056,-1.0139862298965454,1.4543485641479492,-1.4742259979248047,0.8402373790740967,-1.6299901008605957,0.5867784023284912,0.180627703666687,0.055871233344078064,-0.4523128867149353,-0.5280774235725403,1.2441636323928833,-1.3873804807662964,0.446940541267395,-1.6125956773757935,0.6829583644866943,-0.19958287477493286,0.5077139139175415,1.8004628419876099,-1.0888164043426514,-2.082960844039917,1.764892339706421],"name":"low-end-ao4-8-taps2-8-w6-10m","outputBias":-0.00394976744428277,"outputWeights":[0.09832457453012466,-0.1482764333486557,-0.08873635530471802,-0.403469443321228,-0.07190576940774918,0.09040576219558716],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.7426049709320068,-0.5719303488731384,-3.193450927734375,-0.9577654600143433,0.40415704250335693,-6.56830358505249,-1.1922619342803955,2.4809250831604004,1.2940878868103027,3.264608383178711,-3.5458452701568604,1.3190993070602417,0.7067117691040039,0.32265281677246094,3.1459200382232666,-2.2284884452819824,1.82660710811615,-2.1711184978485107,-2.0983083248138428,-1.545684814453125,-0.24569042026996613,0.03336392343044281,-0.7557753324508667,-4.336874008178711,0.7772427201271057,1.1340705156326294,0.39808061718940735,-0.6557901501655579,-0.717821478843689,0.36376991868019104,-4.532812595367432,2.2300631999969482,-2.299959421157837,-0.1159333810210228,-1.139514684677124,2.038274049758911,-2.1567769050598145,-1.2255606651306152,-2.2613525390625,-0.06955213844776154,0.686713695526123,-2.4105632305145264,1.5480830669403076,0.08907312154769897,2.8444554805755615,0.7416970729827881,-0.2882023751735687,-0.07773427665233612,1.5392664670944214,1.045050024986267,1.26668119430542,-0.4849325120449066,0.35273799300193787,-0.03617783635854721,-0.13010932505130768,-1.1637448072433472,0.429253488779068,0.06385817378759384,0.2689800560474396,-1.339846134185791,-0.4639604985713959,1.805208683013916,0.8485044836997986,0.4042709171772003,-2.134558916091919,0.14060381054878235,0.7928856015205383,-0.014814537018537521,-0.7591497898101807,-0.09340336173772812,0.33959105610847473,0.3742930293083191,-1.9727059602737427,-0.8598183393478394,-1.752785086631775,0.2700415551662445,1.018426537513733,-2.5465080738067627,0.39994364976882935,-0.2866238057613373,1.853872537612915,-0.18617753684520721,0.3271365165710449,-0.4264972507953644,0.15499892830848694,0.7698414325714111,-2.9017550945281982,-0.3716241717338562,-0.46667245030403137,0.051073987036943436,0.25917312502861023,-0.4696865975856781,-1.3365131616592407,0.13455919921398163,0.09333230555057526,-0.7994267344474792,-1.4478063583374023,1.7429078817367554,0.47980016469955444,0.34636157751083374,-1.822554588317871,-1.5870182514190674,-0.9792371988296509,-0.2771056294441223,-3.4887828826904297,0.16184262931346893,0.11151053011417389,0.016441740095615387,0.4298795163631439,-0.012944431975483894,-2.3875114917755127,0.1880328208208084,-0.6474562883377075,-2.384657621383667,0.10586823523044586,0.09706966578960419,2.174907922744751,0.2628093659877777,-0.39121437072753906,0.8147315382957458,-0.21277876198291779,-0.3848346173763275,2.1808743476867676,-0.6166099309921265,1.595718502998352,0.0595792680978775,-0.6556687951087952,-1.1998558044433594,-1.393308401107788,0.17007943987846375,0.4996064305305481,0.14873987436294556,0.3305904269218445,0.3763549327850342,2.4247405529022217,-0.1099848523736,-0.4249989688396454,-1.2989078760147095,-0.6244494318962097,-0.6966514587402344,-3.378746509552002,-0.09526723623275757,0.9617002606391907,0.18756191432476044],"summaryQueries":[-1.3059139251708984,0.4513107240200043,-2.322615385055542,-0.4083015024662018,0.5291218757629395,-0.4556257128715515,-1.1942349672317505,0.32890892028808594,-0.21246710419654846,0.02615520730614662,0.20038092136383057,-0.6428561210632324,-0.34424054622650146,-0.26338937878608704,-0.0962071642279625,-0.018075427040457726,1.3589818477630615,-0.06518024206161499,-0.22449712455272675,0.1584227979183197,-0.4284190237522125,-0.6464412808418274,-0.17804966866970062,-0.6673154830932617],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.8376936316490173,0.8167747855186462,2.484034538269043,10.07677173614502,0.11785588413476944],"tapFeatureMean":[0.46911320090293884,0.15568889677524567,0.8032788038253784,0.9206308126449585,1.809395432472229],"tapFeatureVersion":5,"tapInputBias":[0.5654292702674866,0.7262413501739502,-1.026995301246643,-0.14545153081417084,0.08620049804449081,-0.32537832856178284],"tapInputWeights":[0.017292853444814682,0.769314169883728,-0.2591651678085327,-0.15575125813484192,0.7818280458450317,-0.8210893869400024,0.4458440840244293,-0.06454126536846161,0.030049528926610947,-0.8847028017044067,-0.10588371008634567,-7.126821517944336,0.036367520689964294,0.034571573138237,-1.8666346073150635,-2.680792808532715,2.527808666229248,0.06735005229711533,-0.004615016747266054,1.3495070934295654,-0.0020523848943412304,-2.1540005207061768,-0.04858970269560814,-0.7296149730682373,-1.3557016849517822,-1.03042733669281,-0.8479847311973572,-0.07003267109394073,-0.9329867959022522,-2.451733350753784],"tokenWidth":6,"valueProjectionWeights":[0.8635621070861816,-0.3634067177772522,1.4282466173171997,-0.16784507036209106,0.8722880482673645,-0.7474117279052734,-1.572554349899292,0.011807848699390888,0.14296934008598328,0.8244637250900269,-0.1024855449795723,0.3010793924331665,0.21295760571956635,-0.36780381202697754,1.778749942779541,0.27103766798973083,-0.1235288754105568,0.37399497628211975,1.1257693767547607,-0.9169410467147827,3.380439043045044,0.12439541518688202,-0.1989397555589676,-0.15462400019168854,1.5927190780639648,0.41355714201927185,-0.569654643535614,0.8420050144195557,-0.8163355588912964,0.333870530128479,1.0588184595108032,-1.1987265348434448,0.4775378108024597,-0.05230499058961868,1.1195310354232788,-0.7227171063423157],"viewFeatures":true}');var H1={};H1=JSON.parse('{"aoCountFeature":false,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.3415367603302002,0.4082188010215759,-0.16684558987617493,-0.09623096138238907,0.40162110328674316,0.6870759725570679],"globalFeatureInverseStandardDeviation":[14.32778263092041,1.884121298789978,1.652080774307251,3.365184783935547,3.1075286865234375,4.699100494384766],"globalFeatureMean":[0.9555400013923645,-0.5114423036575317,0.04568067193031311,0.001569038606248796,0.5547776818275452,0.6745914220809937],"globalWeights":[-0.22830034792423248,-0.051094744354486465,-0.344512015581131,0.007089327555149794,-0.043348051607608795,-0.09276396036148071,-0.05486375093460083,0.18106424808502197,0.1694583147764206,-0.023197153583168983,0.09547806531190872,0.05922706425189972,-0.15566955506801605,0.0845736637711525,0.11941134184598923,-0.01296475250273943,-0.09078185260295868,-0.4673057794570923,-0.07078322023153305,0.03164277970790863,0.02300436422228813,0.007936311885714531,0.031124748289585114,0.6225715279579163,0.1750756949186325,0.10866374522447586,0.08524356782436371,0.00658439751714468,-0.0668456107378006,-0.13015305995941162,0.3342185914516449,0.1907544583082199,0.20439626276493073,-0.018428325653076172,0.18159537017345428,0.22900885343551636],"halfResolution":true,"headBias":[-0.11416810005903244,0.07964055985212326,-0.06806863099336624,0.0038501343224197626,0.040354009717702866,0.06674038618803024],"headWeights":[-0.4640994369983673,0.018926702439785004,-0.13533449172973633,-0.22938643395900726,0.009525771252810955,-0.3001689016819,0.02202548086643219,0.2453767955303192,0.2933403551578522,0.24952922761440277,-0.7516289949417114,-0.01392917800694704,0.9657450914382935,1.0238590240478516,-0.36432692408561707,-0.06545613706111908,-0.16991490125656128,-0.4894498586654663,-0.3495199680328369,-0.6644460558891296,0.053451452404260635,-0.14739912748336792,0.14740459620952606,1.1581701040267944,-0.9495205879211426,0.30856919288635254,-0.8731852769851685,-0.5671781897544861,0.13287201523780823,-0.2512269616127014,1.2776426076889038,-0.07583127170801163,0.8658038973808289,0.6850570440292358,-0.47873616218566895,0.5940101146697998,-0.3332737684249878,0.5447549819946289,-0.559345543384552,-0.4433456063270569,-0.08191245049238205,-0.4857386350631714,0.235487699508667,-0.7909494042396545,0.661185622215271,-0.09463835507631302,0.4860266149044037,0.06314943730831146,-0.9830819964408875,0.06097106263041496,-0.3883771300315857,-1.0524128675460815,-0.0041238171979784966,-0.5205481052398682,-0.12415190041065216,0.1452372521162033,0.023789944127202034,1.2265452146530151,-0.43104827404022217,-0.2516288161277771,0.15755632519721985,0.11786606907844543,0.20667603611946106,-1.383582353591919,-0.1548992246389389,-0.26000967621803284,0.9690282940864563,-0.5563746094703674,0.43293341994285583,0.9071518778800964,0.69586580991745,0.49070027470588684,0.7428987622261047,-0.08652815222740173,0.7734517455101013,0.4622238278388977,-0.40358197689056396,-0.156002014875412,-0.7825685739517212,-0.23884020745754242,-0.5168832540512085,-0.5263991355895996,0.47761040925979614,0.6888848543167114,1.8525972366333008,0.40238267183303833,-0.10582409799098969,-1.480552315711975,1.047361135482788,-0.19110719859600067,-1.2935211658477783,0.14398373663425446,-0.24178177118301392,0.9450215101242065,-1.0469677448272705,-0.36496612429618835,0.15291893482208252,-0.23055820167064667,0.32076141238212585,-0.0033461370039731264,0.08584912866353989,-0.028479479253292084,-0.7471737265586853,-0.05064994469285011,0.3379823863506317,-0.25828948616981506,-0.6537284851074219,-0.694736123085022,0.4832485318183899,0.840389609336853,-0.45775526762008667,0.10633621364831924,-0.06729532778263092,-0.48524561524391174,0.08653950691223145,-0.44572219252586365,-0.10908707976341248,-0.03414439037442207,0.4199244976043701,1.0342738628387451,0.7314791679382324,-0.13269861042499542,0.4169081747531891,0.5329394340515137,0.0542592778801918,0.1498338282108307,-1.1465983390808105,0.09329517930746078,-0.9296138286590576,-1.5018470287322998,0.35964053869247437,-0.13306088745594025,0.21683169901371002,0.001978742890059948,-0.003005517413839698,0.08595708012580872,0.10927268117666245,0.14567796885967255,0.4596860706806183,-0.017128631472587585,0.4522404074668884,0.40431687235832214,-0.2267376035451889,-0.15480786561965942],"headWidth":6,"keyProjectionWeights":[1.0743968486785889,-0.31522753834724426,-0.13789422810077667,-0.6588653326034546,-0.07561295479536057,-0.9335454702377319,-0.01487213745713234,-1.3802809715270996,0.8195410370826721,1.102952241897583,-0.8498378396034241,0.706190288066864,-1.966288447380066,1.1210136413574219,-0.5516120791435242,-1.0897433757781982,1.0223802328109741,-1.3140889406204224,0.20167534053325653,0.9976780414581299,0.4491519331932068,-0.40820834040641785,0.8151915669441223,-0.7031775116920471,-0.23721280694007874,0.008917578496038914,-1.076572060585022,0.03306635841727257,-0.2085762768983841,-0.43795111775398254,0.09096845239400864,0.8193746209144592,0.09645097702741623,-0.5284878015518188,-0.6070249676704407,0.952181339263916],"name":"halfres-r24-w6-10m","outputBias":-0.001141887973062694,"outputWeights":[-0.08033348619937897,-0.11312445253133774,0.05444560572504997,0.05276890844106674,-0.06606808304786682,0.07891061902046204],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.8364990949630737,-3.0233566761016846,-0.3442854583263397,-1.083615779876709,1.6908210515975952,-0.9886903166770935,1.1950870752334595,0.6742460131645203,-0.6858260035514832,1.6143404245376587,3.0980851650238037,4.898868560791016,0.5032519102096558,-2.0328736305236816,0.0007768122013658285,-0.1973840743303299,2.993817090988159,-0.18793244659900665,-0.6154602766036987,-1.5944818258285522,0.3907843828201294,2.5655364990234375,-1.063948631286621,1.5036771297454834,-1.1844741106033325,-1.8838146924972534,0.6615119576454163,0.5850620269775391,-3.0083751678466797,0.9452061057090759,1.6498812437057495,-0.04793442785739899,-0.6147639155387878,-4.572556018829346,5.464226722717285,1.0062377452850342,0.6215742826461792,-0.7856212854385376,0.41761279106140137,0.1742991805076599,-1.1416757106781006,0.5232507586479187,1.8533458709716797,-0.46134254336357117,-0.436107337474823,0.508152186870575,2.248513698577881,1.1985458135604858,0.44868004322052,-0.4089008867740631,0.447164386510849,0.03767639771103859,0.8541422486305237,0.5278031826019287,0.561639130115509,-1.3058439493179321,0.24192160367965698,0.24033910036087036,0.5725159645080566,1.3959643840789795,-1.3122018575668335,0.684934675693512,0.3693007230758667,-0.02337006852030754,-0.002009764313697815,0.2245292216539383,1.8006508350372314,-0.9181729555130005,0.7256668210029602,-0.5521589517593384,-0.770067572593689,0.5162780284881592,-0.0628119558095932,-0.3567149341106415,0.4567009210586548,-0.09375373274087906,-1.1909592151641846,0.2829681932926178,0.3646962642669678,-0.35244184732437134,-0.7048134803771973,0.274361789226532,1.7396624088287354,0.9223706126213074,-0.07499420642852783,-0.06437613070011139,0.07612618058919907,-0.35587361454963684,-0.9122102856636047,0.38134026527404785,0.00507856672629714,-0.47192129492759705,-0.17764882743358612,-0.5668477416038513,1.3999978303909302,0.4975797235965729,-0.2864972651004791,0.28085026144981384,0.1488514244556427,-0.5350532531738281,-0.4610328674316406,0.3033447265625,1.2363266944885254,-0.5562520027160645,-0.666741132736206,-0.12524576485157013,0.530405580997467,0.3076270520687103,-0.25928106904029846,0.20386068522930145,0.11411076039075851,0.356564998626709,-1.474789023399353,-0.0022542462684214115,0.769967794418335,-0.21853111684322357,-0.16907602548599243,1.2655582427978516,2.348046064376831,0.9514631628990173,-0.002333088079467416,0.2552780508995056,0.07524729520082474,0.3060106039047241,-1.007356882095337,0.39073076844215393,-0.3431692123413086,-0.7208309769630432,-0.07652191072702408,0.8514524698257446,1.5842790603637695,0.7932853102684021,-0.49217814207077026,0.11068519949913025,0.4871797263622284,0.05158176273107529,1.0105245113372803,0.7907965779304504,-0.16744866967201233,0.20696884393692017,-1.7004191875457764,0.5724795460700989,-0.28956687450408936,-0.38299575448036194],"summaryQueries":[-0.6831215620040894,0.6311867833137512,-0.8240194320678711,-0.21020881831645966,0.37452322244644165,0.7811359763145447,-0.8128119111061096,-0.037001919001340866,0.6393308043479919,-0.30988550186157227,-0.293872594833374,-0.6090259552001953,-0.42756932973861694,0.12270799279212952,0.09413067996501923,0.13644303381443024,0.6673937439918518,-0.06420466303825378,-0.04550953954458237,0.7849200963973999,0.11615078151226044,-0.8335475325584412,-0.18970483541488647,-0.8479589223861694],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.129726529121399,1.0906636714935303,3.25871205329895,13.365403175354004,0.169048473238945],"tapFeatureMean":[0.393989235162735,0.02706373855471611,0.8846182823181152,0.9539855718612671,0.9779379367828369],"tapFeatureVersion":5,"tapInputBias":[-0.05968135967850685,0.40128645300865173,0.3676106631755829,0.43632081151008606,0.2667112648487091,-0.28360697627067566],"tapInputWeights":[0.1367875188589096,-0.11661709100008011,-0.3707384467124939,-0.08733858168125153,1.951775312423706,-2.295248031616211,3.7642486095428467,-0.14622488617897034,0.2124585211277008,-1.09938383102417,0.27411553263664246,-0.9121370315551758,0.2122669517993927,0.15696923434734344,-4.478344917297363,-3.043544054031372,1.72374427318573,-0.17449459433555603,0.22755563259124756,-1.3451639413833618,0.16430269181728363,-0.37391841411590576,-0.014916449785232544,-0.625052809715271,-1.0245423316955566,-0.9597188234329224,1.5213099718093872,0.1632615476846695,-0.42775213718414307,-0.5722843408584595],"tokenWidth":6,"valueProjectionWeights":[-0.5791106224060059,-0.5383517742156982,-0.42644476890563965,0.8547752499580383,0.13658058643341064,-0.6452930569648743,-0.34030798077583313,0.16021066904067993,-1.0805267095565796,0.5308062434196472,0.2891160547733307,-0.295070081949234,-0.30386441946029663,0.5528252124786377,0.3455732464790344,-0.6142981648445129,-0.011208402924239635,-0.3313365876674652,1.2750017642974854,-0.15464529395103455,0.45798465609550476,0.015851326286792755,-1.2394341230392456,1.51675283908844,0.7760326862335205,-1.568787693977356,0.698053240776062,0.8221307992935181,-0.3420703709125519,0.5127549171447754,-0.6207800507545471,0.027017507702112198,0.4534338414669037,-0.22769692540168762,-0.43250134587287903,0.6465526223182678],"viewFeatures":true}');var G1={};G1=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.3198130428791046,0.4621964693069458,0.11979507654905319,-0.3362836241722107,-0.03246693313121796,0.36117494106292725],"globalFeatureInverseStandardDeviation":[13.75318431854248,1.9015464782714844,1.5972281694412231,3.3482253551483154,3.1128716468811035,4.714102745056152,2.82527494430542],"globalFeatureMean":[0.9555054903030396,-0.5014526844024658,0.02391631156206131,0.002844449831172824,0.5547052025794983,0.6744586825370789,2.4688093662261963],"globalWeights":[-0.011659174226224422,0.03575826436281204,0.0659068375825882,-0.005945529788732529,0.09485199302434921,0.7067717909812927,-0.013656503520905972,0.10924661159515381,-0.0021182671189308167,0.0011400303337723017,-0.0005970761412754655,-0.014494558796286583,-0.05558965355157852,-0.009519142098724842,0.13093283772468567,-0.0008799858624115586,-0.06892896443605423,0.006082552019506693,-0.021069327369332314,-0.008815400302410126,-0.031907256692647934,1.0449752807617188,-0.06077992171049118,0.018840966746211052,-0.0030590512324124575,-0.02545272558927536,-0.06604462116956711,-0.01738095097243786,-0.3082149922847748,-0.12470187246799469,-0.3938072621822357,-0.006867499090731144,-0.0894615650177002,-0.1576204150915146,-0.06304008513689041,-0.02727997489273548,-0.09531105309724808,0.16344937682151794,-0.0011814470635727048,-0.11285676062107086,-0.20248013734817505,0.007925343699753284],"halfResolution":true,"headBias":[-0.005491150077432394,0.09067370742559433,0.38472336530685425,0.3219999670982361,-0.3463800251483917,0.1648607850074768],"headWeights":[0.12697002291679382,1.486151933670044,-0.6321180462837219,1.0358647108078003,0.19681382179260254,1.0987634658813477,-2.400468349456787,2.185788869857788,0.3948235809803009,-0.07627931237220764,1.1911675930023193,2.200221300125122,0.6626771092414856,-0.37286797165870667,-1.6102510690689087,0.040450505912303925,-0.7545972466468811,-2.2289867401123047,1.1527806520462036,-0.26928940415382385,0.6136049032211304,-1.1754579544067383,-0.4376399517059326,-0.5459316372871399,0.0010903991060331464,0.6588382124900818,-0.34718120098114014,-0.37239518761634827,0.024124285206198692,0.6609070301055908,-0.710561990737915,0.21747325360774994,0.6900713443756104,0.4795707166194916,0.3859097361564636,0.06570284813642502,0.3022500276565552,0.011044642888009548,-0.07519306242465973,-0.217575803399086,-0.7890531420707703,-0.7999507188796997,0.5893385410308838,-0.840714693069458,-0.12399818748235703,0.07027088850736618,0.12362434715032578,0.1724563091993332,-0.16638433933258057,0.479497492313385,-0.1266680806875229,0.07807710021734238,0.19778770208358765,0.9826390147209167,0.0045632487162947655,-0.9945358037948608,0.4166831076145172,-0.6617562174797058,0.435362845659256,-0.4251214265823364,0.042026881128549576,1.0004266500473022,-0.42482319474220276,0.10521756112575531,-0.6241959929466248,-0.08027149736881256,-0.029701415449380875,-0.001538985874503851,-0.032443657517433167,0.20462368428707123,0.01400839164853096,-0.07756165415048599,-0.35733434557914734,-0.07182656973600388,-0.03510478883981705,-0.03367917984724045,-0.6418298482894897,-0.16706225275993347,0.009849101305007935,0.7374500632286072,-1.7371770143508911,-0.9573900103569031,-1.595025897026062,-0.32510197162628174,0.21796202659606934,-0.061913639307022095,-0.04327717050909996,0.4143458902835846,1.2904736995697021,0.38356146216392517,-0.568250834941864,0.1093679741024971,0.6875637173652649,-0.020610814914107323,0.5238576531410217,0.7289501428604126,-0.09038779139518738,0.7243658900260925,-0.5790347456932068,-0.05818081647157669,-0.21121671795845032,0.2240002304315567,-0.5271614193916321,-0.6503554582595825,0.13784991204738617,0.083452507853508,0.20016145706176758,0.17993955314159393,0.08826418966054916,0.4003436863422394,-0.104472815990448,-0.17553770542144775,-0.38760995864868164,0.03262068331241608,0.8973648548126221,-0.4956895112991333,0.23113630712032318,0.2059357762336731,0.16896586120128632,-0.4677483141422272,0.21322685480117798,-0.19283628463745117,0.4886004626750946,0.2877121567726135,0.229716956615448,-0.4374759793281555,0.43165263533592224,-0.14368227124214172,-0.8074246048927307,0.03832073509693146,0.8028852343559265,-0.4065983295440674,-0.9018722772598267,0.5889996290206909,1.1141420602798462,-0.8406279683113098,-0.581637442111969,1.268032431602478,0.21262231469154358,-0.0448884479701519,-0.5887182354927063,0.20177946984767914,-0.4357456862926483,-0.7045614123344421],"headWidth":6,"keyProjectionWeights":[0.3196025788784027,0.41115787625312805,0.5520728826522827,1.5160213708877563,-0.1650206744670868,-0.6802523136138916,-0.6249227523803711,-0.8044249415397644,0.8723970651626587,-0.1537444293498993,0.978257954120636,0.5356707572937012,0.38293805718421936,-0.7429642081260681,-0.14657729864120483,-0.8046625256538391,0.5713147521018982,-1.272758960723877,-0.8102282881736755,0.2579136788845062,1.8006619215011597,-3.361179828643799,-0.12005804479122162,-0.5009894967079163,-1.1810256242752075,-0.3583584427833557,-0.0739733874797821,0.15955999493598938,0.40309274196624756,-0.37445375323295593,0.3187107741832733,0.6644556522369385,-0.07355386018753052,-1.1062809228897095,0.08947483450174332,0.08639319241046906],"name":"halfres-lowend-ao4-8-taps2-8-r24-w6-10m","outputBias":-0.008064254187047482,"outputWeights":[0.05921441689133644,-0.11912118643522263,0.12144560366868973,0.07663485407829285,-0.15401549637317657,0.08530080318450928],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.9439855813980103,0.2634672522544861,-2.798868179321289,1.28986394405365,0.015298767015337944,-1.0957112312316895,0.22253455221652985,-0.9855132102966309,-0.11677511036396027,-0.7050121426582336,-0.5463969111442566,0.36258527636528015,0.404987096786499,0.8095003366470337,-0.3161497712135315,1.5516482591629028,0.3189839720726013,-0.519627571105957,-0.43169212341308594,-2.062901020050049,2.0220491886138916,-2.6193349361419678,-0.5738628506660461,-0.007839156314730644,0.20730368793010712,0.3266517221927643,1.0123913288116455,1.2757887840270996,0.7285013794898987,-1.5216072797775269,-0.18242749571800232,-0.1601787954568863,-0.3352344334125519,1.1276977062225342,0.22801077365875244,-0.19539566338062286,-0.14803293347358704,-2.357962131500244,-2.9891157150268555,0.5116599202156067,-0.505539059638977,-0.28880056738853455,0.14494404196739197,-0.9457935690879822,-2.6363792419433594,-0.03499924764037132,-0.20277877151966095,-0.40832045674324036,0.7324828505516052,0.5909420251846313,0.05086839199066162,0.7301332354545593,0.4303695857524872,0.016722282394766808,-0.8610791563987732,-1.8339946269989014,1.310667634010315,-1.5207628011703491,-0.009985758922994137,0.4485096335411072,-0.04359700158238411,-0.6340705156326294,2.8351168632507324,-0.012090243399143219,0.48313698172569275,-0.5672005414962769,0.2623421251773834,-1.9412641525268555,-4.415369033813477,1.308350920677185,0.34898725152015686,-1.304937720298767,-0.7426295876502991,0.9071046113967896,1.6402188539505005,-0.8991245031356812,-0.5255399346351624,0.2967768609523773,0.17994362115859985,1.6290701627731323,-1.4749226570129395,-0.3682224154472351,0.053420890122652054,-0.5845384001731873,0.8563029170036316,-1.2358616590499878,-0.5046566724777222,0.7880385518074036,0.25138530135154724,0.05738065391778946,-0.46602511405944824,-0.43377381563186646,0.24630382657051086,-0.9830443859100342,0.1665915995836258,0.6318179965019226,-0.5698667168617249,-1.0392647981643677,1.8079851865768433,0.24400252103805542,0.3969854414463043,0.0694936141371727,-0.2979617416858673,-0.1347111314535141,0.014600541442632675,0.20383712649345398,0.4279293417930603,-0.056503064930438995,-0.12996114790439606,-1.782130241394043,-0.10443630814552307,1.2110345363616943,-0.0820847675204277,-0.36476296186447144,0.39254459738731384,0.09328363090753555,-2.6527786254882812,0.05625227466225624,0.027634616941213608,-1.1020320653915405,0.29280638694763184,0.6204910278320312,-1.8372011184692383,0.5345343947410583,0.11145419627428055,0.40972527861595154,0.26381367444992065,0.40174195170402527,0.5196073651313782,-1.3149847984313965,0.133244127035141,-0.14544466137886047,0.18221737444400787,-0.2907179594039917,2.59808611869812,1.2028559446334839,0.16173136234283447,-0.04112636297941208,-0.577499508857727,-0.349185585975647,0.9895521998405457,0.07286140322685242,0.13262540102005005,0.728203296661377],"summaryQueries":[-0.6004841923713684,0.4441118538379669,-0.5248870849609375,-0.4831331670284271,0.3529265820980072,0.4784294664859772,-0.26624274253845215,0.47364991903305054,0.20335544645786285,-0.34292635321617126,0.2609531283378601,-0.9677605628967285,-0.5737055540084839,0.28534114360809326,0.161922886967659,0.3595702052116394,0.8298744559288025,-0.25901392102241516,-0.26474785804748535,0.6882280111312866,0.2539561688899994,-0.7672181725502014,-0.335147887468338,-0.7452542185783386],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.1515717506408691,1.0871944427490234,3.143930435180664,12.819302558898926,0.16889989376068115],"tapFeatureMean":[0.4169483482837677,0.027962181717157364,0.8749999403953552,0.9536586403846741,1.0255751609802246],"tapFeatureVersion":5,"tapInputBias":[0.19159507751464844,0.6269030570983887,0.6338620781898499,0.5564900636672974,0.35316258668899536,-0.2602163851261139],"tapInputWeights":[0.896274209022522,-6.723811626434326,-0.5586385726928711,0.18324045836925507,1.0927767753601074,0.07140769809484482,5.00568151473999,-0.27998945116996765,-0.13933396339416504,1.2269103527069092,0.6970008611679077,-5.501674175262451,0.18685966730117798,0.044365085661411285,-1.9498289823532104,0.12290377169847488,-0.9575690627098083,0.41391539573669434,0.32891175150871277,-1.7544350624084473,-3.2326886653900146,5.646435737609863,-0.16970933973789215,-0.040028393268585205,-1.3030297756195068,-5.924145221710205,-0.22688867151737213,-0.05720207467675209,0.27684393525123596,-2.4887847900390625],"tokenWidth":6,"valueProjectionWeights":[-0.17890113592147827,0.035887137055397034,-0.6631529331207275,0.7090420126914978,0.5978066325187683,-0.21369442343711853,-0.248879536986351,-0.4442882537841797,-0.3240104913711548,-0.08670275658369064,0.12696222960948944,0.08949488401412964,-0.6833963990211487,0.1935519278049469,1.2395929098129272,-0.8060399889945984,-0.37402594089508057,-0.0259151142090559,-0.17773492634296417,0.5507774949073792,-0.18875859677791595,0.38419610261917114,-0.5286281704902649,0.39932018518447876,0.47954198718070984,-0.21882106363773346,-0.3402658998966217,0.9642471075057983,-0.10009662806987762,-0.1036665216088295,-0.06740610301494598,0.10254493355751038,-0.5368606448173523,0.5164257884025574,-0.0014515522634610534,-0.30093300342559814],"viewFeatures":true}');const as=[We(U1),We(O1),We(G1),We(H1)],Ss=5,qn=6,O4=e=>{const t=e.tokenWidth,a=e.queryCount*t,o=qn+(e.aoCountFeature?1:0);return[["tapInputWeights",t*Ss],["tapInputBias",t],["tapFeatureMean",Ss],["tapFeatureInverseStandardDeviation",Ss],["globalWeights",t*o],["globalBias",t],["globalFeatureMean",o],["globalFeatureInverseStandardDeviation",o],["summaryQueries",a],["queryProjectionWeights",a*t],["keyProjectionWeights",t*t],["valueProjectionWeights",t*t],["headWeights",e.headWidth*a],["headBias",e.headWidth],["outputWeights",e.headWidth]]},K0=e=>e?.length===2&&e.every(Number.isInteger)&&e[0]>=1&&e[0]<=e[1];for(const e of as)if(e.architecture!=="attention-v3-pilot"||e.formatVersion!==5||e.halfResolution!==void 0&&typeof e.halfResolution!="boolean"||!K0(e.supportedAOSamples)||!K0(e.supportedDenoiseSamples)||e.supportedDenoiseSamples[1]>16||!e.dynamicQueries||!e.queryFromFirstPassAO||!e.viewFeatures||e.tapCountFeature||e.tapFeatureVersion!==5||e.tapEncoder!=="linear-relu"||e.attention!=="softmax"||![e.tokenWidth,e.queryCount,e.headWidth].every(t=>Number.isInteger(t)&&t>0)||!Number.isFinite(e.outputBias)||O4(e).some(([t,a])=>e[t]?.length!==a||e[t].some(o=>!Number.isFinite(o))))throw new Error(`The bundled N8AO neural denoise model ${e.name} has an unsupported layout.`);const X0=([e,t],a)=>a>=e&&a<=t,W1=(e,t,a=!1)=>as.find(o=>!!o.halfResolution==!!a&&X0(o.supportedAOSamples,e)&&X0(o.supportedDenoiseSamples,t))??null,Q1=e=>{if(!Number.isFinite(e))throw new Error("The bundled N8AO neural model contains a non-finite value.");if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},Sr=(e,t)=>e===0?null:`${Q1(e)} * ${t}`,Dr=e=>e===0?null:Q1(e),Cr=e=>e.filter(Boolean).join(" + ")||"0.0",xt=e=>Array.from({length:e},(t,a)=>a),Z0=(e,t,a,o,s,r,n=[])=>{const i=r+n.length;return xt(s).map(l=>{let c=t[l];const f=xt(i).map(d=>{const h=e[l*i+d]*o[d];return c-=h*a[d],h});return n.forEach((d,h)=>{c+=f[r+h]*d}),{offset:c,coefficients:f.slice(0,r)}})},J0=(e,t,a)=>`
    void ${e}(float raw[${a}], out float token[NEURAL_TOKEN_WIDTH]) {
${t.map(({offset:o,coefficients:s},r)=>`        token[${r}] = max(${Cr([Dr(o),...s.map((n,i)=>Sr(n,`raw[${i}]`))])}, 0.0);`).join(`
`)}
    }
`,_0=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,U4=(e,t)=>{const a=e.tokenWidth,o=e.queryCount,s=e.headWidth,r=o*a,n=J0("neuralEncodeTap",Z0(e.tapInputWeights,e.tapInputBias,e.tapFeatureMean,e.tapFeatureInverseStandardDeviation,a,Ss),Ss),i=J0("neuralEncodeCenter",Z0(e.globalWeights,e.globalBias,e.globalFeatureMean,e.globalFeatureInverseStandardDeviation,a,qn,e.aoCountFeature?[Math.log2(t)]:[]),qn),l=1/Math.sqrt(a),c=(x,m)=>e.keyProjectionWeights[x*a+m],f=(x,m)=>e.valueProjectionWeights[x*a+m],d=(x,m)=>{const b=Math.floor(x/a),y=x%a;return l*xt(a).reduce((M,D)=>M+c(D,y)*e.queryProjectionWeights[(b*a+D)*a+m],0)},h=x=>{const m=Math.floor(x/a),b=x%a;return l*xt(a).reduce((y,M)=>y+c(M,b)*e.summaryQueries[m*a+M],0)},u=(x,m)=>{const b=Math.floor(m/a),y=m%a;return xt(a).reduce((M,D)=>M+e.headWeights[x*r+b*a+D]*f(D,y),0)},p=`
    void neuralMakeQueries(float token[NEURAL_TOKEN_WIDTH], out float queries[NEURAL_QUERY_WIDTH]) {
${xt(r).map(x=>`        queries[${x}] = ${Cr([Dr(h(x)),...xt(a).map(m=>Sr(d(x,m),`token[${m}]`))])};`).join(`
`)}
    }
`,v=`
    void neuralAttend(
        float token[NEURAL_TOKEN_WIDTH],
        float queries[NEURAL_QUERY_WIDTH],
        inout float summary[NEURAL_QUERY_WIDTH],
        inout float denominator[NEURAL_QUERY_COUNT]
    ) {
        float weight;
${xt(o).map(x=>[`        weight = exp(min(${xt(a).map(m=>`queries[${x*a+m}] * token[${m}]`).join(" + ")}, 60.0));`,`        denominator[${x}] += weight;`,...xt(a).map(m=>`        summary[${x*a+m}] += weight * token[${m}];`)].join(`
`)).join(`
`)}
    }
`,g=`
    float neuralHead(float summary[NEURAL_QUERY_WIDTH], float denominator[NEURAL_QUERY_COUNT]) {
${xt(o).map(x=>`        float inverseDenominator${x} = 1.0 / max(denominator[${x}], 1e-12);`).join(`
`)}
${xt(s).map(x=>`        float head${x} = max(${Cr([Dr(e.headBias[x]),...xt(r).map(m=>Sr(u(x,m),`summary[${m}] * inverseDenominator${Math.floor(m/a)}`))])}, 0.0);`).join(`
`)}
        return ${Cr([Dr(e.outputBias),...xt(s).map(x=>Sr(e.outputWeights[x],`head${x}`))])};
    }
`;return[`
    #define NEURAL_TOKEN_WIDTH ${a}
    #define NEURAL_QUERY_COUNT ${o}
    #define NEURAL_QUERY_WIDTH ${r}
    #define NEURAL_ZERO_SUMMARY ${_0(r)}
    #define NEURAL_ZERO_DENOMINATOR ${_0(o)}
`,n,i,p,v,g].join(`
`)},yn=new Map,H4=(e,t,a=!1)=>{const o=W1(e,t,a);if(!o)return null;const s=`${o.name}:${o.aoCountFeature?e:""}`;return yn.has(s)||yn.set(s,U4(o,e)),yn.get(s)},G4=[Math.min(...as.map(e=>e.supportedAOSamples[0])),Math.max(...as.map(e=>e.supportedAOSamples[1]))],W4=[Math.min(...as.map(e=>e.supportedDenoiseSamples[0])),Math.max(...as.map(e=>e.supportedDenoiseSamples[1]))],Gr={aoSamples:{range:G4,fallback:16},denoiseSamples:{range:W4,fallback:8},denoiseRadius:{range:[12,12],fallback:12},denoiseIterations:{range:[2,2],fallback:2}},V1=(e,t)=>{const[a,o]=Gr[e].range;return t>=a&&t<=o},Q4=(e,t)=>{if(!(e in Gr)||V1(e,t))return null;const[a,o]=Gr[e].range,s=a===o?`stays ${a}`:`is ${a}-${o}`;return`[N8AO] ${e} ${s} while neuralDenoise is on, so ${t} was ignored. Turn neuralDenoise off to change it.`},V4=e=>{const t={};for(const[a,{fallback:o}]of Object.entries(Gr))V1(a,e[a])||(t[a]={from:e[a],to:o},e[a]=o);return t},q4=(e,t)=>{for(const[a,{from:o,to:s}]of Object.entries(t))e[a]===s&&(e[a]=o)};let $0=!1;const Y4=e=>{!e&&!$0&&(console.warn("[N8AO] depthAwareUpsampling is always on; setting it to false does nothing."),$0=!0)},j4=e=>{const t=e.configuration,a=e.shouldUseNeuralDenoise(),o=t.denoiseIterations;return Object.freeze({aoSamples:t.aoSamples,resolution:t.halfRes?"half":"full",denoiser:o<=0?"none":a?"neural":"bilateral",neuralModel:a?W1(t.aoSamples,t.denoiseSamples,t.halfRes).name:null,denoiseSamples:t.denoiseSamples,denoiseIterations:o,denoiseRadius:t.denoiseRadius*(t.halfRes&&a?2:1),upsampling:t.halfRes?a?"learned":"depth-aware":"none",depthMips:e.depthMipsSupported})};var tt={};tt=JSON.parse('{"architecture":"upsample-attention","featureInverseStandardDeviation":[2.15287184715271,2.1782360076904297,1.764146089553833,2.1500561237335205,1.5223102569580078,1.5223102569580078],"featureMean":[0.2157563716173172,-0.009060523472726345,0.4620492160320282,0.2185668796300888,-0.00004641203850042075,-0.00017390046559739858],"features":["neighbour AO","signed log1p height / half-res pixel","log1p in-plane distance / half-res pixel","normal agreement (neighbour z rebuilt from x, y)","screen offset x (half-res pixels)","screen offset y (half-res pixels, image-down)"],"formatVersion":1,"headBias":[-0.49836212396621704,-0.43638864159584045,-0.3448403477668762,0.0033751260489225388],"headWeights":[-0.23859690129756927,-0.2528063654899597,0.22717684507369995,0.08138161152601242,-0.062013860791921616,-0.01890455186367035,0.2710539996623993,-0.27808088064193726,0.3076658844947815,-1.5691200494766235,0.026774078607559204,0.38608577847480774,-0.5885924100875854,-0.40551555156707764,-0.17834876477718353,-0.5946246981620789],"headWidth":4,"logitBias":0.08565108478069305,"logitWeights":[-3.3090972900390625,-1.2691282033920288,-1.1384304761886597,-1.8641293048858643],"name":"upsample-attn-4-4-rebuilt-z-9.6m","outputBias":0.0016174089396372437,"outputWeights":[0.04738158732652664,-0.06951392441987991,-0.3849789500236511,-0.11321425437927246],"tokenBias":[2.5444843769073486,1.410379409790039,0.4129602015018463,-0.38071635365486145],"tokenWeights":[0.3278087079524994,0.14286136627197266,0.2755000591278076,-1.5989429950714111,-0.02162809856235981,0.01151680201292038,-0.4501010775566101,-0.6712762117385864,0.30405083298683167,-0.4180987775325775,0.05493999272584915,-0.054325446486473083,0.28790152072906494,0.27217385172843933,-0.9258096814155579,-0.31214186549186707,0.06527978926897049,0.08434554189443588,0.8333116769790649,-0.9605820178985596,-0.5541027188301086,-0.638063371181488,-0.0674639567732811,0.020165318623185158],"tokenWidth":4,"trainedOn":"600 scenes at half resolution, 4-64 AO samples, 2-16 denoise samples, shipped neural denoisers"}');const ho=6,zt=We(tt).tokenWidth,Ko=We(tt).headWidth,K4=[["featureMean",ho],["featureInverseStandardDeviation",ho],["tokenWeights",zt*ho],["tokenBias",zt],["logitWeights",zt],["headWeights",Ko*zt],["headBias",Ko],["outputWeights",Ko]];if(We(tt).architecture!=="upsample-attention"||We(tt).formatVersion!==1||![zt,Ko].every(e=>Number.isInteger(e)&&e>0)||!Number.isFinite(We(tt).logitBias)||!Number.isFinite(We(tt).outputBias)||K4.some(([e,t])=>We(tt)[e]?.length!==t||We(tt)[e].some(a=>!Number.isFinite(a))))throw new Error("The bundled N8AO neural upsample model has an unsupported layout.");const ws=e=>{if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},dr=(e,t)=>e===0?null:`${ws(e)} * ${t}`,hr=e=>e.filter(Boolean).join(" + ")||"0.0",co=e=>Array.from({length:e},(t,a)=>a),X4=co(zt).map(e=>{let t=We(tt).tokenBias[e];const a=co(ho).map(o=>{const s=We(tt).tokenWeights[e*ho+o]*We(tt).featureInverseStandardDeviation[o];return t-=s*We(tt).featureMean[o],s});return{offset:t,coefficients:a}}),Z4=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,J4=`
    float neuralUpsample(vec3 worldPos, vec3 normal) {
        ivec2 halfSize = textureSize(tDiffuse, 0);
        vec2 pixelCenter = vUv * resolution * 0.5;
        ivec2 base = min(ivec2(pixelCenter), halfSize - 1);
        // View-space width of one half-res pixel at this depth.
        float footprint = max(2.0 * abs(worldPos.z) * projectionMatrixInv[1][1] / float(halfSize.y), 1e-6);
        float total = 0.0;
        float blendedAO = 0.0;
        float summary[${zt}] = ${Z4(zt)};
        for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
                ivec2 p = clamp(base + ivec2(x, y), ivec2(0), halfSize - 1);
                vec4 sampleInfo = texelFetch(tDiffuse, p, 0);
                vec3 delta = getWorldPos(texelFetch(downsampledDepth, p, 0).x, (vec2(p) + 0.5) / vec2(halfSize))
                    - worldPos;
                float height = dot(delta, normal) / footprint;
                float inPlane = sqrt(max(dot(delta, delta) / (footprint * footprint) - height * height, 0.0));
                vec2 screen = vec2(p) + 0.5 - pixelCenter;
                vec2 normalXY = sampleInfo.gb * 2.0 - 1.0;
                vec3 sampleNormal = vec3(normalXY, sqrt(max(1.0 - dot(normalXY, normalXY), 0.0)));
                float f[${ho}] = float[${ho}](
                    sampleInfo.r,
                    sign(height) * log(1.0 + abs(height)),
                    log(1.0 + inPlane),
                    dot(normal, sampleNormal),
                    screen.x,
                    -screen.y
                );
${X4.map(({offset:e,coefficients:t},a)=>`                float token${a} = max(${hr([ws(e),...t.map((o,s)=>dr(o,`f[${s}]`))])}, 0.0);`).join(`
`)}
                // Logits stay small, so the softmax needs no running maximum; the clamp only
                // guards against overflow.
                float weight = exp(clamp(${hr([ws(We(tt).logitBias),...co(zt).map(e=>dr(We(tt).logitWeights[e],`token${e}`))])}, -60.0, 60.0));
                total += weight;
                blendedAO += weight * sampleInfo.r;
${co(zt).map(e=>`                summary[${e}] += weight * token${e};`).join(`
`)}
            }
        }
        float inverseTotal = 1.0 / total;
${co(Ko).map(e=>`        float head${e} = max(${hr([ws(We(tt).headBias[e]),...co(zt).map(t=>dr(We(tt).headWeights[e*zt+t],`summary[${t}] * inverseTotal`))])}, 0.0);`).join(`
`)}
        return clamp(blendedAO * inverseTotal + ${hr([ws(We(tt).outputBias),...co(Ko).map(e=>dr(We(tt).outputWeights[e],`head${e}`))])}, 0.0, 1.0);
    }
`,_4={uniforms:{sceneDepth:{value:null},resolution:{value:new ne},near:{value:.1},far:{value:1e3},viewMatrixInv:{value:new Ae},projectionMatrixInv:{value:new Ae},projMat:{value:new Ae},logDepth:{value:!1},ortho:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = vec4(position, 1);
    }`,fragmentShader:`
    uniform highp sampler2D sceneDepth;
    uniform vec2 resolution;
    uniform float near;
    uniform float far;
    uniform bool logDepth;
    uniform bool ortho;
    uniform mat4 viewMatrixInv;
    uniform mat4 projectionMatrixInv;
    uniform mat4 projMat;
    varying vec2 vUv;
    layout(location = 1) out vec4 gNormal;
    vec3 getWorldPosLog(vec3 posS) {
        vec2 uv = posS.xy;
        float z = posS.z;
        float nearZ =near;
        float farZ = far;
        float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
        float a = farZ / (farZ - nearZ);
        float b = farZ * nearZ / (nearZ - farZ);
        float linDepth = a + b / depth;
        vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
        vec4 wpos = projectionMatrixInv * clipVec;
        return wpos.xyz / wpos.w;
      }
      vec3 getWorldPos(float depth, vec2 coord) {
        if (logDepth && !ortho) {
          return getWorldPosLog(vec3(coord, depth));
        }
        if (ortho) {
          #ifdef REVERSEDEPTH
          float z = depth;
          #else
          float z = depth * 2. - 1.;
          #endif
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        }
        vec2 ndc = coord * 2. - 1.;
        #ifdef REVERSEDEPTH
        float ndcZ = depth;
        #else
        float ndcZ = depth * 2. - 1.;
        #endif
        mat4 Q = projectionMatrixInv;
        vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
        float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
        return view * invW;
    }
  
    vec3 computeNormal(vec3 worldPos, vec2 vUv) {
      ivec2 p = ivec2(vUv * resolution);
      float c0 = texelFetch(sceneDepth, p, 0).x;
      float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
      float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
      float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
      float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
      float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
      float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
      float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
      float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;
  
      float dl = abs((2.0 * l1 - l2) - c0);
      float dr = abs((2.0 * r1 - r2) - c0);
      float db = abs((2.0 * b1 - b2) - c0);
      float dt = abs((2.0 * t1 - t2) - c0);
  
      vec3 ce = getWorldPos(c0, vUv).xyz;
  
      vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                            : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
      vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                            : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;
  
      return normalize(cross(dpdx, dpdy));
  }
    bool isBackgroundDepth(float depth) {
      #ifdef REVERSEDEPTH
        return depth == 0.0;
      #else
        return depth == 1.0;
      #endif
    }
    // Later passes rebuild each half-res pixel's position at the pixel's center, but the chosen
    // depth belongs to one of its four full-res samples. On sloped surfaces that puts the position
    // in front of or behind the surface, so the depth is moved along the sample's tangent plane to
    // the center.
    float depthAtCenter(float depth, vec3 position, vec3 normal) {
        if (isBackgroundDepth(depth)) {
            return depth;
        }
        // The center's view ray, through the point at the same depth.
        vec3 center = getWorldPos(depth, vUv);
        vec3 origin = ortho ? center : vec3(0.0);
        vec3 direction = ortho ? vec3(0.0, 0.0, -1.0) : center;
        float facing = dot(direction, normal);
        if (abs(facing) < 1e-6 * length(direction)) {
            return depth;
        }
        vec3 onPlane = origin + direction * (dot(position - origin, normal) / facing);
        // Near grazing angles the plane runs almost along the ray; keep the sample there.
        if (distance(onPlane, center) > 4.0 * distance(position, center)) {
            return depth;
        }
        float centerDepth;
        if (logDepth && !ortho) {
            centerDepth = log2(1.0 - onPlane.z) / log2(far + 1.0);
        } else {
            vec4 clip = projMat * vec4(onPlane, 1.0);
            #ifdef REVERSEDEPTH
            centerDepth = clip.z / clip.w;
            #else
            centerDepth = clip.z / clip.w * 0.5 + 0.5;
            #endif
        }
        // Never move a surface onto or past the near and far planes.
        return centerDepth > 0.0 && centerDepth < 1.0 ? centerDepth : depth;
    }
    void main() {
        vec2 uv = vUv - vec2(0.5) / resolution;
        vec2 pixelSize = vec2(1.0) / resolution;
        highp vec2[4] uvSamples;
        uvSamples[0] = uv;
        uvSamples[1] = uv + vec2(pixelSize.x, 0.0);
        uvSamples[2] = uv + vec2(0.0, pixelSize.y);
        uvSamples[3] = uv + pixelSize;
        float depth00 = texture2D(sceneDepth, uvSamples[0]).r;
        float depth10 = texture2D(sceneDepth, uvSamples[1]).r;
        float depth01 = texture2D(sceneDepth, uvSamples[2]).r;
        float depth11 = texture2D(sceneDepth, uvSamples[3]).r;
        float minDepth = min(min(depth00, depth10), min(depth01, depth11));
        float maxDepth = max(max(depth00, depth10), max(depth01, depth11));
        float targetDepth = minDepth;
        // Checkerboard pattern to avoid artifacts
        if (mod(gl_FragCoord.x + gl_FragCoord.y, 2.0) > 0.5) { 
            targetDepth = maxDepth;
        }
        int chosenIndex = 0;
        float[4] samples;
        samples[0] = depth00;
        samples[1] = depth10;
        samples[2] = depth01;
        samples[3] = depth11;
        for(int i = 0; i < 4; ++i) {
            if (samples[i] == targetDepth) {
                chosenIndex = i;
                break;
            }
        }
        vec3 chosenPos = getWorldPos(samples[chosenIndex], uvSamples[chosenIndex]);
        vec3 chosenNormal = computeNormal(chosenPos, uvSamples[chosenIndex]);
        gl_FragColor = vec4(depthAtCenter(samples[chosenIndex], chosenPos, chosenNormal), 0.0, 0.0, 1.0);
        gNormal = vec4(chosenNormal, 0.0);
    }`},$4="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",ep=Uint8Array.from(atob($4),e=>e.charCodeAt(0));var tp=ep;const ap=parseInt(Os.replace(/\D+/g,"")),op=ap>=162?class extends Oe{constructor(e=1,t=1,a=1,o={}){super(e,t,{...o,count:a}),this.isWebGLMultipleRenderTargets=!0}}:class extends Oe{constructor(e=1,t=1,a=1,o={}){super(e,t,o),this.isWebGLMultipleRenderTargets=!0;const s=this.texture;this.texture=[];for(let r=0;r<a;r++)this.texture[r]=s.clone(),this.texture[r].isRenderTargetTexture=!0}setSize(e,t,a=1){if(this.width!==e||this.height!==t||this.depth!==a){this.width=e,this.height=t,this.depth=a;for(let o=0,s=this.texture.length;o<s;o++)this.texture[o].image.width=e,this.texture[o].image.height=t,this.texture[o].image.depth=a;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}copy(e){this.dispose(),this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.texture.length=0;for(let t=0,a=e.texture.length;t<a;t++)this.texture[t]=e.texture[t].clone(),this.texture[t].isRenderTargetTexture=!0;return this}};function q1(e,t,a){if(t.getQueryParameter(e,t.QUERY_RESULT_AVAILABLE)){const r=t.getQueryParameter(e,t.QUERY_RESULT)/1e6;a.lastTime=a.lastTime===0?r:a.timeRollingAverage*a.lastTime+(1-a.timeRollingAverage)*r}else setTimeout(()=>{q1(e,t,a)},1)}class sp extends St{constructor(t,a,o=512,s=512){super(),this.width=Math.floor(o),this.height=Math.floor(s),this.clear=!0,this._neuralReplaced={},this.camera=a,this.scene=t,this.autosetGamma=!0,this.configuration=new Proxy({aoSamples:16,aoRadius:5,aoTones:0,denoiseSamples:8,denoiseRadius:12,distanceFalloff:1,intensity:5,denoiseIterations:2,renderMode:0,biasOffset:0,biasMultiplier:0,color:new ot(0,0,0),gammaCorrection:!0,depthBufferType:nt.Default,screenSpaceRadius:!1,halfRes:!1,depthAwareUpsampling:!0,colorMultiply:!0,transparencyAware:!1,accumulate:!1,neuralDenoise:!1},{set:(r,n,i)=>{if(n==="depthAwareUpsampling")return Y4(i),!0;const l=r.neuralDenoise?Q4(n,i):null;if(l)return console.error(l),!0;const c=r[n];if(r[n]=i,i.equals?i.equals(c)||this.firstFrame():c!==i&&this.firstFrame(),n==="aoSamples"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),n==="denoiseSamples"&&c!==i&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),n==="neuralDenoise"&&c!==i){const f=r.aoSamples;i?this._neuralReplaced=V4(r):(q4(r,this._neuralReplaced),this._neuralReplaced={}),r.aoSamples!==f&&this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}return n==="halfRes"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureHalfResTargets(),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.setSize(this.width,this.height)),n==="gammaCorrection"&&(this.autosetGamma=!1),n==="transparencyAware"&&c!==i&&(this.autoDetectTransparency=!1,this.configureTransparencyTarget()),!0}}),this.depthMipsSupported=!0,this.depthMipAtlas=new z4,this.samples=[],this.samplesDenoise=[],this.autoDetectTransparency=!0,this.frames=0,this.lastViewMatrix=new Ae,this.lastProjectionMatrix=new Ae,this.configureEffectCompositer(this.configuration.depthBufferType),this.configureSampleDependentPasses(),this.configureHalfResTargets(),this.detectTransparency(),this.configureTransparencyTarget(),this.copyQuad=new Na(new Ue({uniforms:{tDiffuse:{value:null}},depthWrite:!1,vertexShader:`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1);
            }
            `,fragmentShader:`
            uniform sampler2D tDiffuse;
            varying vec2 vUv;
            void main() {
                gl_FragColor = texture2D(tDiffuse, vUv);
            }
            `})),this.writeTargetInternal=new Oe(this.width,this.height,{minFilter:Ge,magFilter:Ge,depthBuffer:!1,format:qt}),this.readTargetInternal=new Oe(this.width,this.height,{minFilter:Ge,magFilter:Ge,depthBuffer:!1,format:qt}),this.outputTargetInternal=new Oe(this.width,this.height,{minFilter:Ge,magFilter:Ge,depthBuffer:!1}),this.accumulationRenderTarget=new Oe(this.width,this.height,{minFilter:Ge,magFilter:Ge,depthBuffer:!1,format:qt,type:Go,stencilBuffer:!1,depthBuffer:!1,alpha:!0}),this.accumulationQuad=new Na(new Ue({uniforms:{frame:{value:0},tDiffuse:{value:null}},transparent:!0,opacity:1,vertexShader:`
             varying vec2 vUv;
             void main() {
                 vUv = uv;
                 gl_Position = vec4(position, 1);
             }`,fragmentShader:`
             uniform sampler2D tDiffuse;
             uniform float frame;
                varying vec2 vUv;
                void main() {
                    vec4 color = texture2D(tDiffuse, vUv);
                    gl_FragColor = vec4(color.rgb, 1.0 / (frame + 1.0));
                }
                `})),this.bluenoise=new vo(tp,128,128),this.bluenoise.colorSpace=Ns,this.bluenoise.wrapS=Ds,this.bluenoise.wrapT=Ds,this.bluenoise.minFilter=rt,this.bluenoise.magFilter=rt,this.bluenoise.needsUpdate=!0,this.lastTime=0,this.timeRollingAverage=.99,this.needsDepthTexture=!0,this.needsSwap=!0,this._r=new ne,this._c=new ot}configureDepthDownsample(){const t={..._4};this.configuration.depthBufferType===nt.Reverse&&(t.fragmentShader=`#define REVERSEDEPTH
`+t.fragmentShader),this.depthDownsampleQuad?.dispose(),this.depthDownsampleQuad=new Na(new Ue(t))}configureHalfResTargets(){this.firstFrame(),this.configuration.halfRes?(this.depthDownsampleTarget=new op(Math.floor(this.width/2),Math.floor(this.height/2),2),this.depthDownsampleTarget.textures[0].format=Cs,this.depthDownsampleTarget.textures[0].type=go,this.depthDownsampleTarget.textures[0].minFilter=rt,this.depthDownsampleTarget.textures[0].magFilter=rt,this.depthDownsampleTarget.textures[0].depthBuffer=!1,this.depthDownsampleTarget.textures[1].format=qt,this.depthDownsampleTarget.textures[1].type=Go,this.depthDownsampleTarget.textures[1].minFilter=rt,this.depthDownsampleTarget.textures[1].magFilter=rt,this.depthDownsampleTarget.textures[1].depthBuffer=!1,this.configureDepthDownsample()):(this.depthDownsampleTarget&&(this.depthDownsampleTarget.dispose(),this.depthDownsampleTarget=null),this.depthDownsampleQuad&&(this.depthDownsampleQuad.dispose(),this.depthDownsampleQuad=null))}detectTransparency(){if(this.autoDetectTransparency){let t=!1;this.scene.traverse(a=>{a.material&&a.material.transparent&&(t=!0)}),t&&(this.configuration.transparencyAware=!0)}}configureTransparencyTarget(){this.configuration.transparencyAware?(this.transparencyRenderTargetDWFalse=new Oe(this.width,this.height,{minFilter:Ge,magFilter:rt,type:Go,format:qt}),this.transparencyRenderTargetDWTrue=new Oe(this.width,this.height,{minFilter:Ge,magFilter:rt,type:Go,format:qt}),this.transparencyRenderTargetDWTrue.depthTexture=new gr(this.width,this.height,xc),this.depthCopyPass=new Na(new Ue({uniforms:{depthTexture:{value:this.depthTexture},reverseDepthBuffer:{value:this.configuration.depthBufferType===nt.Reverse}},vertexShader:`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1);
            }`,fragmentShader:`
            uniform sampler2D depthTexture;
            uniform bool reverseDepthBuffer;
            varying vec2 vUv;
            void main() {
                if (reverseDepthBuffer) {
               float d = 1.0 - texture2D(depthTexture, vUv).r;
           
               d += 0.00001;
               gl_FragDepth = 1.0 - d;
            } else {
                float d = texture2D(depthTexture, vUv).r;
                d += 0.00001;
                gl_FragDepth = d;
            }
               gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
            }
            `}))):(this.transparencyRenderTargetDWFalse&&(this.transparencyRenderTargetDWFalse.dispose(),this.transparencyRenderTargetDWFalse=null),this.transparencyRenderTargetDWTrue&&(this.transparencyRenderTargetDWTrue.dispose(),this.transparencyRenderTargetDWTrue=null),this.depthCopyPass&&(this.depthCopyPass.dispose(),this.depthCopyPass=null))}renderTransparency(t){const a=this.scene.background,o=t.getClearColor(new ot),s=t.getClearAlpha(),r=new Map,n=t.autoClearDepth;this.scene.traverse(i=>{r.set(i,i.visible)}),this.scene.background=null,t.autoClearDepth=!1,t.setClearColor(new ot(0,0,0),0),this.depthCopyPass.material.uniforms.depthTexture.value=this.depthTexture,this.depthCopyPass.material.uniforms.reverseDepthBuffer.value=this.configuration.depthBufferType===nt.Reverse,t.setRenderTarget(this.transparencyRenderTargetDWFalse),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&(i.material.transparent&&!i.material.depthWrite&&!i.userData.treatAsOpaque||!!i.userData.cannotReceiveAO))}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),t.setRenderTarget(this.transparencyRenderTargetDWTrue),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&i.material.transparent&&i.material.depthWrite&&!i.userData.treatAsOpaque)}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),this.scene.traverse(i=>{i.visible=r.get(i)}),t.setClearColor(o,s),this.scene.background=a,t.autoClearDepth=n}configureSampleDependentPasses(){this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}configureAOPass(t=nt.Default,a=!1){this.firstFrame(),this.samples=this.generateHemisphereSamples(this.configuration.aoSamples);const o={...L4};o.fragmentShader=o.fragmentShader.replace("16",this.configuration.aoSamples).replace("16.0",this.configuration.aoSamples+".0"),t===nt.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===nt.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.configuration.halfRes&&(o.fragmentShader=`#define HALFRES
`+o.fragmentShader),this.depthMipsSupported&&(o.fragmentShader=`#define DEPTH_MIP
`+o.fragmentShader),this.effectShaderQuad?(this.effectShaderQuad.material.dispose(),this.effectShaderQuad.material=new Ue(o)):this.effectShaderQuad=new Na(new Ue(o))}configureDenoisePass(t=nt.Default,a=!1){this.firstFrame(),this.samplesDenoise=this.generateDenoiseSamples(this.configuration.denoiseSamples,11);const o={...N4};o.fragmentShader=o.fragmentShader.replace("__N8AO_DENOISE_SAMPLES__",this.configuration.denoiseSamples);const s=this.configuration.neuralDenoise?H4(this.configuration.aoSamples,this.configuration.denoiseSamples,this.configuration.halfRes):null;t===nt.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===nt.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.standardDenoiseMaterial&&this.standardDenoiseMaterial.dispose(),this.neuralDenoiseMaterial&&this.neuralDenoiseMaterial.dispose(),this.standardDenoiseMaterial=new Ue({...o,fragmentShader:o.fragmentShader.replace("__N8AO_NEURAL_DENOISE__","")}),this.neuralDenoiseMaterial=s?new Ue({...o,glslVersion:Tr,fragmentShader:`#define NEURAL_DENOISE
layout(location = 0) out highp vec4 neuralFragColor;
#define gl_FragColor neuralFragColor
`+o.fragmentShader.replace("__N8AO_NEURAL_DENOISE__",s)}):null,this.poissonBlurQuad?this.poissonBlurQuad.material=this.standardDenoiseMaterial:this.poissonBlurQuad=new Na(this.standardDenoiseMaterial)}shouldUseNeuralDenoise(){return!!this.configuration.neuralDenoise&&this.neuralDenoiseMaterial!==null}get effectiveConfiguration(){return j4(this)}configureEffectCompositer(t=nt.Default,a=!1){this.firstFrame();const o={...F4};t===nt.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===nt.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.configuration.halfRes&&(o.fragmentShader=`#define HALFRES
`+o.fragmentShader),this.standardCompositerMaterial?.dispose(),this.neuralCompositerMaterial?.dispose(),this.standardCompositerMaterial=new Ue({...o,fragmentShader:o.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__","")}),this.neuralCompositerMaterial=this.configuration.halfRes?new Ue({...o,fragmentShader:`#define NEURAL_UPSAMPLE
`+o.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__",J4)}):null,this.effectCompositerQuad?this.effectCompositerQuad.material=this.standardCompositerMaterial:this.effectCompositerQuad=new Na(this.standardCompositerMaterial)}generateHemisphereSamples(t){const a=[];for(let o=0;o<t;o++){const s=2.399963*o,r=Math.sqrt(o+.5)/Math.sqrt(t),n=r*Math.cos(s),i=r*Math.sin(s),l=Math.sqrt(1-(n*n+i*i));a.push(new K(n,i,l))}return a}generateDenoiseSamples(t,a){const o=2*Math.PI*a/t,s=1/t,r=s,n=[];let i=s,l=0;for(let c=0;c<t;c++)n.push(new ne(Math.cos(l),Math.sin(l)).multiplyScalar(Math.pow(i,.75))),i+=r,l+=o;return n}setSize(t,a){this.firstFrame(),this.width=Math.floor(t),this.height=Math.floor(a);const o=this.configuration.halfRes?Math.floor(this.width/2):this.width,s=this.configuration.halfRes?Math.floor(this.height/2):this.height;this.writeTargetInternal.setSize(o,s),this.readTargetInternal.setSize(o,s),this.accumulationRenderTarget.setSize(o,s),this.configuration.halfRes&&this.depthDownsampleTarget.setSize(o,s),this.configuration.transparencyAware&&(this.transparencyRenderTargetDWFalse.setSize(this.width,this.height),this.transparencyRenderTargetDWTrue.setSize(this.width,this.height)),this.outputTargetInternal.setSize(this.width,this.height)}setDepthTexture(t){this.depthTexture=t}firstFrame(){this.needsFrame=!0}render(t,a,o){const s=t.xr.enabled;t.xr.enabled=!1;const n=t.capabilities.reversedDepthBuffer===!0||t.capabilities.reverseDepthBuffer===!0?nt.Reverse:t.capabilities.logarithmicDepthBuffer?nt.Log:nt.Default;this.configuration.depthBufferType!==n&&(this.configuration.depthBufferType=n,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configuration.halfRes&&this.configureDepthDownsample());const i=t.extensions.has("EXT_color_buffer_float");this.depthMipsSupported!==i&&(this.depthMipsSupported=i,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),this.detectTransparency(),(a.texture.type!==this.outputTargetInternal.texture.type||a.texture.format!==this.outputTargetInternal.texture.format)&&(this.outputTargetInternal.texture.type=a.texture.type,this.outputTargetInternal.texture.format=a.texture.format,this.outputTargetInternal.texture.needsUpdate=!0),this.camera.updateMatrixWorld(),this.lastViewMatrix.equals(this.camera.matrixWorldInverse)&&this.lastProjectionMatrix.equals(this.camera.projectionMatrix)&&this.configuration.accumulate&&!this.needsFrame?this.frame++:(this.configuration.accumulate&&(t.setRenderTarget(this.accumulationRenderTarget),t.clear(!0,!0,!0)),this.frame=0,this.needsFrame=!1),this.lastViewMatrix.copy(this.camera.matrixWorldInverse),this.lastProjectionMatrix.copy(this.camera.projectionMatrix);let l,c,f;this.debugMode&&(l=t.getContext(),c=l.getExtension("EXT_disjoint_timer_query_webgl2"),c===null&&(console.error("EXT_disjoint_timer_query_webgl2 not available, disabling debug mode."),this.debugMode=!1)),this.debugMode&&(f=l.createQuery(),l.beginQuery(c.TIME_ELAPSED_EXT,f)),this.configuration.transparencyAware&&this.renderTransparency(t),this._r.set(this.width,this.height);let d=this.configuration.aoRadius;if(this.configuration.halfRes&&this.configuration.screenSpaceRadius&&(d*=.5),this.frame<1024/this.configuration.aoSamples){if(this.configuration.halfRes&&(t.setRenderTarget(this.depthDownsampleTarget),this.depthDownsampleQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.depthDownsampleQuad.material.uniforms.resolution.value=this._r,this.depthDownsampleQuad.material.uniforms.near.value=this.camera.near,this.depthDownsampleQuad.material.uniforms.far.value=this.camera.far,this.depthDownsampleQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.depthDownsampleQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.depthDownsampleQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.depthDownsampleQuad.material.uniforms.logDepth.value=this.configuration.depthBufferType===nt.Log,this.depthDownsampleQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.depthDownsampleQuad.render(t)),this.depthMipsSupported){const u=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,p=this.configuration.halfRes?Math.floor(this._r.x/2):this._r.x,v=this.configuration.halfRes?Math.floor(this._r.y/2):this._r.y;this.depthMipAtlas.update(t,u,p,v),this.effectShaderQuad.material.uniforms.depthMipAtlas.value=this.depthMipAtlas.target.texture,this.effectShaderQuad.material.uniforms.depthMipLevels.value=this.depthMipAtlas.levels}this.effectShaderQuad.material.uniforms.sceneDiffuse.value=a.texture,this.effectShaderQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectShaderQuad.material.uniforms.sceneNormal.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[1]:null,this.effectShaderQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.effectShaderQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.effectShaderQuad.material.uniforms.projViewMat.value=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse.clone()),this.effectShaderQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectShaderQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.effectShaderQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new K),this.effectShaderQuad.material.uniforms.biasAdjustment.value=new ne(this.configuration.biasOffset,this.configuration.biasMultiplier),this.effectShaderQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.effectShaderQuad.material.uniforms.time.value=performance.now()/1e3,this.effectShaderQuad.material.uniforms.samples.value=this.samples,this.effectShaderQuad.material.uniforms.bluenoise.value=this.bluenoise,this.effectShaderQuad.material.uniforms.radius.value=d,this.effectShaderQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectShaderQuad.material.uniforms.near.value=this.camera.near,this.effectShaderQuad.material.uniforms.far.value=this.camera.far,this.effectShaderQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectShaderQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectShaderQuad.material.uniforms.frame.value=this.frame,t.setRenderTarget(this.writeTargetInternal),this.effectShaderQuad.render(t);const h=this.shouldUseNeuralDenoise();for(let u=0;u<this.configuration.denoiseIterations;u++)[this.writeTargetInternal,this.readTargetInternal]=[this.readTargetInternal,this.writeTargetInternal],this.poissonBlurQuad.material=h&&u===1?this.neuralDenoiseMaterial:this.standardDenoiseMaterial,this.poissonBlurQuad.material.uniforms.tDiffuse.value=this.readTargetInternal.texture,this.poissonBlurQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.poissonBlurQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.poissonBlurQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.poissonBlurQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.poissonBlurQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.poissonBlurQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new K),this.poissonBlurQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.poissonBlurQuad.material.uniforms.time.value=performance.now()/1e3,this.poissonBlurQuad.material.uniforms.blueNoise.value=this.bluenoise,this.poissonBlurQuad.material.uniforms.radius.value=this.configuration.denoiseRadius*(this.configuration.halfRes&&!h?.5:1),this.poissonBlurQuad.material.uniforms.worldRadius.value=d,this.poissonBlurQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.poissonBlurQuad.material.uniforms.index.value=u,this.poissonBlurQuad.material.uniforms.poissonDisk.value=this.samplesDenoise,this.poissonBlurQuad.material.uniforms.near.value=this.camera.near,this.poissonBlurQuad.material.uniforms.far.value=this.camera.far,this.poissonBlurQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,t.setRenderTarget(this.writeTargetInternal),this.poissonBlurQuad.render(t);if(this.configuration.accumulate){t.setRenderTarget(this.accumulationRenderTarget);const u=t.autoClear;t.autoClear=!1,this.accumulationQuad.material.uniforms.tDiffuse.value=this.writeTargetInternal.texture,this.accumulationQuad.material.uniforms.frame.value=this.frame,this.accumulationQuad.render(t),t.autoClear=u}}this.effectCompositerQuad.material=this.neuralCompositerMaterial&&this.shouldUseNeuralDenoise()?this.neuralCompositerMaterial:this.standardCompositerMaterial,this.configuration.transparencyAware&&(this.effectCompositerQuad.material.uniforms.transparencyDWFalse.value=this.transparencyRenderTargetDWFalse.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrue.value=this.transparencyRenderTargetDWTrue.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrueDepth.value=this.transparencyRenderTargetDWTrue.depthTexture,this.effectCompositerQuad.material.uniforms.transparencyAware.value=!0),this.effectCompositerQuad.material.uniforms.sceneDiffuse.value=a.texture,this.effectCompositerQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.effectCompositerQuad.material.uniforms.aoTones.value=this.configuration.aoTones,this.effectCompositerQuad.material.uniforms.near.value=this.camera.near,this.effectCompositerQuad.material.uniforms.far.value=this.camera.far,this.effectCompositerQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectCompositerQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectCompositerQuad.material.uniforms.downsampledDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectCompositerQuad.material.uniforms.resolution.value=this._r,this.effectCompositerQuad.material.uniforms.blueNoise.value=this.bluenoise,this.effectCompositerQuad.material.uniforms.intensity.value=this.configuration.intensity,this.effectCompositerQuad.material.uniforms.renderMode.value=this.configuration.renderMode,this.effectCompositerQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectCompositerQuad.material.uniforms.radius.value=d,this.effectCompositerQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectCompositerQuad.material.uniforms.gammaCorrection.value=this.autosetGamma?this.renderToScreen:this.configuration.gammaCorrection,this.effectCompositerQuad.material.uniforms.tDiffuse.value=this.configuration.accumulate?this.accumulationRenderTarget.texture:this.writeTargetInternal.texture,this.effectCompositerQuad.material.uniforms.color.value=this._c.copy(this.configuration.color).convertSRGBToLinear(),this.effectCompositerQuad.material.uniforms.colorMultiply.value=this.configuration.colorMultiply,this.effectCompositerQuad.material.uniforms.fog.value=!!this.scene.fog,this.scene.fog&&(this.scene.fog.isFog?(this.effectCompositerQuad.material.uniforms.fogExp.value=!1,this.effectCompositerQuad.material.uniforms.fogNear.value=this.scene.fog.near,this.effectCompositerQuad.material.uniforms.fogFar.value=this.scene.fog.far):this.scene.fog.isFogExp2?(this.effectCompositerQuad.material.uniforms.fogExp.value=!0,this.effectCompositerQuad.material.uniforms.fogDensity.value=this.scene.fog.density):console.error(`Unsupported fog type ${this.scene.fog.constructor.name} in SSAOPass.`)),t.setRenderTarget(this.outputTargetInternal),this.effectCompositerQuad.render(t),t.setRenderTarget(this.renderToScreen?null:o),this.copyQuad.material.uniforms.tDiffuse.value=this.outputTargetInternal.texture,this.copyQuad.render(t),this.debugMode&&(l.endQuery(c.TIME_ELAPSED_EXT),q1(f,l,this)),t.xr.enabled=s}enableDebugMode(){this.debugMode=!0}disableDebugMode(){this.debugMode=!1}setDisplayMode(t){this.configuration.renderMode=["Combined","AO","No AO","Split","Split AO"].indexOf(t)}setQualityMode(t){t==="Performance"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=8,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Low"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Medium"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="High"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):t==="Ultra"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=16,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):["Neural-Performance","Neural-Low","Neural-Medium","Neural-High"].includes(t)&&(this.configuration.neuralDenoise=!0,[this.configuration.aoSamples,this.configuration.denoiseSamples]={"Neural-Performance":[8,4],"Neural-Low":[16,4],"Neural-Medium":[16,8],"Neural-High":[16,16]}[t])}}const nt={Default:1,Log:2,Reverse:3},rp=`
uniform vec4 sunScreen;
uniform vec3 sunTint;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=vec4(0.);
  if(sunScreen.w<=0. || depth>=1.) return;
  vec2 delta=sunScreen.xy-uv;
  float r=length(delta*vec2(aspect,1.))*sunScreen.z;
  if (r>.54) return;
  // Stagger the samples across adjacent pixels so a branch cannot
  // generate a stack of identical silhouettes.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float lit=0.;
  for(int i=0;i<14;i++){
    float t=(float(i)+jitter)/14.;
    vec2 at=uv+delta*t;
    lit+=step(.9999999,readDepth(at))*(.45+1.1*t);
  }
  float falloff=(1.-smoothstep(.08,.54,r))/(1.+66.*r*r);
  float reach=smoothstep(.93,.998,depth);
  outputColor=vec4(sunTint*(sunScreen.w*falloff*lit*reach/14.),1.);
}`,An=(e,t,a)=>{const o=Math.min(1,Math.max(0,(a-e)/(t-e)));return o*o*(3-2*o)};function np(e,t,a,o,s){if(o.w=0,!t||t.y<=0||t.y>.57||a>=1||(s.copy(t).transformDirection(e.matrixWorldInverse),s.z>=0))return;const r=e.projectionMatrix.elements,n=.5-.5*s.x*r[0]/s.z,i=.5-.5*s.y*r[5]/s.z,c=An(0,.09,Math.min(n,i,1-n,1-i))*An(0,.06,t.y)*(1-An(.18,.57,t.y))*(1-a);o.set(n,i,2/r[5],c),s.set(.29,.113+.24*t.y,.035+.23*t.y)}function ip(e,t){const a=new ye(0,0,0,0),o=new K,s=new Kr("SunScatter",rp,{attributes:la.DEPTH,blendFunction:ce.ADD,uniforms:new Map([["sunScreen",new J(a)],["sunTint",new J(o)]])});return s.update=()=>{const r=t();np(e,r?.sun,r?.cloudCover??1,a,o)},s}const el=.92,Mn={default:105e-6,desert:4e-5,highdesert:4e-5,mountain:45e-6,california:8e-5,northwest:8e-5,plains:8e-5,southeast:12e-5,florida:11e-5};function tl(e,t,a){const o=s=>{if(!(!s?.isTexture||s.isRenderTargetTexture||s.isDepthTexture||a.has(s)||!s.source?.data)){a.add(s);try{e.initTexture(s)}catch{}}};t.traverse(s=>{for(const r of[s.material??[]].flat()){for(const n of Object.values(r))n?.isTexture&&o(n);for(const n of Object.values(e.properties.get(r).uniforms??{}))n?.value?.isTexture&&o(n.value)}})}function Rv(e,t,a){const o=new bc({canvas:e,antialias:a.antialias,powerPreference:"high-performance"});o.setPixelRatio(Math.min(devicePixelRatio,a.ratio)),o.outputColorSpace=at,e.style.background="#000",o.toneMapping=a.post?Xn:wc,o.toneMappingExposure=el,o.shadowMap.enabled=!0,o.shadowMap.type=yc,o.info.autoReset=!1;const s=new po;s.matrixAutoUpdate=!1,s.fog=new Ac("#ffffff",Mn.default),s.fog.color.getRGB=function(u){return u.r=this.r,u.g=this.g,u.b=this.b,u};const r=new $n(t.fov,1,.22,16e3);r.rotation.order="YXZ";const n={type:"viewdrawn",camera:r,secondary:!1};s.onBeforeRender=(u,p,v)=>{(v!==r||v.isArrayCamera)&&(n.secondary=!0)};let i=null,l=null,c=null,f=null;const d=new WeakSet;if(a.post){i=new d3(o,{frameBufferType:Go,multisampling:4}),i.addPass(new c4(s,r)),a.ao!==!1&&(l=new sp(s,r,1,1),Object.assign(l.configuration,{aoRadius:2.2,distanceFalloff:.6,intensity:2.1,halfRes:!0,depthAwareUpsampling:!0,gammaCorrection:!1,screenSpaceRadius:!1}),l.setQualityMode(a.ao??"Medium"),c=m2(l,r),i.addPass(l));const u=new l4({blendFunction:ce.ADD,luminanceThreshold:1.08,luminanceSmoothing:.42,intensity:.14,levels:4,radius:.55});i.addPass(new j0(r,ip(r,()=>f),u,new S4({mode:mt.ACES_FILMIC}),new b4({preset:Uo.MEDIUM})))}function h(){const u=innerWidth,p=innerHeight;o.setSize(u,p,!1),i?.setSize(u,p,!1),r.aspect=u/p,r.updateProjectionMatrix()}return addEventListener("resize",h),h(),{renderer:o,scene:s,camera:r,get ao(){return l},light(u){f=u,s.environmentIntensity=.8,u.probe.intensity=u.ambient,o.toneMappingExposure=el*u.exposure},air({biome:u}){s.fog.density=Mn[u]??Mn.default},addEffect(u){if(!i||!u)return null;const p=new j0(r,u);return i.addPass(p,i.passes.length-1),p},apply(u,p){u==="fov"&&(r.fov=p,r.updateProjectionMatrix())},warm(){const u=o.getRenderTarget();i&&o.setRenderTarget(i.inputBuffer);const p=o.compileAsync(s,r);return o.setRenderTarget(u),Promise.all([p,c?.warm(o)]).then(([v])=>(tl(o,s,d),v))},send(){tl(o,s,d)},compileOnly(u,p,v){const g=o.getRenderTarget();i&&o.setRenderTarget(i.inputBuffer);try{return o.compile(u,p,v)}finally{o.setRenderTarget(g)}},render(){o.info.reset(),i?i.render():o.render(s,r),s.dispatchEvent(n),n.secondary=!1}}}const lp=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function cp(e,t,a){const o=new Oe(6,1,{type:go,minFilter:rt,magFilter:rt,depthBuffer:!1}),s=new po,r=new Zo(0,6,1,0,-1,1),n=new Le,i=[],l=[],c=[];lp.forEach((p,v)=>{i.push(v,0,0,v+1,0,0,v+1,1,0,v,1,0);for(let g=0;g<4;g++)l.push(...p);c.push(v*4,v*4+1,v*4+2,v*4,v*4+2,v*4+3)}),n.setAttribute("position",new Be(i,3)),n.setAttribute("normal",new Be(l,3)),n.setIndex(c);const f=new pt({color:16777215});s.environment=t.environment,s.environmentIntensity=t.environmentIntensity??1,s.environmentRotation.copy(t.environmentRotation);const d=new Je(n,f);d.frustumCulled=!1,s.add(d);const h=[e.getRenderTarget(),e.toneMapping,e.shadowMap.autoUpdate],u=new Float32Array(24);e.toneMapping=Xn,e.shadowMap.autoUpdate=!1,e.setRenderTarget(o),e.render(s,r),e.readRenderTargetPixels(o,0,0,6,1,u),e.setRenderTarget(h[0]),e.toneMapping=h[1],e.shadowMap.autoUpdate=h[2];for(let p=0;p<6;p++)a.uSky.value[p].set(u[p*4],u[p*4+1],u[p*4+2]).multiplyScalar(Math.PI);return o.dispose(),n.dispose(),f.dispose(),a.uSky.value}const fp="veg:far",al=.45,Sn=96,ol=["position","normal","uv","vegData","vegRoot","vegRank"],dp=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;function hp(e,t){const a=e.onBeforeCompile,o=e.customProgramCacheKey;return e.onBeforeCompile=(s,r)=>{a(s,r),s.uniforms.uBurn=t,s.vertexShader=s.vertexShader.replace("attribute vec4 vegData;",`attribute vec4 vegData;
varying vec3 vBurnAt;`).replace("vLeaf=vec4(iTint",`vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);
vLeaf=vec4(iTint`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+dp).replace("vegLeaf=vLeaf.a*(1.-vegTwig);",`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`).replace("vegThrough=diffuseColor.rgb",`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;`)},e.customProgramCacheKey=()=>o()+"|burn",e}function up(e){const t=/^t:(-?\d+),(-?\d+)$/.exec(e);return t?[t[1]/20,t[2]/20]:null}class pp{constructor(t){if(this.lod=t,this.gone=[],this.materials=new Map,this.stumps=null,t.prototypes?.forms&&t.group)for(const a of this.warmers())t.group.add(a)}find(t,a,o=al,s="tree"){let r=null,n=o;for(const i of this.lod.about(t,a,o))if(!(i.kind.form.group!==s||Math.hypot(i.x-t,i.z-a)>i.r+o))for(let l=0,c=0;l<i.count;l++,c+=le){if(!i.data[c+5])continue;const f=Math.hypot(i.data[c]-t,i.data[c+2]-a);f<n&&(n=f,r={cell:i,o:c,row:i.data.slice(c,c+le)})}return r}erase({cell:t,o:a,row:o}){const s=[];for(let r=4;r<7;r++)t.data[a+r]=0;for(const r of this.lod.tiles.get(t.tile)?.meshes??[]){const n=r.geometry.getAttribute("iPlace")?.data;if(!n)continue;const i=n.array;for(let l=0;l<i.length;l+=le)if(Math.abs(i[l]-o[0])<.01&&Math.abs(i[l+2]-o[2])<.01){s.push([n,l]);for(let c=4;c<7;c++)i[l+c]=0;n.addUpdateRange(l,le),n.needsUpdate=!0}}this.gone.push([o[0],o[2]]),x2()&&b2({run:()=>{for(let r=4;r<7;r++)t.data[a+r]=o[r];for(const[r,n]of s){for(let i=4;i<7;i++)r.array[n+i]=o[i];r.addUpdateRange(n,le),r.needsUpdate=!0}}})}isGone(t,a){return this.gone.some(([o,s])=>Math.abs(o-t)<.05&&Math.abs(s-a)<.05)}takeShrub(t,a,o=al){const s=this.find(t,a,o,"shrub");if(!s)return null;const[r,n]=na[s.cell.kind.form.name]??[1,.5];return this.erase(s),{name:s.cell.kind.form.name,row:s.row,height:r*s.row[5],radius:n*(s.row[4]+s.row[6])/2}}shrubs(t,a,o){const s=[];for(const r of this.lod.about(t,a,o)){if(r.kind.form.group!=="shrub"||Math.hypot(r.x-t,r.z-a)>r.r+o)continue;const[n,i]=na[r.kind.form.name]??[1,.5];for(let l=0,c=0;l<r.count;l++,c+=le)r.data[c+5]&&Math.hypot(r.data[c]-t,r.data[c+2]-a)<o&&s.push({name:r.kind.form.name,x:r.data[c],y:r.data[c+1],z:r.data[c+2],height:n*r.data[c+5],radius:i*(r.data[c+4]+r.data[c+6])/2,tint:[r.data[c+8],r.data[c+9],r.data[c+10]]})}return s}object(t,a,{burn:o=null,far:s=!1}={}){const r=s&&t.tiers.find(h=>h.name==="far")||t.tiers[0],n=new mo,i=a.slice();i[0]=i[1]=i[2]=0;for(const h of ol)n.setAttribute(h,r.geometry.getAttribute(h));n.setIndex(r.geometry.index);const l=new ti(i,le,1);if(n.setAttribute("iPlace",new Ma(l,4,0)),n.setAttribute("iScale",new Ma(l,4,4)),n.setAttribute("iTint",new Ma(l,4,8)),n.instanceCount=1,!this.materials.has(t.name)){const{textures:h,uniforms:u}=this.lod.prototypes;this.materials.set(t.name,Pn({textures:h,uniforms:u,size:new ne(t.height,t.reference),range:new ye(0,0,0,0),wind:!1,gain:Rr(t.name,"near")}))}let c=this.materials.get(t.name);if(o){const{textures:h,uniforms:u}=this.lod.prototypes;c=hp(Pn({textures:h,uniforms:u,size:new ne(t.height,t.reference),range:new ye(0,0,0,0),wind:!1,gain:Rr(t.name,"near")}),o)}const f=new Je(n,c),d=new Aa;return f.frustumCulled=!1,f.receiveShadow=!0,d.position.set(a[0],a[1],a[2]),d.add(f),d.userData.dispose=()=>{for(const h of ol)n.deleteAttribute(h);n.setIndex(null),n.dispose(),d.removeFromParent(),o&&c.dispose()},d}warmers(){this.stumpMesh();const t=Object.values(this.lod.prototypes.forms).find(s=>s.tiers?.[0]?.geometry&&na[s.name]);if(!t)return[];const a=new Float32Array(le);a[4]=a[5]=a[6]=1e-4;const o=this.object(t,a,{burn:{value:new ne(0,0)}});return o.visible=!1,[o]}stumpMesh(){if(!this.stumps){const t=new At(1,1.5,1,11,1,!0).toNonIndexed(),a=new Es(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed(),o=(l,c)=>{const f=new Float32Array(t.getAttribute(l).array.length+a.getAttribute(l).array.length);return f.set(t.getAttribute(l).array),f.set(a.getAttribute(l).array,t.getAttribute(l).array.length),new xe(f,c)},s=new Le,r=t.getAttribute("position").count,n=r+a.getAttribute("position").count,i=new Float32Array(n*3);for(let l=0;l<n;l++)i.set(l<r?[.11,.09,.07]:[.46,.34,.2],l*3);s.setAttribute("position",o("position",3)),s.setAttribute("normal",o("normal",3)),s.setAttribute("color",new xe(i,3)),t.dispose(),a.dispose(),this.stumps=new jn(s,new pt({vertexColors:!0,side:Ve}),Sn),Object.assign(this.stumps,{count:0,visible:!1,frustumCulled:!1,castShadow:!0,receiveShadow:!0,name:"veg:stumps"}),this.lod.group.add(this.stumps),this.next=0}return this.stumps}stump(t,a,o){this.stumpMesh();const s=new Ae().makeScale(a,o,a);s.setPosition(t[0],t[1]+o*.5-.06,t[2]),this.stumps.setMatrixAt(this.next%Sn,s),this.next++,this.stumps.count=Math.min(Sn,this.next),this.stumps.visible=!0,this.stumps.instanceMatrix.needsUpdate=!0}fell(t,a,{stump:o=!0,object:s=!0,reach:r=1,burn:n=null,far:i=!1}={}){const l=this.find(t,a,r);if(!l)return null;const{row:c,cell:{kind:{form:f}}}=l,[d,h]=na[f.name],u=d*c[5],p=h*(c[4]+c[6])/2,v=Math.max(.07,Math.min(.75,u*.0155*(.6+.2*(c[4]+c[6])))),g=Math.min(.55,.22+v*.7);this.erase(l),o&&this.stump(c,v*1.05,g);const x=new Ae().compose(new K(c[0],c[1],c[2]),new vl().setFromAxisAngle(new K(0,1,0),c[3]),new K(c[4],c[5],c[6]));return{species:f.name,form:f.name,height:u,radius:p,trunk:v,matrix:x,tint:[c[8],c[9],c[10]],object:s?this.object(f,c,{burn:n,far:i}):null,row:c}}dispose(){for(const t of this.materials.values())t.dispose();this.stumps?.dispose(),this.stumps?.geometry.dispose(),this.stumps?.material.dispose()}}const La=32,sl=(e,t)=>e*1000003+t,rl=24,Dn=70,Y1=["position","normal","uv","vegData","vegRoot","vegRank"];function Yn(e){for(const t of Y1)e.deleteAttribute(t);e.setIndex(null),e.dispose()}class nl{constructor(t,a,o,{shadow:s=null,prepass:r=null,name:n=""}={}){this.base=a,this.count=0,this.mesh=new Je(new mo,o),Object.assign(this.mesh,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:n,castShadow:!!s,receiveShadow:!s,renderOrder:2}),r&&(this.first=new Je(this.mesh.geometry,r),Object.assign(this.first,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:n+":depth",renderOrder:1}),t.add(this.first)),this.allocate(128),s&&(this.mesh.customDepthMaterial=s,this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count},this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0},this.mesh.blank=()=>!0),t.add(this.mesh)}allocate(t){const a=this.data,o=new mo;this.capacity=t,this.data=new Float32Array(t*le),a&&this.data.set(a);for(const s of Y1)o.setAttribute(s,this.base.getAttribute(s));o.setIndex(this.base.index),this.buffer=new ti(this.data,le,1),this.buffer.setUsage(Vr),this.buffer.onUpload(function(){this.clearUpdateRanges()}),this.firstDirty=1/0,this.endDirty=0,o.setAttribute("iPlace",new Ma(this.buffer,4,0)),o.setAttribute("iScale",new Ma(this.buffer,4,4)),o.setAttribute("iTint",new Ma(this.buffer,4,8)),o.instanceCount=0,Yn(this.mesh.geometry),this.mesh.geometry=o,this.first&&(this.first.geometry=o)}push(t,a){this.count===this.capacity&&this.allocate(this.capacity*2);const o=this.data,s=this.count++*le;let r=0;for(;r<le&&o[s+r]===t[a+r];)r++;if(r!==le)for(s<this.firstDirty&&(this.firstDirty=s),this.endDirty=s+le;r<le;r++)o[s+r]=t[a+r]}flush(t){const a=this.mesh.geometry;if(this.mesh.visible=this.count>0,this.first&&(this.first.visible=this.mesh.visible),a.instanceCount=t?this.count:0,!this.endDirty)return;const o=this.buffer.updateRanges[0];if(o){const s=Math.max(this.endDirty,o.start+o.count);o.start=Math.min(this.firstDirty,o.start),o.count=s-o.start}else this.buffer.addUpdateRange(this.firstDirty,this.endDirty-this.firstDirty);this.buffer.needsUpdate=!0,this.firstDirty=1/0,this.endDirty=0}}class Iv{constructor({scene:t,prototypes:a,shadows:o=!0,early:s=!1,farShadow:r=!0}){this.prototypes=a,this.scene=t,this.shadows=o,this.farShadow=r,this.environment=null,this.group=new Aa,this.group.name="vegetation",this.group.matrixAutoUpdate=!1,t.add(this.group),this.tiles=new Map,this.late=new Set,this.arriving=new Map,this.cells=[],this.squares=new Map,this.serial=0,this.frustum=new Jn,this.matrix=new Ae,this.sphere=new uo,this.buckets=Array.from({length:rl},()=>[]),this.setImpostorEarly(s),this.kinds={};for(const n of Object.values(a.forms)){const i=n.tiers.at(-1);this.kinds[n.name]={form:n,reach:i.range.w,pools:n.tiers.map(l=>new nl(this.group,l.geometry,l.material,{prepass:l.prepass,name:`veg:${n.name}:${l.name}`})),shadow:o&&n.shadow?new nl(this.group,n.shadow.geometry,i.material,{shadow:n.shadow.depth,name:`veg:${n.name}:shadow`}):null}}this.quad=new Va(1,1),this.stats={cells:0,instances:0,ms:0},this.felling=new pp(this)}addTile(t,a){this.removeTile(t);const o=new Map,s=[],r=[];for(const{kind:l,count:c,data:f}of a){if(l===fp){for(let p=0;p<c;p++)r.push([this.prototypes.impostor.index[Rn[f[p*le+7]]],f.subarray(p*le,p*le+le)]);continue}const d=l.replace(/^veg:/,""),h=this.kinds[d];if(!h)continue;const u=h.form.tint;for(let p=0;p<c;p++){const v=p*le,g=`${d}:${Math.floor(f[v]/La)},${Math.floor(f[v+2]/La)}`;let x=o.get(g);x||o.set(g,x={kind:h,rows:[],square:sl(Math.floor(f[v]/La),Math.floor(f[v+2]/La))});const m=f.slice(v,v+le);if(!(this.felling.gone.length&&this.felling.isGone(m[0],m[2]))){if(u)for(let b=0;b<3;b++)m[8+b]*=u[b];x.rows.push(m),h.form.group==="tree"&&s.push([this.prototypes.impostor.index[d],m])}}}const n=[];for(const{kind:l,rows:c,square:f}of o.values()){const d=new Float32Array(c.length*le),h=[1/0,1/0,1/0,-1/0,-1/0,-1/0];let u=0;c.forEach((x,m)=>{d.set(x,m*le);const b=l.form.height*x[5],y=b*.8+2;for(let M=0;M<3;M++)h[M]=Math.min(h[M],x[M]-(M===1?1:y)),h[M+3]=Math.max(h[M+3],x[M]+(M===1?b+1:y));u=Math.max(u,this.stretch(l.form,x[5]))});const p=(h[0]+h[3])/2,v=(h[1]+h[4])/2,g=(h[2]+h[5])/2;n.push({tile:t,kind:l,data:d,count:c.length,x:p,y:v,z:g,r:Math.hypot(h[3]-p,h[4]-v,h[5]-g),reach:l.reach*u,square:f,serial:this.serial++})}this.cells.push(...n);for(const l of n){const c=this.squares.get(l.square);c?c.push(l):this.squares.set(l.square,[l])}const i=[];s.length&&i.push(this.impostors(t,s,this.prototypes.impostor.material)),r.length&&i.push(this.impostors(t,r,this.prototypes.impostor.farMaterial)),this.tiles.set(t,{meshes:i})}stretch(t,a){return Math.min(1.3,Math.max(.5,t.height*a/t.reference))}external(){return{lod:this,add:(t,a)=>{const o=this.arriving.get(t);o?o.push(a):this.arriving.set(t,[a])},remove:t=>{this.arriving.delete(t),this.removeTile(t)}}}impostors(t,a,o){const s=new mo,r=new Float32Array(a.length*le),n=new Uint8Array(a.length),i=new Mc,l=new K;let c=12;a.forEach(([u,p],v)=>{r.set(p,v*le),n[v]=u;const g=this.prototypes.impostor.atlas?.forms[u];if(g){const x=g.x*p[5]*.5,m=g.y*Math.max(p[4],p[6])*1.04;c=Math.max(c,Math.sqrt(x*x+2*m*m)),i.expandByPoint(l.set(p[0],p[1]+x,p[2]));return}i.expandByPoint(l.set(p[0],p[1],p[2])),i.expandByPoint(l.set(p[0],p[1]+40,p[2]))}),s.setIndex(this.quad.index),s.setAttribute("position",this.quad.getAttribute("position")),s.setAttribute("normal",this.quad.getAttribute("normal")),s.setAttribute("uv",this.quad.getAttribute("uv"));const f=new ti(r,le,1);s.setAttribute("iPlace",new Ma(f,4,0)),s.setAttribute("iScale",new Ma(f,4,4)),s.setAttribute("iTint",new Ma(f,4,8)),s.setAttribute("iForm",new wa(n,1)),s.instanceCount=a.length,s.boundingBox=i.expandByScalar(c),s.boundingSphere=i.getBoundingSphere(new uo);const d=new Je(s,o),h=o===this.prototypes.impostor.material;return Object.assign(d,{matrixAutoUpdate:!1,receiveShadow:h||this.farShadow,castShadow:this.shadows&&h,renderOrder:h?-1:3,name:`veg:impostor:${t}`}),d.customDepthMaterial=this.prototypes.impostor.shadow,this.group.add(d),d}removeTile(t){const a=this.tiles.get(t);if(!a)return;for(const s of a.meshes)this.group.remove(s),Yn(s.geometry);this.tiles.delete(t);const o=[];for(const s of this.cells){if(s.tile!==t){o.push(s);continue}const r=this.squares.get(s.square);r.splice(r.indexOf(s),1),r.length||this.squares.delete(s.square)}this.cells=o}about(t,a,o){const s=[],r=o+.01,n=Math.floor((t+r)/La),i=Math.floor((a+r)/La);for(let l=Math.floor((t-r)/La);l<=n;l++)for(let c=Math.floor((a-r)/La);c<=i;c++){const f=this.squares.get(sl(l,c));f&&s.push(...f)}return s.sort((l,c)=>l.serial-c.serial)}setImpostorEarly(t){this.early=!!t;for(const a of[this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]){const o={...a.defines};this.early?o.VEG_EARLY="":delete o.VEG_EARLY,a.defines=o,a.needsUpdate=!0}}setFarShadow(t){this.farShadow=!!t;const a=this.prototypes.impostor.farMaterial;for(const o of this.tiles.values())for(const s of o.meshes)s.material===a&&(s.receiveShadow=this.farShadow)}setHorizon(t,a){this.prototypes.uniforms.uHorizon.value.set(t,a)}setFarLimit(t,a){this.prototypes.uniforms.uFarLimit.value.set(t,a)}setShown(t,a,o){const{uShown:s,uShownAt:r,uShownSpan:n}=this.prototypes.impostor.farMaterial.userData.uniforms??{};s&&(s.value=t,r.value=a,n.value=o)}setLate(t){this.late=t}setSun(t){this.prototypes.uniforms.uSun.value.copy(t).normalize()}measureSky(){const{scene:t,prototypes:{renderer:a,uniforms:o}}=this;this.environment=t.environment,this.intensity=t.environmentIntensity,t.environment&&cp(a,t,o)}update(t,a=0){for(const[p,v]of this.arriving)this.addTile(p,v);this.arriving.clear(),(this.scene.environment!==this.environment||this.scene.environmentIntensity!==this.intensity)&&this.measureSky();const o=performance.now(),{uniforms:s}=this.prototypes,r=s.uEye.value;t.updateMatrixWorld(),r.setFromMatrixPosition(t.matrixWorld);const n=s.uHorizon?.value,i=s.uFarLimit?.value;if(n&&i)for(const[p,v]of this.tiles)for(const g of v.meshes){const x=g.material===this.prototypes.impostor.farMaterial,{center:m,radius:b}=g.geometry.boundingSphere,y=m.x-r.x,M=m.z-r.z,D=Math.sqrt(y*y+M*M);g.visible=g.castShadow||(x?(D+b>=n.x||this.late.has(p))&&D-b<=i.y:D-b<=n.y)}s.uTime.value=a%3600,this.matrix.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.matrix,t.coordinateSystem,t.reversedDepth);const{sphere:l,frustum:c,buckets:f}=this,d=Object.values(this.kinds);for(const p of d){for(const v of p.pools)v.count=0;p.shadow&&(p.shadow.count=0)}for(const p of f)p.length=0;let h=0,u=0;for(const p of this.cells){const v=p.x-r.x,g=p.y-r.y,x=p.z-r.z,m=Math.sqrt(v*v+g*g+x*x)-p.r;p.kind.shadow&&m<Dn&&this.castFrom(p,r),!(m>p.reach)&&(l.center.set(p.x,p.y,p.z),l.radius=p.r,c.intersectsSphere(l)&&f[Math.min(rl-1,Math.max(0,m/14|0))].push(p))}for(const p of f)for(const v of p){const{data:g,count:x,kind:{form:m,pools:b}}=v,y=m.tiers;u++;for(let M=0,D=0;M<x;M++,D+=le){const w=g[D]-r.x,S=g[D+1]-r.y,C=g[D+2]-r.z,A=m.height*g[D+5]/m.reference,T=Math.sqrt(w*w+S*S+C*C)/(A<.5?.5:A>1.3?1.3:A);for(let B=0;B<y.length;B++){const k=y[B].range;T>=k.x&&(T<k.w||k.x<k.y&&T===k.w)&&(b[B].push(g,D),h++)}}}for(const p of d){for(const v of p.pools)v.flush(!0);p.shadow?.flush(!1)}this.stats.cells=u,this.stats.instances=h,this.stats.ms=performance.now()-o}castFrom(t,a){const{data:o,count:s,kind:r}=t;for(let n=0,i=0;n<s;n++,i+=le){const l=o[i]-a.x,c=o[i+1]-a.y,f=o[i+2]-a.z;l*l+c*c+f*f<Dn*Dn&&r.shadow.push(o,i)}}hide(t){const a=up(t),o=a&&this.felling.find(a[0],a[1],.2);return o&&this.felling.erase(o),!!o}fell(t,a,o){return this.felling.fell(t,a,o)}takeShrub(t,a,o){return this.felling.takeShrub(t,a,o)}shrubs(t,a,o){return this.felling.shrubs(t,a,o)}resetFelled(){this.felling.gone.length=0,this.felling.stumps&&(this.felling.stumps.count=this.felling.next=0,this.felling.stumps.visible=!1)}dispose(){this.felling.dispose();for(const t of[...this.tiles.keys()])this.removeTile(t);for(const t of Object.values(this.kinds))for(const a of[...t.pools,t.shadow])a&&Yn(a.mesh.geometry);this.quad.dispose(),this.group.removeFromParent()}}const vp={lawn:1,rough:2,woodland:3,"woodland floor":3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0},Ce=128,it=2,gp=16,il=.6,Cn=255,ea=4,ao=32,mp=15,xp=4,ll={high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3e3,segments:1,width:1.5}],balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}]},kt=(e,t)=>(e%t+t)%t,bp=`
attribute vec4 iPatch;
attribute vec4 blade;
uniform sampler2D uHeight;
uniform sampler2D uCover;
uniform sampler2D uTint;
uniform vec3 uEye;
uniform float uTime;
uniform vec2 uReach;
uniform float uWidth;
varying vec3 vGrass;
float grassHeight(vec2 p) {
  vec2 q=p-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${Ce}.)),b=ivec2(mod(i+1.,${Ce}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
vec3 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${Ce/2}.)),b=ivec2(mod(i+1.,${Ce/2}.));
  return mix(mix(texelFetch(uTint,a,0).rgb,texelFetch(uTint,ivec2(b.x,a.y),0).rgb,f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0).rgb,texelFetch(uTint,b,0).rgb,f.x),f.y);
}
${Xc}
uniform vec3 uRest;uniform vec4 uWild;
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassClass(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${it}.),${Ce*it}.)),0).r*255.+.5);}
`,wp=`
vec2 grassAt=blade.xy-.5;
grassAt=vec2(iPatch.z*grassAt.x-iPatch.w*grassAt.y,iPatch.w*grassAt.x+iPatch.z*grassAt.y);
vec2 grassXZ=iPatch.xy+grassAt*uReach.x;
float grassGround=grassHeight(grassXZ);
// A blade that will have no width (past its own reach, or on what grows nothing) is dropped before any of its work: the same picture.
float grassFar=distance(uEye,vec3(grassXZ.x,grassGround,grassXZ.y)),grassLimit=uReach.y*(1.-.6*blade.z);
if (grassFar>=grassLimit) {gl_Position=vec4(2.,2.,2.,1.);return;}
int grassKind=grassClass(grassXZ);
if (grassKind==0) {gl_Position=vec4(2.,2.,2.,1.);return;}
// A cover cell is half a metre wide. Its centre may be lawn even when
// the blade is on a curb. Check adjacent cell centres at close range.
if (grassFar<16.+6.*blade.w) {
  vec2 stepToEdge=sign(fract(grassXZ*${it}.)-.5)*.5;
  if (grassClass(grassXZ+vec2(stepToEdge.x,0.))==0 || grassClass(grassXZ+vec2(0.,stepToEdge.y))==0) {
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
}
// Where kinds of cover meet, each blade asks a little way off, by noise at the scale of tufts: the border frays blade by blade.
// What grows nothing (paving, beds, anything standing on the ground) is asked exactly, so no blade crosses onto it.
if (grassKind>0) {
  int grassNear=grassClass(grassXZ+(vec2(grassNoise(grassXZ*1.3),grassNoise(grassXZ*1.3+17.))-.5)*1.1+(vec2(grassHash(grassXZ*5.1),grassHash(grassXZ*5.7+3.))-.5)*.35);
  if (grassNear>0) grassKind=grassNear;
}
float grassSeed=blade.w,grassRand=grassHash(grassXZ*7.3),grassPatchy=grassNoise(grassXZ*.8)*.65+grassNoise(grassXZ*2.1+7.)*.35,grassClump=.5+.25*sin(grassXZ.x*1.9+sin(grassXZ.y*1.1)*2.)+.25*sin(grassXZ.y*2.3+sin(grassXZ.x*.9+1.)*2.4);
float grassTall=0.,grassThick=1.;
if (grassKind==1) grassTall=mix(.038,.078,grassRand)*mix(.78,1.2,grassClump);
else if (grassKind==2) {grassTall=mix(.16,.52,grassRand*grassRand)*mix(.6,1.2,grassPatchy);grassThick=1.5;}
else if (grassKind==3) {grassTall=mix(.1,.3,grassRand)*smoothstep(.36,.56,grassPatchy+(grassRand-.5)*.2);grassThick=1.5;}
else if (grassKind==4) {grassTall=grassRand>.35?mix(.12,.32,grassRand)*smoothstep(.66,.8,grassPatchy+(grassRand-.5)*.12):0.;grassThick=1.3;}
else if (grassKind==6) {grassTall=grassRand>mix(.66,.14,grassPatchy)?mix(.023,.067,grassRand)*mix(.7,1.2,grassClump):0.;grassThick=.72;}
else if (grassKind==5) {grassTall=mix(.12,.3,grassRand);grassThick=1.5;}
else if (grassKind==7) {grassTall=mix(.1,.26,grassRand)*mix(.75,1.15,grassPatchy);grassThick=1.25;}
else if (grassKind==8) grassTall=mix(.021,.055,grassRand)*smoothstep(.21,.52,grassPatchy);
// Dead stems lie down under rain, wind and snow.
if (grassKind==2) grassTall*=1.-.4*uWild.a*(.6+.8*grassPatchy);
// Snow buries the blades where it lies on the ground beside them (render/season-shade.js, the same field), the short ones first.
// Past .9 every blade is under it, whatever the field says: no noise to work out.
if (uSnow>.9) grassTall=0.;
else if (uSnow>0.) grassTall*=1.-snowCover(uSnow,snowField(grassXZ,.05),1.,.35)*smoothstep(.0,.25,uSnow*1.6-grassTall);
// Blades leave one by one with distance; each shrinks over a metre or more, never all at once.
float grassKeep=1.-smoothstep(grassLimit*.72,grassLimit,grassFar);
grassTall*=grassKeep;
if (grassTall<.004) {gl_Position=vec4(2.,2.,2.,1.);return;}
float grassAngle=grassSeed*6.2832,t=position.z;
vec2 grassFace=vec2(cos(grassAngle),sin(grassAngle)),grassLean=vec2(-grassFace.y,grassFace.x);
float grassGust=sin(uTime*1.7+grassXZ.x*.35+grassXZ.y*.22)*.5+sin(uTime*4.1+grassSeed*20.+grassXZ.x)*.22;
vec2 grassBend=grassLean*(.28+.5*grassRand)*(grassKind==2?1.+1.3*uWild.a:1.)*t*t+vec2(.8,.45)*grassGust*t*t*.22*smoothstep(.06,.4,grassTall);
vec3 transformed=vec3(grassXZ.x,grassGround-.012,grassXZ.y);
transformed.xz+=grassFace*position.x*uWidth*.017*grassThick*(1.-.75*t)*step(.004,grassTall)*(1.+grassFar*.028)+grassBend*grassTall;
transformed.y+=t*grassTall;
// Use the same tufts for colour and growth. As individual blades shrink
// below a pixel, retain the tuft colour and lose their lighting contrast.
float grassDetail=1.-smoothstep(uReach.y*.22,uReach.y*.77,grassFar);
float grassDrift=mix(grassClump,grassPatchy,.57);
vec3 grassBase=grassTint(grassXZ)*(1.+.32*grassDetail*(grassHash(grassXZ*3.1)-.5));
grassBase*=mix(vec3(1.18,1.055,.83),vec3(.82,.96,1.1),grassDrift);
grassBase*=1.+vec3(.22,.1,-.18)*step(.9,grassSeed)*grassDetail;
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.081,.114,.046),.6);
// At rest through winter, the dry and thin first (as ground-materials.js does to the turf), the tips before the roots; tall grass dead and tan.
float grassTip=mix(.62,t,grassDetail);
if (uDormant>0. || uWild.a>0.) {
  bool grassMown=grassKind==1 || grassKind==6 || grassKind==8;
  float grassRich=clamp(.35+(grassPatchy-.5)*.7,0.,1.),grassGone=uDormant*(1.+(grassTip-.62)*.4);
  float grassDry=grassMown?smoothstep(0.,.3+.27*grassRich,grassGone)*(1.-.25*grassRich):uWild.a*mix(.92,.6,grassRich*(1.-t));
  grassBase=mix(grassBase,(grassMown?uRest:uWild.rgb)*mix(.8,1.18,grassRand),clamp(grassDry,0.,1.));
}
// Sheltered roots and straw-coloured tips. Interpolate the finished tint
// across the blade, and tilt the lighting gently with its resting lean.
vGrass=grassBase*mix(vec3(.55,.64,.72),vec3(1.29,1.22,1.09),grassTip);
vec2 grassTilt=grassLean*grassDetail*(.09+.18*grassTall);
vec3 objectNormal=vec3(grassTilt.x,1.,grassTilt.y);
`;function Pv({world:e,quality:t="balanced",uniforms:a={}}={}){const o=new Aa;o.name="grass";const s=new Float32Array(Ce*Ce),r=new Uint8Array((Ce*it)**2),n=new Float32Array((Ce/2)**2*4),i=(I,z,U,G)=>{const F=new vo(I,z,z,U,G);return F.magFilter=F.minFilter=rt,F.needsUpdate=!0,F},l=i(s,Ce,Cs,go),c=i(r,Ce*it,Cs,jt),f=i(n,Ce/2,qt,go),d={uHeight:{value:l},uCover:{value:c},uTint:{value:f},uEye:{value:new K},uTime:{value:0},...Kc,uRest:he.uRest,uWild:he.uWild,...a},h=e.heightAt??((I,z)=>e.groundAt?.(I,z)?.y??0),u=(I,z)=>e.tintAt?.(I,z)??[.11,.16,.05],p=(I,z)=>{const U=u(I,z);return Array.isArray(U)?U:U.tint??U.color},v=e.grassClass??((I,z)=>{const U=u(I,z),G=Array.isArray(U)?U[3]:U.class??U.cls;return G==null?null:typeof G=="number"?G:vp[G]??0}),g=(I,z)=>(e.clearanceAt?.(I,z)??1)<.12?0:v(I,z)??e.coverAt?.(I,z)??1,x=ll[t].map((I,z)=>yp(I,z,d));for(const I of x)o.add(I.mesh);let m=null;const b={read:0,forced:0,fresh:0,stale:0};let y=1/0;const M=(I,z)=>{s[kt(z,Ce)*Ce+kt(I,Ce)]=h(I+.5,z+.5)},D=(I,z)=>{r[kt(z,Ce*it)*Ce*it+kt(I,Ce*it)]=g((I+.5)/it,(z+.5)/it)},w=(I,z)=>{const U=p((I+.5)*2,(z+.5)*2);n.set([U[0],U[1],U[2],1],(kt(z,Ce/2)*Ce/2+kt(I,Ce/2))*4)},S=[{fill:M,per:1,side:Ce,map:l},{fill:D,per:it,side:Ce*it,map:c,unread:!0},{fill:w,per:.5,side:Ce/2,map:f}].map(I=>({...I,fresh:[],stale:[]})),C=Math.max(...ll[t].map(I=>I.radius)),A=C+3.5,T=(I,z)=>[Math.floor(z[0]*I.per)-I.side/2,Math.floor(z[1]*I.per)-I.side/2],B=(I,z)=>{if(!I.unread)return;const U=I.side,G=kt(z[0],U),F=z[1]-z[0];for(let X=z[2];X<z[3];X++){const H=kt(X,U)*U;G+F<=U?r.fill(Cn,H+G,H+G+F):(r.fill(Cn,H+G,H+U),r.fill(Cn,H,H+G+F-U))}},k=(I,z,U=!0)=>{if(z[0]>=z[1]||z[2]>=z[3])return;const G=8*I.per;if(z[1]-z[0]>G&&z[3]-z[2]>G){for(let H=z[2];H<z[3];H+=G)for(let j=z[0];j<z[1];j+=G)k(I,[j,Math.min(z[1],j+G),H,Math.min(z[3],H+G)],!1);return}B(I,z);const F=U&&I.fresh.at(-1),X=(H,j,be,ke)=>j-H<=G||ke-be<=G;F&&F[0]===z[0]&&F[1]===z[1]&&(F[3]===z[2]||F[2]===z[3])&&X(F[0],F[1],Math.min(F[2],z[2]),Math.max(F[3],z[3]))?(F[2]=Math.min(F[2],z[2]),F[3]=Math.max(F[3],z[3])):F&&F[2]===z[2]&&F[3]===z[3]&&(F[1]===z[0]||F[0]===z[1])&&X(Math.min(F[0],z[0]),Math.max(F[1],z[1]),F[2],F[3])?(F[0]=Math.min(F[0],z[0]),F[1]=Math.max(F[1],z[1])):I.fresh.push(z)},P=(I,z,U)=>{const[G,F]=T(I,U),X=I.side,H=z&&T(I,z);if(H&&H[0]===G&&H[1]===F)return;const j=_=>(_[0]=Math.max(_[0],G),_[1]=Math.min(_[1],G+X),_[2]=Math.max(_[2],F),_[3]=Math.min(_[3],F+X),_[0]<_[1]&&_[2]<_[3]);if(!H||Math.abs(G-H[0])>=X||Math.abs(F-H[1])>=X){I.fresh=[],I.stale=[],k(I,[G,G+X,F,F+X]);return}I.fresh=I.fresh.filter(j),I.stale=I.stale.filter(j);const[be,ke]=H;G>be?k(I,[be+X,G+X,F,F+X]):G<be&&k(I,[G,be,F,F+X]);const De=Math.max(G,be),Et=Math.min(G,be)+X;F>ke?k(I,[De,Et,ke+X,F+X]):F<ke&&k(I,[De,Et,F,ke])},O=(I,z,U,G,F,X,H,j)=>{let be=0;const ke=Math.floor(U),De=Math.floor(G),Et=F*F;for(let _=0;_<z.length;_++){const Re=z[_];Re[1]-Re[0]>=Re[3]-Re[2]?De>Re[2]&&De<Re[3]-1&&(z.push([Re[0],Re[1],De+1,Re[3]]),Re[3]=De+1):ke>Re[0]&&ke<Re[1]-1&&(z.push([ke+1,Re[1],Re[2],Re[3]]),Re[1]=ke+1)}for(;;){let _=null,Re=0,Ya=1/0;for(const fe of z){if(fe[0]>=fe[1]||fe[2]>=fe[3])continue;let Mo,ja;if(fe[1]-fe[0]>=fe[3]-fe[2]){ja=Math.abs(fe[2]+.5-G)<=Math.abs(fe[3]-.5-G)?fe[2]:fe[3]-1;const Ba=U<fe[0]?fe[0]-U:U>fe[1]?U-fe[1]:0,ka=ja+.5-G;Mo=Ba*Ba+ka*ka}else{ja=Math.abs(fe[0]+.5-U)<=Math.abs(fe[1]-.5-U)?fe[0]:fe[1]-1;const Ba=G<fe[2]?fe[2]-G:G>fe[3]?G-fe[3]:0,ka=ja+.5-U;Mo=ka*ka+Ba*Ba}Mo<Ya&&(Ya=Mo,_=fe,Re=ja)}if(!_||Ya>=Et&&be>=X&&performance.now()>=H||performance.now()>=j)break;let Ea;if(_[1]-_[0]>=_[3]-_[2]){for(let fe=_[0];fe<_[1];fe++)I.fill(fe,Re);Ea=_[1]-_[0],Re===_[2]?_[2]++:_[3]--}else{for(let fe=_[2];fe<_[3];fe++)I.fill(Re,fe);Ea=_[3]-_[2],Re===_[0]?_[0]++:_[1]--}be+=Ea,Ya<Et&&(b.forced+=Ea)}for(let _=z.length-1;_>=0;_--)(z[_][0]>=z[_][1]||z[_][2]>=z[_][3])&&z.splice(_,1);return be&&(I.map.needsUpdate=!0),b.read+=be,be},R=new Float32Array(ao*ao).fill(NaN),L=new Int32Array(ao*ao*2),N=(I,z)=>{const U=kt(z,ao)*ao+kt(I,ao);return(Number.isNaN(R[U])||L[U*2]!==I||L[U*2+1]!==z)&&(R[U]=h(I*ea,z*ea),L[U*2]=I,L[U*2+1]=z),R[U]},te=(I,z)=>{if(z<mp)return A;const U=Math.floor(I.x/ea),G=Math.floor(I.z/ea),F=Math.ceil(C/ea);let X=0;for(let H=G-F;H<=G+F;H++)for(let j=U-F;j<=U+F;j++){const be=Math.max(j*ea-I.x,0,I.x-(j+1)*ea),ke=Math.max(H*ea-I.z,0,I.z-(H+1)*ea),De=be*be+ke*ke;if(De>=C*C)continue;const Et=Math.max(0,I.y-Math.max(N(j,H),N(j+1,H),N(j,H+1),N(j+1,H+1))-.5),_=C*C-Et*Et;De<_&&(X=Math.max(X,Math.min(Math.sqrt(_),Math.sqrt(De)+ea*1.42)))}return Math.min(A,X+A-C)},ve=(I,z,U,G=il)=>{const F=performance.now(),X=F+G,H=F+(U<C/2?y:Math.min(y,xp));b.read=b.forced=0;for(const j of S)O(j,j.fresh,I.x*j.per,I.z*j.per,z*j.per,0,X,H);for(const j of S)O(j,j.stale,I.x*j.per,I.z*j.per,0,Math.ceil(j.side/gp)*j.side,X,H);b.fresh=S.reduce((j,be)=>j+be.fresh.reduce((ke,De)=>ke+(De[1]-De[0])*(De[3]-De[2]),0),0),b.stale=S.reduce((j,be)=>j+be.stale.reduce((ke,De)=>ke+(De[1]-De[0])*(De[3]-De[2]),0),0)};return{object:o,rings:x,stats:b,get cap(){return y},set cap(I){y=I},get centre(){return m&&[...m]},invalidate(I=null){if(m){R.fill(NaN);for(const z of S){const[U,G]=T(z,m),F=z.side,X=z.per,H=I?[Math.max(U,Math.floor(I[0]*X)-1),Math.min(U+F,Math.ceil(I[2]*X)+1),Math.max(G,Math.floor(I[1]*X)-1),Math.min(G+F,Math.ceil(I[3]*X)+1)]:[U,U+F,G,G+F];H[0]>=H[1]||H[2]>=H[3]||(z.stale=z.stale.filter(j=>j[0]<H[0]||j[1]>H[1]||j[2]<H[2]||j[3]>H[3]),z.stale.push(H))}}},update(I,z=0,U=!0,G=il){const F=d.uEye.value.setFromMatrixPosition(I.matrixWorld),X=[Math.round(F.x),Math.round(F.z)];d.uTime.value=z%3600;const H=h(F.x,F.z),j=F.y-H,be=U&&j<C;if(o.visible=be,!(!be&&j>=C*3)){if(!m||m[0]!==X[0]||m[1]!==X[1]){for(const ke of S)P(ke,m,X);m=X}if(ve(F,be?te(F,j):0,j,G),!!be)for(const ke of x)ke.update(I,F,H,(De,Et)=>r[kt(Math.floor(Et*it),Ce*it)*Ce*it+kt(Math.floor(De*it),Ce*it)])}},dispose(){for(const I of[l,c,f])I.dispose();for(const I of x)I.mesh.geometry.dispose(),I.mesh.material.dispose();o.removeFromParent()}}}function yp({patch:e,radius:t,blades:a,segments:o,width:s},r,n){const i=_e(91+r),l=new mo,c=[],f=[],d=[],h=[],u=o*2+1;for(let S=0;S<a;S++){const C=Math.ceil(Math.sqrt(a)),A=S%(C*C),T=(A%C+i())/C,B=(Math.floor(A/C)+i())/C,k=i(),P=i(),O=c.length/3;for(let R=0;R<=o;R++){const L=R/o;for(const N of R===o?[0]:[-.5,.5])c.push(N,0,L),d.push(0,1,0),f.push(T,B,k,P)}for(let R=0;R<o;R++){const L=O+R*2;R===o-1?h.push(L,L+1,L+2):h.push(L,L+1,L+3,L,L+3,L+2)}if(u<3)throw new Error("grass blade")}l.setAttribute("position",new Be(c,3)),l.setAttribute("normal",new Be(d,3)),l.setAttribute("blade",new Be(f,4)),l.setIndex(h);const p=Math.ceil(t/e)+1,v=(p*2+1)**2,g=new Float32Array(v*4),x=new wa(g,4);x.setUsage(Vr),l.setAttribute("iPatch",x);const m=new pt({side:Ve}),b={uReach:{value:new ne(e,t)},uWidth:{value:s}};m.name="grass",m.onBeforeCompile=S=>{Object.assign(S.uniforms,n,b),S.vertexShader=S.vertexShader.replace("#include <common>",`#include <common>
`+bp).replace("#include <beginnormal_vertex>",wp).replace("#include <begin_vertex>",""),S.fragmentShader=S.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGrass;`).replace("#include <map_fragment>","diffuseColor.rgb=vGrass;").replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <envmap_fragment>","")},m.customProgramCacheKey=()=>"vegetation-grass-8";const y=new Je(l,m);Object.assign(y,{frustumCulled:!1,matrixAutoUpdate:!1,receiveShadow:!0,castShadow:!1,name:`grass:${r}`});const M=new Jn,D=new Ae,w=new uo;return{mesh:y,triangles:h.length/3,update(S,C,A,T){M.setFromProjectionMatrix(D.multiplyMatrices(S.projectionMatrix,S.matrixWorldInverse),S.coordinateSystem,S.reversedDepth);const B=Math.floor(C.x/e),k=Math.floor(C.z/e);let P=0;for(let O=-p;O<=p;O++)for(let R=-p;R<=p;R++){const L=(B+R+.5)*e,N=(k+O+.5)*e,te=Math.hypot(L-C.x,N-C.z);if(te-e*.71>t||(w.center.set(L,A,N),w.radius=e*.75+te*.22+.4,!M.intersectsSphere(w)))continue;let ve=!1;for(let z=0;z<16&&!ve;z++)ve=T(L+((z&3)/3-.5)*e,N+((z>>2)/3-.5)*e)>0;if(!ve)continue;const I=(Math.imul(B+R,374761393)^Math.imul(k+O,668265263))>>>13&3;g[P*4]=L,g[P*4+1]=N,g[P*4+2]=[1,0,-1,0][I],g[P*4+3]=[0,1,0,-1][I],P++}l.instanceCount=P,y.visible=P>0,x.clearUpdateRanges(),x.addUpdateRange(0,P*4),x.needsUpdate=!0}}}const Ap=1.9,Mp=2.5,Sp=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/,Ho=e=>{let t=0;for(let a=0,o=e.length-1;a<e.length;o=a++)t+=(e[o][0]-e[a][0])*(e[o][1]+e[a][1]);return t/2};function Dp(e,t){const a=e.length,o=Math.sign(Ho(e))||1,s=[];for(let r=0;r<a;r++){const n=e[(r+a-1)%a],i=e[r],l=e[(r+1)%a];let c=i[0]-n[0],f=i[1]-n[1],d=l[0]-i[0],h=l[1]-i[1];const u=Math.hypot(c,f)||1,p=Math.hypot(d,h)||1;c/=u,f/=u,d/=p,h/=p;const v=-f*o,g=c*o,x=-h*o,m=d*o,b=v+x,y=g+m,M=b*v+y*g;if(M<.3)return null;s.push([i[0]+b*t/M,i[1]+y*t/M])}return Math.sign(Ho(s))===Math.sign(Ho(e))&&Math.abs(Ho(s))>Math.abs(Ho(e))*.15?s:null}const Cp=(e,t)=>Dp(e,t)??(()=>{const a=e.reduce((s,r)=>s+r[0],0)/e.length,o=e.reduce((s,r)=>s+r[1],0)/e.length;return e.map(([s,r])=>[a+(s-a)*.6,o+(r-o)*.6])})();function Tp(e,t){const a=[],o=n=>{if(n.length<3||Math.abs(Ho(n))<Mp)return!1;let i=1/0,l=-1/0,c=1/0,f=-1/0;for(const[d,h]of n)i=Math.min(i,d),l=Math.max(l,d),c=Math.min(c,h),f=Math.max(f,h);return Math.min(l-i,f-c)>=1},s=(n,i,l,c=!1)=>{if(!c&&!o(n))return;const f=c?n:Cp(n,Math.min(2.5,Math.max(.25,l*.18))),d=f.flat(),h=w2(d);for(const u of h)a.push(d[u*2],i,d[u*2+1])},r=(n,i)=>{const l=n.reduce((d,h)=>d+h[0],0)/n.length,c=n.reduce((d,h)=>d+h[1],0)/n.length,f=t(l,c,i-.3);return f?i-f.y:0};for(const n of e.meta?.buildings?.covers??[])s(n.outer,n.y,r(n.outer,n.y));for(const n of Object.values(e.meta??{}))for(const i of n?.shelters??[])s(i.ring,i.y,r(i.ring,i.y));for(const n of e.colliders??[]){if(n.type!=="prism"||!n.ring||n.standin||n.gone||n.y1-n.y0>6||Sp.test(n.kind??"")||!o(n.ring))continue;const i=r(n.ring,n.y0);i>=Ap&&s(n.ring,n.y0,i,n.kind==="deck"&&(n.material==="concrete"||n.material==="metal"))}return new Float32Array(a)}const Ep=`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${kn.toFixed(1)}*2.-1.,0.,1.);
}`,Bp=`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`,cl=new WeakMap;function j1(e,t){let a=cl.get(e);return a||cl.set(e,a=Tp(e,(o,s,r)=>t.groundAt(o,s,r))),a}function zv(e,{x:t,y:a,z:o}){for(const s of e.tiles.values()){const[r,n,i,l]=s.bounds;if(t<r-32||t>i+32||o<n-32||o>l+32)continue;const c=j1(s,e);for(let f=0;f<c.length;f+=9){if(a>=c[f+1]-.3)continue;const d=c[f]-t,h=c[f+2]-o,u=c[f+3]-t,p=c[f+5]-o,v=c[f+6]-t,g=c[f+8]-o,x=d*p-h*u,m=u*g-p*v,b=v*h-g*d;if(Math.min(x,m,b)>=0||Math.max(x,m,b)<=0)return!0}}return!1}function kp(e,t){const a=new Le,o={corner:{value:new K}},s=new Tn({glslVersion:Tr,vertexShader:Ep,fragmentShader:Bp,uniforms:o,depthTest:!1,depthWrite:!1,side:Ve,blending:Zn,blendEquation:yi,blendEquationAlpha:yi,transparent:!0}),r=new Je(a,s),n=new po,i=new Zo(-1,1,1,-1,0,1);r.frustumCulled=!1,n.add(r),t?.compile(n,i);let l=!0,c="",f=!1,d=new Float32Array(0);e.onTile(()=>{l=!0});const h=new ot;return{draw(u,p,v,g,x){const m=`${v},${g},${x}`;if(!l&&m===c)return f;l=!1,c=m;const b=[];let y=0;for(const C of e.tiles.values()){const[A,T,B,k]=C.bounds;if(B<v||A>v+kn||k<g||T>g+kn)continue;const P=j1(C,e);P.length&&(b.push(P),y+=P.length)}d.length<y&&(a.dispose(),d=new Float32Array(Math.ceil(y*1.5/9)*9),a.setAttribute("position",new xe(d,3).setUsage(Vr)));let M=0;for(const C of b)d.set(C,M),M+=C.length;if(f=y>0,!f)return!1;a.attributes.position.needsUpdate=!0,a.setDrawRange(0,y/3),o.corner.value.set(v,x,g);const{autoClear:D}=u,w=u.shadowMap.autoUpdate,S=u.getClearAlpha();return u.getClearColor(h),u.shadowMap.autoUpdate=!1,u.autoClear=!0,u.setClearColor(0,0),u.setRenderTarget(p),u.render(n,i),u.setRenderTarget(null),u.setClearColor(h,S),u.autoClear=D,u.shadowMap.autoUpdate=w,f}}}const Lo=900,Fo=zc/2+24,Rp=[1,.74,.45],Wr=[.9,.95,1],bi=[1,.8,.56],ur=[.95,.97,1],fl=[1,.85,.65],gs=[0,-.35,0],pr=e=>[0,-Math.sin(e),Math.cos(e)],ms=(e,t,a,o)=>e.map(s=>[s,t,a,...o]),Ip={"lamp.street":{lens:[[0,8.71,2.2,...gs]],high:8.7,r:24,k:1.5,c:fl,throw:2.6,road:!0},"lamp.highway":{lens:[[0,11.9,3,...gs]],high:11.8,r:32,k:1.5,c:Wr,throw:3.4,road:!0},"lamp.residential":{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:bi},"pole.arm":{lens:[[0,7.6,2.02,...gs]],high:7.6,r:20,k:1.3,c:fl,throw:2.2,road:!0},"lamp.lot":{lens:ms([-.78,.78],7.79,0,gs),high:7.8,r:23,k:1.5,c:Wr},"lamp.flood":{lens:ms([-1.21,-.61,0,.61,1.21],15.8,.2,pr(.41)),high:15.6,r:46,k:1.5,c:ur,throw:15.8/Math.tan(.41),shaft:1},"sport.lightPole":{lens:[...ms([-1.4,-.47,.47,1.4],17.2,.37,pr(.42)),...ms([-1.4,-.47,.47,1.4],18,.37,pr(.42))],high:17.6,r:48,k:1.7,c:ur,throw:17.6/Math.tan(.42),shaft:1},"sport.courtLight":{lens:[[0,7.05,1.25,...gs]],high:7,r:17,k:1.6,c:ur},"range.flood":{lens:ms([-.55,.55],19.98,1,pr(.52)),high:20,r:58,k:1.7,c:ur,throw:20/Math.tan(.52),shaft:1}};function dl(e,t,a,o){const s=t.length/4;e.instanceCount=s;const r=e.attributes.place;if(!r||s>r.count){r&&e.dispose();const n=Math.max(16,Math.ceil(s*1.5)),i=(l,c)=>e.setAttribute(l,new wa(new Float32Array(n*c),c).setUsage(Vr));i("place",4),i("aim",o?3:4),o&&i("tone",3)}if(s)for(const[n,i]of[["place",t],["aim",a],["tone",o]]){if(!i)continue;const l=e.attributes[n];l.array.set(i),l.clearUpdateRanges(),l.addUpdateRange(0,i.length),l.needsUpdate=!0}}function Pp(e){const t=[];for(const a of e.packets??[]){if(a.material!=="bldgOpening")continue;const o=a.extra.aOpen.array,s=a.extra.aCase.array;let r=0;for(let n=0;n+5<a.index.length;n+=6){const i=a.index[n],l=o[4*i+2],c=Math.floor(l/256)%32;if(c!==10&&c!==18||a.index[n]===a.index[n+1])continue;const f=o[4*i],d=o[4*i+1];if(f<.85||d<1.35)continue;const h=i*3,u=a.normal[h]/32767,p=a.normal[h+2]/32767;if(u*u+p*p<.95)continue;const v=s[2*i+1],g=v<0?-1-v:l%256;for(;a.parts?.[r]&&a.parts[r].start+a.parts[r].count<=n;)r++;const x=a.parts?.[r]?.start<=n?a.parts[r].id:null,m=a.position[h+1]-a.uv[2*i+1]+Math.min(1.7,d*.6),b=Math.min(12,Math.ceil(f/4.6)),y=f/b;for(let M=0;M<b;M++){const D=(M+.5)*y-a.uv[i*2],w=a.position[h]+p*D+u*.12,S=a.position[h+2]-u*D+p*.12;t.push({x:w,y:m,z:S,ux:u,uz:p,high:2.25,r:10,throw:2.1,k:.88*Math.min(1,y/3.4),rgb:c===18?bi:[1,.65,.34],suite:g,lobby:c===18,wall:!0,owner:x})}}}return t}function Lv({scene:e,instancer:t,world:a,renderer:o}){const s=Pc({renderer:o,scene:e,world:a});s.shelter=kp(a,o);const r=new mo().copy(new Va(1,1)),n={value:2/720},i=new Ue({transparent:!0,depthWrite:!1,blending:Ai,toneMapped:!1,fog:!1,uniforms:{uNight:he.uNight,pixel:n},vertexShader:Bn+`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight,pixel;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),cone=length(aim),aimed=step(.1,cone);
        float facing=dot(eye/max(far,.01),aim/max(cone,1e-3));
        // A driver sees a thin bright edge under a flat road or lot head,
        // even at grazing angles. Floodlight banks keep their narrower cone.
        float seen=aimed<.5?1.:cone<.5?smoothstep(0.,.028,facing)*(.68+.32*smoothstep(.035,.27,facing)):
          smoothstep(.02,.35,facing)*(.3+.7*smoothstep(.35,.85,facing));
        vTone=tone*lampOn(fract(place.w),uNight)*seen*(1.-smoothstep(${(Lo*.7).toFixed(1)},${Lo.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        if (seen<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));
        float px=max(.0001,-m.z*pixel/projectionMatrix[1][1]);
        float s=max(.34+floor(place.w)*.012+far*.0032,2.6*px);
        vCore=clamp(.14+.0016*far,1.65*px,5.5*px)/s;
        m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+(1.-smoothstep(0.,vCore,d))*1.5),1.);
#include <colorspace_fragment>
}`}),l=new Je(r,i);Object.assign(l,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:5,visible:!1,name:"lamp glow"}),e.add(l);const c=new mo().copy(new At(1,1,1,14,1,!0).translate(0,-.5,0)),f=new Ue({transparent:!0,depthWrite:!1,blending:Ai,toneMapped:!1,fog:!1,side:Ve,uniforms:{uNight:he.uNight},vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 d=normalize(aim.xyz),side=normalize(cross(d,abs(d.y)>.99?vec3(1.,0.,0.):vec3(0.,1.,0.))),up=cross(side,d);
        float len=aim.w,r=place.w;
        vAlong=-position.y;
        vec3 p=place.xyz+d*(-position.y*len)+(side*position.x+up*position.z)*r*(.1+.9*vAlong);
        vN=normalize(side*position.x+up*position.z);vAt=p;
        vK=uNight;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 v=normalize(cameraPosition-vAt);
        // At a triangle's edge what is handed over can lie a hair outside its range: pow of less than nothing is no number, and bloom makes a black block of it.
        float edge=pow(max(0.,1.-abs(dot(v,vN))),1.4),d=distance(cameraPosition,vAt);
        float a=vK*.016*edge*pow(max(0.,1.-vAlong),1.6)*smoothstep(0.,.08,vAlong)*smoothstep(4.,14.,d)*(1.-smoothstep(380.,620.,d));
        gl_FragColor=vec4(vec3(.95,.97,1.)*a,1.);
        #include <colorspace_fragment>
      }`}),d=new Je(c,f);Object.assign(d,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:4,visible:!1,name:"lamp shafts"}),e.add(d);const h=new WeakMap,u=new WeakMap;function p(D){let w=u.get(D);if(w)return w;u.set(D,w=[]);const{cx:S,cz:C,angle:A,w:T,d:B}=H5(D.outer),k=G5(S,C,A),P=Math.max(1,Math.round(T/9)),O=Math.max(1,Math.round(B/9));for(let R=0;R<O;R++)for(let L=0;L<P;L++){const[N,te]=k.world(T*((L+.5)/P-.5),B*((R+.5)/O-.5));U5(N,te,D.outer)&&w.push({x:N,y:D.y,z:te,r:13,high:4.6,rgb:Wr,k:1.5})}return w}function v(D){let w=h.get(D);if(w)return w;h.set(D,w=Pp(D));const[S,C,A,T]=D.bounds;for(const B of D.meta.buildings?.frontage??[]){const k=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(B.kind),P=/apartment|office|tower|midrise|highrise|civic|school|church|medical/.test(B.kind),O=/office|medical|fuel|bigbox/.test(B.kind)?Wr:k||P?bi:Rp;for(const R of B.doors??(B.door?[B.door]:[])){if(!R||R.x<S||R.x>=A||R.z<C||R.z>=T||!k&&!P&&jc(...v2(R.x,R.z,a.origin),7)%5>2)continue;const L=R.x+R.dirX*(k?2:1.2),N=R.z+R.dirZ*(k?2:1.2),te=a.groundAt(L,N)??a.groundAt(R.x,R.z);if(te){const ve=(k?3:P?2.8:2.4)+(R.lift??0);w.push({x:R.x+R.dirX*.3,y:te.y+ve,z:R.z+R.dirZ*.3,r:k?10:6,high:ve,rgb:O,k:k?.76:P?.56:.42,turn:Mi(R.x,R.z),ux:R.dirX,uz:R.dirZ,throw:k?2.2:P?1.8:1.3,wall:!0,owner:"b:"+B.id})}}}return w}let g=null,x=0,m=!0,b=0;a.onTile(()=>{m=!0});const y=(D,w,[S,C,A])=>[D*S+w*A,C,-w*S+D*A];function M(D,w){const S=[],C=[],A=[],T=[],B=[],k=[],P=(R,L)=>Math.abs(R-D)<Fo+40&&Math.abs(L-w)<Fo+40;for(const R of t.tiles.values())for(const L of R){const N=Ip[L.kind];if(!(!N||L.box[0]>D+Lo||L.box[2]<D-Lo||L.box[1]>w+Lo||L.box[3]<w-Lo))for(let te=0;te<L.count;te++){const ve=te*le,I=L.data[ve],z=L.data[ve+1],U=L.data[ve+2],G=L.data[ve+5];if(!G)continue;const F=Math.cos(L.data[ve+3]),X=Math.sin(L.data[ve+3]);let H=0,j=0,be=0;const ke=Mi(I,U),De=N.lens.length;for(const[Ea,fe,Mo,...ja]of N.lens){const[Ba,,ka]=y(F,X,[Ea,0,Mo]),X1=y(F,X,ja);S.push(I+Ba,z+fe*G,U+ka,Math.floor(N.r*.5)+.99*ke),C.push(...N.c),A.push(...X1),H+=(I+Ba)/De,j+=(U+ka)/De,be+=(z+fe*G)/De}const[Et,,_]=y(F,X,[0,0,1]),Re=N.shaft&&L.data[ve+11]>0?L.data[ve+11]:N.throw*G,Ya=N.shaft?Math.max(1,Re/(N.throw*G)):1;if(P(H,j)&&T.push({x:H,y:be,z:j,r:N.r*Ya,high:N.high*G,rgb:N.c,k:N.k*Math.min(1.25,Ya),turn:ke,...N.throw?{ux:Et,uz:_,throw:Re,road:N.road}:{}}),N.shaft){const Ea=y(F,X,N.lens[0].slice(3)),fe=Math.hypot(N.high*G,N.throw*G)*.92;B.push(H,be,j,fe*.28),k.push(...Ea,fe)}}}const O=new Set;for(const R of a.tiles.values())for(const L of R.meta.buildings?.covers??[]){if(L.kind!=="fuel"||!L.outer?.length)continue;const N=L.id??L.outer[0].map(Math.round).join();if(!O.has(N)){O.add(N);for(const te of p(L))P(te.x,te.z)&&T.push(te)}}for(const R of a.tiles.values()){const[L,N,te,ve]=R.bounds;if(L<D+Fo&&te>D-Fo&&N<w+Fo&&ve>w-Fo)for(const I of v(R))a.destroyed?.has(I.owner)||T.push(I)}dl(r,S,A,C),dl(c,B,k),s.still(T)}return{update(D,w){const S=he.uNight.value>.02;S&&(n.value=2/(o.domElement?.height||720)),x+=w;const{x:C,z:A}=D.position;b!==a.destroyed?.size&&(b=a.destroyed?.size,m=!0),S&&(!g||x>2.5&&m||Math.hypot(C-g[0],A-g[1])>24)&&(g=[C,A],x=0,m=!1,M(C,A)),l.visible=S&&r.instanceCount>0,d.visible=S&&c.instanceCount>0,s.update(D.position)},refresh(){m=!0}}}const Vo=32,K1=e=>Float64Array.from({length:Vo*Vo},(t,a)=>e(2*Math.PI*(a%Vo)*(a>>5)/Vo));K1(Math.cos);K1(Math.sin);Float64Array.from({length:Vo},(e,t)=>.5-.5*Math.cos(2*Math.PI*t/Vo));Array.from({length:8},(e,t)=>[Math.cos(t*Math.PI/4),Math.sin(t*Math.PI/4)]);[1,2,3].flatMap(e=>Array.from({length:6},(t,a)=>[Math.cos(a*Math.PI/3)*e,Math.sin(a*Math.PI/3)*e]));const zp=["lawn","dry","rough","forest","soil","gravel","sand","crop","mulch","marsh","tundra","scree"];Object.fromEntries(zp.map((e,t)=>[e,t+1]));const No=[1024,4096],vr=[3e3,14e3],Ct=64,Lp=[2400,6e3],Fp=typeof location>"u"||new URLSearchParams(location.search).get("celled")!=="0",Np=e=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${oo*Ct}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${Ct}.)+.5)/${Ct}.);
      if (done.r>.5${e===1?" || done.g>.5":""}) discard;
    }
  }`,Op=`
  if (uNight>.02) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      bool home=diffuseColor.a<.75;
      vec2 room=floor(id*vec2(.33,1.))+floor(vFar.xz*.05);
      float shift=tenantLight(bHash(room),home);
      vec2 size=home?vec2(.4,.46):vec2(.7,.56);
      vec2 coverage=clamp((size*.5-abs(f-.5))/max(px,vec2(.0001))+.5,0.,1.);
      coverage=mix(coverage,size,smoothstep(vec2(.35),vec2(.9),px));
      float pane=coverage.x*coverage.y;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.11),pane*uNight);
      float lit=step(mix(home?.95:.92,home?.48:.62,shift),bHash(id));
      float mean=mix(.05,.45,tenantLight(.5,home));
      vec3 lamp=home?vec3(1.,.68,.415):vec3(1.,.795,.60);
      totalEmissiveRadiance+=lamp*mix(lit,mean,smoothstep(.4,1.1,max(px.x,px.y)))*pane*.18*uNight;
    }
  }
  diffuseColor.a=1.;`,Up=`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`,Hp=`
  float wallPx=fwidth(vGround.y);
  if (vWall>.013) {
    float deep=vWall*375.,along=vGround.x+vGround.z;
    float beds=gNoise(vec2(along*.004,vGround.y*.075+gNoise(vec2(along*.021,3.))*.9)),fine=mix(.5,gNoise(vec2(along*.045,vGround.y*.42)),1.-smoothstep(.8,2.6,wallPx));
    vec3 rock=mix(pal[4],pal[5],.2+.7*beds)*(.62+.34*beds+.3*fine);
    diffuseColor.rgb=mix(diffuseColor.rgb,rock,smoothstep(5.,12.,deep));
  }`;class Fv{constructor({scene:t,world:a,ground:o,water:s,trees:r=null}){Object.assign(this,{scene:t,world:a,ground:o,water:s,trees:r}),this.patches=new Map,this.pending=new Map,this.failed=new Map,this.failedAt=new Map,this.queue=[],this.uncelled=!1,this.root=new Aa,this.root.matrixAutoUpdate=!1,t.add(this.root),this.cover=new Uint8Array(Ct*Ct*4),this.coverTexture=new vo(this.cover,Ct,Ct,qt),this.coverTexture.magFilter=this.coverTexture.minFilter=rt,this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new ne}},this.none=new vo(new Uint8Array(4),1,1,qt),this.none.needsUpdate=!0,this.origin=[0,0],r?.setShown?.(this.coverTexture,this.uniforms.coverOrigin.value,oo*Ct),this.shared=[0,1].map(n=>({ribbon:this.plain(n,"shade"),block:this.plain(n,"color"),bridge:this.plain(n,"color",!0),water:this.still(n)})),a.onTile(()=>{this.dirty=!0}),a.onHorizon=n=>this.queue.push(n),a.distant=this}open(){for(const t of[...this.patches.keys()])this.drop(t);this.pending.clear(),this.failed.clear(),this.failedAt.clear(),this.queue.length=0}hide(t,a){Object.assign(t.uniforms,this.uniforms),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFar;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vFar=(modelMatrix*vec4(transformed,1.)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${Np(a)}`)}plain(t,a,o=!1){const s=new pt({vertexColors:a==="color",side:a==="shade"?Ve:Kn,polygonOffset:a==="shade",polygonOffsetFactor:-1,polygonOffsetUnits:-2});return s.onBeforeCompile=r=>{this.hide(r,t),a==="color"&&(r.uniforms.uHour=he.uHour),r.uniforms.uNight=o?{value:0}:he.uNight,o&&(r.uniforms.finished={value:this.none}),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform float uNight;
${a==="color"?Lc+Us:""}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${a==="shade"?Up:Op}`),a==="shade"&&(r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 shade;varying vec3 vShade;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vShade=shade;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vShade;`).replace("#include <map_fragment>","diffuseColor.rgb=vShade;"))},fa(s,a==="shade"?"road":o?"thing":"roof"),s.customProgramCacheKey=()=>`far:${a}:${t}`,s}still(t){const a=this.water.userData.far(),o=a.onBeforeCompile;return a.onBeforeCompile=(s,r)=>{o(s,r),this.hide(s,t)},a.customProgramCacheKey=()=>`far:water:${t}`,a}terrain(t,a,[o,s,r,n]){const i=new pt,l={...this.ground.uniforms,cover:{value:a},coverBox:{value:new ye(o,s,1/(r-o),1/(n-s))}};return i.onBeforeCompile=c=>{Object.assign(c.uniforms,l),P1(c,"ground"),this.hide(c,t),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
varying float vWall;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vWall=1.-length(normal);`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
varying float vWall;`).replace("#include <color_fragment>",`${Hp}
#include <color_fragment>`)},fa(i,"land"),i.customProgramCacheKey=()=>`far:ground:${t}`,i.own={look:`far:ground:${t}`,uniforms:l},i}heightAt(t,a){for(const o of[0,1]){const s=No[o],r=this.patches.get(`${o}:${Math.floor(t/s)},${Math.floor(a/s)}`);if(!r)continue;const{side:n,heights:i}=r.ground,l=Math.min(n-1.0001,(t-r.bounds[0])/s*(n-1)),c=Math.min(n-1.0001,(a-r.bounds[1])/s*(n-1)),f=Math.floor(l),d=Math.floor(c),h=l-f,u=c-d,p=d*n+f;return(i[p]*(1-h)+i[p+1]*h)*(1-u)+(i[p+n]*(1-h)+i[p+n+1]*h)*u}return null}collidersIn(t,a){const o=No[0]/oo,s=this.patches.get(`0:${Math.floor(t/o)},${Math.floor(a/o)}`);if(!s)return[];const r=s.solids.get(`${t},${a}`);return r?r.colliders??=Vp(r.solid):[]}needed(t,a,o){const s=new Set,r=No[0];for(let n=Math.floor((a-o)/r);n<=Math.floor((a+o)/r);n++)for(let i=Math.floor((t-o)/r);i<=Math.floor((t+o)/r);i++)Math.hypot(Math.max(i*r-t,0,t-(i+1)*r),Math.max(n*r-a,0,a-(n+1)*r))<=o&&s.add(`0:${i},${n}`);return s}update(t,a,o=0,s=0){const r=[],n=performance.now(),i={x:t,z:a,vx:o,vz:s};for(const[m,b]of this.failedAt){if(n-b<45e3||this.pending.has(m))continue;const[y,M]=m.split(":"),[D,w]=M.split(",").map(Number),S=No[y];qs(t,a,[D*S,w*S,(D+1)*S,(w+1)*S])>vr[y]+S&&(this.failed.delete(m),this.failedAt.delete(m))}vr.forEach((m,b)=>{const y=No[b];for(let M=Math.floor((a-m)/y);M<=Math.floor((a+m)/y);M++)for(let D=Math.floor((t-m)/y);D<=Math.floor((t+m)/y);D++){const w=[D*y,M*y,(D+1)*y,(M+1)*y],S=qs(t,a,w),C=`${b}:${D},${M}`;if(S>m||this.patches.has(C)||this.pending.has(C))continue;const A=this.failed.get(C)??0;A&&n-(this.failedAt.get(C)??0)<y2(A)||r.push({key:C,level:b,px:D,pz:M,order:A2(w,i)+(b?25:0)})}}),r.sort((m,b)=>m.order-b.order);const{distance:l,workers:c=[],quick:f}=this.world,d=f?[...l,...c]:l,h=4,u=[...l.map(()=>h),...c.map(()=>2)],p=d.map(()=>0);if(f&&c.length){const m=new Set(this.world.queue.map(b=>b.key));for(const b of this.world.pending.values())b.worker>=0&&!m.has(b.key)&&(u[l.length+b.worker]=0)}const v=M2(this.queue,f,h*d.length);for(const[m,b]of this.pending)!v?.has(m)&&b<p.length&&p[b]++;for(;r.length;){let m=-1;for(let y=0;y<p.length;y++)p[y]<u[y]&&(m<0||p[y]<p[m])&&(m=y);if(m<0)break;const b=r.shift();p[m]++,this.pending.set(b.key,m),d[m].postMessage({type:"horizon",key:b.key,level:b.level,px:b.px,pz:b.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(b.key)??0)>=(this.world.wire?.down?.length?1:3)})}for(const[m,b]of this.patches){const y=No[b.level],M=[b.px*y,b.pz*y,(b.px+1)*y,(b.pz+1)*y],D=qs(t,a,M);D>vr[b.level]+y?this.world.anchors?.some(w=>qs(w.x,w.z,M)<=Lp[b.level])?b.rest||(b.rest=!0,b.group.visible=!1,this.dirty=!0):this.drop(m):b.rest&&D<=vr[b.level]&&(b.rest=!1,b.group.visible=!0,this.dirty=!0)}this.queue.length&&this.install(this.queue.shift());const g=Math.floor(t/oo)-Ct/2,x=Math.floor(a/oo)-Ct/2;(this.dirty||g!==this.origin[0]||x!==this.origin[1])&&this.paintCover(g,x)}paintCover(t,a){this.dirty=!1,this.origin=[t,a],this.cover.fill(0);const o=(r,n,i)=>{r>=0&&n>=0&&r<Ct&&n<Ct&&(this.cover[(n*Ct+r)*4+i]=255)};for(const r of this.world.tiles.values())r.shown&&o(r.tx-t,r.tz-a,0);for(const r of this.patches.values())if(r.level===0&&!r.rest)for(let n=0;n<4;n++)for(let i=0;i<4;i++)o(r.px*4+i-t,r.pz*4+n-a,1);this.coverTexture.needsUpdate=!0,this.trees?.setLate?.(new Set([...this.patches.values()].filter(r=>{if(r.level)return!1;for(let n=0;n<4;n++)for(let i=0;i<4;i++)if(!this.world.tiles.get(`${r.px*4+i},${r.pz*4+n}`)?.shown)return!0;return!1}).map(r=>r.key)));const s=r=>{if(r[1]===":"){const n=this.patches.get(r);return!!(n&&!n.rest)}return!!this.world.tiles.get(r)?.shown};for(const r of this.patches.values())if(!r.rest)for(const n of r.parts){if(n.cells){const d=this.uncelled?n.cells:n.cells.filter(p=>!s(p.key)),h=d.map(p=>p.key).join(" ");if(h===n.shown)continue;n.shown=h;const u=n.mesh.geometry;u.clearGroups(),n.mixed&&u.addGroup(0,n.mixed,0);for(const p of d){const v=u.groups.at(-1);v&&v.start+v.count===p.start?v.count+=p.count:u.addGroup(p.start,p.count,0)}n.mesh.visible=u.groups.length>0;continue}const i=n.ranges.filter(d=>!this.world.tiles.get(d.key)?.shown),l=i.map(d=>d.key).join(" ");if(l===n.shown)continue;n.shown=l,n.mesh.visible=i.length>0;const c=n.mesh.geometry.index;let f=0;for(const d of i)for(let h=0;h<d.count;h++)c.array[f++]=d.start+h;n.mesh.geometry.setDrawRange(0,f),c.needsUpdate=!0}this.uniforms.coverOrigin.value.set(t*oo,a*oo)}install(t){if(t.epoch!==this.world.epoch)return;if(this.pending.delete(t.key),t.error){this.lastError=t.error,this.failed.set(t.key,(this.failed.get(t.key)??0)+1),this.failedAt.set(t.key,performance.now());return}this.failed.delete(t.key),this.failedAt.delete(t.key),this.onPatch?.(t.patch);const{level:a,terrain:o,ribbons:s,water:r,blocks:n,bridges:i=[],cover:l,bounds:c,trees:f}=t.patch,d=new Aa,h=this.shared[a];d.matrixAutoUpdate=!1;const u=(w,S,C={})=>{if(!w.index.length)return null;const A=new Le;A.setAttribute("position",new xe(w.position,3));for(const[B,[k,P]]of Object.entries(C))A.setAttribute(B,new xe(k,P,k instanceof Uint8Array));A.setIndex(new xe(w.index,1)),w.normal?A.setAttribute("normal",new xe(w.normal,4,!0)):A.computeVertexNormals(),hl(A);const T=new Je(A,S);return T.matrixAutoUpdate=!1,d.add(T),T},p=Hc(Si(l.data,l.size)),v=this.terrain(a,p,c),g=u(o,v);g&&(g.renderOrder=4+a);const x=u(s,h.ribbon,{shade:[s.shade,3]}),m=u(r,h.water,{aTone:[r.tone,4]}),b=new Map;for(const[w,S]of[[h.block,n],[h.bridge,i]])for(const C of S){const A=`${Math.floor(C.tx/2)},${Math.floor(C.tz/2)}`+(w===h.bridge?" span":"");b.has(A)||b.set(A,{material:w,list:[]}),b.get(A).list.push(C)}const y=[...b.values()].map(({material:w,list:S})=>{const C=S.reduce((L,N)=>L+N.position.length/3,0),A=new Float32Array(C*3),T=new Int8Array(C*4),B=new Uint8Array(C*4),k=[];let P=0;for(const L of S){const N=L.position.length/3;A.set(L.position,P*3),T.set(L.normal,P*4),B.set(L.color,P*4),k.push({key:`${L.tx},${L.tz}`,start:P,count:N}),P+=N}const O=new Le;O.setAttribute("position",new xe(A,3)),O.setAttribute("normal",new xe(T,4,!0)),O.setAttribute("color",new xe(B,4,!0)),hl(O).setIndex(new xe(new Uint32Array(C),1));const R=new Je(O,w);return R.matrixAutoUpdate=!1,d.add(R),{mesh:R,ranges:k,shown:null}});for(const[w,S]of[[o,g],[s,x],[r,m]])if(S&&w?.cells?.length&&Fp){S.material=[S.material],S.geometry.addGroup(0,w.index.length,0);const C=[];for(let A=0;A<w.cells.length;A+=4)C.push({key:a?`0:${w.cells[A]},${w.cells[A+1]}`:`${w.cells[A]},${w.cells[A+1]}`,start:w.cells[A+2],count:w.cells[A+3]});y.push({mesh:S,cells:C,mixed:w.mixed,shown:null})}const[M,D]=t.key.split(":")[1].split(",").map(Number);if(this.patches.set(t.key,{key:t.key,level:a,px:M,pz:D,group:d,texture:p,own:v,bounds:c,parts:y,solids:new Map(a?[]:n.map(w=>[`${w.tx},${w.tz}`,{solid:w.solid}])),ground:{heights:Wp(o.position,[73,65][a]),side:[73,65][a]}}),f?.length&&this.trees?.addTile(t.key,f),this.root.add(d),this.world.together)for(const w of d.children)this.world.together.join(w);this.dirty=!0,this.onInstall?.(d)}standIns(){const t=new Le,a=(r,n,i=Float32Array,l=!1)=>t.setAttribute(r,new xe(new i(3*n),n,l));a("position",3),a("normal",4,Int8Array,!0),a("color",4,Uint8Array,!0),a("shade",3),a("aTone",4),t.setIndex([0,1,2]),t.boundingSphere=new uo(new K,0);const o=new Aa;o.name="far looks",o.visible=!1;const s=Si(new Uint8Array(8),1);for(const r of[0,1])for(const n of[...Object.values(this.shared[r]),this.terrain(r,s,[0,0,1,1])]){const i=new Je(t,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1}),o.add(i)}return o}drop(t){const a=this.patches.get(t);a&&(this.patches.delete(t),this.root.remove(a.group),a.group.traverse(o=>o.geometry?.dispose()),a.own.dispose(),a.texture.dispose(),this.trees?.removeTile(t),this.dirty=!0)}}function hl(e){e.computeBoundingSphere();for(const t of[...Object.values(e.attributes),...e.index?[e.index]:[]])t.onUpload(Gp);return e}function Gp(){this.array=null}function Wp(e,t){const a=new Float32Array(t*t);for(let o=0;o<a.length;o++)a[o]=e[o*3+1];return a}const Qp=[[-1,-1],[1,-1],[1,1],[-1,1]];function Vp(e){const t=[];for(let a=0;a<e.length;a+=8){const[o,s,r,n,i,l,c,f]=e.subarray(a,a+8),d=Qp.map(([p,v])=>[o+p*i*r-v*l*n,s+p*i*n+v*l*r]),h=d.map(p=>p[0]),u=d.map(p=>p[1]);t.push({type:"prism",ring:d,y0:c,y1:f,kind:"building",provisional:!0,box:[Math.min(...h),Math.min(...u),Math.max(...h),Math.max(...u)]})}return t}export{mv as A,Kr as E,Fv as H,xv as I,Iv as V,uh as a,hh as b,bv as c,wv as d,G5 as e,vh as f,Gd as g,u5 as h,bs as i,Rv as j,Av as k,ph as l,Tv as m,Bv as n,Mv as o,Cv as p,Sv as q,Ev as r,zv as s,Lv as t,yv as u,Pv as v,Gs as w,kv as x,gv as y,Dv as z};
