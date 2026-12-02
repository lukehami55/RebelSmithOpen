const BUCKET=24;
const key=(x,z)=>`${x}:${z}`;
const empty=Object.freeze([]);

// Keep the index bounded to the area our caller will actually query.
export function spatialBins(bounds) {
  const bins=new Map();
  function visit([left,top,right,bottom],pad,fn) {
    const minX=Math.floor(Math.max(left-pad,bounds[0])/BUCKET);
    const maxX=Math.floor(Math.min(right+pad,bounds[2])/BUCKET);
    const minZ=Math.floor(Math.max(top-pad,bounds[1])/BUCKET);
    const maxZ=Math.floor(Math.min(bottom+pad,bounds[3])/BUCKET);
    for (let z=minZ;z<=maxZ;z++) for (let x=minX;x<=maxX;x++) fn(key(x,z));
  }
  return {
    add(item,box,pad=0) {
      visit(box,pad,cell=>{
        const entries=bins.get(cell);
        if (entries) entries.push(item);
        else bins.set(cell,[item]);
      });
    },
    at(x,z) {return bins.get(key(Math.floor(x/BUCKET),Math.floor(z/BUCKET))) ?? empty;},
    over(box) {
      const items=new Set();
      visit(box,0,cell=>{for (const item of bins.get(cell) ?? empty) items.add(item);});
      return items;
    },
  };
}
