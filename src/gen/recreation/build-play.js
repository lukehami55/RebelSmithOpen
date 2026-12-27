// Coarse height returns give us the footprint and orientation, but not
// individual attachments. Keep the whole assembly on one level and one id.
import {SCHEMES,linear} from './palette.js';
import {yawX} from './geometry.js';

export function planDeck({frame:f,shape,home,finish,id,canopy}) {
  const pair=f.hu>=6.4 && f.hv>=5.8;
  const scheme=finish==='rubber-teal'?2:0;
  function make({tile,own,build:b,put,collide}) {
    if (!own(...home)) return;
    const y=tile.height(...home),key='deck';
    put({kind:pair?'play.measuredTwin':'play.measuredTower',x:f.x,z:f.z,y,yaw:yawX(f.ux,f.uz),
      variant:scheme,extra:-.46,id:key,r:0});
    if (canopy) {
      b.mark('r:playground:'+id+':'+key);
      const at=([u,v,h])=>{const [x,z]=f.at(u,v);return [x,y+h,z];};
      const bar=(a,d,r,c)=>b.bar(at(a),at(d),r,c,4,235);
      const face=(a,d,e,g,c)=>b.quad(at(a),at(d),at(e),at(g),[[0,0],[1,0],[1,1],[0,1]],c,0,235);
      const steel=linear(SCHEMES[scheme][1]),cloth=linear('#246ca7'),u=Math.min(f.hu-1.4,3.4),v=Math.min(f.hv-1.4,3.6);
      const points=[[-u,-v,4.6],[-u,v,3.8],[u,v,4.6],[u,-v,3.8]];
      for (const [x,z,h] of points) bar([x,z,-.15],[x,z,h+.1],.065,steel);
      // Four sloping panels meet at the low point of the stretched cloth.
      for (let i=0;i<4;i++) {
        const a=points[i],c=points[(i+1)%4],d=points[(i+3)%4];
        const mid=p=>[(a[0]+p[0])*.48,(a[1]+p[1])*.48,4.07];
        face(a,mid(c),[0,0,3.96],mid(d),cloth);
      }
      b.mark(null);
    }
    const reach=pair?2.65:.8;
    collide({type:'prism',kind:'play.deck',material:'metal',ring:f.rect(-.85,-reach,.85,reach),y0:y-.16,y1:y+1.25},key);
  }
  return {kind:'playground',id,measured:true,scheme,level:true,outline:shape,home,
    counts:{structure:1},regions:[{kind:'playground',...shape,finish}],pieces:[],paint:[],fences:[],
    borders:finish.startsWith('woodchips')?[{ring:shape.outer,style:'timber',chips:true}]:[],build:make};
}
