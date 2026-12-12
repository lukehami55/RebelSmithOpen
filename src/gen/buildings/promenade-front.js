// A public walk can serve a second line of shops on the opposite side of
// a block. Keep the car-side address, pickup lane and tenant records intact.
const paths=new WeakMap();
function publicWalks(v) {
  if (!paths.has(v)) paths.set(v,(v.paths ?? []).filter(p=>
    !p.bridge && !p.sidewalk && /\b(boardwalk|promenade|esplanade)\b/i.test(p.name)));
  return paths.get(v);
}

export function promenadeFront(tile,e) {
  if (e.len<5 || !tile.vectors) return false;
  const walks=publicWalks(tile.vectors);
  if (!walks.length) return false;
  // Project each nearby segment into the wall frame. A crossing, a short
  // tangent at a corner or a path behind another building isn't a frontage.
  const n=Math.min(15,Math.max(5,Math.ceil(e.len/4))),step=e.len/n;
  let hits=0;
  const occupied=new Set();
  for (const path of walks) {
    const pts=path.read ?? path.points;
    for (let j=1;j<pts.length;j++) {
      const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z;
      const ds=dx*e.rx+dz*e.rz,dn=dx*e.nx+dz*e.nz;
      if (Math.abs(ds)<.01 || Math.abs(dn)>.58*Math.abs(ds)) continue;
      const s=(x-e.b[0])*e.rx+(z-e.b[1])*e.rz;
      const d=(x-e.b[0])*e.nx+(z-e.b[1])*e.nz;
      for (let i=0;i<n;i++) {
        if (occupied.has(i)) continue;
        const at=step*(i+.5),t=(at-s)/ds,depth=d+t*dn;
        if (t<0 || t>1 || depth<1.5 || depth>10) continue;
        let clear=true;
        for (let off=1;off<=depth;off+=1) {
          const ground=tile.surfaceAt?.(...e.at(at,off));
          if (['road','parking','driveway','water','building','pool'].includes(ground)) {clear=false;break;}
        }
        if (clear) {
          occupied.add(i);
          if (++hits>=n*.7) return true;
        }
      }
    }
  }
  return false;
}
