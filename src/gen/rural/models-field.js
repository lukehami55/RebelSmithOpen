import * as THREE from 'three';
export const steel={c:'#a6aaa7',m:1},wood={c:'#807052',m:3},rubber={c:'#302e29',m:6},straw='#b69852';
export const tyre=(m,x,y,z,r,w)=>m.bar([x-w/2,y,z],[x+w/2,y,z],r,rubber,10,true);
const beds={plasticulture:['#44423b','#687447'],bare:['#81684c','#906b49']};
export const fieldModels={};
// Bare earth and plastic mulch are continuous opaque beds.
export function cropBundle(m,kind,seed=0,detail=true,single=false) {
  const colors=beds[kind].map(c=>new THREE.Color(c)),positions=[],tones=[];
  const face=(a,b,c,t)=>{
    for(const p of [a,b,c]){
      positions.push(...p);const tint=colors[0].clone().lerp(colors[1],t);
      tones.push(tint.r,tint.g,tint.b);
    }
  };
  for(let row=0;row<(single?1:6);row++){
    const x=row-(single?0:2.5),n=detail?3:1;
    let prev=null;
    for(let j=0;j<=n;j++){
      const z=j/n-.5,h=j===0 || j===n?.92:.80+.18*Math.sin(row*3+j+seed);
      const cur=[[x-.4,-.12,z],[x-.23,h,z],[x+.23,h,z],[x+.4,-.12,z]];
      if(prev)for(let k=0;k<3;k++){
        const t=k===1?.84:.27;face(prev[k],cur[k],prev[k+1],t);face(prev[k+1],cur[k],cur[k+1],t);
      }
      prev=cur;
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  m.add(g,'#ffffff');g.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
}
for(const kind of Object.keys(beds)){
  fieldModels[kind]=m=>cropBundle(m,kind);
  fieldModels[kind+'B']=m=>cropBundle(m,kind,7);
  fieldModels[kind+'End']=m=>cropBundle(m,kind,0,true,true);
}
function trellis(m,double,rows) {
  for (const x of rows) {
    for (const z of [-.25,.25]) {
      // Open triangular sections keep the posts and three trained stems
      // per bay. The closed caps and arms buried in foliage cost more
      // than the canopy itself in large contiguous blocks.
      m.add(new THREE.CylinderGeometry(.06,.06,1.08,3,1,true).scale(1,1,1/12).translate(x,.48,z),wood);
      if (double) m.box(.65,.055,.009,x,.85,z,steel);
    }
    // Build round wood in metres before normalising to a 12 m trellis bay.
    // Rotating a skinny beam after normalisation stretches its cross section.
    for(const z of [-4,0,4]){
      const start=m.parts.length,bark={c:'#574b3c',m:3};
      // Lean each trunk into the cordon wire.
      m.bar([x+.045,-.12,z],[x,.85,z+.05],.05,bark,3);
      for(let i=start;i<m.parts.length;i++)m.parts[i].scale(1,1/1.7,1/12);
    }
    for (const off of double?[-.28,.28]:[0])
      m.bar([x+off,.44,-.5],[x+off,.44,.5],.01,steel,3);
  }
}
Object.assign(fieldModels,{
  vine:m=>trellis(m,false,[0]),vineDouble:m=>trellis(m,true,[0]),
  vineBlock:m=>trellis(m,false,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:m=>trellis(m,true,[-4.5,-1.5,1.5,4.5]),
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
