// Optional event recipe. Only callers with a designated, clear plaza
// supply the boundary. Ordinary road and park generation never invokes it.
import {boxInside,rectFrame,yawX} from './geometry.js';
import {linear} from './palette.js';

export function planMarket({id,plaza,active=false,clear}) {
  const f=active && plaza?.outer?.length>=3 && clear && rectFrame(plaza.outer);
  if (!f || f.hu<4 || f.hv<4) return null;
  const pieces=[],stands=[],yaw=yawX(f.ux,f.uz),rows=f.hv>=7.2?[-1,1]:[1];
  const n=Math.min(8,Math.floor((2*f.hu-2)/5.5));
  // Opposed rows leave the centre for pedestrians. In a shallow plaza
  // keep the other half entirely open. Reject a whole occupied pitch.
  for (const side of rows) for (let i=0;i<n;i++) {
    const stand=f.shift((i-(n-1)/2)*5.5,side*(f.hv-2.85),2.45,2.42);
    if (!boxInside(stand,plaza,.18) || !clear(stand)) continue;
    const {x,z}=stand,variant=[2,5,10,14][(i+(side>0?0:2))%4];
    pieces.push({kind:'site.canopy',x,z,yaw,variant,open:true});
    stands.push({stand,side,i});
  }
  if (!stands.length) return null;
  return {kind:'market',id,pieces,regions:[],fences:[],paint:[],
    build({build,tile,own,collide}) {
      const wood=linear('#815237'),canvas=linear('#ebdaba'),trim=linear('#28585b');
      for (const {stand:s,side:k,i} of stands) {
        if (!own(s.x,s.z)) continue;
        const y=tile.height(s.x,s.z),key=k+'-'+i;
        const box=(u,v,w,d,a,b,c)=>build.box(...s.at(u,v),s.ux,s.uz,w,d,y+a,y+b,c);
        box(0,-k*1.05,1.54,.37,0,.84,wood);
        box(0,-k*1.05,1.6,.42,.84,.9,canvas);
        // A removable fabric valance, with no invented sponsor or date.
        box(0,-k*2.1,2.04,.024,2.46,2.98,trim);
        for (const u of [-1.54,0,1.54]) box(u,-k*2.1,.22,.028,2.46,2.98,canvas);
        collide({type:'prism',kind:'market',material:'wood',ring:s.rect(-1.6,-k*1.05-.42,1.6,-k*1.05+.42),y0:y-.1,y1:y+.9},key);
        for (const u of [-2.1,2.1]) for (const v of [-2.1,2.1]) {
          const [x,z]=s.at(u,v);
          collide({type:'cylinder',kind:'post',material:'metal',x,z,r:.07,y0:y-.1,y1:y+3.05},key+'-'+u+'-'+v);
        }
      }
    }};
}
