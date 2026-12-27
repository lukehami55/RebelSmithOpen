// Flat markings share the court paint packet, including its wear and tile cuts.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';

export function gamePaint(games,origin) {
  if (!games.length) return [];
  const {x,z}=games[0].frame;
  const wearAtSite=.1+.56*((hashPoint(...fixedOf(x,z,origin),170)%101)/100);
  const out=[];
  for (const {kind,frame:f,wear=wearAtSite} of games) {
    const recess=[f.x,f.z,Math.max(1,f.hu,f.hv)];
    const line=(points,color='white',width=.139)=>out.push({points:points.map(([x,z])=>f.at(x,z)),width,color,wear,recess});
    const ring=(x,z,r,color)=>line(Array.from({length:33},(_,i)=>[x+r*Math.cos(i*Math.PI/16),z+r*Math.sin(i*Math.PI/16)]),color);
    const h=f.hu,v=f.hv;
    if (kind==='squares') {
      for (const d of [-h,0,h]) {line([[d,-h],[d,h]]);line([[-h,d],[h,d]]);}
      // Service box at the back of the server's square.
      line([[h-.8,h],[h-.8,h-.8],[h,h-.8]],'yellow');
    } else if (kind==='numbers') {
      line([[-h,0],[h,0]],'white');
      const bars=[[0,0,1,0],[1,0,1,1],[1,1,1,2],[0,2,1,2],[0,1,0,2],[0,0,0,1],[0,1,1,1]];
      for (const [i,digit] of ['012345','12','01643','01236','5612','05623','056234','012','0123456','012356'].entries()) {
        const x=i-4.5;
        line([[x,-.18],[x,.14]],'yellow',.07);
        for (const k of digit) {
          const [a,b,c,d]=bars[k];
          line([[x+(a-.5)*.32,.31+b*.29],[x+(c-.5)*.32,.31+d*.29]],i%2?'white':'yellow',.065);
        }
      }
    } else if (kind==='lanes') {
      for (let i=-2;i<=2;i++) line([[-h,i*v/2],[h,i*v/2]]);
      for (const u of [-h,h]) line([[u,-v],[u,v]],'yellow');
    } else if (kind==='hopscotch') {
      let i=0;
      for (const pair of [false,false,true,false,true,false,true]) {
        const a=-2.1+i*.6,b=a+.6,r=pair?.6:.3;
        line([[-r,a],[r,a],[r,b],[-r,b],[-r,a]],i%2?'yellow':'white',.072);
        if (pair) line([[0,a],[0,b]],'white',.072);
        i++;
      }
    } else if (kind==='map') {
      // Contiguous US outline, with the two inset markers below the west.
      const coast=[[-1,-.84],[-.75,-.67],[-.28,-.67],[-.23,-.8],[-.15,-.62],[.1,-.5],[.3,-.2],[.46,-.4],[.66,-.48],[.85,-.86],[.95,-.66],[.76,-.43],[.8,-.34],[.65,-.1],[.68,.03],[.48,.33],[.62,.8],[.53,.84],[.34,.51],[.03,.55],[-.12,.74],[-.17,.92],[-.35,.49],[-.66,.41],[-.87,.22],[-1,-.36],[-1,-.84]];
      line(coast.map(([x,z])=>[x*h,z*v]),'yellow',.13);
      ring(-h*.82,v*.78,.25,'blue');ring(-h*.58,v*.8,.15,'orange');
    } else {
      ring(0,0,h,'white');
      if (kind==='tetherball') {
        line([[-h,0],[h,0]],'yellow');
        ring(0,0,.32,'yellow');
      } else ring(0,0,h*.4,'yellow');
    }
  }
  return out;
}
