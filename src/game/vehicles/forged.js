// Bodies forged beforehand (tools/forge): every tier of the cars of today, worked out from taut surfaces with their
// panels, lamps and glass set in, and kept as half a car in one file; with them, whole, the older sedan, the older SUV and the school
// bus made from two CC BY packs (SOURCES.md). Until the file is here, and wherever there is none, a type takes the body worked out
// from its numbers (bodies.js). Pure; no three.
import {M,LIGHT,Shell} from './shell.js';

export const FORGED_FILE='cars-r13.bin',SIDE_FILE='cars-r13-sides.webp',COAT_FILE='cars-r13-coats.webp';
const MATERIALS=Object.keys(M),MESH=MATERIALS.length,SLATS=MESH+1,DAY=14,DIM=15,LENS=21; // two grilles and two kinds of lamp only a forged body has
// What the shader is told by a vertex that has no place in a painted skin (skin-shader.js, FORGED): x says what it is, y which.
const LOOK={paint:[-1.1,0],black:[-1.1,1],glass:[-1.2,.2],mesh:[-1.28,0],slats:[-1.28,1],lampDark:[-1.36,0],lamp:[-1.36,0],red:[-1.44,1]};
let kept=null,asked=null,sheet=null,coats=null;

/** Read the file: {type:{near,mid,low,far,plates,stop,wind}}, geometry left packed. */
export function readForged(buffer) {
  const view=new DataView(buffer);
  if (view.getUint32(0,false)!==0x52534231) throw new Error('not a file of forged bodies');
  const size=view.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,size))),at=8+size;
  return kept={buffer,at,head};
}
/** Fetch it once. Settles in any case. */
export function loadForged(base='assets/game/') {
  if (asked || typeof document==='undefined') return asked ?? Promise.resolve();
  const get=f=>fetch(new URL(base+f,document.baseURI)).then(r=>{if (!r.ok) throw new Error(r.status);return r;});
  const picture=f=>get(f).then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}));
  return asked=Promise.all([get(FORGED_FILE).then(r=>r.arrayBuffer()).then(readForged),
    picture(SIDE_FILE).then(b=>{sheet=b;}),picture(COAT_FILE).then(b=>{coats=b;})]).catch(e=>{console.warn(`forged bodies: ${e.message}`);});
}
/** What the flank of the near bodies looks like, for the tiers that have not the triangles for it (tools/forge/side.py): the picture, one strip for each type. */
export const sideSheet=()=>sheet;
/** Buses, trucks and the like from both sides, from ahead and from behind (tools/forge/coat.py): past 36 m they are a plain hull with this on it. */
export const coatSheet=()=>coats;
const SAME={police:'cuvl'}; // the same body in service dress
export const forgedOf=type=>kept?.head[SAME[type] ?? type] ?? null;

/** How far along its lamp each red point lies, 0 to 1: a tall lamp from its foot up, a wide one from the middle of the car outward and round
 *  the corner. The brake burns in the second half alone (skin-shader.js). */
function tailShare(place,K,L,n) {
  const red=MATERIALS.indexOf('red'),box=[[9,-9],[9,-9]],at=v=>[place[v*3+1],Math.abs(place[v*3])+place[v*3+2]];
  for (let v=0;v<n;v++) if (K[v]===red && (L[v]===LIGHT.tail || L[v]===DIM)) at(v).forEach((q,k)=>{box[k]=[Math.min(box[k][0],q),Math.max(box[k][1],q)];});
  const tall=box[0][1]-box[0][0]>.8*(box[1][1]-box[1][0])?0:1,[a,b]=box[tall];
  return v=>Math.max(0,Math.min(1,(at(v)[tall]-a)/Math.max(.01,b-a)));
}
/** A forged body as a Shell, both halves, or null. */
export function forgedBody(type,detail) {
  const own=forgedOf(type),t=own?.[detail];
  if (!t) return null;
  const {buffer,at}=kept,n=t.v,P=new Int16Array(buffer,at+t.p,n*3),N=new Int8Array(buffer,at+t.n,n*3),K=new Uint8Array(buffer,at+t.k,n),L=new Uint8Array(buffer,at+t.l,n),I=new Uint16Array(buffer,at+t.i,t.t*3);
  const S=new Shell(),place=new Float64Array(n*3);
  S.skinned=true;
  for (let a=0;a<3;a++) for (let v=0,q=0;v<n;v++) {q=(q+P[a*n+v])<<16>>16;place[v*3+a]=q*t.q;}
  const other=new Int32Array(n),share=tailShare(place,K,L,n);
  for (const side of own.whole?[1]:[1,-1]) {
    for (let v=0;v<n;v++) {
      const x=place[v*3],nx=N[v];
      if (side<0 && x<1e-4 && nx===0) {other[v]=v;continue;} // on the middle line: one vertex for both halves
      const k=K[v],grille=k===MESH?'mesh':k===SLATS?'slats':null,name=grille ?? MATERIALS[k];
      let light=L[v];
      const look=name==='black' && detail==='near'?null:LOOK[name],l=Math.hypot(nx,N[n+v],N[2*n+v]) || 1;
      let ux=look?look[0]:-1,uy=look?look[1]:-1;
      if (name==='glass' && Math.abs(nx)<.6*l) uy=.6;
      if (name==='lamp') {if (light===LIGHT.head) uy=own.bowl && detail==='near'?2:.3;else if (light===LENS) uy=.7;else if (light===DAY) uy=1;else ux=uy=-1;}
      if (name==='red') {if (light===LIGHT.tail && detail==='near' && !own.whole) uy=1;else if (light===LIGHT.tail || light===DIM) uy=.45*share(v);else ux=uy=-1;}
      if (ux< -1.32) light=0;
      if (name==='amber' && own.bowl && detail==='near' && place[v*3+2]>0) {ux=-1.36;uy=3;} // cut plastic; it burns by its light, like any
      if (side<0 && (light===LIGHT.left || light===LIGHT.right)) light=LIGHT.left+LIGHT.right-light;
      other[v]=S.vertex(side*x,place[v*3+1],place[v*3+2],grille?M.gloss:name==='bed' && own.livery || M[name],light,[side*nx/l,N[n+v]/l,N[2*n+v]/l]);
      S.u[other[v]*2]=ux;S.u[other[v]*2+1]=uy;
    }
    for (let i=0;i<I.length;i+=3) S.i.push(other[I[i]],other[I[i+(side>0?1:2)]],other[I[i+(side>0?2:1)]]);
  }
  return S;
}
