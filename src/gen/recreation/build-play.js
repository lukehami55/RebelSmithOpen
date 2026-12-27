// A single low deck under a pitched canopy where a height cluster is
// too coarse to resolve individual modules. Share the pad's border mesh
// and its draw, including shadow passes. The assembly falls as a unit.
import {SCHEMES,linear} from './palette.js';

export function planDeck({frame:f,shape,home,finish,id}) {
  const scheme=finish==='rubber-teal'?2:0;
  const [post,steel,slide,roof,rail]=SCHEMES[scheme].map(linear);
  function make({tile,own,build:b,collide}) {
    if (!own(...home)) return;
    const y=tile.height(...home),key='deck';
    const at=(u,v,h)=>{const [x,z]=f.at(u,v);return [x,y+h,z];};
    const box=(u,v,hu,hv,h,t,c)=>b.box(...f.at(u,v),f.ux,f.uz,hu,hv,y+h,y+t,c,0,{bottom:true,fade:235});
    const bar=(a,d,r,c)=>b.bar(at(...a),at(...d),r,c,4,235);
    const face=(a,d,e,g,c)=>b.quad(at(...a),at(...d),at(...e),at(...g),[[0,0],[1,0],[1,1],[0,1]],c,0,235);
    b.mark('r:playground:'+id+':'+key);
    box(0,0,.85,.8,1.12,1.25,steel);
    for (const s of [-1,1]) {
      for (const u of [-.8,.8]) box(u,s*.74,.054,.054,-.16,2.68,post);
      // Rails leave the full platform width open at the two landings.
      bar([-.8,s*.74,2.14],[.8,s*.74,2.14],.045,rail);
      for (let k=-4;k<=4;k++) bar([k*.16,s*.74,1.24],[k*.16,s*.74,2.14],.022,rail);
      face([-s*1.04,0,3.22],[s*1.04,0,3.22],[s*1.04,-s,2.66],[-s*1.04,-s,2.66],roof);
      bar([-1.04,s,2.66],[1.04,s,2.66],.05,roof);
      bar([-.8,s*.4,1.14],[-2.44,s*.4,.02],.052,steel);
      bar([-.8,s*.45,2.1],[-2.44,s*.45,.81],.046,post);
      bar([-2.44,s*.45,.81],[-2.44,s*.45,0],.045,post);
    }
    for (let i=0;i<6;i++) box(-1-i*.27,0,.14,.45,1.02-i*.18,1.09-i*.18,steel);
    // A short level start and curved runout, with moulded sidewalls.
    const run=[[.8,1.25],[1.12,1.23],[1.4,1.11],[2.44,.34],[2.71,.23],[3.1,.21]];
    for (let i=1;i<run.length;i++) {
      const [u,a]=run[i-1],[v,d]=run[i];
      face([u,.4,a],[v,.4,d],[v,-.4,d],[u,-.4,a],slide);
      for (const s of [-.4,.4]) bar([u,s,a+.055],[v,s,d+.055],.103,slide);
    }
    for (const s of [-.31,.31]) box(2.82,s,.05,.05,-.14,.21,steel);
    b.mark(null);
    collide({type:'prism',kind:'play.deck',material:'metal',ring:f.rect(-.85,-.8,.85,.8),y0:y-.16,y1:y+1.25},key);
  }
  return {kind:'playground',id,measured:true,scheme,level:true,outline:shape,home,
    counts:{structure:1},regions:[{kind:'playground',...shape,finish}],pieces:[],paint:[],fences:[],
    borders:finish.startsWith('woodchips')?[{ring:shape.outer,style:'timber'}]:[],build:make};
}
