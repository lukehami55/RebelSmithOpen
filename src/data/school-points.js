import {geoBounds,toWorld} from './geography.js';

// The school point can be on the other side of the building. Read the
// same margin as the roof search, including across a whole degree.
export function schoolKeys(bounds,origin) {
  const [w,s,e,n]=geoBounds(bounds.map((v,i)=>v+(i<2?-220:220)),origin);
  const keys=[];
  for (let x=Math.floor(w);x<=Math.floor(e);x++)
    for (let y=Math.floor(s);y<=Math.floor(n);y++) keys.push(x+','+y);
  return keys;
}

export function schoolPoints(cells,bounds,origin) {
  const list=[],[w,n,e,s]=bounds;
  for (const [key,data] of cells) {
    if (!data) continue;
    const [lon,lat]=key.split(',').map(Number),v=new DataView(data);
    for (let i=0;i+5<=data.byteLength;i+=5) {
      if ((v.getUint8(i+4)&7)!==1) continue;
      const [x,z]=toWorld(lat+v.getUint16(i+2,true)/50000,lon+v.getUint16(i,true)/50000,origin);
      if (x>=w-220 && x<e+220 && z>=n-220 && z<s+220) list.push({x,z});
    }
  }
  return list;
}

// Only one exchange per degree per worker. The page returns whatever
// arrived during normal terrain/imagery loading, without awaiting a file.
export function visitSchools(epoch) {
  const cells=new Map();
  return {
    warm(keys) {
      const cold=keys.filter(key=>!cells.has(key));
      if (cold.length) postMessage({type:'schoolWarm',epoch,keys:cold});
    },
    take(keys,cached) {
      return Promise.all(keys.map(key=>{
        if (!cells.has(key)) {
          const {port1,port2}=new MessageChannel();
          cells.set(key,new Promise(resolve=>{
            port1.onmessage=({data})=>{port1.close();resolve([key,data]);};
            postMessage({type:'schoolCell',epoch,cell:key,cached:cached?.find(row=>row[0]===key)?.[1],port:port2},[port2]);
          }));
        }
        return cells.get(key);
      }));
    }
  };
}
