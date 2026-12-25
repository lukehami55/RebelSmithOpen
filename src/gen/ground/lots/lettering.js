// Words and arrows painted on pavement, built of convex strokes. Letters stand on a 4 x 6 grid.
import {laneArrow} from '../../roads/symbols.js';
const G={A:'0006 0626 2620 0323',B:'0006 0016 1615 1323 0313 2321 2110 1625 2523',C:'2606 0600 0020',D:'0006 0616 1624 2422 2210 1000',E:'2606 0600 0020 0313',F:'0006 0626 0313',G:'2606 0600 0020 2023 2313',
  H:'0006 2026 0323',I:'1016',K:'0006 0326 0320',L:'0600 0020',M:'0006 0613 1326 2620',N:'0006 0620 2026',O:'0006 0626 2620 2000',P:'0006 0626 2623 2303',R:'0006 0626 2623 2303 1320',
  S:'2606 0603 0323 2320 2000',T:'0626 1610',U:'0600 0020 2026',V:'0610 1026',W:'0600 0013 1320 2026',X:'0026 0620',Y:'0613 1326 1310',
  0:'0006 0626 2620 2000',1:'1016 0516',2:'0626 2623 2303 0300 0020',3:'0626 2620 2000 0323',4:'0603 0323 2620',5:'2606 0603 0323 2320 2000',6:'2606 0600 0020 2023 2303',7:'0626 2610',8:'0006 0626 2620 2000 0323',9:'2303 0306 0626 2620'};

/** Strokes of a line of text: [[x0,y0,x1,y1]...] with unit letter height 6, and its width. */
export function strokes(text) {
  const out=[];
  let x=0;
  for (const ch of text) {
    const g=G[ch];
    if (g) for (const s of g.split(' ')) out.push([x+ +s[0],+s[1],x+ +s[2],+s[3]]);
    x+=ch==='I'?2.2:ch===' '?1.6:3.1;
  }
  return {list:out,width:x-1.1};
}

/** lines read by someone travelling along (dx,dz): the first line is nearest to them. */
export function paintWords(paint,{x,z,dx,dz,lines,size=1.2},color) {
  const sx=size/2.6,sy=size*1.9/6,gap=size*2.5,pen=.085*size+.04;
  lines.forEach((text,k)=>{
    const {list,width}=strokes(text),f0=k*gap,o=[x,z];
    for (const [ax,ay,bx,by] of list) {
      const p=[f0+ay*sy,(ax-width/2)*sx],q=[f0+by*sy,(bx-width/2)*sx],l=Math.hypot(q[0]-p[0],q[1]-p[1]) || 1,u=[(q[0]-p[0])/l,(q[1]-p[1])/l],e=pen*.5;
      paint.polygon(o,dx,dz,[[p[0]-u[0]*e-u[1]*pen/2,p[1]-u[1]*e+u[0]*pen/2],[q[0]+u[0]*e-u[1]*pen/2,q[1]+u[1]*e+u[0]*pen/2],[q[0]+u[0]*e+u[1]*pen/2,q[1]+u[1]*e-u[0]*pen/2],[p[0]-u[0]*e+u[1]*pen/2,p[1]-u[1]*e-u[0]*pen/2]],color);
    }
  });
}

const bar=(f0,f1,r0,r1)=>[[f0,r0],[f1,r0],[f1,r1],[f0,r1]];
export function paintArrow(paint,{x,z,dx,dz,turns='s'},color) {
  // One outline (roads/symbols.js), centred where the parts were: no part painted over another.
  if (paint.shape) {const sym=laneArrow(turns,'standard'),L=sym.box[2];paint.shape([x-dx*L*.5,z-dz*L*.5],dx,dz,sym,color);return;}
  const part=s=>paint.polygon([x,z],dx,dz,s,color);
  part(bar(-1.3,turns.includes('s')?.5:.45,-.07,.07));
  if (turns.includes('s')) part([[.4,-.34],[1.35,0],[.4,.34]]);
  for (const [k,s] of [['l',-1],['r',1]]) if (turns.includes(k)) {part([[.1,0],[.45,0],[.62,s*.4],[.42,s*.45]]);part([[.8,s*.36],[.15,s*.44],[.44,s*.92]]);}
}
