// The shop of a filling station: glass from end to end under a flat shade, hung with the bills such shops hang, blank walls at the
// sides, posts along the walk so that nobody parks in the milk. A mountain chain's shop stands between piers of stone and timber.
import {box,polygon,post} from './mesh.js';
import {lettering} from './signs.js';
import {FADE} from './shell.js';
import {FINISH,WALL,rgb,scale} from './style.js';
import {OPEN} from './openings.js';
import {cladPier} from '../brands/pieces.js';
import {spaceOf} from '../../world/clearance.js';

// [words, paper, ink]: what every such shop sells, never a brand.
const BILLS=[['ICE','#1f5fae','#f4f6f8'],['COLD BEER','#b3202a','#f6f1e4'],['HOT COFFEE','#4a2f22','#f3e6cf'],['ATM','#1d6b3c','#f4f6f2'],['LOTTO','#f1c92c','#1d1d1f'],['FRESH DAILY','#e9e4d6','#8f2a26'],['SNACKS','#e8742c','#fbf6ea'],['SODA 2 FOR $4','#f4f1e8','#b3202a'],['PROPANE','#eceae4','#1f4f9c'],['PIZZA','#c4332b','#f6e9c8'],['WE CARD','#f3f2ee','#1d1d1f']]
  .map(([t,a,b])=>[t,rgb(a),rgb(b)]);

/** The glass of one stretch of the front, a to b, with bills in the lower panes. */
export function stationGlass(sink,e,a,b,{floor,head,pal,seed,display}) {
  const w=b-a-.3,y=floor+.42,h=head-y-.04,s=(a+b)/2;
  if (w<1.3 || h<1.4) return;
  display(s,y,w,h,OPEN.store,pal.frame,seed&255,.1);
  const n=Math.floor(w/2.1),paper=sink.buf('bldgTrim','all',false),T=sink.near('bldgTrim',FADE.trim);
  for (let i=0;i<n;i++) {
    const k=seed*7+i*5+Math.round(a),[text,ground,ink]=BILLS[k%BILLS.length];
    if (k%4===3) continue; // a clear pane now and then
    const tall=k%3===0 && h>1.9,pw=tall?.72:1.2,ph=tall?1.15:.74,at=a+.15+w*(i+.5)/n,low=y+.1+(k%2)*.07,F=e.F;
    polygon(paper,[F(at-pw/2,low,.045),F(at+pw/2,low,.045),F(at+pw/2,low+ph,.045),F(at-pw/2,low+ph,.045)],ground,null,[FINISH.paint,0]);
    const words=text.split(' '),lines=words.length>2?[words[0],words.slice(1).join(' ')]:words,size=Math.min(.24,ph/(lines.length*1.5));
    lines.forEach((t,j)=>lettering(sink,F,at,low+ph/2+((lines.length-1)/2-j)*size*1.35-size/2,size,t,ink,pw-.14,.052,.07));
    if (tall) box(T,F,at-pw/2,at+pw/2,low+ph-.12,low+ph,.045,.05,scale(ink,.9),[FINISH.paint,FADE.trim],'blrud');
  }
}

/** Piers of stone with a timber panel above, at the corners of a wall and along it. skip: [[s0,s1],...] where doors and glass need the room. */
export function stationPiers(sink,e,{floor,ground,top,stone,timber,seed,skip=[]}) {
  if (e.len<3.2) return;
  const B=sink.buf('bldgWall'),T=sink.buf('bldgTrim'),W=1.25,n=Math.max(1,Math.round((e.len-W)/6.4)),foot=Math.min(floor+2.3,top-1.6);
  for (let i=0;i<=n;i++) {
    const a=(e.len-W)*i/n,b=a+W;
    if (skip.some(([l,r])=>b>l && a<r)) continue;
    cladPier(B,e.F,a,b,ground-.5,foot,-.05,.36,stone.colour,stone.code,seed);
    box(T,e.F,a-.05,b+.05,foot,foot+.1,0,.43,scale(stone.colour,1.12),[FINISH.concrete,0],'b');
    cladPier(B,e.F,a+.1,b-.1,foot+.1,top-.28,-.05,.25,timber,WALL.batten,seed);
  }
}

/** Posts along the walk before the glass. */
export function stationPosts(sink,p,e,tile,{floor,colour}) {
  if (!tile.surfaceAt || e.len<7) return;
  const space=spaceOf(tile),N=sink.near('bldgTrim',FADE.trim),id=`b:${p.id}`,n=Math.min(16,Math.floor((e.len-1.2)/1.6)),door=p.door?.s ?? e.len/2;
  for (let i=0;i<=n;i++) {
    const s=.6+(e.len-1.2)*i/n;
    if (Math.abs(s-door)<1) continue;
    const [x,z]=e.at(s,1.75);
    if (!space.known(x,z) || space.blocker('equipment',{x,z,r:.1},{on:WALKED,ignore:['stall']})) continue;
    const y=tile.height(x,z);
    if (y>floor+.4 || y<floor-1.2) continue;
    space.claim('equipment',{x,z,r:.1},{id,owner:id,y1:1.1});
    post(N,x,z,y-.05,y+1.02,.075,.075,8,colour,[FINISH.paint,FADE.trim]);
    sink.colliders.push({type:'cylinder',x,z,r:.09,y0:y,y1:y+1.02,kind:'post',material:'metal'});
  }
}
const WALKED=['parking','hard','driveway','path','sidewalk'];
