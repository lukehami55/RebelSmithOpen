// What fills a high wall over a shop of one storey: a row of transom lights over the awning, framed panels, a moulding, a corbel row, a name stone
// or tile insets, caps on the piers. How often each is there is counted on street photographs of 47 such fronts in 17 towns, by what the wall is
// of: three of four brick fronts carry at least one of them, one of two in plaster, one of six in metal or boards.
import {rng,weighted} from '../../core/rng.js';
import {box} from './mesh.js';
import {pane,OPEN} from './openings.js';
import {FADE} from './shell.js';
import {FINISH,WALL,scale,mix} from './style.js';

const SHARE={brick:{lights:.14,panel:.23,course:.45,corbel:.14,stone:.23,caps:.23},plaster:{lights:.21,panel:.05,course:.37},other:{course:.17}};
const FILL=['lights','panel','corbel','stone'];
const STONE=[FINISH.concrete,0],FINE=[FINISH.concrete,FADE.trim];
const stock=f=>f.code===WALL.brick || f.code===WALL.stone?'brick':f.code===WALL.stucco || f.code===WALL.eifs?'plaster':'other';
// How much of the wall under its edge the crown of each look takes.
const CROWN={bracket:1.1,pier:.8,stonefront:.8,plain:.3,front:.45};

/** Which pieces a front has. Every front of a building draws for itself. Of eleven brick fronts with two and a half metres of wall over the sign none
 *  was bare: a high one that drew nothing gets one of the pieces that fill it, as often as they come. */
export function parapetPieces(f,seed,high=false) {
  const draw=rng((seed^0x5bd1e995)>>>0),share=SHARE[stock(f)],has=Object.fromEntries(Object.entries(share).map(([name,v])=>[name,draw()<v]));
  if (high && stock(f)==='brick' && !FILL.some(k=>has[k])) has[weighted(draw,FILL.map(k=>[k,share[k]]))]=true;
  return has;
}

/** The pieces on the wall between y0 (over the sign) and the crown. bays: [s0,s1] of the shops. */
export function parapet(sink,e,s0,s1,f,{y0,top,seed,bays,clear=()=>true}) {
  if (/adobe|mission|deco/.test(f.look) || s1-s0<3) return null;
  const cap=top-(/pier|stonefront|plain/.test(f.look) && f.paneled && s1-s0>4.5?1.25:CROWN[f.look] ?? .3),has=parapetPieces(f,seed,cap-y0>1.9),T=sink.buf('bldgTrim','all',false),N=sink.near('bldgTrim',FADE.trim);
  const tone=f.code===WALL.brick?scale(f.colour,.8):f.trim,a=s0+.5,b=s1-.5,done={};
  let y=y0;
  if (cap-y<.6) return done;
  if (has.lights && cap-y>=1.05) {
    const h=Math.min(.95,cap-y-.3),n=Math.max(1,Math.round((b-a)/2.1)),step=(b-a)/n,frame=mix(f.trim,[.3,.28,.25],.3);
    for (let i=0;i<n;i++) {const s=a+step*(i+.5);if (clear(s-step/2,s+step/2)) pane(sink,e.F,s,y+.08,step-.16,h,OPEN.triple,frame,seed+i*17&255,.12);}
    box(T,e.F,a-.1,b+.1,y-.04,y+.07,0,.09,f.trim,STONE,'bd');
    box(T,e.F,a-.1,b+.1,y+h+.09,y+h+.21,0,.07,f.trim,STONE,'bd');
    y+=h+.3;done.lights=n;
  }
  // The moulding runs under the crown, a panel between it and the sign. Piers and brackets bring lines of their own.
  if (has.course && !/pier|stonefront|bracket/.test(f.look) && cap-y>=.5) {
    box(T,e.F,s0+.05,s1-.05,cap-.16,cap-.02,0,.09,f.trim,STONE,'bd');done.course=1;
  }
  const hi=cap-(done.course?.36:.14),room=hi-y;
  if (has.corbel && f.look!=='bracket' && room>=.45) {
    const n=Math.round((b-a)/.46),dy=/pier|stonefront/.test(f.look)?0:.02;
    for (let i=0;i<=n;i++) {const s=a+(b-a)*i/n;box(N,e.F,s-.08,s+.08,hi-.2+dy,hi+.02+dy,0,.11,tone,FINE,'bu');}
    // The blocks carry a band: alone they would hang in the middle of the wall.
    box(T,e.F,a-.08,b+.08,hi+.02+dy,hi+.12+dy,0,.13,tone,STONE,'b');
    done.corbel=n+1;
  }
  const ph=Math.min(1.25,room-(done.corbel?.45:.2)),py=y+.06+(room-(done.corbel?.35:0)-ph)*.45;
  if (has.panel && ph>=.5) {
    done.panel=0;
    for (const [l,r] of bays) {
      const w=Math.min(r-l-1,6.4),c=(l+r)/2;
      if (w<1.4) continue;
      for (const [x0,x1,z0,z1] of [[c-w/2,c+w/2,py,py+.1],[c-w/2,c+w/2,py+ph-.1,py+ph],[c-w/2,c-w/2+.1,py+.1,py+ph-.1],[c+w/2-.1,c+w/2,py+.1,py+ph-.1]]) box(T,e.F,x0,x1,z0,z1,0,.055,tone,STONE,'');
      done.panel++;
    }
  }
  if (has.stone && ph>=.45) {
    const c=(s0+s1)/2,m=py+ph/2;
    if (done.panel || seed%2) for (const s of [s0+.62,s1-.62]) box(N,e.F,s-.13,s+.13,m-.13,m+.13,0,.05,f.trim,FINE,'');
    else box(T,e.F,c-.75,c+.75,m-.21,m+.21,0,.06,mix(f.trim,[.7,.67,.6],.6),STONE,'b');
    done.stone=1;
  }
  if (has.caps) {
    const t=top+Math.max(0,f.rise ?? 0);
    for (const s of [s0+.24,s1-.24]) {
      box(T,e.F,s-.22,s+.22,top-.3,t+.42,-.3,.1,tone,STONE,'');
      box(T,e.F,s-.28,s+.28,t+.42,t+.54,-.36,.16,f.trim,STONE,'');
    }
    done.caps=1;
  }
  return done;
}
