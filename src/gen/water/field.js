// The colour of water that has no one body to read: rivers, bays, the sea, lakes past all measure. Readings of 64 m cells
// of the coarse mosaic that lie wholly in mapped water, blended over 240 m: a smooth field of position that a tile, its
// neighbour and the far patch all compute alike. Two flights that meet become a slow change.
import {FALLBACK,classifyWater} from './tone.js';

const CELL=64,RADIUS=3.7,INSET=12;
// What the photographs call blue-green is mostly sky: running water and shallows are browner than they look.
const LEAST={river:1.4,stream:1.4,canal:1.15,pond:.95,bay:.3,ocean:.2,lake:.1,basin:.6};

/** color(x,z,out) -> rgb or null; wet(x,z) -> mapped water. Returns sample(x,z,kind,out[2]) -> [hue,pale]. */
export function waterField(color,wet) {
  const cells=new Map(),nodes=new Map(),c=[0,0,0];
  const cell=(i,j)=>{
    const key=i*65536+j;
    if (cells.has(key)) return cells.get(key);
    const list=[];
    let all=0;
    for (let z=j*CELL+4;z<(j+1)*CELL;z+=8) for (let x=i*CELL+4;x<(i+1)*CELL;x+=8) {
      if (!wet(x,z) || !wet(x+INSET,z) || !wet(x-INSET,z) || !wet(x,z+INSET) || !wet(x,z-INSET)) continue;
      all++;
      if (color(x,z,c)) list.push([c[0],c[1],c[2]]);
    }
    const q=list.length>7?classifyWater(list):null,out=q && [q[0],q[1],list.length/64];
    cells.set(key,out);
    return out;
  };
  const node=(i,j)=>{
    const key=i*65536+j;
    if (nodes.has(key)) return nodes.get(key);
    let a=0,b=0,w=0;
    const u=i-.5,v=j-.5;
    for (let q=Math.ceil(v-RADIUS);q<=v+RADIUS;q++) for (let p=Math.ceil(u-RADIUS);p<=u+RADIUS;p++) {
      const d=((p-u)**2+(q-v)**2)/RADIUS**2;
      if (d>=1) continue;
      const r=cell(p,q),k=r?(1-d)*(1-d)*r[2]:0;
      if (k) {a+=r[0]*k;b+=r[1]*k;w+=k;}
    }
    const out=[a,b,w];
    nodes.set(key,out);
    return out;
  };
  return (x,z,kind,out=[0,0])=>{
    const u=x/CELL,v=z/CELL,i=Math.floor(u),j=Math.floor(v),fx=u-i,fz=v-j,base=FALLBACK[kind] ?? FALLBACK.lake,K=.6;
    let a=base[0]*K,b=base[1]*K,w=K;
    for (const [n,k] of [[node(i,j),(1-fx)*(1-fz)],[node(i+1,j),fx*(1-fz)],[node(i,j+1),(1-fx)*fz],[node(i+1,j+1),fx*fz]]) {a+=n[0]*k;b+=n[1]*k;w+=n[2]*k;}
    out[0]=Math.max(LEAST[kind] ?? 0,a/w);out[1]=b/w;
    return out;
  };
}
