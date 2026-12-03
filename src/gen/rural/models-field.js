import * as THREE from 'three';
import {ROWS} from './read-field.js';
export const steel={c:'#a6aaa7',m:1},wood={c:'#807052',m:3},rubber={c:'#302e29',m:6},straw='#b69852';
export const tyre=(m,x,y,z,r,w)=>m.bar([x-w/2,y,z],[x+w/2,y,z],r,rubber,10,true);
const greens={corn:['#486835','#789249'],soybean:['#4f7035','#819143'],grain:['#bca25d','#ccb976'],cotton:['#596d3e','#e7dfcb'],vegetable:['#4a743e','#7d954d'],sorghum:['#5e753a','#927141'],plasticulture:['#44423b','#687447'],bare:['#81684c','#906b49'],hay:['#b4a15e','#c0a65c']};
export const fieldModels={};
// One closed canopy runs from end to end. Section endpoints share their silhouette
// across seeds so neighbouring lengths meet. Only the interior blades vary.
export function cropBundle(m,kind,seed=0,detail=true,single=false) {
  const positions=[],colors=[],rows=single?1:ROWS[kind] ?? 6;
  const [lo,hi]=greens[kind].map(c=>new THREE.Color(c)),tall=kind==='corn' || kind==='sorghum';
  const grain=kind==='grain',hay=kind==='hay',tipColour=new THREE.Color(kind==='sorghum'?'#946940':'#c0b37d');
  const emit=(v,t)=>{positions.push(...v);colors.push(lo.r+(hi.r-lo.r)*t,lo.g+(hi.g-lo.g)*t,lo.b+(hi.b-lo.b)*t);};
  const face=(a,b,c,t)=>{emit(a,t*.69);emit(b,t);emit(c,t*.9);};
  for (let i=0;i<rows;i++) {
    const x=i-(rows-1)/2,noise=(j,k)=>.5+.5*Math.sin(i*19.3+j*9.9+seed*43.7+k*2.73);
    if (tall && detail) {
      // Repeated stalks have offset crowns. Each broad, folded leaf also fills some
      // space behind its neighbour so the stand reads as foliage from road height.
      const count=5;
      for (let j=0;j<count;j++) {
        const z=(j+.22+.45*noise(j,3))/count-.5,h=.88+.12*noise(j,2),d=(j+i)%2?1:-1;
        const base=[x,-.13,z],mid=[x,.54*h,z],peak=[x+d*.19,.85*h,z+.025];
        const left=[x-d*.54,.71*h,z-.09],right=[x+d*.57,.57*h,z+.055];
        face(base,[x-d*.23,.45*h,z-.071],peak,.33);
        face(mid,[x-d*.31,.84*h,z-.053],left,.68);
        face(mid,peak,right,.85);
        face([x-d*.25,.46*h,z+.078],mid,[x+d*.39,.73*h,z+.104],.60);
        face([x-.055,.65*h,z],[x,.99*h,z+.01],[x+.07,.82*h,z+.012],.88);
        const tone=tipColour;
        const baseIndex=colors.length;
        face([x-.115,.92*h,z-.009],[x+.08,1.035*h,z+.004],[x+.025,.89*h,z+.014],1);
        for (let k=baseIndex;k<colors.length;k+=3) {colors[k]=tone.r;colors[k+1]=tone.g;colors[k+2]=tone.b;}
      }
      continue;
    }
    if (!detail) {
      const width=hay?.115:kind==='bare'?.34:.37,crest=tall?.61:hay?.73:.84;
      for (const d of [-1,1]) {
        const a=[x+d*width,-.16,-.5],b=[x,crest,-.5],c=[x,crest,.5],e=[x+d*width,-.16,.5];
        if (d<0) {face(a,e,b,.20);face(b,e,c,.36);} else {face(a,b,e,.26);face(e,b,c,.44);}
      }
      continue;
    }
    const w=hay?.14:kind==='bare'?.37:.48,peak=tall?.73:grain?.92:.98;
    let prev;
    const segments=detail?(grain?2:3):1;
    for (let j=0;j<=segments;j++) {
      const end=j===0 || j===segments,z=j/segments-.5,h=peak*(end?.96:.88+.12*noise(j,0));
      const drift=end?0:(noise(j,1)-.5)*.10;
      const section=[[x-w,-.10,z],[x-w*.58+drift,h*.85,z],[x+drift,h,z],[x+w*.62+drift,h*.8,z],[x+w,-.10,z]];
      if (prev) for (let k=0;k<4;k++) {
        const t=(grain || hay?.73:.48)+(noise(j,k)-.5)*.34;
        face(prev[k],section[k],prev[k+1],t);face(prev[k+1],section[k],section[k+1],t);
      }
      prev=section;
    }
    if (!detail) continue;
    if (grain) for (let j=0;j<2;j++) {
      const z=(j+.16+.62*noise(j,2))/2-.5,h=.88+.13*noise(j,4),s=noise(j,3)>.5?1:-1;
      // Broad folded blades break the silhouette in both the row and cross-row directions.
      const root=[x,.63,z],tip=[x+s*.70,h*.72,z+.038],crest=[x+s*.38,h*.94,z+.026];
      face(root,[x+s*.30,h*.80,z-.032],crest,.65);face(crest,[x+s*.30,h*.80,z-.032],tip,.72);
      face([x-.08,h*.86,z-.009],[x+.02,h+.045,z],[x+.11,h*.88,z+.015],1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  m.add(g,'#ffffff');g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
}
for (const kind of Object.keys(greens)) {
  fieldModels[kind]=m=>cropBundle(m,kind);
  fieldModels[kind+'B']=m=>cropBundle(m,kind,7);
  fieldModels[kind+'End']=m=>cropBundle(m,kind,0,true,true);
}
function vine(m,double) {
  for (const z of [-.49,0,.49]) m.box(.10,1.05,.009,0,.48,z,wood);
  for (const x of double?[-.22,.22]:[0]) {
    for (const h of [.43,.83]) m.beam([x,h,-.5],[x,h,.5],.018,.014,steel);
    for (let i=0;i<4;i++) {
      const z=-.375+i*.25;
      m.box(.09,.58,.008,x,.24,z,wood);
      m.box(double?.26:.53,.57,.238,x,.71,z,i%2?'#536737':'#64794a',{rz:i%2?.06:-.04});
    }
  }
}
function vineBlock(m,double) {
  // The canopy hides the rear faces of the trellis. Two posts, an exposed
  // crosswire and open-bottom foliage keep four complete rows in a single draw.
  const verts=[],colors=[];
  const tri=(a,b,c,color)=>{
    const tint=new THREE.Color(color);verts.push(...a,...b,...c);
    for (let i=0;i<3;i++) colors.push(tint.r,tint.g,tint.b);
  };
  for (const x of [-4.5,-1.5,1.5,4.5]) {
    for (const z of [-.25,.25]) m.box(.105,1.08,.008,x,.48,z,wood);
    for (const u of double?[-.24,.24]:[0]) {
      const n=double?2:4,w=double?.19:.36;
      let prev;
      for (let k=0;k<=n;k++) {
        const z=k/n-.5,h=k%n===0?.93:.89+.085*Math.sin(k*3.7+x);
        const cur=[[x+u-w,h-.4,z],[x+u-w*.76,h-.035,z],[x+u+w*.62,h,z],[x+u+w,h-.42,z]];
        if (prev) for (let j=0;j<3;j++) {
          const color=j===1?(k%2?'#6c8049':'#788755'):j===0?'#54683d':'#5d7043';
          tri(prev[j],cur[j],prev[j+1],color);tri(prev[j+1],cur[j],cur[j+1],color);
        }
        prev=cur;
      }
    }
    tri([x,.41,-.5],[x,.43,-.5],[x,.41,.5],'#858877');
    tri([x,.43,-.5],[x,.43,.5],[x,.41,.5],'#858877');
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.computeVertexNormals();
  m.add(g,'#ffffff');g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
}
Object.assign(fieldModels,{
  vine:m=>vine(m,false),vineDouble:m=>vine(m,true),
  vineBlock:m=>vineBlock(m,false),vineDoubleBlock:m=>vineBlock(m,true),
  pivotHead(m) {
    m.box(2.4,.32,2.4,0,.08,0,'#a39e8d');m.post(0,.15,0,3.65,.14,steel,10);
    for (const a of [-1,1]) for (const b of [-1,1]) m.bar([a,.18,b],[0,3.5,0],.065,steel,5);
    m.box(.55,.74,.29,.48,1.43,.24,'#757a6e');
  },
  pivotSpan(m) {
    m.bar([0,3.8,-24],[0,3.8,24],.11,steel,8);
    for (const s of [-1,1]) for (let j=0;j<6;j++) {
      const z=-24+j*8,low=i=>3.8-Math.sin(Math.PI*i/6)*1.05;
      m.bar([s*.46,low(j),z],[s*.46,low(j+1),z+8],.038,steel,4);
      m.bar([s*.46,low(j),z],[0,3.8,z+4],.03,steel,4);
      m.bar([0,3.8,z+4],[s*.46,low(j+1),z+8],.03,steel,4);
    }
    for (let i=0;i<8;i++) {const z=-21+i*6;m.bar([0,3.8,z],[.12,.87,z+.1],.025,rubber,4);m.post(.12,.76,z+.1,.12,.10,'#434c47',5);}
  },
  pivotTower(m) {
    for (const s of [-1,1]) {
      m.bar([s*1.65,.61,0],[0,3.8,0],.11,steel,6);
      m.bar([s*1.58,.62,-.20],[s*1.58,.62,.20],.66,rubber,12,true);
      m.bar([s*1.58,.62,-.215],[s*1.58,.62,.215],.28,steel,10,true);
    }
    m.bar([-1.65,.61,0],[1.65,.61,0],.15,steel,6);
  },
  endGun(m) {m.bar([0,0,-.2],[0,.31,.18],.10,steel,6);m.bar([0,.31,.18],[0,.58,1.13],.07,'#947658',7,true);},
});
