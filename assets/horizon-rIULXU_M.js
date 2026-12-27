import{e as ee}from"./environment--j7FIgHN.js";import{B as we,g as da,V as _,G as lo,M as Ue,b as pe,ab as F2,f as mi,T as N2,k as D2,O as P2,e as be,m as en,ac as Fr,ad as hn,D as Ke,ae as Rs,af as E2,aa as Wo,E as U1,i as st,ag as tn,ah as At,ai as Xe,aj as B2,ak as ht,al as W1,s as xi,am as on,u as qs,L as it,R as ua,t as co,an as I2,ao as O2,ap as U2,aq as q1,ar as pa,a7 as ye,as as bi,d as ct,w as H1,n as xe,at as W2,au as q2,av as an,a0 as H2,aw as Ls,P as Vo,ax as G2,ay as wi,c as fo,F as yi,a as Po,N as ro,az as V2,j as Le,a6 as _n,C as Je,x as ja,aA as j2,a4 as ys,l as Cs,aB as la,r as G1,a1 as V1,o as Mi,H as K2,Q as j1,aC as $n,aD as ei,aE as K1,aF as Q2,aG as Y2,aH as Oa,a8 as Q1,aI as Z2,S as yt,Y as Nr,aJ as X2,aK as J2,U as Qt,aL as _2,aM as $2,aN as ec,I as jo,aO as Dr,aP as qo,q as tc,h as sn,aQ as Vi}from"./three.core-BmV_rPPg.js";import{l as oc,m as ac}from"./fleet-DHD0ODC3.js";import{H as sc,a as rc,b as nc,j as ic,d as lc,e as cc,S as fc,P as hc,E as Y1,B as ki,f as Z1,g as dc,R as uc,h as pc,m as vc,i as dn,T as gc,k as mc,l as xc,n as bc,o as wc,p as yc}from"./sky-CcQDC2aK.js";import{F as Mc,k as ti,m as So,W as X1,L as J1,n as _1,R as $1,o as Hs,q as el,g as kc,r as Pr,t as Er,l as Sc,U as Ac,c as gs,v as oi,w as zc,x as ji,y as Tc,B as Rc}from"./season-B629n9At.js";import{W as Lc,a as Cc,G as Fc,C as Ht,S as va,r as Nc,T as Fo,i as Dc,t as Pc,d as Ec,h as Ki,j as Bc}from"./world-U_c4NCRw.js";import{H as un,r as zt,L as mr,I as Ic,J as ve,K as re,M as Fs,N as Qi,O as Oc,P as Be,Q as Eo,R as wa,T as Si,U as Uc,V as tl,W as Wc,y as qc,X as xr,Y as Hc,C as Gc,A as ol,Z as Vc,h as al}from"./arrival-k4TtNxYT.js";import{g as sl,a as rl,p as Yi,e as jc,B as nl,r as il,b as Kc,W as ya,c as Ns,Q as Qc,f as ca,h as Zi,S as Xi,K as br,i as Ji,L as pn,G as Yc,j as K,P as q,k as rt,C as me,l as Yt,m as oe,n as _e,M as Tt,D as Ua,F as _i,o as Zc}from"./pieces-CFrYAT2P.js";import{l as ll,s as Jt,a as Xc,S as Jc}from"./season-shade-B2gUCjIe.js";import{S as ai,l as _c}from"./builder-DDNXLxMi.js";import{S as ae}from"./packets-Bw0wcdxO.js";import{a as $c,m as ef,c as tf,b as of,p as af,i as sf,d as rf}from"./cascades-DDA8RPeH.js";import{b as j,C as N,r as Ne,c as Oe,t as Ds,a as at,p as yo,d as Ho,s as Mo,e as Br,f as Ai,g as nf,h as nt,i as $i,j as e0,k as lf,L as ho,l as cf,m as vn,n as ff,o as hf,q as df}from"./props-furniture-BYOX5TyA.js";import{S as uf}from"./spans-DJizXf99.js";import{r as pf,s as cl,a as vf,b as gf,f as mf}from"./plan-market--kEJ8Xld.js";import{W as xf}from"./three.module-B4jCdsIR.js";import{m as bf}from"./BufferGeometryUtils-D7nWqk7m.js";import{c as wf}from"./veil-CGgLUb4_.js";import{n as yf,a as Mf}from"./undo-DHeVjRbj.js";import{e as kf}from"./earcut-B3NWpltw.js";import{A as t0}from"./add-light-jrTkJr8K.js";import"./crop-tags-BodbF3O3.js";import"./mvt-tags-ChHxm2WZ.js";import"./imagery-BMnXZ7u7.js";import"./terrarium-B29wZv3O.js";import"./index-DuwKAYQA.js";import"./keep-BmOm8ee4.js";import{S as ts,o as o0,a as Ma,r as Sf,e as Af,i as zf}from"./scheduler-BKf6gLyF.js";function Tf(e,t){const[o,a]=[3,4].map(r=>{const n=new we,i=(f,l)=>n.setAttribute(f,new pe(new Float32Array(3*l),l));return i("position",3),i("normal",3),i("uv",2),i("color",r),n.setIndex([0,1,2]),n.boundingSphere=new da(new _,0),n}),s=new lo;s.name="specks";for(const{material:r,cast:n=!0,rgba:i=!1}of t){const f=new Ue(i?a:o,r);Object.assign(f,{castShadow:n,receiveShadow:!0,frustumCulled:!1,matrixAutoUpdate:!1}),s.add(f)}return s.visible=!1,e.add(s),s}const Rf=e=>[[e.material].flat().map(t=>t.uuid).join(),e.castShadow,e.receiveShadow,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,e.customDepthMaterial?.uuid,e.geometry.attributes.color?.itemSize,e.geometry.isInstancedBufferGeometry].join("|");function a0(e){let t;if(e.isSkinnedMesh)t=new F2(e.geometry,e.material),t.bind(e.skeleton,e.bindMatrix);else if(e.isInstancedMesh)t=new mi(e.geometry,e.material,0),t.instanceMatrix=e.instanceMatrix,t.instanceColor=e.instanceColor,t.count=1;else if(e.isBatchedMesh)t=new Ue(e.geometry,e.material),Object.assign(t,{isBatchedMesh:!0,_colorsTexture:null,_multiDrawStarts:new Int32Array(1),_multiDrawCounts:new Int32Array([3]),_multiDrawCount:1});else if(e.isMesh)t=new Ue(e.geometry,e.material);else if(e.isLineSegments)t=new N2(e.geometry,e.material);else if(e.isPoints)t=new D2(e.geometry,e.material);else return null;return Object.assign(t,{castShadow:e.castShadow,receiveShadow:e.receiveShadow,customDepthMaterial:e.customDepthMaterial,frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:e.renderOrder}),t}function up(e,t){const o=new Set,a=new lo,s=[],r=[];e.traverse(l=>{if(!l.material||!l.geometry?.attributes?.position)return;const c=Rf(l);if(o.has(c))return;o.add(c);const h=a0(l);h&&r.push(h);const u=l.geometry;h&&u.isInstancedBufferGeometry&&u.instanceCount===0&&(s.push(u),u.instanceCount=1)});const n=r.filter(l=>l.isInstancedMesh),i=r.filter(l=>!l.isInstancedMesh),f=l=>l.filter(c=>c.castShadow);for(let l=0,c=f(n),h=f(i);l<Math.max(c.length,h.length);l++)for(const u of[c,h])u.length&&a.add(l<u.length?u[l]:a0(u[l%u.length]));for(const l of r)l.parent||a.add(l);e.add(a);try{t()}finally{e.remove(a);for(const l of s)l.instanceCount=0;for(const l of a.children)l.isInstancedMesh&&(l.instanceMatrix=l.instanceColor=null)}return o.size}const Lf=P2.prototype.onBeforeShadow;class Cf{constructor(){this.list=[],this.made=!1;const t=this,o={test:()=>!0},a={test:()=>!1};this.rest={visible:!0,layers:a,get children(){return t.made||t.gather(),t.list}},this.scene={visible:!0,layers:o,children:[],isScene:!0,traverse:s=>this.real.traverse(s)}}of(t,o,a){return this.real=t,this.first=a,this.layers=o.layers,this.made=!1,this.list.length=0,this.scene.children=t.visible?a?[a,this.rest]:[this.rest]:[],this.scene}gather(){this.made=!0;for(const t of this.real.children)t!==this.first&&this.visit(t)}visit(t){if(t.visible===!1)return;if(t.castShadow&&(t.isMesh||t.isLine||t.isPoints)&&t.layers.test(this.layers)){(t.children.length||!(t.isInstancedMesh&&t.count===0&&t.onBeforeShadow===Lf))&&this.list.push(t);return}const{children:o}=t;for(let a=0;a<o.length;a++)this.visit(o[a])}add(t){this.made&&t.castShadow&&!this.list.includes(t)&&this.list.push(t)}done(){this.made=!1,this.list.length=0,this.real=this.first=null}}const Ff=typeof location>"u"||new URLSearchParams(location.search).get("lean")!=="0";function Nf(e){if(e.lean)return e.lean;const t=e.renderBufferDirect,o=e.getContext(),{properties:a,info:s}=e,r=e.lean={on:Ff,empty:0,quick:0,full:0,direct:M,away:()=>{u=!0}},n=new WeakMap,i={frame:-1,camera:null,scene:null,material:null,version:0,side:0,receives:!1,program:null,alphas:0,instanced:!1,tinted:!1,worn:null},f=new be;let l=null,c=null,h=null,u=!1;const d=new WeakSet,p=k=>{const z=k.target;n.delete(z),z.removeEventListener("dispose",p),z===h&&(l=c=h=null)},v=k=>{const z=k.target;d.delete(z),z.removeEventListener("dispose",v),n.delete(z),z===c&&(l=c=h=null)};function g(k,z,T){const R=k.isInstancedMesh?k:z;let C=n.get(R);C||(n.set(R,C={geometry:z,index:null,names:[],buffers:[],matrix:null,colour:null,arrays:[]}),R!==z&&R.addEventListener("dispose",p)),x(C,k,z)||(Object.assign(C,{geometry:z,index:z.index,names:Object.keys(z.attributes),matrix:k.instanceMatrix??null,colour:k.instanceColor??null}),C.buffers=C.names.map(P=>z.attributes[P]),C.arrays.length=0),C.version=z.index.version,C.arrays.includes(T)||C.arrays.push(T,l)}function x(k,z,T){if(k.geometry!==T||k.index!==T.index||k.matrix!==(z.instanceMatrix??null)||k.colour!==(z.instanceColor??null))return!1;const{names:R,buffers:C}=k;for(let P=0;P<R.length;P++)if(T.attributes[R[P]]!==C[P])return!1;return!0}function m(k,z,T,R,C){return(R===i.material?R.version===i.version:b(R))&&k===i.camera&&z===i.scene&&s.render.frame===i.frame&&(z===null||C.receiveShadow===i.receives)&&!!C.isInstancedMesh===i.instanced&&!!C.instanceColor===i.tinted&&(T.attributes.color?.itemSize??0)===i.alphas&&!R.uniformsNeedUpdate}function b(k){const z=k.kin;if(!z||z.family!==i.material?.kin?.family)return!1;const T=a.get(k);return T.currentProgram===i.program&&T.__version===k.version}function w(k){const z=k.kin??null;if(i.worn===z)return!0;const{map:T}=i.program.getUniforms(),{own:R}=z;for(const C in R){const P=R[C].value,O=T[C];if(O&&P?.isTexture){const B=a.get(P);if(O.cache[0]===void 0||!B.__webglTexture||B.__version!==P.version)return!1}}for(const C in R){const{value:P}=R[C],O=T[C];O&&(P?.isTexture?e.state.bindTexture(o.TEXTURE_2D,a.get(P).__webglTexture,o.TEXTURE0+O.cache[0]):O.setValue(o,P))}return i.worn=z,!0}const y=(k,z,T)=>T.isMesh&&!!k.index?.array&&!T.isSkinnedMesh&&!T.isBatchedMesh&&!T.morphTexture&&!z.wireframe&&!z.uniformsGroups&&!k.morphAttributes.position&&!k.morphAttributes.normal&&!k.morphAttributes.color;e.renderBufferDirect=(k,z,T,R,C,P)=>{if(r.on&&(C.isInstancedMesh?C.count===0:T.instanceCount===0)){r.empty++;return}if(r.on&&y(T,R,C)&&m(k,z,T,R,C)){const O=n.get(C.isInstancedMesh?C:T);if(O&&O.version===T.index.version&&x(O,C,T)){const{arrays:B}=O;let L=0;for(;L<B.length&&B[L]!==i.program;)L+=2;if(L<B.length&&w(R)&&S(C)){R.side!==i.side&&(i.side=R.side,e.state.setMaterial(R,f.determinantAffine()<0)),A(T,C,P,B[L+1]);return}}}M(k,z,T,R,C,P)};function M(k,z,T,R,C,P){if(u&&(o.bindVertexArray(l),u=!1),i.material?.kin&&i.frame===s.render.frame&&w(i.material),t(k,z,T,R,C,P),r.full++,l=o.getParameter(o.VERTEX_ARRAY_BINDING),c=T,h=C,d.has(T)||(d.add(T),T.addEventListener("dispose",v)),i.worn=R.kin??null,!y(T,R,C))return i.material=null,l;const O=a.get(R).currentProgram;return Object.assign(i,{frame:s.render.frame,camera:k,scene:z,material:R,version:R.version,side:R.side,receives:C.receiveShadow,program:O,alphas:T.attributes.color?.itemSize??0,instanced:!!C.isInstancedMesh,tinted:!!C.instanceColor}),f.copy(C.matrixWorld),g(C,T,O),l}function S(k){if(f.equals(k.matrixWorld))return!0;if(k.matrixWorld.determinantAffine()<0!=f.determinantAffine()<0)return!1;const z=i.program.getUniforms();return z.setValue(o,"modelViewMatrix",k.modelViewMatrix),z.setValue(o,"normalMatrix",k.normalMatrix),z.setValue(o,"modelMatrix",k.matrixWorld),f.copy(k.matrixWorld),!0}function A(k,z,T,R){const{index:C,drawRange:P}=k;let O=Math.max(0,P.start),B=P.start+P.count;if(T&&(O=Math.max(O,T.start),B=Math.min(B,T.start+T.count)),B=Math.min(B,C.count),!(B>O))return;o.bindVertexArray(R),u=!0,r.quick++;const{array:L}=C,E=L.BYTES_PER_ELEMENT,U=E===4?o.UNSIGNED_INT:E===2?o.UNSIGNED_SHORT:o.UNSIGNED_BYTE,G=z.isInstancedMesh?z.count:k.isInstancedBufferGeometry?Math.min(k.instanceCount,k._maxInstanceCount??1/0):1;z.isInstancedMesh||k.isInstancedBufferGeometry?o.drawElementsInstanced(o.TRIANGLES,B-O,U,O*E,G):o.drawElements(o.TRIANGLES,B-O,U,O*E),s.update(B-O,o.TRIANGLES,G)}return e.setOpaqueSort?.(oc),r}const Df=new Map([[Float32Array,5126],[Int16Array,5122],[Uint16Array,5123],[Int8Array,5120],[Uint8Array,5121],[Uint8ClampedArray,5121]]),Pf=new Map([[Int16Array,32767],[Uint16Array,65535],[Int8Array,127],[Uint8Array,255],[Uint8ClampedArray,255]]),s0=6e6,Ef=12e5,Bf=90,If=.5,Of=5e5,Uf=6,r0=new Map;function Wf(e){if(!e.index?.array||e.isInstancedBufferGeometry||Object.keys(e.morphAttributes).length)return null;const t=e.attributes.position?.count,o=[];let a=0,s="";for(const n in e.attributes){const i=e.attributes[n],f=i.array&&Df.get(i.array.constructor);if(!f||i.isInterleavedBufferAttribute||i.isInstancedBufferAttribute||i.count!==t||i.gpuType!==void 0&&i.gpuType!==1015)return null;const{constructor:l}=i.array,c=i.itemSize===3&&l!==Float32Array?i.normalized?Pf.get(l):1:null;o.push({name:n,type:f,size:i.itemSize,normalized:i.normalized,at:a,Kind:l,fourth:c}),a+=i.itemSize*i.array.BYTES_PER_ELEMENT+3&-4,s+=`${n}:${f}:${i.itemSize}:${i.normalized}|`}if(!o.length)return null;let r=r0.get(s);return r||r0.set(s,r={key:s,parts:o,stride:a}),r}class qf{constructor(t,o,a=()=>{}){const s=this.gl=t.getContext();this.clean=o,this.moved=a,this.multi=s.getExtension?.("WEBGL_multi_draw")??null,this.on=!0,this.use=!0,this.waiting=new Map,this.shelves=new Set,this.making=null,this.shed=[],this.waited=0,this.least=Ef,this.stats={shelved:0,made:0,bytes:0,left:0}}offer(t){if(t.waits||t.shut)return;if(!(t.layout=Wf(t.geometry))){t.shut=!0;return}t.waits=!0;const a=this.waiting.get(t.look);a?a.push(t):this.waiting.set(t.look,[t])}drop(t){const{shelf:o}=t;t.waits=!1,o&&(t.shelf=null,o.members.delete(t),o.live-=t.bytes,this.stats.shelved--,this.stats.left++,o.members.size||this.remove(o))}remove(t){if(!this.shelves.delete(t))return;const{gl:o}=this;for(const a of t.arrays.values())o.deleteVertexArray(a);o.deleteBuffer(t.corners),o.deleteBuffer(t.index),this.stats.bytes-=t.size}tick(){for(let l=0;l<Uf&&this.shed.length;l++){const c=this.shed.pop();c.shelf&&this.release(c)}if(!this.on)return;if(this.making){this.make(this.making);return}if(this.waited++,this.waited%15)return;const t=new Map;for(const[l,c]of this.waiting){const h=c.filter(u=>u.waits);if(!h.length){this.waiting.delete(l);continue}this.waiting.set(l,h);for(const u of h){let d=t.get(u.layout);d||t.set(u.layout,d={bytes:0,looks:new Map});const p=gn(u);d.bytes+=p,d.looks.set(l,(d.looks.get(l)??0)+p)}}let o=null,a=null;for(const[l,c]of t)(!o||c.bytes>o.bytes)&&(o=c,a=l);if(!o||o.bytes<this.least||o.bytes<s0&&this.waited<Bf)return;this.waited=0;const s=[];let r=0;for(const[l]of[...o.looks].sort((c,h)=>h[1]-c[1]))for(const c of this.waiting.get(l))c.layout!==a||r>=s0||(s.push(c),r+=gn(c));let n=0,i=0;for(const l of s)n+=l.geometry.attributes.position.count,i+=l.geometry.index.count;const f=new ArrayBuffer(n*a.stride);this.making={layout:a,members:s,next:0,corner:0,at:0,data:f,views:a.parts.map(l=>new l.Kind(f)),index:new Uint32Array(i),starts:new Map,shelf:null,sent:0}}make(t){const{gl:o}=this;if(t.next<t.members.length){const n=performance.now()+If;do this.copy(t,t.members[t.next++]);while(t.next<t.members.length&&performance.now()<n);return}if(!t.shelf){const n=t.data.byteLength+t.index.byteLength;t.shelf={layout:t.layout,corners:o.createBuffer(),index:o.createBuffer(),arrays:new Map,members:new Set,live:0,size:n,starts:null,counts:null,n:0,list:[]},o.bindVertexArray(null),o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,t.shelf.index),o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,null),this.moved();for(const[i,f]of[[t.shelf.corners,t.data.byteLength],[t.shelf.index,t.index.byteLength]])o.bindBuffer(o.COPY_WRITE_BUFFER,i),o.bufferData(o.COPY_WRITE_BUFFER,f,o.STATIC_DRAW);o.bindBuffer(o.COPY_WRITE_BUFFER,null),this.shelves.add(t.shelf),this.stats.bytes+=n,this.stats.made++;return}const a=t.data.byteLength,s=a+t.index.byteLength;if(t.sent<s){const n=t.sent<a,i=n?t.sent:t.sent-a,f=Math.min(Of,(n?a:s-a)-i);o.bindBuffer(o.COPY_WRITE_BUFFER,n?t.shelf.corners:t.shelf.index),o.bufferSubData(o.COPY_WRITE_BUFFER,i,new Uint8Array(n?t.data:t.index.buffer,i,f)),o.bindBuffer(o.COPY_WRITE_BUFFER,null),t.sent+=f;return}this.making=null;const{shelf:r}=t;for(const[n,i]of t.starts){if(!n.waits||n.turn!==i.turn||!this.clean(n,n.geometry)){n.waits&&(n.waits=!1,n.quiet=0);continue}n.shelf&&this.drop(n),n.waits=!1,n.shelf=r,n.start=i.at,n.bytes=i.bytes,r.members.add(n),r.live+=i.bytes,this.shed.push(n),this.stats.shelved++}for(const[n,i]of this.waiting){const f=i.filter(l=>l.waits);f.length?this.waiting.set(n,f):this.waiting.delete(n)}r.members.size||this.remove(r);for(const n of this.shelves)if(n!==r&&n.live<n.size*.45)for(const i of n.members)this.offer(i)}copy(t,o){if(!o.waits||!o.geometry.index.array)return;const a=o.geometry,{parts:s,stride:r}=t.layout,n=a.attributes.position.count,i=a.index.array,f=t.corner;s.forEach((l,c)=>{const h=a.attributes[l.name].array,u=t.views[c],d=u.BYTES_PER_ELEMENT,p=r/d,{size:v,fourth:g}=l;let x=(f*r+l.at)/d;for(let m=0,b=0;m<n;m++,x+=p){for(let w=0;w<v;w++)u[x+w]=h[b++];g!==null&&(u[x+3]=g)}});for(let l=0;l<i.length;l++)t.index[t.at+l]=i[l]+f;t.starts.set(o,{at:t.at,turn:o.turn,bytes:gn(o)}),t.corner+=n,t.at+=i.length}release(t){t.releasing=!0,t.arrays.length=0,t.geometry.dispose(),t.releasing=!1}arrays(t,o){let a=t.arrays.get(o);if(a)return a;const{gl:s}=this,r=o.getAttributes();t.arrays.set(o,a=s.createVertexArray()),s.bindVertexArray(a),s.bindBuffer(s.ARRAY_BUFFER,t.corners);for(const n of t.layout.parts){const i=r[n.name]?.location??-1,f=n.fourth===null?n.size:4;i<0||(s.enableVertexAttribArray(i),r[n.name].type===s.INT||r[n.name].type===s.UNSIGNED_INT?s.vertexAttribIPointer(i,f,n.type,t.layout.stride,n.at):s.vertexAttribPointer(i,f,n.type,n.normalized,t.layout.stride,n.at))}return s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.index),a}put(t,o,a){if(!t.starts||t.n===t.starts.length){const s=r=>{const n=new Int32Array(Math.max(32,t.n*2));return r&&n.set(r),n};t.starts=s(t.starts),t.counts=s(t.counts)}t.starts[t.n]=o*4,t.counts[t.n++]=a}draw(t){const{gl:o,multi:a}=this,{starts:s,counts:r,n}=t;if(t.n=0,!n)return 0;if(a&&n>1)return a.multiDrawElementsWEBGL(o.TRIANGLES,r,0,o.UNSIGNED_INT,s,0,n),1;for(let i=0;i<n;i++)o.drawElements(o.TRIANGLES,r[i],o.UNSIGNED_INT,s[i]);return n}}const gn=e=>e.geometry.attributes.position.count*e.layout.stride+e.geometry.index.count*4,Hf=typeof location>"u"||new URLSearchParams(location.search).get("together")!=="0",fl=(e,t,o=new Set)=>{if(e.then.has(t))return!0;o.add(e);for(const a of e.then)if(!o.has(a)&&fl(a,t,o))return!0;return!1},Gf=typeof location>"u"||new URLSearchParams(location.search).get("shelves")!=="0",Vf=typeof location>"u"||new URLSearchParams(location.search).get("flat")!=="0",jf=40,n0=new Map;function Kf(e){let t="";for(const a in e.attributes){const s=e.attributes[a];t+=a+s.itemSize+s.normalized+"|"}let o=n0.get(t);if(!o){n0.set(t,o=new we);for(const a in e.attributes){const s=e.attributes[a];o.setAttribute(a,new pe(new Float32Array(3*s.itemSize),s.itemSize,s.normalized))}o.setIndex(new pe(new Uint16Array(3),1)),o.setDrawRange(0,0)}return o}const i0=e=>{e.holder&&(e.holder.sent=!1)};{const e=pe.prototype,{set:t}=Object.getOwnPropertyDescriptor(e,"needsUpdate");Object.defineProperty(e,"needsUpdate",{configurable:!0,set(o){t.call(this,o),i0(this)}});for(const o of["setAttribute","setIndex","deleteAttribute"]){const a=we.prototype[o];we.prototype[o]=function(...s){return i0(this),a.apply(this,s)}}}const l0=new we,c0=new en;class Qf{constructor({renderer:t,scene:o}){this.renderer=t,this.gl=t.getContext(),this.lean=Nf(t),this.looks=new Map,this.members=new Map,this.order=[],this.homes=new Map,this.turn={cover:null,look:null},this.frame=0,this.on=Hf,this.root=new lo,this.root.name="together",this.root.matrixAutoUpdate=!1,this.stats={drawn:0,groups:0,asked:0,alone:0},this.gone=a=>{this.members.get(a.target)?.releasing||this.leave(a.target)},this.shelves=new qf(t,(a,s)=>this.clean(a,s),()=>this.lean.away()),this.shelves.on=Gf,this.close=0,this.flat=new Float64Array(24),this.keys=new Float64Array(256),this.which=new Int32Array(256),this.open=[],this.casters=new Cf,this.casters.on=Vf,this.hook(o)}hook(t){const o=t.onBeforeRender,a=t.onAfterRender,{root:s}=this,r=this.renderer.shadowMap;if(t.onBeforeRender=(...n)=>{if(o.apply(t,n),this.frame++,this.casting=!1,this.close=n[2]?.near??0,this.on&&this.shelves.tick(),t.children[0]!==s&&(t.children.unshift(s),s.parent=t),this.on)for(const i of this.homes.values())this.sort(i)&&(i.group.children=i.now)},t.onAfterRender=(...n)=>{t.children[0]===s&&(t.children.shift(),s.parent=null);for(const i of this.homes.values())i.group.children===i.now&&(i.group.children=i.all,i.now.length=i.loose);a.apply(t,n)},r?.render){const n=r.render;r.render=(i,f,l)=>{this.casting=!0;const{casters:c}=this;try{n.call(r,i,c.on?c.of(f,l,s.parent===f?s:null):f,l)}finally{this.casting=!1,c.done()}c.on&&this.trim(f,l)}}}trim(t,o){const a=this.renderer.renderLists?.get(t,0).opaque;if(!a)return;let s=0;for(let r=0;r<a.length;r++){const n=a[r];n.object.blank?.(o)||(a[s++]=n)}this.stats.blank=a.length-s,a.length=s}home(t){const o={group:t,all:t.children,now:[],loose:0,count:-1,update:t.updateMatrixWorld,changed:()=>{o.count=-1}};this.homes.set(t,o);for(const a of["childadded","childremoved"])t.addEventListener(a,o.changed);return t.updateMatrixWorld=a=>{if(a||t.matrixWorldNeedsUpdate||t.children!==o.all||o.count!==o.all.length)o.update.call(t,a);else for(let s=0;s<o.loose;s++)o.now[s].updateMatrixWorld(a)},o}sort(t){const{children:o}=t.group;if(t.all===o&&t.count===o.length)return!0;t.all=o,t.count=o.length,t.now.length=0;for(const a of o)this.members.get(a.geometry)?.mesh!==a&&t.now.push(a);if(t.loose=t.now.length,t.loose<t.count)return!0;this.homes.delete(t.group),t.group.updateMatrixWorld=t.update;for(const a of["childadded","childremoved"])t.group.removeEventListener(a,t.changed);return!1}join(t){const o=Array.isArray(t.material)?t.material[0]:t.material,a=t.geometry,s=o.own??null;if(Array.isArray(t.material)&&t.material.length>1||!a.index||o.transparent&&!o.lies||t.customDepthMaterial||t.isInstancedMesh||t.isSkinnedMesh)return!1;const r=[s?s.look:o.id,o.side,a.attributes.color?.itemSize??0,t.renderOrder,t.castShadow,t.receiveShadow].join("|");let n=null,i=0;do{const d=r+"|"+i++;n=this.looks.get(d),n||this.looks.set(d,n=this.look(t,s))}while(s?.uniforms&&!this.follow(n,s.uniforms.cover?.value));const f={mesh:t,geometry:a,look:n,own:s?.uniforms??null,material:t.material,size:a.index.array.BYTES_PER_ELEMENT,buffers:[],dummy:null,arrays:[],alone:0,looked:0,sent:!1,z:0,turn:0,quiet:0,shelf:null,start:0,bytes:0,waits:!1,shut:!1,releasing:!1,layout:null},{members:l}=n,c=l.length*4,{center:h,radius:u}=a.boundingSphere;if(n.balls.length<c+4){const d=new Float64Array(c*2+64),p=new Uint8Array(d.length/4);d.set(n.balls),n.balls=d,p.set(n.sent),n.sent=p}return n.sent[l.length]=0,n.balls.set([h.x,h.y,h.z,-u],c),l.push(f),n.lent.push(f),this.members.set(a,f),a.addEventListener("dispose",this.gone),!0}follow(t,o){const{turn:a,order:s}=this,r=a.cover===o?a.look:null,n=r&&r!==t&&!r.then.has(t);if(n&&fl(t,r))return!1;a.cover=o,a.look=t;const i=s.includes(t);if(i||s.push(t),n&&r.then.add(t),i&&!n)return!0;const f=new Set,l=[],c=h=>{if(!f.has(h)){f.add(h);for(const u of s)u.then.has(h)&&c(u);l.push(h)}};return s.forEach(c),this.order=l,l.forEach((h,u)=>{for(const{proxy:d}of h.parts)d.renderOrder=h.base+.05+u*1e-5}),!0}leave(t){const o=this.members.get(t);if(!o)return;t.removeEventListener("dispose",this.gone),this.free(o),this.members.delete(t),this.shelves.drop(o);const{members:a,lent:s,balls:r,sent:n}=o.look,i=a.indexOf(o),f=a.length-1,l=s.indexOf(o);a[i]=a[f],a.pop(),r.copyWithin(i*4,f*4,f*4+4),n[i]=n[f],l>=0&&s.splice(l,1),o.mesh.layers.mask=1;const c=this.homes.get(o.mesh.parent);c&&(c.count=-1,c.group.children===c.now&&!c.now.includes(o.mesh)&&c.now.push(o.mesh));for(const h of o.look.parts)for(const u of[h.seen,h.cast]){const d=u.indexOf(o);d>=0&&u.splice(d,1)}}look(t,o){const a={parts:[],members:[],balls:new Float64Array(64),sent:new Uint8Array(16),lent:[],free:!1,then:new Set,base:t.renderOrder},{lies:s}=t.material,r=t.renderOrder+(o?.05:0);return s?s.over?(this.part(a,t,t.renderOrder-.06,(n,i)=>this.behind(n,i,s.over)),this.part(a,t,t.renderOrder-.04,(n,i)=>!this.behind(n,i,s.over))):this.part(a,t,t.renderOrder-.05):this.part(a,t,r),a}behind(t,o,a){const s=this.homes.get(t.mesh.parent)?.all??t.mesh.parent.children;return t.among!==s.length&&(t.among=s.length,t.other=s.find(r=>r.material===a)),t.other?o>this.depth(t.other.geometry.boundingSphere.center):!1}depth(t){const{normal:o,constant:a}=this.near;return-1/(o.x*t.x+o.y*t.y+o.z*t.z+a+this.close)}part(t,o,a,s=null){const r=new Ue(l0,c0),n={proxy:r,look:t,takes:s,seen:[],cast:[],blend:!!o.material.transparent};t.parts.push(n),Object.assign(r,{matrixAutoUpdate:!1,castShadow:o.castShadow,receiveShadow:o.receiveShadow,renderOrder:a,raycast(){}}),r.intersectsFrustum=i=>this.gather(n,i),r.onAfterRender=(i,f,l,c,h)=>{this.draw(n,n.seen,l,f,c,h)},r.onAfterShadow=(i,f,l,c,h,u)=>{this.draw(n,n.cast,c,null,h,u)},this.root.add(r)}gather(t,o){const a=this.casting?t.cast:t.seen,{proxy:s,takes:r,blend:n}=t,{look:i}=t,{members:f,balls:l,lent:c,sent:h}=i,u=o.planes,{on:d,frame:p,flat:v}=this;if(this.near=u[5],a.length=0,!d){if(!i.free){i.free=!0;for(const y of f)y.mesh.layers.mask=1}return!1}if(i.free){i.free=!1;for(const y of f)y.mesh.layers.mask=0}let g=0,x=0,{keys:m,which:b}=this;for(let y=0;y<c.length;y++){const M=c[y];M.alone===p?c[g++]=M:M.mesh.layers.mask=0}c.length=g;for(let y=0;y<6;y++){const{normal:M,constant:S}=u[y];v[y*4]=M.x,v[y*4+1]=M.y,v[y*4+2]=M.z,v[y*4+3]=S}for(let y=0;y<f.length;y++){const M=y*4,S=l[M],A=l[M+1],k=l[M+2],z=l[M+3];let T=0;for(;T<24&&!(v[T]*S+v[T+1]*A+v[T+2]*k+v[T+3]<z);)T+=4;if(T<24&&(h[y]||f[y].mesh.frustumCulled))continue;const R=f[y],{mesh:C}=R;if(R.alone===p)continue;const P=C.parent;if(!C.visible||!P||!P.visible||!P.parent||!P.parent.visible)continue;const O=C.geometry,B=O.boundingSphere.center;if(R.looked!==p&&!this.clean(R,O)){this.note(R,O),h[y]=1,R.alone=p,C.layers.mask=1,c.push(R);const E=this.homes.get(P)??this.home(P);P.children===E.now&&!E.now.includes(C)&&E.now.push(C),this.casting&&this.casters.add(C),this.stats.alone++;continue}R.looked!==p&&(R.looked=p,++R.quiet===jf&&!Array.isArray(C.material)&&this.shelves.offer(R));const L=this.depth(B);if(!(r&&!r(R,L))){if(x===m.length){const E=new Float64Array(x*2);E.set(m),m=this.keys=E;const U=new Int32Array(x*2);U.set(b),b=this.which=U}m[x]=n?-L:R.own?R.material.id??R.material[0].id:L,b[x++]=y}}if(!x)return!1;this.put(x);for(let y=0;y<x;y++)a[y]=f[b[y]];const[{mesh:w}]=a;return s.geometry=a[0].dummy??=Kf(w.geometry),s.material=Array.isArray(w.material)?w.material[0]:w.material,!0}put(t){const{keys:o,which:a}=this;for(let s=1;s<t;s++){const r=o[s];if(o[s-1]<=r)continue;let n=0,i=s-1;for(;n<i;){const l=n+i>>1;o[l]>r?i=l:n=l+1}const f=a[s];if(s-n>24)o.copyWithin(n+1,n,s),a.copyWithin(n+1,n,s);else for(let l=s;l>n;l--)o[l]=o[l-1],a[l]=a[l-1];o[n]=r,a[n]=f}}clean(t,o){return!t.sent||o!==t.geometry||t.mesh.material!==t.material?!1:!t.own||this.picture(t.own.cover.value)}picture(t){if(t.held===this.frame)return!0;const o=this.renderer.properties.get(t);return o.__webglTexture===void 0||o.__version!==t.version?!1:(t.held=this.frame,!0)}note(t,o){this.shelves.drop(t),t.turn++,t.quiet=0,t.shut=!1,t.sent=!0,t.material=t.mesh.material,this.free(t),t.buffers=[o,o.index,...Object.values(o.attributes)];for(const a of t.buffers)a.holder&&a.holder!==t?t.sent=!1:a.holder=t;t.arrays.length=0,t.dummy=null}free(t){for(const o of t.buffers)o.holder===t&&(o.holder=null);t.buffers.length=0}draw(t,o,a,s,r,n){if(!o.length)return;const{gl:i,renderer:f,stats:l,open:c}=this,{proxy:h}=t,u=f.properties.get(n).currentProgram,d=f.info.render,p=o[0].own&&u?u.getUniforms().map:null,v=p?.cover&&p.coverBox?p:null,g=v?i.TEXTURE0+v.cover.cache[0]:0,x=t.blend||!!o[0].own;l.groups++;for(let m=0;m<o.length;m++){const b=o[m],w=b.geometry,{arrays:y,shelf:M}=b;if(M&&this.shelves.use){x&&c.length&&c[0]!==M&&this.unload(c,v,g,u),M.list.length||c.push(M),M.list.push(b);continue}c.length&&x&&this.unload(c,v,g,u),v&&this.dress(v,b.own,g);let S=0;for(;S<y.length&&y[S]!==u;)S+=2;if(S<y.length)i.bindVertexArray(y[S+1]);else{const{count:C}=w.drawRange;w.drawRange.count=0,y.push(u,this.lean.direct(a,s,w,n,h,null)),w.drawRange.count=C,l.asked++}const A=b.size===4?i.UNSIGNED_INT:i.UNSIGNED_SHORT,{start:k,count:z}=w.drawRange,T=Math.min(k+z,w.index.count),R=Array.isArray(b.mesh.material)?w.groups:null;if(!R)T>k&&(i.drawElements(i.TRIANGLES,T-k,A,k*b.size),d.calls++,d.triangles+=(T-k)/3,l.drawn++);else for(let C=0;C<R.length;C++){const P=Math.max(k,R[C].start),O=Math.min(T,R[C].start+R[C].count);O>P&&(i.drawElements(i.TRIANGLES,O-P,A,P*b.size),d.calls++,d.triangles+=(O-P)/3,l.drawn++)}}c.length&&this.unload(c,v,g,u),v&&this.dress(v,o[0].own,g),this.lean.away(),o.length=0,s&&(h.geometry=l0,h.material=c0)}unload(t,o,a,s){const{gl:r,stats:n,shelves:i}=this,{render:f}=this.renderer.info;for(const l of t){const{list:c}=l;r.bindVertexArray(i.arrays(l,s));for(let h=0;h<c.length;h++){const u=c[h],{index:d,drawRange:{start:p,count:v}}=u.geometry,g=Math.min(p+v,d.count)-p;g>0&&(o&&this.dress(o,u.own,a),i.put(l,u.start+p,g),f.triangles+=g/3,n.drawn++,o&&(f.calls+=i.draw(l)))}f.calls+=i.draw(l),c.length=0}t.length=0}dress(t,o,a){const{gl:s,renderer:r}=this;t.coverBox.setValue(s,o.coverBox.value),t.coverMarks?.setValue(s,o.coverMarks?.value??0),r.state.bindTexture(s.TEXTURE_2D_ARRAY,r.properties.get(o.cover.value).__webglTexture,a)}}const Ir={corn:["#3f6a34","#5c8244","#7d9c52"],sorghum:["#607e43","#77944e","#91a961"],soybean:["#436739","#658743","#85a453"],cotton:["#516b3d","#748546","#92a061"],vegetable:["#487654","#70a072","#a2bd82"],vineyard:["#566b35","#74883e","#91a154"],grain:["#928e4b","#b5ab68","#cec17c"],hay:["#948251","#bba26a","#d7be82"]};function Yf(e,{a:t,n:o,size:a,random:s}){t.scale(a/256,a/256),o.scale(a/256,a/256);const r=Ir[e],n=()=>r[Math.floor(s()*r.length)];function i(c,h,u,d,p,v,g,x){t.beginPath(),t.moveTo(c,h),t.quadraticCurveTo(u,d,p,v),t.strokeStyle=x,t.lineWidth=g,t.stroke()}function f(c,h,u,d,p,v,g=0){const x=Math.hypot(u,d)||1,m=-d/x*p,b=u/x*p,w=c+u*.52,y=h+d*.52-g;t.beginPath(),t.moveTo(c,h),t.quadraticCurveTo(w+m,y+b,c+u,h+d),t.quadraticCurveTo(w-m,y-b,c,h);const M=t.createLinearGradient(c,h,c+u,h+d);M.addColorStop(0,r[0]),M.addColorStop(.48,v),M.addColorStop(.82,v),M.addColorStop(1,r[2]),t.fillStyle=M,t.fill(),i(c,h,w,y,c+u*.93,h+d*.93,Math.max(.55,p*.068),"#94a067")}function l(c,h,u,d,p,v){t.beginPath(),t.ellipse(c,h,u,d,p,0,Math.PI*2),t.fillStyle=v,t.fill()}if(e==="corn"||e==="sorghum")for(const c of[128]){const h=26+s()*12,u=c+s()*12-6;i(c,259,c-2,130,u,h,2.6,"#5d7a45");for(let d=0;d<8;d++){const p=227-d*23,v=d%2?1:-1,g=(1-d*.065)*(82+s()*42);f(c+(u-c)*(256-p)/256,p,v*g,-9+s()*26,3.8+s()*2.6,n(),21+s()*19)}if(e==="sorghum")for(let d=0;d<64;d++){const p=s(),v=Math.sin(Math.PI*p)**.7*9;l(u+(s()-.5)*v*2,h+23*p,2.3,2.8,0,d%3?"#8c5434":"#a26b3e")}else{i(u,h+16,u-1,h+2,u+1,h-12,1.1,"#8f8a58");for(let d=0;d<9;d++){const p=d%2?1:-1,v=h+10-d*1.1,g=p*(3+s()*7);i(u,v,u+g*.7,v-3,u+g,v-5-s()*8,.8,"#97905f")}}}else if(e==="grain"||e==="hay"){const c=e==="hay";for(let h=0;h<(c?175:70);h++){const u=s()*272-8,d=u+(s()-.5)*(c?120:33),p=c?30+s()*207+Math.abs(d-128)*.25:7+s()*62,v=c?p+24+s()*50:258,g=n();if(i(u,v,u+(d-u)*.4,p+(v-p)*.48,d,p,c?2.6:1.9,g),!c){f(u+(d-u)*.5,155,s()*38-19,-39,2.1,g);for(let x=0;x<6;x++)for(const m of[-1,1])f(d,p+17-x*3.4,m*3.7,-5,1.8,"#cfbd7a"),i(d+m*3,p+12-x*3,d+m*4,p+7-x*3,d+m*4.5,p+3-x*3,.8,g)}}}else{const c=e==="vineyard",h=e==="vegetable";for(let u=0;u<(h?12:22);u++){const d=s()*250,p=d+s()*30-15,v=16+s()*90+(h?Math.abs(p-127)*.22:0);i(d,258,d-15,180,p,v,3,c?"#776344":r[0]);for(let g=0;g<7;g++){const x=g/7,m=p+(d-p)*x,b=v+(242-v)*x,w=g%2?1:-1,y=h?18:c?11:10,M=w*(12+s()*24);if(f(m,b,M,-12-s()*20,y,n(),h?13:2),e==="soybean"&&f(m+M*.45,b-9,M*.72,3,y*.82,n()),e==="cotton"&&s()<.16)for(const S of[-3,0,3])l(m+M*.55+S,b-10-Math.abs(S),3.7,4.5,S*.24,"#e7e3ca")}}}o.drawImage(t.canvas,0,0,256,256),o.globalCompositeOperation="source-in",o.fillStyle="rgb(133,147,161)",o.fillRect(0,0,256,256)}const zi=Object.fromEntries(Object.keys(Ir).map(e=>["crop_"+e,t=>Yf(e,t)]));for(const e of Object.keys(Ir))zi["cropMass_"+e]=t=>{const{a:o,n:a,size:s,random:r}=t,n=Ir[e];o.scale(s/256,s/256);for(let i=0;i<(e==="vineyard"?850:420);i++){const f=r()*280-12,l=13+r()*230,c=Math.abs(l-128)/128;if(r()<c**5*.9)continue;const h=(e==="corn"||e==="sorghum"?18:e==="hay"?23:9)*(1+r());o.beginPath(),o.ellipse(f,l,h,(e==="grain"||e==="hay"?1.2:3.8)*(1+r()),r()*Math.PI,0,Math.PI*2),o.fillStyle=n[i%3],o.fill()}a.drawImage(o.canvas,0,0,s,s),a.globalCompositeOperation="source-in",a.fillStyle="rgb(128,141,158)",a.fillRect(0,0,s,s)};zi.cropLeaf=e=>{const{a:t,n:o,size:a}=e;for(const[s,r,n]of[[t,"#557b39","#8a9b4c"],[o,"rgb(117,128,175)","rgb(140,129,170)"]]){s.scale(a/256,a/256);for(let i=0;i<2;i++){const f=i?1:-1;s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+f*108,140,149,4),s.quadraticCurveTo(132,124,125,255);const l=s.createLinearGradient(115,246,148,9);if(l.addColorStop(0,r),l.addColorStop(.43,i?n:r),l.addColorStop(.73,i?r:n),l.addColorStop(1,n),s.fillStyle=l,s.fill(),s===t)for(let c=0;c<6;c++)s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+f*(13+c*12),141,149,4),s.strokeStyle="rgba(101,126,70,.45)",s.lineWidth=1.1,s.stroke()}}};const Ms=(e,t,o)=>e+(t-e)*o,si=([e,t,o],a=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,e*a)))},${Math.round(Math.max(0,Math.min(255,t*a)))},${Math.round(Math.max(0,Math.min(255,o*a)))})`,ks=(e,t,o=230)=>`rgb(${Math.round(128+e*110)},${Math.round(128+t*110)},${o})`,Zf={oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]]};function Xf(e,t,o,a,s){const r=Zf[t];e.beginPath(),e.moveTo(0,0);for(let n=1;n<r.length-1;n++){const[i,f]=r[n],[l,c]=r[n+1];e.quadraticCurveTo(i*o,f*a*s,(i+l)/2*o,(f+c)/2*a*s)}e.lineTo(o,0),e.lineTo(0,0),e.closePath()}function hl({a:e,n:t},o,a,s,r,n,i,f,l,c){const h=Ms(.6,1.04,c)*(.9+.2*o()),u=(o()-.5)*16,d=[l[0]+u,l[1]+u*.35,l[2]-u*.4],p=.55+.45*o(),v=(o()-.5)*1.5,g=(o()-.5)*1.5,x=i*p;for(const m of[-1,1]){const b=m*Math.sin(r)>0?1.06:.9;for(const[w,y]of[[e,si(d,h*b)],[t,ks(v*.6-Math.sin(r)*m*.35,g*.6+Math.cos(r)*m*.35)]])w.save(),w.translate(a,s),w.rotate(r),w.fillStyle=y,Xf(w,f,n,x,m),w.fill(),w.restore()}if(e.save(),e.translate(a,s),e.rotate(r),e.strokeStyle=si([d[0]*1.2+18,d[1]*1.12+14,d[2]*1.1+10],h),e.lineWidth=Math.max(.8,n*.028),e.beginPath(),e.moveTo(0,0),e.lineTo(n*.92,0),n>44)for(const m of[-1,1])for(const b of[.25,.45,.65])e.moveTo(b*n,0),e.lineTo((b+.2)*n,m*x*.6);e.globalAlpha=.32,e.stroke(),e.restore()}function dl({a:e,n:t,w:o},a,s,r,n){for(const[i,f,l]of[[e,si(n),1],[t,ks(0,0,30),1],...o?[[o,"#fff",1]]:[]]){i.strokeStyle=f,i.lineCap="round";for(let c=1;c<a.length;c++)i.lineWidth=Ms(s,r,c/a.length)*l,i.beginPath(),i.moveTo(...a[c-1]),i.lineTo(...a[c]),i.stroke()}}function Jf(e){const{size:t,random:o}=e,a=t/512,s=[86,108,58];for(const r of[0,1])for(let n=0;n<42;n++)for(const i of[-1,1]){const f=(n+o()*.7)/42,l=t*(.97-.93*f),c=t*.46*Math.sin(Math.PI*Math.min(1,.2+f*.78))**.7*(.74+.32*o()),h=-Math.PI/2+i*(1.12-.5*f+(o()-.5)*.3);hl(e,o,t*.5,l,h,c,(r?5.6:4.4)*a,"narrow",s,r?.6+.4*o():.2)}dl(e,[[t*.5,t],[t*.5,t*.5],[t*.5,t*.05]],7*a,2*a,[142,146,86])}function _f(e){const{size:t,random:o}=e,a=t/512,s=t*.5,r=t*.62;dl(e,[[s,t],[s,r]],9*a,7*a,[132,140,78]);for(let n=0;n<46;n++){const i=n/45,f=-Math.PI/2+(i-.5)*4.6,l=t*(.36+.09*Math.cos((i-.5)*3))*(.92+.12*o());hl(e,o,s,r,f,l,11*a,"narrow",[94,114,68],n%2?.95:.6)}}function $f(e){const{a:t,n:o,size:a}=e,s=t.createLinearGradient(a*.2,0,a*.8,0);s.addColorStop(0,"rgb(96,120,96)"),s.addColorStop(.5,"rgb(142,164,134)"),s.addColorStop(1,"rgb(90,112,92)");const r=o.createLinearGradient(a*.2,0,a*.8,0);r.addColorStop(0,ks(-.8,0,60)),r.addColorStop(.5,ks(0,0,60)),r.addColorStop(1,ks(.8,0,60));for(const[n,i]of[[t,s],[o,r]])n.fillStyle=i,n.beginPath(),n.moveTo(a*.3,a),n.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),n.quadraticCurveTo(a*.9,a*.5,a*.7,a),n.fill();t.strokeStyle="rgb(112,104,70)",t.lineWidth=a*.012,t.beginPath(),t.moveTo(a*.3,a),t.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),t.quadraticCurveTo(a*.9,a*.5,a*.7,a),t.stroke()}function Ot(e,t){const o=new Float32Array(t*t).map(()=>e()),a=(s,r)=>o[(r%t+t)%t*t+(s%t+t)%t];return(s,r)=>{const n=Math.floor(s),i=Math.floor(r),f=s-n,l=r-i,c=f*f*(3-2*f),h=l*l*(3-2*l);return Ms(Ms(a(n,i),a(n+1,i),c),Ms(a(n,i+1),a(n+1,i+1),c),h)}}function Za(e,t,o){const{a,n:s,size:r}=e,n=a.createImageData(r,r),i=s.createImageData(r,r),f=new Float32Array(r*r);for(let l=0;l<r;l++)for(let c=0;c<r;c++)f[l*r+c]=t(c/r,l/r);for(let l=0;l<r;l++)for(let c=0;c<r;c++){const h=l*r+c,u=h*4,d=f[h],p=(f[l*r+(c+1)%r]-f[l*r+(c+r-1)%r])*r/90,v=(f[(l+1)%r*r+c]-f[(l+r-1)%r*r+c])*r/90,g=o(d,c/r,l/r);n.data.set([g[0],g[1],g[2],255],u),i.data.set([128-Math.max(-1,Math.min(1,p))*100,128-Math.max(-1,Math.min(1,v))*100,0,255],u)}a.putImageData(n,0,0),s.putImageData(i,0,0)}const ka=e=>t=>{const{a:o,n:a,size:s,random:r,photos:n}=t,[i,f]=n[e]??[];if(i&&f){o.drawImage(i,0,0,s,s),a.drawImage(f,0,0,s,s),a.globalCompositeOperation="multiply",a.fillStyle="rgb(255,255,0)",a.fillRect(0,0,s,s),a.globalCompositeOperation="source-over";return}const l=Ot(r,16),c=Ot(r,64);Za(t,(h,u)=>.6*Math.abs(l(h*16,u*4)-.5)*2+.4*c(h*64,u*32),h=>[78+h*70,68+h*62,56+h*52])};function e5(e){const t=Ot(e.random,16),o=Ot(e.random,64),a=Ot(e.random,32);Za(e,(s,r)=>o(s*64,r*64)*.2+(t(s*4,r*64)>.8?0:.5),(s,r,n)=>{const i=a(r*8,n*32)*.6+t(r*4,n*64)*.4,f=i>.64?.3:i>.58?.7:1,l=t(r*4+3,n*4),c=(.78+.2*o(r*64,n*64))*f*(.74+.34*l);return[184*c,173*c,156*c-10*l]})}function t5(e){const t=Ot(e.random,16),o=Ot(e.random,64);Za(e,(a,s)=>.5*t(a*16,s*8)+.3*o(a*64,s*64),(a,s,r)=>{const n=t(s*8,r*4);return[96+n*38-a*34,89+n*32-a*32,78+n*24-a*28]})}function o5(e){const t=Ot(e.random,32);Za(e,(o,a)=>{const s=(a*14+t(o*8,a*8)*.35)%1;return Math.min(1,s*1.6)*.6+t(o*32,a*32)*.4},o=>[90+o*61,83+o*57,73+o*52])}function a5(e){const t=Ot(e.random,16),o=Ot(e.random,64);Za(e,(a,s)=>{const r=Math.abs(t(a*16+t(a*8,s*4)*1.4,s*5.333)-.5)*2;return Math.min(1,r*2.4)*.75+o(a*64,s*64)*.25},a=>[72+a*66,60+a*50,50+a*42])}function s5(e){const t=Ot(e.random,16),o=Ot(e.random,64);Za(e,(a,s)=>t(a*16,s*16)*.6+o(a*64,s*64)*.4,a=>{const s=150+a*80;return[s,s,s]})}const r5={...zi,frond:Jf,fan:_f,blade:$f,barkRough:ka("rough"),barkFurrow:ka("furrow"),barkRidge:ka("ridge"),barkPlate:ka("plate"),barkPlane:ka("plane"),barkSkin:ka("skin"),barkBirch:e5,barkSmooth:t5,barkPalm:o5,barkPine:a5,solid:s5},mn=Math.PI*2,f0=["box","whorl","broad","sumac","sage"],n5={sugar:[[0,0],[-.06,.09],[-.03,.22],[.05,.42],[.15,.35],[.22,.42],[.34,.5],[.47,.64],[.5,.47],[.46,.3],[.47,.17],[.6,.2],[.71,.3],[.76,.15],[.88,.08],[1,0]],red:[[0,0],[-.05,.08],[0,.24],[.1,.33],[.27,.37],[.43,.48],[.49,.38],[.49,.23],[.62,.23],[.73,.22],[.86,.09],[1,0]],silver:[[0,0],[-.04,.07],[.02,.2],[.1,.37],[.2,.29],[.27,.2],[.42,.4],[.58,.57],[.56,.36],[.45,.11],[.58,.1],[.73,.27],[.77,.12],[.9,.06],[1,0]],white:[[0,0],[.1,.04],[.18,.14],[.25,.15],[.28,.07],[.35,.08],[.43,.25],[.52,.26],[.54,.1],[.62,.1],[.69,.28],[.79,.26],[.81,.13],[.88,.14],[.96,.1],[1,0]],pointed:[[0,0],[.12,.05],[.2,.21],[.24,.17],[.27,.07],[.37,.07],[.42,.34],[.5,.27],[.5,.09],[.59,.09],[.68,.33],[.74,.22],[.75,.09],[.84,.09],[.9,.17],[.92,.06],[1,0]],oval:[[0,0],[.08,.13],[.25,.25],[.45,.28],[.66,.22],[.85,.1],[1,0]],leaflet:[[0,0],[.1,.1],[.3,.18],[.5,.19],[.75,.12],[1,0]],heart:[[0,0],[-.08,.12],[-.05,.3],[.1,.43],[.3,.43],[.54,.31],[.8,.1],[1,0]],small:[[0,0],[.12,.1],[.35,.19],[.6,.19],[.85,.1],[1,0]],plane:[[0,0],[-.06,.1],[-.03,.3],[.08,.52],[.2,.44],[.35,.62],[.46,.5],[.5,.29],[.66,.34],[.79,.17],[1,0]],star:[[0,0],[-.05,.14],[-.1,.42],[.05,.25],[.17,.2],[.33,.44],[.51,.66],[.48,.38],[.43,.15],[.61,.17],[.8,.1],[1,0]],birch:[[0,0],[.04,.18],[.15,.34],[.29,.34],[.54,.2],[.8,.07],[1,0]],narrow:[[0,0],[.12,.045],[.35,.085],[.65,.065],[1,0]],broad:[[0,0],[.05,.15],[.2,.32],[.42,.36],[.65,.27],[.86,.11],[1,0]],lance:[[0,0],[.15,.09],[.42,.16],[.7,.14],[.9,.06],[1,0]],wedge:[[0,0],[.3,.05],[.7,.11],[.92,.12],[1,0]],hosta:[[0,0],[-.04,.14],[.05,.34],[.25,.42],[.5,.36],[.76,.19],[1,0]],petal:[[0,0],[.2,.12],[.55,.3],[.85,.24],[1,0]],ray:[[0,0],[.3,.08],[.75,.1],[.95,.06],[1,0]]},Ce={span:.86,leaf:.1,shoots:8,angle:52,nodes:5,pair:!1,tips:4,stalk:.35,stray:.8,fold:.4,curl:.18,wood:[104,92,78],vein:.3},h0={maple:{...Ce,fold:.6,shoots:14,span:1.1,shape:"sugar",leaf:.064,pair:!0,nodes:12,stray:1.3,tips:3,colour:[84,108,50],under:[128,146,98]},redmaple:{...Ce,fold:.6,shoots:14,span:1.06,shape:"red",leaf:.062,pair:!0,nodes:13,stray:1.3,tips:3,colour:[88,110,56],under:[146,160,130],wood:[116,86,76]},silver:{...Ce,fold:.55,shoots:13,span:1.15,shape:"silver",leaf:.078,pair:!0,nodes:10,tips:3,colour:[92,114,62],under:[172,184,164],stray:1.2,stalk:.6},oak:{...Ce,stray:1.1,fold:.55,shoots:14,span:1.1,shape:"white",leaf:.09,nodes:15,tips:5,stalk:.08,colour:[80,102,54],under:[130,146,112]},redoak:{...Ce,stray:1.1,fold:.55,shoots:14,span:1.1,shape:"pointed",leaf:.095,nodes:15,tips:5,stalk:.25,colour:[78,100,48],under:[118,136,88]},elm:{...Ce,span:1.05,shape:"oval",leaf:.088,shoots:16,angle:42,nodes:14,tips:2,stalk:.08,stray:.4,colour:[82,106,52],under:[118,138,90]},ash:{...Ce,span:1.15,shape:"leaflet",leaf:.088,shoots:12,pair:!0,nodes:5,tips:1,stalk:.2,fronds:3,colour:[88,112,54],under:[128,148,100]},heart:{...Ce,stray:1.1,fold:.55,span:1,shape:"heart",leaf:.09,shoots:13,nodes:11,tips:2,stalk:.5,colour:[82,108,50],under:[126,146,98]},locust:{...Ce,shape:"small",leaf:.028,shoots:9,nodes:4,tips:3,stalk:.05,fronds:10,stray:.4,colour:[112,136,62],under:[136,156,92],vein:0},gloss:{...Ce,span:1,shape:"oval",leaf:.08,shoots:16,nodes:12,tips:4,stalk:.4,curl:.32,colour:[76,102,46],under:[118,138,92]},small:{...Ce,span:1.05,shape:"small",leaf:.078,shoots:20,nodes:14,tips:5,stalk:.08,curl:.25,colour:[80,100,54],under:[138,148,116]},plane:{...Ce,span:1.3,shape:"plane",leaf:.108,shoots:11,nodes:10,tips:3,stalk:.35,colour:[96,118,60],under:[142,156,114]},star:{...Ce,span:1.05,shape:"star",leaf:.076,shoots:12,nodes:11,tips:5,stalk:.7,colour:[86,112,50],under:[122,144,92]},birch:{...Ce,span:1,shape:"birch",leaf:.08,shoots:17,angle:42,nodes:12,tips:2,stalk:.5,stray:.8,colour:[94,118,56],under:[132,152,98],wood:[92,70,58]},narrow:{...Ce,span:1.1,shape:"narrow",leaf:.2,shoots:10,angle:36,nodes:8,tips:4,stalk:.12,stray:.9,colour:[98,116,80],under:[104,120,86],vein:.12},pinnate:{...Ce,span:.7,shape:"small",leaf:.022,shoots:9,nodes:5,tips:2,stalk:.04,fronds:9,stray:.5,colour:[106,126,70],under:[126,144,92],vein:0},box:{...Ce,span:.3,shape:"small",leaf:.024,shoots:12,angle:42,pair:!0,nodes:8,tips:3,stalk:.05,stray:.7,curl:.12,thick:.4,colour:[74,98,46],under:[116,134,84],vein:.12,wood:[112,98,76]},whorl:{...Ce,span:.52,shape:"lance",leaf:.125,shoots:7,angle:46,nodes:1,tips:9,stalk:.14,stray:.75,curl:.3,thick:.9,colour:[66,90,44],under:[118,130,88],vein:.35},broad:{...Ce,span:.52,shape:"broad",leaf:.13,shoots:6,angle:50,pair:!0,nodes:2,tips:3,stalk:.2,stray:.7,curl:.25,thick:.8,colour:[92,120,58],under:[132,150,104],vein:.4,wood:[132,112,84]},sumac:{...Ce,span:.8,shape:"lance",leaf:.075,shoots:4,angle:52,nodes:1,tips:3,stalk:.1,fronds:9,stray:.4,curl:.2,colour:[84,112,50],under:[128,148,104],wood:[112,88,68]},sage:{...Ce,span:.36,shape:"wedge",leaf:.034,shoots:14,angle:26,nodes:8,tips:5,stalk:.02,stray:.8,thick:.5,colour:[136,146,124],under:[142,150,130],vein:0,wood:[122,110,92]},longpine:{...Ce,span:.95,needles:"brush",shoots:18,angle:52,length:.15,reach:.36,colour:[78,92,58],under:[88,102,68],wood:[128,96,66]},softpine:{...Ce,span:.74,needles:"brush",shoots:13,angle:54,length:.09,reach:.45,colour:[76,94,62],under:[100,120,86],wood:[112,96,80]},spruce:{...Ce,span:.7,needles:"round",shoots:13,angle:58,length:.017,colour:[68,86,58],under:[74,98,72],wood:[116,86,62]},fir:{...Ce,span:.9,needles:"flat",shoots:15,angle:60,length:.022,colour:[68,87,50],under:[96,114,88],wood:[104,82,60]},juniper:{...Ce,span:.56,needles:"scale",shoots:16,angle:34,length:.012,colour:[74,96,58],under:[84,106,68],wood:[110,82,62]}},i5=[...mr.filter(e=>!f0.includes(e)),...f0],d0=2.7;class rn{constructor(){this.p=[],this.n=[],this.a=[],this.i=[]}vertex(t,o,a,s,r,n){return this.p.push(...t),this.n.push(...o),this.a.push(a,s,r,n),this.p.length/3-1}stick(t,o,a,s,r=0){const n=ve([o[0]-t[0],o[1]-t[1],0]),i=[-n[1],n[0],0],f=r,l=[[t,a,-1],[t,a,1],[o,s,1],[o,s,-1]].map(([c,h,u])=>this.vertex(re(c,i,u*h),ve([i[0]*u*.8,i[1]*u*.8,1]),0,u,0,f));this.i.push(l[0],l[1],l[2],l[0],l[2],l[3])}leaf(t,o,a,s,r,n,{fold:i,curl:f}){const l=n5[t],c=ve(Fs(a,s)),h=(d,p)=>re(re(re(o,a,d*r),c,p*r),s,(Math.abs(p)*i-f*d*d)*r),u=Math.max(...l.map(d=>d[1]));for(const d of[-1,1]){const p=ve(re(re([...s],c,-d*i),a,f)),v=[],g=[];for(const[x,m]of l){const b=Math.max(0,Math.min(1,x));v.push(this.vertex(h(b,0),p,b,0,n,1)),g.push(this.vertex(h(x,d*m),p,x,d*m/u,n,1))}for(let x=1;x<l.length;x++)this.i.push(v[x-1],g[x-1],g[x],v[x-1],g[x],v[x])}}needle(t,o,a,s,r,n){const i=ve(Fs(o,[0,0,1])),f=re(t,o,a),l=[[t,-.5],[t,.5],[f,.35],[f,-.35]].map(([c,h],u)=>this.vertex(re(c,i,h*s),n,u>1?1:0,h*2,r,1));this.i.push(l[0],l[1],l[2],l[0],l[2],l[3])}}const dt=(e,t)=>[e[0]*Math.cos(t)-e[1]*Math.sin(t),e[0]*Math.sin(t)+e[1]*Math.cos(t),e[2]],u0=.25;function l5(e,t,o){const a=t.span,s=Math.sqrt(t.thick??1),r=c=>(o()-.5)*2*c,n=c=>Math.abs(c[0])<a*.47&&c[1]>=0&&c[1]<a*.965,i=(c,h,u,d,p,v,g,x)=>{const m=[c];for(let b=0;b<v;b++){h=dt(h,g/v+r(x));const w=re(m[b],h,u/v);if(!n(w))break;e.stick(m[b],w,(d+(p-d)*b/v)*s,(d+(p-d)*(b+1)/v)*s,-1),m.push(w)}return m},f=(c,h)=>{const u=Math.min(c.length-1.001,h*(c.length-1)),d=Math.floor(u),p=c[d],v=c[d+1],g=u-d;return{p:[p[0]+(v[0]-p[0])*g,p[1]+(v[1]-p[1])*g,0],d:ve([v[0]-p[0],v[1]-p[1],0])}},l=i([0,0,0],[0,1,0],a*.95,.0105,.0028,7,r(.3),.12);for(let c=0;c<9;c++){const h=.1+.85*(c+.8*o())/9,u=c%2?1:-1,{p:d,d:p}=f(l,h),v=a*(.56-.34*h)*(.6+.6*o()),g=u*(.55+.4*o()),x=i(d,dt(p,g),v,.0058,.0026,4,-g*.55,.22);if(x.length<2)continue;const m=Math.max(1,Math.round(2.6*v/a/.4));for(let b=0;b<m;b++){const w=.2+.75*(b+.7*o())/m,y=b%2?1:-1,M=f(x,w),S=y*(.45+.45*o()),A=i(M.p,dt(M.d,S),v*(.55-.25*w)*(.6+.8*o()),.0025,.0016,3,-S*.5,.22);if(A.length>2&&o()<.55){const k=f(A,.3+.4*o());i(k.p,dt(k.d,-y*(.4+.4*o())),v*.2,.0016,.0012,2,0,.2)}}}}function c5(e,t){const o=new rn,a=e.span,s=[],r=l=>(t()-.5)*2*l;for(let l=0;l<=8;l++)s.push([Math.sin(l*.9+e.span*7)*.012*a,l/8*a*(e.needles?.8:.76),.06*a*Math.sin(l/8*2.2)]);const n=l=>{const c=Math.min(7.999,l*8),h=Math.floor(c),u=s[h],d=s[h+1],p=c-h;return[u[0]+(d[0]-u[0])*p,u[1]+(d[1]-u[1])*p,u[2]+(d[2]-u[2])*p]},i=e.thick??1;for(let l=1;l<9;l++)o.stick(s[l-1],s[l],.0052*i*(1-l*.08),.0052*i*(1-l*.08-.08));const f=[];for(let l=0;l<e.shoots;l++){const c=.1+.86*(l+.3*t())/e.shoots,h=l%2?1:-1,u=h*(e.angle*(1.1-.35*c)+r(9))*Math.PI/180;let d=a*(.56-.3*c)*(e.needles?.35+1.05*t():.8+.35*t())*(c<.2?.85:1),p=ve([-Math.sin(u),Math.cos(u),r(.3)]),v=n(c);const g=[v],x=4;for(let m=0;m<x;m++)p=ve(re(dt(p,-u*.07+r(.07)),[0,0,-.04])),v=re(v,p,d/x),g.push(v);f.push({line:g,l:d,side:h})}f.push({line:[4,5,6,7,8].map(l=>s[l]),l:a*.38,side:1,main:!0});for(const{line:l,l:c,main:h}of f){if(!h)for(let v=1;v<5;v++)o.stick(l[v-1],l[v],.003*i*(1-v*.13),.003*i*(1-v*.13-.13));const u=v=>{const g=Math.min(3.999,v*4),x=Math.floor(g),m=g-x,b=l[x],w=l[x+1];return{p:[b[0]+(w[0]-b[0])*m,b[1]+(w[1]-b[1])*m,b[2]+(w[2]-b[2])*m],d:ve([w[0]-b[0],w[1]-b[1],w[2]-b[2]])}};if(e.needles){f5(o,e,u,c,t);continue}const d=(v,g,x=1)=>{const m=ve([r(e.stray),r(e.stray),1]),b=t(),w=e.leaf*x*(.72+.45*t()),y=w*e.stalk*(.7+.6*t()),M=ve(re(g,m,-(g[0]*m[0]+g[1]*m[1]+g[2]*m[2]))),S=re(v,M,y);e.stalk>.1&&o.stick(v,S,.0011*i,9e-4*i,u0);const A={fold:e.fold*(.4+.9*t()),curl:e.curl*(.4+1.2*t())};if(!e.fronds){o.leaf(e.shape,S,M,m,w,b,A);return}const k=w*(e.fronds>5?.42:.62),z=dt(M,0),T=k*(e.fronds+.5);let R=S;const C=r(.05);let P=z;for(let O=0;O<e.fronds;O++){const B=re(R,P,k);o.stick(R,B,.001,8e-4,u0),R=B,P=dt(P,C);for(const L of[-1,1])o.leaf(e.shape,R,dt(P,L*1.05),ve(re(m,[r(.3),r(.3),0])),w*(.85+.25*t())*(1-.25*Math.abs(O/e.fronds-.45)),b*.7+t()*.3,A)}return o.leaf(e.shape,R,P,m,w,b,A),T};for(let v=0;v<e.nodes;v++){const{p:g,d:x}=u(.2+.74*(v+.5*t())/e.nodes);for(const m of e.pair?[-1,1]:[v%2?1:-1])d(g,ve(re(dt(x,m*(.75+.5*t())),[0,0,r(.35)])),.8+.2*t())}const p=u(1);for(let v=0;v<e.tips;v++)d(p.p,ve(re(dt(p.d,(v/(e.tips-1||1)-.5)*2.5+r(.2)),[0,0,r(.4)])))}return e.needles||l5(o,e,zt(Math.round(e.span*1e6)+e.shoots*31)),o}function f5(e,t,o,a,s,r){const n=c=>(s()-.5)*2*c,i=c=>ve([c[0]*.5+n(.4),c[1]*.5+n(.4),1]);if(t.needles==="brush"){for(let c=0;c<(t.length>.12?96:130);c++){const h=1-t.reach*s()**1.2,{p:u,d}=o(h),p=(c%2?1:-1)*(.12+.95*s()*(1.25-.6*h)),v=ve(re(dt(d,p),[0,0,n(.6)]));e.needle(u,v,t.length*(.7+.45*s())*(1.1-.25*h),t.length>.12?.0029:.0026,s(),i(v))}return}const f=[[o,a]],l=t.needles==="scale"?9:6;for(let c=0;c<l;c++){const h=.16+.76*c/l,{p:u,d}=o(h),p=dt(d,(c%2?1:-1)*(t.angle*.85)*Math.PI/180),v=a*(.42*(1-h)+.12)*(.8+.4*s());f.push([g=>({p:re(u,p,v*g),d:p}),v]),e.stick(u,re(u,p,v),.0016,.001)}for(const[c,h]of f){const u=Math.round(h/(t.needles==="scale"?.0042:t.needles==="round"?.0021:.0032));for(let d=0;d<u;d++){const{p,d:v}=c((d+s())/u),g=d%2?1:-1;if(t.needles==="scale"){const m=dt(v,g*(.25+.3*s()));e.needle(p,m,t.length*(.8+.5*s()),.0052,s(),i(m));continue}const x=ve(re(dt(v,g*(t.needles==="round"?.25+.9*s():.95+.25*s())),[0,0,n(t.needles==="round"?.8:.2)]));e.needle(p,x,t.length*(.75+.4*s()),t.needles==="round"?.0024:.0034,s(),i(x))}}}function h5(e,t){const o=new rn,a=s=>(t()-.5)*2*s;if(e==="fern"){for(let s=0;s<20;s++)o.stick([0,s/20*.97,0],[0,(s+1)/20*.97,0],.004*(1-s*.045),.004*(1-s*.045-.045));for(let s=0;s<25;s++)for(const r of[-1,1]){const n=.13+.85*(s+(r>0?.4:0))/25,i=.4*Math.sin(Math.PI*Math.min(1,.12+n*.9))**.8*(1.06-.55*n),f=ve([r*Math.cos(.42+a(.05)),Math.sin(.42),a(.16)]),l=ve([a(.3),a(.3),1]),c=[0,n,0],h=Math.max(5,Math.round(i*46));o.stick(c,re(c,f,i),.0016,8e-4);for(let u=0;u<h;u++)for(const d of[-1,1]){const p=(u+.6)/h;o.leaf("small",re(c,f,i*p),dt(f,d*1.15),l,Math.max(.012,.075*(1-p*.82)*(i/.32)**.4),t(),{fold:.2,curl:.2})}}}else if(e==="hosta")o.leaf("hosta",[0,.02,0],[0,1,0],[0,0,1],.96,.5,{fold:.28,curl:.1});else{const s=e==="straps",r=s?9:46;for(let n=0;n<r;n++){const i=r>1?(n+.5)/r*2-1:0,f=i*(s?.5:.42)+a(.12),l=(s?.7+.28*t():.55+.43*t())*(1-.12*Math.abs(i)),c=s?.017+.007*t():.0032+.003*t(),h=t(),u=a(.05),d=(s?.75:.5)*f*(.6+t());let p=[i*(s?.035:.06),0,u],v=f*.45;const g=[p],x=7;for(let m=1;m<=x;m++)p=re(p,[Math.sin(v),Math.cos(v),0],l/x),v+=d/x*1.9,g.push(p);for(let m=0;m<x;m++){const b=[m/x,(m+1)/x],w=b.map(k=>c*(s?1.02-k**3:1-.86*k)),y=ve(re(g[m+1],g[m],-1)),M=[y[1],-y[0],0],S=a(.35),A=[[0,-1],[0,0],[0,1],[1,1],[1,0],[1,-1]].map(([k,z])=>o.vertex(re(re(g[m+k],M,z*w[k]),[0,0,1],z?0:-.3*w[k]),ve([M[0]*z*.35+S,M[1]*z*.35,1]),b[k],z*.8,h,1));o.i.push(A[0],A[1],A[4],A[0],A[4],A[5],A[1],A[2],A[3],A[1],A[3],A[4])}}}return o}function d5(e,t){const o=new rn,a=n=>(t()-.5)*2*n,s=(n,i,f,{petals:l=5,shape:c="petal",heart:h=.2,curl:u=.15,cup:d=0,hue:p=t()}={})=>{const v=ve(i),g=ve(Fs(v,[.13,1,.21])),x=Fs(v,g),m=t()*6.28;for(let b=0;b<l;b++){const w=m+b/l*mn,y=ve(re([g[0]*Math.cos(w)+x[0]*Math.sin(w),g[1]*Math.cos(w)+x[1]*Math.sin(w),g[2]*Math.cos(w)+x[2]*Math.sin(w)],v,d+a(.08)));o.leaf(c,re(n,y,f*h*.4),y,ve(re(v,y,-d)),f*(.9+.2*t()),p*.8+t()*.2,{fold:.15,curl:u})}if(h)for(let b=0;b<7;b++){const w=b/7*mn,y=(b+1)/7*mn,M=A=>re(re(re(n,g,Math.cos(A)*f*h),x,Math.sin(A)*f*h),v,f*.06),S=[re(n,v,f*.12),M(w),M(y)].map((A,k)=>o.vertex(A,v,0,k?1:0,0,0));o.i.push(...S)}},r={ball(){for(let n=0;n<110;n++){const i=1-2*(n+.5)/110,f=Math.sqrt(1-i*i),l=n*2.39996,c=[Math.cos(l)*f,i,Math.sin(l)*f];c[2]>-.25&&s([c[0]*.185,.24+c[1]*.185,c[2]*.18],re(c,[a(.25),a(.25),.2]),.062,{petals:4,heart:.08,curl:.05,hue:.2+.7*t()})}},open(){for(let n=0;n<9;n++){const i=n*2.39996,f=.055+.15*Math.sqrt(n/9);s([Math.cos(i)*f,.24+Math.sin(i)*f,a(.05)],[Math.cos(i)*.6+a(.3),Math.sin(i)*.5+a(.3),1],.085+.02*t(),{heart:.14,cup:.25,curl:.35})}},spike(){o.stick([0,0,0],[0,.45,0],.004,.002);for(let n=0;n<150;n++){const i=(n+t())/150,f=.09+.38*i,l=.085*(1.04-i)**.8*(.55+.45*t())+.006,c=n*2.39996;s([Math.cos(c)*l,f,Math.sin(c)*l],[Math.cos(c),.35,Math.sin(c)+.35],.021,{petals:4,heart:0,curl:.1,hue:t()})}},sprig(){o.stick([0,0,0],[0,.47,0],.005,.003);for(let n=0;n<44;n++){const i=.03+.44*(n+t()*.6)/44,f=n%2?1:-1;s([f*(.02+.035*t()),i,a(.03)],[f*.9,.4+a(.6),.5+a(.4)],.04+.012*t(),{petals:4,shape:"ray",heart:.05,cup:.5,curl:.2})}},umbel(){const n=[0,.3,0];o.stick([0,0,0],n,.0035,.003);for(let i=0;i<34;i++){const f=i*2.39996,l=.2*Math.sqrt((i+.5)/34),c=[Math.cos(f)*l,.4-l*.16+a(.006),Math.sin(f)*l*.5];o.stick(n,c,.0014,.001);for(let h=0;h<9;h++)s(re(c,[a(.022),a(.012),a(.02)]),[a(.4),.6,1],.0075,{petals:4,heart:0,hue:.4+.4*t()})}},ray(){for(const[n,i,f,l]of[[-.12,.33,.085,-.3],[.09,.4,.08,.3],[.01,.22,.07,.05],[.17,.2,.06,.5],[-.19,.15,.055,-.5]])o.stick([n*.25,0,0],[n,i,0],.003,.0025),s([n,i,.01],[l+a(.2),.45,.9],f,{petals:13,shape:"ray",heart:.3,curl:.1})},lily(){for(const[n,i,f,l]of[[-.09,.34,.12,[-.5,.35,1]],[.11,.27,.11,[.7,.3,.8]],[.03,.42,.08,[.1,.8,.5]]])o.stick([n*.2,0,0],[n,i-.03,0],.004,.003),s([n,i,0],l,f,{petals:6,heart:.12,cup:.55,curl:.6});o.stick([.02,.1,0],[-.03,.44,0],.004,.007)},plume(){o.stick([0,0,0],[0,.46,0],.0025,.0015);for(let n=0;n<420;n++){const i=t(),f=.1+.36*i,l=t()<.5?-1:1,c=.18+.5*t(),h=(.028+.055*Math.sin(Math.PI*Math.min(1,.15+i*.95)))*(.5+.5*t());o.needle([0,f-.02,0],[l*Math.sin(c),Math.cos(c),a(.3)],h,.0034,t(),[a(.5),.4,1])}}};for(const[n,[i,f,l]]of Object.entries(Ic))if(i===e){const c=o.p.length;r[n]();for(let h=c;h<o.p.length;h+=3)o.p[h]=Math.max(-.243,Math.min(.243,o.p[h]))+(f-.5)*.5,o.p[h+1]=Math.max(.004,Math.min(.484,o.p[h+1]))+l*.5-.004*l}return o}const xn={fern:{colour:[84,116,50],under:[120,144,84],wood:[110,104,62]},hosta:{colour:[88,122,60],under:[116,142,92],vein:.5,ribs:1},blades:{colour:[116,134,72],under:[132,146,92]},straps:{colour:[88,118,54],under:[112,136,78]},bloomA:{colour:[222,222,222],under:[196,196,190],wood:[176,158,96],thin:1},bloomB:{colour:[222,222,222],under:[196,196,190],wood:[120,102,52],thin:1}},bn=e=>{const t=new we;for(const[o,a,s]of[["position",e.p,3],["normal",e.n,3],["aux",e.a,4]])t.setAttribute(o,new pe(new Float32Array(a),s));return t.setIndex(new pe(new Uint32Array(e.i),1)),t};function wn(e,t,o,a){let s=1;for(const{turn:r,at:n}of e){const i=r?.elements??[1,0,0,0,1,0,0,0,1];for(let f=0;f<t.length;f+=9){const[l,c,h]=[t[f],t[f+1],t[f+2]],u=Math.abs(i[0]*l+i[3]*c+i[6]*h+n[0]),d=i[1]*l+i[4]*c+i[7]*h+n[1];s=Math.min(s,.49*o/Math.max(u,1e-6),.98*o/Math.max(d,1e-6))}}a(s)}const u5=`
in vec3 position;in vec3 normal;in vec4 aux;
uniform mat3 uTurn;uniform vec3 uAt;uniform vec3 uFrame;uniform float uMode;
out vec3 vN;out vec4 vAux;out float vDeep;
void main() {
  // aux.w: 1 leaf, 0 wood, .25 leaf stalks, -1 the bare twig.
  vec3 p=uTurn*position+uAt;
  vN=uTurn*normal;vAux=aux;vDeep=p.z/uFrame.x;
  bool shown=uMode>2.5?aux.w<-.5:uMode>1.5?aux.w<.1:aux.w>-.5;
  // The foot of the card is the last row.
  gl_Position=shown?vec4(p.x/uFrame.x*2.*uFrame.z,1.-(p.y/uFrame.x*uFrame.z+.012)*2.,-p.z/uFrame.y*.5,1.):vec4(2.,2.,2.,1.);
}`,p5=`
precision highp float;
in vec3 vN;in vec4 vAux;in float vDeep;
uniform float uMode;uniform vec3 uColour;uniform vec3 uUnder;uniform vec3 uWood;uniform float uVein;uniform float uRibs;uniform float uShade;uniform float uNeedle;
out vec4 colour;
void main() {
  if (uMode>1.5) {colour=vec4(1.);return;}
  bool leaf=vAux.w>.5;
  vec3 n=normalize(vN);
  bool under=n.z<0.;
  if (under) n=-n;
  if (uMode>.5) {
    // Leaves let light through; the thin ones most. y runs to the card's foot, as v does.
    colour=vec4(n.x*.433+.5,-n.y*.433+.5,leaf?(uNeedle>.5?.42:.92):.08,1.);
    return;
  }
  vec3 c=leaf?(under?uUnder:uColour):uWood;
  if (leaf) {
    float h=vAux.z-.5;
    c*=1.+h*vec3(.62,.5,.36);c.r+=.05*max(0.,h-.3);
    if (uNeedle<.5) {
      // Ribs: the middle one and pairs that leave it forward.
      float w=abs(vAux.y),rib=smoothstep(.09,.0,w),side=abs(fract(mix(vAux.x*6.-w*1.9,w*5.,uRibs))-.5)*2.;
      c=mix(c,c*1.28+.03,uVein*(rib+.5*smoothstep(.72,1.,side)*smoothstep(.98,.6,w)));
      c*=1.-.1*smoothstep(.8,1.,w);
    } else c*=.86+.3*vAux.x;
  } else c*=.8+.3*(1.-abs(vAux.y));
  // Deeper leaves stand in the shade of those before them.
  c*=uShade*mix(.5,1.1,smoothstep(-.12,.09,vDeep));
  if (leaf) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16)*1.12;
  colour=vec4(c,1.);
}`;async function v5(e,t){const o=[...un.map(m=>["herb_",m]),...mr.map(m=>["twig_",m]),...mr.map(m=>["bough_",m])],a=7,s={},r=m=>new At(m*a,m,{samples:4,minFilter:Xe,magFilter:Xe,generateMipmaps:!1}),n=r(t),i=r(t/2),f=new Fr({glslVersion:Rs,vertexShader:u5,fragmentShader:p5,side:Ke,uniforms:{uTurn:{value:new hn},uAt:{value:new _},uFrame:{value:new _},uMode:{value:0},uColour:{value:new _},uUnder:{value:new _},uWood:{value:new _},uVein:{value:0},uRibs:{value:0},uShade:{value:1},uNeedle:{value:0}}}),l=new E2,c=f.uniforms,h={},u=(m,b,{turn:w=new hn,at:y=[0,0,0],shade:M=1}={})=>{const S=new Ue(b,f);S.frustumCulled=!1,S.onBeforeRender=()=>{c.uTurn.value.copy(w),c.uAt.value.set(...y),c.uShade.value=M,f.uniformsNeedUpdate=!0},m.add(S)};for(const m of un){const b=zt(un.indexOf(m)*6101+77),w=xn[m].thin?d5(m,b):h5(m,b),y=bn(w);xn[m].thin||wn([{at:[0,0,0]}],w.p,1,M=>y.getAttribute("position").array.forEach((S,A,k)=>{k[A]=S*M})),u(h["herb_"+m]=new Wo,y)}for(const m of mr){const b=i5.indexOf(m),w=h0[m],y=c5(w,zt(b*7919+31)),M=bn(y),S=y.p.filter((B,L)=>y.a[Math.floor(L/3)*4+3]>=0);wn([{at:[0,0,0]}],S,w.span,B=>M.getAttribute("position").array.forEach((L,E,U)=>{U[E]=L*B})),u(h["twig_"+m]=new Wo,M);const A=h["bough_"+m]=new Wo,k=zt(b*131+7),z=w.span*d0,T=w.needles?26:20,R=[],C=new U1,P=new be;for(let B=0;B<T;B++){const L=(B+.5*k())/T,E=B%3===2?(k()-.5)*.7:B%3?1:-1,U=.35+.65*k(),G=(k()-.5)*.5*w.span,D=new hn,F=E*(1.12-.85*L)*(.55+.45*U);if(D.setFromMatrix4(P.makeRotationFromEuler(C.set((k()-.5)*.7,(k()-.5)*.9,-F))),k()<.5)for(const W of[0,1,2])D.elements[W]*=-1;R.push({turn:D,at:[Math.sin(F)*U*z*.2,z*(.03+.6*L),G],shade:.74+.34*Math.min(1,Math.max(0,.5+G/w.span))})}wn(R,S,z,B=>{for(const L of R)L.turn.multiplyScalar(B),L.at=L.at.map(E=>E*B)});const O=new rn;for(let B=0;B<6;B++)O.stick([Math.sin(B*1.1)*.012*z,B*.12*z,-.01],[Math.sin((B+1)*1.1)*.012*z,(B+1)*.12*z,-.01],.013*(1-B*.14),.013*(1-B*.14-.14));u(A,bn(O));for(const B of R)u(A,M,B)}const d={target:e.getRenderTarget(),clear:e.getClearColor(new st).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping},p=(m,b)=>m.set(b[0]/255,b[1]/255,b[2]/255),v=[],g=(m,b,w,y)=>{e.setRenderTarget(m),e.setClearColor(0,0),m.scissorTest=!1,m.viewport.set(0,0,b*a,b),e.setRenderTarget(m),e.clear(),y.forEach(([S,A],k)=>{const z=S==="herb_"?xn[A]:h0[A],T=S==="herb_"?1:S==="twig_"?z.span:z.span*d0;p(c.uColour.value,z.colour),p(c.uUnder.value,z.under),p(c.uWood.value,z.wood??z.colour),c.uVein.value=z.vein??.1,c.uRibs.value=z.ribs??0,c.uNeedle.value=z.needles?1:0,c.uFrame.value.set(T,T*2,.98),c.uMode.value=w===2&&S!=="herb_"&&!z.needles?3:w,m.viewport.set(k*b,0,b,b),m.scissor.set(k*b,0,b,b),m.scissorTest=!0,e.setRenderTarget(m),e.render(h[S+A],l)});const M=new Uint8Array(b*a*b*4);return e.readRenderTargetPixelsAsync(m,0,0,b*a,b,M).then(()=>M)};e.shadowMap.autoUpdate=!1,e.toneMapping=tn,e.autoClear=!1;for(let m=0;m<o.length;m+=a){const b=o.slice(m,m+a);v.push([b,g(n,t,0,b),g(i,t/2,1,b),g(i,t/2,2,b)])}n.scissorTest=i.scissorTest=!1,e.setRenderTarget(d.target),e.setClearColor(d.clear,d.alpha),e.autoClear=d.auto,e.shadowMap.autoUpdate=d.shadows,e.toneMapping=d.tone;const x=(m,b,w)=>{const y=new Uint8ClampedArray(b*b*4);for(let M=0;M<b;M++)y.set(m.subarray((M*b*a+w*b)*4,(M*b*a+w*b+b)*4),M*b*4);for(let M=0;M<y.length;M+=4){const S=y[M+3];if(S&&S<255){const A=255/S;y[M]*=A,y[M+1]*=A,y[M+2]*=A}}return y};for(const[m,...b]of v){const[w,y,M]=await Promise.all(b);m.forEach(([S,A],k)=>{const z=x(y,t/2,k),T=x(M,t/2,k),R=new Uint8ClampedArray(t*t/4);for(let C=0;C<R.length;C++)R[C]=T[C*4+3];s[S+A]={colour:x(w,t,k),surface:z,bare:R}})}n.dispose(),i.dispose(),f.dispose();for(const m of Object.values(h))for(const b of m.children)b.geometry.dispose();return s}const g5=e=>Math.log2(e)+1;function p0(e,t){const o=t/2,a=new Uint8ClampedArray(o*o*4);for(let s=0;s<o;s++)for(let r=0;r<o;r++){let n=0,i=0,f=0,l=0,c=0,h=0,u=0;for(let p=0;p<4;p++){const v=((s*2+(p>>1))*t+r*2+(p&1))*4,g=e[v+3];n+=e[v]*g,i+=e[v+1]*g,f+=e[v+2]*g,l+=g,c+=e[v],h+=e[v+1],u+=e[v+2]}const d=(s*o+r)*4;l>0?(a[d]=n/l,a[d+1]=i/l,a[d+2]=f/l):(a[d]=c/4,a[d+1]=h/4,a[d+2]=u/4),a[d+3]=l/4}return a}function m5(e,t){const o=t/2,a=new Uint8ClampedArray(o*o);for(let s=0;s<o;s++)for(let r=0;r<o;r++){const n=s*2*t+r*2;a[s*o+r]=(e[n]+e[n+1]+e[n+t]+e[n+t+1])/4}return a}function ul(e){const t=new Uint32Array(256);for(let o=3;o<e.length;o+=4)t[e[o]]++;return t}function pl(e,t){let o=0,a=0;for(let s=0;s<256;s++)a+=e[s],s*t>=127.5&&(o+=e[s]);return o/a}function x5(e,t){const o=ul(e);let a=.25,s=8;for(let i=0;i<12;i++){const f=(a+s)/2;pl(o,f)<t?a=f:s=f}const r=new Uint8ClampedArray(e),n=(a+s)/2;for(let i=3;i<r.length;i+=4)r[i]=e[i]*n;return r}function v0(e,t,o){const a=g5(e),s=[];for(let n=0;n<a;n++){const i=e>>n;s.push({data:new Uint8Array(i*i*4*t),width:i,height:i,depth:t})}const r=new B2(s,e,e,t,ht,W1);return r.colorSpace=o?xi:on,r.minFilter=qs,r.magFilter=it,r.wrapS=r.wrapT=ua,r.generateMipmaps=!1,r.anisotropy=1,{texture:r,mips:s}}function g0(e,t){let o=0,a=0,s=0,r=0;for(let i=0;i<e.length;i+=4)e[i+3]>200&&(o+=e[i],a+=e[i+1],s+=e[i+2],r++);const n=r?[o/r,a/r,s/r]:t;for(let i=0;i<e.length;i+=4)e[i+3]<24&&(e[i]=n[0],e[i+1]=n[1],e[i+2]=n[2]);return n}async function Ks(e){try{const t=await fetch(e);return t.ok?await createImageBitmap(await t.blob()):null}catch{return null}}const b5=["furrow","ridge","plate","plane","skin"];async function w5({renderer:e,size:t=512,base:o="assets/vegetation/"}){const a=t/2,s=Qi.length,r=v0(t,s,!0),n=v0(a,s,!1),i=()=>new OffscreenCanvas(t,t).getContext("2d",{willReadFrequently:!0}),f=new OffscreenCanvas(a,a).getContext("2d",{willReadFrequently:!0}),l=await v5(e,t),c=Object.fromEntries(await Promise.all(b5.map(async d=>[d,await Promise.all([Ks(`${o}bark-${d}.jpg`),Ks(`${o}bark-${d}-normal.jpg`)])])));c.rough=await Promise.all([Ks(o+"bark-color.jpg"),Ks(o+"bark-normal.jpg")]);const h={},u=i();return Qi.forEach((d,p)=>{const v=Oc.has(d),g=l[d];let x,m,b;if(g)({colour:x,surface:m,bare:b}=g);else{const y=i(),M=i(),S=u;S.clearRect(0,0,t,t),r5[d]({a:y,n:M,w:S,size:t,random:zt(p*7919+13),photos:c}),x=y.getImageData(0,0,t,t).data,f.globalCompositeOperation="copy",f.drawImage(M.canvas,0,0,a,a),m=f.getImageData(0,0,a,a).data,f.drawImage(S.canvas,0,0,a,a),b=f.getImageData(0,0,a,a).data.filter((A,k)=>k%4===3)}h[d]=g0(x,[90,110,60]);const w=v?1:pl(ul(x),1);for(let y=0;y<r.mips.length;y++){const M=t>>y,S=y&&!v&&!g?x5(x,w):x;r.mips[y].data.set(S,p*M*M*4),M>1&&(x=p0(x,M))}g0(m,[128,128,160]);for(let y=0;y<m.length;y+=4)m[y+3]=255;for(let y=0;y<n.mips.length;y++){const M=a>>y,S=m.slice();for(let A=0;A<M*M;A++)S[A*4+3]=v?255:b[A];n.mips[y].data.set(S,p*M*M*4),M>1&&(m=p0(m,M),b=m5(b,M))}}),r.texture.needsUpdate=n.texture.needsUpdate=!0,{albedo:r.texture,surface:n.texture,means:h}}const Gs=12,Ti=".65",vl=`float vegBareGrown(float s) {return max(s,min(s*1.65,1.75));}
`,y5=".3",M5=256,gl=`
#ifndef TWIG_FILL
#define TWIG_FILL 1.15
#endif
/** Texels of the twig mask across one pixel. */
float vegFoot(vec2 uv) {return max(length(dFdx(uv)),length(dFdy(uv)))*${M5}.;}
/** How much of a pixel twigs cover: cut from the mask near by, further off the share of the pixel they fill, for they are thinner than it. */
float vegTwigCover(float twigs,float foot) {
  float c=min(1.,twigs*TWIG_FILL),far=c;
  return mix(clamp((twigs-${y5})/max(.45*foot,.06)+.5,0.,1.),far,smoothstep(.6,1.5,foot));
}
`,Ri=`#define TWIG_FILL 1.
`,ml=".95",xl=`vec2 vegWire(float r,float px) {float w=max(r,.62*px);return vec2(w,r/w);}
`,Xa=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`,Or=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(float d) {
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`,Ur=vl+`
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
`,ga=`
uniform float uAutumn;
uniform float uLeaf;
uniform float uBloom;
vec2 vegSeason(float code,float height) {
  float c=floor(code),r=fract(code);
  if (c<.5) return vec2(1.,0.);
  // One tree in a dozen, an ash, a sick one, one on a dry spot, is weeks ahead and stands bare beside full ones.
  r-=.35*(1.-smoothstep(0.,.1,r));
  // Exposed tall crowns turn earlier. Preserve the summer and winter
  // endpoints across the colour, depth and shadow passes.
  float exposure=smoothstep(6.,22.,height)-.5;
  // uAutumn and uLeaf are how far all the trees of the place have got; one tree goes through its own turn in a third of that way. Oaks are
  // the last to turn and to drop. Each kind's place as the leaf records have it (render/season-climate.js).
  float turn=clamp(r-exposure*.12+(c==4.?.2:c==5.?.04:c==6.?0.:c==7.?.1:-.05),0.,1.)*.66;
  float turned=smoothstep(turn,turn+.34,uAutumn);
  float shed=clamp(r-exposure*.09+(c==4.?.155:c==6.?-.04:0.),0.,1.)*.66;
  // (The first to drop keep a few until the others go too.)
  float leaf=max(1.-smoothstep(shed,shed+.34,1.-uLeaf),.2*smoothstep(.3,.7,uLeaf));
  // Young oaks (and beeches) hold some dead leaves all winter, old ones hardly ever; desert leaflets drop only half.
  if (c==4.) leaf=max(leaf,.42*smoothstep(.7,.8,r-.2*smoothstep(7.,15.,height))*smoothstep(.6,1.,uAutumn));
  if (c==7.) leaf=max(leaf,.45);
  // Grasses go to straw and stand all winter, a little thinner.
  if (c==8.) leaf=max(leaf,.94-.3*r);
  // Pears, cherries and crabapples flower on bare wood before they leaf.
  if (c==5. || c==6.) leaf=max(leaf,uBloom*.85);
  return vec2(leaf,turned);
}
// No crown turns or drops all at once. ahead: how much further a part of it is than the whole (0 as far; in full leaf or bare all agree).
vec2 vegWithin(vec2 s,float ahead) {return clamp(s+4.*s*(1.-s)*vec2(-ahead,ahead),0.,1.);}
// The top has the wind and the first frosts; then it goes by boughs (patchy, -1..1) and by sprays (own, 0..1).
float vegAhead(float up,float patchy,float own) {return .75*(up-.62)+.2*patchy+.45*(own-.5);}
// How much of what lies on open ground a crown still has. Wind and sun clear one within a day or two of a fall, the ground takes weeks:
// most days with snow about the woods stand dark over it, patches left on evergreen boughs and next to none on bare twigs.
float vegSnowHold(float code,float leaf) {return code<1.?.47:mix(.12,.27,1.-leaf);}
// Needles show beneath snowy boughs. Thin bare sprays hold a dusting,
// with bark visible even when the open ground is completely white.
float vegSnowRetention(float code,float ao,float up) {
  float openSky=smoothstep(.32,.94,ao)*smoothstep(.0,.72,up);
  return code<1.?mix(.24,.86,openSky):mix(.18,.62,openSky);
}
`,bl=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
${gl}vec2 vegShed(float leafCover,float twigs,float foot,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  float n=vegShedNoise(uv*4.+card*37.),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  return vec2(leafCover*kept,vegTwigCover(twigs,foot)*(1.-kept));
}
`,wl=`
uniform float uMoss;
// Moss and lichen on the bark of the rainy Northwest, seen once the leaves are down.
vec3 vegMossy(vec3 bark) {return mix(bark,vec3(1.02,1.12,.5)*(.02+dot(bark,vec3(.3,.6,.1))),uMoss*.48);}
vec3 vegTwigTone(float code) {float c=floor(code);return vegMossy((c==2.?vec3(.053,.0465,.0378):c==5.||c==6.?vec3(.0484,.044,.0347):vec3(.0515,.049,.041))*(.8+.4*fract(code)));}
float vegBareAo(float ao,float twig) {return mix(ao,.45+.55*ao,twig);}
`,yl=`
vec3 vegTurn(vec3 leafy,float code,vec2 s,float patchy,float own,float ao) {
  float c=floor(code),r=fract(code);
  // Not turned, in full leaf, no blossom: every step below gives back the leaf as it is.
  if (c<.5 || s.y<=0. && s.x>=.9 && uBloom<=0. && uLeaf>=1.) return leafy;
  float flush=clamp(.65*patchy+.95*(ao-.68),-1.,1.);
  // Dull, as a whole crown is: beside the bright leaves of a close-up it holds shade, brown edges and leaves still green. Every tree has its
  // own place between the three tones of its kind, and its sprays lie about it, the sunny ones further on: maple gold to orange to red, red
  // maple orange to scarlet to wine, the yellow kinds lemon to gold to rust, oak tan to russet to brown.
  float tone=clamp(fract(r*7.31)*.8+.1+.95*(own-.5)+.2*flush,0.,1.)*2.;
  vec3 hue=c<1.5?mix(mix(vec3(.74,.55,.15),vec3(.74,.36,.11),min(tone,1.)),vec3(.55,.18,.095),max(tone-1.,0.))
    :c<2.5?mix(mix(vec3(.7,.43,.13),vec3(.62,.19,.095),min(tone,1.)),vec3(.42,.105,.09),max(tone-1.,0.))
    :c<3.5?mix(mix(vec3(.62,.57,.17),vec3(.7,.49,.13),min(tone,1.)),vec3(.47,.28,.115),max(tone-1.,0.))
    :c<4.5?mix(mix(vec3(.48,.34,.14),vec3(.42,.23,.105),min(tone,1.)),vec3(.31,.185,.095),max(tone-1.,0.)):c<5.5?mix(vec3(.5,.15,.11),vec3(.36,.12,.14),r):c<6.5?vec3(.7,.45,.13):c<7.5?vec3(.5,.5,.18):c<8.5?mix(vec3(.66,.5,.27),vec3(.56,.38,.19),r)
    // Brush: olive, dull gold and leather, one in ten a rusty red.
    :r>.9?vec3(.4,.19,.12):mix(mix(vec3(.4,.4,.17),vec3(.48,.37,.15),min(tone,1.)),vec3(.36,.24,.13),max(tone-1.,0.));
  if (c!=8.) hue=mix(hue,vec3(.3,.19,.095),(1.-s.x)*.45);
  float light=dot(leafy,vec3(.2126,.7152,.0722))*3.05*(1.+flush*.15);
  // Not all at once inside one crown: the outer, sunnier leaves first.
  vec3 turned=mix(leafy,hue*light,smoothstep(.18,.82,s.y+flush*.17));
  // What an oak or a beech still holds by midwinter the weather has bleached to straw and buff.
  if (c==4.) turned=mix(turned,vec3(.45,.27,.15)*light*1.15,(1.-uLeaf)*(1.-s.x)*.9);
  // Young leaves are thin and yellow-green, on every tree of the place until weeks after it is full, on the early ones first.
  float young=(1.-step(.05,uAutumn))*max(1.-smoothstep(.2,.9,s.x),smoothstep(1.,.955,uLeaf)*(.6+.4*r));
  turned*=mix(vec3(1.),vec3(1.05,1.04,.73),young);
  if ((c==5. || c==6.) && uBloom>0.) turned=mix(turned,(c==6.?vec3(.78,.46,.56):vec3(.8,.8,.74))*(.72+.27*flush),uBloom*smoothstep(-.2,.5,flush+.3));
  return turned;
}
`,Ps=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`,Li=`
float vegGrain(float salt) {vec2 q=fract((gl_FragCoord.xy+salt*197.)*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x)-.5;}
float vegFine(vec2 uv,float needles) {
  float foot=sqrt(max(dot(dFdx(uv),dFdx(uv)),dot(dFdy(uv),dFdy(uv))))*512.;
  return mix(smoothstep(8.,40.,foot)*.75,smoothstep(1.5,8.,foot),needles);
}
// Seen all but edge-on a card is a streak: it goes, all of it at once, or a ghost of it would stand against the sky.
float vegEdge(vec2 uv,float salt) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  return clamp((2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12)-.31-.17*salt)*50.+.5,0.,1.);
}
float vegLeafCover(float a,vec2 uv,float square,float needles,float salt) {
  float fine=vegFine(uv,needles);
  return mix(vegCover(a,uv,0.),clamp((a*(1.2+.2*needles)+((salt-.5)*.3+vegGrain(salt)*.5)*smoothstep(.04,.3,a)-.5)*mix(1.6,1.1,needles)+.5,0.,1.),fine)*mix(1.,vegEdge(uv,salt),square);
}
`,Ml=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`,kl=`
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
  // Bare wood under the sun is grey-brown and brighter than a blue sky with the sun behind one, dark against it: round sticks show the side
  // that is lit, or the other.
  float shows=.5+.5*dot(geometryViewDir,directLight.direction);
  lit=mix(lit,.14+.92*shows*shows+.1*nl,vegSticks);
  // The outer leaves transmit a low sun. Several layers inside the crown
  // absorb it. Keep the waxy grazing reflection broad and in the shadow test.
  float toward=saturate(dot(geometryViewDir,-directLight.direction));
  float thin=vegAo*vegAo;
  float back=thin*saturate(.5-.65*nl)*(.17+.83*pow3(toward));
#ifdef VEG_GROWN
  // Crowns whose shade is worked out leaf by leaf (model.js): a twig sees the sun as far as its side of the crown is open. Leaves lie every
  // way and shade each other, so even the lit side gives back well under what one leaf held to the sun would. What goes on through a leaf
  // is seen by whoever looks towards the sun: the rim glows, the rest of the crown is not coloured by it.
  float open=saturate(vegAo*1.15*(.6+.52*nl));
  lit=mix(lit,open*(.12+.68*pow2(saturate((nl+.35)/1.35))),vegLeaf);
  back=open*saturate(.6-.6*nl)*(.15+.9*pow3(toward)*toward);
#endif
  float rim=1.-abs(dot(geometryNormal,geometryViewDir));
  float sheen=.08*min(.2,vegThrough.g)*thin*lit*rim*rim;
  #ifdef VEG_GROWN
  vec3 light=material.diffuseColor*(lit*mix(.1+.9*vegAo,1.,vegLeaf))+vegThrough*back;
#else
  vec3 light=material.diffuseColor*(lit*(.1+.9*vegAo))+vegThrough*back;
#endif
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
  // What houses and the crowns about it hide of the sky (render/bounce-field.js; the probe's own light has that in it already).
  float open=1.;
#if NUM_RECT_AREA_LIGHTS > 9
  open=skyOpen;
#endif
  vec3 sky=max(mix((irradiance+vegIrradiance*open)*twice,vegIrradiance*open*1.05,uNight),uMinAmbient*(.3+.6*open))*(.3+.7*vegAo);
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  // Normals in the light loop are in view space. Use world up even when the camera pitches.
  float up=dot(geometryNormal,viewMatrix[1].xyz);
  #ifdef VEG_GROWN
  sky+=directionalLights[0].color*mix(.3,1.,open)*mix(.3,.5,vegLeaf)*(.03+.14*vegAo)*(.7+.3*up);
  #else
  sky+=directionalLights[0].color*mix(.3,1.,open)*mix(.3,1.,vegLeaf)*(.03+.14*vegAo)*(.7+.3*up);
  #endif
#endif
#ifdef VEG_GROWN
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*(.1*vegAo+.2*vegLeaf*saturate(-dot(geometryViewDir,viewMatrix[1].xyz))));
#else
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*(.21*vegAo));
#endif
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`,Sl=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  // Cooler sheltered clusters and warmer growing tips, on the same scale in the atlas.
  vec3 leafy=texel*tint*mix(vec3(.77,.89,1.12),vec3(1.12,1.045,.89),ao)*(1.+patchy*vec3(.13,.045,-.065));
  // Summer leaves in full sun read darker and greyer than their scans, the green ones most: photographs of real streets show two
  // thirds of the scans' colour. Red and purple leaves and blossom keep theirs.
  float green=clamp((leafy.g-max(leafy.r,leafy.b))/max(leafy.g,.0001)*4.,0.,1.);
#ifdef VEG_GROWN
  // Leaves photographed one by one (sprays.js): in a crown they give back about .05 red, .09 green, .04 blue, their wax some of the sky.
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,mix(.9,.68,green))*mix(vec3(.68,.67,.72),vec3(.575,.59,.635),green);
#else
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,mix(.86,.6,green))*mix(vec3(.7,.69,.72),vec3(.69,.69,.74),green);
#endif
  // Bark is grey with a little brown in it, never the red-brown of its scans.
  vec3 bark=texel*mix(vec3(1.),tint,.15);
  bark=mix(vec3(dot(bark,vec3(.2126,.7152,.0722))),bark,.5)*vec3(.66,.63,.6);
  return mix(bark,leafy,leaf);
}
`,Vs={cypress:{far:[1,1.419,1.399,1.426],impostor:[2.187,.704,.7,.716],grow:.17,bough:.909},fir:{far:[1,1.073,1.046,1.037],impostor:[.779,.808,.797,.854],grow:.373,bough:.891},whitepine:{far:[1,1.323,1.308,1.324],impostor:[1.177,.798,.781,.724],grow:.373,bough:.647},ponderosa:{far:[1,1.415,1.367,1.342],impostor:[1.257,.829,.857,.846],grow:.455,bough:.928},tallpine:{far:[1,1.522,1.496,1.446],impostor:[1.549,.871,.895,.875],grow:.333,bough:1.022},mesquite:{far:[1,1.197,1.16,1.159],impostor:[1.23,.865,.873,.837],grow:.455,bough:.778},eucalyptus:{far:[1,1.365,1.331,1.338],impostor:[1.151,.876,.886,.861],grow:.455,bough:.909},liveoak:{far:[1,1.127,1.107,1.135],impostor:[2.187,.867,.864,.812],grow:.414,bough:.872},cottonwood:{far:[1,1.442,1.394,1.419],impostor:[.726,.811,.824,.806],grow:.414,bough:.816},birch:{far:[1,1.04,1.029,1.042],impostor:[2.187,.939,.957,.914],grow:.414,bough:.759},sweetgum:{far:[1,1.429,1.399,1.43],impostor:[1.284,.908,.901,.897],grow:.455,bough:.909},sycamore:{far:[1,1.218,1.179,1.242],impostor:[1.523,.888,.893,.851],grow:.495,bough:.778},ornamental:{far:[1,1.137,1.13,1.138],impostor:[.779,.939,.885,.935],grow:.495,bough:.928},crepe:{far:[1,1.468,1.42,1.451],impostor:[1.841,.827,.851,.785],grow:.455,bough:.834},pear:{far:[1,1.148,1.097,1.146],impostor:[2.187,.914,.912,.89],grow:.414,bough:.984},linden:{far:[1,1.131,1.135,1.136],impostor:[2.187,.947,.926,.93],grow:.414,bough:.741},ash:{far:[1,1.395,1.35,1.404],impostor:[1.815,.92,.921,.905],grow:.414,bough:.966},pinoak:{far:[1,1.278,1.23,1.275],impostor:[1.177,.918,.914,.895],grow:.455,bough:.853},redoak:{far:[1,1.382,1.337,1.349],impostor:[.965,.871,.87,.868],grow:.495,bough:.797},silvermaple:{far:[1,1.218,1.2,1.213],impostor:[.885,.833,.847,.798],grow:.455,bough:.853},redmaple:{far:[1,1.236,1.201,1.215],impostor:[1.363,.849,.869,.819],grow:.495,bough:.797},locust:{far:[1,1.379,1.328,1.405],impostor:[1.151,.892,.897,.856],grow:.495,bough:.609},spruce:{far:[1,1.144,1.111,1.099],impostor:[1.363,.849,.855,.858],grow:.333,bough:.797},pine:{far:[1,1.129,1.106,1.148],impostor:[.752,1.037,1.061,.977],grow:.373,bough:.853},oak:{far:[1,1.322,1.299,1.336],impostor:[1.23,.992,.972,.948],grow:.495,bough:.647},elm:{far:[1,1.27,1.237,1.267],impostor:[.991,.804,.808,.784],grow:.455,bough:.797},maple:{far:[1,1.197,1.159,1.199],impostor:[1.39,.939,.934,.912],grow:.414,bough:.853},fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.47,1.365,1.341,1.383]},featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.257,1.305,1.302,1.208]},saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.948,1.339,1.049,1.574]},boxwood:{far:[1,1.239,1.243,1.253],grow:.16},shrub:{far:[1,1.308,1.301,1.341],grow:.318},juniper:{far:[1,1.537,1.541,1.557],grow:.16},hedge:{far:[1,1.218,1.205,1.211],grow:.244},bunchgrass:{far:[1,1.203,1.185,1.175],grow:.089},flowers:{far:[1,1.189,1.175,1.246],grow:.257},fern:{far:[1,1.142,1.14,1.105],grow:.23},sapling:{far:[1,1.173,1.206,1.202],grow:.397},thicket:{far:[1,1.035,1.031,1.038],grow:.341},whips:{far:[1,.964,.972,.975],grow:.512},bramble:{far:[1,1.128,1.124,1.123],grow:.212},thornbrush:{far:[1,1.122,1.116,1.126],grow:.453},agave:{far:[1,1.337,1.343,1.317],grow:.159},creosote:{far:[1,1.183,1.215,1.235],grow:.352},barrel:{far:[1.187,.979,.976,.971]},rock:{far:[1.123,.81,.811,.765]},yucca:{far:[1,1.539,1.743,1.711],grow:.366},mulch:{far:[1.047,1.053,1.036,1.013]},skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.257,1.321,1.322,1.367]},royalpalm:{far:[1,.956,.993,.931],impostor:[1.151,1.124,1.143,1.054]},coconutpalm:{far:[1,.984,1.007,.957],impostor:[1.204,1.357,1.333,1.267]},datepalm:{far:[1,.981,1.059,1.03],impostor:[1.151,1.363,1.401,1.436]},mantle:{grow:.34,far:[1,1.082,1.061,1.119]},redshoots:{grow:.38,far:[1,1.361,1.334,1.331]},vine:{grow:.3,far:[1,1.409,1.432,1.54]},youngpine:{grow:.33,far:[1,1.15,1.141,1.131]},youngfir:{grow:.3,far:[1,1.368,1.338,1.285]},cane:{grow:.488,far:[1,1.237,1.164,1.195]}},yn=(e,t)=>Vs[e]?.[t]?.[0]??1,ri=e=>Vs[e]?.grow??(/palm|skyduster|saguaro/.test(e)?0:.2),k5=e=>Vs[e]?.bough??.8,S5=e=>Vs[e]?.impostor?.[0]??1,Wr=(e,t)=>Vs[e]?.[t]?.slice(1)??[1,1,1];function ni({form:e,variant:t,bush:o}){const{quads:a,foot:s}=o?sl(e,t):rl(e,t),{data:r,ranks:n,count:i}=o?Yi(a,nl):Yi(a);return{form:e,variant:t,data:r,ranks:n,count:i,foot:s,...jc(a)}}typeof WorkerGlobalScope<"u"&&globalThis instanceof WorkerGlobalScope&&(globalThis.onmessage=({data:e})=>{const t=ni(e);postMessage({id:e.id,out:t},[t.data.buffer,t.ranks.buffer])});const lt=2048,ms=Math.PI*2,Qs=4;async function A5(e){let t=[];try{t=Array.from({length:Math.min(6,Math.max(1,(navigator.hardwareConcurrency??4)-2),e.length)},()=>new Worker(new URL(""+new URL("grow-worker-CWY8LpWd.js",import.meta.url).href,import.meta.url),{type:"module"}))}catch{t=[]}if(!t.length)return e.map(ni);const o=new Array(e.length);let a=0;return await Promise.all(t.map(s=>new Promise(r=>{const n=()=>{if(a<e.length){const i=a++;s.postMessage({id:i,...e[i]}),s.current=i}else s.terminate(),r()};s.onmessage=({data:i})=>{o[i.id]=i.out,n()},s.onerror=i=>{i.preventDefault?.(),o[s.current]=ni(e[s.current]),n()},n()}))),o}async function z5({quality:e="balanced"}={}){const t=il(e),o=Kc(e),a=await A5([...t,...o]);return{trees:m0(t,a.slice(0,t.length),{quads:Qc,reference:Gs}),bushes:m0(o,a.slice(t.length),{quads:nl,reference:2})}}function m0(e,t,{quads:o,reference:a}){const s=Math.ceil(e.length*o*4*ya/4/lt),r=new Uint32Array(lt*s*4),n=new Uint16Array(lt*Math.ceil(e.length*o/lt)).fill(65535),i={twigs:[],bark:[]};t.forEach((x,m)=>{const b=[],w=[];x.ranks.forEach((y,M)=>{const S=x.data[M*4*ya+6]>>>16&255;S&20||(S&3?b:w).push([y>=ca-.001?y-ca:y,M])});for(const y of[b,w])y.sort((M,S)=>M[0]-S[0]);b.forEach(([,y],M)=>{n[m*o+M]=y}),w.forEach(([,y],M)=>{n[(m+1)*o-1-M]=y}),i.twigs.push(b.map(y=>y[0])),i.bark.push(w.map(y=>y[0]))});const f=new co(n,lt,n.length/lt,I2,O2);f.internalFormat="R16UI",f.minFilter=f.magFilter=Xe,f.unpackAlignment=2,f.needsUpdate=!0,t.forEach((x,m)=>{r.set(x.data,m*o*4*ya);for(let b=x.data.length+3;b<o*4*ya;b+=ya)r[m*o*4*ya+b]=65535;x.data=null});const l=new co(r,lt,s,U2,q1);l.internalFormat="RGBA32UI",l.minFilter=l.magFilter=Xe,l.generateMipmaps=!1,l.unpackAlignment=4,l.needsUpdate=!0,l.onUpdate=()=>{l.image={data:null,width:lt,height:s},l.onUpdate=null};const c=new Float32Array(e.length*Qs*4);e.forEach(({form:x},m)=>{const b=Ns[x]?.bloom;c.set([...Eo[x],ri(x),k5(x),...Wr(x,"far"),/tuft|leaves|stalks/.test(Ns[x]?.make)?0:1,...b?[...b.colours[0],b.from,...b.colours[1],b.to]:[0,0,0,0,0,0,0,0]],m*Qs*4)});const h=new co(c,Qs,e.length,ht,pa);h.needsUpdate=!0;const u=new Uint16Array(o*6),d={};for(let x=0;x<o;x++){const m=x*4;u.set([m,m+1,m+2,m,m+2,m+3],x*6)}const p=new pe(new Int8Array(o*4*4),4,!0);return e.forEach(({form:x},m)=>(d[x]??=[]).push(m)),{models:t,list:e,of:d,corners:l,kinds:h,geometry:x=>{const m=new we;return m.setAttribute("position",p),m.setAttribute("normal",p),m.setIndex(new pe(x<o?u.subarray(0,x*6):u,1)),m},quadsAt:(x,m=null,b=null)=>{let w=0;return t.forEach(({form:y,ranks:M},S)=>{const A=b?i[b][S]:M;if(m&&!m(y))return;let k=0,z=A.length;for(;k<z;){const T=k+z>>1;A[T]<x*1.28+1e-4?k=T+1:z=T}w=Math.max(w,k)}),w},reference:a,uniforms:{uGrove:{value:l},uGroveBare:{value:f},uKinds:{value:h},uGroveShape:{value:new ye(o*4,a)}},retable(x,{grow:m,bough:b,gain:w}){for(const y of d[x]){const M=y*Qs*4;m!==void 0&&(c[M+2]=m),b!==void 0&&(c[M+3]=b),w&&c.set(w,M+4)}h.needsUpdate=!0},dispose(){l.dispose(),f.dispose(),h.dispose()}}}const Al=(e,t)=>(e%ms+ms)%ms*.99999+t*ms,T5=e=>Math.floor(e/ms),nn=`
uniform highp usampler2D uGrove;
uniform highp sampler2D uKinds;
// Corners of each individual; the height (m) at which distances are taken as they are.
uniform highp vec2 uGroveShape;
#if defined( VEG_TWIGS ) || defined( VEG_BARK )
uniform highp usampler2D uGroveBare;
#endif
// The corner this vertex is, of those of its individual.
int pullAt;
vec3 pullPosition;vec3 pullNormal;vec2 pullUv;vec4 pullData;vec4 pullRoot;float pullRank;vec2 pullSize;vec4 pullKind;vec4 pullGain;float pullSalt;int pullFlags;bool pullNeedles;
#define position pullPosition
#define normal pullNormal
#define uv pullUv
#define vegData pullData
#define vegRoot pullRoot
#define vegRank pullRank
#define uSize pullSize
// The kind, and when this corner's card leaves.
float vegKindOf(int model) {
  pullKind=texelFetch(uKinds,ivec2(0,model),0);pullSize=vec2(pullKind.x,uGroveShape.y);
  pullAt=gl_VertexID;
#if defined( VEG_TWIGS ) || defined( VEG_BARK )
  int most=int(uGroveShape.x)>>2,nth=gl_VertexID>>2;
#ifdef VEG_BARK
  nth=most-1-nth;
#endif
  nth+=model*most;uint own=texelFetch(uGroveBare,ivec2(nth&${lt-1},nth/${lt}),0).r;
  if (own==65535u) return 9.;
  pullAt=int(own)*4+(gl_VertexID&3);
#endif
  int at=(model*int(uGroveShape.x)+pullAt)*2;return float(texelFetch(uGrove,ivec2(at&${lt-1},at/${lt}),0).w&65535u)*(2./65535.);
}
// Its place and look, after vegKindOf.
void vegPull(int model) {
  int at=(model*int(uGroveShape.x)+pullAt)*2;
  ivec2 c=ivec2(at&${lt-1},at/${lt});
  uvec4 a=texelFetch(uGrove,c,0),b=texelFetch(uGrove,c+ivec2(1,0),0);
  uvec2 r=uvec2(a.y>>16,a.z);
  pullPosition=vec3(a.x&65535u,a.x>>16,a.y&65535u)*(48./65535.)-16.;
  pullRoot=vec4(vec3(r.x,r.y&65535u,r.y>>16)*(48./65535.)-16.,float(a.w>>16)*(40./65535.));
  pullRank=float(a.w&65535u)*(2./65535.);
  pullNormal=(vec3(b.x&255u,b.x>>8&255u,b.x>>16&255u)-128.)/127.;
  pullUv=vec2(b.y&65535u,b.y>>16)*(34./65535.)-1.;
  pullFlags=int(b.z>>16&255u);
  int layer=int(b.z&255u);
  pullNeedles=layer>=${Be.twig_longpine} && layer<=${Be.twig_juniper} || layer>=${Be.bough_longpine};
  // As shape.js has it: layer (+128: thins out as it turns edge-on), occlusion, flex, leaf.
  pullData=vec4(float(b.z&255u)+((pullFlags&8)!=0?128.:0.),float(b.x>>24),float(b.z>>8&255u),(pullFlags&1)!=0?255.:0.);
  pullSalt=float(b.z>>24)/255.;
  pullGain=texelFetch(uKinds,ivec2(1,model),0);
}
// The other end of a card's side: from it the way the card grows.
vec3 vegAcross(int model) {
  int at=(model*int(uGroveShape.x)+(pullAt^3))*2;uvec4 a=texelFetch(uGrove,ivec2(at&${lt-1},at/${lt}),0);
  return vec3(a.x&65535u,a.x>>16,a.y&65535u)*(48./65535.)-16.;
}
// Bare, a card of twigs turns about its own stem to the eye: twigs stand round it every way, and a flat card seen from its edge would be none.
void vegTurnTwigs(int model,vec3 eye) {
  if ((pullFlags&1)==0 || (pullFlags&20)!=0) return;
  vec3 other=vegAcross(model),way=(pullAt&3)<2?other-pullPosition:pullPosition-other,middle=pullRoot.xyz+((pullAt&3)<2?vec3(0.):way),half_=pullPosition-middle;
  vec3 side=cross(way,eye-pullRoot.xyz);
  float l=length(side);
  if (l>.02*length(way)) pullPosition=middle+side/l*length(half_)*((pullAt+1&3)<2?-1.:1.);
}
// Thin branches are bands that turn to the eye (its place in the tree's own frame): their line is kept as the normal, half their width in the root.
void vegRibbon(vec3 eye) {
  if ((pullFlags&2)==0) return;
  vec3 axis=normalize(pullNormal),to=normalize(eye-pullRoot.xyz),side=cross(axis,to);
  float l=length(side),r=distance(pullPosition,pullRoot.xyz),s=(pullAt+1&3)<2?-1.:1.;
  side=l>.02?side/l:vec3(1.,0.,0.);
  pullPosition=pullRoot.xyz+side*(s*r);
  pullNormal=normalize(cross(side,axis)+side*(s*.85));
  // A flower shows the eye its face and the sky its petals.
  if ((pullFlags&16)!=0) pullNormal=normalize(pullNormal*.7+axis+vec3(0.,.5,0.));
}
/** How far a flower is open, 0..1: each in its own place of the weeks its kind has. */
float vegBloomed(int model,float day) {
  float from=texelFetch(uKinds,ivec2(2,model),0).w,to=texelFetch(uKinds,ivec2(3,model),0).w,d=day<from-20.?day+365.:day,own=(pullSalt-.5)*.3*min(to-from,60.);
  return smoothstep(from+own-4.,from+own+6.,d)*(1.-smoothstep(to+own-5.,to+own+7.,d));
}
vec3 vegBloomColour(int model,float seed) {return mix(texelFetch(uKinds,ivec2(2,model),0).rgb,texelFetch(uKinds,ivec2(3,model),0).rgb,smoothstep(.1,.9,seed));}
`;function R5(){const e=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];return{uEye:{value:new _},uTime:{value:0},uWind:{value:new ye(.8,.45)},uPixel:ee.uPixel,uSun:{value:new _(.5,.7,.4).normalize()},uMinAmbient:{value:new _(.16,.18,.2)},uAutumn:ee.uAutumn,uLeaf:ee.uLeaf,uBloom:ee.uBloom,uCrop:ee.uCrop,uDay:ee.uDay,uMoss:ee.uMoss,uNight:ee.uNight,uHorizon:{value:new ye(520,640)},uFarLimit:{value:new ye(2500,3e3)},uSky:{value:e.map(t=>new _(...t))}}}const zl={alphaToCoverage:!0},Rt=(e,t)=>{for(const[o,a]of Object.entries(t)){if(!e.includes(o))throw new Error(`vegetation shader: ${o} not found`);e=e.replace(o,()=>a)}return e},Tl=`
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
`,Ci=`mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));
`,Fi="2.6",Rl=".1",Ll=`float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853;
mat2 vegTurn=mat2(cos(vegYaw),-sin(vegYaw),sin(vegYaw),cos(vegYaw));
int vegTree=int(floor(iPlace.w/6.2831853));
// What distance has thinned away altogether (glsl.js vegGrown) is let go before anything of it is worked out.
float vegOwn=vegKindOf(vegTree);
#ifdef VEG_TWIGS
// Only what a bare tree is drawn of here (grove.js), its twigs and its wood while that is thin: by day of the year, evergreens never.
if (vegSeason(iTint.w,uSize.x*iScale.y).x>=.999) {gl_Position=vec4(2.,2.,2.,1.);return;}
bool vegWinter=vegOwn>=${ca}-.001;if (vegWinter) vegOwn-=${ca};
#endif
if (vegOwn>vegKeep(distance(uEye,iPlace.xyz)/vegStretch(iScale.y))*WOOD_LAST) {gl_Position=vec4(2.,2.,2.,1.);return;}
vegPull(vegTree);
#ifdef VEG_TWIGS
if (vegWinter) pullRank-=${ca};
#endif
vec3 vegLook=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)-iPlace.xyz;
vegLook.xz=vegLook.xz*vegTurn;
#ifdef VEG_TWIGS
vegTurnTwigs(vegTree,vegLook/max(iScale.xyz,vec3(.01)));
#elif defined( VEG_BARK )
if ((pullFlags&3)!=0) {gl_Position=vec4(2.,2.,2.,1.);return;}
#else
if (uLeaf<1. && (pullFlags&16)==0 && (pullFlags&3)!=0) {float on=vegSeason(iTint.w,uSize.x*iScale.y).x;if (on<((pullFlags&2)!=0?.999:.001)) {gl_Position=vec4(2.,2.,2.,1.);return;}}
#endif
vegRibbon(vegLook/max(iScale.xyz,vec3(.01)));
#ifdef VEG_TWIGS
vWire=1.;
if ((pullFlags&2)!=0) {vec3 off=pullPosition-pullRoot.xyz;float r=length(off);vec2 w=vegWire(r,uPixel*length(vegLook)/max(iScale.x,.01));pullPosition=pullRoot.xyz+off*(w.x/max(r,1e-4));vWire=w.y;}
#endif
vNeedle=vec2(pullNeedles?1.:0.,pullSalt);
`,Ni=`
uniform float uDay;
float vegShare(float keep,float size,float leaf) {
  if (leaf<=0. || pullGain.w<.5 || (pullFlags&16)!=0) return 1.;
  if ((pullFlags&4)!=0) return (1.-smoothstep(${Zi[0]},${Zi[1]},keep))*pullKind.w*pow(keep,pullKind.z);
  float few=size*size,order=(vegRank-${Xi})/${(1-Xi).toFixed(2)};
  return (size<1.?smoothstep(-.02,.02,max(few,.2)-order)/max(size,.45):inversesqrt(min(size,1.7)));
}
`,Di=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(vegD);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vSeason=vec4(vegSeason(iTint.w,uSize.x*iScale.y),iTint.w,fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453));
if (vegLeafy>0. && iTint.w<7. && (vSeason.x<1. || vSeason.y>0.)) vSeason.xy=vegWithin(vSeason.xy,vegAhead(vegRoot.y/uSize.x,sin(dot(vegRoot.xyz,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),vSeason.w));
float vegFraction=vegKeep(vegD);
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
// The far ridges retain their full width while sinking into the painted rows.
if (iScale.w<0. && uDetail.w==1.) vegG=vegF.x;
// Bare, a plant keeps half of its cards, for their twigs, each reaching back to its limb (atlas.js bakes the same).
if (vegLeafy>0. && vSeason.x<1.) vegG*=smoothstep(0.,1.,(${Ti}+.5*vSeason.x-vSeason.w)/.15);
if (vegLeafy>0. && uSize.y>5.) vegG=mix(vegBareGrown(vegG),vegG,vSeason.x);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
// Crop roots have w=1. Tree pruning uses positive variants too,
// so identify trellises by their two atlas layers.
if (vegData.x==${Be.crop_vineyard}. || vegData.x==${Be.cropMass_vineyard}.) {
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
`,Cl=Rt(Di,{[`(${Ti}+.5*vSeason.x-vSeason.w)/.15`]:`(${ml}+.4*vSeason.x-vSeason.w)/.15`,"float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);":`#ifdef VEG_TWIGS
vegFraction=min(1.,vegFraction*${Fi});
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
if (vegLeafy<=0.) {vWire*=vegG;vegG=min(1.,vegG*50.);}
#else
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
#endif`,"vSeason.x-vSeason.w)/.15);":`vSeason.x-vSeason.w)/.15);
vegG*=vegShare(vegFraction,(iScale.x+iScale.y+iScale.z)/3.,vegLeafy)*(1.+${Rl}*vegLeafy*vSeason.x);`,"if (vegLeafy>0. && uSize.y>5.) vegG=mix(vegBareGrown(vegG),vegG,vSeason.x);\n":"","float vegFraction=":`bool vegFlower=(pullFlags&16)!=0;
if (vegFlower) vSeason=vec4(1.,0.,fract(iTint.w),vSeason.w);
float vegFraction=`,"if (vegCalm>0.)":`if (vegFlower) transformed=mix(vegRoot.xyz,transformed,vegBloomed(vegTree,uDay));
if (vegCalm>0.)`}),Fl=e=>e.replace(`uniform vec2 uSize;
`,"").replace(`attribute vec4 vegRoot;
attribute float vegRank;
`,"").replaceAll("uDetail.z","pullKind.z"),qr="step(.1,vLeafUv.z-floor(vLeafUv.z+.5))",Nl="-.6",Dl=`#include <project_vertex>
if (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`,L5=`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegFeet=vegFoot(vLeafUv.xy),vegTwigs=texture(uSurface,vegUv).a;
bool vegSpray=vLeaf.a>.5;
diffuseColor.a=vegSpray?vegShed(0.,vegTwigs,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w).y:vWire;
if (diffuseColor.a<.006) discard;
vegLeaf=0.;
vegAo=vegBareAo(vTone.x,1.);
vegIrradiance=vIrradiance;
// Bark: the mean of its scan; twigs by kind, those deep in the crown darker.
diffuseColor.rgb=vegSpray?vegTwigTone(vSeason.z)*(.9+.28*vSeason.w)*(1.1-.5*smoothstep(.25,.75,diffuseColor.a)):vegMossy(vegColour(textureLod(uAlbedo,vegUv,5.).rgb,vLeaf.rgb,0.,vegAo,0.))*.7;
vegSticks=vegSpray?1.:.6;
vegThrough=vec3(0.);
#ifdef SEASON_LIVE
if (rectAreaLights[6].color.x>=.5) {
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  float vegLie=snowOpen(vegAt);
  if (vegLie>0.) diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),snowCover(vegLie*vegSnowHold(vSeason.z,0.),snowField(vegAt.xz+vegAt.y*.37,.2),.6,.18)*vegSnowRetention(vSeason.z,vegAo,.6));
}
#endif`;function Wa({textures:e,uniforms:t,size:o,range:a,detail:s=new xe,wind:r=!0,gain:n=[1,1,1],prepass:i=!1,spread:f=0,field:l=!1,grove:c=null,twigs:h=!1,bark:u=!1}){const d=new ct({side:l?H1:Ke,color:16777215,depthWrite:!i&&!h,...l?{alphaTest:.5}:h?{transparent:!0,forceSinglePass:!0}:zl});d.name=h?"vegetation-twigs":"vegetation-foliage",c&&(d.defines={...d.defines,VEG_GROWN:"",WOOD_LAST:h?(1.28*Fi).toFixed(3):"1.28",...h?{VEG_TWIGS:""}:u?{VEG_BARK:""}:{}});const p={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:s},uAnimate:{value:r?1:0},uSpread:{value:f},uGain:{value:new _(...n)}};return c&&Object.assign(p,c.uniforms),d.userData.uniforms=p,d.onBeforeCompile=v=>{Object.assign(v.uniforms,t,p),v.vertexShader=Rt(v.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Xa}${c?nn+Fl(Or+Ur)+Ni:Or+Ur}${Tl}${Ml}${ga}
${c?"varying vec2 vNeedle;":"attribute vec4 vegData;"}
${h?`uniform float uPixel;
varying float vWire;
`+xl:""}uniform vec3 uSun;
uniform float uAnimate;
uniform vec3 uCrop;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${l?"varying float vFieldVisibility;":""}`,"#include <beginnormal_vertex>":`${c?Ll:Ci}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,"#include <begin_vertex>":`${c?Cl:Di}
vLeaf=vec4(iTint.rgb*vegCropTint,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegFraction)/(1.-uDetail.w):uDetail.w);
${c?`vLeaf.rgb=!vegFlower?vLeaf.rgb*mix(vec3(1.),pullGain.rgb,vTone.z*vTone.z):vegData.x==${Be.herb_straps}.?vec3(.85,.95,.75):vegBloomColour(vegTree,fract(iTint.w*7.13));`:""}
vIrradiance=vegSky(objectNormal);
${l?`// Height alone cannot hide a horizontal canopy seen from above.
float rowDistance=length(uEye-transformed)/vegStretch(iScale.y);
vFieldVisibility=1.-smoothstep(.68*uRange.z,.91*uRange.w,rowDistance);`:""}`,"#include <project_vertex>":Dl,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(${c?"true":"uSpread>0."}?${c?"min(.35,uSize.y*.05)":".35"}+(vegData.w>0.?${c?"pullKind.y*(uSize.y>5.?1.:.75)":"uSpread"}*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`}),v.fragmentShader=Rt(v.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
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
${l?"varying float vFieldVisibility;":""}
${c?`varying vec2 vNeedle;
`+Ps+Li:Ps}${Sl}${ga}${c?Ri:""}${bl}${yl}${wl}${h?`varying float vWire;
`:""}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${kl}`,"#include <map_fragment>":h?L5:`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
vec4 vegTexel=texture(uAlbedo,vegUv${c?","+Nl:""});
vec4 vegSurface=texture(uSurface,vegUv);
float vegA=${c?`vLeaf.a>.5?vegLeafCover(vegTexel.a,vLeafUv.xy,${qr},vNeedle.x,vNeedle.y):1.`:`vegCover(vegTexel.a,vLeafUv.xy,${qr})`};
float vegFeet=vegFoot(vLeafUv.xy);
${c?"if (vLeaf.a>.5) vegSurface.a=vSeason.x<.999?texture(uSurface,vegUv,-1.2).a*vegEdge(vLeafUv.xy,vNeedle.y):0.;":""}
vec2 vegOn=vLeaf.a>.5?vegShed(vegA,vegSurface.a,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
${c?`vegOn.y=0.; // (its twigs: TWIGS_DRAWN)
`:""}diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;
${l?`// Fade coverage into the actual ground material without blending or another pass.
float rowNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
if (vFieldVisibility<=rowNoise) discard;`:""}
float vegTwig=vegOn.y/(vegOn.x+vegOn.y+1e-4);
vegLeaf=vLeaf.a*(1.-vegTwig);
vegAo=vTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vLeaf.a,vegAo,vTone.y)${c?"":"*mix(vec3(1.),uGain,vLeaf.a*vTone.z)"};
if (vLeaf.a>.5) diffuseColor.rgb=mix(vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vTone.y,vSeason.w,vegAo),vegTwigTone(vSeason.z)*(.9+.2*vSeason.w),vegTwig);
else {
  if (vSeason.z>=1.) diffuseColor.rgb=vegMossy(diffuseColor.rgb);
  // Bare trunks stand a little darker against the winter sky; no bole is one tone from root to fork.
  diffuseColor.rgb*=mix(.9,1.,vSeason.x)*(1.+.13*vTone.y);
}
vegAo=vegBareAo(vegAo,vegTwig);
if (vSeason.z<0.) diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(2.5,2.05,1.4),-vSeason.z);
vegSticks=vegTwig*vLeaf.a;
${l?"diffuseColor.rgb*=mix(vec3(.69,.55,.55),vec3(.86,.76,.75),vFieldVisibility);":""}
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
#endif`,"#include <normal_fragment_begin>":h?`vec3 normal=normalize(vNormal);
vec3 nonPerturbedNormal=normal;`:c?`
// Each leaf's and ridge's own tilt, in the frame of the card or bark it is on; less of it as the model thins into its atlas.
vec3 normal=normalize(vNormal);
{
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),py=cross(dy,normal),px=cross(normal,dx);
  vec2 sx=dFdx(vLeafUv.xy),sy=dFdy(vLeafUv.xy);
  vec3 along=py*sx.x+px*sy.x,down=py*sx.y+px*sy.y;
  float size=max(dot(along,along),dot(down,down));
  vec2 tilt=(vegSurface.xy*2.-1.)*mix(1.25,.85-.4*vTone.z,vegLeaf);
  if (size>0.) normal=normalize(normal+(along*tilt.x+down*tilt.y)*inversesqrt(size));
}
vec3 nonPerturbedNormal=normal;`:`
// Keep the painted tilt fixed in the world as the view turns. Let the
// bent crown normal take over as the model thins into its atlas.
vec2 vegTilt=(vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.39-.17*vTone.z,vegLeaf);
vec3 normal=normalize(normalize(vNormal)+viewMatrix[0].xyz*vegTilt.x+viewMatrix[1].xyz*vegTilt.y);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},d.customProgramCacheKey=()=>"vegetation-foliage-28"+(l?"-field":h?"-twigs":u?"-bark":c?"-grove":""),d}function x0({textures:e,uniforms:t,size:o,range:a,detail:s=new xe,wind:r=!0,grove:n=null}){const i=new en({side:Ke,colorWrite:!1,alphaToCoverage:!0,polygonOffset:!0,polygonOffsetFactor:.5,polygonOffsetUnits:2});i.name="vegetation-prepass",n&&(i.defines={WOOD_LAST:"1.28"});const f={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:s},uAnimate:{value:r?1:0},...n?.uniforms};return i.onBeforeCompile=l=>{Object.assign(l.uniforms,t,f),l.vertexShader=Rt(l.vertexShader,{"#include <common>":`#include <common>
${Xa}${n?nn+Fl(Or+Ur)+Ni:Or+Ur}${Tl}${ga}
${n?"varying vec2 vNeedle;":"attribute vec4 vegData;"}
uniform float uAnimate;
uniform vec3 uCrop;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,"#include <begin_vertex>":(n?Ll+Cl:Ci+Di)+"vLeafy=vegData.w/255.;","#include <project_vertex>":Dl}),l.fragmentShader=Rt(l.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform float uLeaf;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${n?`varying vec2 vNeedle;
`+Ps+Li+Ri:Ps}${bl}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=${n?`vLeafy>.5?vegLeafCover(texture(uAlbedo,vegUv,${Nl}).a,vLeafUv.xy,${qr},vNeedle.x,vNeedle.y):1.`:`vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,${qr})`};
diffuseColor.a=vegA;
// At full leaf every species keeps every card. This branch is uniform,
// so the texture gradients stay valid during shedding.
if (uLeaf<1.) {
  float vegTwigs=${n?"texture(uSurface,vegUv,-1.2).a*vegEdge(vLeafUv.xy,vNeedle.y)":"texture(uSurface,vegUv).a"},vegFeet=vegFoot(vLeafUv.xy);
  vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
  diffuseColor.a=${n?"vegOn.x":"max(vegOn.x,vegOn.y)"};
}
if (diffuseColor.a<=0.) discard;`})},i.customProgramCacheKey=()=>"vegetation-prepass-14"+(n?"-grove":""),i}function C5({textures:e,uniforms:t}){const o=new bi({side:Ke});return o.name="vegetation-depth",o.onBeforeCompile=a=>{Object.assign(a.uniforms,t,{uAlbedo:{value:e.albedo}}),a.vertexShader=Rt(a.vertexShader,{"#include <common>":`#include <common>
${Xa}
attribute vec4 vegData;
uniform vec3 uEye;
varying vec3 vLeafUv;`,"#include <begin_vertex>":`${Ci}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),a.fragmentShader=Rt(a.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;`,"#include <map_fragment>":"if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;"})},o.customProgramCacheKey=()=>"vegetation-depth-2",o}function F5({textures:e,uniforms:t,grove:o}){const a=new bi({side:Ke});return a.name="vegetation-bush-depth",a.onBeforeCompile=s=>{Object.assign(s.uniforms,t,o.uniforms,{uAlbedo:{value:e.albedo}}),s.vertexShader=Rt(s.vertexShader,{"#include <common>":`#include <common>
${Xa}${nn}${ga}uniform vec3 uEye;
uniform vec3 uSun;
varying vec3 vLeafUv;
varying float vLeafy;`,"#include <begin_vertex>":`float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853;
mat2 vegTurn=mat2(cos(vegYaw),-sin(vegYaw),sin(vegYaw),cos(vegYaw));
int vegTree=int(floor(iPlace.w/6.2831853));
if (vegKindOf(vegTree)>${Pl}) {gl_Position=vec4(2.,2.,2.,1.);return;}
vegPull(vegTree);
if ((pullFlags&16)!=0) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegLook=uSun*200.;vegLook.xz=vegLook.xz*vegTurn;
vegRibbon(vegLook);
vLeafy=vegData.w/255.;
float vegOpen=vLeafy>.5?((pullFlags&4)!=0?pullKind.w:pullGain.w<.5?1.6:1.)*mix(.4,1.,vegSeason(iTint.w,uSize.x*iScale.y).x):1.;
vec3 transformed=mix(vegRoot.xyz,position,vegOpen)*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),s.fragmentShader=Rt(s.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;
varying float vLeafy;`,"#include <map_fragment>":"if (vLeafy>.5 && texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.4) discard;"})},a.customProgramCacheKey=()=>"vegetation-bush-depth-1",a}const Pl=".2",Hr=8,Ut=[0,.35,.75,1.25],St=128,N5=e=>Math.hypot(e.height*.5,e.radius),D5=e=>`
precision highp float;precision highp int;
${e?nn.replace("vec2 pullSize;","vec2 pullSize;uniform int uModel;")+Ni:"in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;in vec4 vegRoot;in float vegRank;"}
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform vec4 uView;uniform vec2 uThin;
uniform float uBare;uniform float uPixel;out float vWire;
${xl}${vl}out vec3 vUvw;out vec3 vN;out vec2 vTone;out float vDepth;${e?"out vec2 vNeedle;":""}
void main() {
  ${e?`vegKindOf(uModel);vegPull(uModel);
  // The branches only a bare tree shows (model.js winterWood).
  if (pullRank>=${ca}-.001) {if (uBare<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}pullRank-=${ca};}
  // Bare, as the near model is drawn (materials.js): twigs turned to the eye, thin wood as faint as it is thin.
  if (uBare>0.) vegTurnTwigs(uModel,uView.xyz*200.);
  vegRibbon(uView.xyz*200.);vWire=1.;
  if (uBare>0. && (pullFlags&2)!=0) {vec3 off=pullPosition-pullRoot.xyz;float r=length(off);vec2 w=vegWire(r,uPixel);pullPosition=pullRoot.xyz+off*(w.x/max(r,1e-4));vWire=w.y;}
  vNeedle=vec2(pullNeedles?1.:0.,pullSalt);`:"vWire=1.;"}
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  // The model as it stands where the impostor takes over (glsl.js vegGrown at that distance): the two then share one outline.
  float k=uThin.x*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (vegData.w>127.5 && vegRoot.w>=.9) s*=pow(uThin.x,-uThin.y)${e?`*vegShare(uThin.x,1.,1.)*(uBare>0.?1.:1.+${Rl})`:""};
  // Bare, the same cards are let go as in the near tier (materials.js STAND).
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s*=smoothstep(0.,1.,(${e?ml:Ti}-fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453))/.15);
  ${e?"":"if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s=vegBareGrown(s);"}
  vec3 p=vegRoot.w>.5?mix(vegRoot.xyz,position,s):position;
  vDepth=dot(p-vec3(0.,uView.w,0.),uView.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,P5=e=>`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform sampler2DArray uSurface;uniform float uMode;uniform float uSpan;uniform vec3 uDye;
in vec3 vUvw;in vec3 vN;in vec2 vTone;in float vDepth;in float vWire;
${e?`in vec2 vNeedle;
`+Ps+Li+Ri:""}${gl}vec2 octahedral(vec3 n) {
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
    bool card=vTone.y>.5;
    float hides=card?vegTwigCover(texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5))).a,vegFoot(vUvw.xy)):vWire;
    // Limbs apart from twigs: what is not much thinner than a pixel. Far off they are drawn dark and sharp, the twigs as a haze.
    colour=vec4(hides,card?0.:hides*smoothstep(.3,.8,vWire),0.,hides);
    return;
  }
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  ${e?`// Each of the four samples of a texel is all leaf or none, as often as leaves fill it.
  if (vTone.y>.5) {
    vec2 q=fract((gl_FragCoord.xy+vNeedle.y*97.)*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);
    float dot4=fract((q.x+q.y)*q.x),cover=vegLeafCover(t.a,vUvw.xy,step(.1,vUvw.z-floor(vUvw.z+.5)),vNeedle.x,.5);
    if (cover<mix(.5,dot4,max(vegFine(vUvw.xy,vNeedle.x),.35))) discard;
  }`:""}
  ${e?"if (false":"if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)"}) discard;
  colour=uMode<.5?vec4(sqrt(t.rgb*uDye),1.):vec4(octahedral(normalize(vN)),clamp(.5+.5*vDepth/uSpan,0.,1.),vTone.x);
}`,E5="in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",B5=`
precision highp float;
uniform sampler2D uSource;uniform sampler2D uCover;uniform vec4 uMean;
in vec2 vUv;out vec4 colour;
void main() {
  vec2 px=.5/vec2(textureSize(uSource,0));
  vec4 sum=vec4(0.);float w=0.;vec2 plain=vec2(0.);
  for (int k=0;k<4;k++) {
    vec2 q=vUv+px*vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.);
    float a=texture(uCover,q).a;
    vec4 s=texture(uSource,q);sum+=s*a;w+=a;plain+=s.rg;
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
  if (uMean.a<-.5) colour=vec4(plain*.25,0.,1.);
}`;function I5(e,{room:t,textures:o,grove:a=null}){const s=Hr*St,r=Ut.length*St,n=(d,p)=>{const v=new W2(s/d,r/d,t,{depthBuffer:!1,format:p,generateMipmaps:!0,minFilter:qs,magFilter:it});return v.texture.anisotropy=1,v},i=n(1,ht),f=n(2,ht),l=n(1,q2),c=[i,f,l],h={albedo:i.texture,normal:f.texture,bare:l.texture,targets:c,used:0,room:t,forms:Array.from({length:t},(d,p)=>new xe(1,1,12,p)),gain:Array.from({length:t},()=>new _(1,1,1)),fades:Array.from({length:t},()=>new xe(1,2,1,0)),boughs:Array.from({length:t},()=>new ye(-1,1)),add(d){if(!d.length)return[];if(h.used+d.length>t)throw new Error("impostor atlas is full");const p=h.used;return h.used+=d.length,d.forEach((v,g)=>{h.forms[p+g].set(v.height,v.radius,v.reference,p+g),h.gain[p+g].set(...v.gain??[1,1,1]),h.fades[p+g].set(...v.fade,0),h.boughs[p+g].set(...v.bough??[-1,1])}),U5(e,d,p,{targets:c,textures:o,width:s,height:r},u??=O5(o,a)),d.map((v,g)=>p+g)},dispose(){for(const d of c)d.dispose();u?.dispose(),u=null}};let u=null;return h}function O5(e,t){const o={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uMode:{value:0},uView:{value:new xe},uSpan:{value:1},uThin:{value:new ye(1,0)},uBare:{value:0},uPixel:{value:.05},uDye:{value:new _(1,1,1)},uModel:{value:0},...t?.uniforms},a=p=>new Fr({glslVersion:Rs,vertexShader:D5(p),fragmentShader:P5(p),side:Ke,uniforms:o,blendSrc:wi,blendDst:G2}),s=a(!1),r=t?a(!0):null,n=t?.geometry(t.quadsAt(2)),i=new Fr({glslVersion:Rs,vertexShader:E5,fragmentShader:B5,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new xe}}}),f=new Wo,l=new Ue(new we,s),c=new Ls;l.frustumCulled=!1,f.add(l);const h=new Wo,u=new Ue(new Vo(2,2),i),d=new Ls(-1,1,1,-1,0,1);return u.frustumCulled=!1,h.add(u),{shared:o,plain:s,grown:r,whole:n,copy:i,scene:f,mesh:l,camera:c,flat:h,flatCamera:d,dispose(){s.dispose(),r?.dispose(),n?.dispose(),i.dispose(),u.geometry.dispose()}}}function U5(e,t,o,{targets:[a,s,r],textures:n,width:i,height:f},{shared:l,plain:c,grown:h,whole:u,copy:d,scene:p,mesh:v,camera:g,flat:x,flatCamera:m}){const b=()=>new At(i*2,f*2,{minFilter:it,magFilter:it}),w=b(),y=b();l.uAlbedo.value=n.albedo,l.uSurface.value=n.surface;const M={target:e.getRenderTarget(),clear:e.getClearColor(new st).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping};e.shadowMap.autoUpdate=!1,e.toneMapping=tn,e.autoClear=!1,t.forEach((S,A)=>{const k=o+A,z=S.model!==void 0?h:c;for(const P of[a,s,r])P.texture.generateMipmaps=A===t.length-1;v.geometry=S.model!==void 0?u:S.geometry,v.material=z,l.uModel.value=S.model??0,l.uThin.value.set(S.keep??1,S.grow??0),S.dye?l.uDye.value.fromArray(S.dye).divideScalar(Math.max(...S.dye)):l.uDye.value.setScalar(1);const T=(P,O)=>{l.uMode.value=P,O.scissorTest=!1,O.viewport.set(0,0,i*2,f*2),e.setRenderTarget(O),e.setClearColor(0,0),e.clear(),Ut.forEach((B,L)=>{for(let E=0;E<Hr;E++){const U=E/Hr*Math.PI*2,G=S.radius,D=Math.cos(B)*S.height*.5+Math.sin(B)*G,F=S.height+S.radius*2;g.left=-G,g.right=G,g.top=D,g.bottom=-D,g.near=.1,g.far=F*3,g.updateProjectionMatrix(),g.position.set(Math.cos(U)*Math.cos(B)*F,S.height*.5+Math.sin(B)*F,Math.sin(U)*Math.cos(B)*F),g.lookAt(0,S.height*.5,0),l.uView.value.set(Math.cos(U)*Math.cos(B),Math.sin(B),Math.sin(U)*Math.cos(B),S.height*.5),l.uSpan.value=N5(S),l.uPixel.value=G/St,O.viewport.set(E*St*2,L*St*2,St*2,St*2),O.scissor.set(E*St*2,L*St*2,St*2,St*2),O.scissorTest=!0,e.setRenderTarget(O),z.uniformsNeedUpdate=!0,e.render(p,g)}})};T(0,w),T(1,y);const R=S.mean??[.4,.5,.28],C=(P,O,B,L)=>{d.uniforms.uSource.value=P.texture,d.uniforms.uCover.value=O.texture,d.uniforms.uMean.value.set(...L),d.uniformsNeedUpdate=!0,e.setRenderTarget(B,k),e.render(x,m)};C(w,w,a,[...R,0]),C(y,w,s,[.5,.5,.5,.7]),Object.assign(z,{blending:an,transparent:!0,depthTest:!1,depthWrite:!1}),l.uBare.value=1,T(2,y),Object.assign(z,{blending:H2,transparent:!1,depthTest:!0,depthWrite:!0}),l.uBare.value=0,C(y,y,r,[0,0,0,-1])}),e.setRenderTarget(M.target),e.setClearColor(M.clear,M.alpha),e.autoClear=M.auto,e.shadowMap.autoUpdate=M.shadows,e.toneMapping=M.tone,d.uniforms.uSource.value=d.uniforms.uCover.value=null,w.dispose(),y.dispose()}const io=Hr.toFixed(1),wr=Ut.length.toFixed(1),Pi=(Ut.length-1).toFixed(1),W5=`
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
float vegStep=fract(vegAzimuth/6.2831853)*${io};
float vegRow=0.;
${Ut.slice(1).map((e,t)=>`vegRow+=clamp((vegEl-${Ut[t].toFixed(4)})/${(e-Ut[t]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`,q5=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${io}),min(floor(row+.5),${Pi}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${io},${wr}),floor(vLayer+.5));
}
`,El=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
// (glsl.js vegWithin: the top goes first.)
float vegThinned(float leaf,float up) {return clamp(leaf-4.*leaf*(1.-leaf)*.75*(up-.62),0.,1.);}
float vegRetained(vec2 quad,float code,float leaf) {
  if (leaf>=.999) return 1.;
  leaf=vegThinned(leaf,quad.y);
  // Dead leaves hang on by the spray, all over the crown, not in one great patch.
  float n=vegBlots(quad*1.7,fract(code)+.5)*.4+vegBlots(quad*13.,fract(code))*.6;
  return smoothstep(n-.14,n+.14,leaf*1.28-.14);
}
`,H5=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${io})/${io}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${Pi});
  return ${Ut.map((e,t)=>`r<${t}.5?${e.toFixed(4)}:`).join("")}${Ut.at(-1).toFixed(4)};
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
`;function G5(){const e=new co(new Uint8Array([255,255,255,255]),1,1);return e.needsUpdate=!0,e}const V5=`vw*=vec4(ta.a,tb.a,tc.a,td.a);
float vegLeafCover=vw.x+vw.y+vw.z+vw.w,vegKept=1.;
#ifndef SEASON_LEAN
vegKept=vegRetained(vQuad,vSeason.z,vSeason.x);
#endif
float vegTwigs=vegBare*(1.-vegKept);
float vegAlpha=vegLeafCover*vegKept*vCover;
// The outline is coverage: cut where a texel is larger than a pixel, the share of each pixel it covers where it is smaller, as the
// leaves of the model it was baked from are drawn.
diffuseColor.a=mix(clamp((vegAlpha-.46)/max(fwidth(vegAlpha),.18)+.5,0.,1.),clamp(vegAlpha*1.35-.17,0.,1.),smoothstep(.35,.9,vegTexels));
#if !defined( SEASON_LEAN ) && defined( VEG_FAR )
// The twigs of a bare crown count by the share of the sky they hide.
diffuseColor.a=max(diffuseColor.a,vegTwigs);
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
if (vSeason.z>=1. && (vSeason.y>0. || vSeason.x<.999 || uBloom>0. || uLeaf<1.)) {
  // Leaves turn; bark does not.
  float vegPatch=(vegBlots(vQuad*1.5,fract(vSeason.z))-.5)*(1.-smoothstep(1.8,5.,vegTexels));
  float vegOwn=.5+(vegBlots(vQuad*4.,fract(vSeason.z)*3.)-.5)*1.6*(1.-smoothstep(2.5,7.,vegTexels));
  vec2 vegStage=vegWithin(vSeason.xy,vSeason.z<7.?vegAhead(vQuad.y,vegPatch*2.,vegOwn):0.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTurn(diffuseColor.rgb,vSeason.z,vec2(vSeason.x,vegStage.y),vegPatch,vegOwn,vegAo),vegGreen);
  float vegTwig=VEG_TWIG_PART*vegTwigs/(vegLeafCover*vegKept+vegTwigs+1e-4);
  // The trunk that stood clear below the leaves keeps its bark.
  diffuseColor.rgb=mix(vegMossy(diffuseColor.rgb),diffuseColor.rgb,vegGreen);
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTwigTone(vSeason.z),vegTwig*(1.-(1.-vegGreen)*smoothstep(.5,.95,vegLeafCover)));
  vegAo=vegBareAo(vegAo,vegTwig);
  vegSticks=vegTwig;
  vegLeaf*=1.-vegTwig;
}
#endif
vegThrough=diffuseColor.rgb*vegFilter*(.75*vegLeaf);`,j5=`// What is left when the leaves are down. The cover is the share of the sky that wood and twigs hide, as many frames as see it, no outline.
if (vegBare<=.003) discard;
vec4 vegN=vegNormal/vegBare;
float vegGone=1.-vegRetained(vQuad,vSeason.z,vSeason.x);
// Limbs come from the frame seen most, not from a blend of three: blended, each stands there three times, faint, and the crown is smoke.
vec4 vegOne=vw*vw*vw*vw;vegOne/=max(dot(vegOne,vec4(1.)),1e-6);
float vegLimbs=dot(vw,vec4(ta.w,tb.w,tc.w,td.w)),vegLimb=dot(vegOne,vec4(ta.w,tb.w,tc.w,td.w));
// Small, a limb is spread over texels wider than it: drawn as dark as it is, as far as that can still be a line.
vegLimb=mix(smoothstep(.1,.62,vegLimb),vegLimb,smoothstep(3.,7.,vegTexels))*vegGone;
// The twigs without them. Most stand at the rim, and through the middle the limbs are seen.
float vegRim=length((vQuad-vec2(.5,.52))*vec2(2.,1.9));
float vegTwigs=clamp(1.-(1.-vegBare)/max(1.-vegLimbs,.12),0.,1.)*vegGone*mix(.5,1.,smoothstep(.2,.85,vegRim));
// The atlas knows how many twigs there are, not each: strands rising out of the bole, fixed to the tree, two octaves the one going over into
// the other, gather them into sprays with gaps between.
if (vegTwigs>.02 && vegTexels>.7) {
  float vegLift=vQuad.y+.3,vegOctave=-log2(max(vegTexels*${(1.4/St).toFixed(5)}/vegLift,1e-4)),vegWhole=floor(vegOctave);
  vec2 vegStem=vec2((vQuad.x-.5)/vegLift,vQuad.y*.45)*exp2(vegWhole)/7.;
  float vegGrain=mix(vegBlots(vegStem,fract(vSeason.z)),vegBlots(vegStem*2.,fract(vSeason.z*7.)),vegOctave-vegWhole);
  vegTwigs=1.-pow(max(1.-vegTwigs,1e-3),mix(1.,.3+1.4*vegGrain,.7*smoothstep(.7,1.8,vegTexels)));
}
float vegHides=1.-(1.-vegTwigs)*(1.-vegLimb),vegIsLimb=vegLimb/max(vegHides,.004);
diffuseColor.a=vegHides*vegKeep;
if (diffuseColor.a<=.006) discard;
vegLeaf=0.;
vegAo=vegBareAo(vegN.a,1.);
vegSticks=1.-.3*vegIsLimb;
diffuseColor.rgb=vegTwigTone(vSeason.z)*(1.-.38*vegIsLimb);
// Where there is more than twigs, the bark of the kind.
if (vegLimb>.7) {
  vec2 vegBest=ta.z>max(tb.z,max(tc.z,td.z))?vec2(0.):tb.z>max(tc.z,td.z)?vec2(1.,0.):tc.z>td.z?vec2(0.,1.):vec2(1.),vegAt2=vegBest.y<.5?(vegBest.x<.5?ta.xy:tb.xy):(vegBest.x<.5?tc.xy:td.xy);
  vec4 vegWood=textureGrad(uAtlas,vegCellAt(vegAt2,vFrames.x+vegBest.x,vFrames.z+vegBest.y),vegDx,vegDy);
  vegWood.rgb/=max(vegWood.a,.004);vegWood.rgb*=vegWood.rgb;
  float vegIs=smoothstep(.7,.95,vegLimb)*step(.3,vegWood.a)*(1.-smoothstep(-.004,.02,vegWood.g-vegWood.r));
  diffuseColor.rgb=mix(diffuseColor.rgb,vegMossy(vegColour(vegWood.rgb,vTintSeed.rgb,0.,vegAo,0.))*.66,vegIs);
  vegSticks=min(vegSticks,1.-.5*vegIs);
}
vegThrough=vec3(0.);`;function Mn({atlas:e,uniforms:t,range:o,far:a=!1,twigs:s=!1}){const r=new ct({side:Ke,color:16777215,...s?{transparent:!0,forceSinglePass:!0,depthWrite:!1}:zl}),n=e.forms.length;r.name=s?"vegetation-twigs-far":"vegetation-impostor";const i={uAtlas:{value:e.albedo},uAtlasNormal:{value:e.normal},uAtlasBare:{value:e.bare},uRange:{value:o},uForm:{value:e.forms},uGain:{value:e.gain},uIn:{value:e.fades}};return a&&Object.assign(i,{uShown:{value:G5()},uShownAt:{value:new ye},uShownSpan:{value:1}}),r.userData.uniforms=i,r.onBeforeCompile=f=>{Object.assign(f.uniforms,t,i),f.vertexShader=Rt(f.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Xa}
attribute float iForm;
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uHorizon;
uniform vec2 uFarLimit;
uniform vec3 uSun;
${a?`uniform sampler2D uShown;
uniform vec2 uShownAt;
uniform float uShownSpan;`:""}
uniform vec4 uForm[${n}];
uniform vec4 uIn[${n}];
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
${ga}
${H5}
${rc}`,"#include <fog_vertex>":`#include <fog_vertex>
${sc}`,"#include <beginnormal_vertex>":"vec3 objectNormal=vec3(0.,1.,0.);","#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
float vegAway=distance(uEye.xz,iPlace.xz);
vec4 vegIn=uIn[int(iForm+.5)];
${a?`float vegHere=smoothstep(uHorizon.x,uHorizon.y,vegAway);
if (vegHere<1.) {
  // A tile that is late has no trees of its own yet.
  vec2 vegTile=(iPlace.xz-uShownAt)/uShownSpan;
  if (all(greaterThan(vegTile,vec2(0.))) && all(lessThan(vegTile,vec2(1.))) && textureLod(uShown,vegTile,0.).r<.5) vegHere=1.;
}
vFade=vec3(vegHere,1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);`:`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(${s?"uRange.x,uRange.y":"vegIn.x,vegIn.y"},vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
// All four corners agree. Skip the four parallax projections entirely
// for trees hidden by the full model or on the wrong side of the ring.
if (vFade.x<=0. || vFade.y<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
vSeason=vec3(vegSeason(iTint.w,${Gs}.0*vegForm.x*iScale.y/vegForm.z),iTint.w);
${a?"":`if (vSeason.x${s?">=.999":"<=0."}) {gl_Position=vec4(2.,2.,2.,1.);return;}
`}vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
// A stand can straddle the frustum. Test the card's circumsphere
// against the four side planes before calculating the atlas rays.
vec4 vegCentre=projectionMatrix*(viewMatrix*vec4(vegMid,1.));
float vegRadius=length(vec2(vegForm.x*.5*iScale.y,1.5*vegForm.y*max(iScale.x,iScale.z)));
vec2 vegPad=vec2(abs(projectionMatrix[0][0])+1.,abs(projectionMatrix[1][1])+1.)*vegRadius;
if (any(greaterThan(abs(vegCentre.xy),vegCentre.ww+vegPad))) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegTo=uEye-vegMid;
// The viewer as the tree's own frame sees it.
float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853,vegC=cos(vegYaw),vegS=sin(vegYaw);
vec3 vegOwn=vec3(vegC*vegTo.x-vegS*vegTo.z,vegTo.y,vegS*vegTo.x+vegC*vegTo.z)/max(iScale.xyz,vec3(.01));
vec3 vegRay=normalize(vegOwn);
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegRay.y,length(vegRay.xz)),0.,1.45);
float vegWide=vegForm.y*max(iScale.x,iScale.z)*1.04;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${io};
float vegRow=0.;
${Ut.slice(1).map((l,c)=>`vegRow+=clamp((vegEl-${Ut[c].toFixed(4)})/${(l-Ut[c]).toFixed(4)},0.,1.);`).join(`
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
vPrune=vec3(transformed.y-iPlace.y,${a?"0.":"iScale.w*step(vegEl,.8)"},max(.35,vegForm.x*iScale.y*.03)/vegWide);`,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(vegWide+.35);
#endif`}),f.fragmentShader=Rt(f.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasNormal;
uniform sampler2DArray uAtlasBare;
uniform vec3 uGain[${n}];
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
${Ml}${El}${Sl}${ga}${yl}${wl}
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${io}),min(floor(row+.5),${Pi}));
  return vec3((cell+clamp(uv,.004,.996))/vec2(${io},${wr}),floor(vLayer+.5));
}
vec4 vegNormal;
float vegBare;
// One frame: its depth where the ray crosses its middle, then its colour where the ray meets that depth. Off the frame it is empty.
vec4 vegRead(vec4 f,float az,float row,vec2 dx,vec2 dy,float w) {
  if (w<=0.) return vec4(0.);
  vec4 n=textureGrad(uAtlasNormal,vegCellAt(f.xy,az,row),dx,dy);
  vec2 uv=f.xy+f.zw*(n.z*2.-1.);
#ifdef VEG_TWIGS
  // Where the ray crosses the middle: the depth is that of the leaves, and would tear every limb to shreds.
  vec2 b=textureGrad(uAtlasBare,vegCellAt(f.xy,az,row),dx,dy).rg*step(0.,f.x)*step(f.x,1.)*step(0.,f.y)*step(f.y,1.);
  vegBare+=w*b.x;vegNormal+=n*w*b.x;
  return vec4(f.xy,w*b.x,b.y);
#else
  vec4 c=textureGrad(uAtlas,vegCellAt(uv,az,row),dx,dy);
  c.rgb/=max(c.a,.004);
  c.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vegNormal+=n*w*c.a;
  // The tree bare, where the season has taken leaves.
  #if !defined( SEASON_LEAN ) && defined( VEG_FAR )
  if (vSeason.x<.999) vegBare+=w*textureGrad(uAtlasBare,vegCellAt(uv,az,row),dx,dy).r*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  #endif
  return c;
#endif
}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${kl}`,"#include <fog_pars_fragment>":nc,"#include <map_fragment>":`
vec2 vegDx=dFdx(vA.xy),vegDy=dFdy(vA.xy);
float vegTexels=sqrt(dot(vegDx,vegDx)+dot(vegDy,vegDy))*${St.toFixed(1)};
vegDx/=vec2(${io},${wr});
vegDy/=vec2(${io},${wr});
// Over a walk the low leaves are pruned (glsl.js); the trunk stands. With the fade, known before any texel is read: what neither keeps costs nothing more.
float vegKeep=1.;
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) vegKeep=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vTintSeed.w)-.5)*.8);
#ifdef VEG_TWIGS
vegKeep*=vFade.x*vFade.y;
if (vegKeep<=.01) discard;
#else
if (vFade.x<1. || vFade.y<1.) vegKeep*=vegMelt(vFade.xy,vegBlots(vQuad,vTintSeed.w));
if (vegKeep<=.12) discard;
#endif
#if defined( VEG_EARLY ) || defined( VEG_TWIGS )
#define VEG_COVER ${s?"uAtlasBare":"uAtlas"}
// (lod.setImpostorEarly) Where the nearest frame is empty even at its mip-4 cover (16 texels square), the pixel is left before the eight
// reads below: two thirds of impostor fragments are discarded, most of them in such gaps.
{
  bool vegR=vFrames.y>=.5,vegU=vFrames.w>=.5;
  vec4 vegF=vegR?(vegU?vD:vB):(vegU?vC:vA);
  if (textureLod(VEG_COVER,vegCellAt(vegF.xy,vFrames.x+(vegR?1.:0.),vFrames.z+(vegU?1.:0.)),4.)${s?".r<.004":".a<.02"}) discard;
}
#endif
vec4 vw=vec4((1.-vFrames.y)*(1.-vFrames.w),vFrames.y*(1.-vFrames.w),(1.-vFrames.y)*vFrames.w,vFrames.y*vFrames.w);
// The faintest of the four frames is let go: three at most, and the weights still change smoothly. A tree whose frame is under
// about 32 pixels lets the third go too (two frames, four reads), from about 50 pixels gradually: no switch, nothing to see.
float vegSmall=smoothstep(2.6,4.,vegTexels);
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
${s?j5:V5}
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
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},r.customProgramCacheKey=()=>`vegetation-impostor-28-${n}-${a}-${s}`,r.defines={...r.defines,VEG_GROWN:"",...a?{VEG_FAR:""}:{},...s?{VEG_TWIGS:""}:{},VEG_TWIG_PART:a?"1.":"0."},ll(r,"leaf")}const K5=`
bool vegBoughs(sampler2DArray boughs,vec2 metres,mat2 across,float cover,float cut,float fine) {
  if (cover<.02 || cover>.9) return cover>.9;
  float cell=max(vBough.y,length(across[0])*fine),salt=fract(vBough.z*61.),fill=max(textureLod(boughs,vec3(.5,.5,vBough.x),12.).a,.04);
  // The share of the places taken; when all are, the branches grow together.
  float share=(1.-pow(1.-cover,.3333))/fill,edge=cut*(1.-.9*clamp((share-1.)*.7,0.,1.));
  for (int k=0;k<3;k++) {
    float a=float(k)*2.1+salt*6.2832,s=sin(a),c=cos(a);
    mat2 to=mat2(c,s,-s,c)/cell;
    vec2 p=to*metres+vec2(float(k)*.37+salt*5.,float(k)*.71),i=floor(p),f=p-i;
    float h=vegBlot(i+float(k)*7.+floor(salt*31.));
    if (h>=share) continue;
    float turn=fract(h*57.3);
    if (turn>.5) f.x=1.-f.x;
    if (fract(turn*2.)>.5) f=1.-f.yx;
    if (textureGrad(boughs,vec3(f,vBough.x),to*across[0],to*across[1]).a>edge) return true;
  }
  return false;
}
`;function Q5({atlas:e,uniforms:t,textures:o}){const a=new bi({side:Ke}),s=e.forms.length;return a.name="vegetation-impostor-shadow",a.onBeforeCompile=r=>{Object.assign(r.uniforms,t,{uAtlas:{value:e.albedo},uAtlasBare:{value:e.bare},uForm:{value:e.forms},uBough:{value:e.boughs},uLeaves:{value:o.albedo},uTwigs:{value:o.surface}}),r.vertexShader=Rt(r.vertexShader,{"#include <common>":`#include <common>
${Xa}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${s}];
uniform vec2 uBough[${s}];
varying vec3 vBough;
varying vec2 vMetres;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${ga}`,"#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
vLeafOn=vec2(vegSeason(iTint.w,${Gs}.0*vegForm.x*iScale.y/vegForm.z).x,iTint.w);
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${W5}
vBough=vec3(uBough[int(iForm+.5)],iTint.w);
vMetres=(uv*2.-1.)*vec2(vegWide,vegHigh);
// The nearest azimuth is constant across the entire card.
vFrames.x=floor(vFrames.x+vFrames.y+.5);
vPrune=vec3(transformed.y-iPlace.y,iScale.w*step(vegEl,.8),max(.35,vegForm.x*iScale.y*.03)/vegWide);`}),r.fragmentShader=Rt(r.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
uniform sampler2DArray uLeaves;
uniform sampler2DArray uTwigs;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
varying vec3 vBough;
varying vec2 vMetres;
${El}
${K5}
${q5}`,"#include <map_fragment>":`
float vegAz=vFrames.x;
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
float vegCast=mix(texture(uAtlas,vegP).a,texture(uAtlas,vegQ).a,vFrames.w);
float vegWood=0.,vegLimb=0.;
mat2 vegAcross=mat2(dFdx(vMetres),dFdy(vMetres));
// A bare tree throws the thin shadow of its wood.
#ifndef SEASON_LEAN
if (vLeafOn.x<.999) {
  float retained=vegRetained(vQuad,vLeafOn.y,vLeafOn.x);
  // Red all the wood hides, green what the limbs do (atlas.js).
  vec2 bare=mix(texture(uAtlasBare,vegP).rg,texture(uAtlasBare,vegQ).rg,vFrames.w)*(1.-retained);
  // A twig is thinner than the sun is wide: over some metres its shadow washes out to a faint grey. A part of what the twigs hide is cast; the
  // limbs and the bole are, line by line.
  vegLimb=bare.g;vegWood=max(0.,bare.r-bare.g)*.6;vegCast*=retained;
}
#endif
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) {float cut=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vLeafOn.y)-.5)*.8);vegCast*=cut;vegWood*=cut;vegLimb*=cut;}
if (vBough.x<0.) {if (max(vegCast,vegWood+vegLimb)<.4) discard;}
else if (vegLimb<.3 && !vegBoughs(uLeaves,vMetres,vegAcross,vegCast,.5,24.) && !vegBoughs(uTwigs,vMetres,vegAcross,vegWood,.3,60.)) discard;`})},a.customProgramCacheKey=()=>`vegetation-impostor-shadow-8-${s}`,ll(a,"leaf")}const Y5={fanpalm:{bark:"barkPalm",trunk:.17,foot:1.15,lean:.25,fronds:46,rise:[1.45,-.75],long:1,stalk:.95,blade:1.25,dead:.07,seed:181},skyduster:{bark:"barkPalm",trunk:.15,foot:2.1,lean:.35,fronds:38,rise:[1.45,-.55],long:.85,stalk:.75,blade:1.15,dead:0,skirt:1.9,seed:187},featherpalm:{bark:"solid",grey:.62,trunk:.15,foot:1.35,lean:.2,fronds:24,rise:[1.4,-.45],long:4.1,droop:1.75,wide:.5,hang:1.05,seed:173},royalpalm:{bark:"solid",grey:.84,trunk:.24,foot:1.3,lean:.1,bulge:.22,shaft:1.9,fronds:22,rise:[1.4,-.6],long:4.2,droop:1.35,wide:.56,hang:.85,seed:191},coconutpalm:{bark:"solid",grey:.66,trunk:.13,foot:1.9,lean:1.5,curve:1,fronds:30,rise:[1.35,-.8],long:5,droop:1.2,wide:.52,hang:.7,seed:193},datepalm:{bark:"barkPalm",trunk:.27,foot:1.1,lean:.1,fronds:56,rise:[1.45,-.6],long:3.9,droop:.75,wide:.36,hang:.3,seed:197}},Bl=(e,t)=>t-(e.long+(e.stalk??0))*(e.stalk?.86:e.droop>1.5?.5:.62);function Il(e,t,o,a){const s=zt(t.seed+5),r=s()*6.28,n=t.curve?9:7,i=[],f=[],l=a-(t.shaft??0);for(let d=0;d<=n;d++){const p=d/n,v=t.lean*(t.curve?Math.sin(p*Math.PI*.62)/Math.sin(Math.PI*.62):p*p),g=1+(t.foot-1)*Math.max(0,1-p/.16)**2;i.push([Math.cos(r)*v,p?l*p:-.3,Math.sin(r)*v]),f.push(t.trunk*g*(1-.2*p+(t.bulge??0)*Math.sin(Math.PI*Math.min(1,p*1.15))))}e.tube(i,f,9,Be[t.bark],{tile:1.2,flex:d=>d*d*.2,ao:d=>(t.grey??1)*(d>.93&&!t.shaft?.6:1)});const c=i.at(-1);if(!t.shaft)return c;const h=f.at(-1),u=[[0,h*1.02],[.12,h*1.16],[.7,h*.95],[1,h*.62]].map(([d,p])=>[d,p].concat(Array.from({length:10},(v,g)=>{const x=g/9*Math.PI*2,m=[Math.cos(x),.05,Math.sin(x)];return e.vertex([c[0]+m[0]*p,c[1]+t.shaft*d,c[2]+m[2]*p],m,.5,.62-.3*d,Be.blade,.95,.2,1,[c[0],c[1]+t.shaft*d,c[2]],.75)})));for(let d=1;d<u.length;d++)for(let p=2;p<11;p++)e.quadIndex(u[d-1][p],u[d][p],u[d][p+1],u[d-1][p+1]);return[c[0],c[1]+t.shaft,c[2]]}function Z5(e,t,o){const a=new wa,s=zt(e.seed),r=Il(a,e,t,Bl(e,t)),n=e.fronds,i=n>40?4:7;for(let f=0;f<n;f++){const l=(f+.5)/n,c=f*2.39996+(s()-.5)*.3,h=e.rise[0]+(e.rise[1]-e.rise[0])*l**.85,u=e.long*(.9+.2*s())*(1-.12*(1-l)),d=[Math.cos(c),0,Math.sin(c)],p=[-d[2],0,d[0]],v=(s()-.5)*.5,g=re(r,d,e.trunk*.5),x=[g],m=e.droop*(.75+.5*s())*(.55+.45*Math.cos(h*.8));for(let w=1;w<=i;w++){const y=(w-.5)/i,M=Math.max(-1.45,h-m*y**1.35);x.push(re(re(x[w-1],d,Math.cos(M)*u/i),[0,1,0],Math.sin(M)*u/i))}const b=w=>({normal:ve([(w[0]-r[0])/o,.7,(w[2]-r[2])/o]),ao:(.48+.52*Si(.05,.5,Math.hypot(w[0]-r[0],w[1]-r[1],w[2]-r[2])/o))*(1-.2*l)});for(const w of[-1,1]){const y=x.map((M,S)=>{const A=S/i,k=e.hang*(.55+.45*A)+w*v,z=e.wide*(.55+.45*Math.sin(Math.PI*Math.min(1,.25+A*.6))),T=re(re(M,p,w*z*Math.cos(k)),[0,1,0],-z*Math.sin(k)),R=b(M),C=b(T);return[a.vertex(M,R.normal,.5,1-A*.97,Be.frond,R.ao,.25+.6*A,1,g,1),a.vertex(T,ve(re(C.normal,p,w*.35)),w<0?.03:.97,1-A*.97,Be.frond,C.ao,.3+.6*A,1,g,1)]});for(let M=0;M<i;M++)a.quadIndex(y[M][0],y[M][1],y[M+1][1],y[M+1][0])}}return a.arrays()}function X5(e,t){const o=new wa,a=zt(e.seed),s=Il(o,e,t,Bl(e,t)),r=e.fronds,n=e.stalk+e.long,i=e.skirt?14:0,f=9,l=(c,h)=>u=>{const d=[u[0]-s[0],u[1]-s[1],u[2]-s[2]],p=Math.hypot(...d);return{normal:ve([d[0]/n,d[1]/n*.6+.5,d[2]/n]),ao:c?.4:(.4+.6*Si(.2,.9,p/n))*(1-.2*h)}};o.tube([s,re(s,[0,1,0],.3),re(s,[0,1,0],.75)],[e.trunk*1.05,e.trunk*.95,e.trunk*.3],7,Be.barkPalm,{tile:1.2,flex:()=>.2,ao:()=>.55});for(let c=-f;c<r;c++){const h=c<0,u=h?(c+f+.5)/f*.75:(c+.5)/r,d=c*2.39996,p=e.rise[0]+(e.rise[1]-e.rise[0])*u**.8,v=n*(h?.62:1)*(.88+.24*a()),g=ve([Math.cos(d)*Math.cos(p),Math.sin(p),Math.sin(d)*Math.cos(p)]),x=ve(re(ve(Fs(g,[0,1,.01])),[0,(a()-.5)*1.1,0]));o.card(s,g,x,v,e.blade*1.25,Be.fan,l(u>1-e.dead,u),{segments:3,bend:.16+.26*u,flex:.3+.3*a(),strip:!0})}for(let c=0;c<i;c++){const h=c*2.39996,u=[Math.cos(h),0,Math.sin(h)],d=.1+.9*(c/i);o.card(re(re(s,u,e.trunk*.9),[0,1,0],-d*e.skirt*.45),ve([u[0]*.34,-1,u[2]*.34]),[-u[2],0,u[0]],e.skirt*.72,e.blade*.95,Be.fan,l(!0,1),{segments:1,flex:.1,strip:!0,leaf:.35})}return o.arrays()}function b0(e,t,o,a){const s=new wa;s.tube([[0,-.16,0],[.07,e*.32,0],[0,e*.63,.08]],[.22,.16,.11],o,Be.barkRough);for(let r=0;r<6;r++){const n=r*2.4,i=Math.cos(n)*t,f=Math.sin(n)*t,l=e*(.31+.054*r),c=r===5?.12:.48+.1*(r%3),h=[i*c,l+.99+.18*(r%2),f*c];s.at=0,s.tube([[0,l,0],[h[0]*.82,l+.38,h[2]*.82],h],[.14,.117,.09],o,Be.barkRough);for(let u=0;u<a;u++){s.at=tl(u,.38);const d=(u+.5)/a,p=u*2.4+n,v=ve([Math.cos(p),2.7*d-.67,Math.sin(p)]);s.card(h,v,[-Math.sin(p),0,Math.cos(p)],.6,o===4?.24:.13,Be.blade,()=>({normal:v,ao:.48+.48*d}),{flex:.08,leaf:.65})}}return s.arrays()}function J5(e,t){const{H:o,seed:a}=e,s=new wa,r=zt(a),n=[6,10,16][t],i=[3,5,8][t],f=e.fill[t]??1,l=(c,h)=>s.tube(c,c.map((u,d)=>h*f*(d===0?.8:d===c.length-1?.5:1)),n,Be.solid,{tile:1.4,flute:.07,cap:!0,leaf:1,ao:u=>.75+.25*u});l(Array.from({length:i+1},(c,h)=>[0,h?o*h/i:-.2,0]),.26);for(let c=0;c<3;c++){const h=c*2.2+r(),u=o*(.3+.13*c),d=.62+.1*r(),p=[Math.cos(h),0,Math.sin(h)],v=o*(.22+.14*r()),g=[[p[0]*.1,u,p[2]*.1],[p[0]*d*.8,u+.12,p[2]*d*.8],[p[0]*d,u+.55,p[2]*d],[p[0]*d,u+.55+v*.6,p[2]*d],[p[0]*d,u+.55+v,p[2]*d]];l(g,.18)}return s.arrays()}function _5({H:e,R:t,seed:o}){const a=new wa,s=zt(o),r=Be.barkRough,n=e*.16,i=f=>[(f*2-1)*t,e*(.1+.17*f),t*.12*Math.sin(f*2.6)];a.at=.02,a.tube([0,.3,.65,1].map(i),[n,n*.92,n*.66,n*.3],6,r,{tile:1,cap:!0,ao:f=>.62+.2*f});for(let f=0;f<5;f++){const l=.35+.13*f,c=i(l),h=f%2?1:-1,u=t*(.3-.03*f)*(.8+.4*s()),d=[c[0]+u*.55,c[1]+u*(.15+.55*s()),c[2]+h*u*.8];a.at=.2+.1*f,a.tube([c,Wc(re(c,[0,u*.12,0]),d,.5),d],[n*.42,n*.28,n*.08],3,r,{tile:.8,ao:()=>.75})}return a.arrays()}function w0({r:e,h:t,seed:o,blades:a,width:s,up:r=.2,stem:n=0}){const i=new wa,f=zt(o);n&&i.tube([[0,-.1,0],[0,n,0]],[.12,.1],6,Be.barkPalm,{tile:.5});for(let l=0;l<a;l++){i.at=tl(l,.41)*.8;const c=(l+.5)/a,h=l*2.39996,u=r+1.2*(1-c),d=ve([Math.cos(h)*Math.cos(u),Math.sin(u),Math.sin(h)*Math.cos(u)]),p=v=>({normal:ve([v[0]/e*.7,.8,v[2]/e*.7]),ao:.5+.5*Si(.05,.7,Math.hypot(v[0],v[1]-n,v[2])/e)});i.card([0,n+.02,0],d,[-Math.sin(h),0,Math.cos(h)],Math.max(e,t)*(.85+.25*f()),s,Be.blade,p,{segments:2,bend:-.1+.22*c,flex:.1,leaf:.4})}return i.arrays()}function Sa({r:e,h:t,seed:o,rough:a=.2,ribs:s=0,leaf:r=0},n,i){const f=new wa,l=zt(o),c=Array.from({length:5},()=>l()*6.28),h=[];for(let u=0;u<=n;u++){const d=[],p=u/n*Math.PI*.62;for(let v=0;v<=i;v++){const g=v/i*Math.PI*2,x=1+a*(.5*Math.sin(g*2+c[0]+p*2)+.3*Math.sin(g*3+c[1]-p*3)+.2*Math.sin(g*5+c[2]+p*5))+(s?.09*Math.cos(g*s):0),m=[Math.cos(g)*Math.sin(p),Math.cos(p),Math.sin(g)*Math.sin(p)];d.push(f.vertex([m[0]*e*x,m[1]*t*x,m[2]*e*x],ve([m[0]/e,m[1]/t,m[2]/e]),v/i*2,u/n,r?Be.solid:Be.barkSmooth,.6+.4*Uc(m[1]+.4,0,1),0,r,[0,t*.2,0],.75))}h.push(d)}for(let u=0;u<n;u++)for(let d=0;d<i;d++)f.quadIndex(h[u][d],h[u][d+1],h[u+1][d+1],h[u+1][d]);return f.arrays()}const kn=e=>({near:e}),Ys=(e,t)=>({near:e,far:t}),$5={...Object.fromEntries(Object.entries(qc()).map(([e,t])=>[e,t.build])),...Object.fromEntries(Object.entries(Y5).map(([e,t])=>[e,(o,a)=>({near:t.stalk?X5(t,o):Z5(t,o,a)})])),joshua:(e,t)=>Ys(b0(e,t,8,28),b0(e,t,4,10)),saguaro(e,t){return{near:J5({H:e,seed:191,fill:[]},2)}},deadfall:(e,t)=>kn(_5({H:e,R:t,seed:37})),agave:(e,t)=>kn(w0({r:t,h:e,seed:23,blades:30,width:.2})),yucca:(e,t)=>kn(w0({r:t,h:t,seed:25,blades:44,width:.07,up:-.3,stem:e*.5})),barrel:(e,t)=>Ys(Sa({r:t,h:e*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),Sa({r:t*yn("barrel","far"),h:e*.9,seed:27,rough:.03,leaf:1},4,9)),mulch:(e,t)=>Ys(Sa({r:t,h:e,seed:31,rough:.2,leaf:1},4,14),Sa({r:t*yn("mulch","far"),h:e,seed:31,rough:.2,leaf:1},3,9)),rock:(e,t)=>Ys(Sa({r:t,h:e*.8,seed:29,rough:.42},6,12),Sa({r:t*yn("rock","far"),h:e*.8,seed:29,rough:.42},3,7))},y0={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05]};function eh(e){return br[e]?{near:Ji(rl(e))}:Ns[e]?{near:Ji(sl(e))}:$5[e](...Eo[e])}const th={high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]},bush:{full:13,cuts:[21,36,66],out:[180,245]}},balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]},bush:{full:10,cuts:[17,30,52],out:[140,195]}},low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]},bush:{full:8,cuts:[14,26],out:[95,135]}}},M0={tree:Gs,shrub:2},oh={tree:1.4,shrub:1.6,bush:1.5},ah={tree:.05,shrub:.16,bush:.1},k0=(e,t)=>({full:t.full,thin:oh[e],least:ah[e]}),Zs=(e,{full:t,thin:o,least:a})=>Math.min(1,Math.max(a,(t/Math.max(e,t))**o));function S0(e){const t=new we,o=e.position.length/3,a=new Int8Array(o*4);for(let s=0;s<o;s++)a.set(e.normal.subarray(s*3,s*3+3),s*4);return t.setAttribute("position",new pe(e.position,3)),t.setAttribute("normal",new pe(a,4,!0)),t.setAttribute("uv",new pe(e.uv,2)),t.setAttribute("vegRoot",new pe(e.root,4)),t.setAttribute("vegData",new pe(e.data,4,!1)),t.setAttribute("vegRank",new pe(e.rank??new Float32Array(o),1)),t.setIndex(new pe(e.index,1)),t}function sh(e,t){const o=new we;for(const a of Object.keys(e.attributes))o.setAttribute(a,e.getAttribute(a));return o.setIndex(new pe(e.index.array.subarray(0,t*3),1)),o}function rh(e,t){let o=0,a=e.length;for(;o<a;){const s=o+a>>1;e[s]<t?o=s+1:a=s}return o}function nh(e){let t=0,o=0;for(let a=0;a<e.position.length;a+=3)t=Math.max(t,Math.hypot(e.position[a],e.position[a+2])),o=Math.max(o,e.position[a+1]);return{r:t,h:o}}async function ih({renderer:e,uniforms:t=R5(),base:o="assets/vegetation/",textureSize:a=512,quality:s="balanced",tiers:r=th[s]}={}){const n=performance.now(),[{trees:i,bushes:f},l]=await Promise.all([z5({quality:s}),w5({renderer:e,size:a,base:o})]),c=performance.now(),h={},u={triangles:{}},d=r.tree,p=k0("tree",d),v=Zs((d.impostor[0]+d.out[1])/2,p),g=M0.tree,x={},m=(L,E,U,G,D=L)=>{const F=r[L],W=k0(D,F),V=[0,...F.cuts,F.out[1]];for(let I=1;I<V.length;I++){const Y=I===V.length-1,H=new xe(V[I-1],V[I-1],V[I],V[I]),Q=E(Zs(V[I-1],W));G(I===1?"near":`d${V[I-1]}`,H,U(Q,I===1),Q,W,new xe(0,0,Y?F.out[0]:0,Y?F.out[1]:0))}},b=(L,E,U,G)=>{const D=[];return m(E,F=>L.quadsAt(F,G),F=>L.geometry(F),(F,W,V,I,Y,H)=>{const Q=new xe(Y.full,Y.thin,0,Y.least),Z=new ye(L.reference,L.reference);D.push({name:F,range:W,geometry:V,triangles:I*2,material:Wa({textures:l,uniforms:t,size:Z,range:H,detail:Q,prepass:!0,grove:L}),prepass:x0({textures:l,uniforms:t,size:Z,range:H,detail:Q,grove:L}),twigs:{geometry:L.geometry(L.quadsAt(Math.min(1,Zs(W.x,Y)*Fi),G,"twigs")),material:Wa({textures:l,uniforms:t,size:Z,range:H,detail:Q,grove:L,twigs:!0})},bark:{geometry:L.geometry(L.quadsAt(Zs(W.x,Y),G,"bark")),material:Wa({textures:l,uniforms:t,size:Z,range:H,detail:Q,grove:L,bark:!0})}})},U),D},w=b(i,"tree","tree",null),y=L=>pn.has(L),M=L=>!pn.has(L),S=F5({textures:l,uniforms:t,grove:f}),[A,k]=[y,M].map(L=>({tiers:b(f,"bush","bush",L),shadow:{geometry:f.geometry(f.quadsAt(Pl/1.28,L)),depth:S}}));for(const L of[...xr,...Hc]){const E=xr.includes(L)?"tree":"shrub",[U,G]=Eo[L];if(br[L]){h[L]={name:L,group:E,height:U,radius:G,reference:g,tiers:w,tint:null,shadow:null,models:i.of[L],grove:i},u.triangles[L]=Object.fromEntries(w.map(Z=>[Z.name,Z.triangles]));continue}if(Ns[L]){const Z=pn.has(L)?A:k;h[L]={name:L,group:E,height:U,radius:G,reference:f.reference,tiers:Z.tiers,tint:(Ns[L].tint??[1,1,1]).map(ne=>ne*1.2),shadow:Z.shadow,models:f.of[L],grove:f},u.triangles[L]=Object.fromEntries(Z.tiers.map(ne=>[ne.name,ne.triangles]));continue}const D=eh(L),F=r[E],W=Object.hasOwn(Gc,L.replace(/End$/,"")),V=new ye(U,W?U:M0[E]),I=[],Y=E==="tree",H=E==="tree"?G:0,Q=(Z,ne,ge,Qe,$=new xe,{wind:Me=!0,field:Lt=!1,fade:Ct=ne}={})=>I.push({name:Z,range:ne,geometry:ge,triangles:Qe,material:Wa({textures:l,uniforms:t,size:V,range:Ct,detail:$,wind:Me,prepass:Y,field:Lt,gain:Wr(L,"far"),spread:H}),prepass:Y?x0({textures:l,uniforms:t,size:V,range:Ct,detail:$,wind:Me}):null});if(D.far)for(const Z of["near","far"]){const ne=new xe(...F[Z]);W&&s==="balanced"&&(Z==="near"?ne.set(0,0,8,16):ne.set(8,16,74,145)),L.startsWith("vineyard")&&Z==="far"&&(ne.z=320,ne.w=420),Q(Z,ne,S0(D[Z]),D[Z].triangles,new xe(0,0,0,Z==="far"?1:0),{wind:Z==="near",field:W&&Z==="far"})}else{const Z=S0(D.near),{ranks:ne}=D.near;m(E,ge=>Math.min(ne.length,rh(ne,ge*1.28+1e-4)),(ge,Qe)=>Qe?Z:sh(Z,ge),(ge,Qe,$,Me,Lt,Ct)=>Q(ge,Qe,$,Me,new xe(Lt.full,Lt.thin,ri(L),Lt.least),{fade:Ct}))}if(u.triangles[L]=Object.fromEntries(I.map(Z=>[Z.name,Z.triangles])),h[L]={name:L,group:E,height:U,radius:G,reference:V.y,tiers:I,tint:y0[L]??null,shadow:E==="shrub"&&!W?{geometry:I[Math.min(1,I.length-1)].geometry,depth:C5({textures:l,uniforms:t})}:null},E==="tree"){const{r:Z,h:ne}=nh(D.near);x[L]={height:ne,radius:Z*1.04+.25,geometry:I[0].geometry,keep:v,dye:y0[L]}}}const z=performance.now(),T=I5(e,{room:xr.length-Yc.length+il(s).length,textures:l,grove:i}),R=L=>[...d.impostor,S5(L)],C=(L,{height:E,radius:U,...G})=>({name:L,height:E,radius:U,reference:g*E/Eo[L][0],gain:Wr(L,"impostor"),fade:R(L),grow:ri(L),...G}),P=Object.keys(x),O=Object.fromEntries(T.add(P.map(L=>C(L,x[L]))).map((L,E)=>[P[E],L])),B={atlas:T,index:O,range:new ye(...d.impostor),bake:L=>T.add(L.map(E=>{const{form:U,h:G,r:D}=i.models[E];return C(U,{height:G,radius:D*1.02+.2,model:E,keep:1,bough:[Be["bough_"+br[U].leaf],br[U].spray*2]})})),material:Mn({atlas:T,uniforms:t,range:new xe}),twigMaterial:Mn({atlas:T,uniforms:t,range:new xe(...d.out,0,0),twigs:!0}),farMaterial:Mn({atlas:T,uniforms:t,range:new xe,far:!0}),shadow:Q5({atlas:T,uniforms:t,textures:l})};return u.ms={paint:c-n,geometry:z-c,bake:performance.now()-z},{forms:h,grove:i,bushes:f,impostor:B,uniforms:t,textures:l,stats:u,renderer:e,dispose(){l.albedo.dispose(),l.surface.dispose(),T.dispose(),i.dispose(),f.dispose(),B.material.dispose(),B.twigMaterial.dispose(),B.farMaterial.dispose(),B.shadow.dispose();for(const L of Object.values(h)){L.shadow?.depth.dispose();for(const E of L.tiers){E.geometry.dispose(),E.material.dispose(),E.prepass?.dispose();for(const U of[E.twigs,E.bark])U?.geometry.dispose(),U?.material.dispose()}}}}}const lh=e=>111132.92-559.82*Math.cos(2*e)+1.175*Math.cos(4*e),ch=e=>111412.84*Math.cos(e)-93.5*Math.cos(3*e),Sn=new WeakMap;function fh(e){if(!e?.mPerDegLon)return{sx:1,sz:1,ox:0,oz:0};if(Sn.has(e))return Sn.get(e);const t=(e.band??Math.floor(e.centerLat)+.5)*Math.PI/180,o=ch(t),a=lh(t),s={sx:o/e.mPerDegLon,sz:a/e.mPerDegLat,ox:e.centerLon*o,oz:-e.centerLat*a};return Sn.set(e,s),s}function hh(e,t=8192){const o=fh(e),a=s=>s-Math.floor(s/t)*t;return[o.sx,o.sz,a(o.ox),a(o.oz)]}const Ko={value:new xe(1,1,0,0)},pp=e=>Ko.value.set(...hh(e)),dh=`uniform vec4 uAnchor;
`,He=256;function uh(){const e=[];let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let d=0;d<88;d++){const p=1.6+20*o()**1.7,v=(o()-.5)*2.5,g=Math.round(Math.cos(v)*p),x=Math.round(Math.sin(v)*p),m=Math.hypot(g,x);m&&e.push({kx:g,kz:x,amp:m**-1.45,slope:m*m/(m*m+18),phase:o()*6.283})}const a=new Float32Array(He*He),s=new Float32Array(He*He),r=new Float32Array(He*He),n=Math.PI*2/He,i=Float32Array.from({length:He*4},(d,p)=>Math.sin(p*n/4));for(const d of e)for(let p=0;p<He;p++)for(let v=0;v<He;v++){const g=Math.round((d.kx*v+d.kz*p+d.phase/n)*4),x=(g%(He*4)+He*4)%(He*4),m=i[x],b=i[(x+He)%(He*4)]*d.slope,w=p*He+v;r[w]+=m*d.amp,a[w]+=b*d.amp*d.kx,s[w]+=b*d.amp*d.kz}let f=0,l=0;for(let d=0;d<r.length;d++)f+=a[d]*a[d]+s[d]*s[d],l+=r[d]*r[d];f=Math.sqrt(f/r.length/2),l=Math.sqrt(l/r.length);const c=new Uint8Array(He*He*4),h=d=>Math.max(0,Math.min(255,Math.round(127.5+d*127.5)));for(let d=0;d<r.length;d++)c[d*4]=h(a[d]/f/3.2),c[d*4+1]=h(s[d]/f/3.2),c[d*4+2]=h(r[d]/l/3),c[d*4+3]=255;const u=new co(c,He,He);return Object.assign(u,{wrapS:ua,wrapT:ua,minFilter:qs,magFilter:it,generateMipmaps:!0,anisotropy:4}),u.needsUpdate=!0,u}const No={mirror:{value:null},mirrorMatrix:{value:new be},mirrorY:{value:0},mirrorOn:{value:0}};let ph=null;const vh=()=>ph??={waves:{value:uh()}},An=(e,t)=>`${e}[10](${t.map(o=>o.toFixed(3)).join(",")})`,gh=[1,1.6,1.1,1.5,1,1.3,.8,.45,.2,1.1],mh=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25],xh=`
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
const float wExtinct[10]=${An("float",gh)};
const float wWind[10]=${An("float",mh)};
const float wFreeze[10]=${An("float",Mc)};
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
`,bh=`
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
`,wh=`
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
`,yh=`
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
`;function Ei(e,{far:t=!1,deep:o=!1,mirror:a=!1}={}){const s=new fo({color:"#ffffff",roughness:.07,metalness:0,envMapIntensity:1,transparent:!t&&!o,side:Ke});s.forceSinglePass=!0;const r={time:e,uAnchor:Ko,wRain:ee.uRain,wWet:ee.uWet,...vh(),...a?No:{}};return a&&(s.defines={...s.defines,WATER_MIRROR:""}),t&&(s.defines={...s.defines,FAR_WATER:""}),o&&(s.defines={...s.defines,DEEP_WATER:""}),s.onBeforeCompile=n=>{Object.assign(n.uniforms,r),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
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
${xh}`).replace("#include <normal_fragment_maps>",bh).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;").replace("#include <lights_physical_fragment>","").replace("#include <lights_fragment_begin>",wh).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>",`vec3 totalWater;
${yh}`).replace("#include <opaque_fragment>",`outgoingLight=totalWater;
#include <opaque_fragment>`)},s.customProgramCacheKey=()=>`water${t?"-far":o?"-deep":""}${a?"-mirror":""}`,s.name=t?"water.far":o?"water.deep":"water",s.userData.far=t?null:()=>Ei(e,{far:!0}),s}const A0=[.8,.45],Mh=`
vec3 flagWave(vec3 p,float yaw,float t){
  float r=max(p.x,0.);
  if (r<=0.) return p;
  // Turn the cloth about its pole so it streams downwind, whatever way the piece was set.
  float th=atan(-${A0[1].toFixed(3)},${A0[0].toFixed(3)})-yaw,c=cos(th),s=sin(th);
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  float phase=yaw*3.7,g=.75+.25*sin(t*.7+phase);
  float wave=sin(t*7.3-r*9.+phase)*.55+sin(t*11.1-r*14.+phase*1.3)*.25;
  q+=vec3(s,0.,c)*wave*r*.16*g;
  q.y-=r*r*.06*(1.-g);
  return q;
}`,kh=`
float kHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
// Coverage of a stroke of half width w at distance d, never thinner than a pixel: it pales instead.
float kInk(float d,float w,float px){float e=max(w,px*.7);return clamp((e-abs(d))/max(px,1e-4)+.5,0.,1.)*min(1.,w/e);}
float kBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
`;function Sh(){const e=new fo({roughness:.15,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),t={uIce:ee.uIce,uSnow:ee.uSnow};return e.onBeforeCompile=o=>{Object.assign(o.uniforms,t),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aRink;uniform float uIce;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vRink=aRink;vLocal=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;
        // Ice thickens as it freezes; with none at all there is nothing to draw.
        transformed.y+=uIce*.04;
        if (uIce<.002) transformed=vec3(0.,-1e5,0.);`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${kh}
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
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=kRough;")},e.customProgramCacheKey=()=>"rec-rink",e.name="rink",e}const Ah=`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`,zh=()=>{const e=[];for(const t of ai)for(const o of t)e.push(new _(..._c(o)));return e};function Ja(e,t,{vertexPars:o="",vertex:a="",pars:s="",color:r="",rough:n="",uniforms:i={}}){e.onBeforeCompile=l=>{Object.assign(l.uniforms,i),l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
${o}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${a}`),l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
${Ah}
${s}
float gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`).replace("#include <color_fragment>",r).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gGlow;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);")},e.customProgramCacheKey=()=>"rec-"+t,e.name=t;const f={piece:"thing",build:"thing",surface:"land",paint:"marks"}[t];return f?Jt(e,f):e}function Ol(){const e={uScheme:{value:zh()},uNight:ee.uNight,uTime:ee.uTime};return Ja(new fo({vertexColors:!0}),"piece",{uniforms:e,vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${ai.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${Mh}`,vertex:`
      vTone=color;vClass=uv.y;vLocal=position;
      #ifdef USE_INSTANCING
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${ai.length-1}.)+.5)*6+int(uv.x-.5)];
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
      }`})}function Ul({instanced:e=!1}={}){const t=new fo({transparent:!0,depthWrite:!1,side:Ke,vertexColors:!1});return Ja(t,e?"fabric-i":"fabric",{vertexPars:e?"attribute vec2 aVariant;varying vec3 vNet;":"attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;",vertex:e?`
      { vec3 sx=vec3(instanceMatrix[0].xyz),sy=vec3(instanceMatrix[1].xyz);
        vNet=vec3(uv.x*length(sx),uv.y*length(sy),floor(aVariant.x+.5)); }`:`
      vNet=vec3(uv,aPattern);vNetAt=(modelMatrix*vec4(position,1.)).xyz;vNetN=normalize(mat3(modelMatrix)*objectNormal);
      float far=distance(vNetAt,cameraPosition);
      // Range netting stands forty metres tall and is seen from as far as the tiles go.
      vFar=aPattern>7.5?1.-smoothstep(95.,150.,far):aPattern>6.5?1.-smoothstep(1900.,2600.,far):1.-smoothstep(255.,355.,far);`,pars:"varying vec3 vNet;"+(e?"":"varying vec3 vNetAt,vNetN;varying float vFar;"),color:`
      {
        float kind=floor(vNet.z+.5);
        vec2 p=vNet.xy;
        float cell=kind<.5?.055:kind<1.5?.045:kind<2.5?.12:kind<3.5?.018:kind<4.5?.06:kind<5.5?.02:kind<6.5?.115:.028;
        float wire=kind<.5?.1:kind<1.5?.16:kind<2.5?.045:kind<3.5?.2:kind<4.5?.08:kind<5.5?.5:kind<6.5?.15:.1;
        vec2 q=kind<.5?vec2(p.x+p.y,p.x-p.y)*.7071/cell:p/cell;
        vec2 w=fwidth(q);
        float a=1.-(1.-rLine(q.x,wire,w.x))*(1.-rLine(q.y,wire,w.y));
        vec3 tone=kind<.5?vec3(.42,.44,.45):kind<1.5?vec3(.02):kind<2.5?vec3(.85):kind<3.5?vec3(.025):kind<4.5?vec3(.03):kind<5.5?vec3(.02,.07,.045):kind<6.5?vec3(.012):vec3(.055,.058,.055);
        if (kind>7.5) {
          // Farm wire: strands a hand's breadth apart with a barb every span, or square mesh with two strands over it. Weathered zinc.
          float y=(p.y-.2)/.22,wy=fwidth(y),knot=rLine(p.x/.125,.09,fwidth(p.x/.125));
          float strand=max(rLine(y,.02,wy),rLine(y,.075,wy)*knot);
          vec2 m=p/.155,mw=fwidth(m);
          a=kind>8.5?(p.y<.97?1.-(1.-rLine(m.x,.021,mw.x))*(1.-rLine(m.y,.024,mw.y)):strand):p.y>.33?strand:0.;
          tone=mix(vec3(.2,.19,.17),vec3(.115,.075,.05),smoothstep(.35,.75,rNoise(vec2(p.x*.21,floor(y+.5)*3.))));
        } else if (kind>6.5) {
          // Range netting: inch-square knotted mesh of dark twine, a heavier rope every 6 m up it. Seen along its length the
          // strands close up (a pane seen at a slant covers more), so a net reads as dark mesh near and as a haze far off.
          vec2 r=p/vec2(30.,6.1),rw=fwidth(r);
          a=max(a,max(rLine(r.x,.0008,rw.x),rLine(r.y,.004,rw.y)));
          ${e?"":"float c=abs(dot(normalize(cameraPosition-vNetAt),normalize(vNetN)));a=1.-pow(1.-a,1./max(c,.4));"}
          a=min(a,.48);
        }
        else if (kind>5.5) a=rLine(q.x,wire,w.x); else if (kind>4.5) a=.9;
        gRough=kind>6.5?kind>7.5?.7:.95:.55;gMetal=kind<.5?.4:0.;
        diffuseColor=vec4(tone,a${e?"":"*vFar"});
      }`})}function Wl(){return Ja(new fo({vertexColors:!0}),"build",{uniforms:{uSnow:ee.uSnow,uIce:ee.uIce,uNight:ee.uNight},vertexPars:"attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;",vertex:"vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;",pars:"varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;",color:`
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
      }`})}function Th(){return Ja(new fo({vertexColors:!0,roughness:1}),"surface",{vertexPars:"varying vec3 vTone,vAt;varying vec2 vKind;",vertex:"vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;",pars:"varying vec3 vTone,vAt;varying vec2 vKind;",color:`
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
      }`})}function Rh(){return Ja(new fo({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"paint",{vertexPars:"attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",vertex:`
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
      }`})}function Lh(e={}){const t={uTime:e.uTime??e.time??{value:0}};return Ja(new fo({roughness:.06,metalness:0}),"pool",{uniforms:t,vertexPars:"attribute vec4 aLaneFrame;attribute vec4 aLaneSize;varying vec4 vLane;varying vec4 vLaneSize;varying vec3 vAt;varying vec2 vPool;",vertex:"vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;",pars:"varying vec3 vAt;varying vec2 vPool;varying vec4 vLane;varying vec4 vLaneSize;uniform float uTime;",color:`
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
      }`})}function Ch({uniforms:e={}}={}){return{recSurface:Th(),recPaint:Rh(),recBuild:Wl(),recFabric:Ul(),recPool:Lh(e),recRink:Sh()}}const Fh="fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))",ql=new WeakMap;function ma(e,t,o=null){const a={dissolve:{value:t}};o&&ac(e,o,a),ql.set(e,t);const s=e.onBeforeCompile;e.onBeforeCompile=(n,i)=>{s?.(n,i),Object.assign(n.uniforms,a),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
varying float vDissolve;uniform float dissolve;`).replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
varying float vDissolve;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vDissolve<1. && vDissolve<=${Fh}) discard;`)};const r=e.customProgramCacheKey?.bind(e);return e.customProgramCacheKey=()=>`${r?r():""}|dissolve`,e}const zn=75,z0=125,T0=64,Xs=44,Nh=6e3;function Dh(e){if(e.count<4)return[e];const t=new Map,{data:o}=e;for(let n=0;n<e.count;n++){const i=Math.floor(o[n*ae]/T0)*8192+Math.floor(o[n*ae+2]/T0);t.has(i)||t.set(i,[]),t.get(i).push(n)}const a=o.slice(0,e.count*ae),s=[];let r=0;for(const n of t.values()){const i=r;for(const f of n)o.set(a.subarray(f*ae,(f+1)*ae),r++*ae);s.push({...e,count:n.length,data:o.subarray(i*ae,r*ae)})}return s}class Ph extends Map{add(t){return this.set(t,!0),this}at(t,o,a,s,r){const n=this.get(t);n!==!0&&(n?n.push(o,a,s,r):this.set(t,[o,a,s,r]))}}const R0=new yi,Eh=new be,aa=new _,Bo=new Float64Array(24),Js=10;function Bh(e,t,o){const a=Math.max(0,e[t+4]-aa.x,aa.x-e[t+6]),s=Math.max(0,e[t+5]-aa.z,aa.z-e[t+7]),r=Math.max(0,e[t+8]-aa.y,aa.y-e[t+9]);return a*a+r*r+s*s<=o}function Ih(e,t){const o=e[t],a=e[t+1],s=e[t+2],r=-e[t+3];for(let n=0;n<24;n+=4)if(Bo[n]*o+Bo[n+1]*a+Bo[n+2]*s+Bo[n+3]<r)return!1;return!0}function Tn(e,t,o,a){const s=e.prototypes?.[t],r=Math.max(Math.abs(o[a+4]),Math.abs(o[a+5]),Math.abs(o[a+6]));!s?.tall||s.wire||!Number.isFinite(r)||!e.fresh.at?e.fresh.add(t):e.fresh.at(t,o[a],o[a+1],o[a+2],s.tall*r+.5)}function Oh(e){const t=e.clone(),o=t.attributes.normal;if(o?.itemSize!==3||!(o.array instanceof Float32Array)||o.isInterleavedBufferAttribute)return t;const a=o.array;for(let r=0;r<a.length;r++)if(a[r]!==0&&a[r]!==1&&a[r]!==-1)return t;const s=new Int8Array(o.count*4);for(let r=0,n=0;r<a.length;r+=3,n+=4)s[n]=a[r]*127,s[n+1]=a[r+1]*127,s[n+2]=a[r+2]*127;return t.setAttribute("normal",new pe(s,4,!0))}class vp{constructor(t,o,a={}){this.scene=t,this.prototypes=o,this.external=a,this.tiles=new Map,this.byKind=new Map,this.kinds=new Map,this.missing=new Set,this.dirty=new Set,this.fresh=new Ph,this.eye=null,this.gone=0,this.sorted=null,this.view=!0,this.seen=null,this.unprimed=Object.keys(o)}add(t,o,a){const s=[];for(const n of o){const i=Object.entries(this.external).find(([l])=>n.kind.startsWith(l))?.[1];if(i){i.add(t,n,a);continue}if(!this.prototypes[n.kind]){this.missing.has(n.kind)||(this.missing.add(n.kind),console.warn("No prototype for",n.kind));continue}const f=this.prototypes[n.kind].range;for(const l of f&&f<600?Dh(n):[n]){const c=[1/0,1/0,-1/0,-1/0],h=[1/0,-1/0,0];for(let d=0;d<l.count;d++){const p=d*ae,v=l.data[p],g=l.data[p+2],x=l.data[p+1];c[0]=Math.min(c[0],v),c[1]=Math.min(c[1],g),c[2]=Math.max(c[2],v),c[3]=Math.max(c[3],g),x>-5e4&&(h[0]=Math.min(h[0],x),h[1]=Math.max(h[1],x)),h[2]=Math.max(h[2],Math.abs(l.data[p+4]),Math.abs(l.data[p+5]),Math.abs(l.data[p+6]))}const u={...l,box:c,ys:h,near:!0,y:l.data[1]};this.eye&&(u.near=this.reach(u)<zn),s.push(u),this.packetChanged(u)}this.dirty.add(n.kind)}this.tiles.set(t,s);const r=new Map;for(const n of s){const i=r.get(n.kind);i?i.push(n):r.set(n.kind,[n])}this.byKind.delete(t),this.byKind.set(t,r)}packetChanged({kind:t,box:o,ys:a,count:s}){if(!s)return;const r=this.prototypes[t]?.tall,n=[(o[0]+o[2])/2,(a[0]+a[1])/2,(o[1]+o[3])/2,Math.hypot(o[2]-o[0],a[1]-a[0],o[3]-o[1])/2+(r??0)*a[2]+.5];!r||this.prototypes[t].wire||!n.every(Number.isFinite)?this.fresh.add(t):this.fresh.at(t,...n)}ready(t,o){let a=!0;for(const{kind:s}of t??[]){const r=this.prototypes[s];for(const n of r?.parts??[r])for(const i of[n?.material].flat())i?.needs&&!i.needs(o)&&(a=!1)}return a}remove(t){for(const o of this.tiles.get(t)??[])this.dirty.add(o.kind),this.packetChanged(o);this.tiles.delete(t),this.byKind.delete(t);for(const o of new Set(Object.values(this.external)))o.remove(t)}reach({kind:t,box:o}){const a=this.prototypes[t].range;if(!a)return-1/0;const s=Math.max(o[0]-this.eye[0],0,this.eye[0]-o[2]),r=Math.max(o[1]-this.eye[1],0,this.eye[1]-o[3]);return Math.hypot(s,r)-a}update(t){const{x:o,z:a}=t.position,s=this.eye?Math.hypot(o-this.eye[0],a-this.eye[1]):1/0;if(s>12){this.eye&&(this.gone+=s),this.eye=[o,a];const{gone:i}=this;for(const f of this.tiles.values())for(const l of f){if(l.rest>i)continue;const c=this.reach(l),h=l.near?c<z0:c<zn;h!==l.near&&(l.near=h,this.dirty.add(l.kind)),l.rest=i+Math.abs(c-(h?z0:zn))-.01}}this.sort();for(let i=0;i<4&&this.unprimed.length;i++){const f=this.unprimed.pop();this.kinds.has(f)||this.dirty.add(f)}const r=performance.now()+2.2;let n=8;for(const i of this.dirty){if(!n--||n<7&&performance.now()>r)break;this.dirty.delete(i),this.rebuild(i)}this.look(t)}look(t){t.updateMatrixWorld();const o=this.seen?.m??new Float64Array(32);o.set(t.matrixWorldInverse.elements),o.set(t.projectionMatrix.elements,16),this.seen={camera:t,m:o},R0.setFromProjectionMatrix(Eh.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse)),R0.planes.forEach(({normal:a,constant:s},r)=>{Bo[r*4]=a.x,Bo[r*4+1]=a.y,Bo[r*4+2]=a.z,Bo[r*4+3]=s}),aa.setFromMatrixPosition(t.matrixWorld);for(const a of this.kinds.values()){const s=a.seen,r=a.packets,{asked:n,fade2:i}=a,{shown:f}=s;if(!r)continue;let l=s.dirty;for(let h=0,u=0;h<f.length;h++,u+=Js){const d=!this.view||n[u+3]<0||Ih(n,u)&&(!i||Bh(n,u,i))?1:0;d!==f[h]&&(f[h]=d,l=!0)}if(!l)continue;s.dirty=!1;let c=0;for(let h=0;h<r.length;h++)if(s.shown[h]){const{at:u,count:d}=r[h];s.matrix.array.set(a.matrix.array.subarray(u*16,(u+d)*16),c*16),s.color.array.set(a.color.array.subarray(u*3,(u+d)*3),c*3),s.variant.array.set(a.variant.array.subarray(u*2,(u+d)*2),c*2),c+=d}s.count=c;for(const h of a.meshes)h.count=c;if(c)for(const h of[s.matrix,s.color,s.variant])h.clearUpdateRanges(),h.addUpdateRange(0,c*h.itemSize),h.needsUpdate=!0}}sees(t){const o=this.seen;if(!this.view||o?.camera!==t)return!1;const a=t.matrixWorldInverse.elements,s=t.projectionMatrix.elements;for(let r=0;r<16;r++)if(a[r]!==o.m[r]||s[r]!==o.m[16+r])return!1;return!0}wholeFor(t,o){const a=t.geometry;let s=!1;const r=()=>{const l=o();t.instanceMatrix=l.matrix,t.instanceColor=l.color,a.attributes.aVariant=l.variant,t.count=l.count,s=!0},n=()=>{if(!s)return;const l=o().seen;t.instanceMatrix=l.matrix,t.instanceColor=l.color,a.attributes.aVariant=l.variant,t.count=l.count,s=!1},i=t.onBeforeShadow,f=t.onAfterShadow;t.onBeforeShadow=function(...l){r(),i.apply(this,l);const{asked:c,packets:h}=o();t.count&&!$c(ef(l[3]),c,h.length,Js)&&(t.count=0)},t.onAfterShadow=function(...l){f.apply(this,l),n()},t.onBeforeRender=(l,c,h)=>{this.sees(h)||r()},t.onAfterRender=n,t.blank=l=>t.count===0&&this.sees(l)}sort(){const[t,o]=tf(),a=of(),s=this.sorted;if(!Number.isFinite(t))return;const r=s?Math.hypot(t-s.x,o-s.y):1/0;if(!(s&&s.version===a&&r<Xs*.7)){this.sorted={x:t,y:o,version:a};for(const[n,i]of this.kinds)i.heavy&&(this.dirty.add(n),(r>Xs||s?.version!==a)&&this.fresh.add(n))}}rebuild(t){const o=[];let a=0;for(const d of this.byKind.values())for(const p of d.get(t)??[])p.near&&(o.push(p),a+=p.count);const s=this.prototypes[t],r=s.parts??[s];let n=this.kinds.get(t);if(!n||n.capacity<a){if(n)for(const b of n.meshes)this.scene.remove(b),b.dispose(),b.geometry.dispose();const d=Math.ceil(Math.max(32,a)*1.5),p=new Po(new Float32Array(d*16),16),v=new Po(new Float32Array(d*3),3),g=new Po(new Float32Array(d*2),2),x={matrix:new Po(new Float32Array(d*16),16),color:new Po(new Float32Array(d*3),3),variant:new Po(new Float32Array(d*2),2),count:0,shown:null,dirty:!0};s.tall??=Math.max(...r.map(b=>(b.geometry.computeBoundingSphere(),b.geometry.boundingSphere.radius+b.geometry.boundingSphere.center.length())))*1.6,n={capacity:d,matrix:p,color:v,variant:g,seen:x,count:0,casts:r.some(b=>b.castShadow),triangles:r.reduce((b,w)=>b+(w.castShadow?(w.geometry.index?.count??w.geometry.attributes.position.count)/3:0),0),meshes:r.map(b=>{const w=new mi(Oh(b.geometry),b.material,1);w.geometry.setAttribute("aVariant",x.variant);for(const[y,M]of[["wholeMatrix",p],["wholeColor",v],["wholeVariant",g]])w.geometry.setAttribute(y,M);return w.instanceMatrix=x.matrix,w.instanceColor=x.color,Object.assign(w,{frustumCulled:!1,castShadow:!!b.castShadow,receiveShadow:!0,matrixAutoUpdate:!1,renderOrder:b.renderOrder??0}),b.castShadow&&af(w,()=>this.kinds.get(t)),this.wholeFor(w,()=>this.kinds.get(t)),this.scene.add(w),w})};const m=Math.max(...r.map(b=>ql.get(b.material)??1/0));n.fade2=Number.isFinite(m)?(m+1)**2:0,this.kinds.set(t,n)}const i=n.matrix.array,f=n.color.array,l=n.variant.array;let c=0;if(n.counts=null,n.heavy=n.casts&&a*n.triangles>Nh,n.heavy){const d=[0,0,0,0];for(const p of o){const[v,g,x,m]=p.box,b=Math.hypot(x-v,m-g)/2+s.tall+Xs;p.map=sf((v+x)/2,p.y,(g+m)/2,b),d[p.map]+=p.count}o.sort((p,v)=>p.map-v.map),Object.assign(n,{counts:[d[0],d[0]+d[1],d[0]+d[1]+d[2]],at:rf(n.at),room:Xs-4})}for(const d of o){if(d.at=c,c+=d.count,d.sphere!==void 0)continue;const[p,v,g,x]=d.box,[m,b,w]=d.ys,y=Math.hypot(g-p,b-m,x-v)/2+s.tall*Math.max(1,w)*1.42+.5;d.sphere=[p,v,g,x,m,b,y].every(Number.isFinite)?new da(new _((p+g)/2,(m+b)/2,(v+x)/2),y):null}c=0;const h=n.asked=new Float64Array(o.length*Js);o.forEach(({sphere:d,box:p,ys:v},g)=>{const x=g*Js;d?(h[x]=d.center.x,h[x+1]=d.center.y,h[x+2]=d.center.z,h[x+3]=d.radius):h[x+3]=-1,h.set(p,x+4),h[x+8]=v[0],h[x+9]=v[1]}),n.packets=o,n.seen.shown=new Uint8Array(o.length),n.seen.dirty=!0;for(const d of o)for(let p=0,{data:v,count:g}=d,x=d.turns??=new Float64Array(g*3).fill(NaN);p<g;p++,c++){const m=p*ae,b=v[m+4],w=v[m+5],y=v[m+6],M=v[m+3],S=c*16;x[p*3]!==M&&(x[p*3]=M,x[p*3+1]=Math.cos(M),x[p*3+2]=Math.sin(M));const A=x[p*3+1],k=x[p*3+2];i[S]=A*(s.wire?1:b),i[S+1]=0,i[S+2]=-k*(s.wire?1:b),i[S+3]=0,i[S+4]=0,i[S+5]=s.wire?1:w,i[S+6]=0,i[S+7]=0,i[S+8]=k*y,i[S+9]=s.wire?w:0,i[S+10]=A*y,i[S+11]=0,i[S+12]=v[m],i[S+13]=v[m+1],i[S+14]=v[m+2],i[S+15]=1,f[c*3]=v[m+8],f[c*3+1]=v[m+9],f[c*3+2]=v[m+10],l[c*2]=v[m+7],l[c*2+1]=v[m+11]}n.count=a;const u=this.fresh.get(t);this.fresh.delete(t)&&n.casts&&(this.changed=ic(this.changed,u));for(const d of n.meshes)d.visible=a>0;if(a)for(const d of[n.matrix,n.color,n.variant])d.clearUpdateRanges(),d.addUpdateRange(0,a*d.itemSize),d.needsUpdate=!0}hide(t,o,a){for(const s of this.tiles.values())for(const r of s)if(r.kind===t)for(let n=0;n<r.count;n++){const i=n*ae;if(Math.abs(r.data[i]-o)<.02&&Math.abs(r.data[i+2]-a)<.02)return Tn(this,t,r.data,i),r.data[i+4]=r.data[i+5]=r.data[i+6]=0,this.dirty.add(t),!0}return!1}hideWithin(t,{ring:o,y0:a,y1:s}){let r=1/0,n=1/0,i=-1/0,f=-1/0;for(const[c,h]of o)r=Math.min(r,c),n=Math.min(n,h),i=Math.max(i,c),f=Math.max(f,h);const l=.7;for(const c of this.tiles.get(t)??[])for(let h=0;h<c.count;h++){const u=h*ae,d=c.data[u],p=c.data[u+1],v=c.data[u+2];if(d<r-l||d>i+l||v<n-l||v>f+l||p<a-1||p>s+6||!c.data[u+5])continue;let g=!1,x=1/0;for(let m=0,b=o.length-1;m<o.length;b=m++){const[w,y]=o[b],[M,S]=o[m],A=M-w,k=S-y,z=Math.max(0,Math.min(1,((d-w)*A+(v-y)*k)/(A*A+k*k||1)));y>v!=S>v&&d<(M-w)*(v-y)/(S-y)+w&&(g=!g),x=Math.min(x,Math.hypot(d-w-A*z,v-y-k*z))}!g&&x>l||(Tn(this,c.kind,c.data,u),c.data[u+4]=c.data[u+5]=c.data[u+6]=0,this.dirty.add(c.kind))}}changedAt(t,o,a=0){Tn(this,t,o,a)}stats(){return Object.fromEntries([...this.kinds].map(([t,o])=>[t,o.count]))}}const Uh={value:0};function Wh(){const e=new ct({color:"#ffffff"});return e.onBeforeCompile=t=>{t.uniforms.uUnder=Uh,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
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
      }`)},e.customProgramCacheKey=()=>"water-deep-bed",e}const De={c:"#eeeae0",s:7,m:q},Re={c:"#f5f0df",m:q},de={c:"#273138",m:q},te={c:"#bbc4c2",m:K},bt={c:"#e0e3dd",m:K},Ee={c:"#b08458",m:rt},Zt={c:"#968d79",m:me},xa={c:"#eddec4",m:q},Io={c:"#a98b65",m:q},Go={c:"#5e7d87",m:K},ln={c:"#254961",m:q},Hl={c:"#8b9daa",s:7,m:me},qh=e=>({c:e,m:Yt});function Es(e,t,o,a){const s=new we;s.setAttribute("position",new Le(t.flat(),3)),s.setIndex(o),s.computeVertexNormals(),e.add(s,a)}function js(e,t,o,a,s=0){const r=e.parts.length,n=t[0].length;for(let i=0;i<n;i++){const f=[],l=[];for(const c of t){const h=f.length;f.push(c[i],c[(i+1)%n]),h&&l.push(h-2,h-1,h,h-1,h+1,h)}Es(e,f,l,o[i])}if(s){const i=e.parts.slice(r),f=new _,l=new _;for(let c=0;c<n;c++){const h=i[(c+n-1)%n].attributes.normal,u=i[c].attributes.normal;for(let d=0;d<t.length;d++){f.fromBufferAttribute(h,d*2+1),l.fromBufferAttribute(u,d*2);const p=f.clone().add(l).normalize();f.lerp(p,s).normalize(),l.lerp(p,s).normalize(),h.setXYZ(d*2+1,f.x,f.y,f.z),u.setXYZ(d*2,l.x,l.y,l.z)}}}for(const[i,f]of[[t[0],!0],[t.at(-1),!1]]){const l=V2.triangulateShape(i.map(([c,h])=>new ye(c,h)),[]);Es(e,i,l.flatMap(c=>f?c.reverse():c),a)}}function Qo(e,t,o,{deck:a=Re,inner:s=null,floor:r=.12,rail:n=de,stripe:i=ln,liner:f=Re,boot:l=o}={}){const c=t[0][0],h=t.at(-1)[0],u=t.map(([p,v,g,x,m,b=s?.85:.35,w=s?r:g])=>{const y=(p-c)/(h-c),M=-x,S=g-M,A=ro.smoothstep(y,.55,1)*Math.min((h-c)*.081,S*.52),k=(E,U)=>[E,U,p-A*Math.pow(Math.max(0,(g-U)/S),1.55)],z=Math.min(.032,S*.073),T=Math.max(-z,M+S*.12),R=M+(T-M)*.55,C=Math.max(w,M+S*.26),P=ro.clamp((C-R)/(g-R),0,1),O=Math.min(v*b*.9,(m*.98+(v*.98-m*.98)*P)*.93),B=m+(v-m)*.16,L=[k(m*.97,R),k(B,T),k(B+(v-B)*z/(g-T),T+z),k(v*.986,g-z*1.8),k(v,g-z*.65),k(v*.988,g),k(v*b,g+z*.24),k(O,C)];return[k(0,M),...L,...L.slice().reverse().map(([E,U,G])=>[-E,U,G])]}),d=[l,l,i,o,n,n,a,f];return js(e,u,[...d,s??a,...d.slice().reverse()],o),(e.lids??=[]).push(u.map(p=>{(p.length-1)/2;const v=p[7];return[Math.abs(v[0]),v[1]-.012,v[2]]}).filter(p=>p[0]>.02)),u}function yr(e,t,o,a=.006){const[s,r,n]=e[3].map((i,f)=>i+(e[4][f]-i)*o);return[t*(s+a),r,n]}function Ae(e,t,o,{x:a=0,side:s=o,bevel:r=.17,soften:n=.64}={}){const i=t.map(([f,l,c,h,u=0])=>{const d=h-c;return[[-.78*l,c],[.78*l,c],[l,c+d*r],[l*.96,h-d*r],[l*(1-r),h],[-l*(1-r),h],[-l*.96,h-d*r],[-l,c+d*r]].map(([p,v])=>[a+u+p,v,f])});js(e,i,[s,s,s,o,o,o,s,s],o,n)}function je(e,t,o,a,s=bt,r=5){e.bar(t,o,a,s,r,!0)}function wt(e,t,o,a=bt,s=5){const r=t.map(h=>new _(...h)),n=[],i=[];let f=new _(0,1,0);const l=r[1].clone().sub(r[0]).normalize();Math.abs(f.dot(l))>.9&&f.set(1,0,0);for(let h=0;h<r.length;h++){const u=r[Math.min(r.length-1,h+1)].clone().sub(r[Math.max(h-1,0)]).normalize();f.addScaledVector(u,-f.dot(u)).normalize();const d=new _().crossVectors(u,f);for(let p=0;p<s;p++){const v=p*2*Math.PI/s,g=h*s,x=(p+1)%s;n.push(r[h].clone().addScaledVector(f,o*Math.cos(v)).addScaledVector(d,o*Math.sin(v)).toArray()),h&&i.push(g-s+p,g-s+x,g+p,g-s+x,g+x,g+p)}}const c=(r.length-1)*s;for(let h=1;h<s-1;h++)i.push(0,h+1,h,c,c+h,c+h+1);Es(e,n,i,a)}function Ka(e,t,o,a,s=1){e.box(.079*s,.036*s,.21*s,t,o+.018*s,a,bt),e.box(.054*s,.057*s,.085*s,t,o+.055*s,a,bt),e.beam([t,o+.09*s,a-.14*s],[t,o+.09*s,a+.14*s],.048*s,.038*s,bt)}function cn(e,t,o,a,s=.15){e.torus(t,o,a,s,.016,de,{n:4,m:12,flat:!1});for(const r of[.35,2.79,4.71])je(e,[t,o,a+.024],[t+s*Math.cos(r),o+s*Math.sin(r),a],.012,te,4)}function ba(e,t,o,a,s=.5){function r(n,i){const f=n.map(([c,h,u,d,p])=>{const v=h/2,g=a+u,x=a+d,m=p;return[[-v+m,x],[-v,x+m],[-v,g-m],[-v+m,g],[v-m,g],[v,g-m],[v,x+m],[v-m,x]].map(([b,w])=>[t+b,o+c,w])}),l=e.parts.length;js(e,f.map(c=>c.map(([h,u,d])=>[h,-d,u])),[Io,Io,i,i,i,Io,Io,i],i,.9);for(let c=l;c<e.parts.length;c++){const h=e.parts[c],u=h.attributes.color;if(c<l+8)for(let d=0;d<4;d++){const p=d<2?.57:.9;u.setXYZ(d,u.getX(d)*p,u.getY(d)*p,u.getZ(d)*p)}h.rotateX(-Math.PI/2)}}r([[-.14,s*.87,.18,-.2,.065],[-.09,s,.24,-.23,.09],[-.036,s,.24,-.23,.09],[0,s*.9,.21,-.21,.08]],xa),r([[-.035,s*.89,-.135,-.255,.045],[.12,s,-.15,-.29,.045],[.32,s*.97,-.19,-.32,.045],[.37,s*.79,-.22,-.3,.033]],xa)}function Bi(e,t,o,a,s=1){const r=(n,i,f=i)=>Ae(e,n.map(([l,c,h,u])=>[o+l*s,c*s,a+h*s,a+u*s]),i,{x:t,side:f});r([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],de);for(const n of[-1,1])Es(e,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]].map(([i,f,l])=>[t+n*f*s,a+l*s,o+i*s]),[0,1,2,0,2,3],te);r([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],de),r([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],de),e.box(.34*s,.032*s,.47*s,t,a-.31*s,o-.055*s,de),r([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],de);for(let n=0;n<3;n++){const i=n*2.094;e.box(.09*s,.14*s,.04*s,t+.08*s*Math.sin(i),a-.45*s+.08*s*Math.cos(i),o-.27*s,te,{rz:-i,ry:.4})}e.box(.18*s,.25*s,.21*s,t,a+.22*s,o+.2*s,te)}function Ga(e,t,o,a,s){const r=(i,f)=>i.map((l,c)=>l+(f[c]-l)*.32);Es(e,[t,o,r(o,a),r(t,s)],[0,1,2,0,2,3],Go);const n=e.parts.at(-1).attributes.color;for(let i=0;i<2;i++)n.setXYZ(i,n.getX(i)*.47,n.getY(i)*.55,n.getZ(i)*.59);wt(e,[t,s,a,o],.021,te,5),e.beam(t,o,.028,.027,de)}function Ii(e,t,o,a){for(const s of[-1,1])e.box(.09,.04,.15,s*t,o,a,bt),e.box(.073,.05,.1,s*t,o+.034,a,qh(s<0?"#337b65":"#bb4737"))}function Gl(e,t,o){for(const a of[-1,1]){const s=t.map(([r,n,i])=>[a*r,n+o,i]);wt(e,s,.019),t.forEach(([r,n,i],f)=>{f%2===0&&je(e,[a*r,n,i],s[f],.016)})}}function Hh(e,t,o,a){Ae(e,[[t-.2,o*.44,a-.09,a],[t-.12,o*.5,a-.11,a],[t+.24,o*.5,a-.13,a]],Re);for(let s=-2;s<=2;s++)e.box(o*.165,.018,.32,s*o*.175,a+.01,t+.025,Ee)}function Gh(e,t,o,a){const s=r=>o.map((n,i)=>(i===0?t:1)*(n+(a[i]-n)*r));for(const[r,n]of[[.12,.3],[.4,.79]])e.beam(s(r),s(n),.012,.027,te)}function Vh(e){const t=Qo(e,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],[-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],[1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.7,.31],[1.85,.79,.86,.19,.54,.67,.35],[2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],[2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],De,{inner:Zt});for(const o of[-1,1]){ba(e,o*.5,.83,-.35,.55),e.post(o*.5,.14,-.35,.57,.09,te,5),e.box(.55,.061,.215,o*.5,.394,.12,Zt),Ae(e,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],Re,{x:o*.59}),Ga(e,[o*1.08,.74,-.5],[o*1.02,.79,.63],[o*.91,1.15,.43],[o*.99,.82,-.42]),Ga(e,[o*1.02,.79,.63],[o*.24,.83,.91],[o*.23,1.23,.61],[o*.91,1.15,.43]),Ae(e,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],xa,{x:o*.45,side:Io}),wt(e,t.slice(1,-3).map(r=>yr(r,o,.18,.009)),.018,Re,4);const a=yr(t[6],1,.67,.013),s=yr(t[7],1,.68,.013);Gh(e,o,a,s),Ka(e,o*.98,.59,-2.22,.85)}e.box(1.48,.1,.3,0,.35,-1.53,Re),ba(e,0,.81,-2,1.74),e.box(1.59,.57,.4,0,.425,-2,Re),e.beam([.5,.76,.62],[.5,1.1,.21],.12,.12,de),cn(e,.5,1.1,.2),Gl(e,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12),Ii(e,.27,.85,2.62);for(const o of[-1,1])e.box(.53,.1,.37,o*.68,.245,-2.8,Ee);Bi(e,0,-2.82,.29,.9)}function jh(e){const t=Qo(e,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],[-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.5,.23,.75,.8,.47],[1.37,.76,.55,.17,.56,.76,.48],[1.7,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],[2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],{c:"#a6ada4",s:7,m:1},{inner:Zt,rail:te,stripe:te,liner:te});for(const o of[-1,1])for(const a of[.29,.61])wt(e,t.slice(0,-1).map(s=>yr(s,o,a)),.016,te,5);e.box(.83,.18,.27,0,.57,-1.27,Zt),e.post(0,.27,-1.75,.46,.07,te,8),ba(e,.06,.86,-1.75,.48),Ae(e,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1],[-.73,.24,.14,.83]],De,{x:.16}),Ga(e,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]),e.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.1,de),cn(e,.16,1.23,-1.26,.135),e.box(.42,.36,1.42,-.64,.306,-.34,te),Ae(e,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],Zt,{x:-.64}),e.box(.82,.024,.57,0,.496,1.29,Zt).box(.12,.015,.034,0,.52,1.12,te),je(e,[-.35,.58,1.23],[-.35,.64,2.06],.026,de),e.box(.14,.12,.29,-.35,.64,1.27,de);for(const o of[-1,1])Ka(e,o*.79,.426,-2,.75),e.post(o*.86,.43,-1.48,.07,.044,de,7);Bi(e,0,-2.33,.24,.82)}function Kh(e){for(const o of[-.91,.91]){const a=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]],s=new _n(a.map(r=>new ye(...r)),12);s.rotateX(Math.PI/2).translate(o,.008,0),e.add(s,te);for(const r of[-2,-.2,1.68])e.box(.31,.28,.16,o,.407,r,te)}Ae(e,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],Zt,{side:te});const t=(o,a)=>{const s=a[0]-o[0],r=a[1]-o[1],n=Math.hypot(s,r),i=(l,c,h=0)=>[o[0]+s*l+h*r/n,c,o[1]+r*l-h*s/n],f=Math.ceil(n/1.4);e.beam(i(0,.735),i(1,.735),.032,.028,te),e.beam(i(0,1.26),i(1,1.26),.041,.04,te);for(let l=0;l<f;l++){const c=Math.min(.09/n,.1),h=l/f+c,u=(l+1)/f-c,d=[i(h,.717,.018),i(u,.717,.018),i(h,.99,.018),i(u,.99,.018),i(h,1.025,.026),i(u,1.025,.026),i(h,1.055,.018),i(u,1.055,.018)],p=new we;p.setAttribute("position",new Le(d.flat(),3)),p.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]),p.computeVertexNormals(),e.add(p,De),e.beam(i(l/f,.615),i(l/f,1.26),.04,.042,te)}};for(const o of[-1,1]){const a=o*1.17;t([a,-2.65],[a,-.24]),t([a,.43],[a,2.13]),t([a,2.13],[o*1.01,2.53]),t([o*1.01,2.53],[o*.32,2.6]),t([a,-2.65],[o*.92,-2.83]),t([o*.92,-2.83],[o*.36,-2.83]);for(const[r,n]of[[a,-.24],[o*.32,2.6]])e.box(.043,.65,.043,r,.945,n,te);if(o<0){for(const r of[.71,1.2])e.beam([a+.07,r,-.25],[a+.13,r,-.84],.031,.034,te);e.box(.031,.51,.034,a+.13,.955,-.84,te),e.box(.065,.053,.075,a+.03,1.16,.43,de)}const s=o<0?.63:.94;e.box(.48,.48,1.64,o*.83,.85,s+.72,Re),Ae(e,[[s-.11,.18,1.08,1.15],[s,.26,1.06,1.17],[s+1.37,.26,1.06,1.17],[s+1.48,.19,1.09,1.17]],xa,{x:o*.84,side:Io}),Ae(e,[[s,.045,1.09,1.36],[s+.11,.082,1.08,1.43],[s+1.28,.082,1.08,1.43],[s+1.43,.049,1.1,1.37]],xa,{x:o*1.04});for(const[r,n,i]of[[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]])e.bar([o*1.16,1.23,r],[o*1.17,i,n],.023,te,5)}Ae(e,[[-2.56,1.05,2.3,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],Hl),Ae(e,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],Re,{x:.69}),cn(e,.7,1.38,-.7),ba(e,.7,1.19,-1.05,.52),e.post(.7,.61,-1.05,.47,.08,te,6),ba(e,-.39,1.1,-2.29,1.1),e.box(.98,.39,.47,-.39,.804,-2.29,Re),Bi(e,0,-3.32,.31,.87),Ii(e,.98,.63,2.69)}function Qh(e){Qo(e,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],[-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],[2.85,1.19,1.53,.39,.82,.73,1.55],[3.4,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],[4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],De,{inner:Zt}),Hh(e,-4.96,2.54,.41),e.box(2.41,.35,.52,0,.67,-4.64,Re),ba(e,-.15,1.83,-4.18,1.98),e.box(1.86,.72,.48,-.15,1.36,-4.1,Re),Ae(e,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],Re);for(const t of[-1,1])Ae(e,[[-2.05,.09,1.13,1.43,t*1.41],[-1.62,.15,1.13,1.61,t*1.38],[-.42,.15,1.18,1.83,t*1.35],[.63,.15,1.24,1.93,t*1.28]],Re),Ga(e,[t*1.37,1.85,.56],[t*.62,1.98,1.23],[t*.56,3.37,.4],[t*1.27,3.3,-.25]),Ga(e,[t*1.42,1.48,-1.91],[t*1.37,1.85,.56],[t*1.27,3.3,-.25],[t*1.29,3.24,-1.36]),e.beam([t*1.4,1.14,-2.67],[t*1.25,3.31,-1.91],.13,.16,Re),e.beam([t*1.641,.91,-.11],[t*1.536,1.03,1.18],.035,.14,Go),e.beam([t*1.528,1.04,1.27],[t*1.419,1.1,1.88],.035,.11,Go),Ka(e,t*1.38,1.01,-4);Ga(e,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.4],[-.56,3.37,.4]),Ae(e,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],Re,{side:ln}),Ae(e,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],Re),ba(e,.6,2.28,.1,.6),e.box(.55,1.15,.46,.6,1.595,.1,Re),Ae(e,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],de,{x:.61}),e.box(1.32,.13,.85,.5,1.805,.46,Zt),e.box(.74,.18,.32,-.39,1.33,-3.74,Re),cn(e,.6,2.55,.58),Gl(e,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44),Ii(e,.38,1.63,4.51),Ae(e,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],Go)}const Yh={c:"#626363",m:6},Zh={c:"#252c31",m:4},Mr={c:"#444b4d",m:4},Xh={c:"#c2b29a",m:4},Gr={c:"#a97048",m:3};function Jh(e){const t=[[-1.52,.38,-.13,.14,.145,.12,.17],[-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1],[-.44,.592,-.34,.25,.18,.205,.975],[-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],[.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.6,.28,.91],[.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.2,.61],[1.492,.163,-.057,.331,.36,.076,.399],[1.55,.003,.037,.321,.325,.001,.331]],o=t.map(([n,i,f,l,c,h,u])=>{const d=l-.065,p=Math.max(-.032,f+.04),v=ro.smoothstep(n,.39,1.54),g=(S,A)=>[S,A,n-.19*v*((l-A)/(l-f))**2*(A<l?1:0)],x=c+(.745-c)*ro.smoothstep(n,-.98,-.11)*(1-ro.smoothstep(n,.15,.87)),m=ro.smoothstep(n,.19,.87),b=ro.lerp(x+(.105-.095*v)*ro.smoothstep(n,-1.38,-.23),d+.046,m),w=ro.lerp(x,l+.105*(1-v),m),y=ro.lerp(x,u-.038*(1-v),m),M=[g(.77*i,f+(p-f)*.49),g(.89*i,p),g(.9*i,p+.027),g(i,d-.025),g(i*.995,d),g(i*.94,b),g(i*.81,w),g(Math.min(h+.022,i*.74),y),g(h,Math.max(u-.06*(1-v),x+.012)),g(h*.8,u)];return[g(0,f),...M,...M.slice().reverse().map(([S,A,k])=>[-S,A,k])]}),a=[Re,Re,ln,Re,de,De,De,Yh,de,De],s=e.parts.length;js(e,o,[...a,De,...a.slice().reverse()],Re,.78);const r=new st(De.c);for(const n of[7,8,12,13]){const{uv:i,color:f}=e.parts[s+n].attributes;for(let l=0;l<t.length;l++)if(t[l][0]>=.68)for(const c of[2*l,2*l+1])i.setX(c,7),f.setXYZ(c,r.r,r.g,r.b)}Ae(e,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],[-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],[.22,.065,.956,1.045]],Zh,{bevel:.32,soften:1}),Ae(e,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.9,1.025]],De,{side:de}),e.box(.17,.077,.018,0,1.239,.056,Go,{rx:-.15});for(const n of[-1,1])e.bar([n*.1,1.29,.12],[n*.215,1.49,.07],.022,te,5),je(e,[n*.21,1.49,.07],[n*.31,1.48,-.005],.03,de,6),e.bar([n*.25,1,.43],[n*.415,1.065,.38],.023,de,5),e.add(new ja(1,7,3).scale(.1,.057,.067).translate(n*.414,1.087,.383),de),e.beam([n*.359,1.085,.321],[n*.47,1.092,.321],.01,.051,Go)}function _h(e,t,o,a,s){for(const r of[-1,1])wt(e,[[r*o,a,t],[-r*o*.82,a+.016,t+s],[r*o*.62,a+.012,t+2*s]],.009,de,4)}function $h(e){Qo(e,[[-1.64,.016,.19,-.08,.009,.4,.19],[-1.25,.19,.16,.045,.14,.6,.19],[-.75,.3,.16,.1,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],[-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.5,.355,.2,.158,.336,.53,.068],[.7,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.8,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],De,{deck:De,inner:De,liner:De,rail:De,stripe:de,boot:De});const t=[[.2,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];for(const a of[-1,1])wt(e,t.map(([s,r,n])=>[s*a,r,n]),.021,de,5);for(const[a,s,r]of[[-.53,.2,.189],[.59,.113,.226]])je(e,[-s,r,a],[s,r,a],.021,de,5);Ae(e,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],Mr),e.box(.36,.15,.052,0,.14,-.34,Mr,{rx:-.25});for(const a of[-1,1])e.beam([a*.185,.192,.3],[a*.14,.206,.47],.061,.035,Mr);for(const a of[-1,1])wt(e,[[a*.175,.293,.73],[-a*.155,.294,.87],[a*.13,.276,1.015]],.009,de,4);const o=new Je(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);e.add(o,de)}function e3(e){Qo(e,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],[-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],[.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],De,{deck:Re,rail:De,stripe:De,boot:De}),Ae(e,[[-1.36,.2,.078,.1],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.3,.091,.108],[.56,.22,.094,.104]],Mr);for(const t of[-1,1])for(let o=0;o<6;o++)e.beam([t*.048,.11,-1.06+o*.23],[t*.275,.11,-.98+o*.23],.012,.008,Zt);_h(e,.66,.204,.112,.19),e.box(.055,.014,.14,0,.109,-.005,de),Ae(e,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],de)}function t3(e){Qo(e,[[-2.44,.018,.5,-.065,.009,.44,.48],[-2.12,.151,.4,.042,.084,.68,.24],[-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.3,.155,.33,.91,.035],[0,.46,.29,.17,.36,.91,.033],[.78,.437,.3,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],[2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],De,{deck:Ee,inner:Gr,rail:Ee,liner:Gr,stripe:De,boot:De});for(const[t,o]of[[-1.5,.29],[1.2,.35]]){for(const a of[-.13,.13])e.box(o*2,.04,.045,0,.357,t+a,Ee);for(let a=-2;a<=2;a++)e.box(o*.29,.025,.24,a*o*.34,.365,t,Zt)}for(const[t,o]of[[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]){const a=[[0,.044,t],[o*.65,.053,t],[o*.84,.107,t],[o,.277,t]];for(const s of[-1,1])wt(e,a.map(([r,n,i])=>[s*r,n,i]),.012,Io,4)}for(const[t,o]of[[-1.5,.3],[1.2,.35]])for(const a of[-1,1])e.box(.036,.09,.22,a*(o-.038),.321,t,Ee);e.beam([-.422,.274,0],[.422,.274,0],.079,.033,Ee)}function L0(e,t=!0){Qo(e,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],[-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],[1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],De,{deck:Ee,inner:Gr,rail:Ee,liner:Ee,stripe:Re});for(const[o,a,s]of[[-1.24,.57,.3],[-.15,.665,.36],[.92,.545,.32]]){e.box(a*2,.046,.245,0,s-.023,o,Ee);for(const r of[-1,1])e.beam([r*a*.7,.107,o],[r*a*.85,s-.048,o],.055,.084,Ee)}e.box(.92,.048,.15,0,.258,-.62,Ee),Ae(e,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],xa,{side:Io});for(const o of[-1,1])e.post(o*.69,.335,-.52,.061,.029,te,6),e.torus(o*.69,.43,-.52,.037,.01,te,{n:4,m:8,flat:!1}),t&&(je(e,[o*.33,.34,-1.41],[o*.32,.38,.63],.021,Ee,7),Ae(e,[[.62,.021,.36,.4],[.77,.063,.36,.4],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],Ee,{x:o*.32}))}function o3(e){Qo(e,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.7,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],[-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.8,.72,1.03,.46,.81],[.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.5,.46,.97],[3.55,.37,1,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],De,{inner:Ee,stripe:ln}),Ae(e,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],de),Ae(e,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],de),Ae(e,[[-1.4,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],Re);for(const a of[-1,1]){e.beam([a*.929,1.18,-1.03],[a*.906,1.19,.05],.025,.105,Go),e.beam([a*.882,1.19,.19],[a*.773,1.13,.94],.024,.1,Go),Ae(e,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],Ee,{x:a*.7,side:Re});const s=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];wt(e,s.map(([r,n,i])=>[a*r,n+.44,i]),.012,bt,4);for(const[r,n,i]of s)je(e,[a*r,n,i],[a*r,n+.44,i],.014,te,4);Ka(e,a*.79,.72,-3.62,.8),e.post(a*.99,.777,-1.32,.08,.086,te,8,.052),e.post(a*.99,.857,-1.32,.045,.052,bt,8,.084);for(const r of[-.107,0,.107])e.box(.012,.011,1.24,a*.7+r,1.435,-2.29,Gr)}e.box(.71,.032,.47,0,1.39,-.93,Ee),e.box(.67,.3,.045,0,1.09,-1.412,Ee),je(e,[0,.56,-3.6],[.1,1.16,-2.92],.039,Ee,6),je(e,[.1,1.16,-2.92],[.42,1.49,-2.5],.018,te,6),je(e,[0,1.34,.42],[0,9.46,.32],.052,te,8),je(e,[0,2.12,.42],[0,2.21,-2.64],.049,te);const o=[[-2.7,.045],[-2.42,.11],[-2.04,.1],[-2,.1],[-1.54,.155],[-1.12,.125],[-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]].map(([a,s])=>Array.from({length:8},(r,n)=>{const i=n*Math.PI/4;return[s*Math.cos(i),2.2+s*(1+Math.sin(i))*(1+(a+2.7)*.071),a]}));for(const[a,s]of o.slice(0,-1).entries()){const r=[2,5,8].includes(a)?Xh:Hl;js(e,[s,o[a+1]],Array(8).fill(r),r,.8)}for(const a of[[0,.72,-3.82],[0,1.06,4.01]])je(e,a,[0,9.43,.32],.011,bt,4);je(e,[0,1.21,3.94],[0,8.86,.58],.042,xa,6);for(const a of[-1,1]){const s=[a*.73,5.09,.37];je(e,[0,5.14,.37],s,.025,te,5),wt(e,[[a*1.26,.85,.24],s,[0,9.36,.32]],.011,bt,4)}}const ii={c:"#82705e",s:7,m:3},C0={c:"#eee9de",s:7,m:4},Vr={c:"#bea983",m:4};function a3(e){for(const t of[-1,1]){e.box(.15,.06,.084,t,1.03,.115,bt),e.box(.053,.1,.06,t,1.09,.115,bt),e.box(.22,.055,.05,t,1.15,.115,te),e.tube([[t,1.13,.115],[t*.92,1.06,.015],[t*.73,.83,-.36],[t*.53,.96,-1.25]],.018,Vr,{n:4,steps:6});const o=t*.85;e.bar([t,1.12,.11],[o,.84,-.103],.012,Vr,4),e.post(o,.2,-.103,.52,.064,{c:"#e0e4dc",m:2},8),e.post(o,.72,-.103,.12,.064,{c:"#2f4568",m:2},8,.029),e.post(o,.12,-.103,.08,.04,{c:"#2f4568",m:2},8,.064)}}function s3(e){e.lathe([[.113,0],[.106,.97]],ii,11);const t=e.parts.at(-1).attributes.color;for(let o=0;o<t.count;o+=2)t.setXYZ(o,t.getX(o)*.42,t.getY(o)*.5,t.getZ(o)*.45);e.lathe([[.106,.908],[.116,.91],[.116,.931],[.106,.933]],te,11),e.lathe([[.106,.966],[.119,.97],[.114,.99]],de,11),e.lathe([[.114,.99],[.037,1],[0,1]],te,11)}function r3(e){const o=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],[.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]],a={c:"#ede9d7",s:7,m:2},s={c:"#be563a",m:2},r=o.map(i=>new ye(...i)),n=new _n(r,28);for(const[i,f,l]of[[0,3,de],[3,6,a],[6,8,s],[8,11,a]]){const c=new _n(r.slice(i,f+1),28);for(let h=0;h<=28;h++)for(let u=i;u<=f;u++){const d=h*r.length+u,p=n.attributes.normal;c.attributes.normal.setXYZ(h*(f-i+1)+u-i,p.getX(d),p.getY(d),p.getZ(d))}e.add(c,l)}e.torus(0,.386,0,.047,.012,bt,{n:6,m:16,flat:!1})}function n3(e){for(const s of[-1.45,1.45]){for(const r of[-2.2,2.2])e.box(.091,3.18,.091,s,.1,r,te),e.box(.43,.048,.43,s,-1.47,r,te),e.box(.115,.07,.115,s,1.665,r,de),je(e,[s,-.43,r],[s,.31,r*.6],.031,te,4),je(e,[s,.28,r],[s*.47,.25,r],.035,te,5);e.box(.095,.11,4.48,s,.21,0,te),e.box(.15,.105,4.32,s*.43,.255,0,de,{rz:Math.sign(s)*.19})}for(const s of[-2.2,2.2])e.box(2.97,.12,.1,0,.021,s,te);const t=1.54,o=1.28,a=2.2;e.box(.15,.21,.23,1.46,o,a,de),e.add(new ys(.37,.023,4,16).rotateY(Math.PI/2).translate(t,o,a),te);for(let s=0;s<3;s++){const r=2.094*s;je(e,[t,o,a],[t,o+.37*Math.sin(r),a+.37*Math.cos(r)],.015,te,4)}je(e,[t,o,a+.32],[t+.12,o,a+.32],.022,de,5)}function i3(e){const t=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.1],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.1],[1.46,2.96],[1.6,2.78]];for(const s of[-2.2,2.2])for(const r of[-1,1]){const n=r*1.425;e.post(n,1.54,s,1.17,.039,te,8),e.post(n,1.56,s,.1,.065,te,8),je(e,[n,2.37,s],[r*1.13,3.025,s],.024,te,6)}for(const s of[-3.14,-2.2,0,2.2,3.14])wt(e,t.map(([r,n])=>[r,n-.087,s]),.026,te,6);for(const s of[-1.49,0,1.49])e.box(.052,.054,6.4,s,s===0?3.105:2.68,0,te);function o(s){const r=s.flat(2),n=[],i=s[0].length;for(let l=0;l<s.length-1;l++)for(let c=0;c<i-1;c++){const h=l*i+c;n.push(h,h+i,h+1,h+1,h+i,h+i+1)}const f=new we;f.setAttribute("position",new Le(r,3)),f.setIndex(n),f.computeVertexNormals(),e.add(f,C0)}const a=Array.from({length:13},(s,r)=>6.6*(r/12-.5));o(a.map(s=>t.map(([r,n])=>[r,n-.027*Math.cos(s*Math.PI/2.2)**2,s])));for(const s of[-1,1]){const r=Array.from({length:49},(n,i)=>{const f=6.6*(i/48-.5),l=2.57+.045*Math.cos(i*Math.PI/4);return[[s*1.6,2.78-.027*Math.cos(f*Math.PI/2.2)**2,f],[s*1.603,l,f]]});o(r),wt(e,r.map(n=>n[1]),.009,C0,3)}}function l3(e){const t={c:"#304146",m:2};for(const o of[-.77,.77])e.box(.56,.39,2.19,o,-.005,0,t),e.box(.108,.21,2.36,o,.241,0,ii);for(let o=0;o<14;o++)e.box(.163,.059,2.4,(o-6.5)*.17,.399,0,o%4===1?ii:Ee);for(const o of[-1.16,1.16])e.box(2.38,.134,.08,0,.324,o,Ee);for(const o of[-1.155,1.155]){e.box(.09,.134,2.25,o,.324,0,Ee);for(const a of[-.75,.75]){const s=new j2(.065,.26,3,8).rotateX(Math.PI/2);e.add(s.translate(o*1.034,.305,a),de)}}for(const o of[-.225,.225])wt(e,[[o,.427,.83],[o,.74,.83],[o,.84,.92],[o,.84,1.13],[o,.74,1.27],[o,-.53,1.27]],.023,bt,6);for(const o of[-.37,-.1,.17,.44])je(e,[-.225,o,1.27],[.225,o,1.27],.024,te,5);Ka(e,.98,.43,-.94),Ka(e,-.98,.43,.77,.86);for(let o=0;o<3;o++){const a=new ys(.095+o*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);e.add(a.translate(.79,.438,-.68),Vr)}wt(e,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,Vr,5)}const Vl={runabout:Vh,pontoon:Kh,fishing:jh,rowboat:L0,jetski:Jh,kayak:$h,canoe:t3,paddleboard:e3,sailboat:o3,cruiser:Qh,rowed:e=>L0(e,!1),pile:s3,lift:n3,canopy:i3,raft:l3,buoy:r3,tackle:a3,stone(e){const t=new la(1,4),o=t.attributes.position,a=new Map;e.add(t,{c:"#9e9585",s:7,m:_e});const s=t.attributes.color,r=new st("#766f63"),n=new st("#c8bdab"),i=[];for(let c=0;c<o.count;c++){const h=o.getX(c),u=o.getY(c),d=o.getZ(c),p=.94+.09*Math.sin(3*h+2*u-.7*d)+.065*Math.sin(4*d-3*u)+.033*Math.cos(6*h+4*d),v=Math.min(u*p,.72+.17*h-.19*d);o.setXYZ(c,h*p*.91+.15*u,v*.59-.12*h+.035*d,d*p*.69+.09*h*u);const g=.5+.5*Math.sin(19*u+8*h+2*Math.sin(3*d+2*h)),x=r.clone().lerp(n,.16*g+.28*g**6);s.setXYZ(c,x.r,x.g,x.b);const m=[h,u,d].map(b=>Math.round(b*1e5)).join(",");i.push(m),a.has(m)||a.set(m,new _)}t.computeVertexNormals();const f=t.attributes.normal,l=new _;for(let c=0;c<f.count;c++)a.get(i[c]).add(l.fromBufferAttribute(f,c));for(let c=0;c<f.count;c++)l.fromBufferAttribute(f,c).lerp(a.get(i[c]).normalize(),.88).normalize(),f.setXYZ(c,l.x,l.y,l.z)},reeds(e){F0(e,34,.62,1.5,.02,"#46561f","#76803a",3);for(let t=0;t<7;t++){const o=t*2.4,a=.12+.35*(t*37%10/10),s=Math.cos(o)*a,r=Math.sin(o)*a,n=1.28+.29*(t*5%7/6),i=.08+.15*(t%3),f=l=>[s*(1+l*i),n*l,r*(1+l*i)];e.bar(f(0),f(1.05),.006,{c:"#7d8446",m:oe},3),e.bar(f(.82),f(1),.019,{c:t%3?"#573b22":"#815435",m:oe},5,!0)}},cordgrass(e){F0(e,42,.8,.95,.018,"#566326","#8e8a4a",3)},lily(e){for(let t=0;t<9;t++){const o=t*2.39996,a=.16+.2*Math.sqrt(t)*.95,s=.15+.07*(t*53%10/10),r=new Cs(s,10,.3,Math.PI*2-.5),n=r.attributes.position;for(let f=1;f<n.count;f++)n.setZ(f,.005+.007*Math.sin(f*2.1+o)+(f===1||f===n.count-1?.018:0));r.computeVertexNormals(),r.applyMatrix4(new be().makeRotationX(-Math.PI/2).premultiply(new be().makeRotationY(o*1.7)).premultiply(new be().makeTranslation(Math.cos(o)*a,.004*t%.015,Math.sin(o)*a))),e.add(r,{c:t%3?"#4d7a35":"#5f8a3e",m:oe});const i=r.attributes.color;i.setXYZ(0,i.getX(0)*.55,i.getY(0)*.67,i.getZ(0)*.55)}for(let t=0;t<5;t++){const o=t*2*Math.PI/5,a=new ja(1,4,2).scale(.03,.078,.038).rotateZ(-.82).rotateY(-o);e.add(a.translate(.2+Math.cos(o)*.05,.067,.1+Math.sin(o)*.05),{c:"#efe6ea",m:oe})}e.ball(.2,.08,.1,.035,{c:"#e7bd4c",m:oe},5,4)}};function F0(e,t,o,a,s,r,n,i){const f=[],l=[],c=[],h=new st(r),u=new st(n),d=new st("#b99a56"),p=new st;for(let g=0;g<t;g++){const x=g*2.39996,m=o*Math.sqrt((g+.5)/t),b=Math.cos(x)*m,w=Math.sin(x)*m,y=a*(.62+.38*(g*71%17/17)),M=.18+.3*(g*29%11/11),S=x+g,A=f.length/3,k=g%7===2,z=k?d:u;for(let T=0;T<=i;T++){const R=T/i,C=M*R*R*y*(k?1.1:.6),P=s*(1-R*.92),O=b+Math.cos(S)*C,B=w+Math.sin(S)*C;if(p.lerpColors(h,z,R),f.push(O-Math.sin(S)*P,y*R,B+Math.cos(S)*P,O+Math.sin(S)*P,y*R,B-Math.cos(S)*P),l.push(p.r,p.g,p.b,p.r,p.g,p.b),T<i){const L=A+T*2;c.push(L,L+1,L+2,L+1,L+3,L+2)}}}const v=new we;v.setAttribute("position",new Le(f,3)),v.setAttribute("normal",new Le(f.flatMap((g,x)=>x%3===0?[g*.5,.86,f[x+2]*.5]:[]),3)),v.setIndex(c),e.add(v,{c:"#ffffff",m:oe}),e.parts.at(-1).setAttribute("color",new Le(l,3))}const c3={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,tackle:135,stone:150,reeds:150,cordgrass:150,lily:110},li=new Set(["runabout","pontoon","fishing","rowboat","jetski","kayak","canoe","paddleboard","sailboat","cruiser"]),jl=new Map;function Kl(e){const t=new Tt;return Vl[e](t),(li.has(e)||e==="rowed")&&jl.set(e,t.lids??[]),t}function f3(e){return Kl(e).build()}function h3(e){const t=jl.get(e)??Kl(e).lids??[],o=[],a=[];for(const r of t){if(r.length<2)continue;const n=o.length/3;for(const[i,f,l]of r)o.push(-i,f,l,i,f,l);for(let i=0;i+1<r.length;i++){const f=n+i*2;a.push(f,f+2,f+1,f+1,f+2,f+3)}}if(!a.length)return null;const s=new we;return s.setAttribute("position",new Le(o,3)),s.setIndex(a),s}function d3(e){return ma(new en({colorWrite:!1,side:Ke}),e)}function u3(e){const t=Ol(),o=t.onBeforeCompile;return t.side=Ke,t.onBeforeCompile=(a,s)=>{o(a,s),a.uniforms.uFloat=e,a.uniforms.uFloatIce=ee.uIce,a.fragmentShader=a.fragmentShader.replace("diffuseColor.rgb=c;",`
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
      diffuseColor.rgb=c;`),a.vertexShader=a.vertexShader.replace("attribute vec2 aVariant;","attribute vec2 aVariant;uniform float uFloat,uFloatIce;").replace("vTone*=instanceColor;","vTone=uv.x>6.5?color*instanceColor:color;").replace("if (uv.x>.5) vTone=","if (uv.x>.5 && uv.x<6.5) vTone=").replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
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
        #include <project_vertex>`)},t.customProgramCacheKey=()=>"water-float",t}function p3(e){const t=new Map,o={};for(const a of Object.keys(Vl)){const s=c3[a];if(!s)continue;t.has(s)||t.set(s,ma(u3(e),s,t));const r=f3(a),n=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(a),i=li.has(a)?h3(a):null;i&&!t.has("lid"+s)&&t.set("lid"+s,d3(s)),o[`${li.has(a)?"boat":"water"}.${a}`]=i?{parts:[{geometry:r,material:t.get(s),castShadow:n},{geometry:i,material:t.get("lid"+s),castShadow:!1,renderOrder:.5}],range:s}:{geometry:r,material:t.get(s),range:s,castShadow:n}}return o}function v3(e,{mirror:t=!1}={}){return{waterDock:Jt(Wl(),"deck"),waterDeep:Ei(e,{deep:!0,mirror:t}),bedDeep:Wh(),poolShell:new ct({color:"#8fb9c2"})}}function _a(e,t,o=!1){if(!o){const a=at([[e*1.2,-.29],[e*1.14,.08]],N.concrete,8,0,"top"),s=at([[e*.79,.126],[e*.79,.174,N.iron],[e*.68,.21],[e*.66,.47],[e*.49,.56]],t,8,0,"top"),r=[];for(const n of[-1,1])for(const i of[-1,1])r.push(at([[.021,.128],[.021,.157]],N.iron,5,0,"top").translate(n*e*.68,0,i*e*.68));return[a,s,...r,j(e*1.72,.05,e*1.72,t,0,.103,0),j(e*.57,.19,.021,N.iron,0,.333,e*.642),$i(e*.49,.168,t,0,.333,e*.642+.012),$i(.025,.015,N.black,0,.393,e*.642+.014)]}return[at([[e*1.2,-.29],[e*1.14,.08]],N.concrete,8,0,"top"),j(e*1.72,.05,e*1.72,t,0,.103,0),...[-1,1].flatMap(a=>[-1,1].map(s=>Ho(.023,N.iron,0,0,0,6).rotateX(-Math.PI/2).translate(a*e*.68,.13,s*e*.68))),at([[e*.72,.126],[e*.69,.48],[e*.49,.56]],t,8,0,"open"),j(e*.64,.19,.022,N.steel,0,.31,e*.66)]}function g3(e,t,o){const a=at([[.13,0],[.18,.046],[.12,.12]],N.steel,6,0,"top").scale(1,1,1.85),s=at([[.075,-.065],[.14,0]],N.lens,6,0,"both").scale(1,1,1.55);return[a,s].map(r=>r.scale(o,o,o).translate(0,e,t))}function Ql(e,t,o=1,a=!0){const s=at([[.16,0],[.215,.045,N.dark],[.21,.105],[.145,.17,N.galv],[.05,.185]],N.steel,10).scale(.94,1,1.82),r=at([[.065,-.075],[.135,-.048],[.152,.004,"#bfbbab"]],N.lens,10,a?5:0).scale(.94,1,1.46);return[s,r].map(n=>n.scale(o,o,o).translate(0,e+.035,t))}function N0(e,t,o=!1){const a=e-.55,s=[..._a(.235,N.galv),Oe(.114,.069,a-.43,N.galv,0,.48,0,10,0,!0),Ds([[0,a-.03,0],[0,a+.19,.14],[0,e+.08,t*.61],[0,e+.09,t-.12]],.054,N.galv,5,7)];return o?[...s,Mo(Br(.38,.12,.034),.82,N.steel,0,e+.075,t),j(.31,.035,.62,N.lens,0,e+.002,t,0,5),...[-.19,0,.19].map(r=>j(.38,.021,.035,N.dark,0,e+.135,t+r))]:[...s,...Ql(e,t)]}function m3(){return[..._a(.16,N.dark),Oe(.073,.046,4.42,N.dark,0,.49,0,8,0,!0),at([[.05,4.86],[.13,4.94],[.15,4.98]],N.dark,6),Oe(.123,.19,.36,N.lens,0,5.15-.18,0,6,5,!0),...Array.from({length:6},(t,o)=>{const a=o*Math.PI/3,s=Math.sin(a),r=Math.cos(a);return Ne([s*.124,4.97,r*.124],[s*.19,5.33,r*.19],.014,N.dark,4)}),at([[.219,5.328],[.228,5.356,"#786649"],[.083,5.495],[.035,5.51],[.016,5.56,"#98805a"]],N.dark,6)]}function x3(){const e=[Oe(.31,.295,1.12,N.concrete,0,-.36,0,12),j(.28,.045,.28,N.steel,0,.783,0),j(.16,7.13,.16,N.dark,0,4.356,0),j(.077,.24,.013,N.steel,0,1.08,.081),j(1.63,.095,.093,N.dark,0,7.916,0)];for(const t of[-.78,.78])e.push(Mo(Br(.44,.15,.03),.55,N.dark,t,7.89,0),j(.36,.035,.45,N.lens,t,7.81,0,0,5),...[-.13,0,.13].map(o=>j(.39,.023,.025,N.steel,t,7.974,o)));return e}function b3(){const e=[..._a(.32,N.galv),Oe(.19,.116,15.25,N.galv,0,.47,0,10,0,!0),j(3.14,.13,.16,N.steel,0,15.64,0)];for(const t of[-1.21,-.61,0,.61,1.21])e.push(Ne([t,15.64,0],[t,15.81,.045],.046,N.iron,5),nt(j(.52,.41,.18,N.dark),t,15.838,.114,.41,t*.1),nt(j(.445,.325,.015,N.lens,0,0,.094,0,5),t,15.838,.114,.41,t*.1));return e}function w3(){const e=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]],t=new Je(1,1,1,7,e.length-1,!0).rotateZ(Math.PI/2),o=t.attributes.position;for(let i=0;i<o.count;i++){const[f,l,c]=e[Math.round((.5-o.getX(i))*(e.length-1))];o.setXYZ(i,-f,l+o.getY(i)*c,o.getZ(i)*c)}t.computeVertexNormals();const a=Ai(t,N.galv,9),s=Ds([[0,5.99,0],[0,6.55,.14],[0,6.91,.76],[0,6.91,1.59]],.066,N.galv,4,5),{position:r,normal:n}=s.attributes;for(let i=0;i<r.count;i++){const f=.029*Math.min(1,Math.max(0,r.getZ(i)/1.59));r.setXYZ(i,r.getX(i)-n.getX(i)*f,r.getY(i)-n.getY(i)*f,r.getZ(i)-n.getZ(i)*f)}return[..._a(.29,N.dark,!0),at([[.153,.47],[.143,1.26,N.dark],[.095,6.13]],N.galv,8,0,"open"),a,Oe(.13,.128,.25,N.dark,0,5.61,0,8),s,...g3(6.82,1.68,1.1),j(.43,.45,.26,N.dark,.2,2.94,.13),yo(.355,.365,21,.2,2.94,.265),j(.43,.045,.18,N.black,.2,3.167,.31),j(.12,.23,.065,N.yellow,0,1.06,.15),Ho(.036,N.edge,0,1.045,.185),j(.4,.83,.27,N.steel,-.12,1.8,-.16),nf(.35,.74,.02,N.galv,-.12,1.8,-.306,"rludb")]}function y3(){const e=[Mo(Br(.635,1.345,.082),.026,"#353c3b",0,0,-.11),Mo(Br(.372,1.108,.053),.245,"#ad7727"),Ne([0,.5,0],[0,.72,0],.047,N.steel,6),j(.15,.07,.14,N.galv,0,.696,0)];for(const[t,o]of[[.35,1],[0,2],[-.35,3]]){e.push(Ho(.162,N.black,0,t,.125,12),Ho(.14,"#252b2b",0,t,.135,14,o));const a=new Je(.159,.164,1,7,1,!0,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2),s=a.attributes.position;for(let i=0;i<s.count;i++)s.setZ(i,s.getZ(i)>0?.115+.18*(s.getY(i)/.164+1)*.5:0);a.computeVertexNormals();const r=Ai(a,N.black),n=r.clone().scale(-1,1,1);e.push(r.translate(0,t,.131),n.translate(0,t,.131))}return e}function M3(){return[..._a(.16,N.dark,!0),Oe(.074,.062,3.17,N.galv,0,0,0,7),j(.49,.5,.24,N.dark,0,2.71,.15),yo(.405,.415,21,0,2.71,.277),j(.48,.04,.22,N.black,0,2.97,.32),j(.12,.22,.07,N.yellow,0,1.07,.09),Ho(.038,N.edge,0,1.07,.13)]}function k3(){return[..._a(.28,N.dark,!0),Oe(.154,.092,6.95,N.galv,0,0,0,8),Oe(.13,.13,.16,N.dark,0,6.42,0,8),Oe(.12,.12,.08,N.steel,0,6.94,0,8)]}function _s({arms:e=!0,can:t=!1}={}){const o=[Oe(.174,.103,10.62,"#82786c",0,-.52,0,9),j(.09,.12,.27,N.steel,0,7.62,0),j(.07,.09,.28,N.iron,0,6.6,0),j(.07,.11,.3,N.iron,0,6.26,0),Ne([-.13,-.2,0],[-.13,7.52,0],.02,N.steel,4)],a=(s,r)=>o.push(at([[.044,r-.135],[.067,r-.09],[.041,r-.063],[.051,r-.039],[.037,r-.002]],"#8a9c90",4,0,"top").translate(s,0,0));if(e){o.push(j(2.52,.14,.145,"#7b7063",0,9.105,0),...[-1,1].map(s=>Ne([0,8.53,.04],[s*.83,9.1,.045],.022,N.steel,4)));for(const s of[-1.1,-.45,.45,1.1])a(s,9.305)}else o.push(Oe(.03,.03,.18,N.iron,0,10.08,0,5)),a(0,10.36);return t&&o.push(at([[.194,8.02],[.222,8.05],[.216,8.72],[.237,8.75],[.225,8.79]],"#9fa69d",7,0,"top").translate(.34,0,0),j(.18,.55,.1,N.steel,.15,8.42,0),Oe(.04,.032,.16,N.iron,.34,8.78,0,6),Ne([.34,8.95,0],[.05,e?9.1:10.1,0],.011,N.black,3),Ne([.42,8.5,.1],[.04,7.62,.1],.013,N.black,3)),o}function S3(){return[Ds([[0,7.14,.1],[0,7.46,.5],[0,7.72,1.2],[0,7.74,1.86]],.032,N.galv,5,5),j(.1,.3,.05,N.steel,0,7.14,.13),...Ql(7.62,2.02,.72)]}function A3(){return[Ne([0,8.85,.08],[0,-.15,3.9],.012,N.steel,4),Ne([0,2.3,2.84],[0,.1,3.79],.028,"#c6a854",5)]}function z3(){const e=[];for(const t of[-1,1])for(const o of[-1,1])e.push(j(.42,.56,.42,N.concrete,t*2.4,-.14,o*2.4),Ne([t*2.4,.08,o*2.4],[t*.34,27,o*.34],.11,N.galv,5));for(const[t,o]of[[.1,5],[5,10],[10,15],[15,20],[20,25]]){const a=2.4-2.06*t/27,s=2.4-2.06*o/27;for(const[r,n,i,f]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])e.push(Ne([r*a,t,n*a],[i*s,o,f*s],.068,N.galv,4))}for(const[t,o]of[[21,5.5],[25,4]]){e.push(j(o*2,.16,.2,N.galv,0,t,0));for(const a of[-1,1])e.push(Ne([a*.64,t-1.56,0],[a*o,t,0],.084,N.galv,4),Oe(.094,.08,.63,N.iron,a*(o-.12),t-.64,0,6))}return e}function T3(e){return{"lamp.street":e(N0(8.75,2.2),420),"lamp.highway":e(N0(11.9,3,!0),520),"lamp.residential":e(m3(),260),"lamp.lot":e(x3(),380),"lamp.flood":e(b3(),600),"signal.mast":e(w3(),420),"signal.head":e(y3(),420),"signal.span":e(k3(),420),"signal.walk":e(M3(),320),"pole.line":e(_s(),430),"pole.utility":e(_s({can:!0}),430),"pole.single":e(_s({arms:!1}),430),"pole.tap":e(_s({arms:!1,can:!0}),430),"pole.arm":e(S3(),430),"pole.guy":e(A3(),160,!1),pylon:e(z3(),1200)}}function R3(){const e=[j(1.92,.12,.12,N.galv,0,.39,-1.62),j(.13,.12,1.55,N.steel,0,.45,3.31),j(.16,.15,.28,N.black,0,.49,4.02),j(.08,.61,.09,N.galv,0,.76,2.64),Ne([-.99,.31,0],[.99,.31,0],.07,N.iron)];for(const a of[-1,1])e.push(j(.1,.14,3.15,N.galv,a*.78,.41,-.08),Ne([a*.78,.41,1.47],[0,.45,3.12],.075,N.galv,4),Ne([a*.84,.31,0],[a*1.06,.31,0],.31,N.rubber,12,.31,!1),Ne([a*1.06,.31,0],[a*1.08,.31,0],.17,N.edge,8,.17,!1),j(.3,.065,.87,N.steel,a*.95,.67,0),j(.2,.12,.07,N.red,a*.82,.44,-1.71),j(.11,.15,3.1,N.wood,a*.45,.55,-.04));const t=[[-.8,-1.54],[.8,-1.54],[.8,1.1],[.58,1.96],[0,2.56],[-.58,1.96],[-.8,1.1]],o=(a,s,r,n)=>nt(Mo(a,s,n),0,r,0,Math.PI/2);e.push(o(t,.49,.86,"#e3e3d9"),o(t,.07,1.14,N.blue),o(t.map(([a,s])=>[a*.89,s*.91]),.022,1.18,N.dark));for(const a of[-1,.19,1.26])e.push(j(1.46,.09,.35,N.edge,0,1.23,a));return e}function L3(e){const t=(h,u,d,p,v,g)=>[j(h+.055,u+.066,.115,N.dark,p,v,g-.059),yo(h,u,d,p,v,g)],o=[];for(const h of[-1.22,1.22])o.push(Ne([h,-.51,-2.39],[h,2.46,-2.39],.037,N.galv,4),nt(Mo([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,N.galv),h,0,0,0,-Math.PI/2),Ne([h,.47,-2.39],[h,.47,2.4],.027,N.galv,4));o.push(Ne([-1.22,.98,2.38],[1.22,.98,2.38],.035,N.galv,4),Ne([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,N.galv,4),...t(1.5,.42,ho.corral,0,2.23,-2.32),yo(1.5,.42,ho.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));const a=-.4,s=.49,r=[[-.41,.94],[.38,.855],[.3,.58],[-.32,.58]];for(const h of[-1,1]){const u=a+h*s/2,d=e0(r,31,0,0,0);o.push(nt(d,u,0,0,0,-Math.PI/2),nt(e0(r.map(([v,g])=>[-v,g]),31,0,0,0),u,0,0,0,Math.PI/2));const p=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];o.push(nt(Mo(p,.033,N.steel),u,0,0,0,-Math.PI/2));for(const v of[-.39,.32])o.push(nt(at([[.078,0],[.078,.041]],N.rubber,5,0,"top"),u,.075,v,0,0,-h*Math.PI/2))}for(const[h,u,d]of[[-.41,.94,-.32],[.38,.855,.3]]){const p=yo(s,u-.58,31,0,0,0),v=p.attributes.position;for(let g=0;g<v.count;g++)v.getY(g)<0&&v.setZ(g,d-h);p.computeVertexNormals(),o.push(p.clone().scale(-1,1,1).translate(a,(u+.58)/2,h),p.translate(a,(u+.58)/2,h))}o.push(Ne([a-.28,.94,-.41],[a+.28,.94,-.41],.028,N.red,4,.028,!0));const n=[],i=(h,u,d,p)=>{const v=Math.hypot(d-h,p-u),g=-Math.atan2(p-u,d-h);n.push(nt(j(v,1.62,.05,"#8a7358"),(h+d)/2,.95,(u+p)/2,0,g),nt(j(v,.07,.09,"#6d5a45"),(h+d)/2,1.78,(u+p)/2,0,g),nt(j(.12,1.95,.12,"#6d5a45"),h,.9,u,0,g))};i(-1.95,1.6,-1.95,-1.6),i(-1.95,-1.6,1.95,-1.6),i(1.95,-1.6,1.95,1.6),i(-1.95,1.6,-.1,1.62),i(1.95,1.6,1.15,3.2),n.push(j(3.9,.62,3.3,N.concrete,0,-.26,0),nt(Mo([[-.72,.18],[.62,.18],[.72,1.05],[-.72,1.38]],1.82,"#2f5a45"),0,0,-.45,0,-Math.PI/2),j(1.94,.09,.09,"#264a39",0,1.05,.27),...[-.47,.47].map(h=>nt(j(.88,.035,1.42,N.black),h,1.27,-.46,.225)),...[-.99,.99].map(h=>j(.14,.17,.9,"#264a39",h,.86,-.45)));const f=[j(2.7,.06,5.5,"#cfcdc4",0,2.42,-.1),j(2.7,.2,.05,"#8f8b80",0,2.36,-2.86),j(2.7,.2,.05,"#8f8b80",0,2.36,2.66),...[-1.7,1.5].map(h=>j(2.7,.14,.07,N.steel,0,2.32,h)),j(.13,2.6,.13,"#8f8b80",1.35,1.1,2),j(.09,.18,4.6,"#8f8b80",1.35,2.22,0)],l=[j(2.5,.3,.62,N.concrete,0,0,0),j(2.36,1.05,.4,"#8a5b49",0,.62,0),j(2.56,.1,.56,"#b8ad98",0,1.2,0),...[-1.06,1.06].map(h=>j(.34,1.5,.5,"#8a5b49",h,.72,0)),yo(1.6,.86,ho.leasing,0,.66,.206),yo(1.6,.86,ho.leasing,0,0,0).rotateY(Math.PI).translate(0,.66,-.206)],c=nt(Mo([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,"#b5b2a6"),0,0,0,0,Math.PI/2);return{"flats.pen":e(n,190),"flats.carport":e(f,420),"flats.sign":e(l,210),"lot.accessible":e([lf(1.92,!0),j(.31,.46,.017,N.galv,0,1.75,.006),yo(.31,.46,ho.accessible,0,1.75,.016),at([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],N.yellow,8).translate(0,0,-.03)],120),"lot.stop":e([c,...[-.68,.68].map(h=>Oe(.019,.019,.009,N.iron,h,.145,0,6)),...[-.46,.46].map(h=>nt(j(.24,.009,.057,"#d5ba71"),h,.103,.094,1.13))],95,!1),"lot.trailer":e(R3(),190,!1),"lot.corral":e(o,170),"lot.menu":e([j(2.62,.42,.58,N.concrete,0,-.12,-.1),...[-.95,.95].map(h=>j(.13,1.05,.14,N.dark,h,.58,-.1)),...[-.88,0,.88].flatMap((h,u)=>t(.79,1.33,u===2?ho.special:ho.menu,h,1.66,.02)),j(2.76,.075,.46,N.dark,0,2.385,-.025),j(2.61,.091,.12,N.steel,0,1.18,-.164)],190),"lot.speaker":e([j(.49,.27,.43,N.concrete,0,-.075,0),j(.3,1.3,.23,N.dark,0,.71,0),nt(j(.352,.052,.3,N.black),0,1.39,0,-.09),j(.24,.32,.018,"#606a6c",0,1.12,.122),...[0,1,2,3,4].map(h=>j(.177,.014,.013,N.black,0,1.03+h*.042,.137)),Ho(.03,N.edge,.072,.854,.118,8),j(.151,.08,.016,"#6f8a89",0,.723,.122)],120),"lot.clearance":e([Oe(.135,.13,.42,N.concrete,0,-.3,0),Oe(.082,.07,3,N.yellow,0,.095,0),Ne([0,3.02,0],[2.9,3.02,0],.055,N.yellow,8,.048,!1),Ne([0,2.64,0],[.57,3.02,0],.03,N.yellow,5),...[.7,2.2].map(h=>Ne([h,3,0],[h,2.82,0],.011,N.iron,4)),...t(2,.18,ho.clearance,1.45,2.735,.042)],170),"lot.air":e([j(1.08,.39,.71,N.concrete,0,-.113,0),j(.6,1.32,.41,"#a3aba9",0,.756,0),j(.65,.106,.46,N.red,0,1.468,0),yo(.445,.4,ho.air,0,1.19,.208),Ho(.082,N.edge,0,.802,.207,10),Ho(.062,"#344545",0,.802,.209,10),Ds([[.29,.96,.08],[.48,.76,.17],[.47,.31,.2],[.34,.29,.2],[.31,.76,.16]],.024,N.black,7,5),Ds([[-.29,1,.08],[-.47,.72,.18],[-.48,.27,.2],[-.35,.28,.2],[-.31,.72,.15]],.031,N.rubber,7,5)],130),"lot.bollard":e([Oe(.134,.127,.26,N.concrete,0,-.22,0,10),at([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],N.yellow,10),Oe(.087,.087,.055,"#eee2ac",0,.84,0,10,0,!0)],130)}}const $a=e=>!!e?.length&&e.every(t=>/^(left|sharp_left|reverse)$/.test(t)),ko=e=>e.phase??e.signal.phase,Yl=e=>ol(String(e))%1e3/1e3,ci=(e,t)=>(e%t+t)%t,Bs=e=>e.green+e.yellow+e.clear,jr=e=>e.reduce((t,o)=>t+Bs(o),0),D0=[0,1].map(e=>({phase:e,left:!1,green:16,yellow:3.6,clear:1.6}));let Zl=new Map;function C3(e){const t=[];for(const o of[0,1]){const a=e.filter(l=>ko(l)===o&&!l.inner);let s=1,r=9,n=0;for(const l of a)s=Math.max(s,l.count||1),r=Math.max(r,l.speed||0),n=Math.max(n,l.aadt||0);const i=r>17?2:1.6;a.some(l=>$a(l.turns))&&t.push({phase:o,left:!0,green:s>=3?8:6,yellow:3,clear:i});const f=Math.min(30,12+2*(s-1)+(o?0:3)+Math.round(Math.min(5,n/6e3)));t.push({phase:o,left:!1,green:f,yellow:r>17?4.5:r>12?3.8:3,clear:i})}return t}function Xl(e,t){let o=ci(t+Yl(e.node)*e.cycle,e.cycle);for(e.i=0;e.i<e.stages.length-1&&o>=Bs(e.stages[e.i]);)o-=Bs(e.stages[e.i++]);e.since=t-o,e.green=e.stages[e.i].green}function F3(e,t){(t<e.time||t-e.time>2*e.cycle)&&Xl(e,t),e.time=t;let o=e.stages[e.i];for(;t>=e.since+e.green+o.yellow+o.clear;){e.since+=e.green+o.yellow+o.clear;for(let s=0;s<e.stages.length;s++){++e.i===e.stages.length&&(e.i=0,e.pending&&(e.stages=e.pending,e.cycle=jr(e.stages),e.pending=null));const r=e.stages[e.i];if(!r.left&&e.calls[r.phase]>0||P0(e,r,r.left?30:48)||!Rn(e,r))break}o=e.stages[e.i],e.green=o.green,o.left||(e.green=Math.max(e.green,e.calls[o.phase]),e.calls[o.phase]=0)}e.stage=o;const a=t-e.since;if(a>=e.green-2&&a<e.green&&e.green<o.green+(Rn(e,o)?6:40))for(const s of e.lanes){if(ko(s)!==o.phase||$a(s.turns)!==o.left)continue;const r=s.cars[0];if(r&&s.length-r.s<Math.max(18,r.v*2.5)&&(r.v>1||s.cars.length>1)){e.green+=2;break}}else a>=(o.left?4:8)&&a<e.green-1&&t>(e.walk??0)&&Rn(e,o)&&!P0(e,o,48)&&(e.green=a);e.color=a<e.green?"green":a<e.green+o.yellow?"yellow":"red"}const Jl=(e,t)=>ko(e)===t.phase&&$a(e.turns)===t.left,P0=(e,t,o)=>e.lanes.some(a=>a.cars?.length&&!a.inner&&Jl(a,t)&&a.cars.some(s=>a.length-s.s<Math.max(o,s.v*4))),Rn=(e,t)=>e.lanes.some(o=>o.cars?.[0]&&o.cars[0].v<1&&o.length-o.cars[0].s<22&&!o.inner&&!Jl(o,t));function _l(e,t,o){return e.stage.phase===t&&e.stage.left===o?e.color:"red"}function N3(e,t,o,a,s){const r=Zl.get(e),n=r?.stages??D0,i=r?.cycle??jr(D0);let f=ci(o+Yl(e)*i,i),l=0;if(r&&o>=r.since)if(f=o-r.since,l=r.i,f>=r.green+r.stage.yellow+r.stage.clear)f=ci(f-r.green-r.stage.yellow-r.stage.clear,i),l=(l+1)%n.length;else return r.stage.phase!==t||r.stage.left!==a?"red":f<r.green?"green":f<r.green+r.stage.yellow?"yellow":"red";for(;f>=Bs(n[l]);)f-=Bs(n[l]),l=(l+1)%n.length;const c=n[l];return c.phase!==t||c.left!==a?s?0:"red":f<c.green?"green":f<c.green+c.yellow?"yellow":"red"}const D3=(e,t,o,a=!1)=>N3(e,t,o,a,!1),gp=e=>!!e.inner&&!!e.controller?.stage&&!(e.controller.stage.phase===ko(e)&&!e.controller.stage.left&&e.controller.color!=="red");function mp(e,t){const o=e.controller,a=$a(e.turns);return e.inner&&o?"green":o&&o.time===t?_l(o,ko(e),a):D3(e.signal.node,ko(e),t,!!o&&a)}function P3(e){const t=new Map([...e.keys()].map(s=>[s,s])),o=s=>{for(;t.get(s)!==s;)s=t.get(s);return s};for(const s of e.values())for(const r of s)if(r.phase=void 0,r.inner=void 0,!(r.length>48)){for(const n of r.prevLanes??[])for(const i of n.isLink?n.prevLanes:[n])if(i.signal&&i.control==="signal"&&i.signal.node!==r.signal.node){r.inner=!0;const f=o(i.signal.node),l=o(r.signal.node);f!==l&&(f<l?t.set(l,f):t.set(f,l))}}const a=s=>{let r=0,n=0;for(const i of s){const f=i.points.at(-2),l=i.points.at(-1),c=2*Math.atan2(l[2]-f[2],l[0]-f[0]),h=i.signal.phase?-1:1;r+=h*Math.cos(c),n+=h*Math.sin(c)}return[r,n]};for(const[s,r]of[...e]){const n=o(s);if(n===s)continue;const i=a(e.get(n)),f=a(r),l=i[0]*f[0]+i[1]*f[1]<0;for(const c of r)c.phase=l?1-c.signal.phase:c.signal.phase;(e.get(n).more??=[]).push(...r),e.delete(s)}for(const s of e.values())if(s.more&&(s.push(...s.more),s.every(r=>r.inner)))for(const r of s)r.inner=void 0}function xp(e){const t=new Map,o={};let a=-1,s=0;function r(l){const c=new Map;for(const h of e.list)if(h.signal&&h.control==="signal"){const u=h.signal.node;c.has(u)||c.set(u,[]),c.get(u).push(h)}P3(c);for(const h of t.keys())c.has(h)||t.delete(h);for(const[h,u]of c){let d=t.get(h);const p=C3(u);d?d.pending=p:(d={node:h,stages:p,cycle:jr(p),calls:[0,0],time:l},t.set(h,d),Xl(d,l)),d.lanes=u;for(const v of u){v.controller=d;const g=p.find(m=>m.phase===ko(v)&&m.left===$a(v.turns))??p[0],x=1800*Math.max(1,g.green-1)/jr(p);v.signalCapacity!==x&&(v.demandKey=null),v.signalCapacity=x}}a=e.rebuilt,s++}function n(l){a!==e.rebuilt&&r(l),Zl=t;for(const c of t.values())F3(c,l)}function i(l,c,h,u,d,p=1.2){let v=null,g=12;for(const y of e.nearby(l+h*d/2,c+u*d/2,25)){if(!y.controller||(e.at(y,y.stopAt||y.length,o),Math.abs(o.dx*h+o.dz*u)>.65))continue;const M=Math.max(0,Math.min(d,(o.x-l)*h+(o.z-c)*u)),S=Math.hypot(o.x-l-h*M,o.z-c-u*M);S<g&&(g=S,v=y)}if(!v)return!0;const x=v.controller,m=1-ko(v),b=x.time-x.since,w=d/Math.max(.75,p)+1;return _l(x,m,!1)==="green"&&b<6&&x.green-b>=w?(x.walk=Math.max(x.walk??0,x.time+w),!0):(x.calls[m]=Math.max(x.calls[m],Math.min(45,Math.ceil(w)+6)),!1)}function f(){t.clear(),a=-1}return{nodes:t,update:n,canCross:i,clear:f,get revision(){return s}}}const fa=64,Kr=fa*fa,fi=12,wo=new Float32Array(Kr*4),Oi=new co(wo,fa,fa,ht,pa);Oi.needsUpdate=!0;let E0,B0;function bp(e){let t=!1;if(E0!==e||B0!==e.revision){wo.fill(0),t=!0,E0=e,B0=e.revision;for(const o of e.nodes.values()){o.heads=[];const a=new Map;for(const s of o.lanes){const r=ol(s.signal.node+"|"+s.edge);let n=a.get(r);if(!n){const i=r&65535,f=(r>>>16)+1;let l=0;for(;l<fi&&wo[4*((i+l)%Kr)+1];)l++;if(l===fi)continue;const c=4*((i+l)%Kr);wo[c]=i,wo[c+1]=f,n={row:c,phase:ko(s),allLeft:!0},a.set(r,n),o.heads.push(n)}$a(s.turns)?wo[n.row+2]|=1<<s.index:n.allLeft=!1}for(const s of o.heads)s.allLeft&&(wo[s.row+2]|=32)}}for(const o of e.nodes.values())for(const a of o.heads){const r=(a.phase!==o.stage.phase||o.color==="red"?1:o.color==="green"?3:2)*(o.stage.left?-1:1);wo[a.row+3]!==r&&(t=!0,wo[a.row+3]=r)}t&&(Oi.needsUpdate=!0)}const E3=`
if (uv.x == -1. && uv.y>.5 && uv.y<4. && aVariant.x>=8.) {
  float lane=mod(aVariant.x,8.);
  float hi=floor(aVariant.x/8.);
  vKind=vec2(0.,-1.);
  for (int i=0;i<${fi};i++) {
    float slot=mod(aVariant.y+float(i),${Kr}.);
    vec2 at=vec2(mod(slot,${fa}.),floor(slot/${fa}.));
    vec4 row=texture2D(uSignals,(at+.5)/${fa}.);
    if (row.y==0.) break;
    if (row.y!=hi || row.x!=aVariant.y) continue;
    bool arrow=mod(floor(row.z/exp2(lane)),2.)>.5;
    vKind=vec2(arrow?1.:0.,arrow==(row.w<0.)?-abs(row.w):-1.);
    break;
  }
}`;function B3(){const e=cf(),t=new fo({vertexColors:!0,roughness:.55,metalness:.15});t.onBeforeCompile=r=>{r.uniforms.atlas={value:e},r.uniforms.clock=o,r.uniforms.uSignals={value:Oi},r.uniforms.uNight=ee.uNight,r.uniforms.uPixel=ee.uPixel,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
`+ti+`uniform highp sampler2D uSignals;varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;attribute vec2 aVariant;
#ifdef WIRE
uniform float uPixel;varying float vWire;
#endif`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef WIRE
        {
          // A band that turns to the eye (from above it would be seen on edge) and is never thinner than a pixel, or it would break into dashes
          // that run along it as one moves: it is drawn as faint as it is thin instead. uv.y: half its thickness, + one side, - the other.
          vec3 core=vec3(position.x,position.y-uv.y,position.z),away=cameraPosition-(modelMatrix*instanceMatrix*vec4(core,1.)).xyz;
          vec2 side=vec2(-away.y,dot(away.xz,instanceMatrix[0].xz));
          float r=abs(uv.y),wide=max(r,.6*uPixel*length(away));
          transformed=core;transformed.xy+=side/max(length(side),1e-3)*wide*sign(uv.y);vWire=r/wide;
        }
        #endif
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
        ${E3}
        // The worker sends mph; the atlas stores the normal road speeds first.
        if (uv.x >= .5 && uv.x < .75 && uv.y >= 0. && uv.y < 1./${vn}. && aVariant.x>0.) {
          float mph=clamp(floor(aVariant.x/5.+.5)*5.,10.,85.);
          float cell=mph<25.?22.+(mph-10.)/5.:mph<=55.?1.+(mph-25.)/5.:25.+(mph-60.)/5.;
          vSheet=vec2((mod(cell,4.)+fract(uv.x*4.))*.25,(floor(cell/4.)+fract(uv.y*${vn}.))/${vn}.);
        }`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
`+ti+`varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;uniform sampler2D atlas;uniform float clock;uniform float uNight;
#ifdef WIRE
varying float vWire;
#endif`).replace("#include <color_fragment>",`#include <color_fragment>
        #ifdef WIRE
        diffuseColor.a=vWire;
        #endif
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
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`)},t.customProgramCacheKey=()=>"props";const o={value:0},a=new Map;function s(r,n,i=!0,f={},l=!1){const c=l?"glass":f.wire?"wire":n;if(!a.has(c)){const h=t.clone();h.onBeforeCompile=t.onBeforeCompile,h.customProgramCacheKey=t.customProgramCacheKey,l&&Object.assign(h,{transparent:!0,opacity:.23,depthWrite:!1,side:Ke,forceSinglePass:!0,roughness:.18,metalness:.03}),f.wire&&(h.defines={...h.defines,WIRE:""},h.alphaToCoverage=!0),a.set(c,ma(l?h:Jt(h,"thing"),n,l||f.wire?null:a))}return{geometry:df(r),material:a.get(c),range:n,castShadow:i,...f}}return{kinds:{...hf(s),...T3(s),...ff(s),...L3(s),...Object.fromEntries(Object.entries(uf).map(([r,{at:n,sag:i}])=>[r,s($s(n,i),300,!1,{wire:!0})])),"wire.contact":s($s([0],.06,.015,3),300,!1,{wire:!0}),"wire.trolley":s($s([-.3,.3],.06,.015,4),300,!1,{wire:!0}),"wire.hanger":s([Ne([0,0,0],[0,1,0],.013,N.black,3)],130,!1),"wire.span":s($s([0],.22,.012,5),300,!1,{wire:!0}),"pole.catenary":s(I3(),430)},clock:o}}function I3(){return[Oe(.13,.09,8.3,N.dark,0,0,0,8),Oe(.2,.2,.5,N.dark,0,0,0,8),Oe(.1,.06,.2,N.dark,0,8.3,0,6),j(.1,.1,.5,N.steel,0,7.35,.25)]}function $s(e,t,o=.014,a=8){const s=[];for(const[r,n=0,i=o]of e.map(f=>Array.isArray(f)?f:[f])){const f=[];for(let l=0;l<=a;l++){const c=l/a;f.push([r,n-t*4*c*(1-c),c])}for(let l=0;l<a;l++){const c=f[l],h=f[l+1],u=new we;u.setAttribute("position",new pe(new Float32Array([c[0],c[1]+i,c[2],c[0],c[1]-i,c[2],h[0],h[1]-i,h[2],c[0],c[1]+i,c[2],h[0],h[1]-i,h[2],h[0],h[1]+i,h[2],c[0],c[1]+i,c[2],h[0],h[1]-i,h[2],c[0],c[1]-i,c[2],c[0],c[1]+i,c[2],h[0],h[1]+i,h[2],h[0],h[1]-i,h[2]]),3)),u.setAttribute("normal",new pe(new Float32Array(36).map((d,p)=>p%3===1?-1:0),3)),Ai(u,N.black),[1,-1,-1,1,-1,1,1,-1,-1,1,1,-1].forEach((d,p)=>u.attributes.uv.setXY(p,-11,d*i)),s.push(u)}}return s}const $l=360,O3={mcdonalds:[7.3,"#c51823"],culvers:[4.8,"#064e99"],starbucks:[8.6,"#006241"],walgreens:[6.4,"#fffaf0"],cvs:[8,"#fffdf7"],dollargeneral:[9.2,"#ffda16"],subway:[5.6,"#006b37"],tacobell:[6.8,"#512182"],wendys:[5.4,"#c92337"],burgerking:[7,"#ffe8bc"],chickfila:[6.8,"#fffdf7"],walmart:[5.5,"#0955ac"],target:[5.4,"#fffdf8"],kwiktrip:[6,"#bf1227"],caseys:[5.3,"#bd1423"],shell:[3.5,"#ffcf0b"],speedway:[6.9,"#ca112a"],autozone:[6.9,"#fffdf7"],oreilly:[8.4,"#007339"],seveneleven:[5.9,"#fffdf7"],dunkin:[5,"#fffdf7"],arbys:[3.8,"#fffdf7"],kfc:[2.6,"#c8102e"],pizzahut:[5.6,"#b41525"],dominos:[6.1,"#075d96"]},U3=Object.keys(O3),hi=1024,e2=78,Qr=512,Yr=68,Zr=420,ie="#fffdf7",We="#db1024",er="#ffca09",$t="#201d1b",zo="#00754a",t2='900 64px "Arial Black", Arial, sans-serif',Aa="italic "+t2,za='italic bold 64px "Brush Script MT", "Segoe Script", "URW Chancery L", cursive',tr="italic bold 64px Georgia, serif";function W3(e,t,o){const a=(c,h,u,d,p)=>{e.fillStyle=p,e.fillRect(c,h,u,d)},s=(c,h,u,d,p)=>{e.beginPath(),e.ellipse(c,h,u,d,0,0,2*Math.PI),e.fillStyle=p,e.fill()},r=(c,h,u,d)=>s(c,h,u,u,d),n=(c,h,u=0)=>{const d=new Path2D(c);u?(e.strokeStyle=h,e.lineWidth=u,e.stroke(d)):(e.fillStyle=h,e.fill(d))},i=(c,h,u=4,d=16,p=92,v=68,g=t2)=>{e.save(),e.font=g;const x=e.measureText(c);e.translate(u,d),e.scale(p/(x.actualBoundingBoxRight+x.actualBoundingBoxLeft),v/(x.actualBoundingBoxAscent+x.actualBoundingBoxDescent)),e.fillStyle=h,e.fillText(c,x.actualBoundingBoxLeft,x.actualBoundingBoxAscent),e.restore()},f=c=>{for(const h of[1,-1])e.save(),e.translate(50,0),e.scale(h,1),c(),e.restore()},l=pf(t).text;if(t==="culvers"){s(50,50,50,49,ie),s(50,50,48,46,"#00549f"),o?i(l,ie,11,20,78,56,za):i("C",ie,21,16,61,65,za),n("M25 79 Q49 75 74 80 Q43 78 25 82Z",ie);return}if(o){switch(t){case"walgreens":case"chickfila":i(l,We,1,9,98,82,za);break;case"wendys":case"pizzahut":i(l,ie,2,10,96,80,za);break;case"arbys":i(l,We,2,11,96,78,tr);break;case"cvs":i("CVS",We,0,16,38,68),i("pharmacy",We,40,30,60,53);break;case"subway":i("SUB",er,1,17,43,66),i("WAY",ie,45,17,54,66);break;case"burgerking":i("BURGER KING","#ce3013");break;case"target":i(l,"#ce0019");break;case"speedway":i(l,ie,1,12,98,76,Aa);break;case"autozone":i(l,"#ed261b",0,16,99,68,Aa);break;case"dollargeneral":i(l,$t,1,14,98,72);break;case"oreilly":i("O'Reilly",ie,1,8,62,84,tr),i("AUTO",ie,66,13,32,32),i("PARTS",ie,64,54,35,32);break;case"seveneleven":i("7",We,1,14,13,72),i("ELEVEN",zo,16,18,83,64);break;case"dunkin":i("DUN","#ff6815",1,16,48,68),i("KIN'","#ed1685",50,16,49,68);break;case"shell":i(l,We);break;case"kfc":i(l,ie,2,13,96,74,tr);break;case"kwiktrip":i(l,ie,1,17,98,66,Aa);break;default:i(l,ie,1,16,98,68)}return}switch(t){case"mcdonalds":f(()=>n("M-5 89 C-5 42 5 3 23 3 C40 3 48 44 49 94 L36 94 C35 44 30 13 23 13 C16 13 7 47 6 89 Z",er));break;case"target":r(50,50,49,"#cf0017"),r(50,50,33,ie),r(50,50,16,"#cf0017");break;case"shell":n("M6 62 C-11 -13 111 -13 94 62 L72 80 L71 92 H57 L50 97 L43 92 H29 L28 80 Z","#dd1820"),n("M13 58 C1 -5 99 -5 87 58 L67 74 L64 85 H36 L33 74 Z","#ffd300"),f(()=>{for(const[c,h]of[[7,10],[20,15],[33,26],[41,42]])n("M3 78 L"+(c-3)+" "+h+" H"+(c+2)+" Z",We)});break;case"starbucks":r(50,50,49,ie),r(50,50,46,"#00754a"),f(()=>{n("M1 32 C25 27 10 65 33 73 M6 25 C31 23 16 53 40 60 M5 56 Q21 80 24 85",ie,4),n("M28 35 Q35 30 40 24 L40 39 Q47 45 41 57 Q32 53 28 35 M4 24 L15 17 L13 28 L0 27 Z",ie)}),n("M50 7 L53 14 L61 14 L55 19 L57 26 L50 22 L43 26 L45 19 L39 14 L47 14 Z",ie),s(50,43,11,14,ie),r(45,41,1.8,zo),r(55,41,1.8,zo),n("M46 49 Q50 52 54 49",zo,1.7),n("M39 60 Q50 67 61 60 L68 89 Q50 99 32 89 Z",ie);break;case"walgreens":r(50,50,48,We),i("W",ie,10,18,80,64,za);break;case"cvs":n("M50 93 L3 46 V26 L22 7 H35 L50 22 L65 7 H78 L97 26 V46Z","#cd001b");break;case"dollargeneral":a(1,10,98,80,$t),a(5,14,90,72,"#ffda16"),i("DG",$t,9,22,82,56);break;case"subway":n("M0 25 L21 8 V18 H63 Q83 18 83 36 H66 Q66 32 60 32 H21 V43 Z",er),n("M100 75 L79 92 V82 H37 Q17 82 17 64 H34 Q34 68 40 68 H79 V57 Z",ie),n("M21 27 C16 58 84 40 78 75",er,14);break;case"tacobell":e.translate(50,50),e.rotate(-.33),n("M-43 25 Q-31 15 -29 -9 C-26 -51 25 -51 29 -9 Q32 13 43 25 Z",ie),s(0,25,44,12,ie),s(0,24,38,8,"#a77bd3"),r(0,29,12,ie),r(0,-38,6,ie);break;case"burgerking":r(50,50,49,"#ffe8bc"),n("M11 31 C14 -3 86 -3 89 31 Z M11 69 C14 103 86 103 89 69 Z","#ff8620"),i("BURGER","#ce3013",8,32,84,17),i("KING","#ce3013",12,51,76,17);break;case"wendys":case"kfc":{const c=t==="wendys",h=c?"#db252b":ie;if(!c){a(3,2,94,96,ie);for(const u of[7,78])a(u,2,15,96,We)}r(50,50,44,ie),r(50,45,34,$t),r(50,44,32,h),c&&f(()=>{r(32,52,14,h),r(40,61,9,h),r(30,44,6,"#399acc")}),s(50,49,24,26,c?"#ffe2c0":ie),f(()=>{r(10,44,3,$t),c?n("M0 20 Q13 38 25 36 L25 20 Z",h):(s(11,44,11,9,$t),s(11,44,8,6,ie),r(10,44,2,$t))}),n("M40 60 Q50 69 60 60",$t,2.7),c||n("M26 60 Q50 47 74 60 Q50 57 26 60 M44 68 L50 80 L56 68Z",$t),n("M28 74 L50 80 L72 74 L70 89 L50 83 L30 89Z",c?"#2695d1":$t);break}case"chickfila":i("C",We,15,24,74,72,za),r(61,44,5,We);for(const[c,h,u]of[[24,22,5],[35,13,7],[52,10,8],[69,13,7]])r(c,h,u,We);n("M78 31 Q96 32 96 47 L80 43 Z",We);break;case"walmart":e.translate(50,50);for(let c=0;c<6;c++)e.rotate(Math.PI/3),n("M-5 -17 L-8 -40 Q-8 -49 0 -49 Q8 -49 8 -40 L5 -17 Q0 -14 -5 -17Z","#ffc220");break;case"kwiktrip":s(50,50,50,39,ie),s(50,50,46,34,We),i("KT",ie,14,29,70,42,Aa);break;case"caseys":n("M3 43 L17 20 L50 4 L83 20 L97 43 H90 V92 H10 V43Z",ie),n("M10 40 L21 24 L50 10 L79 24 L90 40 H85 V87 H15 V40Z",We),i("CASEY'S",ie,18,43,64,22);break;case"speedway":for(const c of[9,22,35,48,61,74,87])a(3,c,94,5,ie);i("S",We,13,5,74,90,Aa),i("S",ie,22,12,56,76,Aa);break;case"autozone":for(let c=0;c<5;c++)e.translate(13,0),n("M-12 82 L19 18 H28 L-3 82Z",c<3?"#ff7a10":"#ec2718");break;case"oreilly":r(50,50,47,ie),r(50,50,42,We),r(50,50,36,ie);for(const[c,h]of[[50,34],[36,52],[64,52]])r(c,h,13,zo);n("M50 48 Q50 72 60 77",zo,6);break;case"seveneleven":a(3,2,94,96,zo),n("M12 9 H88 L82 90 H18Z",ie),n("M22 15 H78 V30 H22Z","#ff7a12"),n("M78 30 Q54 44 54 84 H34 Q34 53 57 30 Z",We),a(17,47,66,18,ie),i("ELEVEN",zo,18,49,64,14);break;case"dunkin":n("M28 28 L37 94 H70 L78 28 Z","#ff7014"),n("M20 31 H84 L79 19 H25Z","#ed1685"),a(29,43,48,32,ie),i("D","#ff7014",33,48,18,22),i("D","#ed1685",53,48,18,22);break;case"arbys":n("M27 67 C30 -14 70 -14 73 67 Q97 66 96 78 C96 98 4 98 4 78 Q3 66 27 67Z",We,7),i("Arby's",We,15,57,70,19,tr);break;case"pizzahut":r(50,50,48,ie),r(50,50,44,We),n("M8 60 Q32 54 36 30 L65 25 Q70 49 93 53 Q58 76 8 60 M23 70 Q48 81 79 65 Q50 88 23 70Z",ie);break;case"dominos":e.translate(50,50),e.rotate(Math.PI/4),a(-24,-45,48,90,ie),a(-21,-42,42,40,"#e31937"),a(-21,2,42,40,"#006491");for(const[c,h]of[[0,-22],[-10,12],[10,32]])r(c,h,7,ie);break}}function q3(){const e=document.createElement("canvas");e.width=e.height=hi;const t=e.getContext("2d");U3.forEach((a,s)=>{for(const r of[!1,!0])t.save(),t.translate(s%2*Qr+(r?Qr-Zr-5:5),Math.floor(s/2)*e2+5),t.scale((r?Zr:Yr)/100,Yr/100),t.beginPath(),t.rect(0,0,100,100),t.clip(),W3(t,a,r),t.restore()});const o=new G1(e);return o.colorSpace=xi,o}function H3(e){return So("chain-emblem",{uniforms:{...e,uMarks:{value:q3()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:"attribute vec2 aVariant; varying vec2 vMark;",vertexMain:`
      float w=mix(${Yr}.,${Zr}.,aVariant.y);
      vec2 cell=vec2(mod(aVariant.x,2.)*${Qr}.,floor(aVariant.x*.5)*${e2}.);
      vec2 corner=cell+vec2(mix(5.,${Qr-Zr-5}.,aVariant.y),5.);
      vMark=(corner+vec2(uv.x,1.-uv.y)*vec2(w,${Yr}.))/${hi}.;
      vMark.y=1.-vMark.y;
      // Program warmup also draws a plain mesh with this material.
      #ifdef USE_INSTANCING
      vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #endif
    `,pars:"uniform sampler2D uMarks; varying vec2 vMark;",surface:`
      // Limit the last mip to avoid bleeding from adjacent signs.
      float level=min(4.,log2(max(.001,length(fwidth(vMark))*${hi}.*.65)));
      vec4 ink=textureLod(uMarks,vMark,level);
      float fade=1.-smoothstep(.68,1.,distance(vWPos,cameraPosition)/${$l}.);
      if (ink.a<.39 || fade<=bDither(gl_FragCoord.xy)) discard;
      diffuseColor.rgb=ink.rgb;
      gRough=.50;
      gEmissive=ink.rgb*(.23+uNight*1.4);
    `})}const G3=`
varying vec2 vUV2;
varying vec2 vWallA;
${X1}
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
`,V3=`
{
  float pk=floor(vWallA.y+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.,worn=clamp((vWallA.y-pk)/.45,0.,1.); // shell.js WORN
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
    // Boards hang loose on their nails and bow between the studs: a low sun along the wall shows it, course by course.
    if (streetLit()) gNm.x+=(bNoise(vec2(p.x*1.25+row*7.3,row*3.7+seed*40.))-.5)*.13*keep;
    tone*=1.+(fine-.5)*.03+(px<.02?(bNoise(vec2(p.x*3.,p.y*90.))-.5)*.035:0.);
    gRough=.62;
  } else if (code<1.5) {                           // brick
    vec2 size=vec2(.213,.0762);
    vec4 m=masonry(p,size,.0105,fw);
    float keep=1.-smoothstep(.16,.5,fw.y/size.y),kx=1.-smoothstep(.19,.5,max(fw.x/size.x,fw.y/size.y));
    float h=bHash(m.yz+seed*13.),h2=bHash(m.yz*1.7+4.+seed*9.);
    vec3 brick=base*(1.+(h-.5)*.5*kx)*mix(vec3(1.),vec3(1.08,.95,.88),(h2-.5)*kx);
    // Each house had its own load of brick and its own mason: an even one, or one with burnt and pale bricks among them; joints
    // pale, buff or dark. On painted brick the joints are painted too.
    float load=bHash(vec2(seed*151.,2.)),mason=bHash(vec2(seed*83.,6.));
    brick*=mix(1.,.55,step(mix(.96,.8,load),h2)*kx)*mix(1.,1.3,step(mix(1.,.86,load),h)*kx);
    brick*=1.+(fine-.5)*.22;
    vec3 mortar=mix(mason<.6?vec3(.46,.435,.39):mason<.82?vec3(.40,.33,.24):vec3(.15,.145,.14),base,mix(.18,.9,smoothstep(.42,.6,dot(base,vec3(.33)))));
    diffuseColor.rgb=mix(brick*.93,mortar*(.92+.16*fine),m.x*.92);
    vec2 bev=masonryBevel(p,size,.0105);
    gNm.xy=bev*.5*joint+vec2(0.,(fine-.5)*.12*keep);
    tone*=1.-m.x*.1*keep;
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
    float can=bNoise(vec2(p.x*.5,p.y*.1));
    tone*=1.+(can-.5)*.05;
    gNm.x+=(can-.5)*.12; // thin sheet, never flat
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
  // Years: paint that lets go of old boards, a green film on the side the sun never dries, salt out of brick, cracks in render.
  if (worn>.02 && px<.2) {
    float film=worn*smoothstep(.1,.8,-gN.z)*smoothstep(.35,.75,bNoise(p*vec2(.6,.35)+seed*19.))*(1.-smoothstep(.2,2.6,p.y));
    if (code<.5 || code>2.5 && code<3.5 || code>4.5 && code<5.5) {
      base=mix(base,vec3(dot(base,vec3(.3,.6,.1))),.14*worn);
      float bare=smoothstep(.62,1.,worn)*step(.45,bHash(vec2(seed*77.,5.)));
      if (bare>0.) {
        float at=bNoise(p*vec2(1.1,2.3)+seed*61.)*.62+bNoise(p*vec2(9.,31.))*.38,low=1.-smoothstep(0.,2.4,p.y);
        float peel=smoothstep(.71-.11*low,.75-.11*low,at)*bare*(1.-smoothstep(.02,.1,px));
        base=mix(base,vec3(.27,.225,.175)*(.8+.4*bNoise(vec2(p.x*3.,p.y*90.))),peel*.85);
        gRough=mix(gRough,.92,peel);
      }
    } else if (code>.5 && code<1.5) {
      float salt=smoothstep(.5,.85,bNoise(p*vec2(1.7,3.1)+seed*23.)*.6+bNoise(p*vec2(13.,17.))*.4)*(1.-smoothstep(.2,1.1,p.y))*worn;
      base=mix(base,base*1.25+.05,salt*.6);
    } else if (code<2.5) {
      float crack=1.-smoothstep(.0015,.004+px*.8,abs(bNoise(p*vec2(.9,1.2)+bNoise(p*7.)*.09+seed*37.)-.5)*.6);
      tone*=1.-.3*crack*worn*(1.-smoothstep(.008,.03,px))*step(.55,bNoise(p*.31+seed*11.));
      tone*=1.-.08*worn*step(.72,bNoise(floor(p/vec2(1.7,1.1))+seed*9.));
    }
    base=mix(base,vec3(.17,.19,.12),film*.42);
  }
  // Weather: rain streaks, splash above the foundation, soft shade tucked under the roof.
  float streak=bNoise(vec2(p.x*1.9,p.y*.11+seed*43.));
  float head=max(0.,vWallA.x);
  tone*=mix(1.,wallWeather(large,streak,p.y,head,px),.8+.7*worn);
  float under=exp(-head*2.05);
  float toe=1.-smoothstep(0.,.44,p.y);
  gAO=1.-.62*under-.26*toe;
  tone*=1.-.19*under-.15*bBand(head,-.08,.055,px)-.08*toe;
  gRough=clamp(gRough+(large-.5)*.075,.36,1.);
  // No wall is true: a sun that rakes it finds the swells.
  gNm.xy+=(vec2(large,streak)-.5)*vec2(.07,.05);
  // Where the sun never dries it a wall is grown over from the foot up.
  float damp=smoothstep(.2,.9,-gN.z)*(1.-smoothstep(.1,1.6+1.2*streak,p.y));
  diffuseColor.rgb=uneven(base*tone,p+seed*37.,px,.2)*mix(vec3(1.),vec3(.82,.9,.78),damp*.7);
  gNm=normalize(gNm);
}
`,j3=e=>So("wall",{uniforms:e,vertexPars:`attribute vec2 aWall;
varying vec2 vWallA;
varying vec2 vUV2;
`,vertexMain:`vWallA=aWall;vUV2=uv;
`,pars:G3,surface:V3}),K3=`
varying vec2 vUV2;
varying float vRoofA;
// What years leave on a flat roof, in cells so that most of it stays clean. x: the dirt a puddle left as it dried, strongest in rings at
// its edge; y: a mended patch, square to the rolls; z: its shade; w: the bead round it. wet, mend: the shares of cells that have one.
vec4 roofWear(vec2 p,float seed,float px,float wet,float mend) {
  float shown=1.-smoothstep(.5,2.2,px),edge=max(px,.02);
  vec4 r=vec4(0.);
  if (shown<.01) return r;
  vec2 c=p/11.+seed*31.,id=floor(c),q=(c-id-.5)*11.;
  float h=bHash(id+seed*7.);
  if (h<wet) {
    vec2 at=(vec2(bHash(id+3.1),bHash(id+5.7))-.5)*4.,size=vec2(1.1+1.9*bHash(id+9.3),.8+1.1*bHash(id+1.9));
    vec2 d=(q-at)/size;
    // A shallow of the deck has a wandering shore, the same shore for every ring.
    float s=length(d)+(bNoise(p*.9+seed*17.)-.5)*.42+(bNoise(p*2.7)-.5)*.12,w=edge/size.y;
    float ring=bBand(s,.93,1.0,w)*.85+bBand(s,.70,.75,w)*.5+bBand(s,.44,.48,w)*.35;
    r.x=(ring+.34*(1.-smoothstep(.55,1.02,s)))*(.55+.45*h/wet);
  }
  vec2 e=p/7.3+seed*53.+.37,ie=floor(e),m=(e-ie-.5)*7.3;
  float k=bHash(ie+seed*11.);
  if (k<mend) {
    vec2 half2=.3+vec2(1.1*bHash(ie+2.3),.7*bHash(ie+4.9)),d=abs(m-(vec2(bHash(ie+6.1),bHash(ie+8.3))-.5)*2.6)-half2;
    float o=max(d.x,d.y);
    r.y=1.-smoothstep(-edge,edge,o);r.z=k/mend;r.w=bBand(o,-.06,.02,edge);
  }
  return r*shown;
}
`,Q3=`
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
    // Sheathing sags between the rafters and packs lie unevenly; a low sun finds both.
    gNm.x+=(pack-.5)*.1*blend+(large-.5)*.16;
    if (streetLit()) gNm.y+=(bNoise(vec2(p.x*.41+seed*23.,p.y*1.7))-.5)*.12;
    // Streaks that follow the water down.
    float run=bNoise(vec2(p.x*1.1+seed*9.,p.y*.07));
    // Algae live on what the sun does not dry: the north slope is streaked, the south one bleached.
    float north=smoothstep(-.25,.45,-gN.z);
    tone*=(1.-smoothstep(mix(.55,.38,north),.93,run)*(.12+.2*north+.13*(1.-large)))*mix(1.07,.96,north);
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
    gNm.xy+=(large-.5)*vec2(.1,.06);
    // Its paint is matt: at the slant a street sees it, a glossy one is a strip of blue sky and no longer the colour it was given.
    gRough=.57+(large-.5)*.055;gMetal=.05;
  } else if (code<3.5) {                           // single-ply membrane
    // Welded rolls: a lap every three metres, end welds staggered from roll to roll, each roll a shade of its own.
    float x=p.x/3.05+seed,roll=bHash(vec2(floor(x),seed*13.)),y=p.y/15.+roll*7.;
    float lap=bLine(x,.075/3.05,fw.x/3.05),weld=bLine(y,.09/15.,fw.y/15.);
    float keep=1.-smoothstep(.5,2.6,px);
    tone=1.+(bNoise(p*.045+seed*61.)-.5)*.045+(roll-.5)*.07*keep;
    tone*=1.-max(lap,weld)*.24;
    tone*=1.+((px<.12?bNoise(p*7.):.5)-.5)*.06;
    vec4 wear=roofWear(p,seed,px,.34,.14);
    // A weld-on patch is newer than the sheet about it.
    tone*=1.+wear.y*(wear.z-.42)*.2-wear.w*.2;
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.80,.765,.70),wear.x);
    gRough=.82-.12*wear.x;
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    // Raked stones: slow streaks one way, no clouds.
    tone=1.+(g-.5)*.5+(g2-.5)*.14+(bNoise(vec2(p.x*.6,p.y*.05)+seed*61.)-.5)*.07*(1.-smoothstep(.4,2.,px));
    vec4 wear=roofWear(p,seed+.37,px,.3,.1);
    // Where a leak was mended the stones are swept off a dark, flood-coated square.
    tone*=1.-wear.x*.2-wear.y*(.2+.14*wear.z)+wear.w*.08;
    gRough=.97-.13*max(wear.x,wear.y);
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5?diffuseColor.rgb:vTone)*tone;
  diffuseColor.rgb=uneven(diffuseColor.rgb,p+seed*53.,px,code<2.5?.3:.2);
  gNm=normalize(gNm);
}
`,Y3=e=>So("roof",{uniforms:e,options:{side:Ke},vertexPars:`attribute float aRoof;
varying float vRoofA;
varying vec2 vUV2;
`,vertexMain:`vRoofA=aRoof;vUV2=uv;
`,pars:K3,surface:Q3}),o2=`
${J1}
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
    vec3 street=radiance*min(farTint,localTint(hit));
    #if NUM_RECT_AREA_LIGHTS > 9
    // The house across the way as it is lit now, not a darker sky (render/bounce-field.js).
    if (streetLit()) {
      streetLight(vec3(0.),-vViewPosition,(viewMatrix*vec4(gN,0.)).xyz);
      street=mix(street,streetAbout.rgb*RECIPROCAL_PI*mix(vec3(1.1),vec3(.34,.46,.24),hit.y),.85*max(hit.x,hit.y));
    }
    #endif
    return mix(radiance*farTint,street,closePane);
  }
  return radiance*farTint;
}
`,Z3=`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;vec3 roomDay;
uniform float uTime;
${_1}
${$1}
${Hs}
${el}
${o2}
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
`,X3=`
{
  roomCoverage=0.;roomDay=vec3(0.);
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
      // muntin 1: white, a solid panel under the glass or a full light; 2: dark, with the bars of a security door.
      if (muntin>.5 && p0.x<b.x && closeUp>0.) {
        vec2 face=p0;
        bool barred=muntin>1.5;
        float solid=!barred && mod(seedI,3.)<1.?bBand(face.y,0.,.62,px):0.;
        float metal=max(max(rim(face,vec2(0.),vec2(b.x,h),.062,px),solid),
                        bBand(face.y,.86,.93,px)*(mod(seedI,2.)<1.?1.:0.));
        if (barred) metal=max(metal,max(bLine(face.x/.115,.013/.115,px/.115),bBand(abs(face.y-1.02),.13,.147,px))*(1.-smoothstep(.02,.05,px)*.6));
        shade*=1.-.35*rim(face,vec2(.062),vec2(b.x,h)-.062,.03,px)*(1.-solid)*closeUp;
        glass*=1.-metal*closeUp;
        float sheen=.045+.09*pow(1.-clamp(-rd.z,0.,1.),2.);
        tone=mix(tone,vec3(.30,.39,.46),closeUp*sheen*(1.-metal));
        tone=mix(tone,barred?vec3(.03,.028,.026):vec3(.7,.69,.65)*(1.-.12*solid*bBand(face.y,.1,.12,px)),metal*closeUp);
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
      bool living=windowStyle && !shop && !dark;
      if (living) {
        // One household buys one kind of blind for most of its windows, and leaves each
        // at its own height. Neighbours differ, so a wall of windows shows who lives where.
        float home=bHash(floor((corner.xz+.25)/18.)+floor((corner.y+.25)/6.)*17.);
        float kind=mix(home,r3,step(.72,r1)),hue=fract(home*37.3),fine=1.-smoothstep(.01,.05,px);
        vec3 pale=mix(vec3(.80,.79,.75),vec3(.71,.65,.53),step(.62,hue));
        if (style<5.5 && style>4.5 && kind<.44) {                // upright slats on a patio door
          float gone=step(.55,r2b)*(.35+.5*r3);
          cover=smoothstep(-px,px,c.x-w*gone)*(.42+.58*bStripe(c.x/.089,.08,.86,px/.089));
          cloth=pale;
        } else if (kind<.36) {                                   // slatted blinds, most of them right down
          float drop=r2b<.52?1.:.22+.7*fract(r2b*9.7),open=step(.6,fract(r2b*23.1));
          float slat=bStripe(c.y/.045,.10,mix(.93,.56,open),px/.045);
          cover=smoothstep(-px,px,c.y-h*(1.-drop))*(.2+.8*slat);
          cloth=mix(pale,vec3(.27,.155,.085),step(.9,hue));      // some are stained wood
        } else if (kind<.54) {                                   // a plain shade on a roller
          float lip=c.y-h*(.72-.72*fract(r2b*5.3)*step(.4,r2b));
          cover=smoothstep(-px,px,lip);
          cloth=pale*(1.-.25*(1.-smoothstep(.02,.03+px,lip)));
        } else if (kind<.86) {                                   // curtains: drawn back, drawn, or a sheer across the pane
          float side=kind>.79?.51:.14+.17*r2b+.02*sin(c.y*2.6);
          float fromEdge=min(c.x,w-c.x)/w,fold=sin(c.x*41.+sin(c.y*1.7)*.8)*fine;
          cover=1.-smoothstep(side-px/w,side+px/w,fromEdge);
          cloth=hue<.5?pale:hue<.66?vec3(.40,.44,.50):hue<.80?vec3(.47,.36,.25):hue<.95?vec3(.21,.24,.31):vec3(.36,.14,.11);
          float sheer=(1.-cover)*step(.66,fract(home*11.9))*(.46+.10*fold);
          cloth=mix(vec3(.80,.80,.78),cloth,cover)*(.84+.16*fold);
          cover=max(cover,sheer);
        }
        // A plant or a row of things on the sill, against the dark of the room.
        float sill=fract(r2b*61.7);
        if (sill<.13 && fine>0. && cover<.9) {
          float along=(c.x/w-.5-.3*(r3-.5))/(.13+.14*r1),lobe=sin(c.x*31.+r3*9.)*.5+sin(c.x*67.)*.3;
          float top=(.17+.20*r1)*(1.-along*along)+.05*lobe,leaf=bBand(c.y,0.,max(top,.0),max(px,.008))*step(abs(along),1.);
          room=mix(room,mix(vec3(.035,.075,.022),vec3(.16,.085,.05),step(c.y,.10))*(.7+.5*bHash(floor(c*36.))),leaf*fine*(1.-cover));
        }
      }
      // One reflected probe sample. Only the frame receives the exterior
      // diffuse light, so a sunlit wall cannot bleach out its shop displays.
      roomCoverage=glass;
      if (glass>.999) gRough=.8;
      vec2 tilt=vec2(bHash(paneIndex+id),bHash(paneIndex+id+37.))-.5;
      vec2 bow=deep?vec2(bNoise(p*1.2+id),bNoise(p*.9+id+31.))-.5:vec2(0.);
      vec2 slopeGlass=tilt*.023+bow*.02*(1.-smoothstep(.03,.07,px));
      vec3 paneNormal=normalize(gN+gT*slopeGlass.x+gB*slopeGlass.y);
      float fresnel=(shop?.115:.085)+.84*pow(1.-clamp(-dot(V,paneNormal),0.,1.),5.);
      vec3 radiance=glassOutside(reflect(V,paneNormal),gT.xz*(p.x-w*.5)/18.,(p.y-h*.50)/18.);
      vec3 inside;
      if (!commercial) {
        vec3 daylight=room*.58+vec3(.009,.013,.016)*(.65+.7*r2b);
        roomDay=mix(daylight,cloth*.30,cover)*(1.-.98*uNight);inside=vec3(0.);
        float shift=tenantLight(r3,true);
        float occupied=dark ? 1.-step(1.,mod(seedI,8.)) : mix(step(.95,r2b),step(.48,r2b),shift);
        vec3 warmth=mix(vec3(1.,.54,.26),vec3(1.,.82,.57),r2b);
        vec3 evening=warmth*mix(.045+fall*.14+room*.56,cloth*.38,cover);
        if (living) {
          // Some rooms have only a television on, some a lamp with its shade by the wall.
          float mood=fract(r2b*43.7);
          if (mood<.15) evening=vec3(.42,.56,.88)*mix(.03+fall*.10+room*.3,cloth*.17,cover)
            *(.82+.18*sin(uTime*.7+r3*40.)*sin(uTime*.31+r1*20.));
          else if (mood>.5) {
            float span=1.1+1.6*r1;
            vec2 at=p+rd.xy/max(.05,-rd.z)*span-vec2(w*(.2+.6*r3),floorY+1.32);
            float shade2=bBand(abs(at.x),0.,.19-.22*at.y,max(px,.01))*bBand(at.y,-.13,.15,max(px,.01));
            evening*=.62;
            evening+=warmth*(shade2*.95+.13*exp(-dot(at,at)*2.4))*mix(1.,.3,cover)*smoothstep(span-.1,span+.1,th*(-rd.z)+.2);
          }
        }
        inside+=occupied*duskLight(r3,uNight)*evening*(dark?.48:1.);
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
        inside=lit*uNight*glow;roomDay=(.014+behind*(shop?.24:.17))*(1.-uNight);
        // A shop keeps its own lamps on by day.
        if (shop) {inside+=roomDay*.45;roomDay*=.55;}
      }
      float seal=1.-smoothstep(.045,.125+px,min(edge,p.y));
      float recess=(.42+.58*gAO)*(1.-.22*seal)*shade;
      gEmissive+=glass*recess*mix(inside,radiance,fresnel);
      roomDay*=glass*recess*(1.-fresnel);
    }
  }
  }
}
`,J3=e=>So("opening",{uniforms:e,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec4 aOpen;
attribute vec2 aCase;
varying vec4 vOpen;
varying vec2 vCase;
varying vec2 vUV2;
`,vertexMain:`vOpen=aOpen;vCase=aCase;vUV2=uv;
`,pars:Z3,surface:X3,afterLights:`float sashCoverage=1.-roomCoverage;
if (roomCoverage>0.) totalEmissiveRadiance+=roomDay*min(2.2,2.*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.06));
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`}),_3=`
varying vec2 vUV2;
varying vec4 vFac;
${_1}
${$1}
${X1}
${Hs}
`,$3=`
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
    // The same eight-inch module as the solid wall. Keep the joint readable
    // between windows, then fade the brick variation by two pixels a course.
    vec2 size=vec2(.213,.0762),q=st/size;
    q.x+=.5*mod(floor(q.y),2.);
    float keep=1.-smoothstep(.19,.5,max(fw.y/size.y,fw.x/size.x)),m=max(bLine(q.x,.05,fw.x*1.4/size.x),bLine(q.y,.14,fw.y*1.4/size.y));
    tone*=1.+(bHash(floor(q)+seed)-.5)*.5*keep;
    wall=mix(wall,vec3(.46,.435,.39),m*.79);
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
  else if (style>10.5) {r=vec4(bay*.06,bay*.94,.2,min(2.95,floorH-.45));mullions=max(1.,floor(bay*.88/1.3+.5));reveal=.12;}
  else if (style==10.) {r=vec4(.34,bay-.34,row<.5?.16:1.04,floorH-.62);reveal=0.;}
  else {r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;}
  r.w=min(r.w,floorH-.12);
  float valid=step(0.,v)*step(row,rows-.5);
  vec2 pm=vec2(fx*bay,fy*floorH);
  bool ribbon=style>1.5 && style<2.5,homely=style<.5 || style>6.5 && style<10.5;
  if (style>6.5 && style<7.5) {
    // An inn's windows stand in strips of a second tone from the ground to the eaves, a louvre for the room's own unit under each.
    float strip=bBand(pm.x,bay*.5-1.12,bay*.5+1.12,fw.x)*valid*step(.24,fract(seed*4.9));
    diffuseColor.rgb*=mix(1.,mix(.58,.82,fract(seed*6.7)),strip);
    float grille=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,.1,.5,fw.y)*valid;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.225,.21)*(1.-.45*bStripe(pm.y/.07,.45,.95,fw.y/.07)),grille);
  } else if (style>.5 && style<2.5 && clad>.5 && fract(seed*2.9)<.62) {
    // A pale course of cast stone at every floor, a second one under the sills where the windows run in bands.
    float belt=bBand(pm.y,0.,.26,fw.y)+(ribbon?bBand(pm.y,r.z-.2,r.z,fw.y):0.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.41)*(.55+.45*tone),clamp(belt,0.,1.)*valid*.82);
  }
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
    bool home=homely;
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
        if (homely) frame=max(frame,style>7.5?0.:bBand(p.y,lo.y+span.y*.5-.025,lo.y+span.y*.5+.025,fw.y));
      }
      float spandrel=0.;
      if (glassSpandrel) spandrel=style>3.5?bBand(pm.y,0.,.85,fw.y)+bBand(pm.y,floorH-.35,floorH+1.,fw.y):bBand(pm.y,-1.,.94,fw.y)+0.*pm.x;
      if (style>10.5) {spandrel=1.-smoothstep(1.02-fw.y,1.02+fw.y,pm.y);frame=max(frame,bBand(pm.y,.98,1.06,fw.y));}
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
      float blindOn=homely?step(.45,r2):step(.62,r2);
      float drop=blindOn*(homely?mix(.25,1.,r3):mix(.1,.55,r3));
      float wy=(pm.y-lo.y)/max(.1,span.y);
      vec3 cloth=mix(vec3(.6,.58,.53),vec3(.48,.49,.5),r1);
      float blind=smoothstep(1.-drop-fw.y/span.y,1.-drop+fw.y/span.y,wy)*blindOn*(1.-spandrel);
      inr=mix(inr,cloth*(.28+.12*wy),blind);
      inr=mix(inr,vec3(.085),far);
      vec3 glassTint=style>1.5 && style<4.5?mix(vec3(.55,.68,.74),mix(vec3(.6,.66,.66),vec3(.5,.6,.72),step(.6,fract(seed*7.3))),fract(seed*3.7)):vec3(.95,1.,.98);
      vec3 frameCol=fract(seed*3.3)<.55?vec3(.045,.045,.045):vec3(.42,.42,.41);
      if (style<.5) frameCol=fract(seed*5.1)<.6?vec3(.66,.65,.62):vec3(.09,.08,.07);
      vec3 spCol=mix(vec3(.03,.04,.045),vTone*.35,fract(seed*11.)*.6);
      if (style>10.5) {float k=fract(seed*8.3);spCol=k<.3?vec3(.07,.19,.21):k<.5?vec3(.07,.13,.27):k<.75?vec3(.5,.46,.37):vec3(.2,.21,.21);}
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
`,ed=e=>So("facade",{uniforms:e,vertexPars:`attribute vec4 aFacade;
varying vec4 vFac;
varying vec2 vUV2;
`,vertexMain:`vFac=aFacade;vUV2=uv;
`,pars:_3,surface:$3}),td=`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`,od=`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`,ad=e=>`
{
  float code=floor(vTrim.x+.5);
  ${e?td:""}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float wear=bNoise(st*.7)-.5;
  float tone=1.+wear*.085;
  gRough=.6;
  ${e?od:""}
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
  else if (code>9.5) {                             // brickwork: flat courses, or one course on end (heads and sills)
    bool flatTop=abs(gN.y)>.9,onEnd=code>10.5;
    vec2 size=onEnd?vec2(.0762,.24):vec2(.213,.0762),q=vec2(st.x+(onEnd?0.:size.x*.5*mod(floor(st.y/size.y),2.)),st.y)/size,fw=fwidth(st)/size;
    float keep=flatTop?0.:1.-smoothstep(.2,.6,max(fw.x,fw.y));
    float joint=max(bLine(q.x,.0105/size.x,fw.x),onEnd?0.:bLine(q.y,.0105/size.y,fw.y))*(flatTop?0.:1.);
    tone*=1.+(bHash(floor(q)+3.)-.5)*.46*keep;
    diffuseColor.rgb=mix(vTone,vec3(.36,.34,.31),joint*.7);
    tone*=1.+((px<.03?bNoise(st*38.):.5)-.5)*.2;
    gRough=.9;
  }
  else if (code>8.5) {gEmissive=vTone*uNight*.42;gRough=.4;}   // sign cabinet
  // Undersides are lit by the ground in front of them, which no probe here records.
  diffuseColor.rgb=min((code>9.5?diffuseColor.rgb:vTone)*tone*mix(1.,2.18,smoothstep(.35,.95,-gN.y)),vec3(.95));
}
`,a2=(e,t)=>o=>So(e,{uniforms:o,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec2 aTrim;
varying vec2 vTrim;
`,vertexMain:`vTrim=aTrim;
`,surface:ad(t),pars:`varying vec2 vTrim;
`+o2+Hs+el}),sd=a2("trim",!1),rd=a2("detail",!0);function I0(e,t,o){return Object.assign(So("prop-"+e,{uniforms:{...t,uFade:{value:o}},pars:`uniform float uFade;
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
}`}),{customProgramCacheKey:()=>"bldg-prop-8"})}function or(e){const t=e.onBeforeCompile,o=e.customProgramCacheKey.bind(e);return e.defaultAttributeValues={...e.defaultAttributeValues,aPorchBulb:[0,0,0]},e.customProgramCacheKey=()=>o()+"-porch",e.onBeforeCompile=(a,s)=>{t.call(e,a,s),a.vertexShader=`attribute vec3 aPorchBulb; varying vec3 vPorchBulb;
`+a.vertexShader,a.vertexShader=a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPorchBulb=aPorchBulb;`),a.fragmentShader=`varying vec3 vPorchBulb;
`+a.fragmentShader,a.fragmentShader=a.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(1.05*lampOn(lampTurn(vPorchBulb.xz),uNight)*pool);
      }`)},e}const nd=`
varying vec2 vUV2;
varying vec4 vFar;
${Hs}
`,id=`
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
    vec2 room=floor(vUV2)+floor((vWPos.xz*uAnchor.xy+uAnchor.zw)*.05);
    // Pale blinds in some, dark rooms in others, settling to their mean as the grid shrinks.
    float cloth=mix(step(.62,bHash(room+3.7))*.13,.05,smoothstep(.2,.6,max(w.x,w.y)))*step(kind,1.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.063,.065)+cloth*vec3(1.,.97,.9),glass);
    gF0=mix(.04,.085,glass);
    gRough=mix(gRough,.2,glass*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.25,.235),step(vUV2.y,-.02));
    float shift=tenantLight(bHash(floor(room*vec2(.33,1.))),kind<1.5);
    float lit=mix(step(.96,bHash(room)),step(.55,bHash(room)),shift);
    gEmissive=glass*lit*uNight*vec3(.18,.14,.095);
  }
}
`,ld=e=>So("far",{uniforms:e,options:{side:Ke},vertexPars:`attribute vec4 aFar;
varying vec4 vFar;
varying vec2 vUV2;
`,vertexMain:`vFar=aFar;vUV2=uv;
`,pars:nd,surface:id}),cd="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@",eo={columns:9,rows:9,cell:96};function fd(){const e=document.createElement("canvas");e.width=eo.columns*eo.cell,e.height=eo.rows*eo.cell;const t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,e.width,e.height),t.textBaseline="alphabetic",t.textAlign="center",t.globalCompositeOperation="lighter";for(const[a,s]of[[700,"#f00"],[500,"#0f0"]])t.fillStyle=s,t.font=`${a} ${eo.cell*.8}px Arial, Helvetica, sans-serif`,[...cd].forEach((r,n)=>{const i=(n%eo.columns+.5)*eo.cell,f=(Math.floor(n/eo.columns)+.82)*eo.cell;t.fillText(r,i,f,eo.cell*.92)});const o=new G1(e);return o.colorSpace=on,o.anisotropy=8,o.generateMipmaps=!0,o.minFilter=qs,o}function hd(e){return So("sign",{uniforms:{...e,uGlyphs:{value:fd()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:`varying vec2 vUV2;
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
}`})}function dd({uniforms:e={}}={}){const t={uNight:e.uNight??ee.uNight,uHour:e.uHour??ee.uHour,uTime:e.uTime??ee.uTime,uAnchor:Ko};return{bldgWall:or(j3(t)),bldgRoof:Y3(t),bldgOpening:or(J3(t)),bldgFacade:ed(t),bldgTrim:or(sd(t)),bldgDetail:or(rd(t)),bldgSign:hd(t),bldgEmblem:H3(t),bldgFar:ld(t),bldgPropFine:I0("fine",t,120),bldgPropLarge:I0("large",t,520)}}class _t{constructor(){this.p=[],this.n=[],this.c=[],this.i=[]}quad(t,o,a,s,r){const n=[o[0]-t[0],o[1]-t[1],o[2]-t[2]],i=[s[0]-t[0],s[1]-t[1],s[2]-t[2]],f=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]],l=Math.hypot(...f)||1,c=this.p.length/3;for(const h of[t,o,a,s])this.p.push(...h),this.n.push(f[0]/l,f[1]/l,f[2]/l),this.c.push(...r.map(u=>Math.sqrt(u)));this.i.push(c,c+1,c+2,c,c+2,c+3)}box(t,o,a,s,r,n,i,f=""){return f.includes("f")||this.quad([t,a,n],[o,a,n],[o,s,n],[t,s,n],i),f.includes("b")||this.quad([o,a,r],[t,a,r],[t,s,r],[o,s,r],i),f.includes("l")||this.quad([t,a,r],[t,a,n],[t,s,n],[t,s,r],i),f.includes("r")||this.quad([o,a,n],[o,a,r],[o,s,r],[o,s,n],i),f.includes("u")||this.quad([t,s,n],[o,s,n],[o,s,r],[t,s,r],i),f.includes("d")||this.quad([t,a,r],[o,a,r],[o,a,n],[t,a,n],i),this}tube(t,o,a,s,r,n,i,f,l=!0){for(let c=0;c<i;c++){const h=-c/i*Math.PI*2,u=-(c+1)/i*Math.PI*2,d=[Math.cos(h),Math.sin(h)],p=[Math.cos(u),Math.sin(u)];this.quad([t+d[0]*r,a,o+d[1]*r],[t+p[0]*r,a,o+p[1]*r],[t+p[0]*n,s,o+p[1]*n],[t+d[0]*n,s,o+d[1]*n],f)}return l&&this.disc(t,o,s,n,i,f),this}disc(t,o,a,s,r,n){for(let i=0;i<r;i+=2){const f=l=>[t+Math.cos(-l/r*Math.PI*2)*s,a,o+Math.sin(-l/r*Math.PI*2)*s];this.quad([t,a,o],f(i),f(i+1),f(i+2),n)}}build(){const t=new we;return t.setAttribute("position",new Le(this.p,3)),t.setAttribute("normal",new Le(this.n,3)),t.setAttribute("color",new Le(this.c,3)),t.setIndex(this.i),t.computeBoundingSphere(),t}}const qe=e=>[e,e,e];function s2(e,t,o,a,s){e.disc(t,0,o,a,16,qe(.032)),e.disc(t,0,o+.004,a*.24,6,qe(.18));for(let r=0;r<s;r++){const n=r*Math.PI/s,i=Math.cos(n)*a,f=Math.sin(n)*a,l=(c,h)=>[t+i*c-f*h,o+.009,f*c+i*h];e.quad(l(1,.037),l(1,-.037),l(-1,-.037),l(-1,.037),qe(.31))}}const ud=()=>{const e=new _t;e.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);const t=[.42,.42,.4],o=qe(.07);e.box(-.36,.36,.06,.82,-.36,.36,o,"ud");for(const[a,s]of[[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]])e.box(a-.03,a+.03,.06,.84,s-.03,s+.03,t,"d");for(let a=0;a<9;a++){const s=.1+a*.08;e.box(-.375,.375,s,s+.03,-.375,.375,t,"ud")}return e.box(-.39,.39,.8,.86,-.39,.39,t,"d"),s2(e,0,.865,.3,5),e.build()},pd=()=>{const e=new _t,t=[.46,.46,.43],o=[.3,.3,.29];e.box(-.5,.5,0,.14,-.5,.5,qe(.16),"d"),e.box(-.48,.48,.14,.92,-.48,.48,t,"du"),e.box(-.5,.5,.9,1,-.5,.5,o,"d"),e.box(-.45,-.12,.24,.8,-.486,.486,qe(.055),"udlr");for(let a=0;a<5;a++){const s=.284+a*.108;e.box(-.441,-.129,s,s+.042,-.492,.492,qe(.205),"udlr")}e.box(.06,.07,.2,.86,-.486,.486,qe(.14),"udlr"),e.box(.46,.62,.3,.7,-.28,.28,o,"l");for(const a of[-.255,.2])s2(e,a,1.006,.198,3);return e.build()},vd=()=>{const e=new _t;return e.box(-.42,.42,0,.22,-.42,.42,qe(.3),"d"),e.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],!1).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],!1).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]),e.build()},gd=()=>{const e=new _t;return e.tube(0,0,-.3,.36,.045,.045,8,qe(.12)),e.tube(0,0,-.06,.1,.15,.05,8,qe(.05),!1),e.build()},md=()=>{const e=new _t;return e.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],"d"),e.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],""),e.build()},xd=()=>{const e=new _t,t=qe(.03);e.box(-.06,.06,-.08,.12,0,.02,t,"b"),e.box(-.02,.02,.1,.13,.02,.13,t,""),e.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],"ud");for(const[o,a]of[[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]])e.box(o-.008,o+.008,-.13,.1,a-.008,a+.008,t,"ud");return e.box(-.085,.085,.08,.1,.025,.19,t,""),e.box(-.05,.05,.1,.14,.06,.155,t,"d"),e.box(-.07,.07,-.14,-.12,.04,.175,t,""),e.build()},bd=()=>{const e=new _t,t=qe(.34);e.box(-.16,.16,-.3,.24,0,.12,t,"b"),e.box(-.11,.11,-.03,.19,.12,.18,qe(.095),"b"),e.box(-.094,.094,-.014,.174,.18,.186,[.58,.61,.56],"budlr"),e.box(-.059,.059,.071,.121,.186,.191,qe(.042),"budlr"),e.box(-.074,.074,-.202,-.172,.12,.126,[.57,.21,.055],"budlr"),e.box(-.03,.03,.24,1.1,.02,.08,t,"bud"),e.box(-.02,.02,-1.5,-.3,.02,.06,t,"bud");const o=[.43,.42,.38];return e.box(.27,.47,-.52,-.2,0,.09,o,"b"),e.box(.35,.38,-1.5,-.52,.015,.045,o,"bud"),e.box(-.4,-.26,-.4,-.21,0,.07,qe(.2),"b"),e.box(-.34,-.32,-1.5,-.4,.01,.035,qe(.06),"bud"),e.build()},wd=()=>{const e=new _t,t=qe(.05);return e.box(-.18,.18,-.06,.12,0,.16,t,"bd"),e.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]),e.build()},yd=()=>{const e=new _t,t=qe(.02);for(const o of[-1.62,1.35])e.box(o,o+.27,0,3.1,.02,.42,t,"b");e.box(-1.62,1.62,3.1,3.5,.02,.42,t,"b");for(const o of[-.95,.7])e.box(o,o+.25,-.42,-.05,.02,.17,t,"b");return e.build()},Md=()=>{const e=new _t,t=qe(.2);for(const o of[-.22,.2])e.box(o,o+.02,0,1,.1,.12,t,"ud");return e.build()},Ln=e=>{const t=new _t,o=.022,a=qe(.035),s=12;for(let r=0;r<s;r++){const n=r/s,i=(r+1)/s,f=l=>-e*4*l*(1-l);t.quad([-o,f(n),n],[o,f(n),n],[o,f(i),i],[-o,f(i),i],a),t.quad([o,f(n),n],[-o,f(n),n],[-o,f(i),i],[o,f(i),i],a),t.quad([0,f(n)-o,n],[0,f(i)-o,i],[0,f(i)+o,i],[0,f(n)+o,n],a),t.quad([0,f(n)-o,n],[0,f(n)+o,n],[0,f(i)+o,i],[0,f(i)-o,i],a)}return t.build()};function kd(){const e=(t,o,a,s)=>({lods:[{distance:a,parts:[{geometry:t,material:o,castShadow:s}]}]});return{bldgEmblem:e(new Vo(1,1),"bldgEmblem",$l,!1),bldgCondenser:e(ud(),"bldgPropFine",120,!0),bldgPipe:e(gd(),"bldgPropFine",120,!1),bldgBoxVent:e(md(),"bldgPropFine",120,!1),bldgLamp:e(xd(),"bldgPropFine",120,!1),bldgMeter:e(bd(),"bldgPropFine",120,!1),bldgWallPack:e(wd(),"bldgPropFine",120,!1),bldgDockGear:e(yd(),"bldgPropLarge",520,!1),bldgLadder:e(Md(),"bldgPropFine",120,!1),bldgRTU:e(pd(),"bldgPropLarge",520,!0),bldgFan:e(vd(),"bldgPropLarge",520,!0),bldgWireA:{...e(Ln(2.2),"bldgPropLarge",520,!1),wire:!0},bldgWireB:{...e(Ln(4.6),"bldgPropLarge",520,!1),wire:!0},bldgWireC:{...e(Ln(8.5),"bldgPropLarge",520,!1),wire:!0}}}function Sd(e){return Object.fromEntries(Object.entries(kd()).map(([t,{lods:[{distance:o,parts:[a]}],wire:s}])=>[t,{geometry:a.geometry,material:e[a.material],range:o,castShadow:a.castShadow,...s?{wire:s}:{}}]))}const Xo=1.2,Ad={s:3,m:q},Cn={s:6,m:K},zd={s:6,m:q},O0={c:"#a9afb3",m:K},Td={slideBanked(e){const t=[];for(let o=0;o<=9;o++){const a=o/9,s=.24+.96*(1-a*a*(3-2*a)),r=.18*Math.sin(a*Math.PI*2);t.push([[r+.28,s+.19,2.45*a],[r+.19,s+.035,2.45*a],[r-.16,s,2.45*a],[r-.28,s+.16,2.45*a]])}e.sheet(t,.04,Ad),e.post(0,-.08,1.25,.77,.047,O0,6),e.post(0,-.08,2.34,.33,.047,O0,6),e.bar([-.31,Xo+.06,.02],[-.31,Xo+.63,.02],.034,Cn,6),e.bar([.31,Xo+.06,.02],[.31,Xo+.63,.02],.034,Cn,6)},climbRungs(e){for(const t of[-.42,.42])e.bar([t,-.1,1.05],[t,Xo+.16,0],.038,Cn,6);for(let t=1;t<=5;t++){const o=t/6;e.bar([-.42,o*Xo,1-o],[.42,o*Xo,1-o],.032,zd,6)}}},ce={s:1,m:K},To={s:2,m:oe},Ye={s:3,m:q},uo={s:4,m:q},Pt={s:5,m:q},Se={s:6,m:q},Pe={s:6,m:K},Mt={c:"#a9afb3",m:K},r2={c:"#878d91",m:K},na={c:"#1b1c1e",m:me},Jo={c:"#1f3a5c",m:me},Rd={c:"#c9b58f",m:oe},Ta={c:"#8a6b48",m:rt},di={c:"#a8a298",m:_e},le=1.2,Ro=.6,Fe=Math.PI*2,ft=(e,t,o,a=3)=>{const s=[];for(const[r,n,i]of[[e/2-o,t/2-o,0],[-e/2+o,t/2-o,1],[-e/2+o,-t/2+o,2],[e/2-o,-t/2+o,3]])for(let f=0;f<=a;f++){const l=(i+f/a)*Math.PI/2;s.push([r+Math.cos(l)*o,n+Math.sin(l)*o])}return s},Ra=(e,t,o,a=12)=>Array.from({length:a},(s,r)=>[e+Math.cos(r/a*Fe)*o,t+Math.sin(r/a*Fe)*o]),kr=(e,t,o)=>e.map(([a,s])=>[a+t,s+o]);function Fn(e,t,o,a,s,r,n,{holes:i=[],r:f=.08,depth:l=.045,ry:c=0,frame:h=n}={}){e.plate(ft(t,o,f),l,a,s,r,n,{holes:i,ry:c});const u=ft(t-.05,o-.05,f),d=u.map(([p,v])=>c?[a+Math.sin(c)*0,s+v,r-p]:[a+p,s+v,r]);e.tube(d,.032,h,{n:5,steps:24,closed:!0})}const La=(e,t,o,a,s=Mt)=>e.post(t,o-.035,a,.07,.078,s,8),Ld={...Td,posts(e){for(const t of[-Ro,Ro])for(const o of[-Ro,Ro])e.bar([t,0,o],[t,.985,o],.0635,ce,10),e.bar([t,.965,o],[t,.985,o],.07,Se,10),e.add(e.place(os(.07),t,.985,o),Se),e.bar([t,0,o],[t,.06,o],.079,To,9)},deck(e){e.plate(ft(1.22,1.22,.05,2),.05,0,-.03,0,To,{rx:-Math.PI/2});for(const o of[-1,1])e.box(1.1,.12,.05,0,-.085,o*.585,To),e.box(.05,.12,1.1,o*.585,-.085,0,To);const t=[];for(let o=-5;o<=5;o++)for(let a=0;a<5;a++){const s=(a-2)*.188+o%2*.026,r=o*.092;t.push([[s-.067,-.003,r+.014],[s+.067,-.003,r+.014],[s+.067,-.003,r-.014],[s-.067,-.003,r-.014]])}e.faces(t,{c:"#26292c",m:Ua});for(const o of[-.5,.5])for(const a of[-.5,.5])e.disc(o,-.002,a,.023,Mt,8);for(const o of[-Ro,Ro])for(const a of[-Ro,Ro])La(e,o,-.07,a,To)},rail(e){e.bar([-.56,.98,0],[.56,.98,0],.03,ce,8),e.bar([-.56,.1,0],[.56,.1,0],.03,ce,8);for(let t=-4;t<=4;t++)e.bar([t*.115,.1,0],[t*.115,.98,0],.0155,Pe,6);for(const t of[-1,1])for(const o of[.1,.98])La(e,t*.6,o,0)},panel(e){const t=Array.from({length:10},(o,a)=>{const s=a/10*Fe+Math.PI/2,r=a%2?.085:.19;return[-.26+Math.cos(s)*r,.06+Math.sin(s)*r]});Fn(e,1.06,.92,0,.53,0,Pt,{holes:[Ra(.24,.08,.19,16),t]}),e.add(e.place(new ja(.2,14,8,0,Fe,0,Math.PI/2),.24,.61,0,Math.PI/2),{c:"#93a7ad",m:q}),e.plate(Array.from({length:16},(o,a)=>{const s=a/16*Fe,r=a%2?.085:.11;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,-.02,.24,.02,Se),e.plate(Array.from({length:16},(o,a)=>{const s=a/16*Fe,r=a%2?.06:.08;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,.15,.2,.02,Ye);for(const o of[-1,1])for(const a of[.2,.86])La(e,o*.6,a,0)},beadPanel(e){e.bar([-.56,.98,0],[.56,.98,0],.032,ce,8),e.bar([-.56,.1,0],[.56,.1,0],.032,ce,8);for(const t of[.3,.54,.78]){e.bar([-.56,t,0],[.56,t,0],.014,Mt,6);for(let o=0;o<6;o++)e.add(e.place(new Je(.075,.075,.1,10),-.44+o*.12+(o>2?.2:0),t,0,0,0,Math.PI/2),[Se,Ye,Pt][(o+Math.round(t*10))%3])}for(const t of[-1,1])for(const o of[.1,.98])La(e,t*.6,o,0)},panelTicTacToe(e){for(const o of[.1,.98]){e.bar([-.56,o,0],[.56,o,0],.032,ce,8);for(const a of[-1,1])La(e,a*.6,o,0)}const t=[];for(let o=0;o<3;o++){const a=(o-1)*.326;e.bar([a,.1,0],[a,.98,0],.016,Mt,6);for(let s=0;s<3;s++){const r=.54+(1-s)*.27,n=["XO "," OX","X O"][s][o];e.plate(ft(.27,.19,.045,1),.23,a,r,0,n==="X"?Ye:n==="O"?Pt:Se,{rx:-Math.PI/2});for(const i of[-1,1]){const f=(l,c,h=.097)=>[a+i*l,r+c,i*h];if(n==="X")for(const l of[-1,1])t.push([[-.087,-.014],[.087,-.014],[.087,.014],[-.087,.014]].map(([c,h])=>f((c-l*h)*.707,(h+l*c)*.707,.098+l*.001)));if(n==="O"){const l=(c,h)=>f(Math.cos(c*Fe/10)*h,Math.sin(c*Fe/10)*h);for(let c=0;c<10;c++)t.push([l(c,.074),l(c+1,.074),l(c+1,.046),l(c,.046)])}}}}e.faces(t,{c:"#22292d",m:oe})},arch(e){const t=[];for(let o=0;o<=8;o++){const a=o/8*Math.PI;t.push([Math.cos(a)*.43,.86+Math.sin(a)*.38,0])}e.tube([[.43,.02,0],...t,[-.43,.02,0]],.03,Pe,{n:7,steps:20});for(const o of[-1,1])for(const a of[.15,.62])e.bar([o*.43,a,0],[o*.56,a,0],.022,Pe,6)},roofPeak(e){const o=[[-.9,0,-.9],[.9,0,-.9],[.9,0,.9],[-.9,0,.9]];for(let a=0;a<4;a++){const s=o[a],r=o[(a+1)%4],n=[];for(let i=0;i<=5;i++){const f=i/5,l=.72*Math.pow(f,.78),c=[];for(let h=0;h<=4;h++){const u=h/4,d=.035*Math.sin(u*Math.PI)*(1-f);c.push([(s[0]+(r[0]-s[0])*u)*(1-f),l-d,(s[2]+(r[2]-s[2])*u)*(1-f)])}n.push(c)}e.sheet(n,.045,uo),e.bar(s,r,.036,uo,7),e.tube(n.map(i=>[i[0][0]*1.01,i[0][1]+.015,i[0][2]*1.01]),.03,Se,{n:6,steps:10})}e.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],Se,14);for(const a of[-1,1])e.bar([-.6,-.02,a*.6],[.6,-.02,a*.6],.032,ce,7),e.bar([a*.6,-.02,-.6],[a*.6,-.02,.6],.032,ce,7)},roofBarrel(e){const t=[];for(let o=0;o<=12;o++){const a=Math.PI*(o/12);t.push([.88,.44,0,-.44,-.88].map(s=>[s,Math.sin(a)*.56,Math.cos(a)*.84]))}e.sheet(t,.045,uo);for(const o of[-.88,-.3,.3,.88])e.tube(Array.from({length:11},(a,s)=>{const r=Math.PI*(s/10);return[o,Math.sin(r)*.58,Math.cos(r)*.86]}),.032,o*o>.5?Se:uo,{n:6,steps:18});for(const o of[-1,1])e.plate([[-.78,0],...Array.from({length:9},(a,s)=>{const r=Math.PI*(1-(s+1)/10);return[Math.cos(r)*.78,Math.sin(r)*.52]}),[.78,0]],.04,o*.74,0,0,Pt,{ry:Math.PI/2,holes:[Ra(0,.24,.12,12)]});for(const o of[-1,1])e.bar([-.6,-.02,o*.6],[.6,-.02,o*.6],.032,ce,7)},roofLeaf(e){const o=[];for(let a=0;a<=9;a++){const s=a/9*2-1,r=.92*Math.sqrt(Math.max(.02,1-s*s*.72));o.push([1,.5,0,-.5,-1].map(n=>[n*r,.28+.16*s-.1*n*n,s*1.02]))}e.sheet(o,.04,uo),e.tube(o.map(a=>[a[2][0],a[2][1]-.06,a[2][2]]),.04,ce,{n:7,steps:12});for(const[a,s]of[[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]])e.bar([a,-.02,s],[a*.12,.22+s*.12,s*.75],.03,ce,6)},slideStraight(e){ar(e,0),sr(e,0,.58)},slideDouble(e){ar(e,-.31),ar(e,.31),sr(e,0,1.1)},slideWave(e){ar(e,0,[[0,le],[.22,le-.01],[.42,le-.13],[.75,.86],[1,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]),sr(e,0,.58)},slideSpiral(e){const t=[];for(let r=0;r<=30;r++){const n=r/30,i=-Math.PI/2+n*1.18*Fe,f=le-.02-(le-.36)*Math.min(1,n*1.04),l=[];for(const[c,h]of[[.74+.4,.27],[.74+.41,.2],[.74+.35,.05],[.74+.14,0],[.74-.14,0],[.74-.33,.05],[.74-.38,.18],[.74-.37,.23]])l.push([c*Math.cos(i),f+h,.97+c*Math.sin(i)*.98]);t.push(l)}e.sheet(t,.04,Ye);for(const r of[[.74+.405,.27],[.74-.375,.23]])e.tube(t.map((n,i)=>{const f=i/30,l=-Math.PI/2+f*1.18*Fe,c=le-.02-(le-.36)*Math.min(1,f*1.04);return[r[0]*Math.cos(l),c+r[1],.97+r[0]*Math.sin(l)*.98]}),.03,Ye,{n:6,steps:40});e.post(0,0,.97,le+.95,.0635,ce,10),e.add(e.place(os(.07),0,le+.95,.97),Se);for(const r of[.2,.45,.7,.92]){const n=-Math.PI/2+r*1.18*Fe,i=le-.08-(le-.36)*r;e.bar([0,i,.97],[Math.cos(n)*.74,i,.97+Math.sin(n)*.74],.028,Mt,6),La(e,0,i,.97)}const s=-Math.PI/2+1.18*Fe;e.post(Math.cos(s)*(.74+.1),0,.97+Math.sin(s)*(.74+.1),.33,.05,ce,8),sr(e,0,.6)},slideTube(e){const t=(a,s,r,n,i=.4)=>Array.from({length:15},(f,l)=>{const c=-l/14*Fe;return[a+Math.cos(c)*i,s+Math.sin(c)*i*Math.cos(n),r+Math.sin(c)*i*Math.sin(n)]}),o=[[0,le+.4,0,0],[0,le+.38,.28,.15],[0,le+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];e.sheet(o.map(([a,s,r,n])=>t(a,s,r,n)),.035,Ye);for(const a of[1,2,3,4,5]){const[,s,r,n]=o[a];e.add(e.place(new ys(.425,.035,5,16),0,s,r,n),Se);for(let i=0;i<8;i++){const f=i*Fe/8,l=.452*Math.sin(f);e.add(e.place(new V1(.021),.452*Math.cos(f),s+l*Math.cos(n),r+l*Math.sin(n),n),Mt)}}e.add(e.place(new ys(.43,.045,7,22),0,.52,2.55),Ye),Fn(e,1.08,1,0,.58+le-.06,-.02,Pt,{holes:[Ra(0,0,.4,18)]}),e.post(0,0,1.5,.36,.055,ce,8),e.post(0,0,2.3,.16,.05,ce,8)},stairs(e){for(let t=0;t<5;t++)e.plate(ft(.94,.29,.03,1),.05,0,le-.2-t*.2,.15+t*.26,To,{rx:-Math.PI/2}),e.box(.9,.15,.012,0,le-.29-t*.2,.03+t*.26,{c:"#26292c",m:Ua});for(const t of[-1,1]){e.beam([t*.48,le-.12,.02],[t*.48,.1,1.4],.035,.2,ce),e.tube([[t*.5,le+.9,0],[t*.5,le+.78,.14],[t*.5,1.02,1.26],[t*.5,.74,1.44],[t*.5,0,1.46]],.03,Pe,{n:7,steps:16});for(const o of[.42,.9])e.bar([t*.5,le+.05-o*.82,o],[t*.5,le+.86-o*.82,o],.02,Pe,6);e.bar([t*.5,le+.42,.05],[t*.5,.48,1.44],.022,Pe,6)}},climbWall(e){const t=[],o=(s,r)=>.035*Math.sin(s*9+r*5)+.03*Math.sin(r*11-s*4);for(let s=0;s<=8;s++){const r=s/8*1.3,n=r>1?.54-(r-1)*.35:.54;t.push([1,.5,0,-.5,-1].map(i=>[i*n,r*.945,.44-r*.343+(i*i<1?o(i,r):0)]))}e.sheet(t,.07,Pt),[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]].forEach(([s,r],n)=>e.add(e.place(new la(.075,0),s,r*.944,.44-r*.343+.05),[Se,uo,Ye][n%3]));for(const s of[-1,1])e.tube([[s*.4,1.1,.1],[s*.4,1.5,.14],[s*.4,1.62,.02]],.026,Pe,{n:6,steps:8})},climbNet(e){for(const o of[-1,1])e.tube([[o*.5,0,1.02],[o*.5,.6,.62],[o*.5,le+.02,.06],[o*.5,le+.7,0]],.045,ce,{n:8,steps:14});const t=(o,a)=>[o,a*le,1-.93*a];for(let o=1;o<=6;o++)e.bar(t(-.5,o/6.5),t(.5,o/6.5),.018,Jo,5);for(let o=-2;o<=2;o++)e.bar(t(o*.17,0),t(o*.17,1),.018,Jo,5);for(let o=1;o<=6;o++)for(let a=-2;a<=2;a++){const s=t(a*.17,o/6.5);e.ball(s[0],s[1],s[2],.03,{c:"#12161b",m:q},6,4)}},climbArch(e){const t=o=>[[o*.38,0,1.25],[o*.38,.7,1.12],[o*.38,1.12,.72],[o*.38,le+.12,.3],[o*.38,le+.02,.02]];for(const o of[-1,1])e.tube(t(o),.036,Pe,{n:8,steps:18}),e.tube([[o*.42,.5,1.28],[o*.42,1.2,1.05],[o*.42,1.78,.4],[o*.42,1.9,.02]],.024,Pe,{n:6,steps:12});for(const[o,a]of[[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]])e.bar([-.38,o,a],[.38,o,a],.028,Pe,7)},podSteps(e){for(const[t,o,a]of[[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1,.36]])e.post(t,0,a,o-.06,.055,ce,9),e.lathe([[.05,o-.09],[.2,o-.06],[.21,o-.02],[.17,o],[0,o]],Se,14,t,0,a);for(const t of[-1,1])e.tube([[t*.52,0,1.6],[t*.52,1,1.5],[t*.52,le+.75,.5],[t*.52,le+.7,0]],.03,Pe,{n:7,steps:14})},firePole(e){e.bar([0,0,.6],[0,le+1.12,.6],.03,Mt,9,!0),e.tube([[0,le+1.1,.6],[0,le+1.05,.22],[0,le+1,0]],.03,Mt,{n:8,steps:9});const t=[];for(let o=0;o<=26;o++){const a=o/26*Fe*2.2;t.push([Math.cos(a)*.26,.15+o/26*(le+.3),.6+Math.sin(a)*.26])}e.tube(t,.022,Pe,{n:6,steps:46})},bridge(e){for(let t=0;t<8;t++){const o=-.525+t*.15,a=-.1*(1-(o/.6)**2);e.box(.9,.05,.125,0,a-.025,o,To)}for(const t of[-1,1]){const o=a=>.95-.1*(1-(a/.6)**2);e.tube([[t*.5,o(-.6),-.6],[t*.5,o(0),0],[t*.5,o(.6),.6]],.03,ce,{n:7,steps:9}),e.tube([[t*.47,-.03,-.6],[t*.47,-.14,0],[t*.47,-.03,.6]],.026,ce,{n:7,steps:9});for(let a=-4;a<=4;a++){const s=a*.13;e.bar([t*.48,-.1*(1-(s/.6)**2),s],[t*.5,o(s),s],.0145,ce,5)}}},tunnel(e){const t=o=>Array.from({length:17},(a,s)=>{const r=-s/16*Fe;return[Math.cos(r)*.42,.46+Math.sin(r)*.42,o]});e.sheet([t(-.6),t(-.2),t(.2),t(.6)],.035,Ye);for(const o of[-.58,0,.58])e.add(e.place(new ys(.44,.032,6,22),0,.46,o),Se);for(const o of[-1,1])e.add(e.place(new Cs(.14,14),o*.43,.5,-.3,0,o*Math.PI/2),{c:"#1c2226",m:Ua});e.box(.5,.06,1.2,0,-.02,0,To)},monkeyBars(e){for(const t of[-1.5,1.5])for(const o of[-1,1])e.post(o*.5,0,t,2.28,.0635,ce,10),e.add(e.place(os(.07),o*.5,2.28,t),Se);for(const t of[-1.5,1.5])for(const o of[.35,.75,1.15])e.bar([-.5,o,t],[.5,o,t],.026,Pe,7);for(const t of[-1,1])e.tube([[t*.5,2.12,-1.56],[t*.5,2.22,-.75],[t*.5,2.25,0],[t*.5,2.22,.75],[t*.5,2.12,1.56]],.036,Pe,{n:8,steps:16});for(let t=-4;t<=4;t++)e.bar([-.5,2.25-.008*t*t,t*.3],[.5,2.25-.008*t*t,t*.3],.022,Mt,7)},swingBay(e){U0(e,!1)},swingToddler(e){U0(e,!0)},basketSwing(e){for(const t of[-1,1])e.tube([[t*1.7,0,-1],[t*1.62,1.5,-.4],[t*1.5,2.5,0],[t*1.62,1.5,.4],[t*1.7,0,1]],.055,ce,{n:8,steps:20});e.bar([-1.5,2.5,0],[1.5,2.5,0],.06,ce,10,!0),e.torus(0,.55,.06,.56,.06,na,{n:7,m:26});for(let t=0;t<7;t++){const o=-.48+t*.16,a=Math.sqrt(.31-o*o);e.bar([o,.54,.06-a],[o,.54,.06+a],.011,Jo,4),e.bar([-a,.53,.06+o],[a,.53,.06+o],.011,Jo,4)}for(const[t,o]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([t*.39,.58,.06+o*.39],[t*.62,2.44,0],.014,r2,5)},dome(e){const o=[0,.42,.78,1.12,1.42],a=[],s=(n,i,f,l)=>[1.75*Math.sin(n)*Math.cos((i+l)/f*Fe),Math.max(0,1.75*Math.cos(n)-.2),1.75*Math.sin(n)*Math.sin((i+l)/f*Fe)];o.forEach((n,i)=>{a.push(i===0?[[0,1.75-.2,0]]:Array.from({length:8},(f,l)=>s(n,l,8,i%2*.5)))});const r=(n,i)=>e.bar(n,i,.024,Pe,6);for(let n=1;n<a.length;n++)for(let i=0;i<8;i++)n<a.length-1&&r(a[n][i],a[n][(i+1)%8]),n===1?i%2===0&&r(a[0][0],a[1][i]):(r(a[n][i],a[n-1][i]),r(a[n][i],a[n-1][(i+(n%2?1:7))%8]));for(let n=0;n<8;n++){const i=a[4][n];e.bar(i,[i[0]*1.01,0,i[2]*1.01],.026,Pe,6),e.ball(...a[2][n],.05,ce,7,5)}e.ball(0,1.75-.2,0,.075,Se,9,6)},netTower(e){const t=[0,3.9,0],o=6,a=2;e.post(0,0,0,3.95,.085,ce,12),e.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],Se,14);const s=(r,n)=>{const i=n/o*Fe,f=a*(1-r)+.1*r;return[f*Math.cos(i),.05+r*3.75,f*Math.sin(i)]};for(let r=0;r<o;r++){e.bar(s(0,r),t,.022,Jo,6);for(const i of[.1,.22,.34,.46,.58,.7,.82])e.bar(s(i,r),s(i,r+1),.016,Jo,4),i<.6&&e.ball(...s(i,r),.035,{c:"#12161b",m:q},6,4);for(const i of[.1,.34,.58])e.bar(s(i,r),[0,.2+i*3.4,0],.015,Jo,4);const n=s(0,r);e.post(n[0],-.05,n[2],.22,.075,ce,9)}},spinner(e){e.lathe([[0,.18],[1,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1,.33],[0,.33]],Ye,28),e.lathe([[.32,0],[.32,.18]],ce,14);for(let t=0;t<6;t++)e.box(.5,.006,.02,Math.cos(t*1.047)*.66,.333,Math.sin(t*1.047)*.66,{c:"#26292c",m:Ua},{ry:-t*1.047});for(let t=0;t<4;t++){const o=t/4*Fe,a=Math.cos(o),s=Math.sin(o);e.tube([[a*.2,.33,s*.2],[a*.24,1,s*.24],[a*.6,1.07,s*.6],[a*.93,.84,s*.93],[a*.97,.33,s*.97]],.03,Pe,{n:7,steps:14})}e.post(0,.33,0,.68,.07,ce,10),e.add(e.place(os(.075),0,1.01,0),Se)},springRider(e){const t=[];for(let a=0;a<=30;a++){const s=a/30*Math.PI*8;t.push([Math.cos(s)*.12,.03+a/30*.34,Math.sin(s)*.12])}e.tube(t,.026,{c:"#2a2c2f",m:K},{n:5,steps:52}),e.post(0,0,0,.03,.22,Mt,12),e.box(.26,.05,.72,0,.39,0,Pt);const o=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];for(const a of[-1,1])e.plate(o,.05,a*.13,0,0,Ye,{ry:-Math.PI/2});for(const a of[-1,1]){e.plate([[.26,.9],[.26,1.08],[.4,.985]],.038,a*.13,0,0,Ye,{ry:-Math.PI/2});for(const[s,r,n,i,f]of[[.158,.859,.46,.058,"#f7f4da"],[.162,.86,.473,.032,"#171b23"],[.158,.725,.565,.019,"#784331"]])e.add(e.place(new Cs(i,8),a*s,r,n,0,a*Math.PI/2),f)}e.plate(ft(.3,.34,.08),.06,0,.66,-.1,Se,{rx:-Math.PI/2}),e.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,Ye,{ry:-Math.PI/2}),e.bar([-.28,.84,.24],[.28,.84,.24],.024,Pe,8,!0),e.bar([-.26,.47,.14],[.26,.47,.14],.024,Pe,8,!0)},seesaw(e){for(const o of[-1,1])e.bar([o*.26,0,0],[o*.07,.62,0],.05,ce,9);e.bar([-.18,.62,0],[.18,.62,0],.065,ce,10,!0);const t=o=>.66+o*.1;e.beam([0,t(-1.6),-1.6],[0,t(1.6),1.6],.12,.1,Se);for(const o of[-1,1])e.plate(ft(.34,.36,.09),.06,0,t(o*1.44)+.08,o*1.44,Ye,{rx:-Math.PI/2}),e.tube([[-.2,t(o*1.16)+.02,o*1.14],[-.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.02,o*1.14]],.024,Pe,{n:7,steps:14}),e.bar([0,t(o*1.5)-.05,o*1.5],[0,t(o*1.5)-.24,o*1.5],.07,na,8,!0)},balanceBeam(e){for(const t of[-1.15,0,1.15])e.post(0,0,t,.28,.0635,ce,9);e.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,Se,{n:8,steps:20})},boulder(e){const t=new la(1,2),o=t.attributes.position;for(let i=0;i<o.count;i++){const f=o.getX(i),l=o.getY(i),c=o.getZ(i),h=1+.13*Math.sin(f*3.1+l*2.3)+.1*Math.sin(c*4.2-l*3.7)+.06*Math.sin(f*7.1+c*6.3);o.setXYZ(i,f*h*.95,Math.max(-.1,l*h*.72+.42),c*h*.78)}const a=t.attributes.normal;t.deleteAttribute("normal"),t.computeVertexNormals();const s=t.attributes.normal,r=new _,n=new _;for(let i=0;i<o.count;i++)r.fromBufferAttribute(a,i).multiplyScalar(.68).addScaledVector(n.fromBufferAttribute(s,i),.32).normalize(),s.setXYZ(i,r.x,r.y,r.z);e.add(t,{c:"#8d867a",m:_e});for(const i of[[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]]){const f=new _(...i),l=new _;let c=1/0;for(let h=0;h<o.count;h+=3){r.fromBufferAttribute(o,h).add(n.fromBufferAttribute(o,h+1)).add(n.fromBufferAttribute(o,h+2)).multiplyScalar(1/3);const u=r.distanceToSquared(f);u<c&&(c=u,l.copy(r))}e.add(e.place(new la(.09,0),l.x,l.y,l.z),Se)}},sandbox(e){for(const t of[-1,1])e.box(1.06,.3,.07,0,.13,t*.5,Ta),e.box(.07,.3,1,t*.5,.13,0,Ta);e.box(1.1,.03,.12,0,.29,.49,Ta).box(1.1,.03,.12,0,.29,-.49,Ta).box(.12,.03,1,.49,.288,0,Ta).box(.12,.03,1,-.49,.288,0,Ta),e.box(.96,.02,.96,0,.16,0,Rd)},playHouse(e){for(const o of[-.8,.8])for(const a of[-.64,.64])e.post(o,0,a,1.5,.0635,ce,9);Fn(e,1.5,.82,0,.5,-.64,Pt,{holes:[Ra(-.35,.06,.18,14),kr(ft(.36,.36,.05),.35,.06)]});for(const o of[-1,1])e.plate(ft(1.18,.82,.06,2),.045,o*.8,.5,0,Pt,{ry:Math.PI/2,holes:[Ra(0,.08,.2,14)]});e.plate(ft(1.5,.34,.05,2),.05,0,.68,.6,Se,{rx:-Math.PI/2}),((o,a)=>e.sheet([[[o,1.42,-.88],[a,2.08,-.88]],[[o,1.42,0],[a,2.06,0]],[[o,1.42,.88],[a,2.08,.88]]],.05,uo))(1.04,0),e.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,uo),e.bar([0,2.09,-.9],[0,2.09,.9],.045,Se,8,!0),e.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,Pt,{holes:[Ra(0,1.68,.11,12)]})},music(e){for(const t of[-1,1])e.post(t*.62,0,0,1.35,.055,ce,9);e.bar([-.62,1.3,0],[.62,1.3,0],.04,ce,8,!0),e.bar([-.62,.45,0],[.62,.45,0],.03,ce,8);for(let t=0;t<7;t++)e.bar([-.48+t*.16,1.24,0],[-.48+t*.16,1.1-.07*t,0],.045,[Se,Ye,uo][t%3],9,!0)},shadeSail(e){const s=[];for(const[r,n,i]of[[-3,-3,3.7],[3,-3,3],[3,3,3.7],[-3,3,3]])e.bar([r*1.06,0,n*1.06],[r,i+.1,n],.1,ce,11,!0),e.post(r*1.06,0,n*1.06,.12,.2,di,12);for(let r=0;r<=10;r++){const n=[],i=r/10;for(let f=0;f<=10;f++){const l=1-f/10,c=.42*(4*l*(1-l))*((i-.5)*2)**2*Math.sign(.5-i),h=.42*(4*i*(1-i))*((l-.5)*2)**2*Math.sign(.5-l),u=(1-l)*(1-i)*3.7+l*(1-i)*3+l*i*3.7+(1-l)*i*3;n.push([-3+6*l+h,u-.16*Math.sin(l*Math.PI)*Math.sin(i*Math.PI),-3+6*i+c])}s.push(n)}e.sheet(s,.014,{s:4,m:me})},ruleSign(e){for(const t of[-1,1])e.post(t*.46,0,0,1.8,.0635,ce,9),e.add(e.place(os(.07),t*.46,1.8,0),Se);e.plate(ft(.98,.78,.06,2),.04,0,1.32,0,Pt),e.plate(ft(.84,.52,.03,1),.048,0,1.25,0,{c:"#ece8dc",m:oe}),e.box(.74,.08,.049,0,1.6,0,Se);for(let t=0;t<5;t++)e.box(.64-t%2*.12,.018,.052,-.04+t%2*-.05,1.44-t*.085,0,{c:"#4b5358",m:oe})},ramp(e){e.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,di,{ry:-Math.PI/2});for(const t of[-1,1])e.box(.07,.12,1.7,t*.76,.1,0,{c:"#3c4044",m:oe})},sprayArch(e){const t=[];for(let o=0;o<=12;o++){const a=o/12*Math.PI;t.push([Math.cos(a)*1.1,1.25+Math.sin(a)*1,0])}e.tube([[1.1,0,0],...t,[-1.1,0,0]],.075,Pe,{n:9,steps:34});for(let o=1;o<8;o++){const a=o/8*Math.PI,s=Math.cos(a)*1.04,r=1.25+Math.sin(a)*.94;e.bar([s,r,0],[s*.96,.03,.12],.006,{c:"#cfe2ea",m:q},3)}},sprayPost(e){e.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],Pe,12);for(let t=0;t<6;t++){const o=t/6*Fe,a=Math.cos(o),s=Math.sin(o);e.tube([[a*.12,1.62,s*.12],[a*.5,1.75,s*.5],[a*.85,1.1,s*.85],[a*1,.02,s*1]],.006,{c:"#cfe2ea",m:q},{n:3,steps:8})}},sprayFlower(e){e.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:"#3f8d4b",m:q},{n:8,steps:14});for(let t=0;t<6;t++){const o=t/6*Fe;e.add(e.place(new ja(.26,9,6),.05+Math.cos(o)*.34,2.22,Math.sin(o)*.34),t%2?Ye:Se)}e.ball(.05,2.28,0,.2,{c:"#e9c126",m:q},10,6,.7);for(let t=0;t<5;t++){const o=t/5*Fe;e.bar([.05+Math.cos(o)*.3,2.1,Math.sin(o)*.3],[.05+Math.cos(o)*.42,.02,Math.sin(o)*.42],.006,{c:"#cfe2ea",m:q},3)}},sprayBucket(e){e.post(-.9,0,0,3.6,.1,ce,11),e.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,Pe,{n:8,steps:12}),e.lathe([[0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],Ye,18,.35,0,0),e.torus(.35,3.12,0,.51,.03,Se,{n:5,m:22});for(const t of[-1,1])e.bar([.35,3.1,t*.5],[.35,3.62,t*.12],.02,Mt,6)}};function U0(e,t){e.bar([-1.7,2.45,0],[1.7,2.45,0],.06,ce,11,!0);for(const s of[-1,1]){for(const r of[-1,1])e.bar([s*1.7,2.45,0],[s*(1.7+.02),0,r*1.08],.052,ce,9),e.post(s*(1.7+.02),0,r*1.08,.05,.11,di,9);e.ball(s*1.7,2.45,0,.1,Se,10,7)}for(const[s,r]of[[-.8,.1],[.8,-.06]]){const n=t?.2:.25;for(const i of[-1,1]){e.post(s+i*n,2.45-.14,0,.1,.03,Mt,7);const f=13;for(let l=0;l<f;l++){const c=l/f,h=(l+1.04)/f,u=d=>[s+i*(n+(t?.02:-.01)*d),2.45-.13-(2.45-.13-.66)*d,r*d];e.bar(u(c),u(h),l%2?.015:.011,r2,4)}e.bar([s+i*n,.7,r],[s+i*n,.6,r],.02,{c:"#17181a",m:q},6)}if(t){const i=(f,l,c,h=0,u=Fe)=>Array.from({length:c+1},(d,p)=>{const v=h-p/c*u;return[s+Math.cos(v)*l,f,r+Math.sin(v)*l*.86]});e.sheet([i(.83,.21,16),i(.81,.225,16),i(.71,.217,16)],.018,na),e.sheet([i(.72,.217,12,.45,Math.PI+.9),i(.55,.198,12,.45,Math.PI+.9),i(.48,.175,12,.45,Math.PI+.9)],.018,na),e.plate(ft(.36,.3,.13,3),.035,s,.485,r,na,{rx:-Math.PI/2}),e.beam([s,.48,r+.13],[s,.74,r+.18],.06,.024,na);for(const f of[-1,1])e.bar([s+f*.21,.76,r],[s+f*.23,.76,r],.024,Mt,7,!0)}else{const i=[];for(let f=0;f<=6;f++){const l=f/6*2-1;i.push([[s+l*.25,.61-.11*(1-l*l),r-.085],[s+l*.25,.6-.11*(1-l*l),r],[s+l*.25,.61-.11*(1-l*l),r+.085]])}e.sheet(i,.026,na)}}}function ar(e,t,o=[[0,le],[.22,le-.01],[.38,le-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]){const s=o.map(([r,n],i)=>{const f=i===0?.17:i===o.length-1?.1:.23;return[[t+.24+.055,n+f-.02,r],[t+.24+.04,n+f,r],[t+.24+.005,n+f*.6,r],[t+.24-.06,n,r],[t-.24+.06,n,r],[t-.24-.005,n+f*.6,r],[t-.24-.04,n+f,r],[t-.24-.055,n+f-.02,r]]});e.sheet(s,.035,Ye,{ends:!0});for(const r of[1,6])e.tube(s.map(n=>n[r]),.03,Ye,{n:6,steps:16});for(const r of[-1,1])e.post(t+r*.17,0,2.2,.25,.045,ce,8),e.bar([t+r*.22,o[4][1]-.02,o[4][0]],[t+r*.22,0,o[4][0]+.06],.036,ce,7)}function sr(e,t,o){const a=ft(o+.34,1,.16),s=kr(ft(o-.02,.74,.2),0,-.13);e.plate(kr(a,t,le+.52),.05,0,0,.02,Pt,{holes:[kr(s,t,le+.52)]}),e.tube([[t-o/2-.06,le+.78,.1],[t-o/2+.02,le+.86,.16],[t+o/2-.02,le+.86,.16],[t+o/2+.06,le+.78,.1]],.026,Pe,{n:6,steps:10})}function os(e){return new ja(e,10,3,0,Fe,0,Math.PI/2)}const Cd={slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,panelTicTacToe:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240},Fd=new Set(["arch","ruleSign","ramp"]);function Nd(e){const t={};for(const[o,a]of Object.entries(Ld)){const s=new Tt;a(s),t["play."+o]=e(s.build(),Cd[o],!Fd.has(o))}return t}const Nn={c:"#e8e8e4",m:q},W0={c:"#d2541c",m:K};function n2(e,t=!1){const o=t?.65:.915,a=t?.43:.535,s=t?3.36:3.425,r=t?.029:.048;e.box(o*2,a*2,.03,0,s,0,Nn);const n=[];for(const[l,c,h]of[[o-.006,s-a+.006,s+a-.006],[.305,3.05,3.505]])for(const[u,d,p,v]of[[-l,c,l,c+r],[-l,h-r,l,h],[-l,c+r,-l+r,h-r],[l-r,c+r,l,h-r]])n.push([[u,d,.018],[p,d,.018],[p,v,.018],[u,v,.018]]);e.faces(n,t?{s:3,m:q}:{c:"#b0302a",m:q}),e.torus(0,3.05,.38,.2286,.014,W0,{n:5,m:t?16:20}),e.box(.16,.1,.17,0,3.025,.09,W0);const i=t?8:10,f=(l,c,h)=>{const u=l*Math.PI*2/i;return[Math.cos(u)*h,c,.38+Math.sin(u)*h]};for(let l=0;l<i;l++){const c=f(l+.5,2.83,.147);for(const h of[l,l+1])e.bar(f(h,3.04,.226),c,.005,Nn,3),e.bar(c,f(h,2.635,.127),.005,Nn,3)}}const ut={s:1,m:K},ke={c:"#a5abae",m:K},Lo={c:"#25282b",m:K},Ge={c:"#e8e8e4",m:q},Dn={c:"#d2541c",m:K},to={c:"#b9bec1",m:K},as={c:"#1f3a2c",m:K},po={c:"#a29d93",m:_e},Dd={c:"#a98a64",m:_e},ss={c:"#e0b01c",m:K},rs={c:"#7d6146",m:rt},Pd={netPost(e){e.post(0,0,0,1.07,.045,as,9),e.ball(0,1.07,0,.047,as,8,5),e.box(.09,.14,.07,0,.62,.05,Lo)},netPostTall(e){e.post(0,0,0,2.5,.05,ut,9),e.ball(0,2.5,0,.052,ut,8,5),e.post(0,0,0,1.7,.09,{c:"#26456b",m:me},10)},netBand(e){e.box(1,.065,.012,0,0,0,Ge)},centreStrap(e){e.box(.05,.9,.014,0,.45,0,Ge)},hoop(e){e.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.025]],.07,ut,{n:9,steps:14});for(const t of[-1,1])e.bar([0,2.75,-1.14],[t*.46,3.5,-.015],.03,ut,6);e.box(.23,.38,.045,0,3.2,-.035,ut),n2(e)},soccerGoal(e){for(const s of[-1,1])e.post(s*3.66,0,0,2.44+.06,.06,Ge,9),e.bar([s*3.66,2.44,0],[s*3.66,2.44,-.9],.03,Ge,6),e.bar([s*3.66,2.44,-.9],[s*3.66,.03,-2],.03,Ge,6),e.bar([s*3.66,.03,0],[s*3.66,.03,-2],.03,Ge,6);e.bar([-3.66,2.44,0],[3.66,2.44,0],.06,Ge,9),e.bar([-3.66,.03,-2],[3.66,.03,-2],.03,Ge,6)},footballGoal(e){e.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3,-.8],[0,3.05,0]],.09,ss,{n:9,steps:16}),e.bar([-3.55,3.05,0],[3.55,3.05,0],.07,ss,9,!0);for(const t of[-1,1])e.post(t*3.55,3,0,6.1,.05,ss,8);e.post(0,0,-1.9,1.8,.26,{c:"#2a4a7a",m:me},12)},lacrosseGoal(e){for(const o of[-1,1])e.post(o*.915,0,0,1.83,.025,Dn,7),e.bar([o*.915,1.83,0],[0,.03,-2.1],.012,Ge,5),e.bar([o*.915,.03,0],[0,.03,-2.1],.02,Dn,6);e.bar([-.915,1.83,0],[.915,1.83,0],.025,Dn,7,!0)},hockeyGoal(e){const a={c:"#b3211f",m:K};for(const s of[-1,1])e.post(s*.915,0,0,1.22,.03,a,8),e.tube([[s*.915,1.22,0],[s*.915*.9,1.22-.02,-.5],[s*.915*.8,.03,-1.05]],.018,Ge,{n:5,steps:6}),e.tube([[s*.915,.03,0],[s*.915,.03,-.7],[s*.915*.55,.03,-1.1],[0,.03,-1.12]],.025,a,{n:6,steps:8});e.bar([-.915,1.22,0],[.915,1.22,0],.03,a,8,!0),e.bar([-.915*.9,1.22-.02,-.5],[.915*.9,1.22-.02,-.5],.018,Ge,5)},teamBench(e){e.box(4.5,.045,.28,0,.46,0,to),e.box(4.5,.22,.04,0,.78,-.2,to);for(const t of[-2,-.67,.67,2])e.bar([t,0,.12],[t,.46,.02],.025,ke,6),e.bar([t,0,-.2],[t,.9,-.22],.025,ke,6),e.bar([t,.44,-.2],[t,.44,.13],.02,ke,5)},dugout(e){e.box(7,.1,2.3,0,.03,0,po);for(const o of[-3.5,0,3.5])e.post(o,0,-1.05,2.35,.04,ut,8),e.post(o,0,1.05,2.6,.04,ut,8),e.bar([o,2.35,-1.05],[o,2.6,1.05],.03,ut,6);e.add(e.place(new Mi(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:K}),e.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:K}),e.box(6.8,.05,.32,0,.5,-.75,to),e.box(6.8,.24,.04,0,.82,-.98,to);for(const o of[-3.1,-1,1,3.1])e.box(.06,.48,.3,o,.26,-.75,ke);e.box(7,.95,.05,0,.55,-1.09,{s:1,m:K});for(const o of[-1,1])e.box(.05,.95,2.1,o*3.5,.55,0,{s:1,m:K}),e.bar([o*3.5,1.6,-1.05],[o*3.5,1.6,1.05],.02,ut,5);e.bar([-3.5,1.15,1.05],[-.7,1.15,1.05],.025,ut,6),e.bar([.7,1.15,1.05],[3.5,1.15,1.05],.025,ut,6)},bleacher(e){for(let t=0;t<5;t++){const o=.42+t*.3,a=-t*.62;e.box(4.5,.05,.25,0,o,a,to),t&&e.box(4.5,.045,.28,0,o-.3,a+.32,to)}for(const t of[-2,0,2])e.bar([t,.04,.2],[t,.04,-2.75],.03,ke,5),e.bar([t,.06,.1],[t,1.6,-2.6],.03,ke,5),e.bar([t,.04,-2.6],[t,2.55,-2.75],.03,ke,5),e.bar([t,.04,-1.3],[t,1.02,-1.3],.025,ke,5),e.bar([t,.04,-2.4],[t,1,-1.25],.02,ke,4);for(const t of[1.95,2.25,2.55])e.bar([-2.25,t,-2.72],[2.25,t,-2.72],.022,ke,5);for(const t of[-1,1])e.bar([t*2.25,2.55,-2.72],[t*2.25,1.5,-.9],.022,ke,5),e.bar([t*2.25,1.5,-.9],[t*2.25,.6,-.9],.022,ke,5)},base(e){e.box(.38,.07,.38,0,.035,0,{c:"#f0efe9",m:me})},mound(e){e.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],Dd,22),e.box(.61,.03,.15,0,.262,0,{c:"#f0efe9",m:q})},foulPole(e){e.post(0,0,0,6.1,.06,ss,8),e.box(.45,3.4,.02,.24,4.2,0,ss)},scoreboard(e){for(const i of[-2.2,2.2])e.box(.2,4.6,.2,i,2.3,-.12,ut);e.box(5.6,2.3,.22,0,3.9,0,{s:4,m:oe});const t={G:[7,4,5,5,7],U:[5,5,5,5,7],E:[7,4,7,4,7],S:[7,4,7,1,7],T:[7,2,2,2,2],H:[5,5,7,5,5],O:[7,5,5,5,7],M:[5,7,7,5,5],R:[7,5,7,6,5],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,2,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7]},o=[],a=[],s=[],r=(i,f,l,c,h)=>[[i-l/2,f-c/2,h],[i+l/2,f-c/2,h],[i+l/2,f+c/2,h],[i-l/2,f+c/2,h]],n=(i,f,l,c)=>{for(let h=0;h<i.length;h++)t[i[h]].forEach((u,d)=>{const p=f+(h-(i.length-1)/2)*4*c,v=l+(2-d)*c;if(u===7)o.push(r(p,v,3*c,c,.119));else for(let g=0;g<3;g++)u&4>>g&&o.push(r(p+(g-1)*c,v,c,c,.119))})};e.box(5.36,1.94,.03,0,3.9,.1,{c:"#1d3038",m:oe}),n("GUEST",-2.16,4.1,.044),n("HOME",-2.16,3.42,.044);for(let i=0;i<12;i++){const f=-1.48+i*.35+(i>=9?.17:0);n("123456789RHE"[i],f,4.63,.048);for(const l of[4.1,3.42]){a.push(r(f,l,.314,.51,.12));for(const c of[-.18,0,.18])s.push(r(f,l+c,.15,.033,.124));for(const c of[-1,1])for(const h of[-1,1])s.push(r(f+c*.09,l+h*.09,.033,.134,.124))}}e.faces(o,Ge).faces(a,{c:"#101315",m:q}).faces(s,{c:"#482c21",m:oe});for(const i of[3.06,4.39,4.8])e.box(5.32,.025,.075,0,i,.142,to)},pressBox(e){e.box(12,1.02,2.5,0,.51,0,{s:4,m:K}),e.box(12,.72,2.5,0,2.36,0,{s:4,m:K}),e.box(11.9,1,2.4,0,1.5,0,Lo);for(let t=0;t<=8;t++)e.box(.09,1.02,.06,-5.96+t*1.49,1.51,1.24,to);for(const t of[-1,1])e.box(.06,1.02,2.5,t*5.98,1.51,0,{s:4,m:K});e.box(12.7,.13,3.5,0,2.79,.35,to),e.box(12.1,.09,.42,0,.99,1.42,to),e.box(7.2,.44,.03,0,2.36,1.27,{c:"#ecebe4",m:q});for(const t of[-5.4,-1.8,1.8,5.4])e.box(.16,5.4,.16,t,-2.7,-.95,ke),e.bar([t,-.1,-.95],[t,-1.5,.9],.05,ke,5);e.beam([6.3,-5,-1.6],[1.2,0,-1.6],.9,.12,ke),e.bar([6.3,-4,-2],[1.2,1,-2],.03,ke,5)},gridBoard(e){for(const f of[-3.2,3.2])e.box(.3,7.2,.3,f,3.4,-.2,ke);e.box(9.1,3.3,.3,0,4.75,0,{s:4,m:oe}),e.box(8.8,3.02,.03,0,4.75,.16,{c:"#17191c",m:oe}),e.box(9.1,1.15,.26,0,7.05,0,{s:6,m:oe}),e.box(9.1,.75,.22,0,2.68,0,{c:"#e9e6dc",m:q});const t=[],o=[],a=[],s=(f,l,c,h,u)=>[[f-c/2,l-h/2,u],[f+c/2,l-h/2,u],[f+c/2,l+h/2,u],[f-c/2,l+h/2,u]],r={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,7,4,7],G:[7,4,5,5,7],H:[5,5,7,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[7,5,5,5,5],O:[7,5,5,5,7],Q:[7,5,5,7,1],R:[7,5,7,6,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],W:[5,5,7,7,5]," ":[0,0,0,0,0]},n=(f,l,c,h,u=.18,d=t)=>[...f].forEach((p,v)=>r[p].forEach((g,x)=>{for(let m=0;m<3;m++)g&4>>m&&d.push(s(l+(v-(f.length-1)/2)*4*h+(m-1)*h,c+(2-x)*h,h,h,u))})),i=(f,l,c,h)=>{a.push(s(f,l,c*.62,c*1.12,.178));const u=c*.44;for(const[d,p]of[[0,[0,c/2,u,c*.1]],[1,[u/2,c/4,c*.1,c*.42]],[2,[u/2,-c/4,c*.1,c*.42]],[3,[0,-c/2,u,c*.1]],[4,[-u/2,-c/4,c*.1,c*.42]],[5,[-u/2,c/4,c*.1,c*.42]],[6,[0,0,u,c*.1]]])h.includes(d)&&o.push(s(f+p[0],l+p[1],p[2],p[3],.184))};n("HOME",-3,5.88,.085),n("GUEST",3,5.88,.085);for(const f of[-1,1])for(const l of[-.36,.36])i(f*3+l,5.08,.95,[0,1,2,3,4,5]);for(const f of[-1.12,-.5,.5,1.12])i(f,5.35,.82,[0,1,2,3,4,5]);for(const f of[5.2,5.5])o.push(s(0,f,.09,.09,.184));for(const[f,l,c]of[["DOWN",-3.3,1],["TO GO",-1.15,2],["BALL ON",1.2,2],["QTR",3.4,1]]){n(f,l,4.1,.055);for(let h=0;h<c;h++)i(l+(h-(c-1)/2)*.42,3.62,.55,c>1?[0,1,2,3,4,5]:[1,2])}e.faces(t,Ge).faces(a,{c:"#0b0c0d",m:oe}).faces(o,{c:"#c9862c",m:q})},umpireChair(e){for(const t of[-.4,.4])for(const o of[-.55,.45])e.bar([t,0,o],[t*.6,1.85,o*.35],.028,as,6);for(const t of[.4,.8,1.2,1.6])e.bar([-.36+t*.06,t,.45-t*.15],[.36-t*.06,t,.45-t*.15],.02,as,5);e.box(.55,.05,.45,0,1.88,-.05,Ge),e.box(.55,.5,.04,0,2.16,-.27,Ge),e.box(.6,.04,.4,0,1.7,.12,as)},gate(e){for(const[t,o]of[[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]])e.bar(t,o,.022,ut,6,!0);e.bar([0,1.05,0],[1.12,1.05,0],.018,ut,6),e.box(.05,.14,.06,1.08,1.1,0,Lo)},flag(e){e.post(0,0,0,2.15,.012,{c:"#e9e6da",m:q},6);const t=[];for(let o=0;o<=4;o++){const a=o/4;t.push([[a*.5,2.1-a*.05,Math.sin(a*5)*.05],[a*.5,1.78+a*.04,Math.sin(a*5+.4)*.05]])}e.sheet(t,.004,{s:6,m:_i}),e.disc(0,.012,0,.055,{c:"#101010",m:oe},12)},cornerFlag(e){e.post(0,0,0,1.5,.014,{c:"#e6c32a",m:q},7);const t=[];for(let o=0;o<=3;o++){const a=o/3;t.push([[a*.36,1.49-a*.02,Math.sin(a*4)*.035],[a*.34,1.2+a*.03,Math.sin(a*4+.5)*.035]])}e.sheet(t,.004,{s:3,m:_i})},pylon(e){e.box(.1,.46,.1,0,.23,0,{c:"#e2571c",m:q})},rugbyGoal(e){for(const t of[-1,1])e.post(t*2.8,0,0,7.5,.055,Ge,9),e.post(t*2.8,0,0,1.8,.2,{c:"#24508a",m:me},12);e.bar([-2.8,3,0],[2.8,3,0],.05,Ge,9)},wicket(e){for(const t of[-.1,0,.1])e.post(t,0,0,.71,.018,rs,7);e.box(.24,.02,.025,0,.72,0,rs)},pitchScreen(e){for(const[t,o]of[[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]])e.bar(t,o,.024,ke,7,!0);for(const t of[-1,1])e.bar([t,.02,-.5],[t,.02,.5],.024,ke,6)},stake(e){e.post(0,0,0,.38,.014,ke,7),e.box(1.1,.06,.06,0,.03,-.6,rs)},archeryTarget(e){for(const a of[-1,1])e.bar([a*.55,0,.1],[a*.2,1.75,-.1],.03,rs,6);e.bar([0,0,-.7],[0,1.6,-.12],.03,rs,6);const t=-.12,o=[["#e8e6df",.61],["#1d1f22",.49],["#2f78b8",.37],["#c2302a",.25],["#e2c02c",.13]];e.box(1.3,1.3,.2,0,1.12,0,{c:"#b89a5c",m:rt},{rx:t}),o.forEach(([a,s],r)=>e.add(e.place(new Cs(s,24),0,1.12+.012*r*0,.104+r*.003,t),{c:a,m:oe}))},tableTennis(e){e.box(2.74,.06,1.525,0,.73,0,{c:"#1f5a86",m:q}),e.box(2.74,.064,.02,0,.732,0,Ge);for(const t of[-1,1])e.box(.03,.066,1.525,t*1.355,.731,0,Ge),e.box(2.74,.066,.02,0,.731,t*.752,Ge),e.box(.16,.7,1.1,t*.85,.35,0,po);e.box(.02,.15,1.6,0,.83,0,{c:"#70767a",m:K})},lightPole(e){e.post(0,0,0,1.1,.34,po,12,.32),e.post(0,1,0,17,.2,ke,10,.11);for(const t of[17.2,18]){e.box(3.4,.12,.12,0,t,0,ke);for(const o of[-1.4,-.47,.47,1.4])e.box(.56,.46,.3,o,t+.06,.2,Lo,{rx:.42}),e.add(e.place(new Vo(.48,.38),o,t,.37,.42),{c:"#f4f0e2",m:Yt})}e.box(.5,.8,.3,0,2.2,-.3,Lo)},courtLight(e){e.post(0,0,0,.6,.22,po,10),e.post(0,.5,0,6.6,.09,Lo,9,.06),e.bar([0,7,0],[0,7.15,1.1],.04,Lo,6),e.box(.62,.12,.5,0,7.12,1.25,Lo),e.add(e.place(new Vo(.54,.42),0,7.055,1.25,Math.PI/2),{c:"#f4f0e2",m:Yt})},skateQuarter(e){const t=[];for(let o=0;o<=7;o++){const a=o/7*1.2,s=1.95;t.push([[1.8,s-Math.cos(a)*s,1.82-Math.sin(a)*s],[-1.8,s-Math.cos(a)*s,1.82-Math.sin(a)*s]])}e.sheet(t.reverse(),.03,po),e.box(3.6,.06,.9,0,1.22,-.45,po),e.bar([-1.8,1.25,0],[1.8,1.25,0],.03,ke,7,!0),e.box(3.6,1.2,.06,0,.6,-.9,po);for(const o of[-1,1])e.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,o*1.8,0,0,po,{ry:-Math.PI/2}),e.bar([o*1.75,1.25,-.88],[o*1.75,2.2,-.88],.02,ke,5);e.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,ke,5)},skateBox(e){e.box(3.2,.42,1.1,0,.21,0,po);for(const t of[-1,1])e.bar([-1.6,.42,t*.55],[1.6,.42,t*.55],.028,ke,6,!0)},skateRail(e){e.bar([-1.6,.42,0],[1.6,.42,0],.03,ke,8,!0);for(const t of[-1.3,1.3])e.bar([t,0,0],[t,.42,0],.025,ke,6),e.box(.2,.01,.2,t,.006,0,ke)}},Ed={netPost:150,netPostTall:180,netBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,foulPole:320,scoreboard:420,pressBox:600,gridBoard:600,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130},Bd=new Set(["netBand","centreStrap","base","mound","pylon","stake","gate"]),Id={net(e){e([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]])},soccerNet(e){e([[-3.66,.02,-2],[3.66,.02,-2],[3.66,2.44,-.9],[-3.66,2.44,-.9]],[[0,0],[7.3,0],[7.3,2.7],[0,2.7]]),e([[-3.66,2.44,-.9],[3.66,2.44,-.9],[3.66,2.44,0],[-3.66,2.44,0]],[[0,0],[7.3,0],[7.3,.9],[0,.9]]);for(const a of[-1,1])e([[a*3.66,0,0],[a*3.66,0,-2],[a*3.66,2.44,-.9],[a*3.66,2.44,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]])},hockeyNet(e){e([[-.9*.9,.02,-1.08],[.9*.9,.02,-1.08],[.9*.9,1.2,-.5],[-.9*.9,1.2,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]),e([[-.9*.9,1.2,-.5],[.9*.9,1.2,-.5],[.9,1.2,0],[-.9,1.2,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);for(const a of[-1,1])e([[a*.9,.02,0],[a*.9*.9,.02,-1.08],[a*.9*.9,1.2,-.5],[a*.9,1.2,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]])},lacrosseNet(e){for(const o of[-1,1])e([[o*.915,0,0],[0,0,-2.1],[0,.01,-2.1],[o*.915,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);e([[-.915,1.83,0],[.915,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]])},dugoutNet(e){for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,1.15,1.05],[a,1.15,1.05],[a,2.55,1.05],[o,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);for(const o of[-1,1])e([[o*3.5,1,-1.05],[o*3.5,1,1.05],[o*3.5,2.55,1.05],[o*3.5,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,.1,1.05],[a,.1,1.05],[a,1.15,1.05],[o,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]])},gateNet(e){e([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]])}},Od={net:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};function Ud(e){const t=[],o=[],a=[],s=[];e((n,i)=>{const f=new _(...n[0]),l=new _(...n[1]),c=new _(...n[3]),h=new _().crossVectors(l.sub(f),c.sub(f)).normalize(),u=t.length/3;n.forEach((d,p)=>{t.push(...d),o.push(h.x,h.y,h.z),a.push(...i[p])}),s.push(u,u+1,u+2,u,u+2,u+3)});const r=new we;return r.setAttribute("position",new Le(t,3)),r.setAttribute("normal",new Le(o,3)),r.setAttribute("uv",new Le(a,2)),r.setAttribute("color",new Le(new Float32Array(t.length).fill(1),3)),r.setIndex(s),r.computeBoundingSphere(),r}function Wd(e,t){const o={};for(const[a,s]of Object.entries(Pd)){const r=new Tt;s(r),o["sport."+a]=e(r.build(),Ed[a],!Bd.has(a))}for(const[a,s]of Object.entries(Id))o["sport."+a]=t(Ud(s),Od[a]);return o}const Ve={s:1,m:K},oo={c:"#8a6a49",m:rt},q0={c:"#a5abae",m:K},Ca={c:"#222528",m:K},rr={c:"#a8a298",m:_e},Gt={c:"#c9cfd2",m:K},vo={c:"#eceae4",m:q},H0={c:"#8a8378",m:_e},qd={bench(e){for(const t of[-.16,-.02,.12])e.box(1.8,.04,.12,0,.45,t,oo);for(const[t,o]of[[.62,-.27],[.76,-.3],[.9,-.33]])e.box(1.8,.11,.035,0,t,o,oo,{rx:-.2});for(const t of[-.72,.72])e.bar([t,0,.16],[t,.44,.14],.026,Ve,6),e.bar([t,0,-.24],[t,.96,-.35],.026,Ve,6),e.bar([t,.42,-.26],[t,.42,.16],.022,Ve,6),e.tube([[t,.44,.14],[t,.66,.17],[t,.68,-.05],[t,.66,-.29]],.018,Ve,{n:5,steps:8})},picnicTable(e){for(let t=-2;t<=2;t++)e.box(1.85,.04,.14,0,.75,t*.15,oo);for(const t of[-1,1])for(const o of[-.07,.08])e.box(1.85,.04,.13,0,.45,t*.72+o,oo);for(const t of[-.62,.62]){for(const o of[-1,1])e.beam([t,.73,o*.18],[t,.02,o*.62],.04,.09,Ve);e.box(.05,.07,1.62,t,.41,0,Ve)}e.beam([-.62,.4,0],[0,.72,0],.04,.05,Ve),e.beam([.62,.4,0],[0,.72,0],.04,.05,Ve)},grill(e){e.post(0,0,0,.82,.05,Ca,8),e.box(.5,.04,.4,0,.84,0,Ca),e.box(.5,.2,.03,0,.94,-.19,Ca),e.box(.03,.2,.4,.25,.94,0,Ca),e.box(.03,.2,.4,-.25,.94,0,Ca);for(let t=-4;t<=4;t++)e.bar([t*.052,1,-.18],[t*.052,1,.2],.007,q0,4);e.bar([.25,1,.2],[.36,1,.26],.012,q0,5)},bin(e){e.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],Ve,14);for(let t=0;t<14;t++){const o=t/14*Math.PI*2;e.box(.03,.72,.012,Math.cos(o)*.302,.48,Math.sin(o)*.302,Ve,{ry:-o+Math.PI/2})}e.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],Ca,14),e.disc(0,.9,0,.14,{c:"#0c0d0e",m:oe},12)},shelter(e){e.box(8.2,.14,6.2,0,0,0,rr);for(const s of[-3.6,0,3.6])for(const r of[-2.6,2.6])e.box(.24,2.6,.24,s,1.3,r,oo),e.box(.5,.6,.5,s,.3,r,H0);for(const s of[-2.6,2.6])e.box(8.2,.26,.2,0,2.7,s,oo);const t=2.78,o=4.35,a=3.5;for(const s of[-1,1])e.sheet([[[s*4.5,t-.15,s*a],[-s*4.5,t-.15,s*a]],[[s*4.5,o,0],[-s*4.5,o,0]]].reverse(),.09,{s:4,m:K},{inner:{s:4,m:K}});for(const s of[-3.6,0,3.6]){for(const r of[-1,1])e.beam([s,t-.12,r*2.75],[s,o-.14,0],.12,.2,oo);e.box(.12,.2,5.2,s,2.72,0,oo),e.beam([s,2.8,0],[s,o-.2,.001],.12,.12,oo)}for(const s of[-1,1])e.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,s*4.2,0,0,oo,{ry:Math.PI/2})},canopy(e){for(const[a,s]of[[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]])e.post(a,0,s,3.05,.06,{c:"#cfd2d3",m:K},8),e.box(.3,.02,.3,a,.01,s,{c:"#9aa0a2",m:K});for(const[a,s]of[[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]])e.bar(a,s,.04,{c:"#cfd2d3",m:K},6);const t=[0,4.05,0],o=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];for(let a=0;a<4;a++)e.sheet([[o[a],o[(a+1)%4]],[t,t]],.012,{s:4,m:me});e.box(.5,.25,.5,0,4.05,0,{s:4,m:me})},parkSign(e){for(const t of[-1,1])e.box(.42,1.35,.42,t*1.25,.67,0,H0),e.box(.5,.08,.5,t*1.25,1.38,0,rr);e.box(2.2,.85,.12,0,.86,0,{c:"#6b4d33",m:rt}),e.box(2,.66,.14,0,.86,0,{s:1,m:oe});for(const[t,o]of[[1.4,.99],[1,.83]])e.box(t,.09,.15,0,o,0,{c:"#e6dcc0",m:oe});e.box(.5,.05,.15,0,.68,0,{c:"#e6dcc0",m:oe})},bikeRack(e){for(let t=-2;t<=2;t++)e.tube([[t*.62,0,-.02],[t*.62,.72,0],[t*.62+.14,.84,0],[t*.62+.28,.72,0],[t*.62+.28,0,.02]],.025,Ve,{n:5,steps:10})},fountain(e){e.box(.3,.86,.3,0,.43,0,Ve),e.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],Gt,12),e.bar([0,.92,-.1],[0,.99,-.02],.012,Gt,5)},lounger(e){for(const o of[-1,1]){e.bar([o*.28,.3,-.95],[o*.28,.3,.95],.02,Ve,6);for(const a of[-.75,.8])e.bar([o*.28,0,a],[o*.28,.3,a],.02,Ve,6)}const t=[];for(let o=0;o<15;o++){const a=o>=9,s=a?.36+(o-9)*.085:.315,r=a?-.42-(o-9)*.09:-.28+o*.14,n=(i,f)=>[i,s+(a?.036*f:0)-(i===0?.018:0),r-(a?.04:.059)*f];for(const i of[-.28,0]){const f=[n(i,-1),n(i+.28,-1),n(i+.28,1),n(i,1)];t.push(f,f.slice().reverse())}}e.faces(t,{s:5,m:me});for(const o of[-.28,.28])e.bar([o,.31,-.36],[o,.86,-.95],.018,Ve,5),e.bar([o,.3,-.9],[o,.635,-.71],.014,Ve,5);e.bar([-.28,.86,-.95],[.28,.86,-.95],.018,Ve,5)},umbrella(e){e.lathe([[0,.1],[.26,.08],[.28,0]].reverse(),rr,12),e.bar([0,.05,0],[0,2.64,0],.024,vo,7);const t=8,o=1.45;for(let a=0;a<t;a++){const s=a/t*Math.PI*2,r=(a+1)/t*Math.PI*2,n=(s+r)/2,i=o*.955,f={s:a%2?4:6,m:me},l=[[Math.cos(r)*o,2.12,Math.sin(r)*o],[Math.cos(n)*i,2.1,Math.sin(n)*i],[Math.cos(s)*o,2.12,Math.sin(s)*o]];e.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(r)*o*.5,2.46,Math.sin(r)*o*.5],[Math.cos(n)*i*.5,2.43,Math.sin(n)*i*.5],[Math.cos(s)*o*.5,2.46,Math.sin(s)*o*.5]],l],.008,f);const c=l.map(([h,u,d],p)=>[h,u-(p===1?.13:.085),d]);e.faces([[l[0],c[0],c[1],l[1]],[l[1],c[1],c[2],l[2]]],f)}e.lathe([[.065,2.61],[0,2.71]],vo,8)},table(e){e.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:q},16),e.post(0,0,0,.7,.03,Ve,6),e.lathe([[.3,0],[.28,.03],[0,.05]],Ve,12);for(let t=0;t<4;t++){const o=t/4*Math.PI*2+.4,a=Math.cos(o)*.85,s=Math.sin(o)*.85;e.box(.42,.03,.42,a,.43,s,{s:5,m:me},{ry:-o}),e.box(.04,.42,.42,a+Math.cos(o)*.21,.66,s+Math.sin(o)*.21,{s:5,m:me},{ry:-o});for(const[r,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([a+r*.17,0,s+n*.17],[a+r*.17,.42,s+n*.17],.015,Ve,4)}},poolLadder(e){for(const t of[-1,1])e.tube([[t*.24,0,-.35],[t*.24,.55,-.3],[t*.24,.82,0],[t*.24,.6,.3],[t*.24,-.5,.32]],.022,Gt,{n:7,steps:16});for(const t of[-.15,-.4])e.box(.46,.03,.08,0,t,.32,Gt)},handRail(e){for(const t of[0])e.tube([[t,0,-.4],[t,.8,-.35],[t,.86,-.2],[t,.3,.8],[t,-.3,.9]],.022,Gt,{n:7,steps:16})},diveBoard(e){e.box(.5,.05,3.2,0,.62,.2,vo),e.box(.46,.56,.5,0,.3,-1,rr);for(const t of[-1,1])e.bar([t*.22,0,-.2],[t*.22,.6,-.2],.03,Gt,6),e.tube([[t*.28,.6,-1.3],[t*.28,1.3,-1.2],[t*.28,1.3,-.1],[t*.28,.6,0]],.02,Gt,{n:6,steps:10})},poolSlide(e){const t=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1],[0,.42,1.4]].map(([o,a,s])=>[[o+.3,a+.22,s],[o+.26,a+.02,s],[o,a-.05,s],[o-.26,a+.02,s],[o-.3,a+.22,s]]);e.sheet(t,.02,{c:"#4f93c0",m:q});for(const o of[-1,1])e.bar([o*.28,0,-1.7],[o*.28,1.7,-1.15],.025,Gt,6),e.bar([o*.28,0,-.7],[o*.28,1.6,-.8],.025,Gt,6),e.tube([[o*.28,1.7,-1.15],[o*.28,2.25,-1.25],[o*.28,2.2,-.75],[o*.28,1.75,-.7]],.02,Gt,{n:6,steps:10});for(let o=1;o<6;o++)e.box(.56,.03,.1,0,o*.28,-1.7+o*.092,Gt)},guardChair(e){for(const t of[-.45,.45])for(const o of[-.6,.6])e.bar([t*1.3,0,o],[t*.75,1.9,o*.5],.035,vo,6);e.box(.75,.06,.6,0,1.9,-.02,vo),e.box(.75,.6,.05,0,2.22,-.3,vo);for(const t of[.45,.9,1.35])e.box(1-t*.2,.05,.1,0,t,.6-t*.15,vo)},pile(e){e.post(0,0,0,1,.13,{c:"#5c4a3a",m:rt},9,.12)},dockBox(e){e.box(.9,.5,.5,0,.25,0,vo),e.box(.96,.06,.56,0,.52,0,vo)}},Hd={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,poolSlide:170,guardChair:160,pile:220,dockBox:120},Gd=new Set(["poolLadder","handRail"]);function Vd(e){const t={};for(const[o,a]of Object.entries(qd)){const s=new Tt;a(s),t["site."+o]=e(s.build(),Hd[o],!Gd.has(o))}return t}function he(e,t,o,a,s,r,n,{rx:i=0,ry:f=0,rz:l=0}={}){return e.add(e.place(new Vo(t,o),a,s,r,i,f,l),n)}const go={c:"#8c9296",m:K},ao={c:"#25282b",m:K},jd={c:"#ecebe6",m:q},G0={c:"#2f5a35",m:me},nr={c:"#1a1b1d",m:oe},i2={c:"#6f5238",m:rt},Kd=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function Qd(e,t,o,a,s,r,n,i=.012){const f=r*.56,l=r*.17,c=f+l*1.3;[...String(t)].forEach((h,u,d)=>{const p=o+(u-(d.length-1)/2)*c,v=(g,x,m)=>e.box(m?f:l,m?l:r/2,i,p+g,a+x,s,n);for(const g of Kd[Number(h)]??"")({a:()=>v(0,r/2-l/2,!0),d:()=>v(0,-r/2+l/2,!0),g:()=>v(0,0,!0),b:()=>v(f/2-l/2,r/4,!1),c:()=>v(f/2-l/2,-r/4,!1),f:()=>v(-f/2+l/2,r/4,!1),e:()=>v(-f/2+l/2,-r/4,!1)})[g]()})}const l2={netPole(e){e.post(0,0,0,40,.42,go,10,.2),e.box(1.1,.25,1.1,0,.1,0,{c:"#9c978c",m:_e}),e.bar([-.9,39.6,0],[.9,39.6,0],.07,go,6),e.ball(0,40.05,0,.22,go,8,5)},flood(e){e.bar([0,20,0],[0,20,.7],.06,ao,6);for(const t of[-.55,.55])e.box(.7,.55,.3,t,20.1,.85,ao,{rx:.5}),e.add(e.place(new Vo(.6,.45),t,19.98,1,.5),{c:"#f6f2e2",m:Yt})},target(e){const t={s:6,m:q},o={c:"#bfc3bd",m:me};e.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],t,40),e.lathe([[.915,.4],[.66,.29]],o,40),e.lathe([[.66,.29],[.6,.265]],t,40),e.lathe([[.6,.265],[.31,.14]],o,40),e.lathe([[.31,.14],[.27,.122]],{c:"#f1f0ea",m:q},40),e.lathe([[.27,.122],[.09,.05]],o,32),e.lathe([[.09,.05],[.07,.03],[0,.03]],{c:"#16171a",m:oe},16);for(let a=0;a<16;a++){const s=a/16*Math.PI*2,r=Math.cos(s),n=Math.sin(s);e.bar([r*.91,.405,n*.91],[r*.1,.06,n*.1],.004,{c:"#9fa39d",m:q},3)}},balls(e){let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let a=0;a<36;a++){const s=o()*6.283,r=Math.sqrt(o())*3.2;e.ball(Math.cos(s)*r,.021,Math.sin(s)*r,.021,{c:a%9?"#f2f1ea":"#e9c43a",m:q},5,3)}},picker(e){const t={c:"#3d6b3e",m:q};for(const o of[-.5,.5])for(const a of[-.75,.8])e.add(e.place(new Je(.24,.24,.18,12),o,.24,a,0,0,Math.PI/2),nr);e.box(1.15,.12,2.1,0,.34,0,ao),e.box(1.1,.5,.8,0,.62,.6,t),e.box(1,.14,.5,0,.74,-.25,{c:"#d9d3c4",m:me});for(const o of[-.55,.55])for(const a of[-.75,.95])e.bar([o,.4,a],[o,1.9,a*.95],.025,go,5);for(const o of[1.2,1.6,1.9])e.bar([-.55,o,-.75],[.55,o,-.75],.015,go,4),e.bar([-.55,o,.95],[.55,o,.95],.015,go,4),e.bar([-.55,o,-.75],[-.55,o,.95],.015,go,4),e.bar([.55,o,-.75],[.55,o,.95],.015,go,4);e.box(1.2,.04,1.8,0,1.92,.1,go),e.bar([0,.3,-1.05],[0,.3,-1.7],.03,ao,5);for(const o of[-1.05,0,1.05])e.add(e.place(new Je(.22,.22,.9,10),o,.22,-2.1,0,0,Math.PI/2),{c:"#b9bec0",m:K}),e.bar([o,.45,-2.1],[0,.32,-1.7],.02,ao,4)},bay(e){e.box(1.6,.03,1.6,0,.015,.6,G0),e.post(0,.03,.6,.05,.02,nr,5),e.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:q}),e.box(.47,.36,.06,-1.5,1.27,.391,ao),he(e,.405,.282,-1.5,1.27,.426,{c:"#2c4f6e",m:Yt}),he(e,.29,.15,-1.5,.43,.434,nr),e.box(1.16,.7,.055,1.4,1.55,-.93,ao),e.bar([1.4,0,-.93],[1.4,1.31,-.93],.038,ao,6),he(e,1.074,.614,1.4,1.55,-.896,{c:"#33597a",m:Yt}),he(e,.33,.56,1.73,1.55,-.89,{c:"#183448",m:Yt});for(const t of[1.39,1.51,1.63,1.75])he(e,.24,.027,1.73,t,-.884,{c:"#68b9ae",m:Yt});e.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:me}),e.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:me}),e.box(1.2,.05,.6,0,.45,-1.7,i2),e.bar([0,0,-1.7],[0,.43,-1.7],.05,ao,6)},stall(e){e.box(1.5,.025,1.5,0,.0125,0,G0),e.post(0,.025,.2,.04,.018,nr,6),e.box(.4,.12,.3,-.55,.06,-.45,{c:"#2a2c2f",m:q});for(let t=0;t<7;t++)e.ball(-.65+t%4*.07,.15,-.5+Math.floor(t/4)*.08,.021,{c:"#f2f1ea",m:q},5,3);e.box(.05,1.05,1.3,1.5,.52,-.1,{c:"#5a6a5e",m:q}),e.box(.08,.06,1.32,1.5,1.07,-.1,ao)}};for(const e of[50,75,100,125,150,175,200,250,300])l2[`yard${e}`]=t=>{for(const o of[-1,1])t.box(.12,1.9,.12,o*1.15,.95,0,i2);t.box(2.8,1.4,.08,0,1.95,0,jd),t.box(2.84,.12,.1,0,2.7,0,{c:"#b3271f",m:q});for(const o of[.045,-.045])Qd(t,e,0,1.9,o,.95,{c:"#151719",m:oe},.014)};const Yd={windmill(e){e.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:rt},8),e.lathe([[.34,1.6],[0,2.05]],{s:4,m:q},8);for(let t=0;t<4;t++){const o=t*Math.PI/2+.3;e.box(.12,.9,.03,Math.cos(o)*0,1.55+Math.sin(o)*.45,.4,{s:6,m:rt},{rx:0})}e.box(.36,.5,.05,0,.25,.5,{c:"#141516",m:oe})},bridge(e){e.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:rt});for(const t of[-.72,.72])e.tube([[t,.3,-.9],[t,.75,0],[t,.3,.9]],.03,{s:1,m:rt},{n:5,steps:8})},rocks(e){for(const[t,o,a]of[[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]])e.ball(t,a*.55,o,a,{c:"#8a8378",m:_e},7,5,.75)},lighthouse(e){e.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:"#e8e6e0",m:q},12);for(const t of[.4,1])e.lathe([[.43-t*.075,t],[.4-t*.075,t+.25]],{c:"#b3271f",m:q},12);e.post(0,1.7,0,.35,.22,{c:"#f6f2e2",m:Yt},10),e.lathe([[.26,2.05],[0,2.35]],{c:"#b3271f",m:q},10)}},Zd={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};function Xd(e){const t={};for(const[o,a]of Object.entries(l2)){const s=new Tt;a(s),t["range."+o]=e(s.build(),Zd[o]??420,!/balls|target/.test(o))}for(const[o,a]of Object.entries(Yd)){const s=new Tt;a(s),t["mini."+o]=e(s.build(),160,!0)}return t}function fn(){const e=new Map,t=new Map,o=(s,r,n)=>(s.has(r)||s.set(r,ma(n(),r,s)),s.get(r)),a=s=>Math.round(s/20)*20;return{make:(s,r,n=!0)=>({geometry:s,material:o(e,a(r),Ol),range:a(r),castShadow:n}),makeNet:(s,r)=>({geometry:s,material:o(t,a(r),()=>Ul({instanced:!0})),range:a(r),castShadow:!1})}}function Jd(e=fn()){const{make:t,makeNet:o}=e;return{...Nd(t),...Wd(t,o),...Vd(t),...Zc(t),...Xd(t)}}const pt={c:"#1d1f21",m:K},Pn={c:"#17181a",m:q},V0={c:"#e4e1d8",m:oe},_o={c:"#a9afb2",m:K},ns={c:"#8d9192",m:K},Fa={c:"#3f6231",m:oe},is={c:"#5f8440",m:oe},vt={s:5,m:oe},j0={s:3,m:me},_d={c:"#33261c",m:_e},$d={c:"#1a1a1b",m:oe},K0=(e,t,o)=>Array.from({length:t},(a,s)=>o(s/t*Math.PI*2,e));function En(e,t,o,a,s,r,n=1,i=.8){const f=new la(s,1),l=f.attributes.position;for(let c=0;c<l.count;c++){const h=l.getX(c)*91.7+l.getY(c)*57.3+l.getZ(c)*33.1+n*7.7,u=.78+.44*Math.abs(Math.sin(h*3.1/s));l.setXYZ(c,l.getX(c)*u,l.getY(c)*u*i,l.getZ(c)*u)}return f.deleteAttribute("normal"),f.computeVertexNormals(),e.add(e.place(f,t,o,a),r)}const ls=(e,t,o,a)=>{for(const[s,r,n]of t)e.add(e.place(new V1(o,0),s,r,n),a)},eu={flag(e){const t=c=>[0,.72*c,.78*c];e.bar([0,0,0],t(1.55),.014,V0,6,!0),e.ball(...t(1.58),.024,{c:"#b08d3c",m:K},6,4),e.box(.05,.13,.03,0,.02,.012,_o);const s=(c,h)=>{const[,u,d]=t(1.5-c*.95);return[Math.sin(c*17+h*1.3)*.055*Math.min(1,h*1.6)+.02*Math.sin(c*6),u-h*1.42+.05*Math.sin(c*3.1)*h,d-.13*h*(1-c)+.03*h]},r=[],n=[],i=[],f=[],l=(c,h,u,d,p)=>{c.push([h,u,d,p],[p,d,u,h])};for(let c=0;c<13;c++)for(let h=0;h<5;h++){const u=c<7&&h<2,d=c/13,p=(c+1)/13,v=h/5,g=(h+1)/5;l(u?i:c%2?n:r,s(d,v),s(p,v),s(p,g),s(d,g))}for(let c=0;c<6;c++)for(let h=0;h<4;h++){const u=(c+.75)/13*.98,d=(h+.6)/11.5,p=.012,v=(g,x)=>[g[0]+x,g[1],g[2]];for(const g of[-.006,.006]){const x=[v(s(u-p,d-p),g),v(s(u+p,d-p),g),v(s(u+p,d+p),g),v(s(u-p,d+p),g)];f.push(g>0?x:x.reverse())}}e.faces(r,{c:"#a3202c",m:me}).faces(n,{c:"#e6e3dc",m:me}).faces(i,{c:"#27325c",m:me}).faces(f,{c:"#dedbd4",m:me})},rocker(e){for(const t of[-1,1])e.tube([[t*.25,.09,.42],[t*.25,.025,.12],[t*.25,.03,-.2],[t*.25,.13,-.52]],.02,vt,{n:5,steps:7}),e.bar([t*.25,.05,.27],[t*.26,.63,.25],.02,vt,6),e.bar([t*.23,.05,-.2],[t*.23,1.12,-.36],.02,vt,6),e.box(.085,.025,.56,t*.27,.645,.02,vt);e.box(.52,.03,.5,0,.405,.02,vt,{rx:.07}),e.box(.44,.05,.42,0,.44,.02,j0,{rx:.07});for(let t=-2;t<=2;t++)e.box(.052,.62,.016,t*.087,.8,-.295,vt,{rx:-.2});e.box(.5,.11,.024,0,1.1,-.355,vt,{rx:-.2}),e.box(.46,.05,.022,0,.5,-.235,vt,{rx:-.2});for(const t of[.2,.3])e.bar([-.25,t,.265],[.25,t,.265],.012,vt,5)},swing(e){for(let o=0;o<5;o++)e.box(.66*2,.022,.082,0,.45-o*.006,.2-o*.095,vt,{rx:.06});for(let o=0;o<4;o++)e.box(.66*2,.075,.02,0,.56+o*.11,-.255-o*.028,vt,{rx:-.24});for(const o of[-1,1])e.box(.06,.03,.5,o*.66,.68,-.02,vt),e.box(.05,.26,.05,o*.66,.55,.19,vt),e.box(.05,.56,.05,o*(.66-.03),.66,-.28,vt,{rx:-.24}),e.bar([o*.66,.66,.18],[o*.66,1.45,.02],.009,pt,4),e.bar([o*.66,.8,-.3],[o*.66,1.45,.02],.009,pt,4),e.bar([o*.66,1.45,.02],[o*.66,2.4,.02],.009,pt,4);e.box(.36,.3,.12,-.38,.62,-.17,j0,{rx:-.3})},pot(e){e.lathe([[0,0],[.13,0],[.19,.3],[.215,.31],[.215,.36],[.185,.36],[.18,.31]].reverse(),{s:1,m:_e},12),e.disc(0,.325,0,.18,_d,10),[[0,.5,0,.2,Fa],[.13,.43,.07,.14,is],[-.12,.45,.06,.15,Fa],[.02,.44,-.13,.15,is]].forEach(([t,o,a,s,r],n)=>En(e,t,o,a,s,r,n+1)),ls(e,K0(.17,9,(t,o)=>[Math.cos(t)*o*(1+.25*Math.sin(t*5)),.55+.07*Math.sin(t*3),Math.sin(t)*o]),.042,{s:6,m:oe}),ls(e,[[.03,.68,.03],[-.07,.64,-.04],[.09,.63,-.06]],.045,{s:6,m:oe})},basket(e){for(const t of[.4,2.5,4.6])e.bar([0,0,0],[Math.cos(t)*.17,-.42,Math.sin(t)*.17],.004,pt,3);e.lathe([[0,-.6],[.1,-.585],[.17,-.5],[.185,-.42]].reverse(),{c:"#5b4a35",m:_e},10),[[0,-.36,0,.18,Fa],[.15,-.45,.05,.13,is],[-.14,-.46,.07,.14,Fa],[.03,-.48,-.16,.13,is],[-.05,-.6,.16,.09,Fa]].forEach(([t,o,a,s,r],n)=>En(e,t,o,a,s,r,n+5,1)),ls(e,K0(.2,11,(t,o)=>[Math.cos(t)*o,-.4-.11*Math.abs(Math.sin(t*2.5)),Math.sin(t)*o]),.038,{s:6,m:oe}),ls(e,[[.05,-.22,.05],[-.08,-.25,-.02]],.04,{s:6,m:oe})},letters(e){e.box(.36,.2,.1,0,0,.052,{s:1,m:K}),e.box(.38,.025,.125,0,.108,.06,{s:1,m:K},{rx:.22});for(const t of[-1,1])e.tube([[t*.1,-.1,.07],[t*.1,-.15,.09],[t*.1,-.14,.13]],.006,{s:1,m:K},{n:4,steps:4})},aircon(e){e.box(.52,.37,.42,0,.2,.2,{c:"#d3d0c6",m:K});const t=[];for(const o of[-1,1])for(let a=0;a<7;a++){const s=.07+a*.038,r=o*.263;t.push([[r,s,o*.36],[r,s,-o*.36+.4*(o<0)+.04*(o>0)],[r,s+.016,-o*.36+.4*(o<0)+.04*(o>0)],[r,s+.016,o*.36]].map(([n,i,f])=>[n,i,Math.max(.06,f)]))}for(let o=0;o<9;o++){const a=.055+o*.033;t.push([[-.2,a,.413],[.2,a,.413],[.2,a+.018,.413],[-.2,a+.018,.413]])}e.faces(t,{c:"#5b5d5c",m:K});for(const o of[-1,1])e.box(.16,.36,.02,o*.34,.2,.03,V0);e.beam([0,-.3,.02],[0,.01,.36],.03,.03,ns)},dish(e){e.box(.12,.16,.03,0,0,.015,ns),e.tube([[0,0,.02],[0,.02,.2],[0,.16,.28],[0,.42,.28]],.022,ns,{n:6,steps:8});const t=new ja(.62,14,5,0,Math.PI*2,0,.47);t.scale(1,.9,1.12),t.rotateX(Math.PI/2+.62);const o=t.clone(),a=o.index.array;for(let s=0;s<a.length;s+=3)[a[s],a[s+1]]=[a[s+1],a[s]];o.computeVertexNormals(),e.add(e.place(t,0,.74,-.16),{c:"#a5a8a6",m:oe}),e.add(e.place(o,0,.74,-.163),{c:"#b9bbb7",m:oe}),e.bar([0,.3,.31],[0,.42,.78],.012,ns,5),e.box(.07,.07,.12,0,.45,.79,ns,{rx:-.5})},hose(e){e.box(.12,.2,.05,0,.02,.025,pt);for(let t=0;t<4;t++)e.torus(0,-.02-t*.012,.05+t*.022,.19-.008*(t%2),.0125,{s:4,m:q},{n:5,m:18,flat:!1});e.tube([[.17,-.1,.07],[.2,-.4,.08],[.16,-.72,.14],[.02,-.78,.24]],.0125,{s:4,m:q},{n:5,steps:9})},bike(e){const o=[-.5,.31,0],a=[.5,.31,0],s=[-.17,.74,0],r=[.33,.76,0],n=[-.06,.29,0],i={s:4,m:K};for(const[f]of[o,a]){e.torus(f,.31,0,.31-.02,.022,$d,{n:5,m:20,flat:!1}),e.torus(f,.31,0,.31-.045,.009,_o,{n:4,m:18,flat:!1});for(let l=0;l<6;l++){const c=l*Math.PI/6;e.bar([f+Math.cos(c)*(.31-.04),.31+Math.sin(c)*(.31-.04),0],[f-Math.cos(c)*(.31-.04),.31-Math.sin(c)*(.31-.04),0],.0028,_o,3)}}for(const[f,l,c]of[[s,r,.017],[n,r,.02],[n,s,.017],[r,a,.015]])e.bar(f,l,c,i,6);for(const f of[-1,1])e.bar(o,[-.17,.68,f*.03],.01,i,5),e.bar(o,[-.06,.29,f*.03],.01,i,5);e.bar(s,[-.2,.86,0],.013,_o,5),e.box(.25,.045,.13,-.2,.88,0,Pn),e.bar(r,[.3,.92,0],.013,_o,5),e.tube([[.2,.96,.28],[.3,.95,.12],[.31,.93,0],[.3,.95,-.12],[.2,.96,-.28]],.012,pt,{n:5,steps:10}),e.torus(-.06,.29,.03,.085,.008,pt,{n:4,m:12,flat:!1}),e.bar([-.06,.29,.05],[.02,.15,.07],.009,_o,4),e.bar([-.06,.29,-.05],[-.14,.43,-.07],.009,_o,4),e.bar([-.12,.27,.03],[-.17,0,.19],.009,pt,4)},trike(e){const t=(o,a,s,r,n)=>e.add(e.place(new Je(s,s,r,14),o,s,a,0,0,Math.PI/2),n);t(0,.34,.2,.09,Pn),t(0,.34,.1,.1,{s:5,m:q});for(const o of[-1,1])t(o*.23,-.3,.11,.09,Pn),t(o*.23,-.3,.05,.1,{s:5,m:q});e.box(.12,.05,.5,0,.2,-.02,{s:3,m:q},{rx:.1}),e.box(.28,.06,.26,0,.2,-.24,{s:4,m:q}),e.box(.27,.24,.05,0,.34,-.37,{s:4,m:q},{rx:-.25}),e.bar([-.06,.2,.34],[-.05,.52,.22],.018,{s:3,m:q},6),e.bar([.06,.2,.34],[.05,.52,.22],.018,{s:3,m:q},6),e.bar([-.22,.54,.17],[.22,.54,.17],.017,{s:5,m:q},6,!0)},gas(e){const t={c:"#84888a",m:K},o={c:"#a9aca8",m:K};e.bar([-.2,-.1,.13],[-.2,.52,.13],.021,t,6),e.bar([-.2,.52,.13],[-.08,.52,.13],.021,t,6),e.box(.05,.05,.05,-.2,.22,.13,{c:"#6d5a35",m:K}),e.add(e.place(new Je(.075,.075,.045,10),-.2,.42,.16,Math.PI/2),t),e.box(.25,.23,.16,.02,.4,.13,o),e.add(e.place(new Je(.115,.115,.15,12),.02,.36,.13,Math.PI/2),o),e.box(.13,.07,.012,.02,.45,.216,{c:"#26292a",m:q}),e.bar([.1,.52,.13],[.2,.56,.13],.018,t,6),e.bar([.2,.56,.13],[.2,.68,.13],.018,t,6),e.bar([.2,.68,.14],[.2,.68,-.01],.018,t,6)},wreath(e){for(let t=0;t<9;t++){const o=t/9*Math.PI*2;En(e,Math.cos(o)*.17,Math.sin(o)*.17,.045,.072,t%3?Fa:is,t+2,1)}ls(e,[[.1,-.17,.1],[.16,-.1,.1],[.05,-.2,.1]],.034,{s:6,m:oe})},lamp(e){e.post(0,-.2,0,2,.042,pt,8,.036),e.post(0,0,0,.09,.09,pt,8,.05),e.box(.2,.02,.2,0,1.81,0,pt),e.add(e.place(new Je(.105,.075,.26,6,1),0,1.95,0),{c:"#ffe3ae",m:Yt});for(let t=0;t<6;t++){const o=t/6*Math.PI*2+Math.PI/6;e.bar([Math.sin(o)*.077,1.82,Math.cos(o)*.077],[Math.sin(o)*.108,2.08,Math.cos(o)*.108],.007,pt,4)}e.add(e.place(new K2(.15,.12,6),0,2.14,0),pt),e.ball(0,2.22,0,.022,pt,6,4)}},tu={flag:[200,!0],rocker:[100,!1],swing:[120,!1],pot:[100,!1],basket:[100,!1],letters:[60,!1],aircon:[120,!1],dish:[140,!1],hose:[60,!1],bike:[80,!1],trike:[80,!1],lamp:[160,!0],gas:[75,!1],wreath:[70,!1]};function ou(e=fn()){const t={};for(const[o,a]of Object.entries(eu)){const s=new Tt;a(s),t["home."+o]=e.make(s.build(),...tu[o])}return t}const Vt={c:"#9a7350",m:rt},cs={c:"#6a4d36",m:rt},Na={c:"#e6e3dc",m:oe},Da={c:"#a5abae",m:K},Ft={c:"#222528",m:K},$o={c:"#9aa09f",m:K},au={c:"#5a5652",m:_e},su={c:"#8d867b",m:_e},ru={c:"#3d2e22",m:_e},nu={c:"#48683a",m:oe},iu={c:"#57a9b8",m:q},ea={s:5,m:oe},mo={s:1,m:oe},lu=(e,t,o)=>[[-e/2,0],[e/2,0],[e/2,t],[0,o],[-e/2,t]],c2={shed(e){e.plate(lu(2.4,1.9,2.65),3,0,.08,0,ea),e.box(2.4+.1,.1,3+.1,0,.05,0,cs);for(const f of[-1,1])e.sheet([[[f*(2.4/2+.16),1.9-.03,3/2+.16],[f*(2.4/2+.16),1.9-.03,-3/2-.16]],[[0,2.65+.14,3/2+.16],[0,2.65+.14,-3/2-.16]]].map(l=>f>0?l:l.slice().reverse()),.06,au);for(const f of[-1,1])for(const l of[-1,1])e.box(.09,1.9,.09,f*(2.4/2),.08+1.9/2,l*(3/2),mo);const r=3/2+.015;e.box(1.34,1.72,.04,0,.96,r,mo);const n=[],i=[];for(const f of[-1,1]){e.box(.6,1.62,.05,f*.31,.95,r+.012,ea),e.beam([f*.56,.2,r+.045],[f*.06,1.7,r+.045],.02,.07,mo),e.box(.05,.12,.06,f*.06,.98,r+.04,Ft);for(const l of[.32,1.58]){const c=(u,d)=>[f*u,l+d,r+.043],h=[c(.39,-.012),c(.65,-.025),c(.65,.025),c(.39,.012)];i.push(f>0?h:h.reverse())}for(let l=0;l<7;l++){const c=f*1.2029999999999998,h=.35+l*.24;n.push([[c,h,f*1.45],[c,h,-f*1.45],[c,h+.012,-f*1.45],[c,h+.012,f*1.45]])}e.box(.055,.12,3+.32,f*(2.4/2+.14),1.9-.08,0,mo),e.beam([0,2.65+.115,3/2+.16],[f*(2.4/2+.15),1.9-.05,3/2+.16],.05,.085,mo)}e.faces(n,{c:"#4c4a46",m:oe}).faces(i,Ft),e.box(.5,.42,.03,-2.4/2,1.3,.1,{c:"#39464c",m:q},{ry:Math.PI/2}).box(.58,.5,.02,-2.4/2,1.3,.1,mo,{ry:Math.PI/2}),e.box(.025,.45,.024,-2.4/2-.015,1.3,.1,mo).box(.024,.024,.5,-2.4/2-.015,1.3,.1,mo),e.box(.09,.045,.64,-2.4/2-.03,1.04,.1,mo)},trampoline(e){e.disc(0,.88,0,1.95-.28,{c:"#121315",m:me},28),e.lathe([[1.95-.3,.88+.01],[1.95-.28,.88+.04],[1.95+.06,.88+.045],[1.95+.08,.88+.005]].reverse(),{s:3,m:me},24),e.torus(0,.88-.03,0,1.95,.028,Da,{n:4,m:24});for(let a=0;a<4;a++){const s=a/4*Math.PI*2+.39,r=s+.62,n=i=>[Math.cos(i)*1.95,0,Math.sin(i)*1.95];e.bar([n(s)[0],.03,n(s)[2]],[n(r)[0],.03,n(r)[2]],.024,Da,5);for(const i of[s,r])e.bar([n(i)[0],.03,n(i)[2]],[n(i)[0],.88-.03,n(i)[2]],.024,Da,5)}for(let a=0;a<8;a++){const s=a/8*Math.PI*2+.39,r=Math.cos(s),n=Math.sin(s);e.tube([[r*(1.95+.02),.2,n*(1.95+.02)],[r*(1.95+.06),1.2,n*(1.95+.06)],[r*(1.95+.02),2.4,n*(1.95+.02)],[r*(1.95-.16),2.62,n*(1.95-.16)]],.024,{c:"#26282b",m:me},{n:4,steps:6})}e.torus(0,2.6,0,1.95-.16,.014,{c:"#26282b",m:me},{n:3,m:24})},trampolineNet:null,roundPool(e){e.lathe([[1,.03],[1,1.28]],{s:5,m:K},32),e.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.25]],Na,32),e.lathe([[.95,1.25],[.95,1.14]],{c:"#34759b",m:q},32),e.lathe([[1,0],[1.008,.065]],$o,32),e.disc(0,1.16,0,.965,iu,32);for(let t=0;t<12;t++){const o=t/12*Math.PI*2;e.box(.035,1.28,.05,Math.cos(o)*1.012,.64,Math.sin(o)*1.012,Na,{ry:-o})}},poolSteps(e){for(const t of[-1,1])e.bar([t*.28,0,-.45],[t*.28,2,-.02],.022,Na,6),e.bar([t*.28,0,.4],[t*.28,2,.1],.022,Na,6);for(let t=1;t<5;t++)e.box(.54,.03,.11,0,t*.27,-.45+t*.06,Na),e.box(.54,.03,.11,0,t*.27,.4-t*.045,Na)},playset(e){for(const o of[-.7,.7])for(const a of[-.7,.7])e.box(.1,2.5,.1,o-1.3,1.25,a,Vt);for(let o=-4;o<=4;o++)e.box(1.5,.035,.15,-1.3,1.35,o*.165,Vt);for(const o of[-.72,.72]){for(const a of o<0?[0,1,2,3,4,5]:[0,1,4,5])e.box(.1,.75,.025,-1.9+a*.24,1.75,o,Vt);if(o<0)e.box(1.5,.07,.07,-1.3,2.12,o,cs);else for(const a of[-1,1])e.box(.43,.07,.07,-1.3+a*.535,2.12,o,cs)}for(const o of[-1,1])e.box(.025,.75,.18,-2.02,1.75,o*.5,Vt),e.box(.07,.07,.4,-2.02,2.12,o*.54,cs);for(const o of[-1,1])e.sheet([[[.2,2.42,o*1],[-2.8+0,2.42,o*1]],[[.2,3.1,0],[-2.8,3.1,0]]].map(a=>o>0?a:a.slice().reverse()),.03,{s:4,m:me});const t=[[1.38,.75],[1.34,.95],[1,1.4],[.55,2],[.25,2.5],[.2,2.9]].map(([o,a])=>[[-1.04,o+.14,a],[-1.06,o,a],[-1.54,o,a],[-1.56,o+.14,a]]);e.sheet(t,.018,{s:3,m:q},{ends:!0});for(const o of[-1,1])e.beam([-2.05-.65,0,o*.28],[-2.02,1.35,o*.28],.05,.09,Vt);for(let o=1;o<5;o++)e.box(.04,.05,.6,-2.7+o*.14,o*.28,0,Vt);e.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,Vt);for(const o of[-1,1])e.beam([2.55,2.28,0],[2.75,0,o*1.15],.1,.1,Vt);e.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,Vt);for(const o of[.45,1.7]){for(const a of[-1,1])e.bar([o+a*.22,2.24,0],[o+a*.22,.55,0],.01,Da,4);e.box(.46,.03,.16,o,.54,0,{s:6,m:q})}},gardenBed(e){for(const t of[-1,1])e.box(1.02,.3,.04,0,.15,t*.49,Vt),e.box(.03,.3,.96,t*.495,.15,0,Vt);e.box(.96,.02,.94,0,.25,0,ru);for(let t=0;t<10;t++){const o=-.4+t%5*.2,a=t<5?-.22:.22,s=.16+t*37%7*.03;e.add(e.place(new la(.1,0),o,.25+s*.5,a),t%3?nu:{c:"#5d7d3c",m:oe})}},firePit(e){e.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),su,14),e.disc(0,.1,0,.4,{c:"#191715",m:oe},14);for(const t of[0,1.1,2.2])e.bar([Math.cos(t)*-.3,.12,Math.sin(t)*-.3],[Math.cos(t)*.3,.2,Math.sin(t)*.3],.05,cs,6,!0)},lawnChair(e){for(let t=0;t<4;t++)e.box(.5,.025,.1,0,.36-t*.02,.2-t*.12,ea,{rx:.16});for(let t=-2;t<=2;t++)e.box(.1,.75,.022,t*.11,.66,-.34,ea,{rx:-.38});for(const t of[-1,1])e.box(.13,.025,.66,t*.32,.56,-.02,ea),e.box(.07,.56,.025,t*.31,.28,.26,ea),e.beam([t*.27,.4,.28],[t*.27,.08,-.42],.025,.11,ea)},acUnit(e){e.box(1,.1,1,0,.02,0,{c:"#a39e94",m:_e}),e.box(.76,.74,.76,0,.46,0,$o);const t=[];for(let o=0;o<15;o++)for(const a of[-1,1]){const s=.14+o*.043,r=a*.388,n=a*.346;t.push([[-n,s,r],[n,s,r],[n,s+.026,r],[-n,s+.026,r]],[[r,s,n],[r,s,-n],[r,s+.026,-n],[r,s+.026,n]])}e.faces(t,Ft);for(const o of[-1,1])for(const a of[-1,1])e.box(.056,.75,.056,o*.36,.465,a*.36,$o);e.box(.8,.045,.8,0,.81,0,$o),e.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],Ft,18),e.disc(0,.838,0,.3,{c:"#191a1b",m:oe},18);for(let o=0;o<4;o++)e.box(.62,.01,.012,0,.865,0,Ft,{ry:o*Math.PI/4});e.post(0,.84,0,.035,.068,$o,10);for(let o=0;o<3;o++){const a=o*Math.PI*2/3;e.box(.21,.009,.075,Math.cos(a)*.17,.847,Math.sin(a)*.17,$o,{ry:-a+.42})}e.bar([.3,.3,-.38],[.3,.3,-.8],.02,Da,5)},cart(e){const t=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]],o=([a,s,r])=>[[s,a,r],[-s,a,r],[-s,a,-r],[s,a,-r],[s,a,r]];e.sheet(t.map(o),.015,{s:1,m:q}),e.box(.62,.06,.74,0,1,0,{s:1,m:q},{rx:.04}),e.box(.5,.04,.06,0,1,-.39,{s:1,m:q});for(const a of[-1,1])e.add(e.place(new Je(.12,.12,.05,12),a*.24,.12,-.27,0,0,Math.PI/2),Ft);e.box(.3,.2,.02,0,.72,.315,{c:"#d8d6cf",m:oe},{rx:-.08})},driveHoop(e){e.bar([0,0,-.45],[0,2.6,-.45],.06,Ft,8),e.bar([0,2.55,-.45],[0,3.35,-.014],.045,Ft,7),e.bar([0,2.2,-.45],[0,3.02,-.014],.03,Ft,6),n2(e,!0)},grill(e){e.box(1.2,.05,.5,0,.86,0,Ft),e.box(.66,.28,.52,0,.98,0,Ft),e.add(e.place(new Je(.26,.26,.66,10,1,!1,0,Math.PI),0,1.1,0,0,0,Math.PI/2),$o),e.bar([-.22,1.2,.28],[.22,1.2,.28],.014,Da,5),e.box(.7,.56,.46,0,.46,0,{c:"#33373a",m:K});for(const t of[-1,1])for(const o of[-.2,.2])e.box(.04,.84,.04,t*.5,.42,o,Ft)},patioSet(e){e.box(1.5,.04,.95,0,.72,0,{s:1,m:K});for(const t of[-.65,.65])for(const o of[-.4,.4])e.box(.05,.72,.05,t,.36,o,{s:1,m:K});for(const[t,o,a]of[[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]){const s=a?1:-1;e.box(.46,.05,.46,t,.43,o,{s:5,m:me}),e.box(.46,.5,.04,t,.7,o+s*.23,{s:5,m:me});for(const r of[-1,1])for(const n of[-1,1])e.box(.03,.42,.03,t+r*.2,.21,o+n*.2,{s:1,m:K})}}};delete c2.trampolineNet;const cu={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};function fu(e=fn()){const t={};for(const[l,c]of Object.entries(c2)){const h=new Tt;c(h),t["yard."+l]=e.make(h.build(),cu[l],!0)}const o=1.95,a=24,s=[],r=[],n=[],i=[];for(let l=0;l<=a;l++){const c=l/a*Math.PI*2,h=Math.cos(c),u=Math.sin(c);for(const[d,p]of[[.92,o-.16],[2.6,o-.16]])s.push(h*p,d,u*p),r.push(h,0,u),n.push(c*o,d);if(l<a){const d=l*2;i.push(d,d+1,d+2,d+1,d+3,d+2)}}const f=new we;return f.setAttribute("position",new Le(s,3)),f.setAttribute("normal",new Le(r,3)),f.setAttribute("uv",new Le(n,2)),f.setAttribute("color",new Le(new Float32Array(s.length).fill(1),3)),f.setIndex(i),f.computeBoundingSphere(),t["yard.trampolineNet"]=e.makeNet(f,160),Object.assign(t,ou(e))}const hu=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]],du=(e,t,o)=>"table"+e+"x"+t+(o?"Poly":"Mono"),Te={c:"#959c9c",m:K},f2={s:1,m:K},no={c:"#343a3c",m:Ua},Q0="#eceee6",uu={c:"#bdc8bf",m:q},ir={c:"#c3d4d4",m:q},ot={c:"#7f8581",m:K};function pu(e,t,o,a){const s={c:a?"#263f62":"#242e39",m:q};e.sheet([-.5,.5].map(i=>[.5,-.5].map(f=>[f,-i,i])),.012,f2);for(const i of[-.46,.46])e.beam([i,.485,-.5],[i,-.515,.5],.013,.04,Te);const r=[],n=(i,f)=>[i,.018-f,f];for(let i=0;i<t;i++)for(let f=0;f<o;f++){const l=-.5+(f+.012)/o,c=-.5+(f+.985)/o,h=-.5+(i+.017)/t,u=-.5+(i+.975)/t;r.push([n(c,h),n(l,h),n(l,u),n(c,u)])}e.faces(r,s)}function Y0(e,t){e.box(1,1.08,t?.037:.028,0,.46,0,Te),e.box(t?1.55:1.25,.075,.07,0,.015,0,ot),e.box(1.35,.033,.055,0,.986,0,Te),e.beam([0,.99,t?-.77:-.47],[0,.91,t?.2:.47],.55,.045,Te),e.beam([0,.44,0],[0,.96,t?-.54:.39],.48,.035,Te)}function ui(e,t,o,a,s,r,n){he(e,s,r,t,o,a,no);for(let i=0;i<n;i++)he(e,s*.96,r*.61/n,t,o+r*((i+.5)/n-.5),a+.014,ot,{rx:-.42})}function lr(e,t,o=t){e.box(.94,.13,.92,0,.065,0,ot),e.box(1,.76,1,0,.49,0,{s:1,m:K}),e.box(1.025,.065,1.025,0,.9,0,Te),t?(ui(e,0,.47,.504,.9,.52,7),he(e,.018,.54,0,.47,.534,Te)):(ui(e,-.15,.48,.504,.6,.51,6),he(e,.258,.56,.318,.48,.505,no),he(e,.235,.525,.318,.48,.509,Te),he(e,.023,.088,.244,.48,.514,no));for(const a of o?[-.24,.24]:[0]){const s=o?.22:.34;e.lathe([[s,.925],[s,1.005],[s*.88,1.015]],Te,16,a),e.disc(a,1.015,0,s*.88,no,16),e.disc(a,1.019,0,s*.23,ot,8);for(let r=0;r<4;r++)he(e,s*1.8,.012,a,1.023,0,Te,{rx:-Math.PI/2,rz:r*Math.PI/4})}}function Bn(e,t){const o=t==="gable"?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:t==="gothic"?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:Array.from({length:11},(a,s)=>[-Math.cos(s*Math.PI/10)*.5,Math.sin(s*Math.PI/10)]);e.plate(o,1,0,-.012,0,{s:1,m:q});for(const a of[-.5,-.25,0,.25,.5])for(let s=1;s<o.length;s++){const[r,n]=o[s-1],[i,f]=o[s];e.beam([r,n,a],[i,f,a],.009,.009,f2)}for(const[a,s]of[o[1],o[Math.floor(o.length/2)],o.at(-2)])e.box(.012,.016,1.003,a,s,0,Te);for(const a of[-.496,.496])e.box(.016,.1,1,a,.035,0,ot)}const h2={rackBent:e=>Y0(e,!1),carportBent:e=>Y0(e,!0),inverter(e){e.box(1,.12,1,0,.06,0,"#b2aba0"),e.box(.82,.8,.8,0,.52,0,uu),e.box(.87,.08,.87,0,.95,0,Te),ui(e,0,.36,.405,.64,.28,5),he(e,.26,.125,0,.72,.405,no),he(e,.17,.053,-.015,.73,.41,ir)},fence(e){for(const t of[-.49,0])e.box(.012,1.06,.5,t,.47,0,Te);for(const t of[.12,.51,.92])e.box(1,.018,.16,0,t,0,Te);for(let t=0;t<8;t++){const o=-.5+t/8;e.beam([o,.12,0],[o+.125,.51,0],.003,.009,Te),e.beam([o,.51,0],[o+.125,.12,0],.003,.009,Te)}},hvac:e=>lr(e,!1),hvacTwin:e=>lr(e,!1,!0),coolingCell:e=>lr(e,!0),coolingSingle:e=>lr(e,!0,!1),duct(e){e.box(1,.68,.84,0,.61,0,Te);for(const t of[-.43,0,.43])e.box(.023,.73,.91,t,.61,0,ot),e.box(.063,.23,1,t,.115,0,no)},walkway(e){for(const t of[-.375,-.125,.125,.375])e.box(.236,.98,1,t,.5,0,"#a29f93")},stack(e){e.box(1,.08,1,0,.04,0,ot),e.post(0,.06,0,.8,.24,Te,10),e.post(0,.87,0,.11,.4,ot,10,.25),e.disc(0,.985,0,.2,no,10)},curb(e){e.box(1,1,1,0,.5,0,ot),e.box(1.05,.15,1.05,0,.08,0,no)},hoodStack(e){e.box(1,.08,1,0,.04,0,ot),e.post(-.16,.06,0,.72,.23,Te,10),e.box(.75,.3,.54,.02,.81,0,Te),e.box(.37,.38,.56,.23,.68,0,ot)},dome(e){e.box(1,.27,1,0,.135,0,ot),e.box(.96,.1,.96,0,.31,0,Te),e.ball(0,.34,0,.47,ir,10,5,1.3)},flatLight(e){e.box(1,.66,1,0,.33,0,ot),e.box(.91,.25,.91,0,.77,0,ir),e.box(.024,.05,.93,0,.91,0,Te)},ridgeLight(e){e.box(1,.23,1,0,.115,0,ot),e.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,ir),e.box(.026,.05,1,0,.985,0,Te)},planting(e){e.box(1,.4,1,0,.2,0,"#635e4e"),e.box(.985,.48,.985,0,.63,0,"#68804f");for(let t=0;t<7;t++)e.ball(Math.sin(t*41)*.39,.82,Math.cos(t*69)*.35,.082,t%2?"#7e8b55":"#597249",5,3,1.1)},terrace(e){e.box(1,.16,1,0,.08,0,"#b9b0a1");for(const t of[-.36,.34])e.box(.17,.46,.25,t,.38,-.33,"#8e8272"),e.ball(t,.69,-.33,.098,"#61724e",7,4,2.6);e.post(0,.16,.15,.52,.018,Te,6),e.post(0,.68,.15,.05,.105,"#897461",10);for(const t of[-.16,.16])e.box(.083,.09,.15,t,.49,.15,ot),e.box(.02,.38,.15,t*1.23,.62,.15,ot),e.box(.045,.3,.085,t,.31,.15,Te)},pool(e){e.box(1,.8,1,0,.4,0,"#d0c7ae"),e.box(.94,.05,.9,0,.81,0,"#3c9ca9");for(const t of[-.44,.44])e.box(.94,.07,.013,0,.85,t,"#6dafa9")},helipad(e){e.post(0,0,0,.5,.5,"#747979",36),e.torus(0,.58,0,.431,.009,"#e3c75c",{m:36,n:3});for(const t of[-.095,.095])e.box(.045,.08,.32,t,.63,0,Q0);e.box(.17,.08,.045,0,.63,0,Q0)},gable:e=>Bn(e,"gable"),gothic:e=>Bn(e,"gothic"),tunnel:e=>Bn(e,"tunnel"),endDoor(e){e.box(1,1,1,0,.5,0,ot);for(const t of[-.24,.24])he(e,.454,.946,t,.487,.521,no),he(e,.419,.397,t,.73,.54,"#58787a"),he(e,.419,.415,t,.267,.54,"#476569"),e.box(.019,.15,.14,t*.22,.486,.596,Te)},ridgeVent(e){e.box(1,.55,1,0,.275,0,no),e.box(1.14,.19,1.03,0,.8,0,Te,{rz:.24})}};for(const[e,t]of hu)for(const o of[!1,!0])h2[du(e,t,o)]=a=>pu(a,e,t,o);const vu=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;function gu({make:e}){const t={};for(const[o,a]of Object.entries(h2)){const s=new Tt;a(s);const r=vu.test(o);t["roof."+o]=e(s.build(),o.startsWith("table")||["gable","gothic","tunnel"].includes(o)?850:r?280:400,!r)}return t}const J={c:"#f4f2eb",m:K},X={c:"#989e9c",m:K},se={c:"#414749",m:K},qa={c:"#292c2c",m:Ua},xt={c:"#384f59",m:q},mt={c:"#d0cabc",m:_e},Xt={c:"#b09473",m:rt},pi={c:"#f4e1a4",m:Yt},Xr={s:1,m:K},Z0={c:"#50655e",m:q};function Oo(e,t,o=1.16,a=.49,s=!1){const r=a,n=s?se:qa,i=s?.09:.22;e.bar([-o,r,t],[o,r,t],a*.26,se,6);for(const f of[-1,1])e.bar([f*(o-i),r,t],[f*(o+.015),r,t],a,n,10,!0),s||e.bar([f*(o+.018),r,t],[f*(o+.045),r,t],a*.48,X,6,!0)}function d2(e,t,o,a,s=J){e.bar([0,t,-o/2+a*.52],[0,t,o/2-a*.52],a,s,14);for(const r of[-1,1]){const n=r*(o/2-a*.52);e.bar([0,t,n],[0,t,n+r*a*.35],a*.92,s,14,!0),e.bar([0,t,n+r*a*.34],[0,t,n+r*a*.52],a*.63,s,12,!0)}}function u2(e,t,o,a,s=.05){e.box(t,o,a,0,s+o/2,0,J).box(t+.16,.15,a+.18,0,s+o+.035,0,X);const r=-t*.22,n=Math.min(2.08,o-.2),i=a/2;he(e,1.04,n,r,s+n/2,i+.008,se),he(e,.92,n-.08,r,s+n/2-.016,i+.014,X),he(e,.49,.48,r,s+1.56,i+.021,xt),he(e,.14,.055,r+.335,s+1.01,i+.023,se);const f={ry:Math.PI/2};for(const l of[-.25,.24]){const c=s+o*.61;he(e,a*.2,.86,t/2+.009,c,a*l,se,f);for(const h of[-1,1])he(e,a*.1-.065,.758,t/2+.015,c,a*l+h*a*.05,xt,f);he(e,a*.2+.06,.044,t/2+.022,c-.437,a*l,X,f)}}function Ui(e,t,o,a,s,r,n,i,f=!1){const l=[],c=[];for(let h=-o;h<=o;h++){const u=h*a,d=[[s,.078],[s+.064,.043],[s+.064,-.043],[s,-.078]].map(([v,g])=>[t*v,r,u+t*g]),p=d.map(([v,g,x])=>[v,g+n,x]);for(let v=0;v<3;v++)l.push([d[v],d[v+1],p[v+1],p[v]]);f&&l.push(p),h%2===0&&c.push([[.07,-.032],[.07,.032],[.34,.032],[.34,-.032]].map(([v,g])=>[t*(s+.069),r+v,u-t*g]))}e.faces(l,i).faces(c,"#eeb542")}function sa(e,t){e.box(2.84,.26,t-.65,0,1.25,0,se);for(const o of[-1,1])e.box(.27,.24,.61,0,.9,o*(t/2-.15),se)}function X0(e,t,o,a){for(const s of[-1,1])e.box(.12,o,t-.62,s*1.48,1.4+o/2,0,J),e.box(3.04,o,.13,0,1.4+o/2,s*(t/2-.36),J),Ui(e,s,4,(t-.9)/8,1.54,1.4,o,X,a);a||e.box(3.1,.19,t-.56,0,1.4+o,0,X)}function J0(e,t,o){sa(e,t);for(const a of[-1,1])e.plate([[a*.62,1.24],[a*1.5,2.37],[a*1.48,2.58],[a*.56,1.44]],t-.84,0,0,0,J),e.box(.13,1.45,t-.8,a*1.49,3.02,0,J),e.box(2.94,2.19,.16,0,2.64,a*(t/2-.46),J),Ui(e,a,3,t*.127,1.555,2.295,1.45,X,!o);o&&(e.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],t-.83,0,0,0,J),e.box(.95,.16,t-2,0,4.48,0,X))}const mu={hopperBay(e){e.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,J),e.box(1.12,.16,2.69,0,.13,0,se)},bulkLoad(e){e.plate([[-1.36,0],[1.36,0],[.9,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:"#555354",m:5})},wearPatch(e){for(const[t,o]of[[0,0],[1,.21],[2,-.16],[3,.24],[4,-.1]])e.box(.045,.29,.59,0,.29+o,(t-2)*.49,{c:t%2?"#cbac85":"#bdbfb3",m:0},{rx:t%2?.19:-.12})},truck(e){for(const t of[-.92,.92])Oo(e,t,.76,.46,!0);for(const t of[-1,1])e.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,t*.92,0,0,se,{ry:Math.PI/2});e.box(1.9,.32,1,0,.92,0,se)},boxcar(e){const t=cl.boxcar.l;sa(e,t),X0(e,t,3,!1);for(const o of[-1,1]){e.box(.14,2.69,3.65,o*1.57,2.86,0,J).box(.08,.1,6.4,o*1.65,4.22,-1.2,se);for(let a=-2;a<=2;a++)he(e,3.46,.047,o*1.646,2.86+.45*a,0,se,{ry:o*Math.PI/2});e.bar([o*1.67,1.54,1.34],[o*1.67,4.18,1.34],.036,X,5),he(e,.51,.093,o*1.649,2.29,1.13,X,{ry:o*Math.PI/2})}},gondola(e){sa(e,16),X0(e,16,1.66,!0),e.box(2.85,.12,15.3,0,1.4,0,Xt)},openHopper:e=>J0(e,15,!1),coveredHopper:e=>J0(e,17.7,!0),tankCar(e){sa(e,17.5),d2(e,2.78,16.5,1.48),e.post(0,4.17,0,.29,.46,X,10),e.box(.95,.08,2.25,.42,4.12,0,se);for(const t of[-1,1])e.beam([1.48,1.31,t],[.93,4.28,t],.065,.07,X);for(let t=0;t<8;t++)e.box(.08,.065,2,1.47-t*.071,1.53+t*.35,0,X)},wellCar(e){sa(e,18.3),e.box(2.95,.15,17.5,0,1.46,0,Xt)},autorack(e){sa(e,26.8),e.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],26.8-.75,0,0,0,X);for(const o of[-1,1]){Ui(e,o,6,2,1.53,1.38,3.66,J);for(const a of[1.55,2.81,4.12,5.04])e.box(.09,.12,26.8-.78,o*1.55,a,0,J)}},locomotive(e){sa(e,21),e.box(3.04,.34,20.25,0,1.55,0,J).box(1.93,2.43,13.5,0,2.91,-2.6,J),e.box(2.95,2.77,2.68,0,3.02,5.11,J).box(2.99,.17,3.1,0,4.46,5.11,X),e.box(1.96,1.52,2.52,0,2.48,7.6,J).box(2.66,.67,2.7,0,3.84,5.11,se);for(const t of[-1,1]){const o={ry:t*Math.PI/2};he(e,12.6,.52,t*.97,2.57,-2.5,Xr,o),he(e,13.2,.19,t*.97,2.06,-2.6,Xr,o),he(e,1.73,.7,t*1.483,3.85,5.01,se,o);for(const a of[4.61,5.41])he(e,.746,.59,t*1.49,3.85,a,xt,o);e.box(1.19,.56,2.72,t*.645,3.84,5.11,xt),e.box(.21,.16,2.54,t*.72,2.96,7.6,"#ede3cb");for(let a=0;a<5;a++)he(e,.72,.96,t*.98,3.39,-7.5+a*.93,se,o);for(let a=0;a<4;a++)he(e,4.46,.036,t*.99,3.12+.18*a,-5.64,X,o);e.bar([t*1.46,2.6,-9.8],[t*1.46,2.6,3.6],.04,X,5);for(const a of[-9.7,-5,-.6,3.5])e.bar([t*1.46,1.68,a],[t*1.46,2.6,a],.045,X,5)}for(const t of[-6.8,-4.7,-2.6])e.post(0,4.11,t,.18,.72,se,10)}};function Sr(e,t,o=!1){e.box(o?.55:1.05,.34,t-.45,0,1.13,0,se);for(const a of[-t/2+2.05,-t/2+3.36])Oo(e,a);for(const a of[-1,1])e.box(.13,1.18,.17,a*.84,.62,t*.26,X).box(.37,.07,.33,a*.84,.035,t*.26,se),e.box(.1,.65,.11,a*.87,.83,-t/2+.18,se);e.box(2.3,.14,.13,0,.48,-t/2+.14,X)}function _0(e,t=!1){Sr(e,16.15),e.box(2.56,2.62,16.15,0,2.75,0,J),e.box(2.59,.1,16.15,0,4.06,0,X).box(2.59,.15,16.15,0,1.44,0,X);for(const a of[-1,1])for(let s=-6.9;s<7.8;s+=2.14)e.box(.026,2.39,.035,a*1.284,2.78,s,X);t&&e.bar([-.91,.81,2.15],[.91,.81,2.15],.29,X,8,!0)}function cr(e,t,o,a,s=!1,r=!1,n=!1){const i=s?1.65:n?.66:.18,f=t-i,l=s?1.61:r?1.4:1.32;for(const h of[-t*.3,t*.31])Oo(e,h,o/2-.035,n?.36:.48);e.box(o,.72,t-.2,0,.9,0,J),e.box(o,a-1.12,f,0,(a+1.12)/2,-i/2,J),e.box(o+.015,.13,f-.05,0,a-.06,-i/2,X);const c=t/2-i+.02;e.box(o*.89,a*.24,.045,0,a*.71,c,xt),i>.5&&e.box(o*.95,.44,i,0,1.37,t/2-i*.5,J);for(const h of[-1,1]){const u=r?3:n?1:8,d=n?1.15:f*.91/u;for(let p=0;p<u;p++)e.box(.034,.71,d*.88,h*o/2,l+.41,n?c-.65:-t/2+f*.044+(p+.5)*d,xt);e.box(.035,s?.21:.24,f*.97,h*o/2,1.35,-i/2,Xr),e.box(.27,.18,.06,h*o*.35,1.09,t/2-.07,pi)}if(r){for(const h of[-1,1]){e.box(.13,.16,f*.66,h*o*.51,a-.2,-.4,J);for(const u of[-2.3,-.7,.9])e.box(.04,.46,1.35,h*o*.5,.95,u,X)}e.box(o*.91,.89,.11,0,a*.73,c+.06,xt,{rx:-.1}),e.box(1.18,.28,1.36,0,a+.14,2.2,J)}if(s||e.box(o*.52,.22,t*.23,0,a+.08,-.8,X),s){e.box(o*.53,.53,.06,0,1.33,t/2,se),e.box(.94,1.75,.04,0,1.89,-t/2,se).box(.78,.73,.054,0,2.27,-t/2,xt);for(const h of[-1,1])e.box(.52,.7,.04,h*.84,2.26,-t/2,xt),e.box(.2,.15,.05,h*1.01,2.91,-t/2,{c:"#952c22"}),e.box(.15,.14,.05,h*.98,1.13,-t/2,{c:"#952c22"})}}const xu={dryVan:e=>_0(e),reefer:e=>_0(e,!0),flatbed(e){Sr(e,16.15),e.box(2.59,.21,16.15,0,1.4,0,Xt)},chassis(e){Sr(e,16.15,!0);for(const t of[-7.92,-2.35,5,7.92])e.box(2.43,.15,.22,0,1.31,t,X)},tanker(e){Sr(e,16.15),d2(e,2.49,15.75,1.18),e.box(.57,.13,9.8,0,3.66,0,X);for(const t of[-3,2.9])e.post(0,3.62,t,.18,.29,se,8)},reeferUnit(e){e.box(1.95,1.78,.59,0,.9,0,J);for(let t=0;t<5;t++)e.box(1.4,.11,.045,0,.45+t*.21,.3,se)},rollDoor(e){e.box(2.46,2.64,.08,0,1.33,0,J);for(let t=0;t<9;t++)e.box(2.35,.034,.05,0,.2+t*.28,-.044,X);e.box(.48,.12,.09,0,.42,-.064,se)},doors(e){for(const t of[-1,1])e.box(1.21,2.61,.07,t*.62,1.35,0,J),e.box(.043,2.5,.09,t*.59,1.35,-.042,X),e.box(.3,.06,.1,t*.49,.71,-.07,se)},container(e){e.box(2.41,2.52,12.15,0,1.295,0,J);for(const t of[-1,1]){for(let o=0;o<20;o++)e.box(.045,2.3,.095,t*1.199,1.29,-5.64+o*.591,J);for(const o of[.062,2.526])e.box(.08,.124,12.19,t*1.18,o,0,X);e.box(.04,2.34,.08,t*.66,1.29,-6.065,X)}},schoolBus:e=>cr(e,11.6,2.55,3.2,!0),transitBus:e=>cr(e,12.2,2.59,3.18),rv:e=>cr(e,9,2.5,3.17,!1,!0),cargoVan:e=>cr(e,6.1,2.03,2.63,!1,!1,!0),boat(e){Oo(e,-.6,.99,.32),e.beam([0,.42,3.65],[0,.42,-3],.21,.14,se);const t=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];for(const o of[-1,1])e.sheet(t.map(([a,s,r])=>[[0,r,a],[o*s,1.63,a]]),.09,J);e.box(2.1,.16,3.4,0,1.49,-.55,X).box(1.55,.52,1.8,0,1.77,.11,J),e.box(1.51,.52,.11,0,2.23,.82,xt,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,qa)}},jt={c:"#dce1e2",m:1},$0={c:"#b3ada2",m:2};function fs(e,t,o,a,s){e.post(t,o,a,s,.15,$0,6);for(const r of[.32,.77])e.post(t,o+r*s,a,.09,.25,$0,6)}const bu={mast(e){e.post(0,-.35,0,15.35,.25,jt,8,.055)},dropLine(e){for(const t of[-3,0,3]){const o=Array.from({length:7},(a,s)=>{const r=s/6;return[t,-6*r*(1-r),(r-.5)*36]});for(let a=1;a<o.length;a++)e.bar(o[a-1],o[a],.065,se,5)}},switchBank(e){e.box(5.8,.2,1.4,0,.04,0,mt);for(const t of[-2,0,2]){e.post(t,.1,0,1.65,.13,jt,6),e.box(.28,.22,1.4,t,1.8,0,jt);for(const o of[-.54,.54])fs(e,t,1.91,o,1.1);e.beam([t,3,-.54],[t,3.68,.39],.11,.12,jt)}},portal(e){for(const t of[-5,5]){for(const o of[-.47,.47])e.beam([t+o,-.21,0],[t+o*.51,7.9,0],.12,.15,jt);for(let o=0;o<5;o++)e.beam([t+(o%2?.36:-.36),o*1.52,0],[t+(o%2?-.36:.36),(o+1)*1.52,0],.08,.09,jt)}for(const t of[7.15,7.95])e.box(10.9,.15,.39,0,t,0,jt);for(const t of[-3.1,0,3.1])fs(e,t,6.14,0,1)},busBay(e){for(const t of[-3,3]){for(const o of[-4.5,4.5])e.box(.18,3.9,.21,o,1.84,t,jt);e.box(9.55,.22,.3,0,3.8,t,jt);for(const o of[-1,1])e.beam([o*4.5,2.52,t],[o*3.05,3.76,t],.09,.12,jt);for(const o of[-3,0,3])fs(e,o,3.89,t,1.22)}for(const t of[-3,0,3])e.bar([t,5.16,-3.47],[t,5.16,3.47],.086,jt,8,!0)},transformer(e){e.box(5.4,.33,5.75,0,.06,0,mt).box(3.3,2.9,4.3,0,1.7,0,J);for(const t of[-1,1]){for(let o=-3;o<=3;o++)e.box(.79,2.1,.145,t*1.9,1.67,o*.49,X);for(const o of[.72,2.62])e.bar([t*1.94,o,-1.47],[t*1.94,o,1.47],.107,se,5)}e.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,J,12,!0);for(const t of[-1,0,1])fs(e,t,3.11,1.04,1.56)},breaker(e){e.box(4.8,.25,1.9,0,.025,0,mt).box(4.4,.23,.68,0,1.27,0,X),e.box(.98,.82,.62,-.69,.91,.3,J);for(const t of[-1.7,1.7])e.box(.17,1.23,.23,t,.68,0,X);for(const t of[-1.46,0,1.46])e.post(t,1.34,0,.64,.32,J,8),fs(e,t,1.97,0,1.16)},controlHouse:e=>u2(e,4.9,3.18,8.85),padGear(e){e.box(1.6,.19,1.25,0,.04,0,mt).box(1.47,1.36,1.12,0,.8,0,J),he(e,.022,1.24,.05,.81,.566,se),he(e,.044,.18,.12,.81,.57,X);for(let t=0;t<3;t++)he(e,.42,.023,-.335,.35+t*.068,.57,se);he(e,.17,.09,.48,1.19,.57,{c:"#e7b553"})},basinDeck(e){e.box(24,2.8,32,0,-.99,0,mt)},clarifier(e){e.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],mt,40),e.disc(0,.29,0,11.65,Z0,40).post(0,.1,0,1.4,.9,X,12),e.box(1.02,.18,11.95,0,1.53,5.77,X);for(const t of[-.46,.46]){e.bar([t,2.36,-.2],[t,2.36,11.8],.034,X,5);for(let o=0;o<=4;o++)e.post(t,1.61,2.89*o,.76,.038,X,5)}},aeration(e){e.box(12.52,.13,27.51,0,.2,0,Z0);for(const t of[-1,1])e.box(.32,2.76,28,t*6.34,-1,0,mt),e.box(12.45,2.76,.32,0,-1,t*13.84,mt);for(const t of[-7,0,7])e.box(12.62,.26,.44,0,.4,t,mt);for(const t of[-4,0,4])e.box(.16,.07,26.7,t,.21,0,X)},digester(e){e.bar([0,-.55,0],[0,5,0],9,mt,32),e.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[.24,7.05]],J,32),e.lathe([[.24,7.05],[.24,7.39],[.45,7.39],[.32,7.52]],X,8),e.disc(0,7.52,0,.32,se,8)},pipeRack(e){for(const t of[-5,0,5]){for(const o of[-1.58,1.58])e.box(.15,3.63,.2,o,1.7,t,se);e.box(3.51,.18,.24,0,3.46,t,X)}for(const t of[-1.05,-.36,.4,1.04])e.bar([t,3.78,-6],[t,3.78,6],.22,X,9,!0)}};function e1(e,t,o){e.box(t,1.01,12,0,.145,0,J);for(const a of o?[-1,1]:[-1])e.box(.53,.018,11.996,a*(t/2-.3),.658,0,{c:"#f1be51"})}const wu={platform:e=>e1(e,4,!1),island:e=>e1(e,6,!0),ramp(e){e.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,mt,{ry:-Math.PI/2})},canopy(e){for(const t of[-4,4]){e.box(.19,3.3,.22,0,1.65,t,X);for(const o of[-1,1])e.beam([0,2.67,t],[o*1.79,3.69,t],.11,.14,X)}for(const t of[-1,1])e.box(2.17,.13,12,t*1.04,3.69,0,J,{rz:t*.075})},bench(e){for(const t of[-.69,.69])e.box(.46,.49,.12,0,.235,t,se);for(const t of[-.18,0,.18])e.box(.15,.085,2.08,t,.49,0,t===0?{...Xt,c:"#9b7651"}:Xt);e.box(.085,.36,2.08,.265,.696,0,Xt,{rz:-.105})},stationSign(e){for(const t of[-.94,.94])e.box(.075,2.24,.075,0,1.08,t,X);e.box(.16,.53,2.5,0,2.085,0,se);for(const t of[-1,1])he(e,2.49,.064,t*.084,1.858,0,Xr,{ry:t*Math.PI/2}),he(e,.36,.36,t*.084,2.11,t*.997,"#255879",{ry:t*Math.PI/2}),he(e,.24,.066,t*.088,2.11,t*.997,"#f4f1e2",{ry:t*Math.PI/2})},lamp(e){e.post(0,-.21,0,5.46,.092,X,8,.06),e.box(1.13,.13,.31,.46,5.25,0,se);for(const t of[.46,.81])he(e,.3,.24,t,5.18,0,pi,{rx:Math.PI/2})},shelter(e){for(const t of[-.69,.69])for(const o of[-1.62,1.62])e.bar([t,-.025,o],[t,2.34,o],.05,X,4);e.box(.044,1.58,3.18,.69,1.27,0,xt).box(1.62,.16,3.57,0,2.41,0,J),e.box(.47,.11,2.8,.3,.53,0,Xt).box(.24,.13,3.26,.597,.49,0,se),he(e,3.14,.06,.662,1.38,0,X,{ry:-Math.PI/2}),he(e,1.64,.13,-.22,2.325,0,pi,{rx:Math.PI/2})}};function t1(e,t){const o=[];for(let a=0;a<=18;a++){const s=2*Math.PI*(a%18)/18,r=Math.cos(s),n=Math.sin(s),i=(t?5:6)+.18*Math.sin(3*s)+.14*Math.cos(7*s),f=t?Math.sign(n)*5:0,l=t?3.3:4;o.push([[r*i,-.12,n*i+f],[r*i*.72,l*.28,n*i*.71+f],[r*i*.33-.27,l*.67,n*i*.33+f*.92],[r*.22-.47,l+.09*Math.cos(s),n*.26+f*.77]])}e.sheet(o,.02,{c:"#eee9db",m:5}),t&&e.box(.45,.095,7.9,-.46,3.26,0,J)}function In(e,t,o,a,s=1.36){e.box(s,1.49,1.65,t,o,a,J).box(s+.035,.85,1.47,t,o+.14,a,xt).box(s+.12,.13,1.83,t,o+.8,a,J)}const yu={pile:e=>t1(e,!1),windrow:e=>t1(e,!0),conveyor(e){for(const t of[-.72,.72]){e.beam([t,.76,-7.4],[t,4.6,7.4],.13,.22,X);for(const o of[-4,1,6]){const a=.8+(o+7.4)*.26;e.beam([t,-.17,o-.91],[t,a,o],.11,.13,se),e.beam([t,-.17,o+.91],[t,a,o],.11,.13,se)}}e.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,qa),Oo(e,.85,.94,.42),e.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,J)},bin(e){const t=[[-.4,-.18],[.4,-.18],[.4,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.4,.4]];for(const o of[-1,1])e.plate(t,7,o*2.35,0,0,mt);e.plate(t,4.52,0,0,-3.15,mt,{ry:Math.PI/2})},excavator(e){for(const t of[-.99,.99])e.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,t,0,-.73,qa,{ry:Math.PI/2});e.post(0,.79,-.7,.45,.97,se,10).box(2.75,1.04,2.82,0,1.69,-1.25,J),In(e,-.63,2.42,-.39,1.12),e.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,J).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,J),e.bar([.57,1.84,.33],[.57,3.81,1.66],.105,X,7),e.plate([[-.71,1.11],[.3,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,se,{ry:Math.PI/2})},loader(e){for(const t of[-1.73,1.43])Oo(e,t,1.32,.73);e.box(1.97,1.26,3.63,0,1.3,-.38,J),In(e,0,2.56,-.91);for(const t of[-.77,.77])e.beam([t,1.96,.32],[t,1.01,2.51],.19,.28,J);e.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,X,{ry:Math.PI/2})},dumpTruck(e){for(const t of[-2.71,-1.42,2.61])Oo(e,t,1.19,.49);e.box(1.65,.37,7.76,0,1.02,0,se),In(e,0,1.99,2.57,2.32),e.box(2.34,.61,1.24,0,1.52,3.44,J).box(2.58,.21,4.91,0,1.42,-1.35,X);for(const t of[-1,1])e.box(.13,1.45,5.01,t*1.23,2.15,-1.35,J),e.box(2.48,1.49,.13,0,2.15,-1.35+t*2.44,J)},siteTrailer(e){u2(e,2.94,2.44,9.84,.68),Oo(e,-1.82,1.25,.4);for(const t of[-1,1])e.post(t*1.1,-.13,3.5,.83,.095,X,6)},toilet(e){e.box(1.12,2.06,1.12,0,1.03,0,J).post(0,2.03,0,.19,.78,X,4,.68),e.box(.79,1.77,.046,0,.99,.568,J).box(.1,.12,.06,.27,1.07,.603,se)},siltFence(e){e.box(.035,.71,6,0,.31,0,qa);for(const t of[-2.95,0,2.95])e.box(.065,1.02,.07,.045,.36,t,Xt)},lumber(e){for(let t=0;t<5;t++)e.box(2.12,.233,5,0,.19+t*.27,0,Xt);for(const t of[-1.65,1.65])e.box(2.14,1.38,.065,0,.7,t,se)},pallets(e){for(const t of[-.63,.63]){for(const o of[-.52,0,.52])e.box(.1,.1,1.2,o,.05,t,Xt);e.box(1.2,.04,1.2,0,.12,t,Xt).box(1.1,1.34,1.12,0,.81,t,J);for(const o of[.55,1.02])e.box(1.12,.05,1.14,0,o,t,se)}},pipes(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*.79,s=.42+t*.65;e.bar([a,s,-3],[a,s,3],.4,X,10),e.bar([a,s,-2.95],[a,s,2.95],.358,se,10,!0)}},rtg(e){const t={c:"#f5bf47",m:1},o={c:"#468ab2",m:1};for(const a of[-8.6,8.6]){e.box(.9,1.24,76,a,15.9,0,t);for(const s of[-36,36]){e.beam([a,1,s],[a,15.5,s*.96],.64,.78,o),e.beam([a,7.2,s],[a,15.3,s*.82],.36,.44,t),e.box(2.05,.95,4,a,1.3,s,o);for(const r of[-1.23,1.23])e.bar([a-.85,.74,s+r],[a+.85,.74,s+r],.74,qa,10,!0)}}for(const a of[-35,0,35])e.box(18.3,.94,.92,0,15.72,a,t);e.box(18.6,1.18,4.7,0,16.55,2.1,o).box(2.1,2.5,2.7,7.4,14.2,2.2,xt);for(const a of[-5.7,5.7])for(const s of[.9,3.3])e.post(a,8.1,s,7.55,.055,se,5);e.box(12.1,.45,2.5,0,8.08,2.1,t)},crane(e){for(const t of[-.83,.83])for(const o of[-.83,.83])e.box(.14,29,.14,t,14.38,o,J);for(let t=0;t<6;t++)for(const o of[-1,1])e.beam([-.83,t*4.76,o*.83],[.83,(t+1)*4.76,o*.83],.12,.12,J),e.beam([o*.83,t*4.76,.83],[o*.83,(t+1)*4.76,-.83],.12,.12,J);for(const t of[-.87,.87])e.box(.12,.18,38,t,29.1,9.5,J);e.box(.13,.17,38,0,30.4,9.5,J);for(let t=-9;t<28;t+=4.5)for(const o of[-1,1])e.beam([o*.87,29.1,t],[0,30.4,t+1.5],.09,.09,J);e.box(2.44,2.1,3.14,0,28.82,-7.4,mt).box(1.15,1.62,1.51,-1.05,28.39,1.15,xt);for(const t of[-8,21])e.bar([0,33.6,0],[0,30.5,t],.065,se,5);e.post(0,29.3,0,4.3,.16,X,6).post(0,15,18,14,.045,se,5)}};function Mu({make:e}){const t={};for(const[o,a]of Object.entries({...xu,...mu,...wu,...bu,...yu})){const s=cl[o];for(const r of vf(o)??[s.l]){const n=new Tt;if(a(n),r!==s.l){const f=Math.min(s.l*.22,2),l=c=>{const h=Math.min(1,Math.abs(c)/(s.l/2-f));return c+Math.sign(c)*h*(r-s.l)/2};for(const c of n.parts){c.computeBoundingBox();const{min:h,max:u}=c.boundingBox,d=(h.z+u.z)/2;if(u.z-h.z<s.l*.38)c.translate(0,0,l(d)-d);else{const v=c.attributes.position;for(let g=0;g<v.count;g++)v.setZ(g,l(v.getZ(g)));c.computeVertexNormals()}}}const i=e(n.build(),s.l>=9||s.h>6?500:320);(o==="dropLine"||s.group==="freight"||s.group==="fleet"&&!["doors","rollDoor","reeferUnit"].includes(o))&&(i.wire=!0),t[gf(o,r)]=i}}return t}const fe={c:"#a6aaa7",m:1},ra={c:"#807052",m:3},Qa={c:"#302e29",m:6},p2="#b69852",Is=(e,t,o,a,s,r)=>e.bar([t-r/2,o,a],[t+r/2,o,a],s,Qa,10,!0),v2={plasticulture:["#44423b","#687447"],bare:["#81684c","#906b49"]},Ss={};function Ar(e,t,o=0,a=!0,s=!1){const r=v2[t].map(c=>new st(c)),n=[],i=[],f=(c,h,u,d)=>{for(const p of[c,h,u]){n.push(...p);const v=r[0].clone().lerp(r[1],d);i.push(v.r,v.g,v.b)}};for(let c=0;c<(s?1:6);c++){const h=c-(s?0:2.5),u=a?3:1;let d=null;for(let p=0;p<=u;p++){const v=p/u-.5,g=p===0||p===u?.92:.8+.18*Math.sin(c*3+p+o),x=[[h-.4,-.12,v],[h-.23,g,v],[h+.23,g,v],[h+.4,-.12,v]];if(d)for(let m=0;m<3;m++){const b=m===1?.84:.27;f(d[m],x[m],d[m+1],b),f(d[m+1],x[m],x[m+1],b)}d=x}}const l=new we;l.setAttribute("position",new Le(n,3)),l.computeVertexNormals(),e.add(l,"#ffffff"),l.setAttribute("color",new Le(i,3))}for(const e of Object.keys(v2))Ss[e]=t=>Ar(t,e),Ss[e+"B"]=t=>Ar(t,e,7),Ss[e+"End"]=t=>Ar(t,e,0,!0,!0);function fr(e,t,o){for(const a of o){for(const s of[-.25,.25])e.add(new Je(.06,.06,1.08,3,1,!0).scale(1,1,1/12).translate(a,.48,s),ra),t&&e.box(.65,.055,.009,a,.85,s,fe);for(const s of[-4,0,4]){const r=e.parts.length,n={c:"#574b3c",m:3};e.bar([a+.045,-.12,s],[a,.85,s+.05],.05,n,3);for(let i=r;i<e.parts.length;i++)e.parts[i].scale(1,1/1.7,1/12)}for(const s of t?[-.28,.28]:[0])e.bar([a+s,.44,-.5],[a+s,.44,.5],.01,fe,3)}}Object.assign(Ss,{vine:e=>fr(e,!1,[0]),vineDouble:e=>fr(e,!0,[0]),vineBlock:e=>fr(e,!1,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:e=>fr(e,!0,[-4.5,-1.5,1.5,4.5]),pivotHead(e){e.box(2.4,.32,2.4,0,.08,0,"#a39e8d"),e.post(0,.15,0,3.65,.14,fe,10);for(const t of[-1,1])for(const o of[-1,1])e.bar([t,.18,o],[0,3.5,0],.065,fe,5);e.box(.55,.74,.29,.48,1.43,.24,"#757a6e")},pivotSpan(e){e.bar([0,3.8,-24],[0,3.8,24],.11,fe,8);for(const t of[-1,1])for(let o=0;o<6;o++){const a=-24+o*8,s=r=>3.8-Math.sin(Math.PI*r/6)*1.05;e.bar([t*.46,s(o),a],[t*.46,s(o+1),a+8],.038,fe,4),e.bar([t*.46,s(o),a],[0,3.8,a+4],.03,fe,4),e.bar([0,3.8,a+4],[t*.46,s(o+1),a+8],.03,fe,4)}for(let t=0;t<8;t++){const o=-21+t*6;e.bar([0,3.8,o],[.12,.87,o+.1],.025,Qa,4),e.post(.12,.76,o+.1,.12,.1,"#434c47",5)}},pivotTower(e){for(const t of[-1,1])e.bar([t*1.65,.61,0],[0,3.8,0],.11,fe,6),e.bar([t*1.58,.62,-.2],[t*1.58,.62,.2],.66,Qa,12,!0),e.bar([t*1.58,.62,-.215],[t*1.58,.62,.215],.28,fe,10,!0);e.bar([-1.65,.61,0],[1.65,.61,0],.15,fe,6)},endGun(e){e.bar([0,0,-.2],[0,.31,.18],.1,fe,6),e.bar([0,.31,.18],[0,.58,1.13],.07,"#947658",7,!0)}});const Uo="#d7d8cf",On="#536c75",vi={s:1,m:1};function ku(e,t){const o=t==="businessJet"||t==="airliner",a=t==="airliner",s=a?35:o?15:t==="twin"?13:10,r=a?37:o?16:t==="twin"?10:8,n=a?1.84:o?.86:.62,i=a?3.7:o?1.74:1.2,f=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]],l=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.7,.98],[.88,.95],[1,.92]],c=(d,p,v,g,x,m,b,w)=>{const y=w?w.map(([z,T])=>[T*g,z*m]):Array.from({length:7},(z,T)=>[Math.sin(T/6*Math.PI)*g,(T/6-.5)*2*m]),M=o?8:t==="twin"?7:12,S=y.map(([z,T])=>Array.from({length:M+1},(R,C)=>[d+Math.cos(-C/M*2*Math.PI)*z,p+Math.sin(-C/M*2*Math.PI)*z*x/g,v+T])),A=[],k=[];S.forEach((z,T)=>z.forEach((R,C)=>{if(A.push(...R),T&&C){const P=T*(M+1)+C;k.push(P-1,P,P-M-2,P,P-M-1,P-M-2)}})),e.add(o1(A,k),b)},h=[[-1,.06],[-.81,.2],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.3]];if(c(0,i,0,n,n,r*.5,Uo,a?f:o?null:h),e.box(n*(o?1.82:1.66),o?.16:.085,r*.5,0,i+.05,-r*.03,vi),a){const d=(p,v,g,x)=>e.add(o1([...p,...v,...g,...x],[0,1,2,0,2,3]),On);for(const p of[-1,1]){for(let b=0;b<13;b++){const w=r*(-.24+b*.042),y=[p*n*.974,i+n*.2,w-.16],M=[p*n*.974,i+n*.2,w+.16],S=[p*n*.924,i+n*.33,w+.16],A=[p*n*.924,i+n*.33,w-.16];p>0?d(A,S,M,y):d(y,M,S,A)}const v=[p*n*.79,i+n*.31,r*.395],g=[p*n*.58,i+n*.48,r*.413],x=[p*n*.1,i+n*.62,r*.432],m=[p*n*.12,i+n*.67,r*.403];p>0?d(m,x,g,v):d(v,g,x,m)}}else if(o)c(0,i+n*.68,r*.19,n*.79,n*.47,r*.047,On);else{c(0,i+n*.62,r*.096,n*.93,n*.88,r*.165,On,[[-1,.2],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);for(const d of[-1,1])e.bar([d*n*.93,i+.4,r*.09],[d*n*.72,i+.87,r*.075],.032,Uo,4)}const u=i+(t==="highWing"?n*.9:-n*.57);for(const d of[-1,1]){const p=d*s*.5,v=r*(o?.16:.12),g=o?-r*.19:-.32,x=o?[[0,v],[p*.82,g+v*.48],[p,g+v*.25],[p,g-v*.22],[d*s*.17,-v*.8],[0,-v]]:[[0,.78],[p*.82,.78],[p,.52],[p,-.52],[p*.8,-.75],[0,-.86]];e.plate(x,o?.22:.13,0,u,0,Uo,{rx:Math.PI/2}),e.plate([[0,-r*.31],[p*.36,-r*.41],[p*.36,-r*.46],[0,-r*.46]],.15,0,i+n*.35,0,Uo,{rx:Math.PI/2});const m=a?.6:o?.3:.23;if(e.bar([d*n*.6,i-.28,-.15*r],[d*n*1.55,m,-.14*r],a?.13:.055,fe,5),Is(e,d*n*1.55,m,-r*.14,m,m*.68),o||t==="twin"){const b=d*(a?s*.22:o?n*1.36:s*.21),w=o&&!a?-r*.23:r*.09,y=a?u-.78:i,M=r*(a?.058:.105);c(b,y,w,n*.5,n*.52,M,"#c8c9c6",a?l:null),a&&e.bar([b,y,w+M-.04],[b,y,w+M+.015],n*.425,"#414749",8,!0),o||e.box(.09,1.55,.09,b,i,w+r*.1,Qa,{rz:.33})}t==="highWing"&&e.bar([d*.43,i-.35,0],[d*s*.28,u,-.15],.045,fe,5)}e.plate([[-r*.04,0],[r*.035,0],[r*.078,r*.145],[r*.045,r*.15],[-r*.064,r*.037]],.18,0,i,-r*.39,vi,{ry:Math.PI/2}),e.bar([0,i-.28,r*.28],[0,.24,r*.29],.064,fe,6),Is(e,0,a?.49:.22,r*.29,a?.49:.22,a?.27:.15),!o&&t!=="twin"&&e.box(.13,1.75,.1,0,i,r*.495,Qa,{rz:.4})}function o1(e,t){const o=new we;return o.setAttribute("position",new Le(e,3)),o.setIndex(t),o.computeVertexNormals(),o}const Wi=Object.fromEntries(["highWing","lowWing","twin","businessJet","airliner"].map(e=>[e,t=>ku(t,e)]));for(const[e,t]of Object.entries({edgeBlue:"#315fb4",edgeAmber:"#e6b455",edgeLight:"#ede8c8",thresholdLight:"#47966d"}))Wi[e]=o=>{o.post(0,-.09,0,.35,.065,"#cda742",6),o.post(0,.25,0,.12,.092,{c:t,m:7},8,.06)};Object.assign(Wi,{papi(e){e.box(.9,.35,.67,0,.48,0,Uo),e.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for(const t of[-.32,.32])e.post(t,-.06,0,.46,.05,fe,6)},windsock(e){e.post(0,-.15,0,5.6,.075,fe,8);for(let t=0;t<5;t++){const o=.2+t*.52;e.bar([0,5.44-o*.25,o],[0,5.44-(o+.53)*.25,o+.53],.34-t*.045,t%2?Uo:vi,8)}},airSign(e){e.box(1.65,.62,.27,0,.45,0,"#4e4640"),e.box(1.52,.47,.28,0,.46,0,"#ad372c");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,fe,6),e.box(.19,.28,.29,t,.46,0,Uo)},locationSign(e){e.box(1.65,.62,.27,0,.45,0,"#d4aa43"),e.box(1.54,.5,.28,0,.45,0,"#272a29");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,fe,6);for(const t of[-.11,.11])e.box(.045,.3,.29,t,.46,0,"#ecc149",{rz:t*2});e.box(.2,.045,.3,0,.44,0,"#ecc149")},tieDown(e){e.disc(0,.018,0,.24,"#9c9789",10),e.torus(0,.034,0,.1,.023,fe,{flat:!1,n:4,m:8})},beacon(e){e.post(0,-.15,0,9,.13,fe,8),e.box(1.1,.38,.48,0,8.95,0,"#747d73");for(const t of[-1,1])e.box(.13,.26,.36,t*.54,8.96,0,t<0?"#a3c9aa":Uo)}});const Kt={c:"#ddd9cd",m:5},xs={c:"#bcb8ae",m:5},Ba={s:1,m:1},hs=(e,t=.78,o=.42)=>e.box(t,.2,o,0,.06,0,xs),Su=e=>{e.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,Kt)},g2=e=>e.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.1,0,0,0,{c:"#f4f2e9",m:5}),Un=(e,t,o,a,s)=>{Is(e,t,o,a,s,s*.46),e.bar([t-s*.25,o,a],[t+s*.25,o,a],s*.48,"#b8ab7d",8,!0)};function a1(e,t){const o=t?"#e3e1d7":p2;e.bar([-.66,.69,0],[.66,.69,0],.72,o,14,!0);for(const a of[-.47,.47])e.bar([a-.018,.69,0],[a+.018,.69,0],.728,t?"#c7c6ba":"#91794b",14);if(!t)for(const a of[-1,1])for(const s of[.28,.52])e.bar([a*.664,.69,0],[a*.672,.69,0],s,s>.3?"#bc9d5b":"#a5864b",12,!0)}function s1(e,t){const o=t?7.8:6.2;e.box(2.34,1.94,o,0,1.47,0,"#d7d4c7"),e.box(2.22,.2,o-.12,0,2.51,0,"#e4e0d6"),e.box(2.36,.13,o-.12,0,1.24,0,Ba),e.box(.84,.19,1.15,0,2.67,.3,"#aaa99b");for(const a of[-1,1]){for(const s of[-o*.27,o*.12])e.box(.03,.57,1.28,a*1.18,1.94,s,"#536065");for(const s of t?[-2.3,2.5]:[-.9,-.12])Is(e,a*1.04,.38,s,.39,.23)}if(t)e.box(1.99,.74,.04,0,1.94,o*.5,"#45565c");else for(const a of[-1,1])e.beam([a*.84,.48,o*.47],[0,.44,o*.71],.07,.09,fe)}function m2(e,t,o,a,s,r,n,i){const f=new la(1,0),l=f.attributes.position,c=i*2.4,h=Math.cos(c),u=Math.sin(c);for(let d=0;d<l.count;d++){const p=l.getX(d),v=l.getY(d),g=l.getZ(d),x=1+.19*Math.sin(8*p-11*g+i);l.setXYZ(d,t+(h*p+u*g)*s*x,o+v*r+.16*p*r,a+(h*g-u*p)*n*x)}f.computeVertexNormals(),e.add(f,{c:["#afb3af","#d0cdc1","#929b99","#c1c1b8"][Math.abs(i)%4],m:5})}function r1(e,t){e.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,"#757a73");for(let o=0;o<t;o++)for(let a=0;a<3;a++){const s=(a-1)*.33,r=(o+.5+(a%2-.5)*.24)/t-.5,n=o*13+a*7;m2(e,s+.039*Math.sin(n),.43-s+.12*Math.sin(n+1),r,.23,.38,(.58+.09*Math.sin(n))/t,n)}}const Jr={veteranTablet:g2,tablet:Su,slant(e){hs(e),e.plate([[-.23,.14],[.23,.14],[.23,.6],[-.11,.72]],.67,0,0,0,Kt,{ry:Math.PI/2})},marker(e){e.box(.65,.15,.39,0,.045,0,xs),e.box(.5,.024,.29,0,.131,0,"#89826b")},cross(e){hs(e),e.box(.16,1.08,.16,0,.62,0,Kt),e.box(.6,.15,.17,0,.89,0,Kt)},obelisk(e){hs(e,.84,.78),e.box(.58,.38,.55,0,.29,0,Kt),e.post(0,.46,0,1.5,.32,Kt,4,.19),e.post(0,1.96,0,.25,.19,Kt,4,0)},family(e){hs(e,1.5,.56),e.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,Kt)},columbarium(e){hs(e,3.25,.91),e.box(3.1,1.67,.76,0,.94,0,xs);for(let t=0;t<3;t++)for(let o=0;o<6;o++)e.box(.47,.46,.78,(o-2.5)*.51,.45+t*.51,0,Kt);e.box(3.3,.14,.94,0,1.85,0,xs)},mausoleum(e){e.box(3.4,2.72,4.2,0,1.28,0,xs),e.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,Kt),e.box(.97,1.97,.08,0,.96,2.13,"#59615a");for(const t of[-1.37,1.37])e.post(t,-.03,2.14,2.7,.17,Kt,8)},flag(e){e.post(0,-.12,0,6.2,.066,fe,7),e.box(1.32,.74,.025,.69,5.55,0,"#d8d3c5");for(let t=0;t<6;t++)e.box(1.32,.064,.032,.69,5.23+t*.12,0,"#9b4a43");e.box(.57,.4,.04,.31,5.71,0,"#445873")},bollard(e){e.post(0,-.11,0,.92,.11,"#aaa386",10),e.post(0,.56,0,.1,.115,"#d5b457",10)},launchSign(e){e.post(0,-.08,0,1.94,.048,fe,6),e.box(.64,.55,.045,0,1.6,0,"#436174"),e.box(.36,.13,.05,0,1.58,0,"#dedccd",{rz:-.17})},cap(e){e.box(1,1,1,0,.5,0,"#a4a196")},jettyLight(e){e.post(0,-.12,0,2.15,.13,fe,8),e.post(0,1.88,0,.52,.22,"#c8c5ac",8),e.post(0,2.4,0,.12,.25,"#8f5043",8,.12)},rubble(e){e.box(.8,1.16,1,0,-.12,0,"#797d76");for(let t=0;t<3;t++)for(const o of[-1,1]){const a=t*7+o;m2(e,o*.23+.035*Math.sin(a),.76+.12*Math.sin(a*2),(t-1+o*.13)/3,.34,.4,.208,a)}},armour:e=>r1(e,3),armourFine:e=>r1(e,5),roundBale:e=>a1(e,!1),wrappedBale:e=>a1(e,!0),squareStack(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*1.04,s=.34+t*.72;e.box(1.01,.69,2.1,a,s,0,p2);for(const r of[-.67,.67])e.box(1.02,.7,.025,a,s,r,"#867443")}},binFittings(e){e.lathe([[1.025,.999],[.078,1.354]],fe,28),e.post(0,1.35,0,.04,.087,"#737d7c",8,.066);for(let t=1;t<9;t++)e.bar([0,t/9,0],[0,t/9+.009,0],1.006,"#939a96",28);for(const t of[-.055,.055])e.bar([t,.025,1.028],[t,1.06,1.028],.007,fe,4);for(let t=0;t<12;t++)e.bar([-.055,.06+t*.083,1.028],[.055,.06+t*.083,1.028],.005,fe,4)},grainBin(e){for(let t=0;t<6;t++){const o=t*Math.PI/3,a=2.1*Math.cos(o),s=2.1*Math.sin(o);e.bar([a,-.15,s],[a,1.35,s],.13,fe,5)}e.lathe([[.35,.19],[.35,.38],[2.68,1.37]],fe,20),e.bar([0,1.37,0],[0,5.9,0],2.68,fe,20),e.lathe([[2.68,5.9],[2.81,5.94],[.24,7.23]],"#9b9d98",20),e.post(0,7.21,0,.12,.27,"#717c7e",10,.23);for(let t=0;t<6;t++)e.bar([0,1.71+t*.75,0],[0,1.76+t*.75,0],2.7,"#89908d",20);for(const t of[-.23,.23])e.bar([t,.28,2.73],[t,6.12,2.73],.033,fe,5);for(let t=0;t<14;t++)e.bar([-.23,.53+t*.37,2.73],[.23,.53+t*.37,2.73],.025,fe,4)},trough(e){e.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],fe,12),e.disc(0,.5,0,.65,"#697773",12)},feedBunk(e){for(const t of[-1.6,1.6])e.box(.86,.48,.18,0,.19,t,"#99968b");e.box(.84,.14,4.2,0,.46,0,"#968d73");for(const t of[-.43,.43])e.box(.12,.42,4.2,t,.62,0,"#aaa291",{rz:t*.65})},panel(e){for(const t of[-1.65,1.65])e.post(0,-.12,t,1.64,.055,fe,6);for(let t=0;t<5;t++)e.bar([0,.29+t*.28,-1.65],[0,.29+t*.28,1.65],.035,fe,5)},windmill(e){for(const t of[-1,1])for(const o of[-1,1])e.bar([t,-.12,o],[t*.18,6.85,o*.18],.06,fe,5);for(let t=0;t<12;t++){const o=t*Math.PI/6;e.box(.29,1.32,.05,-Math.sin(o)*.93,7.05+Math.cos(o)*.93,.34,fe,{rz:o})}e.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,fe),e.box(.08,.81,.95,0,7,-2.07,"#989b92")},silage(e){for(const t of[-3.2,3.2])e.box(.24,1.86,11,t,.84,0,"#aaa698");e.box(6.4,1.86,.24,0,.84,-5.42,"#aaa698"),e.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,"#80816b")},tractor(e){e.box(1.35,.82,2.8,0,.98,0,Ba),e.box(1.25,.73,1.44,0,1.53,.73,Ba),e.box(1.44,1.06,1.38,0,2.06,-.67,"#63777a"),e.box(1.57,.13,1.51,0,2.66,-.67,Ba);for(const t of[-1,1])Un(e,t*.86,.8,-.8,.81),Un(e,t*.76,.51,.98,.52);e.post(.4,1.77,.45,.78,.068,Qa,6)},wagon(e){e.box(2.36,.21,5,0,1.03,0,ra);for(const t of[-1.13,1.13])e.box(.13,.69,4.95,t,1.47,0,ra);for(const t of[-1,1])for(const o of[-1.56,1.55])Un(e,t*1.01,.5,o,.51)},planter(e){e.box(5.8,.22,.29,0,.91,0,fe);for(let t=0;t<6;t++){const o=(t-2.5)*.91;e.post(o,.82,0,.62,.19,Ba,6,.32),Is(e,o,.31,-.35,.32,.16)}e.beam([0,.87,0],[0,.55,1.65],.18,.17,fe)},tent(e){e.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,Ba),e.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,"#4e5246")},trailer:e=>s1(e,!1),motorhome:e=>s1(e,!0),hookup(e){e.post(0,-.1,0,.74,.09,fe,6),e.box(.36,.46,.25,0,.76,0,"#9eaa94"),e.box(.16,.15,.04,0,.77,.14,"#626962")},lifeguard(e){for(const t of[-1,1])for(const o of[-.82,.82])e.box(.14,2.36,.14,t,1.07,o,ra);e.box(2.75,.19,2.46,0,2.21,0,ra),e.box(2.28,1.37,1.86,0,2.93,0,"#babca4"),e.box(2.31,.53,1.9,0,3.44,0,"#617779"),e.box(2.92,.18,2.54,0,3.87,0,"#b6a792",{rz:.09});for(let t=0;t<7;t++)e.box(.81,.09,.15,0,.25+t*.3,1.78-t*.085,ra)},duneFence(e){for(let t=0;t<13;t++)e.box(.055,.89,.036,(t-6)*.12,.39,0,ra,{rz:.014*Math.sin(t)});for(const t of[.23,.64])e.bar([-.8,t,0],[.8,t,0],.012,fe,4)}};for(const e of["tablet","slant","marker","cross","family","obelisk"])Jr[e+"Row"]=t=>{for(const o of[-2.35,0,2.35]){const a=t.parts.length;Jr[e](t);for(const s of t.parts.slice(a))s.translate(o,0,0)}};Jr.veteranRow=e=>{for(let t=0;t<6;t++){const o=e.parts.length;g2(e),e.parts[o].rotateY(Math.PI/2).translate(0,0,(t-2.5)*2.35)}};const n1=new WeakSet;function i1(e){const t=e.geometry.attributes.uv;for(let r=0;r<t.count;r++)t.setY(r,-1);const o=e.material;if(!o||n1.has(o))return e;n1.add(o);const a=o.onBeforeCompile,s=o.customProgramCacheKey.bind(o);return o.onBeforeCompile=function(r,n){a.call(this,r,n),r.vertexShader=r.vertexShader.replace("#include <project_vertex>",`if (uv.y<-.5) transformed.y+=position.z*aVariant.y;
#include <project_vertex>`).replace("vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;","vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;").replace("if (vDissolve<=0.)","if (uv.y>=-.5 && vDissolve<=0.)")},o.customProgramCacheKey=()=>s()+"|ruralRow",e}function Au({make:e}){const t={};for(const[o,a]of Object.entries({...Ss,...Wi,...Jr})){const s=new Tt;a(s);const r=/^(plasticulture|bare)(B|End)?$/.test(o),n=r||o.startsWith("vine")?125:o.startsWith("veteran")?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(o)?560:/Wing|twin|windmill|mausoleum/.test(o)?360:180,i=e(s.build(),n,!r);if(r){const[,f,l]=o.match(/^(plasticulture|bare)(B|End)?$/),c=new Tt;Ar(c,f,0,!1,l==="End"),i.parts=[i1(e(c.build(),125,!1)),i1(e(i.geometry,100,!1))]}(o==="pivotSpan"||o==="veteranRow")&&(i.wire=!0),t["rural."+o]=i}return t}const zu=["triangle","sail","hip","gable","umbrella","pavilion","gazebo","pergola","bandshell"],Tu=e=>e==="triangle"?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:e==="umbrella"?[[-2.75,0]]:e==="gazebo"?Array.from({length:8},(t,o)=>[2.85*Math.cos(o*Math.PI/4),2.85*Math.sin(o*Math.PI/4)]):e==="bandshell"?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],Ru=(e,t)=>e==="triangle"||e==="sail"?3+(t%2?-.36:.36):e==="umbrella"?3.55:3,tt={c:"#a6b0b2",m:K},Bt={c:"#41484d",m:K},Wn={c:"#95754f",m:rt},qn={s:4,m:me},Lu={s:3,m:K},Cu={s:3,m:q},l1={c:"#b5b1a7",m:_e};function Fu(e,t){const o=(s,r,n)=>e.sheet([[s,r],[n,n]],.045,qn);if(t==="pergola"){const s={s:4,m:rt};for(const r of[-2.9,2.9])e.box(6.3,.2,.15,0,3.03,r,s);for(let r=-5;r<=5;r++)e.box(.13,.23,6.4,r*.58,3.22,0,s);return}if(t==="bandshell"){const s=[];for(let r=0;r<=9;r++){const n=r*Math.PI/9;s.push([[-3*Math.cos(n),.08+3.95*Math.sin(n),3],[-2.95*Math.cos(n),.08+3.75*Math.sin(n),-.5],[-2.7*Math.cos(n),.08+3*Math.sin(n),-3]])}e.sheet(s,.09,qn);for(let r=1;r<9;r++)o(s[r][2],s[r+1][2],[0,0,-3]);return}if(t==="sail"||t==="triangle"){const s=Tu(t),r=s.map(([i,f],l)=>[i,Ru(t,l),f]),n=[0,2.88,t==="triangle"?-1:0];for(let i=0;i<s.length;i++){const f=r[i],l=r[(i+1)%s.length],c=f.map((h,u)=>(h+l[u])*.5);c[0]*=.89,c[2]*=.89,c[1]-=.13,o(f,c,n),o(c,l,n)}return}if(t==="umbrella"||t==="gazebo"){for(let s=0;s<8;s++){const r=n=>[3*Math.cos(n*Math.PI/4),3,3*Math.sin(n*Math.PI/4)];o(r(s),r(s+1),[0,3.95,0]),e.bar(r(s),[0,3.91,0],.033,Bt,4)}t==="umbrella"&&e.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,Bt);return}const a=t==="hip"?1.35:3.14;for(const s of[-1,1])e.sheet([[[-3.14,3,3.14*s],[3.14,3,3.14*s]],[[-a,4,0],[a,4,0]]],.07,t==="pavilion"?{s:4,m:K}:qn);for(const s of[-1,1]){t==="hip"&&o([s*3.14,3,-3.14],[s*3.14,3,3.14],[s*a,4,0]),e.beam([s*2.9,2.95,-3],[s*2.9,2.95,3],.12,.14,Bt);for(const r of[-1,1])e.beam([s*2.9,3,r*2.9],[s*a,3.94,0],.09,.12,Bt)}}function Nu(e,t){for(let o=0;o<t;o++){const a=(t/2-o-.5)*.76,s=.45+o*.285;e.box(5.96,.085,.29,0,s,a,Lu),e.box(5.96,.065,.39,0,s-.27,a+.23,tt)}for(const o of[-2.6,0,2.6])e.beam([o,.08,t*.38],[o,t*.285+.08,-t*.38],.095,.13,Bt),e.box(.11,t*.285,.11,o,t*.1425,-t*.38+.2,Bt),e.box(.08,1.05,.08,o,t*.285+.63,-t*.38,tt);for(const o of[.72,1.14])e.box(6,.055,.055,0,t*.285+o,-t*.38,tt)}function Du(e,t){const o=[],a=t?10:7;for(let s=0;s<=14;s++){const r=s/14,n=.38+4.1*(1-r*r*(3-2*r)),i=1.35*Math.sin(r*Math.PI*2),f=10*r,l=1.35*Math.PI*2*Math.cos(r*Math.PI*2),c=Math.hypot(l,10);o.push(Array.from({length:a+1},(h,u)=>{const d=t?u/a*Math.PI*2:(u/a-.5)*Math.PI*1.05,p=.66*Math.sin(d);return[i+p*10/c,n+.66*(1-Math.cos(d)),f-p*l/c]})),[0,4,8,12].includes(s)&&e.post(i,-.16,f,n+.14,.095,tt,6)}e.sheet(o,.055,Cu)}function Pu(e){for(const[t,o,a,s,r,n]of[[-.11,-.08,.39,.61,0,"#647b3f"],[.22,-.04,.31,.45,2,"#70884c"],[.02,.23,.29,.36,4,"#859551"]]){const i=[],f=[],l=[],c=(d,p,v,g)=>{i.push(d,p,v),l.push(g)};for(let d=0;d<6;d++){const p=d*Math.PI/3+r,v=Math.cos(p),g=Math.sin(p),x=a*(.88+.12*Math.cos(5*p+r)),m=s*(.62+.17*Math.sin(p*2+r));c(t+v*x,-.035,o+g*x,.32),c(t+v*x*.85,m,o+g*x*.85,.77+.14*v);const b=d*2,w=(b+2)%12;f.push(b,b+1,w,w,b+1,w+1,b+1,12,w+1)}c(t+.045,s,o-.035,1.15);for(let d=0;d<4;d++){const p=d*Math.PI/2+r,v=Math.cos(p),g=Math.sin(p),x=a*.51,m=s*(.34+.08*g),b=l.length;c(t+v*x+.066*g,m,o+g*x-.066*v,.73),c(t+v*x-.066*g,m,o+g*x+.066*v,.84),c(t+v*a,s*(.89+.14*v),o+g*a,1.38),f.push(b,b+2,b+1)}const h=new we;h.setAttribute("position",new Le(i,3)),h.setIndex(f),e.add(h,n);const u=h.attributes.color.array;for(let d=0;d<u.length;d++)u[d]*=l[Math.floor(d/3)]}}function Eu({make:e}){const t={},o=(a,s,r=340)=>{const n=new Tt;s(n),t[a]=e(n.build(),r,!0)};for(const a of zu)o("shade."+a,s=>Fu(s,a),460);o("shade.post",a=>a.post(0,0,0,1,.095,Bt,8)),o("shade.timberPost",a=>a.box(.18,1,.18,0,.5,0,Wn));for(const a of[3,5,10,15])o("grandstand.rows"+a,s=>Nu(s,a),530);o("grandstand.access",a=>{a.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,tt);for(let s=0;s<5;s++)a.box(2,.18,.35,0,.43+s*.19,-1.02-s*.34,tt);for(const s of[-1,1]){for(const[r,n]of[[.02,2.45],[.35,-.8],[1.24,-2.46]])a.post(.88*s,r,n,.84,.033,tt,5);a.bar([.88*s,.86,2.45],[.88*s,1.19,-.8],.036,tt,6),a.bar([.88*s,1.19,-.8],[.88*s,2.08,-2.46],.036,tt,6)}}),o("street.noticeboard",a=>{for(const s of[-1,1])a.box(.13,2.15,.13,s*.85,.89,0,Wn);a.box(1.8,1.12,.13,0,1.32,0,Wn),a.box(1.58,.9,.025,0,1.32,.078,"#64573e");for(const[s,r,n,i]of[[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]])a.box(n,i,.014,s,r,.102,"#d8cfb2");a.box(2.04,.12,.44,0,1.94,0,Bt)}),o("grandstand.pressBox",a=>{a.box(5.1,2.15,2.1,0,1.08,0,l1),a.box(4.75,.85,.04,0,1.28,1.065,Bt),a.box(5.45,.14,2.5,0,2.22,0,tt)}),o("street.flexPost",a=>{a.post(0,-.03,0,.1,.13,Bt),a.post(0,.06,0,.79,.05,{s:1,m:q}),a.post(0,.63,0,.12,.052,"#b9bfbc")},150),o("street.separator",a=>a.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,l1),180),o("street.chevron",a=>{a.post(0,-.2,0,1.65,.044,tt,6),a.box(.67,.75,.04,0,1.45,0,"#e3b325"),a.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,"#28292b")},250),o("street.treegrate",a=>{const s={c:"#2f2d2a",m:K};a.box(1.34,.012,1.34,0,.006,0,"#3a3029");for(const r of[-1,1])a.box(1.42,.03,.06,0,.015,r*.68,s),a.box(.06,.03,1.42,r*.68,.015,0,s);for(let r=-4;r<=4;r++)Math.abs(r)>1&&a.box(1.3,.022,.035,0,.011,r*.14,s);for(const r of[-1,1])a.box(.42,.022,.035,r*.44,.011,-.14,s),a.box(.42,.022,.035,r*.44,.011,.14,s),a.box(.42,.022,.035,r*.44,.011,0,s);a.torus(0,.012,0,.24,.025,s,{n:4,m:16})},140),o("street.shrub",Pu,200),o("aquatic.block",a=>{a.box(.44,.48,.43,0,.24,0,tt),a.box(.67,.08,.72,0,.53,0,{s:3,m:q},{rx:.1}),a.bar([-.2,.38,.28],[.2,.38,.28],.024,Bt)});for(const a of[!0,!1])o(a?"aquatic.tube":"aquatic.flume",s=>Du(s,a));return o("aquatic.tower",a=>{for(const s of[-.85,.85])for(const r of[-.85,.85])a.post(s,-.22,r,4.72,.075,tt,6);a.box(1.95,.14,1.95,0,4.45,0,Bt);for(const s of[-.92,.92])a.box(.04,1,.04,s,5,-.9,tt),a.box(.04,1,.04,s,5,.9,tt),a.box(.06,.06,1.9,s,5.5,0,tt);for(let s=0;s<14;s++)a.box(.8,.05,.25,0,.28+s*.3,-3.5+s*.19,tt)}),t}const Bu=`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;function Hn(e,t,o){Jt(e,t==="railPanel"?"walk":"thing");const a=t==="bridge",s=a?"varying vec2 vWallEdge;":"";return a&&(e.defaultAttributeValues={aWallEdge:[0,0]}),e.onBeforeCompile=r=>{r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vPlace;varying vec3 vFace;`+s+(a?"attribute vec2 aWallEdge;":"")).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;`+(a?"vWallEdge=aWallEdge*.01;":"")),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
${Bu}${s}`).replace("#include <color_fragment>",`#include <color_fragment>
{${o}}`)},e.customProgramCacheKey=()=>t,e}function Iu(){const e=Jt(new fo({color:"#6f6a64",roughness:.42,metalness:.6}),"wall");return e.defaultAttributeValues={uv:[0,0]},e.onBeforeCompile=t=>{t.vertexShader=`varying vec2 vGroove;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vGroove=uv;`),t.fragmentShader=`varying vec2 vGroove;
`+t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float blur=clamp(.5*fwidth(vGroove.x),.015,.5);
      if(vGroove.y>.5) {
        float head=1.-smoothstep(.18-blur,.18+blur,abs(vGroove.x-.65));
        float seal=mix(.26,.045,smoothstep(.12,.22,vGroove.x));
        diffuseColor.rgb*=mix(seal,1.75,head);
      }`)},e.customProgramCacheKey=()=>"railSteel",e}function Ou(){return{bridge:Hn(new ct({color:"#b4afa4"}),"bridge",`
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
      diffuseColor.rgb*=shelter*mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),railSteel:Iu(),bridgeSteel:Hn(new ct({vertexColors:!0}),"bridgeSteel",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),railPanel:Hn(new ct({color:"#aca69a",polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),"railPanel",`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`)}}const Os=(e,t)=>{e=e.index?e.toNonIndexed():e;const o=new st(t),a=e.attributes.position.count,s=new Float32Array(a*3);for(let r=0;r<a;r++)s.set([o.r,o.g,o.b],r*3);return e.setAttribute("color",new pe(s,3)),e.deleteAttribute("uv"),e},Us=(e,t,o,a,s=0,r=0,n=0)=>e.applyMatrix4(new be().compose(new _(t,o,a),new j1().setFromEuler(new U1(s,r,n)),new _(1,1,1))),As=(e,t,o,a,s=0,r=0,n=0,i=0,f=0,l=0)=>Us(Os(new Mi(e,t,o),a),s,r,n,i,f,l),Gn=(e,t,o,a=0,s=0,r=0,n=10)=>Us(Os(new Je(e,e,t,n),o),a,s+t/2,r);function Uu(e){const t=new Mi(2.6,.14,.23),o=[...t.index.array];return o.splice(18,6),t.setIndex(o),Us(Os(t,"#4f4136"),0,-.035,e)}const c1=e=>[1,-1].flatMap(t=>[As(1.22,.23,.025,"#efeee8",0,e,.07,0,0,t*.785),As(1.22,.03,.027,"#a6161c",0,e,.071,0,0,t*.785)]);function Wu(){const e={},t=s=>Jt(ma(new ct({vertexColors:!0}),s,e),"thing"),o=(s,r,n=!0)=>{const i=bf(s);return i.computeBoundingSphere(),{geometry:i,material:t(r),range:r,castShadow:n}},a=[-.42,.42].flatMap(s=>[Us(Os(new Je(.21,.21,.03,18),"#111214"),s,2.35,.1,Math.PI/2),Us(Os(new Je(.1,.1,.06,14),"#5a0f12"),s,2.35,.13,Math.PI/2)]);return{"rail.ties":o([0,1,2,3].map(s=>Uu((s-1.5)*.56)),230,!1),"rail.crossbuck":o([Gn(.045,3.1,"#9ba0a2"),...c1(2.75)],170),"rail.gate":o([Gn(.3,.32,"#8f8d87",0,-.05),Gn(.075,3.5,"#a9adad"),...c1(3.15),As(1.05,.08,.08,"#222427",0,2.35,.02),...a,As(.34,.62,.3,"#b9bcbc",.2,1.05,0),As(.5,.2,.04,"#efeee8",0,2.78,.07)],320)}}const qu=[[-.52573,.85065,0],[.52573,.85065,0],[-.52573,-.85065,0],[.52573,-.85065,0],[0,-.52573,.85065],[0,.52573,.85065],[0,-.52573,-.85065],[0,.52573,-.85065],[.85065,0,-.52573],[.85065,0,.52573],[-.85065,0,-.52573],[-.85065,0,.52573],[-.80902,.5,.30902],[-.5,.30902,.80902],[-.30902,.80902,.5],[.30902,.80902,.5],[0,1,0],[.30902,.80902,-.5],[-.30902,.80902,-.5],[-.5,.30902,-.80902],[-.80902,.5,-.30902],[-1,0,0],[.5,.30902,.80902],[.80902,.5,.30902],[-.5,-.30902,.80902],[0,0,1],[-.80902,-.5,-.30902],[-.80902,-.5,.30902],[0,0,-1],[-.5,-.30902,-.80902],[.80902,.5,-.30902],[.5,.30902,-.80902],[.80902,-.5,.30902],[.5,-.30902,.80902],[.30902,-.80902,.5],[-.30902,-.80902,.5],[0,-1,0],[-.30902,-.80902,-.5],[.30902,-.80902,-.5],[.5,-.30902,-.80902],[.80902,-.5,-.30902],[1,0,0],[-.69378,.70205,.16062],[-.58779,.68819,.42533],[-.43389,.86267,.25989],[-.86267,.25989,.43389],[-.70205,.16062,.69378],[-.68819,.42533,.58779],[-.42533,.58779,.68819],[-.25989,.43389,.86267],[-.16062,.69378,.70205],[-.16246,.95106,.26287],[-.27327,.96194,0],[.16062,.69378,.70205],[0,.85065,.52573],[.16246,.95106,.26287],[.43389,.86267,.25989],[.27327,.96194,0],[-.16246,.95106,-.26287],[-.43389,.86267,-.25989],[.43389,.86267,-.25989],[.16246,.95106,-.26287],[0,.85065,-.52573],[.16062,.69378,-.70205],[-.16062,.69378,-.70205],[-.58779,.68819,-.42533],[-.69378,.70205,-.16062],[-.25989,.43389,-.86267],[-.42533,.58779,-.68819],[-.68819,.42533,-.58779],[-.70205,.16062,-.69378],[-.86267,.25989,-.43389],[-.85065,.52573,0],[-.96194,0,-.27327],[-.95106,.26287,-.16246],[-.95106,.26287,.16246],[-.96194,0,.27327],[.58779,.68819,.42533],[.69378,.70205,.16062],[.25989,.43389,.86267],[.42533,.58779,.68819],[.68819,.42533,.58779],[.70205,.16062,.69378],[.86267,.25989,.43389],[-.26287,.16246,.95106],[0,.27327,.96194],[-.70205,-.16062,.69378],[-.52573,0,.85065],[-.26287,-.16246,.95106],[-.25989,-.43389,.86267],[0,-.27327,.96194],[-.95106,-.26287,.16246],[-.86267,-.25989,.43389],[-.86267,-.25989,-.43389],[-.95106,-.26287,-.16246],[-.85065,-.52573,0],[-.69378,-.70205,-.16062],[-.69378,-.70205,.16062],[-.52573,0,-.85065],[-.70205,-.16062,-.69378],[0,.27327,-.96194],[-.26287,.16246,-.95106],[-.26287,-.16246,-.95106],[0,-.27327,-.96194],[-.25989,-.43389,-.86267],[.42533,.58779,-.68819],[.25989,.43389,-.86267],[.69378,.70205,-.16062],[.58779,.68819,-.42533],[.68819,.42533,-.58779],[.86267,.25989,-.43389],[.70205,.16062,-.69378],[.69378,-.70205,.16062],[.58779,-.68819,.42533],[.43389,-.86267,.25989],[.86267,-.25989,.43389],[.70205,-.16062,.69378],[.68819,-.42533,.58779],[.42533,-.58779,.68819],[.25989,-.43389,.86267],[.16062,-.69378,.70205],[.16246,-.95106,.26287],[.27327,-.96194,0],[-.16062,-.69378,.70205],[0,-.85065,.52573],[-.16246,-.95106,.26287],[-.43389,-.86267,.25989],[-.27327,-.96194,0],[.16246,-.95106,-.26287],[.43389,-.86267,-.25989],[-.43389,-.86267,-.25989],[-.16246,-.95106,-.26287],[0,-.85065,-.52573],[-.16062,-.69378,-.70205],[.16062,-.69378,-.70205],[.58779,-.68819,-.42533],[.69378,-.70205,-.16062],[.25989,-.43389,-.86267],[.42533,-.58779,-.68819],[.68819,-.42533,-.58779],[.70205,-.16062,-.69378],[.86267,-.25989,-.43389],[.85065,-.52573,0],[.96194,0,-.27327],[.95106,-.26287,-.16246],[.95106,-.26287,.16246],[.96194,0,.27327],[.26287,-.16246,.95106],[.52573,0,.85065],[.26287,.16246,.95106],[-.58779,-.68819,.42533],[-.42533,-.58779,.68819],[-.68819,-.42533,.58779],[-.42533,-.58779,-.68819],[-.58779,-.68819,-.42533],[-.68819,-.42533,-.58779],[.52573,0,-.85065],[.26287,-.16246,-.95106],[.26287,.16246,-.95106],[.95106,.26287,.16246],[.95106,.26287,-.16246],[.85065,.52573,0]],Hu=[[0,42,44],[42,12,43],[44,43,14],[42,43,44],[12,45,47],[45,11,46],[47,46,13],[45,46,47],[14,48,50],[48,13,49],[50,49,5],[48,49,50],[12,47,43],[47,13,48],[43,48,14],[47,48,43],[0,44,52],[44,14,51],[52,51,16],[44,51,52],[14,50,54],[50,5,53],[54,53,15],[50,53,54],[16,55,57],[55,15,56],[57,56,1],[55,56,57],[14,54,51],[54,15,55],[51,55,16],[54,55,51],[0,52,59],[52,16,58],[59,58,18],[52,58,59],[16,57,61],[57,1,60],[61,60,17],[57,60,61],[18,62,64],[62,17,63],[64,63,7],[62,63,64],[16,61,58],[61,17,62],[58,62,18],[61,62,58],[0,59,66],[59,18,65],[66,65,20],[59,65,66],[18,64,68],[64,7,67],[68,67,19],[64,67,68],[20,69,71],[69,19,70],[71,70,10],[69,70,71],[18,68,65],[68,19,69],[65,69,20],[68,69,65],[0,66,42],[66,20,72],[42,72,12],[66,72,42],[20,71,74],[71,10,73],[74,73,21],[71,73,74],[12,75,45],[75,21,76],[45,76,11],[75,76,45],[20,74,72],[74,21,75],[72,75,12],[74,75,72],[1,56,78],[56,15,77],[78,77,23],[56,77,78],[15,53,80],[53,5,79],[80,79,22],[53,79,80],[23,81,83],[81,22,82],[83,82,9],[81,82,83],[15,80,77],[80,22,81],[77,81,23],[80,81,77],[5,49,85],[49,13,84],[85,84,25],[49,84,85],[13,46,87],[46,11,86],[87,86,24],[46,86,87],[25,88,90],[88,24,89],[90,89,4],[88,89,90],[13,87,84],[87,24,88],[84,88,25],[87,88,84],[11,76,92],[76,21,91],[92,91,27],[76,91,92],[21,73,94],[73,10,93],[94,93,26],[73,93,94],[27,95,97],[95,26,96],[97,96,2],[95,96,97],[21,94,91],[94,26,95],[91,95,27],[94,95,91],[10,70,99],[70,19,98],[99,98,29],[70,98,99],[19,67,101],[67,7,100],[101,100,28],[67,100,101],[29,102,104],[102,28,103],[104,103,6],[102,103,104],[19,101,98],[101,28,102],[98,102,29],[101,102,98],[7,63,106],[63,17,105],[106,105,31],[63,105,106],[17,60,108],[60,1,107],[108,107,30],[60,107,108],[31,109,111],[109,30,110],[111,110,8],[109,110,111],[17,108,105],[108,30,109],[105,109,31],[108,109,105],[3,112,114],[112,32,113],[114,113,34],[112,113,114],[32,115,117],[115,9,116],[117,116,33],[115,116,117],[34,118,120],[118,33,119],[120,119,4],[118,119,120],[32,117,113],[117,33,118],[113,118,34],[117,118,113],[3,114,122],[114,34,121],[122,121,36],[114,121,122],[34,120,124],[120,4,123],[124,123,35],[120,123,124],[36,125,127],[125,35,126],[127,126,2],[125,126,127],[34,124,121],[124,35,125],[121,125,36],[124,125,121],[3,122,129],[122,36,128],[129,128,38],[122,128,129],[36,127,131],[127,2,130],[131,130,37],[127,130,131],[38,132,134],[132,37,133],[134,133,6],[132,133,134],[36,131,128],[131,37,132],[128,132,38],[131,132,128],[3,129,136],[129,38,135],[136,135,40],[129,135,136],[38,134,138],[134,6,137],[138,137,39],[134,137,138],[40,139,141],[139,39,140],[141,140,8],[139,140,141],[38,138,135],[138,39,139],[135,139,40],[138,139,135],[3,136,112],[136,40,142],[112,142,32],[136,142,112],[40,141,144],[141,8,143],[144,143,41],[141,143,144],[32,145,115],[145,41,146],[115,146,9],[145,146,115],[40,144,142],[144,41,145],[142,145,32],[144,145,142],[4,119,90],[119,33,147],[90,147,25],[119,147,90],[33,116,148],[116,9,82],[148,82,22],[116,82,148],[25,149,85],[149,22,79],[85,79,5],[149,79,85],[33,148,147],[148,22,149],[147,149,25],[148,149,147],[2,126,97],[126,35,150],[97,150,27],[126,150,97],[35,123,151],[123,4,89],[151,89,24],[123,89,151],[27,152,92],[152,24,86],[92,86,11],[152,86,92],[35,151,150],[151,24,152],[150,152,27],[151,152,150],[6,133,104],[133,37,153],[104,153,29],[133,153,104],[37,130,154],[130,2,96],[154,96,26],[130,96,154],[29,155,99],[155,26,93],[99,93,10],[155,93,99],[37,154,153],[154,26,155],[153,155,29],[154,155,153],[8,140,111],[140,39,156],[111,156,31],[140,156,111],[39,137,157],[137,6,103],[157,103,28],[137,103,157],[31,158,106],[158,28,100],[106,100,7],[158,100,106],[39,157,156],[157,28,158],[156,158,31],[157,158,156],[9,146,83],[146,41,159],[83,159,23],[146,159,83],[41,143,160],[143,8,110],[160,110,30],[143,110,160],[23,161,78],[161,30,107],[78,107,1],[161,107,78],[41,160,159],[160,30,161],[159,161,23],[160,161,159]],Gu=[[933,710,1079,1103,1151,714,1077,1111,800,738,653,835,1004,809,1083,909,708,704,811,788,792,914,723,866,872,762,863,1092,957,892,929,861,963,845,1175,1113,873,986,949,824,989,955,1292,1058,963,895,783,865,921,798,805,834,756,756,914,774,762,670,699,847,660,649,756,877,1014,926,1071,999,874,705,637,678,1073,701,785,1023,993,847,804,745,766,703,699,757,808,701,822,798,873,990,890,1029,930,701,821,1032,1085,1130,817,640,1023,910,900,972,980,845,943,751,704,883,875,800,1240,1112,1130,825,746,872,1034,932,1259,1038,973,1283,1083,1014,1120,891,938,1003,961,896,951,1073,1098,1064,1184,925,949,851,787,851,1125,903,959,947,833,841,747,768,1192,1074,962,1067,998,716,799,877,893,894,1010,920],[715,1078,1048,1037,1113,891,1097,763,766,900,843,698,646,726,752,975,783,955,761,739,682,822,868,1123,847,963,1153,782,786,900,979,886,1234,960,1174,1114,849,1159,1120,847,766,902,700,662,746,652,687,624,699,782,806,779,721,931,919,869,1086,902,734,697,985,827,838,862,795,670,708,713,790,690,759,728,719,823,746,696,732,1168,1206,913,998,991,870,1011,865,919,745,784,918,999,1017,792,718,1018,949,925,1147,932,769,896,753,720,796,884,965,894,852,1103,994,901,829,830,1341,1213,1127,949,904,1057,1040,991,1155,980,932,1200,1044,912,1056,865,944,1002,980,942,1058,1291,1235,912,964,1040,934,756,786,755,906,795,805,968,1018,901,844,838,859,938,793,1258,1366,1188,875,916,840,1044,911,1067],[976,853,995,699,892,940,832,926,897,948,885,997,1013,1183,1126,955,863,719,899,888,945,931,969,846,1104,821,996,1051,972,841,911,788,707,916,911,960,911,850,789,869,699,985,1026,1110,1043,1084,1136,1157,1251,1052,1207,966,863,945,1067,931,875,847,884,896,751,744,820,809,891,924,976,926,908,902,921,932,955,880,900,961,1034,877,851,886,913,979,961,936,958,837,1058,1084,966,955,842,942,956,933,956,1007,1028,1114,891,872,973,872,941,969,907,739,772,842,749,817,904,913,664,796,830,967,944,923,965,930,981,900,792,1042,1040,984,972,887,870,718,905,896,979,849,867,684,666,881,766,857,902,902,672,1016,875,972,972,844,904,821,1172,1005,992,823,961,950,858,947,944,921,848,849],[654,909,712,999,938,1058,1108,657,670,766,736,840,839,750,928,1014,586,553,505,554,674,958,1133,603,869,721,919,674,772,730,679,790,1112,1148,1114,785,737,1123,1144,908,818,496,784,800,821,844,740,747,843,819,1011,831,595,1238,1006,709,860,720,511,542,927,526,474,558,523,515,612,559,514,522,599,719,910,881,877,986,901,726,786,1048,1063,754,807,519,819,929,778,828,812,913,888,825,735,858,864,705,837,684,559,683,666,568,685,850,848,703,689,901,793,611,474,708,917,1131,963,873,1171,1199,1216,982,1e3,832,854,878,846,736,706,720,874,1033,876,798,1118,1278,1257,1002,1090,913,1100,1008,814,728,695,510,550,489,526,941,981,916,745,876,832,928,1117,845,799,801,752,537,552,698]],Co={points:qu,faces:Hu,stones:Gu},xo=(...e)=>e.map(t=>[1,3,5].map(o=>{const a=parseInt(t.slice(o,o+2),16)/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4}));xo("#aeafb1","#9b9da0","#b7b3ac","#84868a","#c6c6c4"),xo("#8d8880","#777572","#9c8f7e","#63625f","#a69e92"),xo("#a88f86","#b8a598","#8d7f7a","#c6b8aa"),xo("#565452","#66605a","#75695e","#474749","#7c756d"),xo("#5e5e5d","#6c6965","#54565a","#777068"),xo("#a18a7b","#b49d87","#8a7a72","#9c7466"),xo("#b5ad9d","#9b968c","#c4b89f","#86827b","#a99a80"),xo("#b0744f","#c39a6c","#a45a3e","#c9b088","#8f6f55","#b98a66","#8d8474","#a59a86"),xo("#7e776d","#8f8371","#6a6661","#97806a","#a09684");const ds=["blocky","bedded","columned","shattered","massive"],Nt=1024,f1=140;function Vu(e){const t=new Uint8Array(4*ds.length).map((l,c)=>c%4===3?255:128),o=new $n(t,1,1,ds.length),a=l=>Object.assign(l,{format:ht,wrapS:ua,wrapT:ua,minFilter:qs,magFilter:it,generateMipmaps:!0,anisotropy:4,colorSpace:on,needsUpdate:!0}),s={value:a(o)};let r=!1,n=typeof OffscreenCanvas>"u";const i=()=>new Promise(l=>requestAnimationFrame(l)),f=async l=>{if(!(r||typeof fetch>"u"||typeof OffscreenCanvas>"u")){r=!0;try{const c=await Promise.all(ds.map(async d=>createImageBitmap(await(await fetch(`${e}${d}.webp`)).blob(),{colorSpaceConversion:"none"}))),h=a(new $n(new Uint8Array(Nt*Nt*4*ds.length),Nt,Nt,ds.length)),u=h.image.data;for(const[d,p]of c.entries()){const v=new OffscreenCanvas(Nt,Nt).getContext("2d",{willReadFrequently:!0});v.drawImage(p,0,0,Nt,Nt),u.set(v.getImageData(0,0,Nt,Nt).data,d*Nt*Nt*4),p.close(),await i(),h.addLayerUpdate(d),h.needsUpdate=!0,l.initTexture(h),await i()}h.image.data=null,s.value=h,o.dispose(),n=!0}catch(c){console.warn("Rock scans did not arrive",c.message),n=!0,setTimeout(()=>{r=!1},15e3)}}};return{uniform:s,load:l=>(f(l),n)}}const ju=`
varying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;varying vec4 vLie;
uniform mediump sampler2DArray rockScan;
vec3 rockN,rockF; // with its relief; of the plain face
// Into the frame its layers and cracks lie in, and back.
vec3 rockIn(vec3 p){float u=p.x*vLie.x+p.z*vLie.y;return vec3(u*vLie.z+p.y*vLie.w,p.y*vLie.z-u*vLie.w,p.z*vLie.x-p.x*vLie.y);}
vec3 rockOut(vec3 q){float u=q.x*vLie.z-q.y*vLie.w;return vec3(u*vLie.x-q.z*vLie.y,q.y*vLie.z+q.x*vLie.w,u*vLie.y+q.z*vLie.x);}
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
// How light the scan is here (1: its mean) and its relief along u and v. Farther off a wider laying of the same scan takes over, so its repeat is never seen.
vec3 rockTap(vec2 uv,vec2 dx,vec2 dy,float size,float layer,float wide){
  vec3 t=textureGrad(rockScan,vec3(uv/size,layer),dx/size,dy/size).xyz;
  if (wide>0.) {float s=size*3.7;t=mix(t,textureGrad(rockScan,vec3(uv.yx/s*vec2(1.,-1.)+.31,layer),dx.yx/s*vec2(1.,-1.),dy.yx/s*vec2(1.,-1.)).yyy*vec3(0.,1.,0.)+vec3(.5,0.,.5),wide*.55);}
  return vec3(4.*t.y*t.y,(t.x-.5)*2.,(t.z-.5)*2.);
}
`,Ku=`
{
  // A sliver less than a pixel wide has no slope to be read: such a pixel looks up. (A broken normal is a spark that the glow makes a lamp of.)
  vec3 rx=dFdx(vRock),ry=dFdy(vRock),N=cross(rx,ry);
  float flat_=dot(N,N);N=flat_>1e-20 && flat_<1e8?N*inversesqrt(flat_):vec3(0.,1.,0.);
  rockF=N;
  vec3 P=rockIn(vRock),px=rockIn(rx),py=rockIn(ry);
  float layer=floor(vMark.a*5.+.02),drilled=step(.2,fract(vMark.a*5.+.02)),size=layer<.5?8.:layer<1.5?2.9:layer<2.5?4.3:layer<3.5?5.:7.,range=length(vViewPosition),wide=smoothstep(18.,70.,range);
  vec3 f=abs(rockIn(N));f*=f;f*=f;f/=f.x+f.y+f.z;
  float light=0.;vec3 bend=vec3(0.);
  if (f.x>.04) {vec3 t=rockTap(P.zy,px.zy,py.zy,size,layer,wide);light+=f.x*t.x;bend+=f.x*vec3(0.,t.z,t.y);}
  if (f.z>.04) {vec3 t=rockTap(P.xy,px.xy,py.xy,size,layer,wide);light+=f.z*t.x;bend+=f.z*vec3(t.y,t.z,0.);}
  if (f.y>.04) {vec3 t=rockTap(P.xz,px.xz,py.xz,size,layer,wide);light+=f.y*t.x;bend+=f.y*vec3(t.y,0.,t.z);}
  light/=max(.3,step(.04,f.x)*f.x+step(.04,f.y)*f.y+step(.04,f.z)*f.z);
  rockN=normalize(N+rockOut(bend)*1.15);
  bool east=abs(N.x)>abs(N.z);
  float along=east?vRock.z:vRock.x,steep=1.-smoothstep(.35,.75,N.y);
  // Iron in the rock and what water leaves on it: broad, and drawn out down the face.
  float stain=rNoise(vec2(along*.23,vRock.y*.31)+3.),old=vMark.b,run=rNoise(vec2(along*1.3,vRock.y*.11)+17.)*steep;
  vec3 c=diffuseColor.rgb*mix(1.,min(light,2.4),.85);
  // (Grey rock has little iron in it to rust.)
  float iron=mix(.3,1.,smoothstep(.04,.2,1.-diffuseColor.b/max(1e-3,diffuseColor.r)));
  c*=mix(mix(vec3(1.02),vec3(1.05,1.02,.98),iron),vec3(1.02,.9,.76),smoothstep(.45,.85,stain)*.32*iron);
  c*=1.-.3*smoothstep(.55,.95,run);
  // Where water comes down again and again it leaves a dark curtain, and here and there a pale one of lime or salt.
  float seep=smoothstep(.5,.8,rNoise(vec2(along*.17,vRock.y*.035)+71.)),drip=smoothstep(.42,.8,rNoise(vec2(along*.85,vRock.y*.05)+43.))*seep*steep*smoothstep(.2,.5,old);
  c*=1.-.5*drip;
  c=mix(c,c*1.25+vec3(.045,.042,.036),smoothstep(.66,.9,rNoise(vec2(along*.7,vRock.y*.06)+127.))*(1.-seep)*steep*.6);
  // What broke off of late left the rock's own pale inside; what has stood for ages is dark with weather and lichen.
  c*=mix(1.34,mix(1.06,.8,smoothstep(.45,1.,old)),smoothstep(.1,.4,old));
  // A cut for a big road was split off along a row of drill holes: half of each is left in the face, here and there.
  float tiny=fwidth(along);
  if (drilled*steep>.5 && tiny<.12) {
    float hole=along/.92,u=(fract(hole)-.5)*.92,left=smoothstep(.5,.54,rNoise(vec2(floor(hole)*.31,vRock.y*.2)+31.))*smoothstep(.12,.04,tiny);
    float groove=(1.-smoothstep(.04,.05+tiny,abs(u)))*left;
    c*=1.+groove*.3-.34*left*smoothstep(.03+tiny,0.,abs(abs(u)-.055));
    rockN=normalize(rockN+(east?vec3(0.,0.,1.):vec3(1.,0.,0.))*clamp(u/.05,-1.,1.)*groove*.8);
  }
  c*=vMark.g;
  // Soil, moss and litter keep on what lies level and in the open.
  float lie=N.y+(rNoise(vRock.xz*1.9)-.5)*.35-(light-1.)*.12;
  float grown=vMark.r*smoothstep(.72,.95,lie);
  c=mix(c,mix(vec3(.105,.098,.052),vec3(.075,.1,.038),rNoise(vRock.xz*.7+9.))*mix(.75,1.25,rNoise(vRock.xz*6.)),grown);
  diffuseColor.rgb=clamp(c,0.,1.);
  float whole=dot(rockN,rockN);rockN=whole>1e-6 && whole<1e6?rockN*inversesqrt(whole):vec3(0.,1.,0.);
}`;function Qu(e){const{uniform:t,load:o}=Vu(e),a=s=>{const r=Jt(new ct({vertexColors:!s,flatShading:!0}),s?"thing":"land");return r.onBeforeCompile=n=>{n.uniforms.rockScan=t,n.uniforms.uAnchor=Ko,n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;varying vec4 vLie;uniform vec4 uAnchor;${s?"":"attribute vec4 aRock;attribute vec4 aLie;"}`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
${s?`{
          vec3 sx=instanceMatrix[0].xyz,sz=instanceMatrix[2].xyz;float lx=length(sx);
          vTurn=sx.xz/max(1e-4,lx);vMark=vec4(0.,1.,.6,.8);vLie=vec4(1.,0.,1.,0.);
          vRock=transformed*vec3(lx,length(instanceMatrix[1].xyz),length(sz))+fract(instanceMatrix[3].xyz*.37)*40.;
        }`:"vRock=(modelMatrix*vec4(transformed,1.)).xyz;vRock.xz=vRock.xz*uAnchor.xy+uAnchor.zw;vMark=aRock;vLie=aLie;vTurn=vec2(1.,0.);"}`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
${ju}`).replace("#include <color_fragment>",`#include <color_fragment>
${Ku}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
normal=normalize(mat3(viewMatrix)*vec3(rockN.x*vTurn.x-rockN.z*vTurn.y,rockN.y,rockN.x*vTurn.y+rockN.z*vTurn.x));
nonPerturbedNormal=normalize(mat3(viewMatrix)*vec3(rockF.x*vTurn.x-rockF.z*vTurn.y,rockF.y,rockF.x*vTurn.y+rockF.z*vTurn.x));`)},r.customProgramCacheKey=()=>s?"rockStone":"rockFace",r.needs=o,r.onBeforeRender=(n,i,f,l,c)=>{(l.attributes.aRock||c.count>1)&&o(n)},r};return{face:a(!1),stone:a(!0),laid:a(!0)}}function Yu(e,t){const a=ma(e,420),s={};Co.stones.forEach((i,f)=>{const l=new Float32Array(Co.points.length*3);Co.points.forEach((h,u)=>{for(let d=0;d<3;d++)l[u*3+d]=h[d]*i[u]/2e3});const c=new we;c.setAttribute("position",new pe(l,3)),c.setIndex(Co.faces.flat()),c.computeVertexNormals(),c.translate(0,.36,0),s[`rock.boulder${f}`]={geometry:c,material:a,range:420,castShadow:!0}});const r=t&&ma(t,f1),n=[];for(let i=0;i<Co.faces.length;i+=4)n.push(Co.faces[i][0],Co.faces[i+1][1],Co.faces[i+2][2]);if(t)for(let i=0;i<2;i++){const f=s[`rock.boulder${i}`].geometry.getAttribute("position").array,l=new we;l.setAttribute("position",new pe(f.slice(0,(Math.max(...n)+1)*3),3)),l.setIndex(n),l.computeVertexNormals(),s[`rock.laid${i}`]={geometry:l,material:r,range:f1,castShadow:!0}}return s}async function wp({scene:e,renderer:t,base:o,quality:a,radius:s,crew:r,begun:n=null}){const i=new Lc({scene:e,renderer:t,radius:s,crew:r});n?.(i)&&await i.awake(),i.together=new Qf({renderer:t,scene:e});try{const[f,l,c]=await Promise.all([lc(t,e,{base:o+"assets/sky/"}),Cc(t,o+"assets/ground/"),ih({renderer:t,quality:a,base:o+"assets/vegetation/"})]);return{world:i,sky:f,textures:l,prototypes:c}}catch(f){i.writer?.terminate();for(const l of[...i.workers,...i.distance,...i.scouts,i.net])l.terminate();throw f}}function yp(e,t){const o=Qu("./assets/rock/"),a={...Ou(),rock:o.face,water:Ei(e,{mirror:t}),...v3(e,{mirror:t}),...dd({uniforms:{uNight:ee.uNight}}),...Ch({uniforms:{uTime:e,uNight:ee.uNight}})},s=B3(),r=fn(),n={...s.kinds,...Sd(a),...Jd(r),...fu(r),...gu(r),...Mu(r),...Au(r),...Eu(r),...Wu(),...Yu(o.stone,o.laid),...p3(e)};return{materials:a,props:s,kinds:n}}function Mp(e,t,o){Tf(e,[...new Set([...Object.entries(t).filter(([a])=>!/^bldgProp/.test(a)).map(([,a])=>a),...Fc.map(a=>o.get(a,null)),o.paint,o.wear])].filter(a=>a?.isMaterial).map(a=>({material:a,rgba:a===o.wear})))}const h1=typeof location>"u"?null:new URLSearchParams(location.search).get("sky"),kp=(e,t=kc())=>{const o=cc(e.centerLat,e.centerLon,t);return fc[h1]?{...o,name:h1}:o};function Sp({scene:e,sky:t,sun:o,view:a,plants:s}){s.measureSky=function(){this.environment=e.environment,this.intensity=e.environmentIntensity,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>t.probe.sh.getIrradianceAt(new _(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(t.probe.intensity))};const r=s.prototypes.uniforms.uMinAmbient.value.clone();return(n,i)=>{t.setHour(n,i?.centerLat??40),o.set(t.light.direction,t.light.colour,t.light.intensity),a.light(t),s.setSun(t.light.direction),s.prototypes.uniforms.uMinAmbient.value.copy(r).multiplyScalar(1-t.night*.82),s.measureSky()}}function Zu(e,t,o){let a=!1;for(let s=0,r=o.length-1;s<o.length;r=s++){const n=o[s],i=o[r];n[1]>t!=i[1]>t&&e<(i[0]-n[0])*(t-n[1])/(i[1]-n[1])+n[0]&&(a=!a)}return a}function Xu(e){let t=null;for(let o=0;o<e.length;o++){const a=e[o],s=e[(o+1)%e.length],r=Math.hypot(s[0]-a[0],s[1]-a[1]);if(r<.4)continue;const n=(s[0]-a[0])/r,i=(s[1]-a[1])/r;let f=1/0,l=-1/0,c=1/0,h=-1/0;for(const[d,p]of e){const v=d*n+p*i,g=-d*i+p*n;f=Math.min(f,v),l=Math.max(l,v),c=Math.min(c,g),h=Math.max(h,g)}const u=(l-f)*(h-c);if(!t||u<t.area-1e-6){const d=(f+l)/2,p=(c+h)/2;t={area:u,angle:Math.atan2(i,n),cx:d*n-p*i,cz:d*i+p*n,w:l-f,d:h-c}}}if(!t){const[o,a]=e[0];t={area:0,angle:0,cx:o,cz:a,w:0,d:0}}return t.d>t.w&&(t.angle+=Math.PI/2,[t.w,t.d]=[t.d,t.w]),t}function Ju(e,t,o){const a=Math.cos(o),s=Math.sin(o);return{cx:e,cz:t,c:a,s,angle:o,world:(r,n)=>[e+r*a-n*s,t+r*s+n*a],local:(r,n)=>[(r-e)*a+(n-t)*s,-(r-e)*s+(n-t)*a],dir:(r,n)=>[r*a-n*s,r*s+n*a],localDir:(r,n)=>[r*a+n*s,-r*s+n*a]}}const Vn=1.5;function _u({data:e,size:t,bounds:o},a,s){const r=(o[2]-o[0])/t,n=(a-o[0])/r,i=(s-o[1])/r,f=Math.max(0,Math.min(t-1,Math.floor(n))),l=Math.max(0,Math.min(t-1,Math.floor(i))),c=t*t*4,h=(l*t+f)*4;if(e.length<c*4)return{bed:-Vn,trunk:null,edge:4};const u=g=>{const x=Math.max(0,Math.min(t-2,Math.floor(n-.5))),m=Math.max(0,Math.min(t-2,Math.floor(i-.5))),b=Math.max(0,Math.min(1,n-.5-x)),w=Math.max(0,Math.min(1,i-.5-m)),y=(M,S)=>e[g+(S*t+M)*4];return(y(x,m)*(1-b)+y(x+1,m)*b)*(1-w)+(y(x,m+1)*(1-b)+y(x+1,m+1)*b)*w},d=c*3+h,p=e[d+2];let v=null;if(p%51){const g=o[0]+(f+.5)*r+(e[d]-128)/32,x=o[1]+(l+.5)*r+(e[d+1]-128)/32;v={d:Math.hypot(a-g,s-x),r:((p-1)%51+1)/20,kind:Math.floor((p-1)/51)+1}}return{bed:u(c*3+3)/255*2*Vn-Vn,trunk:v,edge:(u(c*2+2)-128)/32}}const es=(e,t,o)=>({key:e,label:t,type:"choice",choices:o.map(a=>({label:a,value:a})),default:o[0],set:"seeded"});es("paint","Paint",["green","red","blue","cream"]);es("film","Wrapping film",["white","green","black"]);es("finish","Finish",["galvanized","weathered","painted"]);es("face","Sign face",["holding","location"]);es("phase","Rotor position",["broadside","diagonal","end-on"]);es("fabric","Fabric",["blue","sage","red","sand"]);const $u=`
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
    }`,e4=209,t4=5,o4=9,x2=`
float lwHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lwHash(i),lwHash(i+vec2(1,0)),f.x),mix(lwHash(i+vec2(0,1)),lwHash(i+vec2(1,1)),f.x),f.y);}
// x clover, y thin, z how weedy, w how well kept; crown: 0..1 under leafy trees
vec4 lawnMix(vec2 n,float crown,float lot){
  // Fed, ordinary, dry, weedy, worn: how each keeps it against what the noise says of the neighbourhood.
  float care=clamp(smoothstep(.3,.7,lwNoise(n*.023+3.))+(lot<0.?0.:lot<9.?.5:lot<18.?0.:lot<27.?-.1:lot<36.?-.55:-.3),0.,1.);
  float a=lwNoise(n*.31+40.)*.6+lwNoise(n*1.13+9.)*.4,b=lwNoise(n*.24+80.)*.5+lwNoise(n*.87+21.)*.32+lwNoise(n*2.9+5.)*.18;
  return vec4(smoothstep(0.,.09,a-mix(.6,.8,care)),smoothstep(0.,.2,b-mix(.62,.8,care)+.17*crown+(lot>=36.?.17:lot>=27.?.03:0.)),1.-care,care);
}
// How each is kept shows from the pavement as well: how high it is cut (against the common lawn), how much of it goes to rest in winter (fed
// turf and cool grasses stay green beside a neighbour's straw), how many of the fallen leaves lie on, how far feet wear its edge.
float lawnCut(float lot){return lot<0.?1.:lot<9.?1.16:lot<18.?1.:lot<27.?.74:lot<36.?1.75:.6;}
float lawnRest(float lot,float rest){return 1.-pow(max(1.-rest,.0001),lot<0.?1.3:lot<9.?.8:lot<18.?2.4:lot<27.?4.:lot<36.?1.6:3.);}
float lawnLeaves(float lot){return lot<0.?1.:lot<9.?.15:lot<18.?.8:lot<27.?1.1:lot<36.?1.9:1.6;}
float lawnEdge(float lot){return lot<0.?0.:lot<9.?-.3:lot<18.?0.:lot<27.?.07:lot<36.?.05:.2;}
// The lawn's own colour, against its neighbours'. rest: 0 growing, 1 at rest, when straw is straw.
vec3 lawnTone(float lot,float rest){
  vec3 t=lot<0.?vec3(1.):lot<9.?vec3(.7,.92,.68):lot<18.?vec3(1.02,1.01,.99):lot<27.?vec3(1.36,1.17,1.):lot<36.?vec3(.86,1.02,.76):vec3(1.3,1.1,.98);
  return mix(t,vec3(1.)+(t-1.)*vec3(.55,.5,.4),rest);
}
// Mower stripes: blades laid from the eye are paler than those laid toward it, so they show looking along them and fade looking across.
// eye: from the point to the eye, flat and of length one; px: metres a pixel covers there.
float lawnStripe(vec2 n,float lot,vec2 eye,float px){
  float turn=mod(lot,9.),much=lot<0.?0.:lot<9.?1.:lot<18.?.3*step(4.5,turn):lot<36.?0.:.22;
  if (much<=0. || px>.7) return 0.;
  float a=turn*.349,c=cos(a),s=sin(a);
  float wave=sin((dot(n,vec2(c,s))+.16*sin(dot(n,vec2(-s,c))*.21))*3.);
  return much*clamp(wave*1.8,-1.,1.)*(.06+.13*dot(eye,vec2(-s,c)))*(1.-smoothstep(.25,.7,px));
}
// How many heads of clover (x) and dandelions (y) stand open, by days since leaf-out.
vec2 lawnBloom(float day){return vec2(smoothstep(28.,46.,day)*(1.-smoothstep(120.,165.,day)),smoothstep(-6.,6.,day)*(1.-.88*smoothstep(26.,48.,day))*(1.-smoothstep(150.,190.,day)));}
`,bs={uIncident:{value:0},uSignal:{value:new xe},uSignalColor:{value:new st},uBlaze:{value:new xe},uFlare:{value:new xe}};function Ap(){bs.uIncident.value=0;for(const e of[bs.uSignal,bs.uBlaze,bs.uFlare])e.value.set(0,0,0,0)}const a4=`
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
`,s4=`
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
`,d1=`
varying vec2 vLane;varying vec4 vSheet;varying vec2 vPlace;varying float vRange;`,r4=`
uniform vec4 uAnchor;uniform float uWet,uSnow,uFrost;uniform sampler2D stoneGrain,crackPlan;
float lHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lHash(i),lHash(i+vec2(1,0)),f.x),mix(lHash(i+vec2(0,1)),lHash(i+vec2(1,1)),f.x),f.y);}
/** The share of a pixel of size px that a line of this width covers, d from its middle. */
float laid(float d,float width,float px){return clamp((.5*(width+px)-abs(d))/px,0.,min(1.,width/px));}
/** How much of a pixel a crack (or its tar) of this width covers, near: the picture's nearness to one, foot: the pixel's size across it. From
 *  afar the picture's own mean over the pixel says the same, so a crack pales with distance and never crawls. */
float cracked(float near,float width,float foot,float lip){
  float d=(1.-near)*${Ht.reach}+lip,w=max(foot,.012),sharp=clamp((.5*(width+w)-d)/w,0.,min(1.,width/w));
  return mix(sharp*step(.004,near),min(1.,near*width/${Ht.reach}),smoothstep(.03,.09,foot));
}
float darkness(){
  float busy=vSheet.r,age=vSheet.g,side=vSheet.a*16.;
  int what=int(vSheet.b*255.+.5);
  int make=(what>>1)&3,state=(what>>6)&3;
  bool slab=make==1,overlaid=make==2,chips=make==3;
  float lane=float((what>>4)&3);
  // Where a lane ends at a crossing its marks pale out over the last metres, as its traffic does.
  float whole=(what&8)!=0?1.:smoothstep(0.,.05,busy);
  vec2 n=vPlace*uAnchor.xy+uAnchor.zw;
  float px=max(.002,fwidth(vLane.x)),pz=max(.002,fwidth(vLane.y)),fine=max(px,pz);
  float u=vLane.x,v=vLane.y,keep=1.;
  // Oil, soot and rubber dust drop between the wheels; the wheels scour and polish their own two paths.
  float slow=lNoise(vec2(v*.045,3.)),swing=(lNoise(vec2(v*.021,9.))-.5)*.3;
  float oil=exp(-pow((u+swing*.5)/.46,2.)),paths=exp(-pow((abs(u)-.92)/.34,2.));
  float blot=fine<.25?mix(lNoise(n*1.7),.5,smoothstep(.08,.25,fine)):.5;
  // On most streets the strip is hardly to be seen; it is plain on concrete, where many drive, and where they wait (sections.js).
  keep*=1.-busy*((slab?.24:mix(.09,.24,smoothstep(.65,1.,busy)))*oil*(.35+1.3*slow)*(.75+.5*blot)*(chips?.6:1.)+.05*(1.-paths));
  // Each wheel path has its own years: one runs darker for fifty metres, then the other, and the crown between them has its own.
  float lengths=v*.026+lane*5.3;
  keep*=1.-(.4+.6*busy)*(.2*smoothstep(.4,.75,lNoise(vec2(lengths,u<0.?131.:137.)))*exp(-pow((abs(u)-.88)/.3,2.))+.11*smoothstep(.45,.75,lNoise(vec2(lengths*1.7,141.)))*step(abs(u),1.9));
  // What drips from engines: spots of a coin's to a cup's size without a rim, in a line down the middle of the lane, close
  // together where cars wait. Any larger, or with an edge, one alone on clean asphalt looks like a sticker.
  if (vRange<60. && fine<.12) {
    float drop_=v/1.15+.37*lane,q=floor(drop_),pick=lHash(vec2(q,151.+lane));
    if (pick<.12+.5*busy) {
      float size=mix(.008,.04,pow(lHash(vec2(q,152.+lane)),3.));
      vec2 at=vec2(u-(lHash(vec2(q,153.+lane))+lHash(vec2(q,154.+lane))-1.)*.62,(drop_-q-.5)*1.15-(lHash(vec2(q,155.+lane))-.5)*.6);
      float d=length(at*vec2(1.,.75))-size*(.65+.7*lNoise(n*9.+q)),soft=max(fine,size*1.4);
      keep*=1.-mix(.08,.26,lHash(vec2(q,156.+lane)))*clamp(.5-d/soft,0.,1.)*min(1.,size*2./max(fine,.001))*(1.-smoothstep(40.,60.,vRange));
    }
  }
  // Stains drawn out the way everything rolls, most of them where the wheels carry the dirt. Most of a road has next to none, some stretches
  // have many: spread evenly they look like a printed pattern.
  if (vRange<120. && pz<1.2) {
    float many=smoothstep(.5,.85,lNoise(vec2(v*.043+lane*3.1,171.))),wide_=lNoise(vec2(u*3.1+lane*11.,v*.31+3.)),small=lNoise(vec2(u*7.9+lane*17.,v*1.3+9.));
    float spot=smoothstep(.55,.95,.7*wide_+.3*small)+.45*smoothstep(.8,.95,small)*(1.-smoothstep(.1,.25,fine));
    keep*=1.-(.035+.17*many)*(.35+.65*max(paths,.8*oil))*(.5+.5*age)*spot*(1.-smoothstep(.5,1.2,pz))*(1.-smoothstep(80.,120.,vRange));
  }
  // Tar comes up through the chips where the wheels press them in: black, shining ribbons, here thick, there gone.
  if (chips) keep*=1.-(.3+.7*busy)*(.12+.34*smoothstep(.45,.8,lNoise(vec2(v*.018,27.+lane))))*exp(-pow((abs(u)-.9)/mix(.2,.36,lNoise(vec2(v*.07,6.))),2.))*(.6+.4*blot);
  // Long, faint streaks the way everything rolls.
  keep*=1.-(.08*lNoise(vec2(u*2.6+lane*9.,v*.12))*(1.-smoothstep(.15,.4,px))+.055*lNoise(vec2(u*7.3+lane*9.,v*.31))*(1.-smoothstep(.05,.14,px)));
  // Tyres have worn the stones of their paths down to one height and one light, in long streaks; along the crown and the edge they stand as
  // they were laid. The pavement below has drawn them all (ground-materials.js), so here the light of the ones that stand out is taken back.
  vec2 lie=mat2(.921,.389,-.389,.921)/${va.size.toFixed(3)}*n,lieX=dFdx(lie),lieY=dFdy(lie);
  if (!slab && vRange<90.) {
    float calm=paths*mix(.5,.85,busy)*(.55+.45*lNoise(vec2(u*5.3+lane*7.,v*.21)));
    vec4 stone=textureGrad(stoneGrain,lie,lieX,lieY);
    if (!chips) keep*=mix(1.,1./max(1.,1.+(stone.r*3.984-1.)+(stone.a-${va.glint})*2.8),calm*(1.-smoothstep(60.,90.,vRange)));
  }
  float old=smoothstep(.22,.62,age),worn=smoothstep(.45,.85,age);
  if (slab) {
    // Sawn joints fifteen feet apart, filled and stained; one slab in ten has cracked across.
    float id=floor(v/4.57),at=abs(fract(v/4.57)-.5)*4.57-2.285;
    keep*=1.-.62*laid(at,.012,pz)-.16*laid(at,.11,pz);
    keep*=1.-.13*lHash(vec2(id,2.+lane))*clamp(2.-fine,0.,1.);
    if (lHash(vec2(id,17.))>.9) keep*=1.-.5*laid(fract(v/4.57)*4.57-2.2-(lNoise(n*1.3)-.5)*.7,.01,pz);
    if ((what&1)!=0) keep*=1.-.55*laid(u-side,.012,px)-.12*laid(u-side,.09,px);
  } else if (vRange<190.) {
    float ragged=lNoise(n*1.9)-.5,rough=fine<.09?(lNoise(n*9.)-.5)*(1.-smoothstep(.03,.09,fine)):0.;
    // Tar is black on any road, so on a bleached one it takes away more.
    float black=mix(.42,.84,age),shut=chips?.3:1.;
    // Lane by lane: a long stretch of one is newer, and one lane in five of an old road has been laid anew from one cut across to the next.
    float coat=v/430.+.29*lane,part=floor(coat),strip=v/140.+.37*lane,piece=floor(strip);
    if (!chips && lHash(vec2(part,47.+lane))<.3) keep*=1.-old*(.05+.2*lHash(vec2(part,48.+lane)))*clamp((.5-abs(coat-part-.5))*430./pz,0.,1.);
    if (lHash(vec2(piece,41.+lane))<.13*worn*shut) keep*=1.-(.08+.24*lHash(vec2(piece,43.+lane)))*clamp((.5-abs(strip-piece-.5))*140./pz,0.,1.);
    // The joint between two passes of the paver, a hand beside the painted line; along some stretches it has been sealed.
    if ((what&1)!=0 && !chips) {
      float at=u-side+.17+.05*ragged+.014*rough,tar=smoothstep(.52,.6,lNoise(vec2(v*.031,51.))),gap=overlaid?1.:smoothstep(.3,.42,lNoise(vec2(v*.17,33.)));
      keep*=1.-old*(gap*.5*laid(at,.012,px)*(1.-tar)+tar*.75*black*laid(at,.018+.012*rough,px));
    }
    // Cracks straight across, where the cold has pulled the mat apart: one every fifteen metres or so of a street in a bad way, hardly any on a
    // sound one. Asphalt over a concrete road breaks over every joint of it, twenty feet apart, dead straight but for its ragged lips.
    float step_=overlaid?6.1:13.,cell=v/step_,id=floor(cell),pick=lHash(vec2(id,5.)),bad=state==0?.03:state==1?.3:.85;
    if (pick<(overlaid?.45+.55*bad:bad*mix(.35,1.05,uFrost)*shut)) {
      float at=overlaid?(cell-id)*step_-3.+.1*(lNoise(n*.45+id*3.1)-.5)-.09*ragged-.03*rough
        :(cell-id)*step_-2.5-8.*lHash(vec2(id,8.))-(lNoise(n*.45+id*3.1)-.5)*1.1-.2*ragged-.035*rough;
      float tar=state==3?1.:overlaid?smoothstep(.5,.6,lNoise(vec2(v*.006,57.))):state==2?0.:step(mix(.95,.7,uFrost),lHash(vec2(id,12.)));
      // No two are alike: one gapes from side to side, the next is a hair that comes and goes and ends at a lane's seam.
      float force=lHash(vec2(id,14.)),there=tar>.5 || overlaid?1.:mix(.3,1.,force)*smoothstep(.55-.5*force,.75-.45*force,lNoise(n*.7+id*5.3))*step(lHash(vec2(id,15.+lane)),.45+.6*force);
      keep*=1.-there*max(old,overlaid?.45:.3)*mix(.5*laid(at,mix(.005,.016,force),pz)+(overlaid?.12*laid(at,.16,pz):0.),black*.75*laid(at,.018+.015*rough,pz),tar);
    }
    // Between them many short ones, thin as a pencil line, from the lane's rim or a wheel path inwards.
    if (state>0 && !chips && vRange<75.) {
      float room=3.1,few=v/room+.43*lane,q=floor(few);
      if (lHash(vec2(q,161.+lane))<(state==1?.28:.62)) {
        float side_=sign(lHash(vec2(q,162.+lane))-.5),from=mix(-.3,1.35,lHash(vec2(q,163.+lane))),into=u*side_-from;
        float at=(few-q-.5)*room-(lHash(vec2(q,164.+lane))-.5)*1.7-(lNoise(n*.9+q)-.5)*.5-.12*ragged-.03*rough+into*(lHash(vec2(q,165.+lane))-.5)*.5;
        keep*=1.-max(old,.35)*mix(.22,.5,lHash(vec2(q,166.+lane)))*laid(at,.007,pz)*smoothstep(0.,.35,into)*(1.-smoothstep(50.,75.,vRange));
      }
    }
    // Cracks along the wheels and what links them, from the drawn plan (cracks.js): every stretch of a lane has one of its four strips, one
    // way round or the other. A strip's own cracks end short of its ends, so nothing is cut off where the next begins.
    if (state>0 && abs(u)<1.95 && !chips) {
      float along=v/${Ht.long.toFixed(1)}+.37*lane,part2=floor(along),from=min(${(Ht.strips-1).toFixed(1)},floor(lHash(vec2(part2,71.+lane))*${Ht.strips.toFixed(1)}));
      vec2 size=vec2((lHash(vec2(part2,72.+lane))<.5?-1.:1.)/${(Ht.strips*Ht.wide).toFixed(1)},1./${Ht.long.toFixed(1)});
      vec4 plan=textureGrad(crackPlan,vec2((from+.5)/${Ht.strips.toFixed(1)}+u*size.x,along),vec2(dFdx(vLane.x),dFdx(vLane.y))*size,vec2(dFdy(vLane.x),dFdy(vLane.y))*size);
      float foot=max(px,min(pz,px*6.)),lip=(plan.a-.5)*.03,inner=smoothstep(0.,.02,.5-abs(along-part2-.5));
      // A street with a few cracks has them here and there; one in a bad way nearly everywhere.
      float here=state==1?smoothstep(.58,.68,lNoise(vec2(v*.035,71.+lane*3.))):state==3?smoothstep(.5,.6,lNoise(vec2(v*.035,71.+lane*3.))):smoothstep(.22,.36,lNoise(vec2(v*.05,71.+lane*3.)));
      float tar=state==3?1.:state==2?0.:step(mix(.93,.7,uFrost),lHash(vec2(part2,13.+lane)));
      // No crack is alike from end to end: it gapes for a stride, closes to a hair, is gone, and comes back.
      float gape=lNoise(n*.55+lane*7.)*.6+lNoise(n*1.7+lane*3.)*.4,force=mix(.12,1.25,smoothstep(.25,.72,gape));
      float line=max(plan.r,state==1?0.:plan.g),dark=mix(.6*min(1.,force)*cracked(line,mix(.006,.019,min(1.,force)),foot,lip*.4),black*.75*cracked(line,.02,foot,lip*.5),tar);
      // Where water has got under it the wheels break the mat into slabs a hand wide.
      if (state==2) {
        float net=step(.004,plan.b)*(1.-(1.-plan.b)*${(Ht.fine/Ht.reach).toFixed(4)}),bed=paths*smoothstep(.62,.74,lNoise(vec2(v*.06,91.+lane*5.)));
        dark=max(dark,bed*mix(.42*cracked(net,.012,foot,0.),.05,smoothstep(.02,.06,foot)));
      }
      keep*=1.-here*inner*max(old,.45)*dark;
    }
    // Potholes, few, on a street nobody seals and most of all where it is oldest: a foot across, under a wheel, dark with what has gathered in them.
    if (state==2 && fine<.3) {
      float site=v/37.+.43*lane,q=floor(site);
      if (lHash(vec2(q,31.+lane))<.12*worn) {
        vec2 at=vec2(u-.92*sign(lHash(vec2(q,32.+lane))-.5)-.3*(lHash(vec2(q,33.+lane))-.5),fract(site)*37.-6.-25.*lHash(vec2(q,34.+lane)));
        float size=.13+.17*lHash(vec2(q,35.+lane)),d=length(at*vec2(1.,.8))-size*(.75+.5*lNoise(n*5.+q))-.04*rough,edge=max(fine,.015);
        float in_=clamp(.5-d/edge,0.,1.)*(1.-smoothstep(.1,.3,fine));
        keep*=1.-in_*(.3+.25*smoothstep(-.1,0.,d))-.25*(1.-in_)*exp(-max(d,0.)/.05)*(1.-smoothstep(.03,.1,fine));
      }
    }
    // A square cut out and filled again, black while it is new.
    float plot=v/41.+.31*lane,q=floor(plot)+lane*57.;
    if (lHash(vec2(q,23.))<(state==0?.03:state==1?.12:.3)*(chips?.6:1.)) {
      vec2 size=vec2(.75+1.1*lHash(vec2(q,24.)),1.2+5.*pow(lHash(vec2(q,25.)),2.)),at=vec2(u-(lHash(vec2(q,26.))-.5)*1.6,fract(plot)*41.-10.-20.*lHash(vec2(q,27.)));
      vec2 d=abs(at)-size,cover=clamp(.5-d/vec2(px,pz),0.,1.);
      float in_=cover.x*cover.y,rim=max(laid(d.x,.04,px)*step(d.y,0.),laid(d.y,.04,pz)*step(d.x,0.)),fresh=lHash(vec2(q,28.));
      keep*=1.-old*(in_*(.08+.5*fresh*fresh)+.4*rim);
    }
  }
  // A trench for a main or a service, cut straight across every lane and filled with newer, blacker stuff.
  if (!slab && vRange<200.) {
    float trench=v/83.,q=floor(trench);
    if (lHash(vec2(q,61.))<.2) {
      float d=abs((trench-q)*83.-14.-55.*lHash(vec2(q,62.))-.02*(lNoise(n*2.3)-.5))-(.32+.45*lHash(vec2(q,63.)));
      keep*=1.-(.12+.2*lHash(vec2(q,64.)))*smoothstep(.1,.4,age)*clamp(.5-d/pz,0.,1.)-.42*laid(d,.035,pz);
    }
  }
  // Rubber where somebody braked hard: two streaks a car's track apart, each printed by the ribs of its tread. They fade in and end where the
  // car stood (or begin black where it leapt off), bend a little, and lie mostly where people stop: in photographs one in some eight hundred metres of lane.
  if (vRange<170. && pz<3.) {
    float bit=v/96.+.41*lane,q=floor(bit),pick=lHash(vec2(q,101.+lane*7.));
    if (pick<.3) {
      float at=fract(bit)*96.,len=7.+17.*lHash(vec2(q,102.+lane)),from=8.+60.*lHash(vec2(q,103.+lane)),t=(at-from)/len;
      if (t>-.1 && t<1.1) {
        float way=lHash(vec2(q,104.+lane))<.72?t:1.-t,bend=(lHash(vec2(q,105.+lane))-.5)*1.1,end=.5*pz/len+.012;
        float du=u-(lHash(vec2(q,106.+lane))-.5)*.5-bend*way*way,wheel=abs(abs(du)-.77);
        // One wheel bites sooner than the other.
        float start=du<0.?0.:.22*lHash(vec2(q,107.+lane)),strength=smoothstep(start,start+.55,way)*(1.-smoothstep(1.-end,1.+end,way));
        float print=clamp((.1-wheel)/px+.5,0.,1.)*min(1.,.2/px),rib=mix(.5+.5*cos(wheel*6.2832/.052),.5,smoothstep(.014,.034,px));
        keep*=1.-strength*print*(.55+.45*rib)*(.6+.4*lNoise(n*2.9))*mix(.3,.52,age)*mix(.45,1.,lHash(vec2(q,108.+lane)))*smoothstep(0.,.05,.05+.25*busy*busy-pick);
      }
    }
  }
  // Lines that were ground off and laid a stride over leave a scar.
  if ((what&1)!=0 && lNoise(vec2(v*.009,83.))>.7) keep*=1.-.16*laid(u-side+.62,.13,px)*smoothstep(.3,.6,lNoise(vec2(v*.4,85.)));
  // Toward the gutter or the open edge wear pales out: the sheet has no rim of its own there. A lane's right side is known; its left side
  // counts for the first lane only and lies as far off (sections.js laneSheet).
  if ((what&8)==0) {
    float hem=.55+.35*(lNoise(vec2(v*.23,181.+lane))-.5),rim=1.;
    if ((what&1)==0) rim=min(rim,smoothstep(0.,hem,side-u));
    if (lane<.5) rim=min(rim,smoothstep(0.,hem,u+max(side,1.8)));
    whole*=rim;
  }
  float seen=(1.-smoothstep(150.,260.,vRange))*(1.-.4*uWet)*(1.-smoothstep(.02,.3,uSnow));
  return (1.-mix(1.,clamp(keep,0.,1.),whole))*seen;
}`;function n4(e={value:.7},t={value:null},o={value:null}){const a=new en({vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:an,blendEquation:Q2,blendSrc:ei,blendDst:K1,blendSrcAlpha:ei,blendDstAlpha:wi});return a.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAnchor:Ko,uFrost:e,stoneGrain:t,crackPlan:o,uWet:ee.uWet,uSnow:ee.uSnow}),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
`+d1).replace("#include <project_vertex>",`#include <project_vertex>
vRange=-mvPosition.z;vLane=uv;
#ifdef USE_COLOR_ALPHA
vSheet=color;
#else
vSheet=vec4(0.);
#endif
vPlace=(modelMatrix*vec4(transformed,1.)).xz;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+d1+r4).replace("#include <color_fragment>","diffuseColor=vec4(0.,0.,0.,darkness());"),Pr(s,"ground.wear")},a.customProgramCacheKey=()=>"ground:lane-sheet"+Er(),a.name="ground.wear",a.lies={over:null},a}const Wt={default:{lush:[.12,.135,.082],parched:[.244,.214,.134],rough:[.119,.133,.063],forest:[.09,.071,.042],soil:[.128,.104,.075],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.098,.118,.06],bed:[.098,.062,.04]},desert:{lush:[.128,.141,.086],parched:[.245,.201,.13],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.109,.123,.07],bed:[.33,.235,.165]},southeast:{lush:[.116,.135,.078],parched:[.216,.199,.114],rough:[.11,.128,.06],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.098,.118,.059],bed:[.135,.07,.036]},florida:{lush:[.123,.141,.082],parched:[.235,.219,.138],rough:[.107,.119,.072],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.101,.122,.064],bed:[.13,.078,.045]},california:{lush:[.124,.138,.083],parched:[.259,.215,.13],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.1,.118,.063],bed:[.115,.074,.047]},northwest:{lush:[.105,.127,.074],parched:[.197,.184,.106],rough:[.097,.119,.057],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.093,.114,.059],bed:[.07,.044,.03]},mountain:{lush:[.122,.135,.085],parched:[.238,.209,.137],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.1,.118,.063],bed:[.125,.085,.055]}};Wt.south={...Wt.southeast,forest:[.112,.08,.048],soil:[.15,.117,.081]};Wt.silt={...Wt.southeast,forest:[.118,.086,.053],soil:[.168,.136,.098]};Wt.highdesert=Wt.desert;Wt.hawaii=Wt.florida;Wt.plains=Wt.mountain;const i4=e=>Wt[e]??Wt.default,u1=["lush","parched","rough","forest","soil","gravel","sand","crop","bed"],l4=`
varying vec3 vGround;
${J1}
uniform float dropTime;
uniform vec4 uAnchor;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform float roadFilm,roadRain,roadMirror,roadNight;
uniform vec3 uRest,uCrop;uniform vec4 uWild;uniform float uDay; // the season's grass and fields (environment.js)
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
uniform sampler2D stoneGrain;
vec2 gDx,gDy;float gNear;
float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
// Blocks of a face of rock as light and shade, 1 on average: at: along it and up, size: of a block, px: of a pixel. Each row breaks where it likes.
float gBlocks(vec2 at,vec2 size,vec2 px){
  vec2 q=at/size;
  at+=size*(vec2(gNoise(q*.8),gNoise(q*.7+31.))-.5)*vec2(1.1,.75)+size*(vec2(gNoise(q*2.7+7.),gNoise(q*2.3+3.))-.5)*.3;
  float y=at.y/size.y;y+=.9*sin(y*.9)*gNoise(vec2(y*.13,2.));
  float row=floor(y),wide=size.x*mix(.5,2.4,gHash(vec2(row,7.))),x=at.x/wide+9.*gHash(vec2(row,3.)),g=fract(x),h=gHash(vec2(floor(x),row)),w=gHash(vec2(row,floor(x)+.5));
  float v=mix(.3,1.45,h*mix(.4,1.,h))*mix(.35,1.,min(smoothstep(-.1,.42,1.-fract(y)+.3*w),smoothstep(-.06,.2,min(g,1.-g)+.2*fract(w*7.))));
  return mix(1.,v/.72,1.-smoothstep(.3,.95,max(px.x/wide,px.y/size.y)));}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
${x2}${Ac("gNoise")}
/** What rain and wheels have washed to a kerb, 0..1 along it: a bed for ten strides, then swept clean. Its width and its ragged rim go by it. */
float washed(vec2 n){return smoothstep(.47,.72,gNoise(n*.052+61.)*.72+gNoise(n*.31+11.)*.28);}
/** Its colour: sand and road grit, browner where earth and rotten leaves are in it. */
vec3 washedTone(vec2 n){return mix(mix(pal[5],pal[6],.3),pal[4],.08+.42*gNoise(n*.23+83.))*(.8+.28*gNoise(n*2.7+4.));}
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
/** A drive's years: hairline cracks that wander, and the drips under where a car stands. aged 0..1; both gone before they are thinner than a pixel. */
float driveWear(vec2 n,vec2 w,float px,float aged,float range){
  float k=1.,show=1.-smoothstep(22.,55.,range);
  if (show<=0.) return k;
  float fine=1.-smoothstep(.01,.045,px);
  if (fine>0.) {
    float c=abs(gNoise(n*.42+gNoise(n*1.7)*.35)-.5);
    k*=1.-.55*fine*(1.-smoothstep(.003,.005+px*.6,c))*aged*smoothstep(.35,.5,gNoise(n*.17+31.));
  }
  vec2 spot=n/2.9,id=floor(spot);
  float pick=gHash(id+73.);
  if (pick>.72) {
    float d=length((fract(spot)-.3-.4*vec2(gHash(id+11.),gHash(id+23.)))*2.9)+(gNoise(n*5.1)-.5)*.22;
    k*=1.-(pick-.62)*1.05*smoothstep(.42,.04,d);
  }
  return mix(1.,k,show);
}
vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}
`,p1=`
      float px=max(length(gDx),length(gDy)),fade=1.-smoothstep(44.,112.,range);
      float wear=gNoise(n*.29+11.);
      near=flatColor*(1.+.05*(wear-.5)+.08*(gNoise(n*1.7+4.)-.5)*(1.-smoothstep(.2,.6,px)));
      // Paler and more open along the edge, where no wheel runs and the binder goes first.
      float rim=step(0.,seasonEdge)*(1.-smoothstep(.06,.62,seasonEdge+.5*(gNoise(n*.9+4.)-.5)));
      near*=1.+rim*fade*.16*(.4+.6*age);`,c4=e=>`
    if (range<300.${e==="driveAsphalt"?"":" && (vFinish<.5 || vFinish>5.5 || vFinish>2.5 && vFinish<3.5)"}) {
      // Turned, so that no row of the picture runs with a street.
      float size=${va.size.toFixed(3)}${e==="driveAsphalt"?"":"*(vFinish>6.5?1.8:1.)"};mat2 turn=mat2(.921,.389,-.389,.921)/size;
      vec4 stone=textureGrad(stoneGrain,turn*n,turn*gDx,turn*gDy);
      // Here fines have filled it, there it stands open, and most of all along the edge, where nothing rolls. What the wheels have polished
      // the lane sheet knows (lane-sheet.js).
      float open=smoothstep(.25,.75,gNoise(n*.37+13.)*.55+gNoise(n*1.3+5.)*.45),rough=${e==="driveAsphalt"?".75":"mix(.92,1.08,age)"}*mix(.62,1.12,.6*open+.4*gNoise(n*6.1+3.))*(1.-smoothstep(180.,300.,range))*(1.-.6*min(1.,roadFilm));
      ${e==="street"?"rough*=1.+.3*step(0.,seasonEdge)*exp(-2.2*max(0.,seasonEdge));":""}
      ${e==="driveAsphalt"?"":"if (vFinish>2.5 && vFinish<3.5) rough*=.22;else if (vFinish>6.5) rough*=1.4;"}
      // A glint is the sun's: it goes with it.
      float sunny=0.;
      #if NUM_DIR_LIGHTS > 0
        sunny=min(1.,directionalLights[0].color.g);
      #endif
      diffuseColor.rgb*=max(vec3(.12),1.+rough*((stone.r*3.984-1.)*vec3(1.05,1.03,.98)+(stone.a-${va.glint})*2.8*sunny*mix(.4,1.2,open)*(1.-min(1.,roadFilm))));
      stoneSlope=(stone.gb-.502)*6.07*.15*rough*turn*size;
    }`,v1={ground:{range:[70,240],body:`
    // Break class outlines with blade-scale noise so kits interlock instead of blurring.
    vec2 j=w;
    if (f<1.) j+=(vec2(gNoise(w*1.7),gNoise(w*1.7+31.))-.5)*1.1*(1.-f);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.),C=coverAt(w,2.);
    float pixel=max(length(gDx),length(gDy)),gLot=-1.;
    if (A.x+A.y>.05 && pixel<1.6) {
      // Whose lawn (lawn-shade.js): the nearest cell's, asked a little way off, so the line between two is a mown one, not a stair.
      float side=1./coverBox.z;vec2 cells=vec2(textureSize(cover,0).xy);
      gLot=floor(texelFetch(cover,ivec3(ivec2(clamp(floor((w+(vec2(gNoise(w*1.3),gNoise(w*1.3+17.))-.5)*1.1-coverBox.xy)*coverBox.zw*cells),vec2(0.),cells-1.)),2),0).a*255.+.5)-209.;
      if (gLot<0. || gLot>44.) gLot=-1.;
    }
    float macro=gFbm(w*.06),patchy=gNoise(w*.31+5.)*.66+gNoise(w*.71+12.)*.34,broad=gNoise(w*.017+17.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    // Beside a road (gen/ground/verge.js) grit and grass do not blend: tufts stand in the grit and tongues of it run into the grass.
    float gGrit=B.y,gSide=B.y>.01?1.-smoothstep(3.3,3.9,(C.b*255.-128.)/32.):0.;
    if (gSide>0. && pixel<.7) {
      float frayed=smoothstep(.36,.64,B.y+(gNoise(w*.9+3.)*.5+gNoise(w*3.3+21.)*.32+gNoise(w*9.1+5.)*.18-.5)*1.15),left=1.-B.y;
      frayed=mix(B.y,left>.03?frayed:B.y,gSide*(1.-smoothstep(.25,.7,pixel)));
      float rest=left>.03?(1.-frayed)/left:1.;
      A*=rest;B.xzw*=rest;B.y=frayed;
    }
    // Dry patches: the read condition shifted by noise at three scales, so their edges wander like real ones.
    float wet=clamp(C.r*1.1-.03+(patchy-.5)*.3+(macro-.5)*.2,0.,1.);
    vec3 turf=mix(pal[1],mix(mix(pal[1],pal[0],.62)*vec3(1.04,1.,.9),pal[0],smoothstep(.42,.8,wet)),smoothstep(.12,.5,wet));
    float gRest=0.;
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // At rest: lawns dull to olive and straw as growth stops, the thin and dry patches first and furthest, and green again in spring
    // (grass.js does the same to the blades). What is fed and watered keeps some green under the straw.
    float gRich=clamp(wet*1.15-.2+(patchy-.5)*.7,0.,1.);
    gRest=seasonDormant()>0.?smoothstep(0.,.3+.27*gRich,seasonDormant())*(1.-.25*gRich):0.;
    gRest=lawnRest(gLot,gRest);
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
    cLawn*=mix(mix(vec3(.91,.98,.87),vec3(.76,.95,.71),smoothstep(.22,.68,wet)),vec3(.93),gRest);
    cDry*=vec3(.93,.98,.92);
    if (gLot>=0.) {vec3 own=mix(vec3(1.),lawnTone(gLot,gRest),1.-smoothstep(.5,1.6,pixel));cLawn*=own;cDry*=mix(vec3(1.),own,.7);}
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
    // What lies beside a road is its own crumbs, sand and earth: greyer and duller than a yard's clean stone.
    if (gSide>0.) cGravel=mix(cGravel,mix(mix(vec3(dot(pal[5],vec3(.33)))*vec3(1.05,1.,.92),pal[5],.4)*.66,pal[4]*1.15,.08+.34*gNoise(w*.47+41.))*mix(.8,1.14,patchy),gSide);
    ${$u}
    // Mowing leaves faint stripes; each lawn its own way.
    if (gLot>=0. && A.x>.1) cLawn*=1.+lawnStripe(n,gLot,normalize(cameraPosition.xz-w+1e-3),pixel)*(1.-.6*gRest);
    else if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+(.05+.09*smoothstep(.3,.7,lwNoise(n*.023+3.)))*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.2,.6,wet)*(1.-smoothstep(35.,69.,range))*step(.25,gHash(id+5.));
    }
    float gCrown=0.;
    if (A.x+A.y>.05 && range<260.) {
      // Under crowns, a step off the paving (nearer, that channel is the paving's).
      gCrown=C.g*smoothstep(.45,.9,(C.b*255.-128.)/32.);
      vec4 mixed=lawnMix(n,gCrown,gLot);
      float shown=1.-smoothstep(130.,260.,range);
      vec2 heads=lawnBloom(uDay);
      // Clover: darker and bluer than the grass, paler while it flowers. Thin turf lets last year's straw and the earth through.
      cLawn=mix(cLawn,cLawn*vec3(.74,.97,.84)+vec3(.02,.021,.016)*heads.x,mixed.x*.85*shown*(1.-gRest));
      vec3 thinned=mix(pal[1]*.95,pal[4],.12+.36*patchy);
      cLawn=mix(cLawn,thinned,mixed.y*(gLot>=36.?.78:.46)*shown);
      cDry=mix(cDry,thinned,mixed.y*(gLot>=36.?.7:.4)*shown);
      cLawn*=1.+(.16*mixed.z*(patchy-.45)-.05*mixed.w)*shown;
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
    // Ground in the colour of the rock under it, and, where it is too steep for earth, the rock itself: its beds or its upright joints,
    // as far off as nothing else is built of it (gen/rock/country.js).
    vec4 gFace=vec4(0.);
    if (textureSize(cover,0).z>(coverMarks>0.?4:3)) {
      vec4 gRock=coverAt(w,coverMarks>0.?4.:3.);
      float bedded=step(.5,gRock.a),much=min(1.,(gRock.a*255.-128.*bedded)/127.);
      if (much>.01) {
        vec3 own=gRock.rgb*gRock.rgb,cross_=cross(dFdx(vGround),dFdy(vGround));
        float face=smoothstep(.72,.94,much),up=vGround.y,along=abs(cross_.x)>abs(cross_.z)?n.y:n.x,py=max(fwidth(up),pixel*.5),px=max(fwidth(along),1e-3);
        vec3 earth=mix(pal[4],own,.6)*mix(.84,1.12,patchy)*mix(.92,1.08,broad);
        face=smoothstep(.2,.7,face+(patchy-.5)*1.2*face*(1.-face)*4.);
        float relief=.8;
        if (face>.01) {
          up+=gNoise(vec2(along*.013,3.))*6.;
          vec2 at=vec2(along,up),px2=vec2(px,py);
          relief=bedded>.5?gBlocks(at,vec2(3.,1.7),px2)*mix(1.,gBlocks(at,vec2(17.,7.),px2),.65):gBlocks(at,vec2(2.6,7.),px2)*mix(1.,gBlocks(at,vec2(9.,29.),px2),.65);
          relief=mix(.62,relief*.52,smoothstep(90.,420.,range)); // close by, only what shows between the blocks that stand there
        }
        float shown=max(face,much*clamp(B.x+B.y+B.z+.75*A.y+.6*A.z+.35*A.w,0.,1.));
        gFace=vec4(mix(earth,own*relief,face),shown);
        flatColor=mix(flatColor,gFace.rgb,shown);
      }
    }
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
        // wider and barer where feet cut the corner or salt has lain, grown shut where the lawn is kept.
        if (edgeD<1.2) {
          float trod=smoothstep(.45,.75,gNoise(w*.37+61.)*.7+gNoise(w*1.3+7.)*.3+lawnEdge(gLot));
          bare=smoothstep(.22+.5*trod,.02,edgeD+(gNoise(w*5.3)-.5)*.2)*(A.x+A.y+A.z*.6)*close*mix(.42,.72,trod);
        }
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
      if (gSide>0. && B.y>.02) {
        // Single stones, a few as big as a fist's half.
        float s=${va.size.toFixed(3)}*3.1;mat2 lie=mat2(.788,.616,-.616,.788)/s;
        float stones=textureGrad(stoneGrain,lie*n,lie*gDx,lie*gDy).r*3.984;
        grit=mix(grit,mix(vec3(1.),grit,.5)*mix(1.,max(.2,stones),.62),gSide);
      }
      vec3 grown=blades*A.x+worn*(A.y+A.z)+litter*A.w+grit*(B.x+B.y)+grain*B.z+blades*B.w;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      near=flatColor*mix(grown,gFace.a>.01?detail(w,1.9,2.):grown,gFace.a);
      slope=detailSlope(w,1.55,0.)*(A.x+A.y+A.z+B.w)*green+detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z+1.-green);
      slope.xy*=1.+(.52-.42*deposit)*B.y-.38*B.x-.45*B.z;
    }
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Fallen leaves: thick under crowns and in woods, a few blown across open lawn. A lawn is raked, the better it is kept the cleaner; and
    // wind heaps and strips them everywhere.
    float gRaked=lawnLeaves(gLot),gHeap=smoothstep(.25,.75,patchy);
    float gLitter=seasonWet().z*clamp((gLot<0.?.11:.13)*gRaked*mix(.4,1.6,gHeap)+.5*under*min(1.,gRaked+.25)+.66*gCrown*gRaked*mix(.45,1.4,gHeap)+A.w*mix(.68,1.,gHeap)+A.z*mix(.35,.75,gHeap)+(1.6+2.4*min(1.,A.w+gCrown))*gGrit*(1.-gGrit)*gHeap+gSide*B.y*.34*(.3+min(1.,A.w+gCrown))*gHeap,0.,1.); // (against the grass of a verge the wind leaves them in drifts)
    if (gLitter>.002) {leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);leafLay(flatColor,w,1.,gLitter);}
    #endif`},street:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.035);
    seasonEdge=(128.-C.b*255.)/32.;
    // Under a bridge the cover tells of the ground below, crowns and all. The deck says for itself how worn it is (gen/ground/decks.js).
    #ifdef GROUND_DECK
      age=vAcross>4.?vAcross-8.:.47;seasonEdge=99.;
    #endif
    // Asphalt reflects about .05 new and .15 to .2 when its binder has worn off the stone, and the older the warmer: stone and dust
    // give back a tenth more red than blue, and most green of all: in photographs of nine places no road leans to lilac, and ours did. Age runs on smoothly from street to street (gen/ground/age.js).
    // Held against 170 street-level photographs an aerial tells old from new only a little: most streets are the middle grey of
    // worn asphalt whatever it reads, and paving younger than the picture reads as pale as what it replaced. So the age is made of more
    // than the aerial (gen/roads/pavement.js), and the scale is as wide as 319 streets seen from the ground, against their paint: the middle
    // one gives back three tenths of what its paint does, a new one an eighth, one in four half of it and more.
    float tone=.045+.32*pow(age,1.3);
    // A paver lays an even mat: what varies in it runs with the lanes (lane-sheet.js), and no damp cloud lies across them.
    flatColor=uneven(vec3(.98,.996,.955-.07*age)*tone,n,max(length(gDx),length(gDy)),.05);
    // The great roads are resurfaced more often: in 46 street photos, exposed by their paint, the middle one gives back 13 % of the light
    // against 17 % on lesser streets. Half of that difference is taken, for the two overlap widely.
    #ifndef GROUND_DECK
      flatColor*=1.+vec3(-.14,-.13,-.12)*smoothstep(.59,.85,C.r);
    #endif
    if (f<1.) {
      ${p1}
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
      // Still water stands in the slow hollows; between them the stone shows through a film, and dries first where it is highest.
      float basin=drift+.17*gutter+.14*track+.1*(gNoise(w*.31+17.)-.5);
      float pool=smoothstep(.54,.66,basin+.12*film),damp=smoothstep(.2,.46,basin+.2*film);
      roadSheen=film*(.12+.3*damp+.58*pool)*(1.-smoothstep(170.,420.,range));
      float shade=1.-.10*film-.23*roadSheen;
      #ifdef SEASON_LEAN
        shade*=1.-.5*film*(1.-.5*roadNight);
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
      ${p1}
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
    // Coated black this summer or bleached by twenty: one paver and one habit do for a few houses together.
    float aged=smoothstep(.34,.66,gNoise(w*.031+17.)),px=max(length(gDx),length(gDy));
    flatColor=mix(vec3(1.,.995,.975)*.052,vec3(1.,.985,.93)*.138,aged);
    flatColor=uneven(flatColor,n,px,.3);
    if (f<1.) {
      near=flatColor*driveWear(n,w,px,aged,range);
    }`},driveConcrete:{range:[80,260],body:`
    flatColor=vec3(1.,.982,.915)*mix(.24,.36,smoothstep(.28,.72,gFbm(w*.045)));
    // One drive is new, the next thirty years old; cars drip where they stand, and what runs off leaves its grey.
    float px=max(length(gDx),length(gDy));
    flatColor=uneven(flatColor,n,px,.3);
    flatColor*=1.-.16*smoothstep(.62,.8,gNoise(w*.27+41.)*.7+gNoise(w*1.9)*.3);
    if (f<1.) {near=flatColor*detail(w,2.4,6.)*driveWear(n,w,px,.55*gNoise(w*.09+3.)+.2,range);slope=detailSlope(w,2.4,6.)*vec3(.67,.67,1.);}`},apron:{range:[90,300],body:`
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
    float tone=mix(.3,.39,gFbm(w*.05));
    flatColor=uneven(vec3(1.,.982,.915)*tone,n,max(length(gDx),length(gDy)),.24);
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
      flatColor*=1.+(.17*(pour-.5)+.09*step(.945,pour))*(1.-smoothstep(34.,85.,range));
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
    // Cast on its own and never swept clean: a grey between the road's and the walk's.
    flatColor=uneven(vec3(1.,.985,.93)*mix(.165,.25,stain),n,max(length(gDx),length(gDy)),.2);
    if (f<1.) {
      float grit=gNoise(w*2.1);
      near=flatColor*mix(.89,1.07,grit)*detail(w,2.,6.);
      // Thin silt on the pan, here and there, distinct from wet darkening.
      float sediment=1.-smoothstep(.28,.53,stain*.78+grit*.22);
      near*=1.-vec3(.16,.18,.21)*sediment;
      // The bed against the kerb, widest where most has come down, thin at its rim. In the joint a dark, damp line, and tufts that have found soil.
      float px=max(length(gDx),length(gDy)),lay=washed(n),d=vAcross,away=1.-f,ragged=(gNoise(n*1.9+3.)-.5)*.2+(gNoise(n*7.3)-.5)*.07*(1.-smoothstep(.04,.14,px));
      float reach=.02+.5*lay+ragged*min(1.,lay*3.+.25),soft=.05+.09*lay+.5*px;
      float bed=(1.-smoothstep(reach-soft,reach+soft,d))*(.45+.5*lay);
      near=mix(near,washedTone(n)*mix(vec3(1.),detail(n,1.27,2.),.7),bed*away);
      near*=1.-.42*(1.-smoothstep(.012,.05+px,d))*(.4+.6*gNoise(n*.9+7.))*min(1.,.05/max(px,.05))*away;
      float tuft=smoothstep(.44,.6,gNoise(n*.13+29.)*.55+.45*lay)*smoothstep(.48,.72,gNoise(n*3.1+5.)),far=.04+.13*gNoise(n*8.3+2.);
      float weed=tuft*mix(smoothstep(.34,.6,gNoise(n*19.)*.6+gNoise(n*41.)*.4),.5,smoothstep(.02,.07,px))*max(1.-smoothstep(far-.5*px,far+.02+.5*px,d),.7*(1.-smoothstep(.02,.05+.5*px,abs(d-.47)))*step(.5,gNoise(n*1.1+47.)));
      near=mix(near,mix(pal[1]*.95,mix(pal[1],pal[0],.6)*.8,smoothstep(.4,.65,gNoise(n*.6+19.)))*(.7+.6*gNoise(n*31.)*(1.-smoothstep(.02,.06,px))+.18*smoothstep(.02,.06,px)),weed*away);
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
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`}},f4=new Set(["gravelYard","dirtYard","ballast","concrete","gutter","trail","driveAsphalt","driveConcrete"]),h4=`
    if (coverMarks>0. && range<90.) {
      vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
      ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
      vec3 m=floor(texelFetch(cover,ivec3(ij,3),0).rgb*255.+.5);
      if (m.b>0.) {
        vec2 foot=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(m.rg-128.)/32.;
        float radius=mod(m.b,51.)<.5?m.b/510.:.16;
        diffuseColor.rgb*=1.-.46*(1.-smoothstep(radius,radius+.64,distance(w,foot)))*(1.-smoothstep(48.,90.,range));
      }
    }`,d4={street:"road",deck:"road",lot:"lot",apron:"lot",driveAsphalt:"walk",driveConcrete:"walk",sidewalk:"walk",concrete:"walk",trail:"walk",curb:"bank",gutter:"bank",gravelYard:"land",dirtYard:"land",ballast:"land",ground:"land",bed:"land"},u4=`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`,g1=e=>e.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,"$1(n").replace("w/38.","n/38.").replace("dot(w,vec2","dot(n,vec2"),p4=`
    if (vFinish>6.5) {
      // Chips the size of a fingernail, rolled into sprayed tar: the region's own stone, coarse and open, dark between (STONY).
      float px=max(length(gDx),length(gDy));
      vec3 chip=mix(vec3(1.,.975,.92),pal[5]/max(.02,dot(pal[5],vec3(.3,.59,.11))),.4);
      flatColor=uneven(chip*mix(.1,.265,age),n,px,.2);
      near=flatColor;
    }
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
      vec3 tone=slab?vec3(1.,.965,.89)*mix(.215,.275,age):brick?vec3(.235,.088,.051):vec3(.216,.20,.177);
      flatColor=uneven(tone,n,max(length(gDx),length(gDy)),.24);
      near=flatColor;
      if (f<1.) {
        float px=max(length(gDx),length(gDy));
        float grain=gNoise(n*22.)-.5;
        near*=(1.+grain*(slab?.06:.20)*(1.-smoothstep(.025,.16,px)));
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
    if (LANED && vFinish<.5 && seasonEdge<1.5 && range<140. && f<1.) {
      // Where the bed in the gutter is widest it runs out over the joint onto the asphalt, thinner by the stride.
      float drifted=washed(n),away=1.-smoothstep(80.,140.,range),out_=.5+.75*drifted*(.45+.9*gNoise(n*1.9+3.));
      near=mix(near,washedTone(n),.72*smoothstep(.15,.7,drifted)*(1.-smoothstep(.45,.5+out_,seasonEdge))*(.6+.4*gNoise(n*5.3+9.))*away);
    }
    if ((vFinish>5.5 || vFinish>.5 && vFinish<2.5) && seasonEdge<1.3 && range<160.) {
      // No kerb holds this edge. It crumbles in bites a hand to a stride long, and grit from the verge lies over what is left.
      float poor=smoothstep(.3,.75,age),wide=max(length(gDx),length(gDy));
      // Broken, not washed: cusps between short bites, ragged by the stones, and long stretches that hold.
      float bite=.03+mix(.06,.24,poor)*smoothstep(.38,.68,gNoise(n*.21+2.))*(1.-abs(2.*gNoise(n*1.45+5.)-1.))+.13*(gNoise(n*4.1+6.)-.4)+.05*(gNoise(n*12.7+3.)-.5),soft=.022+.5*wide;
      // A road of loose stone has no edge at all: it runs out into the grass, further in some places than in others.
      bool loose=vFinish<2.5;
      if (loose) {bite+=.6*smoothstep(.2,.75,gNoise(n*.37+23.))*(.55+.7*gNoise(n*1.9+9.));soft+=.16;}
      float over=1.-smoothstep(bite-soft,bite+soft,seasonEdge);
      float dust=(1.-smoothstep(0.,.55,seasonEdge-bite))*.34*gNoise(n*2.1+8.),lay=clamp(over*.94+dust,0.,1.)*(1.-smoothstep(110.,160.,range));
      vec3 verge=mix(pal[5],pal[4],loose?.08:.42)*mix(loose?.84:.7,loose?1.06:.95,gNoise(n*1.3));
      // Grass takes the crumbs where nobody drives, and a crack runs along a stride in, where the wheels break the edge down.
      verge=mix(verge,mix(pal[0],pal[1],.45)*.86,smoothstep(loose?.4:.5,.66,gNoise(n*.29+17.))*smoothstep(.35,.6,gNoise(n*2.9+1.))*.85);
      if (vFinish>5.5 && f<1.) {
        float run=abs(seasonEdge-bite-.34-.3*gNoise(n*.7+31.)-.05*gNoise(n*5.+3.));
        near*=1.-.55*poor*smoothstep(.45,.6,gNoise(n*.11+41.))*clamp((.5*(wide+.03)-run)/wide,0.,min(1.,.03/wide));
      }
      flatColor=mix(flatColor,verge,lay*.8);
      near=mix(near,verge*(f<1.?mix(vec3(1.),detail(n,1.27,2.),.8):vec3(1.)),lay);
    }`,zr=new Set(["street","lot","driveAsphalt"]),v4=new Set(["street"]),g4=e=>`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${v1[e].range.map(t=>t.toFixed(1)).join(",")},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${g1(v1[e].body)}
    ${e==="street"||e==="lot"?p4.replaceAll("LANED",String(e==="street")):""}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${zr.has(e)?c4(e):""}
    ${e==="concrete"||e==="lot"||e==="apron"?h4:""}
    ${e==="ground"||e==="bed"?g1(u4):""}
    // On the high tier the light itself knows what stands about (bounce-field.js), and the sun is not dimmed for it.
    if (localBox.w>0. && range<95. && !streetLit()) {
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
    ${v4.has(e)?"":`
    #ifdef SEASON_LEAN
    // Wet earth, grass and stone are darker than dry; the season's own pass (season-shade.js) says it on other days.
    if (roadFilm>.004) {
      float open=1.;
      #if NUM_RECT_AREA_LIGHTS > 6
        open-=snowShelter(vGround);
      #endif
      diffuseColor.rgb*=1.-${e==="ground"||e==="bed"?".2":".4"}*roadFilm*open;
    }
    #endif`}
    groundSlope=slope.xy*gNear;
  }
`,m4=".11";function b2(e,t){const o=["street","lot","driveAsphalt","apron"].includes(t),a=["concrete","driveConcrete","gutter"].includes(t);o&&Object.assign(e.uniforms,bs),e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${l4}
vec2 groundSlope=vec2(0.),stoneSlope=vec2(0.);float roadSheen=0.;`).replace("#include <map_fragment>",g4(t)).replace("#include <normal_fragment_maps>",`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55${zr.has(t)?"-tx*stoneSlope.x-tz*stoneSlope.y":""});
      }`),zr.has(t)&&(e.fragmentShader=e.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      // What the sun gives here, shadows and all, is in the diffuse light already. Snow and leaves (paler) do not shine.
      vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(V+L),U=nonPerturbedNormal;
      float nl=max(.02,dot(U,L)),nv=max(.04,dot(U,V)),nh=dot(U,H),d=nh*nh*(.24-1.)+1.,turned=1.-max(0.,dot(V,H)),t2=turned*turned;
      vec3 sun=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.02));
      float slant=(1.-nv)*(1.-nv);slant*=slant;
      float gloss=.24/(d*d)*(.04+.96*t2*t2*turned)*.25/mix(2.*nl*nv,nl+nv,.49)*slant;gloss/=1.+gloss/(.02+.12*slant);
      reflectedLight.directDiffuse+=min(sun,vec3(8.))*(gloss*(1.-smoothstep(.34,.5,diffuseColor.g))*(1.-min(1.,roadFilm)));
    }
    #endif`)),t==="concrete"&&(e.fragmentShader=e.fragmentShader.replace("#include <lights_fragment_end>",`
    #if defined(GROUND_CURB) && NUM_DIR_LIGHTS > 0
      irradiance+=directionalLights[0].color*max(0.,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)*BOUNCE*(1.-smoothstep(.04,.2,vUv.y));
    #endif
    #include <lights_fragment_end>`.replace("BOUNCE",m4))),t==="gutter"&&(e.vertexShader=e.vertexShader.replace("varying vec3 vGround;","varying vec3 vGround; varying float vAcross;").replace("vGround=(modelMatrix","vAcross=uv.y; vGround=(modelMatrix"),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vAcross;`)),(t==="street"||t==="lot")&&(e.vertexShader=e.vertexShader.replace("varying vec3 vGround;","varying vec3 vGround; varying float vFinish,vAcross;").replace("vGround=(modelMatrix","vFinish=uv.x; vAcross=uv.y; vGround=(modelMatrix"),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vFinish,vAcross;`)),(o||a)&&(e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
`+(o?a4:"")).replace("#include <opaque_fragment>",`
    #if NUM_RECT_AREA_LIGHTS > 6
    ${zr.has(t)?`{
      // Aslant one sees the stones' tops and none of the pits, and they throw the low sky back: five roads in photographs pale by a third
      // to a half from six metres to thirty.
      vec3 eye=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz,ray=vec3(-eye.x,max(.02,eye.y),-eye.z);
      float az=rectAreaLights[3].color.z,toward=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az))),c=1.-clamp(eye.y,0.,1.),pale=.15*c*c*c*c*c*(1.-min(1.,roadFilm));
      vec3 low=mix(rectAreaLights[0].color,rectAreaLights[1].color,toward*toward);
      if (localBox.w>0. && length(vViewPosition)<68.) low*=mix(vec3(1.),localTint(localBlock(vGround,normalize(ray))),1.-smoothstep(42.,68.,length(vViewPosition)));
      outgoingLight=outgoingLight*(1.+1.6*pale)+mix(vec3(dot(low,vec3(.2126,.7152,.0722))),low,.2)*pale*.6;
    }`:""}
    ${t==="street"?"":`if (roadFilm>.004) {
      float basin=gFbm((vGround.xz*uAnchor.xy+uAnchor.zw)*.21);
      roadSheen=roadFilm*(1.-snowShelter(vGround))*(${a?".1+.45":".16+.8"}*smoothstep(.47,.62,basin))*(1.-smoothstep(120.,300.,length(vViewPosition)));
    }`}
    if (roadSheen>.001) {
      // Return the sky on the reflected bearing. Limit the lobe where
      // the view becomes nearly parallel to a road on the horizon.
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      // A drop briefly tips a ring of normals. Integrate out rings
      // smaller than a pixel rather than sparkling down the street.
      float ripplesAt=0.,closeRain=roadRain*(1.-smoothstep(.017,.08,max(length(gDx),length(gDy))));
      if (closeRain>.01) {
        vec2 cell=(vGround.xz*uAnchor.xy+uAnchor.zw)*2.25;
        vec2 id=floor(cell);
        float seed=gHash(id),age=fract(dropTime*1.7+seed);
        vec2 r=fract(cell)-.5-.39*(vec2(gHash(id+seed),gHash(id+6.))-.5);
        float radius=length(r);
        float wave=(radius-age*.32)*29.;
        float ripple=wave*exp(-wave*wave)*smoothstep(.0,.16,age)*(1.-age);
        ray=normalize(ray+vec3(r.x,.55,r.y)*ripple*.39*closeRain);
        ripplesAt=abs(ripple)*closeRain;
      }
      // What lies on a slope, a kerb's face above all, holds no water.
      roadSheen*=smoothstep(.8,.97,(vec4(nonPerturbedNormal,0.)*viewMatrix).y);
      #ifdef SEASON_LIVE
        roadSheen*=1.-smoothstep(.01,.22,snowOpen(vGround));
      #endif
      if (roadMirror>.5) roadSheen*=1.-min(.6,1.6*ripplesAt);
      else {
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
      float film=roadSheen*min(.74,.02+.98*pow4(graze)*graze)*smoothstep(-.15,.04,ray.y);
      outgoingLight=mix(outgoingLight,reflection,film);
      roadSheen=0.;
      }
    }
    #endif
    ${o?s4:""}
    #include <opaque_fragment>
    if (roadMirror>.5) gl_FragColor.a=1.-roadSheen;`))}function zp(e){const t=new Map,o=new $n(new Uint8Array([255,0,0,0,0,0,0,0,150,110,0,255]),1,1,3);o.needsUpdate=!0;const a={uFrost:{value:.7},uAnchor:Ko,...Sc,dropTime:ee.uTime,roadFilm:ee.uWet,roadRain:ee.uRain,roadMirror:ee.uMirror,roadNight:ee.uNight,uRest:ee.uRest,uWild:ee.uWild,uDay:ee.uDay,uCrop:ee.uCrop,detailColor:{value:e.color},detailNormal:{value:e.normal},stoneGrain:{value:e.stones},pal:{value:u1.map(()=>new _)}};function s(i,f){const l={...a,cover:{value:f?.cover??o},coverMarks:{value:f?.cover?.image?.depth>3?f.cover.image.width:0},coverBox:{value:f?new xe(f.bounds[0],f.bounds[1],1/(f.bounds[2]-f.bounds[0]),1/(f.bounds[3]-f.bounds[1])):new xe(0,0,1,1)}},c=new ct;i==="deck"&&(c.defines={GROUND_DECK:1}),i==="curb"&&(c.defines={USE_UV:1,GROUND_CURB:1},c.polygonOffset=!0,c.polygonOffsetFactor=-1,c.polygonOffsetUnits=-2);const h=i==="curb"||i==="sidewalk"?"concrete":i==="deck"?"street":i;c.onBeforeCompile=d=>{Object.assign(d.uniforms,l),b2(d,h),Pr(d,`ground.${h}`)};const u=d4[i];return u&&Jt(c,u),c.customProgramCacheKey=()=>`ground:${h}${Er()}`,c.name=`ground.${i}`,f&&(c.own={look:c.name,uniforms:l}),c}const r=new ct({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:an,blendSrc:Y2,blendDst:K1,blendSrcAlpha:ei,blendDstAlpha:wi});r.onBeforeCompile=i=>{i.uniforms.uAnchor=Ko,i.uniforms.stoneGrain=a.stoneGrain,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      uniform vec4 uAnchor;
      uniform sampler2D stoneGrain;vec2 stoneSlope=vec2(0.);
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        float r=length(vViewPosition);
        vec2 n=vGround.xz*uAnchor.xy+uAnchor.zw;
        // It lies on the stones: their grain shows in it, and tyres and ploughs take it off their tops first, on some stretches half of it.
        mat2 turn=mat2(.921,.389,-.389,.921)/${va.size.toFixed(3)};
        vec4 stone=texture2D(stoneGrain,turn*n);
        float px=max(length(dFdx(n)),length(dFdy(n))),soft=mix(.02,.3,smoothstep(.002,.03,px)),worn=.75*smoothstep(.35,.8,pNoise(n*.35)*.5+pNoise(n*1.9+3.)*.5);
        float coverage=.97-.75*smoothstep(1.55-soft-worn,1.55+soft-worn,stone.r*3.984);
        diffuseColor.rgb*=max(.3,1.+(stone.r*3.984-1.)*.42);
        stoneSlope=(stone.gb-.502)*6.07*.2*turn*${va.size.toFixed(3)};
        // Along some stretches the plough and the tyres have nearly had it all: slow enough to look the same from any distance.
        coverage*=mix(1.,.52,smoothstep(.56,.86,pNoise(n*.017+7.)));
        // How much of it a street has kept (gen/roads/pavement.js) comes as the light of its colour. What has gone goes stone by stone,
        // sooner here than there; from afar only the mean of it is seen.
        float full=max(diffuseColor.r,diffuseColor.g);
        if (full>.72) {
          float gone=clamp((1.-full/.865)/.14,0.,1.);
          diffuseColor.rgb*=.865/full;
          float bare=.5*pNoise(n*3.1)+.3*pNoise(n*11.)+.2*min(1.,stone.r*2.);
          coverage*=1.-gone*mix(.95*smoothstep(.62-.3*gone-.1,.62-.3*gone+.1,bare),.75*gone,smoothstep(.02,.12,px));
        }
        diffuseColor.a*=coverage;
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));
        // Yellow paint in the street is golden, not lemon: nine photographs of double lines have a hue of 40 degrees where ours had 50.
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r*vec3(.96,.605,.18),smoothstep(.4,.2,diffuseColor.b/max(top,1e-3))*smoothstep(.45,.6,diffuseColor.g/max(top,1e-3))*step(diffuseColor.g,diffuseColor.r));
        diffuseColor.rgb*=.78;
      }`).replace("#include <normal_fragment_maps>",`
      {vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(normal-tx*stoneSlope.x-tz*stoneSlope.y);}`),Pr(i,"ground.paint")},Jt(r,"paint"),r.customProgramCacheKey=()=>"ground:paint"+Er(),r.name="ground.paint";const n=Nc("wear")?n4(a.uFrost,a.stoneGrain,{value:e.cracks}):null;return r.lies={over:n},{paint:r,wear:n,uniforms:a,turf(i,f){const l=a.pal.value.map(v=>[v.x,v.y,v.z]),c=(v,g,x)=>{const m=Math.max(0,Math.min(1,(x-v)/(g-v)));return m*m*(3-2*m)},h=(v,g,x)=>v.map((m,b)=>m+(g[b]-m)*x),u=Math.max(0,Math.min(1,i*1.1-.03)),d=h(l[1],l[0],.62).map((v,g)=>v*[1.04,1,.9][g]),p=h(l[1],h(d,l[0],c(.42,.8,u)),c(.12,.5,u));return f===1?h(l[1],p,.3):f===2?h(h(l[2],l[0],u*.3),l[1].map(v=>v*.8),.16*(1.15-u)):f===3?h(l[3],l[2],.2):p},coverAt(i,f,l,c=!1,h=!1){const{data:u,size:d,bounds:p}=i,v=(p[2]-p[0])/d,g=d*d*4,x=Math.max(0,Math.min(d-1,Math.floor((f-p[0])/v))),b=(Math.max(0,Math.min(d-1,Math.floor((l-p[1])/v)))*d+x)*4,w=b+g,y=w+g;if(u[y+2]<128||u[w+3]>127&&u[y+1]<253)return null;const M=Math.max(0,Math.min(d-1.001,(f-p[0])/v-.5)),S=Math.max(0,Math.min(d-1.001,(l-p[1])/v-.5)),A=Math.floor(M),k=Math.floor(S),z=M-A,T=S-k,R=(k*d+A)*4,C=R+4,P=R+d*4,O=P+4,B=(1-z)*(1-T),L=z*(1-T),E=(1-z)*T,U=z*T,G=H=>u[R+H]*B+u[C+H]*L+u[P+H]*E+u[O+H]*U;let D=0,F=-1;for(let H=0;H<8;H++){const Q=G((H<4?0:g)+H%4);Q>D&&(D=Q,F=H)}let W=[1,6,2,3,0,c?4:0,0,5][F]??0;const{bed:V,trunk:I,edge:Y}=_u(i,f,l);if(V>-.05||Y<.16)W=0;else if(I){const H=[0,.12,.8,.5,.75,.97][I.kind]*I.r;I.d<H?W=0:(W===1||W===6)&&I.d<H+.42&&I.kind!==5&&(W=7)}if(W===1&&Y<.3&&(W=8),h){const H=u[y+3]-e4;return H>=0&&H<t4*o4&&(W===1||W===6||W===8)?16+H+(W===1?0:W===6?48:96):W}return{tint:this.turf(G(g*2)/255,F),class:W,crown:Y>.5?u[y+1]/255:0}},setRegion(i){a.uFrost.value=i?.lat==null?.7:Math.max(.1,Math.min(1,(i.lat+Math.max(0,i.elevation??0)/260-31)/9.5));const f=typeof i=="string"?{[i]:1}:Vc(i);u1.forEach((l,c)=>{const h=a.pal.value[c].setScalar(0);for(const[u,d]of Object.entries(f))h.addScaledVector(new _(...i4(u)[l]),d)})},get(i,f){const l=f4.has(i)||i==="curb",c=`${i}|${l?"":f?.key??"none"}`;return t.has(c)||t.set(c,s(i,l?null:f)),t.get(c)},release(i){for(const[f,l]of t)f.endsWith(`|${i.key}`)&&(l.dispose(),t.delete(f))}}}const x4=.003;function Tp({renderer:e,scene:t,camera:o,world:a,skip:s=()=>[],scale:r=.5,reach:n=700}){const i=new ye,f=new At(4,4,{type:Oa,samples:2}),l=new Q1,c=new Z2,h=new _(0,1,0),u=new _,d=new xe,p=new xe,v=new _,g=new _,x=new be().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let m=null,b=0;No.mirror.value=f.texture;function w(){o.getWorldDirection(v);const y=Math.hypot(v.x,v.z)||1;for(const M of[0,6,14,28,50,85,130,190])for(const S of M?[0,.35,-.35]:[0]){const A=Math.cos(S),k=Math.sin(S),z=(v.x*A-v.z*k)/y,T=(v.x*k+v.z*A)/y,R=a.waterAt?.(o.position.x+z*M,o.position.z+T*M);if(R&&!R.pool&&!(R.ice>.04))return R.y}return null}return{target:f,update(){--b<0&&(b=12,m=w());const y=m!==null&&o.position.y>m+.15&&o.position.y<m+90;if(No.mirrorOn.value=y?1:0,!y)return;e.getDrawingBufferSize(i);const M=Math.max(4,Math.round(i.x*r)),S=Math.max(4,Math.round(i.y*r));(f.width!==M||f.height!==S)&&f.setSize(M,S);const A=o.position;l.copy(o,!1),l.far=n,l.position.set(A.x,2*m-A.y,A.z),o.getWorldDirection(g),g.y=-g.y,l.up.set(0,1,0).applyQuaternion(o.quaternion),l.up.y=-l.up.y,l.up.negate(),l.lookAt(u.copy(l.position).add(g)),l.updateMatrixWorld(),l.updateProjectionMatrix(),No.mirrorMatrix.value.copy(x).multiply(l.projectionMatrix).multiply(l.matrixWorldInverse),No.mirrorY.value=m,c.setFromNormalAndCoplanarPoint(h,u.set(A.x,m,A.z)).applyMatrix4(l.matrixWorldInverse),p.set(c.normal.x,c.normal.y,c.normal.z,c.constant);const k=l.projectionMatrix.elements;d.set((Math.sign(p.x)+k[8])/k[0],(Math.sign(p.y)+k[9])/k[5],-1,(1+k[10])/k[14]),p.multiplyScalar(2/p.dot(d)),k[2]=p.x,k[6]=p.y,k[10]=p.z+1-x4,k[14]=p.w;const z=[],T=P=>{P?.visible&&(P.visible=!1,z.push(P))};for(const P of s())T(P);t.traverse(P=>{P.isMesh&&P.visible&&/^water(\.|$)/.test(P.material.name??"")&&T(P)});const R=e.shadowMap.autoUpdate,C=e.getRenderTarget();e.shadowMap.autoUpdate=!1,No.mirrorOn.value=0,e.setRenderTarget(f),e.clear(),e.render(t,l),e.setRenderTarget(C),e.shadowMap.autoUpdate=R,No.mirrorOn.value=1;for(const P of z)P.visible=!0},dispose(){No.mirrorOn.value=0,f.dispose()}}}function Ie(e){return e&&e.__esModule?e.default:e}class b4 extends we{boundingSphere=new da;constructor(){super(),this.setAttribute("position",new pe(new Float32Array([-1,-1,3,-1,-1,3]),2)),this.setAttribute("uv",new pe(new Float32Array([0,0,2,0,0,2]),2))}computeBoundingSphere(){}}const w4=new b4,y4=new Ls;class Do{constructor(t){this._mesh=new Ue(w4,t),this._mesh.frustumCulled=!1}render(t){t.render(this._mesh,y4)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}dispose(){this._mesh.material.dispose(),this._mesh.geometry.dispose()}}const Ws=6,M4=4,k4={uniforms:{sceneDepth:{value:null},levels:{value:[]},baseSize:{value:new ye}},depthWrite:!1,depthTest:!1,vertexShader:`
    void main() {
        gl_Position = vec4(position, 1.0);
    }`,fragmentShader:`
    #define DEPTH_MIP_LEVELS ${Ws}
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
    }`};class S4{constructor(){this.levels=Array.from({length:Ws},()=>new xe),this.baseSize=new ye,this.target=null,this.quad=new Do(new yt(k4))}resize(t,o){if(t=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(o)),this.target&&this.baseSize.x===t&&this.baseSize.y===o)return;this.baseSize.set(t,o);let a=t,s=o,r=0;for(let f=0;f<Ws;f++)a=Math.max(1,a>>1),s=Math.max(1,s>>1),f===0?this.levels[f].set(0,0,a,s):(this.levels[f].set(r,this.levels[0].w,a,s),r+=a);const n=Math.max(this.levels[0].z,r),i=this.levels[0].w+this.levels[1].w;this.target?.dispose(),this.target=new At(n,i,{type:pa,format:Nr,minFilter:Xe,magFilter:Xe,depthBuffer:!1,generateMipmaps:!1})}update(t,o,a,s){this.resize(a,s);const r=this.quad.material.uniforms;r.sceneDepth.value=o,r.levels.value=this.levels,r.baseSize.value=this.baseSize,t.setRenderTarget(this.target),this.quad.render(t)}dispose(){this.target?.dispose(),this.target=null,this.quad.dispose()}}const A4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},sceneNormal:{value:null},projMat:{value:new be},viewMat:{value:new be},projViewMat:{value:new be},projectionMatrixInv:{value:new be},viewMatrixInv:{value:new be},cameraPos:{value:new _},resolution:{value:new ye},biasAdjustment:{value:new ye},time:{value:0},samples:{value:[]},bluenoise:{value:null},distanceFalloff:{value:1},radius:{value:5},near:{value:.1},far:{value:1e3},ortho:{value:!1},screenSpaceRadius:{value:!1},frame:{value:0},depthMipAtlas:{value:null},depthMipLevels:{value:[]}},depthWrite:!1,depthTest:!1,vertexShader:`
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
uniform vec4 depthMipLevels[${Ws}];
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
            floor(0.5 * log2(max(dot(screenDelta, screenDelta), 1.0))) - ${M4}.0,
            0.0,
            ${Ws}.0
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
}`},z4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},transparencyDWFalse:{value:null},transparencyDWTrue:{value:null},transparencyDWTrueDepth:{value:null},transparencyAware:{value:!1},projMat:{value:new be},viewMat:{value:new be},projectionMatrixInv:{value:new be},resolution:{value:new ye},color:{value:new _(0,0,0)},blueNoise:{value:null},downsampledDepth:{value:null},time:{value:0},intensity:{value:5},renderMode:{value:0},gammaCorrection:{value:!1},ortho:{value:!1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1},radius:{value:0},distanceFalloff:{value:1},fog:{value:!1},fogExp:{value:!1},fogDensity:{value:0},fogNear:{value:1/0},fogFar:{value:1/0},colorMultiply:{value:!0},aoTones:{value:0}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `},T4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},projMat:{value:new be},viewMat:{value:new be},projectionMatrixInv:{value:new be},viewMatrixInv:{value:new be},cameraPos:{value:new _},resolution:{value:new ye},time:{value:0},r:{value:5},blueNoise:{value:null},radius:{value:12},worldRadius:{value:5},index:{value:0},poissonDisk:{value:[]},distanceFalloff:{value:1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `};var w2={};w2=JSON.parse('{"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.43783164,0.390473098,-0.366750836,0.457545847,1.24783957,0.00699784793],"globalFeatureInverseStandardDeviation":[10.7762499,1.88629949,1.64968634,3.29934478,3.21772695,4.03633451],"globalFeatureMean":[0.919787943,-0.511195958,0.0420053862,-0.00501916651,0.605369925,0.619415224],"globalWeights":[-0.498237908,0.00670673652,0.00152060343,0.00128561188,0.00402788538,0.00678816251,-0.0771772712,-0.0279826578,0.0977897272,0.00205942709,-0.0353725255,-0.182206243,0.190576792,-0.0336237699,-0.00070780341,0.0742666349,0.173491925,0.145801112,-0.329374939,-0.0119222291,-0.0662056282,0.0013825919,0.00677041663,0.0263287611,0.0992663652,0.0201859679,0.0383115783,-0.000026359543,-0.00154593715,-0.0176638458,0.0704428256,0.0043666712,0.0124633005,-0.0001957161,0.0172951035,0.0125593673],"headBias":[-0.18811132,0.0948965773,-0.150786236,-0.428572297,-0.00361282472,-0.0960760415],"headWeights":[-0.349779695,-0.677614272,-3.78093934,1.48417652,1.78316295,0.60994488,-0.288706988,0.444337457,-3.04828668,0.999919236,0.297454536,2.67425728,1.08167505,-0.211544037,1.94777036,-2.04720473,-1.61533034,-1.81531906,-0.268871456,-1.20682883,0.586696744,0.227941558,1.23713028,-0.84190625,0.180674821,0.381884187,0.599859357,0.418890119,-0.745973527,0.140275851,0.912337899,-0.469980091,-1.29117024,-0.33387661,-0.44176051,-0.569980681,-0.0321310423,-0.940412164,1.12141001,0.311931401,-0.0938786566,-0.372619629,-0.846192956,1.06840897,0.411292642,-0.28959462,0.549422562,0.665704966,-1.43473649,-0.926213086,-3.85320234,2.13647246,4.16946936,2.28430319,0.588012576,0.62458235,0.94133085,-0.169601411,0.492336214,-0.474020123,1.69022059,-0.638055801,-1.68348992,-1.15128028,-2.47793055,-1.34734607,0.529119134,-1.73358035,0.523224115,-0.403759301,3.13058639,0.303418279,-0.56067276,-1.78167748,-2.9246037,1.78488731,2.90296459,0.368824869,0.331644475,0.83219707,-0.573884368,-0.00551610626,-0.354529232,1.12002647,0.302889019,0.321854949,-2.37430382,-0.667644799,-1.48869014,-0.385823399,0.0377837978,-1.04985082,1.54539227,0.000523873721,2.00845528,-0.349108458,-0.870733619,-0.272413194,-1.36521316,1.2990303,1.95638001,-0.188038722,2.37597728,-0.85083878,4.10536909,-2.24729896,-2.61444163,-2.2991221,0.985709906,-0.822150469,1.76610732,0.471102774,-0.672168076,2.13004088,-2.19398046,1.77379632,-2.80547023,0.770871639,0.179960966,0.744262457,-0.174077839,-2.23472333,-0.768576086,1.2851423,0.0923231766,3.01212621,-3.76283717,0.036338076,-1.36663747,1.42400813,-0.524636805,1.24904919,3.52172256,0.470047891,4.02753925,-2.8899672,-0.43113178,-1.76285839,1.62054408,0.93694371,-0.310192972,-0.37270534,-0.217828333,-1.79468119],"headWidth":6,"keyProjectionWeights":[-3.33902812,-0.536267698,2.01714158,1.52569818,0.234675318,-0.0199190751,-0.522996366,0.777009666,-2.96427703,-1.68269777,-1.74668443,-1.21742725,-0.149665803,-0.253768742,-0.130375057,-2.44589424,2.78267646,0.564957738,-0.106041111,1.34391129,2.39121079,-1.09815037,-0.0162310768,-0.94102025,0.592346966,-0.877611339,0.822100461,-0.396209598,1.37087905,0.662701786,-0.33238855,1.07927334,1.17617404,2.15566349,0.447210789,-1.01478684],"name":"frame-invariant-w6-10m","outputBias":-0.000645435241,"outputWeights":[-0.372818261,-0.117125496,-0.0229131225,0.205260545,0.0575807579,0.0352538787],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.975692391,-0.855476856,-2.6112597,-1.33616245,0.3828471,3.75650811,-3.08311939,-0.183637097,0.799926639,5.05472469,-0.380684286,1.42757761,-0.550761044,-0.420882851,-2.77289224,0.530017316,0.332260936,6.08533239,-0.96134764,-0.0830586925,-3.43319321,1.98897922,0.527699769,10.3556395,3.0345726,-3.55960488,-1.13525546,-3.76720428,1.21770573,12.4426403,-2.60355425,-2.64093018,0.656545401,4.99599934,1.86864853,-6.22469091,-1.83889711,-0.437748134,0.187218606,4.74110746,2.51226878,8.91660213,-3.11046505,-0.588799357,-0.207253695,2.83699632,0.271253496,18.6212864,1.72839391,-1.38337183,1.96843684,-2.33901262,2.90269828,-1.4839524,-1.8591361,2.04251933,1.77161074,5.4193306,-1.36599183,-3.14757466,-0.182765603,1.29674315,-1.05521429,2.25401402,-0.206811205,-0.963144422,5.71507502,-5.14344263,-0.273849398,-4.3076787,6.69000673,3.99203897,0.315123528,-1.32465971,-3.10114861,-0.0378758125,1.19637573,4.44451952,-3.18032098,1.86546385,-2.12358069,4.2800293,-0.502741039,2.31843925,-6.06618166,2.66684651,4.63418913,9.45241642,-1.13186729,-1.45928359,4.54390574,-3.34962153,4.75198603,-6.77375507,2.47302985,12.7788935,3.34261918,-0.862356305,-1.74229538,-4.1722517,1.20036793,11.4210844,-0.552534938,0.389627963,3.99119306,2.24200583,-0.331534415,-5.28202963,0.189935967,0.173227698,2.12633395,0.24529539,-0.0643746853,3.959975,2.03217721,-1.84745824,0.705346525,-1.83792317,0.959801376,-2.78693771,1.99272621,-1.12983501,1.57759488,-5.68606377,0.390426129,1.56775129,-4.77044725,1.86877048,-1.27339029,8.22656536,-2.00721741,4.65022182,-0.240057006,-1.57647789,0.402640164,1.49630237,1.89653265,-2.45852304,1.37989998,-3.74320769,2.44625449,-2.83335567,6.08127356,-1.23896909],"summaryQueries":[0.105387516,0.454028875,-0.430081159,-0.00702179037,0.264354616,-0.228132203,-0.205108106,-0.776229739,-0.466881812,-0.23857826,0.0964843929,-0.13933751,-0.360518366,-0.146551028,0.245282218,0.021966394,0.156582892,-0.213874325,-0.596480668,-0.122390099,0.559692681,-0.455402851,-0.391503394,0.411942124],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.804488063,0.790003598,2.48642254,10.2363062,0.122284018],"tapFeatureMean":[0.467297286,0.156966567,0.804100096,0.919606507,1.74726188],"tapFeatureVersion":5,"tapInputBias":[0.0971546993,-0.196101248,-0.284570098,-0.523338139,0.00586045114,0.0224223025],"tapInputWeights":[0.00661610765,-0.472614795,-0.0546437837,-0.533988655,-1.52223134,-3.41688681,10.5672903,-0.0541227944,0.0142248608,-3.16285706,-0.262887836,-0.757909834,0.036780443,-0.0345010608,-2.91157413,-0.578761101,0.264023542,0.585413754,-0.157820433,-1.02857625,0.0244998131,0.0972569212,0.384179115,0.0317516029,-1.87528634,-2.34754252,11.6873474,-0.0754929557,-0.0365382731,-3.03491616],"tokenWidth":6,"valueProjectionWeights":[1.72991586,0.549711049,-3.3594563,-2.85523748,0.253419191,-1.82095242,1.27579415,0.107942834,-2.52012038,-1.24624097,-0.0739918947,1.59550142,0.0109700505,-0.268934995,0.866448998,0.158989862,0.0336840302,1.64906037,0.925075948,0.61349386,-3.0673039,-2.29413342,0.776243091,-0.186843738,0.648555934,-0.561347127,0.0298922714,-0.641319573,0.356067508,1.07836664,-0.447507739,-0.293157369,0.91070205,0.472602487,-1.01833785,0.504232585],"viewFeatures":true}');var y2={};y2=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.23487520217895508,0.48950883746147156,-0.30546849966049194,0.3173615634441376,0.40140286087989807,0.13670527935028076],"globalFeatureInverseStandardDeviation":[10.773446083068848,1.9641679525375366,1.6521402597427368,3.2980902194976807,3.2336764335632324,4.083446502685547,2.738823413848877],"globalFeatureMean":[0.9217362403869629,-0.4923144578933716,0.025043003261089325,-0.005237828008830547,0.6033159494400024,0.6232529282569885,2.4497241973876953],"globalWeights":[0.0254850871860981,-0.005317260976880789,-0.007180850952863693,-0.011134599335491657,0.16255147755146027,0.09508438408374786,-0.03838718682527542,-0.3525480031967163,-0.0013057778123766184,-0.16403229534626007,-0.0007288795313797891,0.037009816616773605,-0.009373570792376995,-0.01332339271903038,0.014168626628816128,-0.017612656578421593,-0.03153218328952789,-0.06766011565923691,0.0719003677368164,0.15814851224422455,0.0037323313299566507,-0.07866669446229935,0.06905446946620941,0.19048629701137543,0.02467098832130432,0.16497652232646942,-0.14165738224983215,0.09195740520954132,-0.35943859815597534,0.008146993815898895,0.0015961445169523358,0.0015487642958760262,0.01159310806542635,0.06655143946409225,0.005057391710579395,0.018260549753904343,0.033460550010204315,0.02979891747236252,0.0037130878772586584,0.04297925531864166,0.17526447772979736,0.009302761405706406],"headBias":[-0.49185827374458313,0.01934732310473919,0.0871024876832962,-0.21218806505203247,-0.602699875831604,-0.12136935442686081],"headWeights":[1.1111266613006592,-0.22586572170257568,0.7198730707168579,-1.0440499782562256,0.6581113338470459,-0.5818682909011841,-0.6787620186805725,-0.23400487005710602,1.6469072103500366,0.49851536750793457,-0.30568569898605347,-0.9663941264152527,0.5640100836753845,0.6568309664726257,-1.4944493770599365,-0.6121277809143066,0.026223815977573395,1.0962004661560059,-0.2954123020172119,-0.7416629195213318,-1.0015654563903809,0.1011672243475914,-0.2750880718231201,0.18900208175182343,1.8824331760406494,-0.26637592911720276,1.5055253505706787,-1.4948325157165527,0.7318506240844727,0.6958283185958862,-2.680665969848633,0.649141788482666,-0.4300307631492615,2.736664295196533,-2.1459434032440186,-0.18622294068336487,-0.15705765783786774,0.1756553202867508,-0.8836584687232971,-1.3167157173156738,0.48064854741096497,0.24636563658714294,0.8171942830085754,-0.96866375207901,-0.12311527878046036,0.08907859772443771,1.195731520652771,-0.6010469794273376,-0.31442177295684814,0.06256319582462311,-1.1403552293777466,1.0083950757980347,-0.576816201210022,-0.25378674268722534,0.6654301285743713,0.16491831839084625,-0.6477665305137634,-0.08394690603017807,-1.187951922416687,2.8633618354797363,-1.0537290573120117,-0.6821820735931396,-0.27677592635154724,-0.4933861494064331,0.21415925025939941,-0.6251292824745178,1.0035784244537354,0.8126304745674133,1.3597149848937988,-0.7649092674255371,1.516508936882019,-1.4109125137329102,-0.7758139967918396,-0.0921848714351654,-0.44705119729042053,0.5487695932388306,-0.3681693375110626,-0.3481566309928894,-3.7185323238372803,1.2142832279205322,-0.9279266595840454,2.0219886302948,0.7140060663223267,2.4866034984588623,2.372790575027466,-0.6958968639373779,0.3724961578845978,-0.9226368069648743,-1.1621181964874268,-1.0456132888793945,-0.3726767897605896,-0.6010353565216064,-0.5882084369659424,0.04617524892091751,-1.1128591299057007,-0.7252252697944641,0.13949793577194214,0.21132798492908478,-0.0711992084980011,-0.9696488380432129,0.810234785079956,-0.2613503932952881,-1.744551420211792,-1.3586777448654175,0.23254269361495972,2.1415467262268066,-1.0351390838623047,1.022532343864441,1.313363790512085,0.4526016414165497,-0.748141348361969,-1.034693956375122,0.25396692752838135,-0.07268429547548294,0.5651341676712036,0.349802166223526,0.82906174659729,-0.6540957689285278,1.0928452014923096,-0.6196309924125671,-2.2302732467651367,0.3302135467529297,-2.3436026573181152,2.132598876953125,-0.9235839247703552,-0.6759827136993408,2.1004369258880615,-1.3787437677383423,1.6141383647918701,-3.3350090980529785,3.1086294651031494,0.2884121239185333,0.6482406854629517,-0.13405828177928925,0.6876323819160461,1.7825440168380737,-0.6432068943977356,-0.7366701364517212,0.15928620100021362,1.4169843196868896,0.14321061968803406,-0.9000707268714905,-1.8254214525222778,0.9403988122940063],"headWidth":6,"keyProjectionWeights":[1.968758225440979,0.06029555946588516,1.6496589183807373,0.1969003528356552,0.5812652707099915,-0.49263983964920044,-1.4162286520004272,0.6467267870903015,0.9389017820358276,-0.5666568279266357,0.09210626035928726,0.0154453469440341,1.9790271520614624,-0.6524197459220886,0.3852829337120056,-1.0139862298965454,1.4543485641479492,-1.4742259979248047,0.8402373790740967,-1.6299901008605957,0.5867784023284912,0.180627703666687,0.055871233344078064,-0.4523128867149353,-0.5280774235725403,1.2441636323928833,-1.3873804807662964,0.446940541267395,-1.6125956773757935,0.6829583644866943,-0.19958287477493286,0.5077139139175415,1.8004628419876099,-1.0888164043426514,-2.082960844039917,1.764892339706421],"name":"low-end-ao4-8-taps2-8-w6-10m","outputBias":-0.00394976744428277,"outputWeights":[0.09832457453012466,-0.1482764333486557,-0.08873635530471802,-0.403469443321228,-0.07190576940774918,0.09040576219558716],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.7426049709320068,-0.5719303488731384,-3.193450927734375,-0.9577654600143433,0.40415704250335693,-6.56830358505249,-1.1922619342803955,2.4809250831604004,1.2940878868103027,3.264608383178711,-3.5458452701568604,1.3190993070602417,0.7067117691040039,0.32265281677246094,3.1459200382232666,-2.2284884452819824,1.82660710811615,-2.1711184978485107,-2.0983083248138428,-1.545684814453125,-0.24569042026996613,0.03336392343044281,-0.7557753324508667,-4.336874008178711,0.7772427201271057,1.1340705156326294,0.39808061718940735,-0.6557901501655579,-0.717821478843689,0.36376991868019104,-4.532812595367432,2.2300631999969482,-2.299959421157837,-0.1159333810210228,-1.139514684677124,2.038274049758911,-2.1567769050598145,-1.2255606651306152,-2.2613525390625,-0.06955213844776154,0.686713695526123,-2.4105632305145264,1.5480830669403076,0.08907312154769897,2.8444554805755615,0.7416970729827881,-0.2882023751735687,-0.07773427665233612,1.5392664670944214,1.045050024986267,1.26668119430542,-0.4849325120449066,0.35273799300193787,-0.03617783635854721,-0.13010932505130768,-1.1637448072433472,0.429253488779068,0.06385817378759384,0.2689800560474396,-1.339846134185791,-0.4639604985713959,1.805208683013916,0.8485044836997986,0.4042709171772003,-2.134558916091919,0.14060381054878235,0.7928856015205383,-0.014814537018537521,-0.7591497898101807,-0.09340336173772812,0.33959105610847473,0.3742930293083191,-1.9727059602737427,-0.8598183393478394,-1.752785086631775,0.2700415551662445,1.018426537513733,-2.5465080738067627,0.39994364976882935,-0.2866238057613373,1.853872537612915,-0.18617753684520721,0.3271365165710449,-0.4264972507953644,0.15499892830848694,0.7698414325714111,-2.9017550945281982,-0.3716241717338562,-0.46667245030403137,0.051073987036943436,0.25917312502861023,-0.4696865975856781,-1.3365131616592407,0.13455919921398163,0.09333230555057526,-0.7994267344474792,-1.4478063583374023,1.7429078817367554,0.47980016469955444,0.34636157751083374,-1.822554588317871,-1.5870182514190674,-0.9792371988296509,-0.2771056294441223,-3.4887828826904297,0.16184262931346893,0.11151053011417389,0.016441740095615387,0.4298795163631439,-0.012944431975483894,-2.3875114917755127,0.1880328208208084,-0.6474562883377075,-2.384657621383667,0.10586823523044586,0.09706966578960419,2.174907922744751,0.2628093659877777,-0.39121437072753906,0.8147315382957458,-0.21277876198291779,-0.3848346173763275,2.1808743476867676,-0.6166099309921265,1.595718502998352,0.0595792680978775,-0.6556687951087952,-1.1998558044433594,-1.393308401107788,0.17007943987846375,0.4996064305305481,0.14873987436294556,0.3305904269218445,0.3763549327850342,2.4247405529022217,-0.1099848523736,-0.4249989688396454,-1.2989078760147095,-0.6244494318962097,-0.6966514587402344,-3.378746509552002,-0.09526723623275757,0.9617002606391907,0.18756191432476044],"summaryQueries":[-1.3059139251708984,0.4513107240200043,-2.322615385055542,-0.4083015024662018,0.5291218757629395,-0.4556257128715515,-1.1942349672317505,0.32890892028808594,-0.21246710419654846,0.02615520730614662,0.20038092136383057,-0.6428561210632324,-0.34424054622650146,-0.26338937878608704,-0.0962071642279625,-0.018075427040457726,1.3589818477630615,-0.06518024206161499,-0.22449712455272675,0.1584227979183197,-0.4284190237522125,-0.6464412808418274,-0.17804966866970062,-0.6673154830932617],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.8376936316490173,0.8167747855186462,2.484034538269043,10.07677173614502,0.11785588413476944],"tapFeatureMean":[0.46911320090293884,0.15568889677524567,0.8032788038253784,0.9206308126449585,1.809395432472229],"tapFeatureVersion":5,"tapInputBias":[0.5654292702674866,0.7262413501739502,-1.026995301246643,-0.14545153081417084,0.08620049804449081,-0.32537832856178284],"tapInputWeights":[0.017292853444814682,0.769314169883728,-0.2591651678085327,-0.15575125813484192,0.7818280458450317,-0.8210893869400024,0.4458440840244293,-0.06454126536846161,0.030049528926610947,-0.8847028017044067,-0.10588371008634567,-7.126821517944336,0.036367520689964294,0.034571573138237,-1.8666346073150635,-2.680792808532715,2.527808666229248,0.06735005229711533,-0.004615016747266054,1.3495070934295654,-0.0020523848943412304,-2.1540005207061768,-0.04858970269560814,-0.7296149730682373,-1.3557016849517822,-1.03042733669281,-0.8479847311973572,-0.07003267109394073,-0.9329867959022522,-2.451733350753784],"tokenWidth":6,"valueProjectionWeights":[0.8635621070861816,-0.3634067177772522,1.4282466173171997,-0.16784507036209106,0.8722880482673645,-0.7474117279052734,-1.572554349899292,0.011807848699390888,0.14296934008598328,0.8244637250900269,-0.1024855449795723,0.3010793924331665,0.21295760571956635,-0.36780381202697754,1.778749942779541,0.27103766798973083,-0.1235288754105568,0.37399497628211975,1.1257693767547607,-0.9169410467147827,3.380439043045044,0.12439541518688202,-0.1989397555589676,-0.15462400019168854,1.5927190780639648,0.41355714201927185,-0.569654643535614,0.8420050144195557,-0.8163355588912964,0.333870530128479,1.0588184595108032,-1.1987265348434448,0.4775378108024597,-0.05230499058961868,1.1195310354232788,-0.7227171063423157],"viewFeatures":true}');var M2={};M2=JSON.parse('{"aoCountFeature":false,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.3415367603302002,0.4082188010215759,-0.16684558987617493,-0.09623096138238907,0.40162110328674316,0.6870759725570679],"globalFeatureInverseStandardDeviation":[14.32778263092041,1.884121298789978,1.652080774307251,3.365184783935547,3.1075286865234375,4.699100494384766],"globalFeatureMean":[0.9555400013923645,-0.5114423036575317,0.04568067193031311,0.001569038606248796,0.5547776818275452,0.6745914220809937],"globalWeights":[-0.22830034792423248,-0.051094744354486465,-0.344512015581131,0.007089327555149794,-0.043348051607608795,-0.09276396036148071,-0.05486375093460083,0.18106424808502197,0.1694583147764206,-0.023197153583168983,0.09547806531190872,0.05922706425189972,-0.15566955506801605,0.0845736637711525,0.11941134184598923,-0.01296475250273943,-0.09078185260295868,-0.4673057794570923,-0.07078322023153305,0.03164277970790863,0.02300436422228813,0.007936311885714531,0.031124748289585114,0.6225715279579163,0.1750756949186325,0.10866374522447586,0.08524356782436371,0.00658439751714468,-0.0668456107378006,-0.13015305995941162,0.3342185914516449,0.1907544583082199,0.20439626276493073,-0.018428325653076172,0.18159537017345428,0.22900885343551636],"halfResolution":true,"headBias":[-0.11416810005903244,0.07964055985212326,-0.06806863099336624,0.0038501343224197626,0.040354009717702866,0.06674038618803024],"headWeights":[-0.4640994369983673,0.018926702439785004,-0.13533449172973633,-0.22938643395900726,0.009525771252810955,-0.3001689016819,0.02202548086643219,0.2453767955303192,0.2933403551578522,0.24952922761440277,-0.7516289949417114,-0.01392917800694704,0.9657450914382935,1.0238590240478516,-0.36432692408561707,-0.06545613706111908,-0.16991490125656128,-0.4894498586654663,-0.3495199680328369,-0.6644460558891296,0.053451452404260635,-0.14739912748336792,0.14740459620952606,1.1581701040267944,-0.9495205879211426,0.30856919288635254,-0.8731852769851685,-0.5671781897544861,0.13287201523780823,-0.2512269616127014,1.2776426076889038,-0.07583127170801163,0.8658038973808289,0.6850570440292358,-0.47873616218566895,0.5940101146697998,-0.3332737684249878,0.5447549819946289,-0.559345543384552,-0.4433456063270569,-0.08191245049238205,-0.4857386350631714,0.235487699508667,-0.7909494042396545,0.661185622215271,-0.09463835507631302,0.4860266149044037,0.06314943730831146,-0.9830819964408875,0.06097106263041496,-0.3883771300315857,-1.0524128675460815,-0.0041238171979784966,-0.5205481052398682,-0.12415190041065216,0.1452372521162033,0.023789944127202034,1.2265452146530151,-0.43104827404022217,-0.2516288161277771,0.15755632519721985,0.11786606907844543,0.20667603611946106,-1.383582353591919,-0.1548992246389389,-0.26000967621803284,0.9690282940864563,-0.5563746094703674,0.43293341994285583,0.9071518778800964,0.69586580991745,0.49070027470588684,0.7428987622261047,-0.08652815222740173,0.7734517455101013,0.4622238278388977,-0.40358197689056396,-0.156002014875412,-0.7825685739517212,-0.23884020745754242,-0.5168832540512085,-0.5263991355895996,0.47761040925979614,0.6888848543167114,1.8525972366333008,0.40238267183303833,-0.10582409799098969,-1.480552315711975,1.047361135482788,-0.19110719859600067,-1.2935211658477783,0.14398373663425446,-0.24178177118301392,0.9450215101242065,-1.0469677448272705,-0.36496612429618835,0.15291893482208252,-0.23055820167064667,0.32076141238212585,-0.0033461370039731264,0.08584912866353989,-0.028479479253292084,-0.7471737265586853,-0.05064994469285011,0.3379823863506317,-0.25828948616981506,-0.6537284851074219,-0.694736123085022,0.4832485318183899,0.840389609336853,-0.45775526762008667,0.10633621364831924,-0.06729532778263092,-0.48524561524391174,0.08653950691223145,-0.44572219252586365,-0.10908707976341248,-0.03414439037442207,0.4199244976043701,1.0342738628387451,0.7314791679382324,-0.13269861042499542,0.4169081747531891,0.5329394340515137,0.0542592778801918,0.1498338282108307,-1.1465983390808105,0.09329517930746078,-0.9296138286590576,-1.5018470287322998,0.35964053869247437,-0.13306088745594025,0.21683169901371002,0.001978742890059948,-0.003005517413839698,0.08595708012580872,0.10927268117666245,0.14567796885967255,0.4596860706806183,-0.017128631472587585,0.4522404074668884,0.40431687235832214,-0.2267376035451889,-0.15480786561965942],"headWidth":6,"keyProjectionWeights":[1.0743968486785889,-0.31522753834724426,-0.13789422810077667,-0.6588653326034546,-0.07561295479536057,-0.9335454702377319,-0.01487213745713234,-1.3802809715270996,0.8195410370826721,1.102952241897583,-0.8498378396034241,0.706190288066864,-1.966288447380066,1.1210136413574219,-0.5516120791435242,-1.0897433757781982,1.0223802328109741,-1.3140889406204224,0.20167534053325653,0.9976780414581299,0.4491519331932068,-0.40820834040641785,0.8151915669441223,-0.7031775116920471,-0.23721280694007874,0.008917578496038914,-1.076572060585022,0.03306635841727257,-0.2085762768983841,-0.43795111775398254,0.09096845239400864,0.8193746209144592,0.09645097702741623,-0.5284878015518188,-0.6070249676704407,0.952181339263916],"name":"halfres-r24-w6-10m","outputBias":-0.001141887973062694,"outputWeights":[-0.08033348619937897,-0.11312445253133774,0.05444560572504997,0.05276890844106674,-0.06606808304786682,0.07891061902046204],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.8364990949630737,-3.0233566761016846,-0.3442854583263397,-1.083615779876709,1.6908210515975952,-0.9886903166770935,1.1950870752334595,0.6742460131645203,-0.6858260035514832,1.6143404245376587,3.0980851650238037,4.898868560791016,0.5032519102096558,-2.0328736305236816,0.0007768122013658285,-0.1973840743303299,2.993817090988159,-0.18793244659900665,-0.6154602766036987,-1.5944818258285522,0.3907843828201294,2.5655364990234375,-1.063948631286621,1.5036771297454834,-1.1844741106033325,-1.8838146924972534,0.6615119576454163,0.5850620269775391,-3.0083751678466797,0.9452061057090759,1.6498812437057495,-0.04793442785739899,-0.6147639155387878,-4.572556018829346,5.464226722717285,1.0062377452850342,0.6215742826461792,-0.7856212854385376,0.41761279106140137,0.1742991805076599,-1.1416757106781006,0.5232507586479187,1.8533458709716797,-0.46134254336357117,-0.436107337474823,0.508152186870575,2.248513698577881,1.1985458135604858,0.44868004322052,-0.4089008867740631,0.447164386510849,0.03767639771103859,0.8541422486305237,0.5278031826019287,0.561639130115509,-1.3058439493179321,0.24192160367965698,0.24033910036087036,0.5725159645080566,1.3959643840789795,-1.3122018575668335,0.684934675693512,0.3693007230758667,-0.02337006852030754,-0.002009764313697815,0.2245292216539383,1.8006508350372314,-0.9181729555130005,0.7256668210029602,-0.5521589517593384,-0.770067572593689,0.5162780284881592,-0.0628119558095932,-0.3567149341106415,0.4567009210586548,-0.09375373274087906,-1.1909592151641846,0.2829681932926178,0.3646962642669678,-0.35244184732437134,-0.7048134803771973,0.274361789226532,1.7396624088287354,0.9223706126213074,-0.07499420642852783,-0.06437613070011139,0.07612618058919907,-0.35587361454963684,-0.9122102856636047,0.38134026527404785,0.00507856672629714,-0.47192129492759705,-0.17764882743358612,-0.5668477416038513,1.3999978303909302,0.4975797235965729,-0.2864972651004791,0.28085026144981384,0.1488514244556427,-0.5350532531738281,-0.4610328674316406,0.3033447265625,1.2363266944885254,-0.5562520027160645,-0.666741132736206,-0.12524576485157013,0.530405580997467,0.3076270520687103,-0.25928106904029846,0.20386068522930145,0.11411076039075851,0.356564998626709,-1.474789023399353,-0.0022542462684214115,0.769967794418335,-0.21853111684322357,-0.16907602548599243,1.2655582427978516,2.348046064376831,0.9514631628990173,-0.002333088079467416,0.2552780508995056,0.07524729520082474,0.3060106039047241,-1.007356882095337,0.39073076844215393,-0.3431692123413086,-0.7208309769630432,-0.07652191072702408,0.8514524698257446,1.5842790603637695,0.7932853102684021,-0.49217814207077026,0.11068519949913025,0.4871797263622284,0.05158176273107529,1.0105245113372803,0.7907965779304504,-0.16744866967201233,0.20696884393692017,-1.7004191875457764,0.5724795460700989,-0.28956687450408936,-0.38299575448036194],"summaryQueries":[-0.6831215620040894,0.6311867833137512,-0.8240194320678711,-0.21020881831645966,0.37452322244644165,0.7811359763145447,-0.8128119111061096,-0.037001919001340866,0.6393308043479919,-0.30988550186157227,-0.293872594833374,-0.6090259552001953,-0.42756932973861694,0.12270799279212952,0.09413067996501923,0.13644303381443024,0.6673937439918518,-0.06420466303825378,-0.04550953954458237,0.7849200963973999,0.11615078151226044,-0.8335475325584412,-0.18970483541488647,-0.8479589223861694],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.129726529121399,1.0906636714935303,3.25871205329895,13.365403175354004,0.169048473238945],"tapFeatureMean":[0.393989235162735,0.02706373855471611,0.8846182823181152,0.9539855718612671,0.9779379367828369],"tapFeatureVersion":5,"tapInputBias":[-0.05968135967850685,0.40128645300865173,0.3676106631755829,0.43632081151008606,0.2667112648487091,-0.28360697627067566],"tapInputWeights":[0.1367875188589096,-0.11661709100008011,-0.3707384467124939,-0.08733858168125153,1.951775312423706,-2.295248031616211,3.7642486095428467,-0.14622488617897034,0.2124585211277008,-1.09938383102417,0.27411553263664246,-0.9121370315551758,0.2122669517993927,0.15696923434734344,-4.478344917297363,-3.043544054031372,1.72374427318573,-0.17449459433555603,0.22755563259124756,-1.3451639413833618,0.16430269181728363,-0.37391841411590576,-0.014916449785232544,-0.625052809715271,-1.0245423316955566,-0.9597188234329224,1.5213099718093872,0.1632615476846695,-0.42775213718414307,-0.5722843408584595],"tokenWidth":6,"valueProjectionWeights":[-0.5791106224060059,-0.5383517742156982,-0.42644476890563965,0.8547752499580383,0.13658058643341064,-0.6452930569648743,-0.34030798077583313,0.16021066904067993,-1.0805267095565796,0.5308062434196472,0.2891160547733307,-0.295070081949234,-0.30386441946029663,0.5528252124786377,0.3455732464790344,-0.6142981648445129,-0.011208402924239635,-0.3313365876674652,1.2750017642974854,-0.15464529395103455,0.45798465609550476,0.015851326286792755,-1.2394341230392456,1.51675283908844,0.7760326862335205,-1.568787693977356,0.698053240776062,0.8221307992935181,-0.3420703709125519,0.5127549171447754,-0.6207800507545471,0.027017507702112198,0.4534338414669037,-0.22769692540168762,-0.43250134587287903,0.6465526223182678],"viewFeatures":true}');var k2={};k2=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.3198130428791046,0.4621964693069458,0.11979507654905319,-0.3362836241722107,-0.03246693313121796,0.36117494106292725],"globalFeatureInverseStandardDeviation":[13.75318431854248,1.9015464782714844,1.5972281694412231,3.3482253551483154,3.1128716468811035,4.714102745056152,2.82527494430542],"globalFeatureMean":[0.9555054903030396,-0.5014526844024658,0.02391631156206131,0.002844449831172824,0.5547052025794983,0.6744586825370789,2.4688093662261963],"globalWeights":[-0.011659174226224422,0.03575826436281204,0.0659068375825882,-0.005945529788732529,0.09485199302434921,0.7067717909812927,-0.013656503520905972,0.10924661159515381,-0.0021182671189308167,0.0011400303337723017,-0.0005970761412754655,-0.014494558796286583,-0.05558965355157852,-0.009519142098724842,0.13093283772468567,-0.0008799858624115586,-0.06892896443605423,0.006082552019506693,-0.021069327369332314,-0.008815400302410126,-0.031907256692647934,1.0449752807617188,-0.06077992171049118,0.018840966746211052,-0.0030590512324124575,-0.02545272558927536,-0.06604462116956711,-0.01738095097243786,-0.3082149922847748,-0.12470187246799469,-0.3938072621822357,-0.006867499090731144,-0.0894615650177002,-0.1576204150915146,-0.06304008513689041,-0.02727997489273548,-0.09531105309724808,0.16344937682151794,-0.0011814470635727048,-0.11285676062107086,-0.20248013734817505,0.007925343699753284],"halfResolution":true,"headBias":[-0.005491150077432394,0.09067370742559433,0.38472336530685425,0.3219999670982361,-0.3463800251483917,0.1648607850074768],"headWeights":[0.12697002291679382,1.486151933670044,-0.6321180462837219,1.0358647108078003,0.19681382179260254,1.0987634658813477,-2.400468349456787,2.185788869857788,0.3948235809803009,-0.07627931237220764,1.1911675930023193,2.200221300125122,0.6626771092414856,-0.37286797165870667,-1.6102510690689087,0.040450505912303925,-0.7545972466468811,-2.2289867401123047,1.1527806520462036,-0.26928940415382385,0.6136049032211304,-1.1754579544067383,-0.4376399517059326,-0.5459316372871399,0.0010903991060331464,0.6588382124900818,-0.34718120098114014,-0.37239518761634827,0.024124285206198692,0.6609070301055908,-0.710561990737915,0.21747325360774994,0.6900713443756104,0.4795707166194916,0.3859097361564636,0.06570284813642502,0.3022500276565552,0.011044642888009548,-0.07519306242465973,-0.217575803399086,-0.7890531420707703,-0.7999507188796997,0.5893385410308838,-0.840714693069458,-0.12399818748235703,0.07027088850736618,0.12362434715032578,0.1724563091993332,-0.16638433933258057,0.479497492313385,-0.1266680806875229,0.07807710021734238,0.19778770208358765,0.9826390147209167,0.0045632487162947655,-0.9945358037948608,0.4166831076145172,-0.6617562174797058,0.435362845659256,-0.4251214265823364,0.042026881128549576,1.0004266500473022,-0.42482319474220276,0.10521756112575531,-0.6241959929466248,-0.08027149736881256,-0.029701415449380875,-0.001538985874503851,-0.032443657517433167,0.20462368428707123,0.01400839164853096,-0.07756165415048599,-0.35733434557914734,-0.07182656973600388,-0.03510478883981705,-0.03367917984724045,-0.6418298482894897,-0.16706225275993347,0.009849101305007935,0.7374500632286072,-1.7371770143508911,-0.9573900103569031,-1.595025897026062,-0.32510197162628174,0.21796202659606934,-0.061913639307022095,-0.04327717050909996,0.4143458902835846,1.2904736995697021,0.38356146216392517,-0.568250834941864,0.1093679741024971,0.6875637173652649,-0.020610814914107323,0.5238576531410217,0.7289501428604126,-0.09038779139518738,0.7243658900260925,-0.5790347456932068,-0.05818081647157669,-0.21121671795845032,0.2240002304315567,-0.5271614193916321,-0.6503554582595825,0.13784991204738617,0.083452507853508,0.20016145706176758,0.17993955314159393,0.08826418966054916,0.4003436863422394,-0.104472815990448,-0.17553770542144775,-0.38760995864868164,0.03262068331241608,0.8973648548126221,-0.4956895112991333,0.23113630712032318,0.2059357762336731,0.16896586120128632,-0.4677483141422272,0.21322685480117798,-0.19283628463745117,0.4886004626750946,0.2877121567726135,0.229716956615448,-0.4374759793281555,0.43165263533592224,-0.14368227124214172,-0.8074246048927307,0.03832073509693146,0.8028852343559265,-0.4065983295440674,-0.9018722772598267,0.5889996290206909,1.1141420602798462,-0.8406279683113098,-0.581637442111969,1.268032431602478,0.21262231469154358,-0.0448884479701519,-0.5887182354927063,0.20177946984767914,-0.4357456862926483,-0.7045614123344421],"headWidth":6,"keyProjectionWeights":[0.3196025788784027,0.41115787625312805,0.5520728826522827,1.5160213708877563,-0.1650206744670868,-0.6802523136138916,-0.6249227523803711,-0.8044249415397644,0.8723970651626587,-0.1537444293498993,0.978257954120636,0.5356707572937012,0.38293805718421936,-0.7429642081260681,-0.14657729864120483,-0.8046625256538391,0.5713147521018982,-1.272758960723877,-0.8102282881736755,0.2579136788845062,1.8006619215011597,-3.361179828643799,-0.12005804479122162,-0.5009894967079163,-1.1810256242752075,-0.3583584427833557,-0.0739733874797821,0.15955999493598938,0.40309274196624756,-0.37445375323295593,0.3187107741832733,0.6644556522369385,-0.07355386018753052,-1.1062809228897095,0.08947483450174332,0.08639319241046906],"name":"halfres-lowend-ao4-8-taps2-8-r24-w6-10m","outputBias":-0.008064254187047482,"outputWeights":[0.05921441689133644,-0.11912118643522263,0.12144560366868973,0.07663485407829285,-0.15401549637317657,0.08530080318450928],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.9439855813980103,0.2634672522544861,-2.798868179321289,1.28986394405365,0.015298767015337944,-1.0957112312316895,0.22253455221652985,-0.9855132102966309,-0.11677511036396027,-0.7050121426582336,-0.5463969111442566,0.36258527636528015,0.404987096786499,0.8095003366470337,-0.3161497712135315,1.5516482591629028,0.3189839720726013,-0.519627571105957,-0.43169212341308594,-2.062901020050049,2.0220491886138916,-2.6193349361419678,-0.5738628506660461,-0.007839156314730644,0.20730368793010712,0.3266517221927643,1.0123913288116455,1.2757887840270996,0.7285013794898987,-1.5216072797775269,-0.18242749571800232,-0.1601787954568863,-0.3352344334125519,1.1276977062225342,0.22801077365875244,-0.19539566338062286,-0.14803293347358704,-2.357962131500244,-2.9891157150268555,0.5116599202156067,-0.505539059638977,-0.28880056738853455,0.14494404196739197,-0.9457935690879822,-2.6363792419433594,-0.03499924764037132,-0.20277877151966095,-0.40832045674324036,0.7324828505516052,0.5909420251846313,0.05086839199066162,0.7301332354545593,0.4303695857524872,0.016722282394766808,-0.8610791563987732,-1.8339946269989014,1.310667634010315,-1.5207628011703491,-0.009985758922994137,0.4485096335411072,-0.04359700158238411,-0.6340705156326294,2.8351168632507324,-0.012090243399143219,0.48313698172569275,-0.5672005414962769,0.2623421251773834,-1.9412641525268555,-4.415369033813477,1.308350920677185,0.34898725152015686,-1.304937720298767,-0.7426295876502991,0.9071046113967896,1.6402188539505005,-0.8991245031356812,-0.5255399346351624,0.2967768609523773,0.17994362115859985,1.6290701627731323,-1.4749226570129395,-0.3682224154472351,0.053420890122652054,-0.5845384001731873,0.8563029170036316,-1.2358616590499878,-0.5046566724777222,0.7880385518074036,0.25138530135154724,0.05738065391778946,-0.46602511405944824,-0.43377381563186646,0.24630382657051086,-0.9830443859100342,0.1665915995836258,0.6318179965019226,-0.5698667168617249,-1.0392647981643677,1.8079851865768433,0.24400252103805542,0.3969854414463043,0.0694936141371727,-0.2979617416858673,-0.1347111314535141,0.014600541442632675,0.20383712649345398,0.4279293417930603,-0.056503064930438995,-0.12996114790439606,-1.782130241394043,-0.10443630814552307,1.2110345363616943,-0.0820847675204277,-0.36476296186447144,0.39254459738731384,0.09328363090753555,-2.6527786254882812,0.05625227466225624,0.027634616941213608,-1.1020320653915405,0.29280638694763184,0.6204910278320312,-1.8372011184692383,0.5345343947410583,0.11145419627428055,0.40972527861595154,0.26381367444992065,0.40174195170402527,0.5196073651313782,-1.3149847984313965,0.133244127035141,-0.14544466137886047,0.18221737444400787,-0.2907179594039917,2.59808611869812,1.2028559446334839,0.16173136234283447,-0.04112636297941208,-0.577499508857727,-0.349185585975647,0.9895521998405457,0.07286140322685242,0.13262540102005005,0.728203296661377],"summaryQueries":[-0.6004841923713684,0.4441118538379669,-0.5248870849609375,-0.4831331670284271,0.3529265820980072,0.4784294664859772,-0.26624274253845215,0.47364991903305054,0.20335544645786285,-0.34292635321617126,0.2609531283378601,-0.9677605628967285,-0.5737055540084839,0.28534114360809326,0.161922886967659,0.3595702052116394,0.8298744559288025,-0.25901392102241516,-0.26474785804748535,0.6882280111312866,0.2539561688899994,-0.7672181725502014,-0.335147887468338,-0.7452542185783386],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.1515717506408691,1.0871944427490234,3.143930435180664,12.819302558898926,0.16889989376068115],"tapFeatureMean":[0.4169483482837677,0.027962181717157364,0.8749999403953552,0.9536586403846741,1.0255751609802246],"tapFeatureVersion":5,"tapInputBias":[0.19159507751464844,0.6269030570983887,0.6338620781898499,0.5564900636672974,0.35316258668899536,-0.2602163851261139],"tapInputWeights":[0.896274209022522,-6.723811626434326,-0.5586385726928711,0.18324045836925507,1.0927767753601074,0.07140769809484482,5.00568151473999,-0.27998945116996765,-0.13933396339416504,1.2269103527069092,0.6970008611679077,-5.501674175262451,0.18685966730117798,0.044365085661411285,-1.9498289823532104,0.12290377169847488,-0.9575690627098083,0.41391539573669434,0.32891175150871277,-1.7544350624084473,-3.2326886653900146,5.646435737609863,-0.16970933973789215,-0.040028393268585205,-1.3030297756195068,-5.924145221710205,-0.22688867151737213,-0.05720207467675209,0.27684393525123596,-2.4887847900390625],"tokenWidth":6,"valueProjectionWeights":[-0.17890113592147827,0.035887137055397034,-0.6631529331207275,0.7090420126914978,0.5978066325187683,-0.21369442343711853,-0.248879536986351,-0.4442882537841797,-0.3240104913711548,-0.08670275658369064,0.12696222960948944,0.08949488401412964,-0.6833963990211487,0.1935519278049469,1.2395929098129272,-0.8060399889945984,-0.37402594089508057,-0.0259151142090559,-0.17773492634296417,0.5507774949073792,-0.18875859677791595,0.38419610261917114,-0.5286281704902649,0.39932018518447876,0.47954198718070984,-0.21882106363773346,-0.3402658998966217,0.9642471075057983,-0.10009662806987762,-0.1036665216088295,-0.06740610301494598,0.10254493355751038,-0.5368606448173523,0.5164257884025574,-0.0014515522634610534,-0.30093300342559814],"viewFeatures":true}');const Ya=[Ie(y2),Ie(w2),Ie(k2),Ie(M2)],zs=5,gi=6,R4=e=>{const t=e.tokenWidth,o=e.queryCount*t,a=gi+(e.aoCountFeature?1:0);return[["tapInputWeights",t*zs],["tapInputBias",t],["tapFeatureMean",zs],["tapFeatureInverseStandardDeviation",zs],["globalWeights",t*a],["globalBias",t],["globalFeatureMean",a],["globalFeatureInverseStandardDeviation",a],["summaryQueries",o],["queryProjectionWeights",o*t],["keyProjectionWeights",t*t],["valueProjectionWeights",t*t],["headWeights",e.headWidth*o],["headBias",e.headWidth],["outputWeights",e.headWidth]]},m1=e=>e?.length===2&&e.every(Number.isInteger)&&e[0]>=1&&e[0]<=e[1];for(const e of Ya)if(e.architecture!=="attention-v3-pilot"||e.formatVersion!==5||e.halfResolution!==void 0&&typeof e.halfResolution!="boolean"||!m1(e.supportedAOSamples)||!m1(e.supportedDenoiseSamples)||e.supportedDenoiseSamples[1]>16||!e.dynamicQueries||!e.queryFromFirstPassAO||!e.viewFeatures||e.tapCountFeature||e.tapFeatureVersion!==5||e.tapEncoder!=="linear-relu"||e.attention!=="softmax"||![e.tokenWidth,e.queryCount,e.headWidth].every(t=>Number.isInteger(t)&&t>0)||!Number.isFinite(e.outputBias)||R4(e).some(([t,o])=>e[t]?.length!==o||e[t].some(a=>!Number.isFinite(a))))throw new Error(`The bundled N8AO neural denoise model ${e.name} has an unsupported layout.`);const x1=([e,t],o)=>o>=e&&o<=t,S2=(e,t,o=!1)=>Ya.find(a=>!!a.halfResolution==!!o&&x1(a.supportedAOSamples,e)&&x1(a.supportedDenoiseSamples,t))??null,A2=e=>{if(!Number.isFinite(e))throw new Error("The bundled N8AO neural model contains a non-finite value.");if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},Tr=(e,t)=>e===0?null:`${A2(e)} * ${t}`,Rr=e=>e===0?null:A2(e),Lr=e=>e.filter(Boolean).join(" + ")||"0.0",gt=e=>Array.from({length:e},(t,o)=>o),b1=(e,t,o,a,s,r,n=[])=>{const i=r+n.length;return gt(s).map(f=>{let l=t[f];const c=gt(i).map(h=>{const u=e[f*i+h]*a[h];return l-=u*o[h],u});return n.forEach((h,u)=>{l+=c[r+u]*h}),{offset:l,coefficients:c.slice(0,r)}})},w1=(e,t,o)=>`
    void ${e}(float raw[${o}], out float token[NEURAL_TOKEN_WIDTH]) {
${t.map(({offset:a,coefficients:s},r)=>`        token[${r}] = max(${Lr([Rr(a),...s.map((n,i)=>Tr(n,`raw[${i}]`))])}, 0.0);`).join(`
`)}
    }
`,y1=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,L4=(e,t)=>{const o=e.tokenWidth,a=e.queryCount,s=e.headWidth,r=a*o,n=w1("neuralEncodeTap",b1(e.tapInputWeights,e.tapInputBias,e.tapFeatureMean,e.tapFeatureInverseStandardDeviation,o,zs),zs),i=w1("neuralEncodeCenter",b1(e.globalWeights,e.globalBias,e.globalFeatureMean,e.globalFeatureInverseStandardDeviation,o,gi,e.aoCountFeature?[Math.log2(t)]:[]),gi),f=1/Math.sqrt(o),l=(x,m)=>e.keyProjectionWeights[x*o+m],c=(x,m)=>e.valueProjectionWeights[x*o+m],h=(x,m)=>{const b=Math.floor(x/o),w=x%o;return f*gt(o).reduce((y,M)=>y+l(M,w)*e.queryProjectionWeights[(b*o+M)*o+m],0)},u=x=>{const m=Math.floor(x/o),b=x%o;return f*gt(o).reduce((w,y)=>w+l(y,b)*e.summaryQueries[m*o+y],0)},d=(x,m)=>{const b=Math.floor(m/o),w=m%o;return gt(o).reduce((y,M)=>y+e.headWeights[x*r+b*o+M]*c(M,w),0)},p=`
    void neuralMakeQueries(float token[NEURAL_TOKEN_WIDTH], out float queries[NEURAL_QUERY_WIDTH]) {
${gt(r).map(x=>`        queries[${x}] = ${Lr([Rr(u(x)),...gt(o).map(m=>Tr(h(x,m),`token[${m}]`))])};`).join(`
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
${gt(a).map(x=>[`        weight = exp(min(${gt(o).map(m=>`queries[${x*o+m}] * token[${m}]`).join(" + ")}, 60.0));`,`        denominator[${x}] += weight;`,...gt(o).map(m=>`        summary[${x*o+m}] += weight * token[${m}];`)].join(`
`)).join(`
`)}
    }
`,g=`
    float neuralHead(float summary[NEURAL_QUERY_WIDTH], float denominator[NEURAL_QUERY_COUNT]) {
${gt(a).map(x=>`        float inverseDenominator${x} = 1.0 / max(denominator[${x}], 1e-12);`).join(`
`)}
${gt(s).map(x=>`        float head${x} = max(${Lr([Rr(e.headBias[x]),...gt(r).map(m=>Tr(d(x,m),`summary[${m}] * inverseDenominator${Math.floor(m/o)}`))])}, 0.0);`).join(`
`)}
        return ${Lr([Rr(e.outputBias),...gt(s).map(x=>Tr(e.outputWeights[x],`head${x}`))])};
    }
`;return[`
    #define NEURAL_TOKEN_WIDTH ${o}
    #define NEURAL_QUERY_COUNT ${a}
    #define NEURAL_QUERY_WIDTH ${r}
    #define NEURAL_ZERO_SUMMARY ${y1(r)}
    #define NEURAL_ZERO_DENOMINATOR ${y1(a)}
`,n,i,p,v,g].join(`
`)},jn=new Map,C4=(e,t,o=!1)=>{const a=S2(e,t,o);if(!a)return null;const s=`${a.name}:${a.aoCountFeature?e:""}`;return jn.has(s)||jn.set(s,L4(a,e)),jn.get(s)},F4=[Math.min(...Ya.map(e=>e.supportedAOSamples[0])),Math.max(...Ya.map(e=>e.supportedAOSamples[1]))],N4=[Math.min(...Ya.map(e=>e.supportedDenoiseSamples[0])),Math.max(...Ya.map(e=>e.supportedDenoiseSamples[1]))],_r={aoSamples:{range:F4,fallback:16},denoiseSamples:{range:N4,fallback:8},denoiseRadius:{range:[12,12],fallback:12},denoiseIterations:{range:[2,2],fallback:2}},z2=(e,t)=>{const[o,a]=_r[e].range;return t>=o&&t<=a},D4=(e,t)=>{if(!(e in _r)||z2(e,t))return null;const[o,a]=_r[e].range,s=o===a?`stays ${o}`:`is ${o}-${a}`;return`[N8AO] ${e} ${s} while neuralDenoise is on, so ${t} was ignored. Turn neuralDenoise off to change it.`},P4=e=>{const t={};for(const[o,{fallback:a}]of Object.entries(_r))z2(o,e[o])||(t[o]={from:e[o],to:a},e[o]=a);return t},E4=(e,t)=>{for(const[o,{from:a,to:s}]of Object.entries(t))e[o]===s&&(e[o]=a)};let M1=!1;const B4=e=>{!e&&!M1&&(console.warn("[N8AO] depthAwareUpsampling is always on; setting it to false does nothing."),M1=!0)},I4=e=>{const t=e.configuration,o=e.shouldUseNeuralDenoise(),a=t.denoiseIterations;return Object.freeze({aoSamples:t.aoSamples,resolution:t.halfRes?"half":"full",denoiser:a<=0?"none":o?"neural":"bilateral",neuralModel:o?S2(t.aoSamples,t.denoiseSamples,t.halfRes).name:null,denoiseSamples:t.denoiseSamples,denoiseIterations:a,denoiseRadius:t.denoiseRadius*(t.halfRes&&o?2:1),upsampling:t.halfRes?o?"learned":"depth-aware":"none",depthMips:e.depthMipsSupported})};var Ze={};Ze=JSON.parse('{"architecture":"upsample-attention","featureInverseStandardDeviation":[2.15287184715271,2.1782360076904297,1.764146089553833,2.1500561237335205,1.5223102569580078,1.5223102569580078],"featureMean":[0.2157563716173172,-0.009060523472726345,0.4620492160320282,0.2185668796300888,-0.00004641203850042075,-0.00017390046559739858],"features":["neighbour AO","signed log1p height / half-res pixel","log1p in-plane distance / half-res pixel","normal agreement (neighbour z rebuilt from x, y)","screen offset x (half-res pixels)","screen offset y (half-res pixels, image-down)"],"formatVersion":1,"headBias":[-0.49836212396621704,-0.43638864159584045,-0.3448403477668762,0.0033751260489225388],"headWeights":[-0.23859690129756927,-0.2528063654899597,0.22717684507369995,0.08138161152601242,-0.062013860791921616,-0.01890455186367035,0.2710539996623993,-0.27808088064193726,0.3076658844947815,-1.5691200494766235,0.026774078607559204,0.38608577847480774,-0.5885924100875854,-0.40551555156707764,-0.17834876477718353,-0.5946246981620789],"headWidth":4,"logitBias":0.08565108478069305,"logitWeights":[-3.3090972900390625,-1.2691282033920288,-1.1384304761886597,-1.8641293048858643],"name":"upsample-attn-4-4-rebuilt-z-9.6m","outputBias":0.0016174089396372437,"outputWeights":[0.04738158732652664,-0.06951392441987991,-0.3849789500236511,-0.11321425437927246],"tokenBias":[2.5444843769073486,1.410379409790039,0.4129602015018463,-0.38071635365486145],"tokenWeights":[0.3278087079524994,0.14286136627197266,0.2755000591278076,-1.5989429950714111,-0.02162809856235981,0.01151680201292038,-0.4501010775566101,-0.6712762117385864,0.30405083298683167,-0.4180987775325775,0.05493999272584915,-0.054325446486473083,0.28790152072906494,0.27217385172843933,-0.9258096814155579,-0.31214186549186707,0.06527978926897049,0.08434554189443588,0.8333116769790649,-0.9605820178985596,-0.5541027188301086,-0.638063371181488,-0.0674639567732811,0.020165318623185158],"tokenWidth":4,"trainedOn":"600 scenes at half resolution, 4-64 AO samples, 2-16 denoise samples, shipped neural denoisers"}');const ha=6,It=Ie(Ze).tokenWidth,Va=Ie(Ze).headWidth,O4=[["featureMean",ha],["featureInverseStandardDeviation",ha],["tokenWeights",It*ha],["tokenBias",It],["logitWeights",It],["headWeights",Va*It],["headBias",Va],["outputWeights",Va]];if(Ie(Ze).architecture!=="upsample-attention"||Ie(Ze).formatVersion!==1||![It,Va].every(e=>Number.isInteger(e)&&e>0)||!Number.isFinite(Ie(Ze).logitBias)||!Number.isFinite(Ie(Ze).outputBias)||O4.some(([e,t])=>Ie(Ze)[e]?.length!==t||Ie(Ze)[e].some(o=>!Number.isFinite(o))))throw new Error("The bundled N8AO neural upsample model has an unsupported layout.");const ws=e=>{if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},hr=(e,t)=>e===0?null:`${ws(e)} * ${t}`,dr=e=>e.filter(Boolean).join(" + ")||"0.0",ia=e=>Array.from({length:e},(t,o)=>o),U4=ia(It).map(e=>{let t=Ie(Ze).tokenBias[e];const o=ia(ha).map(a=>{const s=Ie(Ze).tokenWeights[e*ha+a]*Ie(Ze).featureInverseStandardDeviation[a];return t-=s*Ie(Ze).featureMean[a],s});return{offset:t,coefficients:o}}),W4=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,q4=`
    float neuralUpsample(vec3 worldPos, vec3 normal) {
        ivec2 halfSize = textureSize(tDiffuse, 0);
        vec2 pixelCenter = vUv * resolution * 0.5;
        ivec2 base = min(ivec2(pixelCenter), halfSize - 1);
        // View-space width of one half-res pixel at this depth.
        float footprint = max(2.0 * abs(worldPos.z) * projectionMatrixInv[1][1] / float(halfSize.y), 1e-6);
        float total = 0.0;
        float blendedAO = 0.0;
        float summary[${It}] = ${W4(It)};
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
                float f[${ha}] = float[${ha}](
                    sampleInfo.r,
                    sign(height) * log(1.0 + abs(height)),
                    log(1.0 + inPlane),
                    dot(normal, sampleNormal),
                    screen.x,
                    -screen.y
                );
${U4.map(({offset:e,coefficients:t},o)=>`                float token${o} = max(${dr([ws(e),...t.map((a,s)=>hr(a,`f[${s}]`))])}, 0.0);`).join(`
`)}
                // Logits stay small, so the softmax needs no running maximum; the clamp only
                // guards against overflow.
                float weight = exp(clamp(${dr([ws(Ie(Ze).logitBias),...ia(It).map(e=>hr(Ie(Ze).logitWeights[e],`token${e}`))])}, -60.0, 60.0));
                total += weight;
                blendedAO += weight * sampleInfo.r;
${ia(It).map(e=>`                summary[${e}] += weight * token${e};`).join(`
`)}
            }
        }
        float inverseTotal = 1.0 / total;
${ia(Va).map(e=>`        float head${e} = max(${dr([ws(Ie(Ze).headBias[e]),...ia(It).map(t=>hr(Ie(Ze).headWeights[e*It+t],`summary[${t}] * inverseTotal`))])}, 0.0);`).join(`
`)}
        return clamp(blendedAO * inverseTotal + ${dr([ws(Ie(Ze).outputBias),...ia(Va).map(e=>hr(Ie(Ze).outputWeights[e],`head${e}`))])}, 0.0, 1.0);
    }
`,H4={uniforms:{sceneDepth:{value:null},resolution:{value:new ye},near:{value:.1},far:{value:1e3},viewMatrixInv:{value:new be},projectionMatrixInv:{value:new be},projMat:{value:new be},logDepth:{value:!1},ortho:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    }`},G4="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",V4=Uint8Array.from(atob(G4),e=>e.charCodeAt(0));var j4=V4;const K4=parseInt(J2.replace(/\D+/g,"")),Q4=K4>=162?class extends At{constructor(e=1,t=1,o=1,a={}){super(e,t,{...a,count:o}),this.isWebGLMultipleRenderTargets=!0}}:class extends At{constructor(e=1,t=1,o=1,a={}){super(e,t,a),this.isWebGLMultipleRenderTargets=!0;const s=this.texture;this.texture=[];for(let r=0;r<o;r++)this.texture[r]=s.clone(),this.texture[r].isRenderTargetTexture=!0}setSize(e,t,o=1){if(this.width!==e||this.height!==t||this.depth!==o){this.width=e,this.height=t,this.depth=o;for(let a=0,s=this.texture.length;a<s;a++)this.texture[a].image.width=e,this.texture[a].image.height=t,this.texture[a].image.depth=o;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}copy(e){this.dispose(),this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.texture.length=0;for(let t=0,o=e.texture.length;t<o;t++)this.texture[t]=e.texture[t].clone(),this.texture[t].isRenderTargetTexture=!0;return this}};function T2(e,t,o){if(t.getQueryParameter(e,t.QUERY_RESULT_AVAILABLE)){const r=t.getQueryParameter(e,t.QUERY_RESULT)/1e6;o.lastTime=o.lastTime===0?r:o.timeRollingAverage*o.lastTime+(1-o.timeRollingAverage)*r}else setTimeout(()=>{T2(e,t,o)},1)}class Y4 extends hc{constructor(t,o,a=512,s=512){super(),this.width=Math.floor(a),this.height=Math.floor(s),this.clear=!0,this._neuralReplaced={},this.camera=o,this.scene=t,this.autosetGamma=!0,this.configuration=new Proxy({aoSamples:16,aoRadius:5,aoTones:0,denoiseSamples:8,denoiseRadius:12,distanceFalloff:1,intensity:5,denoiseIterations:2,renderMode:0,biasOffset:0,biasMultiplier:0,color:new st(0,0,0),gammaCorrection:!0,depthBufferType:$e.Default,screenSpaceRadius:!1,halfRes:!1,depthAwareUpsampling:!0,colorMultiply:!0,transparencyAware:!1,accumulate:!1,neuralDenoise:!1},{set:(r,n,i)=>{if(n==="depthAwareUpsampling")return B4(i),!0;const f=r.neuralDenoise?D4(n,i):null;if(f)return console.error(f),!0;const l=r[n];if(r[n]=i,i.equals?i.equals(l)||this.firstFrame():l!==i&&this.firstFrame(),n==="aoSamples"&&l!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),n==="denoiseSamples"&&l!==i&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),n==="neuralDenoise"&&l!==i){const c=r.aoSamples;i?this._neuralReplaced=P4(r):(E4(r,this._neuralReplaced),this._neuralReplaced={}),r.aoSamples!==c&&this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}return n==="halfRes"&&l!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureHalfResTargets(),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.setSize(this.width,this.height)),n==="gammaCorrection"&&(this.autosetGamma=!1),n==="transparencyAware"&&l!==i&&(this.autoDetectTransparency=!1,this.configureTransparencyTarget()),!0}}),this.depthMipsSupported=!0,this.depthMipAtlas=new S4,this.samples=[],this.samplesDenoise=[],this.autoDetectTransparency=!0,this.frames=0,this.lastViewMatrix=new be,this.lastProjectionMatrix=new be,this.configureEffectCompositer(this.configuration.depthBufferType),this.configureSampleDependentPasses(),this.configureHalfResTargets(),this.detectTransparency(),this.configureTransparencyTarget(),this.copyQuad=new Do(new yt({uniforms:{tDiffuse:{value:null}},depthWrite:!1,vertexShader:`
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
            `})),this.writeTargetInternal=new At(this.width,this.height,{minFilter:it,magFilter:it,depthBuffer:!1,format:ht}),this.readTargetInternal=new At(this.width,this.height,{minFilter:it,magFilter:it,depthBuffer:!1,format:ht}),this.outputTargetInternal=new At(this.width,this.height,{minFilter:it,magFilter:it,depthBuffer:!1}),this.accumulationRenderTarget=new At(this.width,this.height,{minFilter:it,magFilter:it,depthBuffer:!1,format:ht,type:Oa,stencilBuffer:!1,depthBuffer:!1,alpha:!0}),this.accumulationQuad=new Do(new yt({uniforms:{frame:{value:0},tDiffuse:{value:null}},transparent:!0,opacity:1,vertexShader:`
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
                `})),this.bluenoise=new co(j4,128,128),this.bluenoise.colorSpace=on,this.bluenoise.wrapS=ua,this.bluenoise.wrapT=ua,this.bluenoise.minFilter=Xe,this.bluenoise.magFilter=Xe,this.bluenoise.needsUpdate=!0,this.lastTime=0,this.timeRollingAverage=.99,this.needsDepthTexture=!0,this.needsSwap=!0,this._r=new ye,this._c=new st}configureDepthDownsample(){const t={...H4};this.configuration.depthBufferType===$e.Reverse&&(t.fragmentShader=`#define REVERSEDEPTH
`+t.fragmentShader),this.depthDownsampleQuad?.dispose(),this.depthDownsampleQuad=new Do(new yt(t))}configureHalfResTargets(){this.firstFrame(),this.configuration.halfRes?(this.depthDownsampleTarget=new Q4(Math.floor(this.width/2),Math.floor(this.height/2),2),this.depthDownsampleTarget.textures[0].format=Nr,this.depthDownsampleTarget.textures[0].type=pa,this.depthDownsampleTarget.textures[0].minFilter=Xe,this.depthDownsampleTarget.textures[0].magFilter=Xe,this.depthDownsampleTarget.textures[0].depthBuffer=!1,this.depthDownsampleTarget.textures[1].format=ht,this.depthDownsampleTarget.textures[1].type=Oa,this.depthDownsampleTarget.textures[1].minFilter=Xe,this.depthDownsampleTarget.textures[1].magFilter=Xe,this.depthDownsampleTarget.textures[1].depthBuffer=!1,this.configureDepthDownsample()):(this.depthDownsampleTarget&&(this.depthDownsampleTarget.dispose(),this.depthDownsampleTarget=null),this.depthDownsampleQuad&&(this.depthDownsampleQuad.dispose(),this.depthDownsampleQuad=null))}detectTransparency(){if(this.autoDetectTransparency){let t=!1;this.scene.traverse(o=>{o.material&&o.material.transparent&&(t=!0)}),t&&(this.configuration.transparencyAware=!0)}}configureTransparencyTarget(){this.configuration.transparencyAware?(this.transparencyRenderTargetDWFalse=new At(this.width,this.height,{minFilter:it,magFilter:Xe,type:Oa,format:ht}),this.transparencyRenderTargetDWTrue=new At(this.width,this.height,{minFilter:it,magFilter:Xe,type:Oa,format:ht}),this.transparencyRenderTargetDWTrue.depthTexture=new X2(this.width,this.height,q1),this.depthCopyPass=new Do(new yt({uniforms:{depthTexture:{value:this.depthTexture},reverseDepthBuffer:{value:this.configuration.depthBufferType===$e.Reverse}},vertexShader:`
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
            `}))):(this.transparencyRenderTargetDWFalse&&(this.transparencyRenderTargetDWFalse.dispose(),this.transparencyRenderTargetDWFalse=null),this.transparencyRenderTargetDWTrue&&(this.transparencyRenderTargetDWTrue.dispose(),this.transparencyRenderTargetDWTrue=null),this.depthCopyPass&&(this.depthCopyPass.dispose(),this.depthCopyPass=null))}renderTransparency(t){const o=this.scene.background,a=t.getClearColor(new st),s=t.getClearAlpha(),r=new Map,n=t.autoClearDepth;this.scene.traverse(i=>{r.set(i,i.visible)}),this.scene.background=null,t.autoClearDepth=!1,t.setClearColor(new st(0,0,0),0),this.depthCopyPass.material.uniforms.depthTexture.value=this.depthTexture,this.depthCopyPass.material.uniforms.reverseDepthBuffer.value=this.configuration.depthBufferType===$e.Reverse,t.setRenderTarget(this.transparencyRenderTargetDWFalse),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&(i.material.transparent&&!i.material.depthWrite&&!i.userData.treatAsOpaque||!!i.userData.cannotReceiveAO))}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),t.setRenderTarget(this.transparencyRenderTargetDWTrue),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&i.material.transparent&&i.material.depthWrite&&!i.userData.treatAsOpaque)}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),this.scene.traverse(i=>{i.visible=r.get(i)}),t.setClearColor(a,s),this.scene.background=o,t.autoClearDepth=n}configureSampleDependentPasses(){this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}configureAOPass(t=$e.Default,o=!1){this.firstFrame(),this.samples=this.generateHemisphereSamples(this.configuration.aoSamples);const a={...A4};a.fragmentShader=a.fragmentShader.replace("16",this.configuration.aoSamples).replace("16.0",this.configuration.aoSamples+".0"),t===$e.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===$e.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.depthMipsSupported&&(a.fragmentShader=`#define DEPTH_MIP
`+a.fragmentShader),this.effectShaderQuad?(this.effectShaderQuad.material.dispose(),this.effectShaderQuad.material=new yt(a)):this.effectShaderQuad=new Do(new yt(a))}configureDenoisePass(t=$e.Default,o=!1){this.firstFrame(),this.samplesDenoise=this.generateDenoiseSamples(this.configuration.denoiseSamples,11);const a={...T4};a.fragmentShader=a.fragmentShader.replace("__N8AO_DENOISE_SAMPLES__",this.configuration.denoiseSamples);const s=this.configuration.neuralDenoise?C4(this.configuration.aoSamples,this.configuration.denoiseSamples,this.configuration.halfRes):null;t===$e.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===$e.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.standardDenoiseMaterial&&this.standardDenoiseMaterial.dispose(),this.neuralDenoiseMaterial&&this.neuralDenoiseMaterial.dispose(),this.standardDenoiseMaterial=new yt({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__","")}),this.neuralDenoiseMaterial=s?new yt({...a,glslVersion:Rs,fragmentShader:`#define NEURAL_DENOISE
layout(location = 0) out highp vec4 neuralFragColor;
#define gl_FragColor neuralFragColor
`+a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__",s)}):null,this.poissonBlurQuad?this.poissonBlurQuad.material=this.standardDenoiseMaterial:this.poissonBlurQuad=new Do(this.standardDenoiseMaterial)}shouldUseNeuralDenoise(){return!!this.configuration.neuralDenoise&&this.neuralDenoiseMaterial!==null}get effectiveConfiguration(){return I4(this)}configureEffectCompositer(t=$e.Default,o=!1){this.firstFrame();const a={...z4};t===$e.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===$e.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.standardCompositerMaterial?.dispose(),this.neuralCompositerMaterial?.dispose(),this.standardCompositerMaterial=new yt({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__","")}),this.neuralCompositerMaterial=this.configuration.halfRes?new yt({...a,fragmentShader:`#define NEURAL_UPSAMPLE
`+a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__",q4)}):null,this.effectCompositerQuad?this.effectCompositerQuad.material=this.standardCompositerMaterial:this.effectCompositerQuad=new Do(this.standardCompositerMaterial)}generateHemisphereSamples(t){const o=[];for(let a=0;a<t;a++){const s=2.399963*a,r=Math.sqrt(a+.5)/Math.sqrt(t),n=r*Math.cos(s),i=r*Math.sin(s),f=Math.sqrt(1-(n*n+i*i));o.push(new _(n,i,f))}return o}generateDenoiseSamples(t,o){const a=2*Math.PI*o/t,s=1/t,r=s,n=[];let i=s,f=0;for(let l=0;l<t;l++)n.push(new ye(Math.cos(f),Math.sin(f)).multiplyScalar(Math.pow(i,.75))),i+=r,f+=a;return n}setSize(t,o){this.firstFrame(),this.width=Math.floor(t),this.height=Math.floor(o);const a=this.configuration.halfRes?Math.floor(this.width/2):this.width,s=this.configuration.halfRes?Math.floor(this.height/2):this.height;this.writeTargetInternal.setSize(a,s),this.readTargetInternal.setSize(a,s),this.accumulationRenderTarget.setSize(a,s),this.configuration.halfRes&&this.depthDownsampleTarget.setSize(a,s),this.configuration.transparencyAware&&(this.transparencyRenderTargetDWFalse.setSize(this.width,this.height),this.transparencyRenderTargetDWTrue.setSize(this.width,this.height)),this.outputTargetInternal.setSize(this.width,this.height)}setDepthTexture(t){this.depthTexture=t}firstFrame(){this.needsFrame=!0}render(t,o,a){const s=t.xr.enabled;t.xr.enabled=!1;const n=t.capabilities.reversedDepthBuffer===!0||t.capabilities.reverseDepthBuffer===!0?$e.Reverse:t.capabilities.logarithmicDepthBuffer?$e.Log:$e.Default;this.configuration.depthBufferType!==n&&(this.configuration.depthBufferType=n,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configuration.halfRes&&this.configureDepthDownsample());const i=t.extensions.has("EXT_color_buffer_float");this.depthMipsSupported!==i&&(this.depthMipsSupported=i,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),this.detectTransparency(),(o.texture.type!==this.outputTargetInternal.texture.type||o.texture.format!==this.outputTargetInternal.texture.format)&&(this.outputTargetInternal.texture.type=o.texture.type,this.outputTargetInternal.texture.format=o.texture.format,this.outputTargetInternal.texture.needsUpdate=!0),this.camera.updateMatrixWorld(),this.lastViewMatrix.equals(this.camera.matrixWorldInverse)&&this.lastProjectionMatrix.equals(this.camera.projectionMatrix)&&this.configuration.accumulate&&!this.needsFrame?this.frame++:(this.configuration.accumulate&&(t.setRenderTarget(this.accumulationRenderTarget),t.clear(!0,!0,!0)),this.frame=0,this.needsFrame=!1),this.lastViewMatrix.copy(this.camera.matrixWorldInverse),this.lastProjectionMatrix.copy(this.camera.projectionMatrix);let f,l,c;this.debugMode&&(f=t.getContext(),l=f.getExtension("EXT_disjoint_timer_query_webgl2"),l===null&&(console.error("EXT_disjoint_timer_query_webgl2 not available, disabling debug mode."),this.debugMode=!1)),this.debugMode&&(c=f.createQuery(),f.beginQuery(l.TIME_ELAPSED_EXT,c)),this.configuration.transparencyAware&&this.renderTransparency(t),this._r.set(this.width,this.height);let h=this.configuration.aoRadius;if(this.configuration.halfRes&&this.configuration.screenSpaceRadius&&(h*=.5),this.frame<1024/this.configuration.aoSamples){if(this.configuration.halfRes&&(t.setRenderTarget(this.depthDownsampleTarget),this.depthDownsampleQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.depthDownsampleQuad.material.uniforms.resolution.value=this._r,this.depthDownsampleQuad.material.uniforms.near.value=this.camera.near,this.depthDownsampleQuad.material.uniforms.far.value=this.camera.far,this.depthDownsampleQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.depthDownsampleQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.depthDownsampleQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.depthDownsampleQuad.material.uniforms.logDepth.value=this.configuration.depthBufferType===$e.Log,this.depthDownsampleQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.depthDownsampleQuad.render(t)),this.depthMipsSupported){const d=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,p=this.configuration.halfRes?Math.floor(this._r.x/2):this._r.x,v=this.configuration.halfRes?Math.floor(this._r.y/2):this._r.y;this.depthMipAtlas.update(t,d,p,v),this.effectShaderQuad.material.uniforms.depthMipAtlas.value=this.depthMipAtlas.target.texture,this.effectShaderQuad.material.uniforms.depthMipLevels.value=this.depthMipAtlas.levels}this.effectShaderQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectShaderQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectShaderQuad.material.uniforms.sceneNormal.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[1]:null,this.effectShaderQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.effectShaderQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.effectShaderQuad.material.uniforms.projViewMat.value=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse.clone()),this.effectShaderQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectShaderQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.effectShaderQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new _),this.effectShaderQuad.material.uniforms.biasAdjustment.value=new ye(this.configuration.biasOffset,this.configuration.biasMultiplier),this.effectShaderQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.effectShaderQuad.material.uniforms.time.value=performance.now()/1e3,this.effectShaderQuad.material.uniforms.samples.value=this.samples,this.effectShaderQuad.material.uniforms.bluenoise.value=this.bluenoise,this.effectShaderQuad.material.uniforms.radius.value=h,this.effectShaderQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectShaderQuad.material.uniforms.near.value=this.camera.near,this.effectShaderQuad.material.uniforms.far.value=this.camera.far,this.effectShaderQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectShaderQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectShaderQuad.material.uniforms.frame.value=this.frame,t.setRenderTarget(this.writeTargetInternal),this.effectShaderQuad.render(t);const u=this.shouldUseNeuralDenoise();for(let d=0;d<this.configuration.denoiseIterations;d++)[this.writeTargetInternal,this.readTargetInternal]=[this.readTargetInternal,this.writeTargetInternal],this.poissonBlurQuad.material=u&&d===1?this.neuralDenoiseMaterial:this.standardDenoiseMaterial,this.poissonBlurQuad.material.uniforms.tDiffuse.value=this.readTargetInternal.texture,this.poissonBlurQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.poissonBlurQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.poissonBlurQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.poissonBlurQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.poissonBlurQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.poissonBlurQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new _),this.poissonBlurQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.poissonBlurQuad.material.uniforms.time.value=performance.now()/1e3,this.poissonBlurQuad.material.uniforms.blueNoise.value=this.bluenoise,this.poissonBlurQuad.material.uniforms.radius.value=this.configuration.denoiseRadius*(this.configuration.halfRes&&!u?.5:1),this.poissonBlurQuad.material.uniforms.worldRadius.value=h,this.poissonBlurQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.poissonBlurQuad.material.uniforms.index.value=d,this.poissonBlurQuad.material.uniforms.poissonDisk.value=this.samplesDenoise,this.poissonBlurQuad.material.uniforms.near.value=this.camera.near,this.poissonBlurQuad.material.uniforms.far.value=this.camera.far,this.poissonBlurQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,t.setRenderTarget(this.writeTargetInternal),this.poissonBlurQuad.render(t);if(this.configuration.accumulate){t.setRenderTarget(this.accumulationRenderTarget);const d=t.autoClear;t.autoClear=!1,this.accumulationQuad.material.uniforms.tDiffuse.value=this.writeTargetInternal.texture,this.accumulationQuad.material.uniforms.frame.value=this.frame,this.accumulationQuad.render(t),t.autoClear=d}}this.effectCompositerQuad.material=this.neuralCompositerMaterial&&this.shouldUseNeuralDenoise()?this.neuralCompositerMaterial:this.standardCompositerMaterial,this.configuration.transparencyAware&&(this.effectCompositerQuad.material.uniforms.transparencyDWFalse.value=this.transparencyRenderTargetDWFalse.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrue.value=this.transparencyRenderTargetDWTrue.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrueDepth.value=this.transparencyRenderTargetDWTrue.depthTexture,this.effectCompositerQuad.material.uniforms.transparencyAware.value=!0),this.effectCompositerQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectCompositerQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.effectCompositerQuad.material.uniforms.aoTones.value=this.configuration.aoTones,this.effectCompositerQuad.material.uniforms.near.value=this.camera.near,this.effectCompositerQuad.material.uniforms.far.value=this.camera.far,this.effectCompositerQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectCompositerQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectCompositerQuad.material.uniforms.downsampledDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectCompositerQuad.material.uniforms.resolution.value=this._r,this.effectCompositerQuad.material.uniforms.blueNoise.value=this.bluenoise,this.effectCompositerQuad.material.uniforms.intensity.value=this.configuration.intensity,this.effectCompositerQuad.material.uniforms.renderMode.value=this.configuration.renderMode,this.effectCompositerQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectCompositerQuad.material.uniforms.radius.value=h,this.effectCompositerQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectCompositerQuad.material.uniforms.gammaCorrection.value=this.autosetGamma?this.renderToScreen:this.configuration.gammaCorrection,this.effectCompositerQuad.material.uniforms.tDiffuse.value=this.configuration.accumulate?this.accumulationRenderTarget.texture:this.writeTargetInternal.texture,this.effectCompositerQuad.material.uniforms.color.value=this._c.copy(this.configuration.color).convertSRGBToLinear(),this.effectCompositerQuad.material.uniforms.colorMultiply.value=this.configuration.colorMultiply,this.effectCompositerQuad.material.uniforms.fog.value=!!this.scene.fog,this.scene.fog&&(this.scene.fog.isFog?(this.effectCompositerQuad.material.uniforms.fogExp.value=!1,this.effectCompositerQuad.material.uniforms.fogNear.value=this.scene.fog.near,this.effectCompositerQuad.material.uniforms.fogFar.value=this.scene.fog.far):this.scene.fog.isFogExp2?(this.effectCompositerQuad.material.uniforms.fogExp.value=!0,this.effectCompositerQuad.material.uniforms.fogDensity.value=this.scene.fog.density):console.error(`Unsupported fog type ${this.scene.fog.constructor.name} in SSAOPass.`)),t.setRenderTarget(this.outputTargetInternal),this.effectCompositerQuad.render(t),t.setRenderTarget(this.renderToScreen?null:a),this.copyQuad.material.uniforms.tDiffuse.value=this.outputTargetInternal.texture,this.copyQuad.render(t),this.debugMode&&(f.endQuery(l.TIME_ELAPSED_EXT),T2(c,f,this)),t.xr.enabled=s}enableDebugMode(){this.debugMode=!0}disableDebugMode(){this.debugMode=!1}setDisplayMode(t){this.configuration.renderMode=["Combined","AO","No AO","Split","Split AO"].indexOf(t)}setQualityMode(t){t==="Performance"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=8,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Low"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Medium"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="High"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):t==="Ultra"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=16,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):["Neural-Performance","Neural-Low","Neural-Medium","Neural-High"].includes(t)&&(this.configuration.neuralDenoise=!0,[this.configuration.aoSamples,this.configuration.denoiseSamples]={"Neural-Performance":[8,4],"Neural-Low":[16,4],"Neural-Medium":[16,8],"Neural-High":[16,16]}[t])}}const $e={Default:1,Log:2,Reverse:3},k1=26,Z4="4.8",X4=`
uniform float smWet,smNight;
uniform sampler2D smGlow; // what shines in the picture, on its way through the bloom
uniform vec3 smUp;
uniform vec4 smLens; // projection: x and y scale, then the two that make depth
uniform vec2 smSun;
uniform vec3 smAway,smToward;
uniform mat4 smView;
float smDist(vec2 uv){return smLens.w/(readDepth(uv)*2.-1.+smLens.z);}
vec3 smAt(vec2 uv,float d){return vec3((uv*2.-1.)/smLens.xy*d,-d);}
vec2 smSee(vec3 p){return p.xy*smLens.xy/max(1e-3,-p.z)*.5+.5;}
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=vec4(inputColor.rgb,1.);
  float sheen=1.-inputColor.a;
  if (smWet<=0. || sheen<.012 || depth>=1.) return;
  float d=smDist(uv);
  vec3 p=smAt(uv,d);
  // The lie of the paving, from the depth about it. What does not lie flat is something else.
  vec2 s=texelSize*2.;
  vec3 px=smAt(uv+vec2(s.x,0.),smDist(uv+vec2(s.x,0.)))-p,nx=p-smAt(uv-vec2(s.x,0.),smDist(uv-vec2(s.x,0.)));
  vec3 py=smAt(uv+vec2(0.,s.y),smDist(uv+vec2(0.,s.y)))-p,ny=p-smAt(uv-vec2(0.,s.y),smDist(uv-vec2(0.,s.y)));
  vec3 n=normalize(cross(abs(px.z)<abs(nx.z)?px:nx,abs(py.z)<abs(ny.z)?py:ny));
  float flat_=dot(n,smUp);
  if (flat_<.55) return;
  n=flat_>.9?normalize(mix(n,smUp,smoothstep(20.,60.,d))):smUp;
  vec3 v=p/length(p),r=reflect(v,n);
  float face=clamp(-dot(v,n),0.,1.);
  // Water's own reflectance; far off the stones that stand out of the film break it up.
  float shine=min(.74,.02+.98*pow(1.-face,5.))*min(1.,sheen);
  // Along the ray in the picture: steps of equal length there, distance by its reciprocal.
  float reach=r.z>0.?min(260.,(d-.3)/r.z):260.;
  vec3 e=p+r*reach;
  vec3 a=vec3(uv,1./d),b=vec3(smSee(e),1./max(.2,-e.z)),way=b-a;
  vec2 room=mix((vec2(1.)-a.xy)/max(way.xy,vec2(1e-5)),-a.xy/min(way.xy,vec2(-1e-5)),lessThan(way.xy,vec2(0.)));
  float all=min(1.,min(room.x,room.y));
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float last=d,hitAt=-1.,before=0.;
  for (int i=0;i<${k1};i++) {
    float t=(float(i)+.35+.65*jitter)/${k1}.*all;
    vec3 q=a+way*t;
    float ray=1./q.z,there=smDist(q.xy);
    if (there<ray*.997-.03 && there+.7+.02*there>last) {hitAt=t;break;}
    before=t;last=ray;
  }
  vec2 at;
  float far=260.;
  if (hitAt>=0.) {
    float lo=before,hi=hitAt;
    for (int i=0;i<4;i++) {float m=(lo+hi)*.5;vec3 q=a+way*m;if (smDist(q.xy)<1./q.z*.997-.03) hi=m;else lo=m;}
    at=(a+way*hi).xy;
    far=abs(1./(a+way*hi).z-d);
  } else at=smSee(p+r*4000.);
  // The film is never quite still or whole: the image is drawn out toward the eye, more the farther off what it shows.
  float smear=(.0025+.02*far/(far+14.))*(1.3-sheen);
  vec3 image=vec3(0.);
  for (int i=0;i<5;i++) {
    vec2 o=vec2((fract(jitter*7.3+float(i)*.618)-.5)*.16,(float(i)+jitter-2.5)*.5)*smear;
    image+=min(texture2D(inputBuffer,clamp(at+o,texelSize,1.-texelSize)).rgb,vec3(12.));
  }
  image*=.2;
  // Past the picture's edge: the air a little above the horizon, on that side.
  vec3 w=(vec4(r,0.)*smView).xyz;
  float side=.5+.5*dot(normalize(w.xz+1e-5),smSun),out_=hitAt>=0. || r.z>=0.?0.:smoothstep(-.02,.05,max(max(at.x-1.,-at.x),max(at.y-1.,-at.y)));
  if (r.z>=0. && hitAt<0.) out_=1.;
  image=mix(image,mix(smAway,smToward,side*side),out_);
  // By night every lamp, sign and tail light draws a long streak over wet stone toward the eye: the stones tip the mirror up and
  // down far more than sideways. So the light is gathered from the mirrored point down past the
  // horizon: headlamps burn lower than the eye.
  if (smNight>.01) {
    vec3 level=r-smUp*dot(r,smUp);
    float low=smSee(p+level/max(1e-3,length(level))*4000.).y-.055,span=clamp(at.y-low,.02,.6),add=0.;
    vec3 streak=vec3(0.);
    for (int i=0;i<18;i++) {
      float f=(float(i)+jitter)/18.,o=(f*f*1.12-.12*(1.-f)*(1.-f))*span;
      vec2 q=vec2(at.x,at.y-o);
      if (q.y<1.) streak+=texture2D(smGlow,q).rgb*exp(-4.*max(0.,o))*(f+.1)*span;
    }
    image+=min(streak*smNight*${Z4},vec3(6.));
  }
  outputColor.rgb=mix(inputColor.rgb,image,shine);
}`;function J4(e,t){const o=new _,a=new xe,s=new ye,r=new _,n=new _,i=new be,f=new Qt(0),l=new Qt(0),c=new Qt(null),h=new Y1("StreetMirror",X4,{attributes:Z1.DEPTH,blendFunction:ki.SRC,uniforms:new Map([["smWet",f],["smNight",l],["smGlow",c],["smUp",new Qt(o)],["smLens",new Qt(a)],["smSun",new Qt(s)],["smAway",new Qt(r)],["smToward",new Qt(n)],["smView",new Qt(i)]])});return h.update=()=>{if(f.value=ee.uWet.value>.004?1:0,l.value=ee.uNight.value,c.value=(t.mipmapBlurPass?.downsamplingMipmaps[2]??t).texture,!f.value)return;const u=e.projectionMatrix.elements;a.set(u[0],u[5],u[10],u[14]),i.copy(e.matrixWorldInverse),o.set(0,1,0).transformDirection(i),r.setFromColor(gs[0]),n.setFromColor(gs[1]),s.set(Math.cos(gs[3].b),Math.sin(gs[3].b))},h}const _4=`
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
}`,Kn=(e,t,o)=>{const a=Math.min(1,Math.max(0,(o-e)/(t-e)));return a*a*(3-2*a)};function $4(e,t,o,a,s){if(a.w=0,!t||t.y<=0||t.y>.57||o>=1||(s.copy(t).transformDirection(e.matrixWorldInverse),s.z>=0))return;const r=e.projectionMatrix.elements,n=.5-.5*s.x*r[0]/s.z,i=.5-.5*s.y*r[5]/s.z,l=Kn(0,.09,Math.min(n,i,1-n,1-i))*Kn(0,.06,t.y)*(1-Kn(.18,.57,t.y))*(1-o);a.set(n,i,2/r[5],l),s.set(.29,.113+.24*t.y,.035+.23*t.y)}function e6(e,t){const o=new xe(0,0,0,0),a=new _,s=new Y1("SunScatter",_4,{attributes:Z1.DEPTH,blendFunction:ki.ADD,uniforms:new Map([["sunScreen",new Qt(o)],["sunTint",new Qt(a)]])});return s.update=()=>{const r=t();$4(e,r?.sun,r?.cloudCover??1,o,a)},s}const S1=.92,Qn={default:105e-6,desert:4e-5,highdesert:4e-5,mountain:45e-6,california:8e-5,northwest:8e-5,plains:8e-5,southeast:12e-5,florida:11e-5};function A1(e,t,o){const a=s=>{if(!(!s?.isTexture||s.isRenderTargetTexture||s.isDepthTexture||o.has(s)||!s.source?.data)){o.add(s);try{e.initTexture(s)}catch{}}};t.traverse(s=>{for(const r of[s.material??[]].flat()){for(const n of Object.values(r))n?.isTexture&&a(n);for(const n of Object.values(e.properties.get(r).uniforms??{}))n?.value?.isTexture&&a(n.value)}})}function Rp(e,t,o){const a=new xf({canvas:e,antialias:o.antialias,powerPreference:"high-performance"});a.setPixelRatio(Math.min(devicePixelRatio,o.ratio)),a.outputColorSpace=xi,e.style.background="#000",a.toneMapping=o.post?tn:_2,a.toneMappingExposure=S1,a.shadowMap.enabled=!0,a.shadowMap.type=$2,a.info.autoReset=!1;const s=new Wo;s.matrixAutoUpdate=!1,s.fog=new ec("#ffffff",Qn.default),s.fog.color.getRGB=function(d){return d.r=this.r,d.g=this.g,d.b=this.b,d};const r=new Q1(t.fov,1,.22,16e3);r.rotation.order="YXZ";const n={type:"viewdrawn",camera:r,secondary:!1};s.onBeforeRender=(d,p,v)=>{(v!==r||v.isArrayCamera)&&(n.secondary=!0)};let i=null,f=null,l=null,c=null;const h=new WeakSet;if(o.post){i=new dc(a,{frameBufferType:Oa,multisampling:4}),i.addPass(new uc(s,r)),o.ao!==!1&&(f=new Y4(s,r,1,1),Object.assign(f.configuration,{aoRadius:.8,distanceFalloff:2,intensity:2.6,halfRes:!0,depthAwareUpsampling:!0,gammaCorrection:!1,screenSpaceRadius:!1}),f.setQualityMode(o.ao??"Medium"),l=wf(f,r),i.addPass(f));const d=new pc({blendFunction:ki.ADD,luminanceThreshold:.95,luminanceSmoothing:.5,intensity:.2,levels:6,radius:.68});ee.uMirror.value=1;const p=vc();i.addPass(p.pass),i.addPass(new dn(r,J4(r,d),e6(r,()=>c),d,p.effect,new gc({mode:mc.ACES_FILMIC}),new xc({preset:bc.MEDIUM}))),i.addPass(new dn(r,wc()))}function u(){const d=innerWidth,p=innerHeight;a.setSize(d,p,!1),i?.setSize(d,p,!1),r.aspect=d/p,r.updateProjectionMatrix()}return addEventListener("resize",u),u(),{renderer:a,scene:s,camera:r,get ao(){return f},light(d){c=d,s.environmentIntensity=.8,d.probe.intensity=d.ambient,a.toneMappingExposure=S1*d.exposure},air({biome:d}){s.fog.density=Qn[d]??Qn.default},addEffect(d){if(!i||!d)return null;const p=new dn(r,d);return i.addPass(p,i.passes.length-2),p},apply(d,p){d==="fov"&&(r.fov=p,r.updateProjectionMatrix())},warm(){const d=a.getRenderTarget();i&&a.setRenderTarget(i.inputBuffer);const p=a.compileAsync(s,r);return a.setRenderTarget(d),Promise.all([p,l?.warm(a)]).then(([v])=>(A1(a,s,h),v))},send(){A1(a,s,h)},compileOnly(d,p,v){const g=a.getRenderTarget();i&&a.setRenderTarget(i.inputBuffer);try{return a.compile(d,p,v)}finally{a.setRenderTarget(g)}},render(){a.info.reset(),i?i.render():a.render(s,r),s.dispatchEvent(n),n.secondary=!1}}}const t6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function o6(e,t,o){const a=new At(6,1,{type:pa,minFilter:Xe,magFilter:Xe,depthBuffer:!1}),s=new Wo,r=new Ls(0,6,1,0,-1,1),n=new we,i=[],f=[],l=[];t6.forEach((p,v)=>{i.push(v,0,0,v+1,0,0,v+1,1,0,v,1,0);for(let g=0;g<4;g++)f.push(...p);l.push(v*4,v*4+1,v*4+2,v*4,v*4+2,v*4+3)}),n.setAttribute("position",new Le(i,3)),n.setAttribute("normal",new Le(f,3)),n.setIndex(l);const c=new ct({color:16777215});s.environment=t.environment,s.environmentIntensity=t.environmentIntensity??1,s.environmentRotation.copy(t.environmentRotation);const h=new Ue(n,c);h.frustumCulled=!1,s.add(h);const u=[e.getRenderTarget(),e.toneMapping,e.shadowMap.autoUpdate],d=new Float32Array(24);e.toneMapping=tn,e.shadowMap.autoUpdate=!1,e.setRenderTarget(a),e.render(s,r),e.readRenderTargetPixels(a,0,0,6,1,d),e.setRenderTarget(u[0]),e.toneMapping=u[1],e.shadowMap.autoUpdate=u[2];for(let p=0;p<6;p++)o.uSky.value[p].set(d[p*4],d[p*4+1],d[p*4+2]).multiplyScalar(Math.PI);return a.dispose(),n.dispose(),c.dispose(),o.uSky.value}const a6="veg:far",z1=.45,Yn=96,s6=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;function r6(e,t){const o=e.onBeforeCompile,a=e.customProgramCacheKey;return e.onBeforeCompile=(s,r)=>{o(s,r),s.uniforms.uBurn=t,s.vertexShader=s.vertexShader.replace("varying vec4 vLeaf;",`varying vec4 vLeaf;
varying vec3 vBurnAt;`).replace("vLeaf=vec4(iTint",`vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);
vLeaf=vec4(iTint`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+s6).replace("vegLeaf=vLeaf.a*(1.-vegTwig);",`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`).replace("vegThrough=diffuseColor.rgb",`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;`)},e.customProgramCacheKey=()=>a()+"|burn",e}function n6(e){const t=/^t:(-?\d+),(-?\d+)$/.exec(e);return t?[t[1]/20,t[2]/20]:null}class i6{constructor(t){if(this.lod=t,this.gone=[],this.materials=new Map,this.stumps=null,t.prototypes?.forms&&t.group)for(const o of this.warmers())t.group.add(o)}find(t,o,a=z1,s="tree"){let r=null,n=a;for(const i of this.lod.about(t,o,a))if(!(i.kind.form.group!==s||Math.hypot(i.x-t,i.z-o)>i.r+a))for(let f=0,l=0;f<i.count;f++,l+=ae){if(!i.data[l+5])continue;const c=Math.hypot(i.data[l]-t,i.data[l+2]-o);c<n&&(n=c,r={cell:i,o:l,row:i.data.slice(l,l+ae)})}return r}erase({cell:t,o,row:a}){const s=(r,n,i)=>{for(const f of this.lod.tiles.get(t.tile)?.meshes??[]){const l=f.geometry.getAttribute("iPlace")?.data;if(!l)continue;const c=l.array;for(let h=0;h<c.length;h+=ae)Math.abs(c[h]-a[0])<.01&&Math.abs(c[h+2]-a[2])<.01&&(c[h+4]=r,c[h+5]=n,c[h+6]=i,l.addUpdateRange(h,ae),l.needsUpdate=!0)}};for(let r=4;r<7;r++)t.data[o+r]=0;s(0,0,0),this.lod.changed(),this.gone.push([a[0],a[2]]),yf()&&Mf({run:()=>{for(let r=4;r<7;r++)t.data[o+r]=a[r];s(a[4],a[5],a[6]),this.lod.changed();for(const r of this.lod.tiles.get(t.tile)?.meshes??[])r.twigs&&this.lod.loose.add(r)}})}isGone(t,o){return this.gone.some(([a,s])=>Math.abs(a-t)<.05&&Math.abs(s-o)<.05)}takeShrub(t,o,a=z1){const s=this.find(t,o,a,"shrub");if(!s)return null;const[r,n]=Eo[s.cell.kind.form.name]??[1,.5];return this.erase(s),{name:s.cell.kind.form.name,row:s.row,height:r*s.row[5],radius:n*(s.row[4]+s.row[6])/2}}shrubs(t,o,a){const s=[];for(const r of this.lod.about(t,o,a)){if(r.kind.form.group!=="shrub"||Math.hypot(r.x-t,r.z-o)>r.r+a)continue;const[n,i]=Eo[r.kind.form.name]??[1,.5];for(let f=0,l=0;f<r.count;f++,l+=ae)r.data[l+5]&&Math.hypot(r.data[l]-t,r.data[l+2]-o)<a&&s.push({name:r.kind.form.name,x:r.data[l],y:r.data[l+1],z:r.data[l+2],height:n*r.data[l+5],radius:i*(r.data[l+4]+r.data[l+6])/2,tint:[r.data[l+8],r.data[l+9],r.data[l+10]]})}return s}object(t,o,{burn:a=null,far:s=!1}={}){const r=s&&t.tiers.find(m=>m.name==="far")||t.tiers[0],n=new jo,i=o.slice();i[0]=i[1]=i[2]=0,t.models&&!t.models.includes(T5(i[3]))&&(i[3]=Al(i[3],t.models[0]));const f=Object.keys(r.geometry.attributes);for(const m of f)n.setAttribute(m,r.geometry.getAttribute(m));n.setIndex(r.geometry.index);const l=new Dr(i,ae,1);n.setAttribute("iPlace",new qo(l,4,0)),n.setAttribute("iScale",new qo(l,4,4)),n.setAttribute("iTint",new qo(l,4,8)),n.instanceCount=1;const{textures:c,uniforms:h}=this.lod.prototypes,u=t.models?"grown":t.name,d=()=>Wa({textures:c,uniforms:h,size:new ye(t.height,t.reference),range:new xe(0,0,0,0),wind:!1,gain:Wr(t.name,"near"),grove:t.grove});!a&&!this.materials.has(u)&&this.materials.set(u,d());const p=a?r6(d(),a):this.materials.get(u),v=new Ue(n,p),g=new lo;v.frustumCulled=!1,v.receiveShadow=!0,g.position.set(o[0],o[1],o[2]),g.add(v);let x=null;if(r.twigs&&h.uLeaf?.value<1&&!a){const m=u+":twigs";this.materials.has(m)||this.materials.set(m,Wa({textures:c,uniforms:h,size:new ye(t.height,t.reference),range:new xe(0,0,0,0),wind:!1,grove:t.grove,twigs:!0})),x=new Ue(n,this.materials.get(m)),x.frustumCulled=!1,x.renderOrder=3.7,g.add(x)}return g.userData.dispose=()=>{for(const m of f)n.deleteAttribute(m);n.setIndex(null),n.dispose(),g.removeFromParent(),a&&p.dispose()},g}warmers(){this.stumpMesh();const t=Object.values(this.lod.prototypes.forms).filter(o=>o.tiers?.[0]?.geometry&&Eo[o.name]);return[t.find(o=>o.models),t.find(o=>!o.models)].filter(Boolean).map(o=>{const a=new Float32Array(ae);a[4]=a[5]=a[6]=1e-4;const s=this.object(o,a,{burn:{value:new ye(0,0)}});return s.visible=!1,s})}stumpMesh(){if(!this.stumps){const t=new Je(1,1.5,1,11,1,!0).toNonIndexed(),o=new Cs(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed(),a=(f,l)=>{const c=new Float32Array(t.getAttribute(f).array.length+o.getAttribute(f).array.length);return c.set(t.getAttribute(f).array),c.set(o.getAttribute(f).array,t.getAttribute(f).array.length),new pe(c,l)},s=new we,r=t.getAttribute("position").count,n=r+o.getAttribute("position").count,i=new Float32Array(n*3);for(let f=0;f<n;f++)i.set(f<r?[.11,.09,.07]:[.46,.34,.2],f*3);s.setAttribute("position",a("position",3)),s.setAttribute("normal",a("normal",3)),s.setAttribute("color",new pe(i,3)),t.dispose(),o.dispose(),this.stumps=new mi(s,new ct({vertexColors:!0,side:Ke}),Yn),Object.assign(this.stumps,{count:0,visible:!1,frustumCulled:!1,castShadow:!0,receiveShadow:!0,name:"veg:stumps"}),this.lod.group.add(this.stumps),this.next=0}return this.stumps}stump(t,o,a){this.stumpMesh();const s=new be().makeScale(o,a,o);s.setPosition(t[0],t[1]+a*.5-.06,t[2]),this.stumps.setMatrixAt(this.next%Yn,s),this.next++,this.stumps.count=Math.min(Yn,this.next),this.stumps.visible=!0,this.stumps.instanceMatrix.needsUpdate=!0}fell(t,o,{stump:a=!0,object:s=!0,reach:r=1,burn:n=null,far:i=!1}={}){const f=this.find(t,o,r);if(!f)return null;const{row:l,cell:{kind:{form:c}}}=f,[h,u]=Eo[c.name],d=h*l[5],p=u*(l[4]+l[6])/2,v=Math.max(.07,Math.min(.75,d*.0155*(.6+.2*(l[4]+l[6])))),g=Math.min(.55,.22+v*.7);this.erase(f),a&&this.stump(l,v*1.05,g);const x=new be().compose(new _(l[0],l[1],l[2]),new j1().setFromAxisAngle(new _(0,1,0),l[3]),new _(l[4],l[5],l[6]));return{species:c.name,form:c.name,height:d,radius:p,trunk:v,matrix:x,tint:[l[8],l[9],l[10]],object:s?this.object(c,l,{burn:n,far:i}):null,row:l}}dispose(){for(const t of this.materials.values())t.dispose();this.stumps?.dispose(),this.stumps?.geometry.dispose(),this.stumps?.material.dispose()}}const ta=(e,t,o)=>{const a=Math.min(1,Math.max(0,(o-e)/(t-e)));return a*a*(3-2*a)};function T1(e,t,{autumn:o,leaf:a,bloom:s}){const r=Math.floor(e);let n=e-r;if(r<1)return 1;n-=.35*(1-ta(0,.1,n));const i=ta(6,22,t)-.5,f=Math.min(1,Math.max(0,n-i*.09+(r===4?.155:r===6?-.04:0)))*.66;let l=Math.max(1-ta(f,f+.34,1-a),.2*ta(.3,.7,a));return r===4&&(l=Math.max(l,.42*ta(.7,.8,n-.2*ta(7,15,t))*ta(.6,1,o))),r===7&&(l=Math.max(l,.45)),r===8&&(l=Math.max(l,.94-.3*n)),(r===5||r===6)&&(l=Math.max(l,s*.85)),l}const bo=32,R1=(e,t)=>e*1000003+t,L1=24,ur=70,C1=3.7,l6=.7,c6=.45;function Cr(e){for(const t of Object.keys(e.attributes))!e.getAttribute(t).isInterleavedBufferAttribute&&!e.getAttribute(t).isInstancedBufferAttribute&&e.deleteAttribute(t);e.setIndex(null),e.dispose()}function F1(e,t,o,a){["iPlace","iScale","iTint"].forEach((s,r)=>e.setAttribute(s,new qo(t,4,a*ae+r*4))),e.setAttribute("iForm",new qo(o,1,a))}class pr{constructor(t,o,a,{shadow:s=null,prepass:r=null,order:n=2,name:i=""}={}){this.base=o,this.count=0,this.mesh=new Ue(new jo,a),Object.assign(this.mesh,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:i,castShadow:!!s,receiveShadow:!s,renderOrder:n}),r&&(this.first=new Ue(this.mesh.geometry,r),Object.assign(this.first,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:i+":depth",renderOrder:1}),t.add(this.first)),this.allocate(128),s&&(this.mesh.customDepthMaterial=s,this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count},this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0},this.mesh.blank=()=>!0),t.add(this.mesh)}allocate(t){const o=this.data,a=new jo;this.capacity=t,this.data=new Float32Array(t*ae),o&&this.data.set(o);for(const s of Object.keys(this.base.attributes))a.setAttribute(s,this.base.getAttribute(s));a.setIndex(this.base.index),this.buffer=new Dr(this.data,ae,1),this.buffer.setUsage(sn),this.buffer.onUpload(function(){this.clearUpdateRanges()}),this.firstDirty=1/0,this.endDirty=0,a.setAttribute("iPlace",new qo(this.buffer,4,0)),a.setAttribute("iScale",new qo(this.buffer,4,4)),a.setAttribute("iTint",new qo(this.buffer,4,8)),a.instanceCount=0,Cr(this.mesh.geometry),this.mesh.geometry=a,this.first&&(this.first.geometry=a)}push(t,o){this.count===this.capacity&&this.allocate(this.capacity*2);const a=this.data,s=this.count++*ae;let r=0;for(;r<ae&&a[s+r]===t[o+r];)r++;if(r!==ae)for(s<this.firstDirty&&(this.firstDirty=s),this.endDirty=s+ae;r<ae;r++)a[s+r]=t[o+r]}flush(t){const o=this.mesh.geometry;if(this.mesh.visible=this.count>0&&this.base.index?.count!==0,this.first&&(this.first.visible=this.mesh.visible),o.instanceCount=t?this.count:0,!this.endDirty)return;const a=this.buffer.updateRanges[0];if(a){const s=Math.max(this.endDirty,a.start+a.count);a.start=Math.min(this.firstDirty,a.start),a.count=s-a.start}else this.buffer.addUpdateRange(this.firstDirty,this.endDirty-this.firstDirty);this.buffer.needsUpdate=!0,this.firstDirty=1/0,this.endDirty=0}}class Lp{constructor({scene:t,prototypes:o,shadows:a=!0,early:s=!1,farShadow:r=!0}){this.prototypes=o,this.scene=t,this.shadows=a,this.farShadow=r,this.environment=null,this.group=new lo,this.group.name="vegetation",this.group.matrixAutoUpdate=!1,t.add(this.group),this.bare=new lo,this.bare.name="vegetation bare",this.bare.matrixAutoUpdate=!1,this.tiles=new Map,this.owed=[],this.last={},this.still=0,this.day=null,this.loose=new Set,this.late=new Set,this.arriving=new Map,this.cells=[],this.places=new Float64Array(0),this.placed=null,this.close=[],this.closeAt=new _(1/0),this.edits=0,this.chosen={edits:-1,numbers:new Float64Array(37)},this.squares=new Map,this.serial=0,this.frustum=new yi,this.matrix=new be,this.sphere=new da,this.buckets=Array.from({length:L1},()=>[]),this.setImpostorEarly(s),this.kinds={};const n=new Map,i=new Map,f=o.impostor.layers??=new Map;this.layers=f;for(const l of Object.values(o.forms)){const c=l.tiers.at(-1);n.has(l.tiers)||n.set(l.tiers,l.tiers.map(h=>{const u=`veg:${l.models?"grown":l.name}:${h.name}`,d=new pr(this.group,h.geometry,h.material,{prepass:h.prepass,name:u});return h.bark&&(d.bark=new pr(this.bare,h.bark.geometry,h.bark.material,{name:u+":bark"}),d.twigs=new pr(this.bare,h.twigs.geometry,h.twigs.material,{order:C1+.01,name:u+":twigs"})),d})),this.kinds[l.name]={form:l,reach:c.range.w,pools:n.get(l.tiers),shadow:a&&l.shadow?i.get(l.shadow)??new pr(this.group,l.shadow.geometry,c.material,{shadow:l.shadow.depth,name:`veg:${l.models?"grown":l.name}:shadow`}):null},this.kinds[l.name].shadow&&i.set(l.shadow,this.kinds[l.name].shadow)}this.pools=[...n.values()].flat().flatMap(l=>l.bark?[l,l.bark,l.twigs]:[l]),this.casters=[...i.values()],this.quad=new Vo(1,1),this.stats={cells:0,instances:0,ms:0},this.felling=new i6(this)}modelFor(t,o,a){const{models:s}=t,r=s[al(Math.round(o*20),Math.round(a*20),311)%s.length];return t.group!=="shrub"&&!this.layers.has(r)&&(this.layers.set(r,this.prototypes.impostor.atlas.used+this.owed.length),this.owed.push(r)),r}bakeOwed(){this.owed.length&&this.prototypes.impostor.bake(this.owed.splice(0))}settle(t,o,a){if(!t.models)return this.prototypes.impostor.index[t.name];const s=this.modelFor(t,o[a],o[a+2]);return o[a+3]=Al(o[a+3],s),this.layers.get(s)}addTile(t,o){this.removeTile(t);const a=new Map,s=[],r=[],n=[];for(const{kind:l,count:c,data:h}of o){const u=h.slice(0,c*ae);let d=c;if(l===a6){const M=new Uint8Array(d);for(let S=0,A=0;S<d;S++,A+=ae)M[S]=this.settle(this.kinds[xr[u[A+7]]].form,u,A);n.push({layers:M,data:u,count:d});continue}const p=l.replace(/^veg:/,""),v=this.kinds[p];if(!v)continue;if(this.felling.gone.length){d=0;for(let M=0,S=0;M<c;M++,S+=ae)this.felling.isGone(u[S],u[S+2])||u.copyWithin(ae*d++,S,S+ae)}const{tint:g,group:x,models:m}=v.form,b=x==="tree"?new Uint8Array(d):null;let w=a.get(p),y=null;w||a.set(p,w=new Map);for(let M=0,S=0;M<d;M++,S+=ae){const A=R1(Math.floor(u[S]/bo),Math.floor(u[S+2]/bo));if(y?.square!==A&&!(y=w.get(A))&&(w.set(A,y={kind:v,rows:[],square:A}),s.push(y)),g)for(let k=0;k<3;k++)u[S+8+k]*=g[k];y.rows.push(u,S),b?b[M]=this.settle(v.form,u,S):m&&this.settle(v.form,u,S)}b&&d&&r.push({layers:b,data:u,count:d})}this.bakeOwed();const i=[];for(const{kind:l,rows:c,square:h}of s){const u=c.length/2,d=new Float32Array(u*ae),{form:p}=l;let v=1/0,g=1/0,x=1/0,m=-1/0,b=-1/0,w=-1/0,y=0;for(let k=0;k<u;k++){const z=c[k*2],T=c[k*2+1],R=k*ae;for(let E=0;E<ae;E++)d[R+E]=z[T+E];const C=d[R],P=d[R+1],O=d[R+2],B=p.height*d[R+5],L=B*.8+2;v=Math.min(v,C-L),m=Math.max(m,C+L),g=Math.min(g,O-L),b=Math.max(b,O+L),x=Math.min(x,P-1),w=Math.max(w,P+(B+1)),y=Math.max(y,this.stretch(p,d[R+5]))}const M=(v+m)/2,S=(x+w)/2,A=(g+b)/2;i.push({tile:t,kind:l,data:d,count:u,x:M,y:S,z:A,r:Math.hypot(m-M,w-S,b-A),reach:l.reach*y,square:h,serial:this.serial++})}this.cells.push(...i),this.changed();for(const l of i){const c=this.squares.get(l.square);c?c.push(l):this.squares.set(l.square,[l])}const f=[];r.length&&f.push(this.impostors(t,r,this.prototypes.impostor.material)),n.length&&f.push(this.impostors(t,n,this.prototypes.impostor.farMaterial)),this.tiles.set(t,{meshes:f})}changed(){this.edits++}stretch(t,o){return Math.min(1.3,Math.max(.5,t.height*o/t.reference))}external(){return{lod:this,add:(t,o)=>{const a=this.arriving.get(t);a?a.push(o):this.arriving.set(t,[o])},remove:t=>{this.arriving.delete(t),this.removeTile(t)}}}impostors(t,o,a){const s=o.reduce((M,S)=>M+S.count,0),r=new jo;let{data:n,layers:i}=o[0];if(o.length>1||n.length!==s*ae){n=new Float32Array(s*ae),i=new Uint8Array(s);let M=0;for(const S of o)n.set(S.data.subarray(0,S.count*ae),M*ae),i.set(S.layers.subarray(0,S.count),M),M+=S.count}const f=this.prototypes.impostor.atlas?.forms;let l=12,c=1/0,h=1/0,u=1/0,d=-1/0,p=-1/0,v=-1/0;for(let M=0,S=0;M<s;M++,S+=ae){const A=n[S],k=n[S+2],z=f?.[i[M]];let T=n[S+1],R=T+40;if(z){const C=z.x*n[S+5]*.5,P=z.y*Math.max(n[S+4],n[S+6])*1.04;l=Math.max(l,Math.sqrt(C*C+2*P*P)),T+=C,R=T}c=Math.min(c,A),d=Math.max(d,A),u=Math.min(u,k),v=Math.max(v,k),h=Math.min(h,T),p=Math.max(p,R)}const g=new tc(new _(c,h,u),new _(d,p,v));r.setIndex(this.quad.index),r.setAttribute("position",this.quad.getAttribute("position")),r.setAttribute("normal",this.quad.getAttribute("normal")),r.setAttribute("uv",this.quad.getAttribute("uv"));const x=new Dr(n,ae,1),m=new Dr(i,1,1);F1(r,x,m,0),r.instanceCount=s,r.boundingBox=g.expandByScalar(l),r.boundingSphere=g.getBoundingSphere(new da);const b=new Ue(r,a),w=a===this.prototypes.impostor.material;Object.assign(b,{matrixAutoUpdate:!1,receiveShadow:w||this.farShadow,castShadow:this.shadows&&w,renderOrder:w?-1:3,name:`veg:impostor:${t}`}),b.customDepthMaterial=this.prototypes.impostor.shadow,this.group.add(b);const{twigMaterial:y}=this.prototypes.impostor;if(w&&y){const M=new jo,S=b.twigs=new Ue(M,y);M.setIndex(r.index);for(const A of["position","normal","uv"])M.setAttribute(A,r.getAttribute(A));M.boundingBox=r.boundingBox,M.boundingSphere=r.boundingSphere,Object.assign(S,{matrixAutoUpdate:!1,visible:!1,renderOrder:C1,name:`veg:twigs:${t}`}),this.bare.add(S),b.leafy=s,b.onBeforeShadow=()=>{r.instanceCount=s},b.onBeforeRender=()=>{r.instanceCount=b.leafy},b.blank=()=>!b.leafy,this.part(b,this.day)}return b}part(t,o){const{iPlace:{data:a},iForm:{data:s}}=t.geometry.attributes,{array:r}=a,{array:n}=s,i=n.length;let f=0,l=0;if(o){const h=this.prototypes.impostor.atlas.forms,u=new Uint8Array(i);for(let d=0,p=0;d<i;d++,p+=ae){const v=h[n[d]],g=T1(r[p+11],Gs*v.x*r[p+5]/v.z,o);u[d]=g>=c6?0:g>0?1:2,u[d]?u[d]===2&&l++:f++}if(f<i&&l<i&&u.some((d,p)=>p&&d<u[p-1])){const d=r.slice(),p=n.slice(),v=[0,f,i-l];for(let g=0;g<i;g++){const x=v[u[g]]++;n[x]=p[g],r.set(d.subarray(g*ae,(g+1)*ae),x*ae)}a.clearUpdateRanges(),a.addUpdateRange(0,r.length),a.needsUpdate=s.needsUpdate=!0}}t.leafy=i-l,o?this.loose.delete(t):this.loose.add(t);const{geometry:c}=t.twigs;F1(c,a,s,f),c.instanceCount=i-f}follow(t){const o=t.uAutumn.value,a=t.uLeaf.value,s=t.uBloom.value,{last:r}=this;if(r.autumn!==o||r.leaf!==a||r.bloom!==s){if(this.last={autumn:o,leaf:a,bloom:s},this.still=0,this.day){this.day=null;for(const{meshes:i}of this.tiles.values())for(const f of i)f.twigs&&this.part(f,null)}return}if(this.still<20&&++this.still<20)return;this.day=r;let n=6;for(const i of this.loose){if(!n--)return;this.part(i,r)}}season(){this.bare.parent||this.group.add(this.bare)}removeTile(t){const o=this.tiles.get(t);if(!o)return;for(const s of o.meshes)this.group.remove(s),s.twigs&&(this.bare.remove(s.twigs),Cr(s.twigs.geometry),this.loose.delete(s)),Cr(s.geometry);this.tiles.delete(t);const a=[];for(const s of this.cells){if(s.tile!==t){a.push(s);continue}const r=this.squares.get(s.square);r.splice(r.indexOf(s),1),r.length||this.squares.delete(s.square)}this.cells=a,this.changed()}about(t,o,a){const s=[],r=a+.01,n=Math.floor((t+r)/bo),i=Math.floor((o+r)/bo);for(let f=Math.floor((t-r)/bo);f<=n;f++)for(let l=Math.floor((o-r)/bo);l<=i;l++){const c=this.squares.get(R1(f,l));c&&s.push(...c)}return s.sort((f,l)=>f.serial-l.serial)}setImpostorEarly(t){this.early=!!t;for(const o of[this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]){const a={...o.defines};this.early?a.VEG_EARLY="":delete a.VEG_EARLY,o.defines=a,o.needsUpdate=!0}}setFarShadow(t){this.farShadow=!!t;const o=this.prototypes.impostor.farMaterial;for(const a of this.tiles.values())for(const s of a.meshes)s.material===o&&(s.receiveShadow=this.farShadow)}setHorizon(t,o){this.prototypes.uniforms.uHorizon.value.set(t,o)}setFarLimit(t,o){this.prototypes.uniforms.uFarLimit.value.set(t,o)}setShown(t,o,a){const{uShown:s,uShownAt:r,uShownSpan:n}=this.prototypes.impostor.farMaterial.userData.uniforms??{};s&&(s.value=t,r.value=o,n.value=a)}setLate(t){this.late=t}setSun(t){this.prototypes.uniforms.uSun.value.copy(t).normalize()}measureSky(){const{scene:t,prototypes:{renderer:o,uniforms:a}}=this;this.environment=t.environment,this.intensity=t.environmentIntensity,t.environment&&o6(o,t,a)}update(t,o=0){for(const[w,y]of this.arriving)this.addTile(w,y);this.arriving.clear(),(this.scene.environment!==this.environment||this.scene.environmentIntensity!==this.intensity)&&this.measureSky();const a=performance.now(),{uniforms:s}=this.prototypes,r=s.uEye.value;t.updateMatrixWorld(),r.setFromMatrixPosition(t.matrixWorld);const n=s.uLeaf?.value<1;n&&this.season(),(n||this.day)&&this.follow(s);{const{renderer:w}=this.prototypes;w&&s.uPixel&&(s.uPixel.value=2/(t.projectionMatrix.elements[5]*w.getDrawingBufferSize(this.drawn??=new ye).y))}this.bare.visible=n;const i=s.uHorizon?.value,f=s.uFarLimit?.value;if(i&&f)for(const[w,y]of this.tiles)for(const M of y.meshes){const S=M.material===this.prototypes.impostor.farMaterial,{center:A,radius:k}=M.geometry.boundingSphere,z=A.x-r.x,T=A.z-r.z,R=Math.sqrt(z*z+T*T);M.twigs&&(M.twigs.visible=n&&M.twigs.geometry.instanceCount>0&&R-k<=i.y),M.visible=M.castShadow||(S?(R+k>=i.x||this.late.has(w))&&R-k<=f.y:R-k<=i.y)}if(s.uTime.value=o%3600,!this.moved(t,s)){for(const w of this.pools)w.flush(!0);for(const w of this.casters)w.flush(!1);this.stats.ms=performance.now()-a;return}this.matrix.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.matrix,t.coordinateSystem,t.reversedDepth);const{sphere:l,frustum:c,buckets:h}=this;for(const w of this.pools)w.count=0;for(const w of this.casters)w.count=0;for(const w of h)w.length=0;let u=0,d=0;const p=n&&{autumn:s.uAutumn.value,leaf:s.uLeaf.value,bloom:s.uBloom.value},{x:v,y:g,z:x}=r,{cells:m}=this,b=this.place();for(const w of this.near(b,r)){const y=w*4,M=b[y]-v,S=b[y+1]-g,A=b[y+2]-x,k=M*M+S*S+A*A;if(k>b[y+3])continue;const z=m[w],T=Math.sqrt(k)-z.r;z.kind.shadow&&T<ur&&this.castFrom(z,r),!(T>z.reach)&&(l.center.set(z.x,z.y,z.z),l.radius=z.r,c.intersectsSphere(l)&&h[Math.min(L1-1,Math.max(0,T/14|0))].push(z))}for(const w of h)for(const y of w){const{data:M,count:S,kind:{form:A,pools:k}}=y,z=A.tiers;d++;for(let T=0,R=0;T<S;T++,R+=ae){const C=M[R]-r.x,P=M[R+1]-r.y,O=M[R+2]-r.z,B=p&&k[0].bark?T1(M[R+11],A.height*M[R+5],p):1,L=A.height*M[R+5]/A.reference,E=Math.sqrt(C*C+P*P+O*O)/(L<.5?.5:L>1.3?1.3:L);for(let U=0;U<z.length;U++){const G=z[U].range;E>=G.x&&(E<G.w||G.x<G.y&&E===G.w)&&((B<=0?k[U].bark:k[U]).push(M,R),B<l6&&k[U].twigs.push(M,R),u++)}}}for(const w of this.pools)w.flush(!0);for(const w of this.casters)w.flush(!1);this.stats.cells=d,this.stats.instances=u,this.stats.ms=performance.now()-a}moved(t,{uAutumn:o,uLeaf:a,uBloom:s}){const{chosen:r,edits:n}=this,{numbers:i}=r,f=t.matrixWorld.elements,l=t.projectionMatrix.elements;let c=r.edits===n;r.edits=n;const h=(u,d)=>{i[u]!==d&&(i[u]=d,c=!1)};for(let u=0;u<16;u++)h(u,f[u]),h(16+u,l[u]);return h(32,t.coordinateSystem),h(33,t.reversedDepth?1:0),h(34,o?.value??0),h(35,a?.value??1),h(36,s?.value??0),!c}near(t,o){if(this.closeAt.distanceToSquared(o)<=bo*bo)return this.close;const{close:a,cells:s}=this,{x:r,y:n,z:i}=o;let f=0;for(let l=0,c=0;l<s.length;l++,c+=4){const h=t[c]-r,u=t[c+1]-n,d=t[c+2]-i,p=Math.sqrt(t[c+3])+bo+.01;h*h+u*u+d*d<=p*p&&(a[f++]=l)}return a.length=f,this.closeAt.copy(o),a}place(){const{cells:t}=this;if(this.placed===t&&this.placedCount===t.length)return this.places;this.places.length<t.length*4&&(this.places=new Float64Array(t.length*6));const o=this.places;return t.forEach((a,s)=>{const r=Math.max(a.reach,a.kind.shadow?ur:0)+a.r;o[s*4]=a.x,o[s*4+1]=a.y,o[s*4+2]=a.z,o[s*4+3]=r*r*1.000001}),this.placed=t,this.placedCount=t.length,this.closeAt.x=1/0,o}castFrom(t,o){const{data:a,count:s,kind:r}=t;for(let n=0,i=0;n<s;n++,i+=ae){const f=a[i]-o.x,l=a[i+1]-o.y,c=a[i+2]-o.z;f*f+l*l+c*c<ur*ur&&r.shadow.push(a,i)}}hide(t){const o=n6(t),a=o&&this.felling.find(o[0],o[1],.2);return a&&this.felling.erase(a),!!a}fell(t,o,a){return this.felling.fell(t,o,a)}takeShrub(t,o,a){return this.felling.takeShrub(t,o,a)}shrubs(t,o,a){return this.felling.shrubs(t,o,a)}resetFelled(){this.changed(),this.felling.gone.length=0,this.felling.stumps&&(this.felling.stumps.count=this.felling.next=0,this.felling.stumps.visible=!1)}dispose(){this.felling.dispose();for(const t of[...this.tiles.keys()])this.removeTile(t);for(const t of[...this.pools,...this.casters])Cr(t.mesh.geometry);this.quad.dispose(),this.group.removeFromParent()}}const f6={lawn:1,rough:2,woodland:3,"woodland floor":3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0},ze=128,et=2,h6=16,N1=.6,Zn=255,so=4,oa=32,d6=15,u6=4,D1={high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3e3,segments:1,width:1.5}],balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}]},Dt=(e,t)=>(e%t+t)%t,p6=`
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
  ivec2 a=ivec2(mod(i,${ze}.)),b=ivec2(mod(i+1.,${ze}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
// rgb: the turf's colour, a: how much it lies under crowns
vec4 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${ze/2}.)),b=ivec2(mod(i+1.,${ze/2}.));
  return mix(mix(texelFetch(uTint,a,0),texelFetch(uTint,ivec2(b.x,a.y),0),f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0),texelFetch(uTint,b,0),f.x),f.y);
}
${Jc}
uniform vec3 uRest;uniform vec4 uWild;uniform float uDay;
${dh}${x2}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassCell(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${et}.),${ze*et}.)),0).r*255.+.5);}
// 16 and up: a lawn, 48 numbers to a class, and whose it is (lawn-shade.js) in what is left over.
int grassClass(vec2 p) {int k=grassCell(p);return k<16 || k>=160?k:k<64?1:k<112?6:8;}
`,v6=`
vec2 grassAt=blade.xy-.5;
grassAt=vec2(iPatch.z*grassAt.x-iPatch.w*grassAt.y,iPatch.w*grassAt.x+iPatch.z*grassAt.y);
vec2 grassXZ=iPatch.xy+grassAt*uReach.x;
float grassGround=grassHeight(grassXZ);
// A blade that will have no width (past its own reach, or on what grows nothing) is dropped before any of its work: the same picture.
float grassFar=distance(uEye,vec3(grassXZ.x,grassGround,grassXZ.y)),grassLimit=uReach.y*(1.-.6*blade.z);
if (grassFar>=grassLimit) {gl_Position=vec4(2.,2.,2.,1.);return;}
int grassKind=grassClass(grassXZ);float grassLot=-1.;
if (grassKind==0) {gl_Position=vec4(2.,2.,2.,1.);return;}
// A cover cell is half a metre wide. Its centre may be lawn even when
// the blade is on a curb. Check adjacent cell centres at close range.
if (grassFar<16.+6.*blade.w) {
  vec2 stepToEdge=sign(fract(grassXZ*${et}.)-.5)*.5;
  if (grassClass(grassXZ+vec2(stepToEdge.x,0.))==0 || grassClass(grassXZ+vec2(0.,stepToEdge.y))==0) {
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
}
// Where kinds of cover meet, each blade asks a little way off, by noise at the scale of tufts: the border frays blade by blade.
// What grows nothing (paving, beds, anything standing on the ground) is asked exactly, so no blade crosses onto it.
if (grassKind>0) {
  vec2 grassOff=grassXZ+(vec2(grassNoise(grassXZ*1.3),grassNoise(grassXZ*1.3+17.))-.5)*1.1+(vec2(grassHash(grassXZ*5.1),grassHash(grassXZ*5.7+3.))-.5)*.35;
  int grassNear=grassClass(grassOff),grassWhose=grassCell(grassOff);
  if (grassWhose>=16 && grassWhose<160) grassLot=float((grassWhose-16)%48);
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
vec4 grassTone=grassTint(grassXZ),lawn=vec4(0.);
// In a lawn some of the blades are something else: 1 a head of clover, 2 a dandelion, 3 a fallen leaf lying on the grass.
int grassOther=0;
if (grassFar<34. && (grassKind==1 || grassKind==6 || grassKind==8)) {
  lawn=lawnMix(grassXZ*uAnchor.xy+uAnchor.zw,grassTone.a,grassLot)*(1.-smoothstep(24.,34.,grassFar));
  float pick=fract(grassSeed*61.7+grassRand*7.);
  vec2 heads=lawnBloom(uDay);
  if (pick<.05*lawn.x*heads.x) grassOther=1;
  else if (pick>1.-.0075*heads.y*(.1+.9*lawn.z)*smoothstep(.4,.62,grassPatchy)) grassOther=2;
  if (uLitter>.01 && fract(pick*17.3)<uLitter*lawnLeaves(grassLot)*(.03+(.3*grassTone.a))) grassOther=3;
  if (grassRand<lawn.y*.8) grassTall*=.35;
  grassTall*=1.-.22*lawn.x+.18*lawn.z*(grassPatchy-.3);
  grassThick*=1.+.9*lawn.x;
  // Cut to its owner's height; where it is let go it stands in tufts, where it is worn out little stands at all.
  grassTall*=lawnCut(grassLot)*(grassLot>=27. && grassLot<36.?mix(.55,1.5,smoothstep(.25,.75,grassPatchy)):1.);
  if (grassLot>=36. && grassRand<.35+.6*lawn.y) grassTall*=.3;
}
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
if (grassOther>0) {
  // The same three corners, laid out flat about the head and no smaller than can be seen.
  float size=(grassOther==1?.021:grassOther==2?.036:mix(.03,.052,grassRand))*mix(1.,uWidth,.5)*grassKeep*(1.+grassFar*.02);
  vec2 at=vec2(position.x*(grassOther==3?.7:1.),t*.87-.29)*size;
  transformed=vec3(grassXZ.x,grassGround+(grassOther==3?.7*grassTall+.008:grassTall*1.15+.018),grassXZ.y);
  transformed.xz+=grassFace*at.x+grassLean*at.y;
  transformed.y+=(at.y*(grassRand-.5)+at.x*(grassSeed-.5))*(grassOther==3?2.2:.7);
}
// Use the same tufts for colour and growth. As individual blades shrink
// below a pixel, retain the tuft colour and lose their lighting contrast.
float grassDetail=1.-smoothstep(uReach.y*.22,uReach.y*.77,grassFar);
float grassRest=lawnRest(grassLot,uDormant);
float grassDrift=mix(grassClump,grassPatchy,.57);
if (grassLot>=0.) grassTone.rgb*=lawnTone(grassLot,grassRest)*(1.+lawnStripe(grassXZ*uAnchor.xy+uAnchor.zw,grassLot,normalize(uEye.xz-grassXZ+1e-3),.01)*(1.-.6*grassRest));
vec3 grassBase=grassTone.rgb*(1.+.32*grassDetail*(grassHash(grassXZ*3.1)-.5));
grassBase*=mix(vec3(1.18,1.055,.83),vec3(.87,.97,.96),grassDrift);
grassBase*=1.+vec3(.22,.1,-.18)*step(.9,grassSeed)*grassDetail;
grassBase*=mix(vec3(1.),vec3(.72,.97,.84),lawn.x*.85);
grassBase=mix(grassBase,vec3(.21,.185,.115),lawn.y*(.3+.5*grassRand));
// Tall grass that is still growing is green to the tips; the straw comes with the autumn (below).
if (grassKind==2) grassBase*=mix(vec3(.8,1.04,.72),vec3(1.),uWild.a);
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.081,.114,.046),.6);
// At rest through winter, the dry and thin first (as ground-materials.js does to the turf), the tips before the roots; tall grass dead and tan.
float grassTip=mix(.62,t,grassDetail);
if (uDormant>0. || uWild.a>0.) {
  bool grassMown=grassKind==1 || grassKind==6 || grassKind==8;
  float grassRich=clamp(.35+(grassPatchy-.5)*.7,0.,1.),grassGone=grassRest*(1.+(grassTip-.62)*.4);
  float grassDry=grassMown?smoothstep(0.,.3+.27*grassRich,grassGone)*(1.-.25*grassRich):uWild.a*mix(.92,.6,grassRich*(1.-t));
  grassBase=mix(grassBase,(grassMown?uRest:uWild.rgb)*mix(.8,1.18,grassRand),clamp(grassDry,0.,1.));
}
// Sheltered roots and straw-coloured tips. Interpolate the finished tint
// across the blade, and tilt the lighting gently with its resting lean.
vGrass=grassBase*mix(vec3(.59,.65,.6),vec3(1.29,1.22,1.09),grassTip);
if (grassOther==1) vGrass=vec3(.42,.41,.35);
else if (grassOther==2) vGrass=vec3(.62,.43,.03);
else if (grassOther==3) vGrass=(grassSeed<.4?vec3(.25,.13,.045):grassSeed<.75?vec3(.29,.2,.07):vec3(.135,.083,.042))*mix(.75,1.15,grassRand);
vec2 grassTilt=grassLean*grassDetail*(.09+.18*grassTall);
vec3 objectNormal=vec3(grassTilt.x,1.,grassTilt.y);
`;function Cp({world:e,quality:t="balanced",uniforms:o={}}={}){const a=new lo;a.name="grass";const s=new Float32Array(ze*ze),r=new Uint8Array((ze*et)**2),n=new Float32Array((ze/2)**2*4),i=(D,F,W,V)=>{const I=new co(D,F,F,W,V);return I.magFilter=I.minFilter=Xe,I.needsUpdate=!0,I},f=i(s,ze,Nr,pa),l=i(r,ze*et,Nr,W1),c=i(n,ze/2,ht,pa),h={uHeight:{value:f},uCover:{value:l},uTint:{value:c},uEye:{value:new _},uTime:{value:0},...Xc,uRest:ee.uRest,uWild:ee.uWild,uDay:ee.uDay,uLitter:ee.uLitter,uAnchor:Ko,...o},u=e.heightAt??((D,F)=>e.groundAt?.(D,F)?.y??0),d=(D,F)=>e.tintAt?.(D,F)??[.11,.16,.05],p=(D,F)=>{const W=d(D,F);return Array.isArray(W)?W:W.tint??W.color},v=e.grassClass??((D,F)=>{const W=d(D,F),V=Array.isArray(W)?W[3]:W.class??W.cls;return V==null?null:typeof V=="number"?V:f6[V]??0}),g=(D,F)=>(e.clearanceAt?.(D,F)??1)<.12?0:v(D,F)??e.coverAt?.(D,F)??1,x=D1[t].map((D,F)=>g6(D,F,h));for(const D of x)a.add(D.mesh);let m=null;const b={read:0,forced:0,fresh:0,stale:0};let w=1/0;const y=(D,F)=>{s[Dt(F,ze)*ze+Dt(D,ze)]=u(D+.5,F+.5)},M=(D,F)=>{r[Dt(F,ze*et)*ze*et+Dt(D,ze*et)]=g((D+.5)/et,(F+.5)/et)},S=(D,F)=>{const W=p((D+.5)*2,(F+.5)*2);n.set([W[0],W[1],W[2],W[4]??0],(Dt(F,ze/2)*ze/2+Dt(D,ze/2))*4)},A=[{fill:y,per:1,side:ze,map:f},{fill:M,per:et,side:ze*et,map:l,unread:!0},{fill:S,per:.5,side:ze/2,map:c}].map(D=>({...D,fresh:[],stale:[]})),k=Math.max(...D1[t].map(D=>D.radius)),z=k+3.5,T=(D,F)=>[Math.floor(F[0]*D.per)-D.side/2,Math.floor(F[1]*D.per)-D.side/2],R=(D,F)=>{if(!D.unread)return;const W=D.side,V=Dt(F[0],W),I=F[1]-F[0];for(let Y=F[2];Y<F[3];Y++){const H=Dt(Y,W)*W;V+I<=W?r.fill(Zn,H+V,H+V+I):(r.fill(Zn,H+V,H+W),r.fill(Zn,H,H+V+I-W))}},C=(D,F,W=!0)=>{if(F[0]>=F[1]||F[2]>=F[3])return;const V=8*D.per;if(F[1]-F[0]>V&&F[3]-F[2]>V){for(let H=F[2];H<F[3];H+=V)for(let Q=F[0];Q<F[1];Q+=V)C(D,[Q,Math.min(F[1],Q+V),H,Math.min(F[3],H+V)],!1);return}R(D,F);const I=W&&D.fresh.at(-1),Y=(H,Q,Z,ne)=>Q-H<=V||ne-Z<=V;I&&I[0]===F[0]&&I[1]===F[1]&&(I[3]===F[2]||I[2]===F[3])&&Y(I[0],I[1],Math.min(I[2],F[2]),Math.max(I[3],F[3]))?(I[2]=Math.min(I[2],F[2]),I[3]=Math.max(I[3],F[3])):I&&I[2]===F[2]&&I[3]===F[3]&&(I[1]===F[0]||I[0]===F[1])&&Y(Math.min(I[0],F[0]),Math.max(I[1],F[1]),I[2],I[3])?(I[0]=Math.min(I[0],F[0]),I[1]=Math.max(I[1],F[1])):D.fresh.push(F)},P=(D,F,W)=>{const[V,I]=T(D,W),Y=D.side,H=F&&T(D,F);if(H&&H[0]===V&&H[1]===I)return;const Q=$=>($[0]=Math.max($[0],V),$[1]=Math.min($[1],V+Y),$[2]=Math.max($[2],I),$[3]=Math.min($[3],I+Y),$[0]<$[1]&&$[2]<$[3]);if(!H||Math.abs(V-H[0])>=Y||Math.abs(I-H[1])>=Y){D.fresh=[],D.stale=[],C(D,[V,V+Y,I,I+Y]);return}D.fresh=D.fresh.filter(Q),D.stale=D.stale.filter(Q);const[Z,ne]=H;V>Z?C(D,[Z+Y,V+Y,I,I+Y]):V<Z&&C(D,[V,Z,I,I+Y]);const ge=Math.max(V,Z),Qe=Math.min(V,Z)+Y;I>ne?C(D,[ge,Qe,ne+Y,I+Y]):I<ne&&C(D,[ge,Qe,I,ne])},O=(D,F,W,V,I,Y,H,Q)=>{let Z=0;const ne=Math.floor(W),ge=Math.floor(V),Qe=I*I;for(let $=0;$<F.length;$++){const Me=F[$];Me[1]-Me[0]>=Me[3]-Me[2]?ge>Me[2]&&ge<Me[3]-1&&(F.push([Me[0],Me[1],ge+1,Me[3]]),Me[3]=ge+1):ne>Me[0]&&ne<Me[1]-1&&(F.push([ne+1,Me[1],Me[2],Me[3]]),Me[1]=ne+1)}for(;;){let $=null,Me=0,Lt=1/0;for(const ue of F){if(ue[0]>=ue[1]||ue[2]>=ue[3])continue;let Ao,qt;if(ue[1]-ue[0]>=ue[3]-ue[2]){qt=Math.abs(ue[2]+.5-V)<=Math.abs(ue[3]-.5-V)?ue[2]:ue[3]-1;const Yo=W<ue[0]?ue[0]-W:W>ue[1]?W-ue[1]:0,Zo=qt+.5-V;Ao=Yo*Yo+Zo*Zo}else{qt=Math.abs(ue[0]+.5-W)<=Math.abs(ue[1]-.5-W)?ue[0]:ue[1]-1;const Yo=V<ue[2]?ue[2]-V:V>ue[3]?V-ue[3]:0,Zo=qt+.5-W;Ao=Zo*Zo+Yo*Yo}Ao<Lt&&(Lt=Ao,$=ue,Me=qt)}if(!$||Lt>=Qe&&Z>=Y&&performance.now()>=H||performance.now()>=Q)break;let Ct;if($[1]-$[0]>=$[3]-$[2]){for(let ue=$[0];ue<$[1];ue++)D.fill(ue,Me);Ct=$[1]-$[0],Me===$[2]?$[2]++:$[3]--}else{for(let ue=$[2];ue<$[3];ue++)D.fill(Me,ue);Ct=$[3]-$[2],Me===$[0]?$[0]++:$[1]--}Z+=Ct,Lt<Qe&&(b.forced+=Ct)}for(let $=F.length-1;$>=0;$--)(F[$][0]>=F[$][1]||F[$][2]>=F[$][3])&&F.splice($,1);return Z&&(D.map.needsUpdate=!0),b.read+=Z,Z},B=new Float32Array(oa*oa).fill(NaN),L=new Int32Array(oa*oa*2),E=(D,F)=>{const W=Dt(F,oa)*oa+Dt(D,oa);return(Number.isNaN(B[W])||L[W*2]!==D||L[W*2+1]!==F)&&(B[W]=u(D*so,F*so),L[W*2]=D,L[W*2+1]=F),B[W]},U=(D,F)=>{if(F<d6)return z;const W=Math.floor(D.x/so),V=Math.floor(D.z/so),I=Math.ceil(k/so);let Y=0;for(let H=V-I;H<=V+I;H++)for(let Q=W-I;Q<=W+I;Q++){const Z=Math.max(Q*so-D.x,0,D.x-(Q+1)*so),ne=Math.max(H*so-D.z,0,D.z-(H+1)*so),ge=Z*Z+ne*ne;if(ge>=k*k)continue;const Qe=Math.max(0,D.y-Math.max(E(Q,H),E(Q+1,H),E(Q,H+1),E(Q+1,H+1))-.5),$=k*k-Qe*Qe;ge<$&&(Y=Math.max(Y,Math.min(Math.sqrt($),Math.sqrt(ge)+so*1.42)))}return Math.min(z,Y+z-k)},G=(D,F,W,V=N1)=>{const I=performance.now(),Y=I+V,H=I+(W<k/2?w:Math.min(w,u6));b.read=b.forced=0;for(const Q of A)O(Q,Q.fresh,D.x*Q.per,D.z*Q.per,F*Q.per,0,Y,H);for(const Q of A)O(Q,Q.stale,D.x*Q.per,D.z*Q.per,0,Math.ceil(Q.side/h6)*Q.side,Y,H);b.fresh=A.reduce((Q,Z)=>Q+Z.fresh.reduce((ne,ge)=>ne+(ge[1]-ge[0])*(ge[3]-ge[2]),0),0),b.stale=A.reduce((Q,Z)=>Q+Z.stale.reduce((ne,ge)=>ne+(ge[1]-ge[0])*(ge[3]-ge[2]),0),0)};return{object:a,rings:x,stats:b,get cap(){return w},set cap(D){w=D},get centre(){return m&&[...m]},invalidate(D=null){if(m){B.fill(NaN);for(const F of A){const[W,V]=T(F,m),I=F.side,Y=F.per,H=D?[Math.max(W,Math.floor(D[0]*Y)-1),Math.min(W+I,Math.ceil(D[2]*Y)+1),Math.max(V,Math.floor(D[1]*Y)-1),Math.min(V+I,Math.ceil(D[3]*Y)+1)]:[W,W+I,V,V+I];H[0]>=H[1]||H[2]>=H[3]||(F.stale=F.stale.filter(Q=>Q[0]<H[0]||Q[1]>H[1]||Q[2]<H[2]||Q[3]>H[3]),F.stale.push(H))}}},update(D,F=0,W=!0,V=N1){const I=h.uEye.value.setFromMatrixPosition(D.matrixWorld),Y=[Math.round(I.x),Math.round(I.z)];h.uTime.value=F%3600;const H=u(I.x,I.z),Q=I.y-H,Z=W&&Q<k;if(a.visible=Z,!(!Z&&Q>=k*3)){if(!m||m[0]!==Y[0]||m[1]!==Y[1]){for(const ne of A)P(ne,m,Y);m=Y}if(G(I,Z?U(I,Q):0,Q,V),!!Z)for(const ne of x)ne.update(D,I,H,(ge,Qe)=>r[Dt(Math.floor(Qe*et),ze*et)*ze*et+Dt(Math.floor(ge*et),ze*et)])}},dispose(){for(const D of[f,l,c])D.dispose();for(const D of x)D.mesh.geometry.dispose(),D.mesh.material.dispose();a.removeFromParent()}}}function g6({patch:e,radius:t,blades:o,segments:a,width:s},r,n){const i=zt(91+r),f=new jo,l=[],c=[],h=[],u=[],d=a*2+1;for(let A=0;A<o;A++){const k=Math.ceil(Math.sqrt(o)),z=A%(k*k),T=(z%k+i())/k,R=(Math.floor(z/k)+i())/k,C=i(),P=i(),O=l.length/3;for(let B=0;B<=a;B++){const L=B/a;for(const E of B===a?[0]:[-.5,.5])l.push(E,0,L),h.push(0,1,0),c.push(T,R,C,P)}for(let B=0;B<a;B++){const L=O+B*2;B===a-1?u.push(L,L+1,L+2):u.push(L,L+1,L+3,L,L+3,L+2)}if(d<3)throw new Error("grass blade")}f.setAttribute("position",new Le(l,3)),f.setAttribute("normal",new Le(h,3)),f.setAttribute("blade",new Le(c,4)),f.setIndex(u);const p=Math.ceil(t/e)+1,v=(p*2+1)**2,g=new Float32Array(v*4),x=new Po(g,4);x.setUsage(sn),f.setAttribute("iPatch",x);const m=new ct({side:Ke}),b={uReach:{value:new ye(e,t)},uWidth:{value:s}};m.name="grass",m.onBeforeCompile=A=>{Object.assign(A.uniforms,n,b),A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
`+p6).replace("#include <beginnormal_vertex>",v6).replace("#include <begin_vertex>",""),A.fragmentShader=A.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGrass;`).replace("#include <map_fragment>","diffuseColor.rgb=vGrass;").replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <envmap_fragment>",""),Pr(A,"grass")},m.customProgramCacheKey=()=>"vegetation-grass-10"+Er();const w=new Ue(f,m);Object.assign(w,{frustumCulled:!1,matrixAutoUpdate:!1,receiveShadow:!0,castShadow:!1,name:`grass:${r}`});const y=new yi,M=new be,S=new da;return{mesh:w,triangles:u.length/3,update(A,k,z,T){y.setFromProjectionMatrix(M.multiplyMatrices(A.projectionMatrix,A.matrixWorldInverse),A.coordinateSystem,A.reversedDepth);const R=Math.floor(k.x/e),C=Math.floor(k.z/e);let P=0;for(let O=-p;O<=p;O++)for(let B=-p;B<=p;B++){const L=(R+B+.5)*e,E=(C+O+.5)*e,U=Math.hypot(L-k.x,E-k.z);if(U-e*.71>t||(S.center.set(L,z,E),S.radius=e*.75+U*.22+.4,!y.intersectsSphere(S)))continue;let G=!1;for(let F=0;F<16&&!G;F++)G=T(L+((F&3)/3-.5)*e,E+((F>>2)/3-.5)*e)>0;if(!G)continue;const D=(Math.imul(R+B,374761393)^Math.imul(C+O,668265263))>>>13&3;g[P*4]=L,g[P*4+1]=E,g[P*4+2]=[1,0,-1,0][D],g[P*4+3]=[0,1,0,-1][D],P++}f.instanceCount=P,w.visible=P>0,x.clearUpdateRanges(),x.addUpdateRange(0,P*4),x.needsUpdate=!0}}}const m6=1.9,x6=2.5,b6=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/,Ia=e=>{let t=0;for(let o=0,a=e.length-1;o<e.length;a=o++)t+=(e[a][0]-e[o][0])*(e[a][1]+e[o][1]);return t/2};function w6(e,t){const o=e.length,a=Math.sign(Ia(e))||1,s=[];for(let r=0;r<o;r++){const n=e[(r+o-1)%o],i=e[r],f=e[(r+1)%o];let l=i[0]-n[0],c=i[1]-n[1],h=f[0]-i[0],u=f[1]-i[1];const d=Math.hypot(l,c)||1,p=Math.hypot(h,u)||1;l/=d,c/=d,h/=p,u/=p;const v=-c*a,g=l*a,x=-u*a,m=h*a,b=v+x,w=g+m,y=b*v+w*g;if(y<.3)return null;s.push([i[0]+b*t/y,i[1]+w*t/y])}return Math.sign(Ia(s))===Math.sign(Ia(e))&&Math.abs(Ia(s))>Math.abs(Ia(e))*.15?s:null}const y6=(e,t)=>w6(e,t)??(()=>{const o=e.reduce((s,r)=>s+r[0],0)/e.length,a=e.reduce((s,r)=>s+r[1],0)/e.length;return e.map(([s,r])=>[o+(s-o)*.6,a+(r-a)*.6])})();function M6(e,t){const o=[],a=n=>{if(n.length<3||Math.abs(Ia(n))<x6)return!1;let i=1/0,f=-1/0,l=1/0,c=-1/0;for(const[h,u]of n)i=Math.min(i,h),f=Math.max(f,h),l=Math.min(l,u),c=Math.max(c,u);return Math.min(f-i,c-l)>=1},s=(n,i,f,l=!1)=>{if(!l&&!a(n))return;const c=l?n:y6(n,Math.min(2.5,Math.max(.25,f*.18))),h=c.flat(),u=kf(h);for(const d of u)o.push(h[d*2],i,h[d*2+1])},r=(n,i)=>{const f=n.reduce((h,u)=>h+u[0],0)/n.length,l=n.reduce((h,u)=>h+u[1],0)/n.length,c=t(f,l,i-.3);return c?i-c.y:0};for(const n of e.meta?.buildings?.covers??[])s(n.outer,n.y,r(n.outer,n.y));for(const n of Object.values(e.meta??{}))for(const i of n?.shelters??[])s(i.ring,i.y,r(i.ring,i.y));for(const n of e.colliders??[]){if(n.type!=="prism"||!n.ring||n.standin||n.gone||n.y1-n.y0>6||b6.test(n.kind??"")||!a(n.ring))continue;const i=r(n.ring,n.y0);i>=m6&&s(n.ring,n.y0,i,n.kind==="deck"&&(n.material==="concrete"||n.material==="metal"))}return new Float32Array(o)}const k6=`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${oi.toFixed(1)}*2.-1.,0.,1.);
}`,S6=`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`,P1=new WeakMap;function R2(e,t){let o=P1.get(e);return o||P1.set(e,o=M6(e,(a,s,r)=>t.groundAt(a,s,r))),o}function Fp(e,{x:t,y:o,z:a}){for(const s of e.tiles.values()){const[r,n,i,f]=s.bounds;if(t<r-32||t>i+32||a<n-32||a>f+32)continue;const l=R2(s,e);for(let c=0;c<l.length;c+=9){if(o>=l[c+1]-.3)continue;const h=l[c]-t,u=l[c+2]-a,d=l[c+3]-t,p=l[c+5]-a,v=l[c+6]-t,g=l[c+8]-a,x=h*p-u*d,m=d*g-p*v,b=v*u-g*h;if(Math.min(x,m,b)>=0||Math.max(x,m,b)<=0)return!0}}return!1}function A6(e){const t=new we,o={corner:{value:new _}},a=new Fr({glslVersion:Rs,vertexShader:k6,fragmentShader:S6,uniforms:o,depthTest:!1,depthWrite:!1,side:Ke,blending:an,blendEquation:Vi,blendEquationAlpha:Vi,transparent:!0}),s=new Ue(t,a),r=new Wo,n=new Ls(-1,1,1,-1,0,1);s.frustumCulled=!1,r.add(s);let i=!0,f="",l=!1,c=new Float32Array(0);e.onTile(()=>{i=!0});const h=new st;return{link(u){u(r,n)},draw(u,d,p,v,g){const x=`${p},${v},${g}`;if(!i&&x===f)return l;i=!1,f=x;const m=[];let b=0;for(const A of e.tiles.values()){const[k,z,T,R]=A.bounds;if(T<p||k>p+oi||R<v||z>v+oi)continue;const C=R2(A,e);C.length&&(m.push(C),b+=C.length)}c.length<b&&(t.dispose(),c=new Float32Array(Math.ceil(b*1.5/9)*9),t.setAttribute("position",new pe(c,3).setUsage(sn)));let w=0;for(const A of m)c.set(A,w),w+=A.length;if(l=b>0,!l)return!1;t.attributes.position.needsUpdate=!0,t.setDrawRange(0,b/3),o.corner.value.set(p,g,v);const{autoClear:y}=u,M=u.shadowMap.autoUpdate,S=u.getClearAlpha();return u.getClearColor(h),u.shadowMap.autoUpdate=!1,u.autoClear=!0,u.setClearColor(0,0),u.setRenderTarget(d),u.render(r,n),u.setRenderTarget(null),u.setClearColor(h,S),u.autoClear=y,u.shadowMap.autoUpdate=M,l}}}const Pa=900,Ea=Tc/2+24,z6=[1,.74,.45],$r=[.9,.95,1],qi=[1,.8,.56],vr=[.95,.97,1],E1=[1,.85,.65],us=[0,-.35,0],gr=e=>[0,-Math.sin(e),Math.cos(e)],ps=(e,t,o,a)=>e.map(s=>[s,t,o,...a]),T6={"lamp.street":{lens:[[0,8.71,2.2,...us]],high:8.7,r:24,k:1.5,c:E1,throw:2.6,road:!0},"lamp.highway":{lens:[[0,11.9,3,...us]],high:11.8,r:32,k:1.5,c:$r,throw:3.4,road:!0},"lamp.residential":{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:qi},"pole.arm":{lens:[[0,7.6,2.02,...us]],high:7.6,r:20,k:1.3,c:E1,throw:2.2,road:!0},"lamp.lot":{lens:ps([-.78,.78],7.79,0,us),high:7.8,r:23,k:1.5,c:$r},"lamp.flood":{lens:ps([-1.21,-.61,0,.61,1.21],15.8,.2,gr(.41)),high:15.6,r:46,k:1.5,c:vr,throw:15.8/Math.tan(.41),shaft:1},"sport.lightPole":{lens:[...ps([-1.4,-.47,.47,1.4],17.2,.37,gr(.42)),...ps([-1.4,-.47,.47,1.4],18,.37,gr(.42))],high:17.6,r:48,k:1.7,c:vr,throw:17.6/Math.tan(.42),shaft:1},"sport.courtLight":{lens:[[0,7.05,1.25,...us]],high:7,r:17,k:1.6,c:vr},"range.flood":{lens:ps([-.55,.55],19.98,1,gr(.52)),high:20,r:58,k:1.7,c:vr,throw:20/Math.tan(.52),shaft:1}};function B1(e,t,o,a){const s=t.length/4;e.instanceCount=s;const r=e.attributes.place;if(!r||s>r.count){r&&e.dispose();const n=Math.max(16,Math.ceil(s*1.5)),i=(f,l)=>e.setAttribute(f,new Po(new Float32Array(n*l),l).setUsage(sn));i("place",4),i("aim",a?3:4),a&&i("tone",3)}if(s)for(const[n,i]of[["place",t],["aim",o],["tone",a]]){if(!i)continue;const f=e.attributes[n];f.array.set(i),f.clearUpdateRanges(),f.addUpdateRange(0,i.length),f.needsUpdate=!0}}function R6(e){const t=[];for(const o of e.packets??[]){if(o.material!=="bldgOpening")continue;const a=o.extra.aOpen.array,s=o.extra.aCase.array;let r=0;for(let n=0;n+5<o.index.length;n+=6){const i=o.index[n],f=a[4*i+2],l=Math.floor(f/256)%32;if(l!==10&&l!==18||o.index[n]===o.index[n+1])continue;const c=a[4*i],h=a[4*i+1];if(c<.85||h<1.35)continue;const u=i*3,d=o.normal[u]/32767,p=o.normal[u+2]/32767;if(d*d+p*p<.95)continue;const v=s[2*i+1],g=v<0?-1-v:f%256;for(;o.parts?.[r]&&o.parts[r].start+o.parts[r].count<=n;)r++;const x=o.parts?.[r]?.start<=n?o.parts[r].id:null,m=o.position[u+1]-o.uv[2*i+1]+Math.min(1.7,h*.6),b=Math.min(12,Math.ceil(c/4.6)),w=c/b;for(let y=0;y<b;y++){const M=(y+.5)*w-o.uv[i*2],S=o.position[u]+p*M+d*.12,A=o.position[u+2]-d*M+p*.12;t.push({x:S,y:m,z:A,ux:d,uz:p,high:2.25,r:10,throw:2.1,k:.88*Math.min(1,w/3.4),rgb:l===18?qi:[1,.65,.34],suite:g,lobby:l===18,wall:!0,owner:x})}}}return t}function Np({scene:e,instancer:t,world:o,renderer:a,sky:s=null}){const r=zc({renderer:a,scene:e,world:o}),n=s?r.bounce(yc):null;r.shelter=A6(o);const i=new jo().copy(new Vo(1,1)),f={value:2/720},l=new yt({transparent:!0,depthWrite:!1,...t0,toneMapped:!1,fog:!1,uniforms:{uNight:ee.uNight,pixel:f},vertexShader:ti+`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight,pixel;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),cone=length(aim),aimed=step(.1,cone);
        float facing=dot(eye/max(far,.01),aim/max(cone,1e-3));
        // A driver sees a thin bright edge under a flat road or lot head,
        // even at grazing angles. Floodlight banks keep their narrower cone.
        float seen=aimed<.5?1.:cone<.5?smoothstep(0.,.028,facing)*(.68+.32*smoothstep(.035,.27,facing)):
          smoothstep(.02,.35,facing)*(.3+.7*smoothstep(.35,.85,facing));
        vTone=tone*lampOn(fract(place.w),uNight)*seen*(1.-smoothstep(${(Pa*.7).toFixed(1)},${Pa.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        if (seen<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));
        float px=max(.0001,-m.z*pixel/projectionMatrix[1][1]);
        float s=max(.34+floor(place.w)*.012+far*.0032,2.6*px);
        vCore=clamp(.14+.0016*far,1.65*px,5.5*px)/s;
        m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+(1.-smoothstep(0.,vCore,d))*1.5),1.);
#include <colorspace_fragment>
}`}),c=new Ue(i,l);Object.assign(c,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:5,visible:!1,name:"lamp glow"}),e.add(c);const h=new jo().copy(new Je(1,1,1,14,1,!0).translate(0,-.5,0)),u=new yt({transparent:!0,depthWrite:!1,...t0,toneMapped:!1,fog:!1,side:Ke,uniforms:{uNight:ee.uNight},vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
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
      }`}),d=new Ue(h,u);Object.assign(d,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:4,visible:!1,name:"lamp shafts"}),e.add(d);const p=new WeakMap,v=new WeakMap;function g(A){let k=v.get(A);if(k)return k;v.set(A,k=[]);const{cx:z,cz:T,angle:R,w:C,d:P}=Xu(A.outer),O=Ju(z,T,R),B=Math.max(1,Math.round(C/9)),L=Math.max(1,Math.round(P/9));for(let E=0;E<L;E++)for(let U=0;U<B;U++){const[G,D]=O.world(C*((U+.5)/B-.5),P*((E+.5)/L-.5));Zu(G,D,A.outer)&&k.push({x:G,y:A.y,z:D,r:13,high:4.6,rgb:$r,k:1.5})}return k}function x(A){let k=p.get(A);if(k)return k;p.set(A,k=R6(A));const[z,T,R,C]=A.bounds;for(const P of A.meta.buildings?.frontage??[]){const O=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(P.kind),B=/apartment|office|tower|midrise|highrise|civic|school|church|medical/.test(P.kind),L=/office|medical|fuel|bigbox/.test(P.kind)?$r:O||B?qi:z6;for(const E of P.doors??(P.door?[P.door]:[])){if(!E||E.x<z||E.x>=R||E.z<T||E.z>=C||!O&&!B&&al(...mf(E.x,E.z,o.origin),7)%5>2)continue;const U=E.x+E.dirX*(O?2:1.2),G=E.z+E.dirZ*(O?2:1.2),D=o.groundAt(U,G)??o.groundAt(E.x,E.z);if(D){const F=(O?3:B?2.8:2.4)+(E.lift??0);k.push({x:E.x+E.dirX*.3,y:D.y+F,z:E.z+E.dirZ*.3,r:O?10:6,high:F,rgb:L,k:O?.76:B?.56:.42,turn:ji(E.x,E.z),ux:E.dirX,uz:E.dirZ,throw:O?2.2:B?1.8:1.3,wall:!0,owner:"b:"+P.id})}}}return k}let m=null,b=0,w=!0,y=0;o.onTile(()=>{w=!0});const M=(A,k,[z,T,R])=>[A*z+k*R,T,-k*z+A*R];function S(A,k){const z=[],T=[],R=[],C=[],P=[],O=[],B=(E,U)=>Math.abs(E-A)<Ea+40&&Math.abs(U-k)<Ea+40;for(const E of t.tiles.values())for(const U of E){const G=T6[U.kind];if(!(!G||U.box[0]>A+Pa||U.box[2]<A-Pa||U.box[1]>k+Pa||U.box[3]<k-Pa))for(let D=0;D<U.count;D++){const F=D*ae,W=U.data[F],V=U.data[F+1],I=U.data[F+2],Y=U.data[F+5];if(!Y)continue;const H=Math.cos(U.data[F+3]),Q=Math.sin(U.data[F+3]);let Z=0,ne=0,ge=0;const Qe=ji(W,I),$=G.lens.length;for(const[Ao,qt,Yo,...Zo]of G.lens){const[Hi,,Gi]=M(H,Q,[Ao,0,Yo]),C2=M(H,Q,Zo);z.push(W+Hi,V+qt*Y,I+Gi,Math.floor(G.r*.5)+.99*Qe),T.push(...G.c),R.push(...C2),Z+=(W+Hi)/$,ne+=(I+Gi)/$,ge+=(V+qt*Y)/$}const[Me,,Lt]=M(H,Q,[0,0,1]),Ct=G.shaft&&U.data[F+11]>0?U.data[F+11]:G.throw*Y,ue=G.shaft?Math.max(1,Ct/(G.throw*Y)):1;if(B(Z,ne)&&C.push({x:Z,y:ge,z:ne,r:G.r*ue,high:G.high*Y,rgb:G.c,k:G.k*Math.min(1.25,ue),turn:Qe,...G.throw?{ux:Me,uz:Lt,throw:Ct,road:G.road}:{}}),G.shaft){const Ao=M(H,Q,G.lens[0].slice(3)),qt=Math.hypot(G.high*Y,G.throw*Y)*.92;P.push(Z,ge,ne,qt*.28),O.push(...Ao,qt)}}}const L=new Set;for(const E of o.tiles.values())for(const U of E.meta.buildings?.covers??[]){if(U.kind!=="fuel"||!U.outer?.length)continue;const G=U.id??U.outer[0].map(Math.round).join();if(!L.has(G)){L.add(G);for(const D of g(U))B(D.x,D.z)&&C.push(D)}}for(const E of o.tiles.values()){const[U,G,D,F]=E.bounds;if(U<A+Ea&&D>A-Ea&&G<k+Ea&&F>k-Ea)for(const W of x(E))o.destroyed?.has(W.owner)||C.push(W)}B1(i,z,R,T),B1(h,P,O),r.still(C)}return{update(A,k){const z=ee.uNight.value>.02;z&&(f.value=2/(a.domElement?.height||720)),b+=k;const{x:T,z:R}=A.position;y!==o.destroyed?.size&&(y=o.destroyed?.size,w=!0),z&&(!m||b>2.5&&w||Math.hypot(T-m[0],R-m[1])>24)&&(m=[T,R],b=0,w=!1,S(T,R)),c.visible=z&&i.instanceCount>0,d.visible=z&&h.instanceCount>0,r.update(A.position),n&&(n.update(A.position,{light:s.light,skylight:s.skylight,leaf:ee.uLeaf.value,rest:ee.uRest.value,dormant:ee.uDormant.value,snow:ee.uSnow.value}),n.ready&&gs[9].setRGB(...s.below.map(C=>C*s.ambient)))},refresh(){w=!0}}}const Ha=32,L2=e=>Float64Array.from({length:Ha*Ha},(t,o)=>e(2*Math.PI*(o%Ha)*(o>>5)/Ha));L2(Math.cos);L2(Math.sin);Float64Array.from({length:Ha},(e,t)=>.5-.5*Math.cos(2*Math.PI*t/Ha));Array.from({length:8},(e,t)=>[Math.cos(t*Math.PI/4),Math.sin(t*Math.PI/4)]);Array.from({length:40},(e,t)=>{const o=Math.sqrt((t+.5)/40)*9,a=t*2.39996;return[Math.cos(a)*o,Math.sin(a)*o]});[1,2,3].flatMap(e=>Array.from({length:6},(t,o)=>[Math.cos(o*Math.PI/3)*e,Math.sin(o*Math.PI/3)*e]));const L6=["lawn","dry","rough","forest","soil","gravel","sand","crop","mulch","marsh","tundra","scree"];Object.fromEntries(L6.map((e,t)=>[e,t+1]));const Et=[1024,4096],vs=[3e3,14e3],kt=64,C6=[2400,6e3],Xn=900,Ts=4,Jn=e=>!!(e?.shown&&!e.melting),F6=typeof location>"u"||new URLSearchParams(location.search).get("celled")!=="0",N6=e=>`
  {
    // One pattern for all that comes and goes by the pixel: what takes a place shows exactly where the other has gone.
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    // A patch that came while somebody looked (${Ts} at a time): x, z, its size, how far it is there. The far ring gives way beneath a near one.
    if (coming[0].z>0.) for (int i=0;i<${Ts};i++) if (coming[i].z>0. && all(equal(floor(vFar.xz/coming[i].z),coming[i].xy))) {
      if (coming[i].z==${Et[e]}.) {if (grain>=coming[i].w) discard;}
      ${e===1?"else if (grain<coming[i].w) discard;":""}
    }
    vec2 q=(vFar.xz-coverOrigin)/${Fo*kt}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${kt}.)+.5)/${kt}.);
      // A tile that had to be put in in full view: what stood for it melts away over it (reveal.js), pixel by pixel.
      if (done.r>grain${e===1?" || done.g>.5":""}) discard;
    }
  }`,D6=`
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
  diffuseColor.a=1.;`,P6=`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`,E6=`
  float wallPx=fwidth(vGround.y);
  if (vWall>.013) {
    float deep=vWall*375.,along=vGround.x+vGround.z;
    float beds=gNoise(vec2(along*.004,vGround.y*.075+gNoise(vec2(along*.021,3.))*.9)),fine=mix(.5,gNoise(vec2(along*.045,vGround.y*.42)),1.-smoothstep(.8,2.6,wallPx));
    vec3 rock=mix(pal[4],pal[5],.2+.7*beds)*(.62+.34*beds+.3*fine);
    diffuseColor.rgb=mix(diffuseColor.rgb,rock,smoothstep(5.,12.,deep));
  }`;class Dp{constructor({scene:t,world:o,ground:a,water:s,trees:r=null}){Object.assign(this,{scene:t,world:o,ground:a,water:s,trees:r}),this.patches=new Map,this.pending=new Map,this.failed=new Map,this.failedAt=new Map,this.sketches=new Map,this.unseen=new Set,this.queue=[],this.uncelled=!1,this.root=new lo,this.root.matrixAutoUpdate=!1,t.add(this.root),this.cover=new Uint8Array(kt*kt*4),this.coverTexture=new co(this.cover,kt,kt,ht),this.coverTexture.magFilter=this.coverTexture.minFilter=Xe,this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new ye},coming:{value:Array.from({length:Ts},()=>new xe)}},this.arriving=[],this.none=new co(new Uint8Array(4),1,1,ht),this.none.needsUpdate=!0,this.origin=[0,0],r?.setShown?.(this.coverTexture,this.uniforms.coverOrigin.value,Fo*kt),this.shared=[0,1].map(n=>({ribbon:this.plain(n,"shade"),block:this.plain(n,"color"),bridge:this.plain(n,"color",!0),water:this.still(n)})),o.onTile(()=>{this.dirty=!0}),o.onHorizon=n=>this.queue.push(n),o.distant=this}open(){for(const t of[...this.patches.keys()])this.drop(t);this.pending.clear(),this.failed.clear(),this.failedAt.clear(),this.unseen.clear(),this.sketches.clear(),this.queue.length=0,this.arriving.length=0,this.come()}hide(t,o){Object.assign(t.uniforms,this.uniforms),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFar;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vFar=(modelMatrix*vec4(transformed,1.)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;uniform vec4 coming[`+Ts+"];").replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${N6(o)}`)}plain(t,o,a=!1){const s=new ct({vertexColors:o==="color",side:o==="shade"?Ke:H1,polygonOffset:o==="shade",polygonOffsetFactor:-1,polygonOffsetUnits:-2});return s.onBeforeCompile=r=>{this.hide(r,t),o==="color"&&(r.uniforms.uHour=ee.uHour),r.uniforms.uNight=a?{value:0}:ee.uNight,a&&(r.uniforms.finished={value:this.none}),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform float uNight;
${o==="color"?Rc+Hs:""}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${o==="shade"?P6:D6}`),o==="shade"&&(r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 shade;varying vec3 vShade;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vShade=shade;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vShade;`).replace("#include <map_fragment>","diffuseColor.rgb=vShade;"))},Jt(s,o==="shade"?"road":a?"thing":"roof"),s.customProgramCacheKey=()=>`far:${o}:${t}`,s}still(t){const o=this.water.userData.far(),a=o.onBeforeCompile;return o.onBeforeCompile=(s,r)=>{a(s,r),this.hide(s,t)},o.customProgramCacheKey=()=>`far:water:${t}`,o}terrain(t,o,[a,s,r,n]){const i=new ct,f={...this.ground.uniforms,cover:{value:o},coverBox:{value:new xe(a,s,1/(r-a),1/(n-s))}};return i.onBeforeCompile=l=>{Object.assign(l.uniforms,f),b2(l,"ground"),this.hide(l,t),l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
varying float vWall;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vWall=1.-length(normal);`),l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
varying float vWall;`).replace("#include <color_fragment>",`${E6}
#include <color_fragment>`)},Jt(i,"land"),i.customProgramCacheKey=()=>`far:ground:${t}`,i.own={look:`far:ground:${t}`,uniforms:f},i}heightAt(t,o){for(const a of[0,1]){const s=Et[a],r=this.patches.get(`${a}:${Math.floor(t/s)},${Math.floor(o/s)}`);if(!r)continue;const{side:n,heights:i}=r.ground,f=Math.min(n-1.0001,(t-r.bounds[0])/s*(n-1)),l=Math.min(n-1.0001,(o-r.bounds[1])/s*(n-1)),c=Math.floor(f),h=Math.floor(l),u=f-c,d=l-h,p=h*n+c;return(i[p]*(1-u)+i[p+1]*u)*(1-d)+(i[p+n]*(1-u)+i[p+n+1]*u)*d}return null}collidersIn(t,o){const a=Et[0]/Fo,s=this.patches.get(`0:${Math.floor(t/a)},${Math.floor(o/a)}`);if(!s)return[];const r=s.solids.get(`${t},${o}`);return r?r.colliders??=O1(r.solid):[]}sight(t,o,a=!1,s=void 0){const r=Et[0];let n=NaN,i=NaN,f=null;return Dc(t,(l,c)=>{const h=l/r,u=c/r,d=Math.floor(h),p=Math.floor(u);if(d!==n||p!==i){n=d,i=p;const v=`0:${d},${p}`,g=a?this.sketches.get(v):null;f=this.patches.get(v)?.ground??(g?{heights:g.heights,side:65}:null)}return f?f.heights[Math.round((u-p)*(f.side-1))*f.side+Math.round((h-d)*(f.side-1))]:null},(l,c)=>this.topsIn(l,c,a),o,s)}topsIn(t,o,a=!1){const s=Et[0]/Fo,r=`0:${Math.floor(t/s)},${Math.floor(o/s)}`,n=(this.patches.get(r)??(a?this.sketches.get(r):null))?.solids.get(`${t},${o}`);return n&&n.tops===void 0&&(n.tops=Pc(t,o,n.colliders??=O1(n.solid))),n?.tops??null}tallest(t,o,a){return this.topsIn(t,o,a)?.top??-1/0}sketchAt(t,o){const a=Et[0],s=Math.floor(t/a),r=Math.floor(o/a),n=this.sketches.get(`0:${s},${r}`);return n?n.heights[Math.round((o/a-r)*64)*65+Math.round((t/a-s)*64)]:null}sketched({epoch:t,key:o,heights:a,blocks:s}){s&&t===this.world.epoch&&this.world.quick&&this.sketches.set(o,{heights:a,solids:new Map(s.map(r=>[`${r.tx},${r.tz}`,{solid:r.solid}]))})}shown(t,o,a){const s=this.needed(a.x,a.z,ts);return vs.forEach((r,n)=>{const i=Et[n];for(const f of this.needed(t,o,r,n)){const[l,c]=f.slice(2).split(",").map(Number),h=[l*i,c*i,(l+1)*i,(c+1)*i];o0(h,a,Ma(a.x,a.z,h))||s.add(f)}}),s}needed(t,o,a,s=0){const r=new Set,n=Et[s];for(let i=Math.floor((o-a)/n);i<=Math.floor((o+a)/n);i++)for(let f=Math.floor((t-a)/n);f<=Math.floor((t+a)/n);f++)Math.hypot(Math.max(f*n-t,0,t-(f+1)*n),Math.max(i*n-o,0,o-(i+1)*n))<=a&&r.add(`${s}:${f},${i}`);return r}update(t,o,a=0,s=0){let r=[];const n=[],i=performance.now(),{look:f,quick:l}=this.world,c={x:t,z:o,vx:a,vz:s,look:f};for(const[w,y]of this.failedAt){if(i-y<45e3||this.pending.has(w))continue;const[M,S]=w.split(":"),[A,k]=S.split(",").map(Number),z=Et[M];Ma(t,o,[A*z,k*z,(A+1)*z,(k+1)*z])>vs[M]+z&&(this.failed.delete(w),this.failedAt.delete(w))}if(vs.forEach((w,y)=>{const M=Et[y];for(let S=Math.floor((o-w)/M);S<=Math.floor((o+w)/M);S++)for(let A=Math.floor((t-w)/M);A<=Math.floor((t+w)/M);A++){const k=[A*M,S*M,(A+1)*M,(S+1)*M],z=Ma(t,o,k),T=`${y}:${A},${S}`;if(z>w||this.patches.has(T)||this.pending.has(T))continue;const R=this.failed.get(T)??0;if(R&&i-(this.failedAt.get(T)??0)<Sf(R))continue;const C=l&&f?Ma(f.x,f.z,k):null;(C!==null&&(y||C>ts)&&o0(k,f,C)?n:r).push({key:T,level:y,px:A,pz:S,order:C!==null&&!y&&C<=ts?C/ts-99:Af(k,c)+(y?25:0)})}}),r.sort((w,y)=>w.order-y.order),!r.length&&!this.world.owed&&![...this.pending.keys()].some(w=>!this.unseen.has(w))){r=n;for(const w of n)this.unseen.add(w.key)}if(this.world.patching=!!(l&&f&&[...r.map(w=>w.key),...this.pending.keys()].some(w=>!this.unseen.has(w))),!l)this.unseen.clear(),this.sketches.clear();else for(const w of this.needed(f?.x??t,f?.z??o,ts))if(!this.sketches.has(w)&&!this.patches.has(w)){const[y,M]=w.slice(2).split(",").map(Number),{distance:S,origin:A,epoch:k}=this.world;this.sketches.set(w,null),S[this.sketches.size%S.length].postMessage({type:"sketch",key:w,px:y,pz:M,origin:A,epoch:k})}const{distance:h,workers:u=[]}=this.world,d=l?[...h,...u]:h,p=4,v=[...h.map(()=>p),...u.map(()=>2)],g=d.map(()=>0);if(l&&u.length){const w=new Set(this.world.queue.map(y=>y.key));for(const y of this.world.pending.values())y.worker>=0&&!w.has(y.key)&&(v[h.length+y.worker]=0)}const x=zf(this.queue,l,p*d.length);for(const[w,y]of this.pending)!x?.has(w)&&y<g.length&&g[y]++;for(;r.length;){let w=-1;for(let M=0;M<g.length;M++)g[M]<v[M]&&(w<0||g[M]<g[w])&&(w=M);if(w<0)break;const y=r.shift();g[w]++,this.pending.set(y.key,w),d[w].postMessage({type:"horizon",key:y.key,level:y.level,px:y.px,pz:y.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(y.key)??0)>=(this.world.wire?.down?.length?1:3)})}for(const[w,y]of this.patches){const M=Et[y.level],S=[y.px*M,y.pz*M,(y.px+1)*M,(y.pz+1)*M],A=Ma(t,o,S);A>vs[y.level]+M?this.world.anchors?.some(k=>Ma(k.x,k.z,S)<=C6[y.level])?y.rest||(y.rest=!0,y.group.visible=!1,this.dirty=!0):this.drop(w):y.rest&&A<=vs[y.level]&&(y.rest=!1,y.group.visible=!0,this.dirty=!0)}if(this.queue.length)do this.install(this.queue.shift());while(l&&this.queue.length&&performance.now()-i<6);this.arriving?.length&&this.come();const m=Math.floor(t/Fo)-kt/2,b=Math.floor(o/Fo)-kt/2;(this.dirty||m!==this.origin[0]||b!==this.origin[1])&&this.paintCover(m,b)}come(t=performance.now()){this.arriving=this.arriving.filter(o=>this.patches.get(o.key)===o&&t-o.coming<Xn?!0:(o.coming=0,this.dirty=!0,!1)),this.uniforms.coming.value.forEach((o,a)=>{const s=this.arriving[a];s?o.set(s.px,s.pz,Et[s.level],(t-s.coming)/Xn):o.set(0,0,0,0)})}paintCover(t,o){this.dirty=!1,this.origin=[t,o],this.cover.fill(0);const a=(r,n,i,f=1)=>{r>=0&&n>=0&&r<kt&&n<kt&&(this.cover[(n*kt+r)*4+i]=Math.round(255*f))};for(const r of this.world.tiles.values())if(r.shown){if(r.melting){const n=(performance.now()-r.melting)/Xn;if(n<1){a(r.tx-t,r.tz-o,0,n),this.dirty=!0;continue}r.melting=0}a(r.tx-t,r.tz-o,0)}for(const r of this.patches.values())if(r.level===0&&!r.rest&&!r.coming)for(let n=0;n<4;n++)for(let i=0;i<4;i++)a(r.px*4+i-t,r.pz*4+n-o,1);this.coverTexture.needsUpdate=!0,this.trees?.setLate?.(new Set([...this.patches.values()].filter(r=>{if(r.level)return!1;for(let n=0;n<4;n++)for(let i=0;i<4;i++)if(!Jn(this.world.tiles.get(`${r.px*4+i},${r.pz*4+n}`)))return!0;return!1}).map(r=>r.key)));const s=r=>{if(r[1]===":"){const n=this.patches.get(r);return!!(n&&!n.rest&&!n.coming)}return Jn(this.world.tiles.get(r))};for(const r of this.patches.values())if(!r.rest)for(const n of r.parts){if(n.cells){const h=this.uncelled?n.cells:n.cells.filter(p=>!s(p.key)),u=h.map(p=>p.key).join(" ");if(u===n.shown)continue;n.shown=u;const d=n.mesh.geometry;d.clearGroups(),n.mixed&&d.addGroup(0,n.mixed,0);for(const p of h){const v=d.groups.at(-1);v&&v.start+v.count===p.start?v.count+=p.count:d.addGroup(p.start,p.count,0)}n.mesh.visible=d.groups.length>0;continue}const i=n.ranges.filter(h=>!Jn(this.world.tiles.get(h.key))),f=i.map(h=>h.key).join(" ");if(f===n.shown)continue;n.shown=f,n.mesh.visible=i.length>0;const l=n.mesh.geometry.index;let c=0;for(const h of i)for(let u=0;u<h.count;u++)l.array[c++]=h.start+u;n.mesh.geometry.setDrawRange(0,c),l.needsUpdate=!0}this.uniforms.coverOrigin.value.set(t*Fo,o*Fo)}install(t){if(t.epoch!==this.world.epoch)return;if(this.pending.delete(t.key),t.error){this.lastError=t.error,this.failed.set(t.key,(this.failed.get(t.key)??0)+1),this.failedAt.set(t.key,performance.now());return}this.failed.delete(t.key),this.failedAt.delete(t.key),this.onPatch?.(t.patch);const{level:o,terrain:a,ribbons:s,water:r,blocks:n,bridges:i=[],cover:f,bounds:l,trees:c}=t.patch,h=new lo,u=this.shared[o];h.matrixAutoUpdate=!1;const d=(k,z,T={})=>{if(!k.index.length)return null;const R=new we;R.setAttribute("position",new pe(k.position,3));for(const[P,[O,B]]of Object.entries(T))R.setAttribute(P,new pe(O,B,O instanceof Uint8Array));R.setIndex(new pe(k.index,1)),k.normal?R.setAttribute("normal",new pe(k.normal,4,!0)):R.computeVertexNormals(),I1(R);const C=new Ue(R,z);return C.matrixAutoUpdate=!1,h.add(C),C},p=Ec(Ki(f.data,f.size)),v=this.terrain(o,p,l),g=d(a,v);g&&(g.renderOrder=4+o);const x=d(s,u.ribbon,{shade:[s.shade,3]}),m=d(r,u.water,{aTone:[r.tone,4]}),b=new Map;for(const[k,z]of[[u.block,n],[u.bridge,i]])for(const T of z){const R=`${Math.floor(T.tx/2)},${Math.floor(T.tz/2)}`+(k===u.bridge?" span":"");b.has(R)||b.set(R,{material:k,list:[]}),b.get(R).list.push(T)}const w=[...b.values()].map(({material:k,list:z})=>{const T=z.reduce((U,G)=>U+G.position.length/3,0),R=new Float32Array(T*3),C=new Int8Array(T*4),P=new Uint8Array(T*4),O=[];let B=0;for(const U of z){const G=U.position.length/3;R.set(U.position,B*3),C.set(U.normal,B*4),P.set(U.color,B*4),O.push({key:`${U.tx},${U.tz}`,start:B,count:G}),B+=G}const L=new we;L.setAttribute("position",new pe(R,3)),L.setAttribute("normal",new pe(C,4,!0)),L.setAttribute("color",new pe(P,4,!0)),I1(L).setIndex(new pe(new Uint32Array(T),1));const E=new Ue(L,k);return E.matrixAutoUpdate=!1,h.add(E),{mesh:E,ranges:O,shown:null}});for(const[k,z]of[[a,g],[s,x],[r,m]])if(z&&k?.cells?.length&&F6){z.material=[z.material],z.geometry.addGroup(0,k.index.length,0);const T=[];for(let R=0;R<k.cells.length;R+=4)T.push({key:o?`0:${k.cells[R]},${k.cells[R+1]}`:`${k.cells[R]},${k.cells[R+1]}`,start:k.cells[R+2],count:k.cells[R+3]});w.push({mesh:z,cells:T,mixed:k.mixed,shown:null})}const[y,M]=t.key.split(":")[1].split(",").map(Number);this.patches.set(t.key,{key:t.key,level:o,px:y,pz:M,group:h,texture:p,own:v,bounds:l,parts:w,solids:new Map(o?[]:n.map(k=>[`${k.tx},${k.tz}`,{solid:k.solid}])),ground:{heights:I6(a.position,[73,65][o]),side:[73,65][o]}});const S=this.patches.get(t.key),A=this.world.quick?null:this.world.view;if(A&&this.arriving.length<Ts){let k=1/0,z=-1/0;for(const T of S.ground.heights)T<k&&(k=T),T>z&&(z=T);A.updateMatrixWorld(),Bc(A,l,k,z+60)>0&&(S.coming=performance.now(),this.arriving.push(S),this.come())}if(c?.length&&this.trees?.addTile(t.key,c),this.root.add(h),this.world.together)for(const k of h.children)this.world.together.join(k);this.dirty=!0,this.onInstall?.(h)}standIns(){const t=new we,o=(r,n,i=Float32Array,f=!1)=>t.setAttribute(r,new pe(new i(3*n),n,f));o("position",3),o("normal",4,Int8Array,!0),o("color",4,Uint8Array,!0),o("shade",3),o("aTone",4),t.setIndex([0,1,2]),t.boundingSphere=new da(new _,0);const a=new lo;a.name="far looks",a.visible=!1;const s=Ki(new Uint8Array(8),1);for(const r of[0,1])for(const n of[...Object.values(this.shared[r]),this.terrain(r,s,[0,0,1,1])]){const i=new Ue(t,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1}),a.add(i)}return a}drop(t){const o=this.patches.get(t);o&&(this.patches.delete(t),this.root.remove(o.group),o.group.traverse(a=>a.geometry?.dispose()),o.own.dispose(),o.texture.dispose(),this.trees?.removeTile(t),this.dirty=!0)}}function I1(e){e.computeBoundingSphere();for(const t of[...Object.values(e.attributes),...e.index?[e.index]:[]])t.onUpload(B6);return e}function B6(){this.array=null}function I6(e,t){const o=new Float32Array(t*t);for(let a=0;a<o.length;a++)o[a]=e[a*3+1];return o}const O6=[[-1,-1],[1,-1],[1,1],[-1,1]];function O1(e){const t=[];for(let o=0;o<e.length;o+=8){const[a,s,r,n,i,f,l,c]=e.subarray(o,o+8),h=O6.map(([p,v])=>[a+p*i*r-v*f*n,s+p*i*n+v*f*r]),u=h.map(p=>p[0]),d=h.map(p=>p[1]);t.push({type:"prism",ring:h,y0:l,y1:c,kind:"building",provisional:!0,box:[Math.min(...u),Math.min(...d),Math.max(...u),Math.max(...d)]})}return t}export{pp as A,Dp as H,vp as I,Lp as V,h3 as a,f3 as b,mp as c,gp as d,xp as e,u3 as f,Ju as g,Uh as h,bs as i,mu as j,Rp as k,d3 as l,wp as m,zp as n,yp as o,Sp as p,Mp as q,Ap as r,Fp as s,Np as t,bp as u,Cp as v,ma as w,Tp as x,up as y,kp as z};
