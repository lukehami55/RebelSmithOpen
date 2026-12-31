// The small gables of a street front, read from single returns of the survey. A plane needs a dozen returns; a gable four metres wide over a
// garage or an entry gets five to twenty, so the planes miss it and the front comes out plain. Here gables of the catalogue are tried on the
// returns themselves and kept where they explain them clearly better than the roof does without.
import {solid,heightAt,within,ridgeOf,slopeOver} from './roof.js';
import {snapSlope} from './rooffit.js';

const CAP=.9,NEAR=.24;
const roof=(solids,u,v)=>{
  let h=-Infinity;
  for (const s of solids) if (s.walls && within(s,u,v,.02)) h=Math.max(h,heightAt(s,u,v));
  return h;
};
/** The end of a rectangle toward a side, as a distance along that side's outward direction. */
const reach=(r,side)=>[r[2],r[3],-r[0],-r[1]][side];

/**
 * solids: the fitted roof; dots: [[u,v,height]...] in the same frame; front: the side to the street. -> the gables to add, solids of their
 * own that lie flush with the wall and run back to the ridge. Never more than `most`.
 */
export function pointGables(solids,dots,front,most=3) {
  const across=front%2?0:1,k=1-across,out=[];
  if (!dots?.length) return out;
  // Where a taller or farther mass covers a wall there is no front to speak of.
  const hosts=solids.map((s,i)=>({s,i})).filter(({s})=>s.walls && !s.decor && !s.dormer && !s.rot && s.type==='gable' && s.rect[across+2]-s.rect[across]>3.4 && s.rect[k+2]-s.rect[k]>3.4);
  for (let round=0;round<most;round++) {
    const now=[...solids,...out];
    let best=null;
    for (const {s,i} of hosts) {
      const lo=s.rect[across],hi=s.rect[across+2],wall=reach(s.rect,front),own=s.lift && slopeOver(s,front),deep=own?own.deep:(s.rect[k+2]-s.rect[k])/2,eave=own?own.eave:s.eave,top=ridgeOf(s),steep=s.slope;
      // A roof whose gable end looks at the street already has its gable, unless that end was read as a hip.
      if ((s.axis==='u')===(front%2===0) && !s.hip?.[front<2?1:0]) continue;
      const mine=[];
      for (const [u,v,y] of dots) {
        const t=across?v:u,d=wall-(k?v:u)*(front<2?1:-1);
        if (d<.15 || d>deep+.4 || t<lo || t>hi) continue;
        const h=roof(now,u,v);
        if (y-h>3 || y-h<-1.6) continue;
        mine.push([t,h,Math.min(CAP,Math.abs(y-h)),y]);
      }
      if (mine.length<8) continue;
      // Only what stands above the roof as it is can win anything.
      const high=mine.filter(q=>q[3]>q[1]+.15);
      if (high.length<4 || high.reduce((a,q)=>a+q[2],0)<1.6) continue;
      const from=Math.min(...high.map(q=>q[0])),to=Math.max(...high.map(q=>q[0]));
      const rise=top-eave;
      const trial=(slope,w,c)=>{
        const up=slope*w/2;
        if (w<2.4 || w>Math.min(9,hi-lo+.01) || slope<steep*.8 || up<.55 || up>rise+.25 || c<lo+w/2-.001 || c>hi-w/2+.001 || c<from || c>to) return;
        if (out.some(g=>Math.abs((g.rect[across]+g.rect[across+2])/2-c)<(g.rect[across+2]-g.rect[across]+w)/2-.2)) return;
        let gain=0,n=0,left=0,right=0;
        for (const [t,h,r,y] of mine) {
          const g=eave+up-slope*Math.abs(t-c);
          if (g<h+.12 || Math.abs(t-c)>w/2) continue;
          const e=Math.abs(y-g);
          n++;gain+=r-Math.min(CAP,e);
          if (e<NEAR) {if (t<c) left++;else right++;}
        }
        if (n<(slope>1?9:6) || left<2 || right<2 || (left+right)<n*.66 || gain<n*.2 || gain<1.6) return;
        // Of gables that explain the returns alike the plainer pitch wins.
        const score=gain-(slope===steep?0:.25);
        if (!best || score>best.score+1e-6) best={score,s,i,slope,w,c,deep,eave};
      };
      // Every other place and width first, then the ones about the best.
      for (const slope of new Set([steep,snapSlope(steep*1.25),snapSlope(steep*1.5),.5,.75,1,1.25])) for (let w=2.4;w<=Math.min(9,hi-lo+.01);w+=.8) for (let c=lo+w/2;c<=hi-w/2+.001;c+=.4) trial(slope,w,c);
      for (let k=0;k<3 && best?.s===s;k++) {const {slope,w,c,score}=best;for (const a of [-.4,0,.4]) for (const b of [-.2,0,.2]) if (a || b) trial(slope,w+a,c+b);if (best.score===score) break;}
    }
    if (!best) break;
    const {s,i,slope,w,c,deep,eave}=best,rect=s.rect.slice(),over=[.32,.32,.32,.32];
    rect[across]=c-w/2;rect[across+2]=c+w/2;
    if (front<2) rect[k]=rect[k+2]-deep;else rect[k+2]=rect[k]+deep;
    over[(front+2)%4]=0;
    out.push(solid({rect,eave,slope,axis:front%2?'v':'u',type:'gable',hip:[false,false],over,storeys:s.storeys,decor:true,parent:i,side:front,walls:true,seen:true}));
  }
  return out;
}
