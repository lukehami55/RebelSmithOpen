// Optional event recipe. Only callers with a designated, clear plaza
// supply the boundary. Ordinary road and park generation never invokes it.
import {hashString} from '../../core/rng.js';
import {rectFrame,wholeBoxInside,yawX} from './geometry.js';
import {linear} from './palette.js';
import {PATTERN} from './builder.js';

const colours=s=>s.split(' ').map(linear);
const [cloth,cedar,board,white,green]=colours('#f1e4c9 #aa7341 #21302d #faf5df #457333');
const cloths=colours('#215d66 #b35039 #967447 #d4a63b #40664f #374f75 #a74d5e #68928c');
const produce=colours('#df4932 #c0d047 #f4a127 #b56386 #629339 #eecc41');
const loaves=colours('#cb813e #eca74d #d99150');
const flowers=colours('#ffdb51 #f6a7c0 #ece2ea');
const roofs=[2,5,11,14,15,6,13,11];
const rim=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)]);

export function planMarket({id,plaza,active=false,clear,frame}) {
  const f=active && plaza?.outer?.length>=3 && clear && (frame ?? rectFrame(plaza.outer));
  if (!f || f.hu<4 || f.hv<4) return null;
  const pieces=[],stands=[],yaw=yawX(f.ux,f.uz),rows=f.hv>=7.2?[-1,1]:[1];
  const n=Math.min(8,Math.floor((2*f.hu-2)/5.5)),seed=hashString(String(plaza.id ?? id))%8;
  // Leave cross passages between pairs wherever the square is wide enough.
  const gaps=Math.floor((n-1)/2),gap=gaps?Math.max(0,Math.min(1.65,(2*f.hu-5.5*n)/gaps)):0;
  for (const side of rows) for (let i=0;i<n;i++) {
    const u=(i-(n-1)/2)*5.5+(Math.floor(i/2)-gaps/2)*gap;
    // Try the edge first, then step clear of a perimeter walk. A narrow
    // cut-out can fall between all nine probes, so check the whole box.
    let stand;
    for (const setback of [2.85,5.65,8.45]) {
      if (setback>2.85 && f.hv-setback<4) break;
      const s=f.shift(u,side*(f.hv-setback),2.45,2.42);
      if (!wholeBoxInside(s,plaza,.18) || !clear(s)) continue;
      stand=s;break;
    }
    if (!stand) continue;
    const {x,z}=stand,style=(seed+i+(side>0?0:3))%8,variant=roofs[style],sy=.86+(style*3%5)*.035;
    const key=side+'-'+i;
    pieces.push({kind:'site.canopy',x,z,yaw,sy,variant,open:true,id:key});
    stands.push({stand,front:-side,style,sy,key});
  }
  if (!stands.length) return null;
  return {kind:'market',id,pieces,regions:[],fences:[],paint:[],
    build(ctx) {
      for (const q of stands) if (ctx.own(q.stand.x,q.stand.z)) {
        ctx.build.mark('r:market:'+id+':'+q.key);
        stall(ctx,q);
        ctx.build.mark(null);
      }
    }};
}

function stall({build,tile,collide},{stand:s,front,style,sy,key}) {
  const y=tile.height(s.x,s.z),tint=cloths[style],type=style%3;
  // Work in the vendor's frame, facing the customer aisle.
  const at=(u,d,h)=>{const [x,z]=s.at(u*front,d*front);return [x,y+h,z];};
  const box=(u,d,w,b,h0,h1,c,pattern=0,fade=140)=>build.box(...s.at(u*front,d*front),s.ux,s.uz,w,b,y+h0,y+h1,c,pattern,{fade});
  const face=(u,d,w,h0,h1,c,fade=90)=>build.quad(at(u-w,d,h0),at(u+w,d,h0),at(u+w,d,h1),at(u-w,d,h1),
    [[0,0],[w*2,0],[w*2,h1-h0],[0,h1-h0]],c,0,fade);
  const w=1.42+.11*(style%3),h=.84+.04*(style%4),d=1.05;
  box(0,d,w-.05,.37,-.04,h-.055,type===0?cedar:tint,type===0?PATTERN.boards:0);
  box(0,d,w,.42,h-.055,h,type===2?cedar:cloth,PATTERN.timber);
  face(0,d+.377,w-.05,.12,.17,type===0?tint:cloth);
  face(0,d+.377,w-.05,h-.16,h-.12,cloth);
  collide({type:'prism',kind:'market',material:'wood',ring:s.rect(-w,front*d-.42,w,front*d+.42),y0:y-.1,y1:y+h+.21},key);

  // Striped or hemmed valances, with the canopy's own eave height.
  const top=2.98*sy,hem=top-(style%2?.26:.36);
  build.slab(...s.at(0,front*2.1),s.ux,s.uz,2.08,.014,y+hem,y+top,tint,0,160,0,true);
  if (style%2) face(0,2.119,2.08,hem+.025,hem+.082,cloth);
  else for (let j=-4;j<=4;j+=2) face(j*.46,2.119,.23,hem,top,cloth);
  for (const u of [-2.1,2.1]) for (const v of [-2.1,2.1]) {
    const [x,z]=s.at(u,v);
    collide({type:'cylinder',kind:'post',material:'metal',x,z,r:.07,y0:y-.1,y1:y+3.05*sy},key+'-'+u+'-'+v);
  }

  // Smooth radial normals give each item a rounded highlight with six
  // triangles. There is no hidden lower hemisphere inside the crate.
  function mound(u,v,a,r,b,l,c) {
    const o=build.vertex(at(u,v,a+l),[0,1,0],c,0,0,0,55);
    for (const [du,dv] of rim) {
      const normal=[front*(s.ux*du-s.uz*dv)*.94,.34,front*(s.uz*du+s.ux*dv)*.94];
      build.vertex(at(u+du*r,v+dv*b,a),normal,c,0,0,0,55);
    }
    for (let k=0;k<6;k++) build.i.push(o,o+1+(k+1)%6,o+1+k);
  }
  const count=type===2?2:3;
  for (let j=0;j<count;j++) {
    const u=(j-(count-1)/2)*w*1.78/count,b=w*.8/count,lip=h+.112+(j%2)*.055;
    box(u,d,b,.32,h,lip,cedar,PATTERN.timber,80);
    face(u,d+.327,b,lip-.07,lip-.047,board,50);
    if (type===2) {
      for (const k of [-1,0,1]) {
        const x=u+k*b*.63,peak=lip+.18+.06*((j+k+2)%3);
        mound(x,d,lip,.2,.29,peak-lip,green);
        mound(x,d,peak-.065,.145,.175,.15,flowers[(style+j+k)%3]);
      }
    } else if (type===1) {
      for (const k of [-1,0,1]) mound(u+k*b*.63,d,lip,.13,.31,.16,loaves[(style+j+k)%3]);
    } else {
      const c=produce[(j+style)%6];
      for (const k of [-1,0,1]) mound(u+k*b*.63,d+.13,lip,.122,.14,.155,c);
      for (const k of [-1,1]) mound(u+k*b*.33,d-.1,lip,.145,.17,.22,c);
    }
  }
  // A small wood-framed menu near one end. No invented prices or sponsors.
  const x=(style%2?1:-1)*(w-.31);
  box(x,.71,.27,.035,h,h+.76,cedar,PATTERN.timber,90);
  face(x,.75,.23,h+.33,h+.72,board,75);
  for (const [a,b] of [[.63,.16],[.54,.11],[.46,.14]]) face(x,.756,b,h+a,h+a+.018,white,48);
}
