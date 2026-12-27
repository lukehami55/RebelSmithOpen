// The lane sheet lies a finger above the street, in pieces as wide as half a lane and four metres long. Where the street bends, the
// street's own triangles come up through such a piece, and what was hidden looked like a pale patch with a torn outline. There the piece
// is lifted a little, or cut along the street's triangles so that each part of it lies flat on one.
// Metres the street may come up toward the sheet; up to RAISE the whole piece is lifted, which costs nothing, beyond it is cut.
const GAP=.006,RAISE=.035;

/**
 * sheet: {position, uv, color (4 a corner), index} as plain lists, changed in place. ground(x,z): the street's height at a corner of its
 * lattice of `cell` metres from the corner w,n. lift: how high the sheet lies. skip(corner): it lies on something else (a deck).
 */
export function drapeSheet(sheet,ground,{w,n,cell=2,lift,skip=()=>false}) {
  const {position:P,uv:T,color:C,normal:N}=sheet,index=[],parts=[],heights=new Map(),made=new Map();
  const node=(i,j)=>{const k=(i+4096)*8192+j+4096;let y=heights.get(k);if (y===undefined) heights.set(k,y=ground(w+i*cell,n+j*cell));return y;};
  // Every square of the lattice is two flat pieces, cut from its north-east to its south-west corner (ground/mesh.js), but beside a kerb or a
  // change of finish the other way as often. The higher of the two is taken: whichever was laid, the sheet is over it.
  const flat=(x,z)=>{
    const u=(x-w)/cell,v=(z-n)/cell,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=node(i,j),p=node(i+1,j),q=node(i,j+1),f=node(i+1,j+1);
    return Math.max(a+b<=1?o+(p-o)*a+(q-o)*b:f+(q-f)*(1-a)+(p-f)*(1-b),a>=b?o+(p-o)*a+(f-p)*b:o+(q-o)*b+(f-q)*a);
  };
  const corner=k=>[P[k*3],P[k*3+2],T[k*2],T[k*2+1],C[k*4],C[k*4+1],C[k*4+2],C[k*4+3],P[k*3+1]];
  const put=q=>{
    // The metres along the way too: two ways that meet count on their own, and one corner for both would draw all that lies between the
    // counts into the next piece.
    const key=`${Math.round(q[0]*1000)},${Math.round(q[1]*1000)},${Math.round(q[2]*200)},${Math.round(q[3]*50)},${q[6]}`;
    let id=made.get(key);
    if (id===undefined) {
      made.set(key,id=P.length/3);
      P.push(q[0],flat(q[0],q[1])+lift,q[1]);N.push(0,1,0);T.push(q[2],q[3]);C.push(q[4],q[5],q[6],q[7]);
    }
    return id;
  };
  // The families of lines along which the street's pieces meet.
  const families=[q=>(q[0]-w)/cell,q=>(q[1]-n)/cell,q=>(q[0]-w+q[1]-n)/cell,q=>(q[0]-w-q[1]+n)/cell];
  const split=(shape,f)=>{
    if (f===families.length) {parts.push(shape);return;}
    const at=families[f];
    let rest=shape;
    for (let line=Math.floor(Math.min(...shape.map(at))+1e-6)+1,last=Math.max(...shape.map(at))-1e-6;line<last;line++) {
      const under=[],over=[];
      for (let k=0;k<rest.length;k++) {
        const a=rest[k],b=rest[(k+1)%rest.length],s=at(a)-line,t=at(b)-line;
        if (s<=1e-9) under.push(a);
        if (s>=-1e-9) over.push(a);
        if (s<-1e-9 && t>1e-9 || s>1e-9 && t<-1e-9) {const m=s/(s-t),c=a.map((v,i)=>v+(b[i]-v)*m);under.push(c);over.push(c);}
      }
      if (under.length>2) split(under,f+1);
      rest=over;
      if (rest.length<3) return;
    }
    split(rest,f+1);
  };
  const raised=new Map();
  for (let t=0;t<sheet.index.length;t+=3) {
    const k=[sheet.index[t],sheet.index[t+1],sheet.index[t+2]];
    if (k.some(skip)) {index.push(...k);continue;}
    // Both are flat between these cuts, so where the street comes nearest is a corner of one of the parts.
    parts.length=0;
    split(k.map(corner),0);
    let sunk=0;
    for (const part of parts) for (const q of part) sunk=Math.max(sunk,flat(q[0],q[1])+lift-q[8]);
    if (sunk<=RAISE) {
      if (sunk>GAP) for (const c of k) raised.set(c,Math.max(raised.get(c) ?? 0,sunk));
      index.push(...k);
    } else for (const part of parts) {
      const ids=part.map(put);
      for (let c=2;c<ids.length;c++) if (ids[0]!==ids[c-1] && ids[c-1]!==ids[c] && ids[c]!==ids[0]) index.push(ids[0],ids[c-1],ids[c]);
    }
  }
  for (const [c,y] of raised) P[c*3+1]+=y;
  sheet.index=index;
}
