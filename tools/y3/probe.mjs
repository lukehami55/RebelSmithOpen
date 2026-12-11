// Lists the island and median fills the game chose near a place, in the place's window metres.
//   node tools/y3/probe.mjs basslake [--look islands] [--nobuild]
import {session,open,PLACES} from './shoot.mjs';
const place=process.argv[2],i=process.argv.indexOf('--look'),look=i<0?'':process.argv[i+1];
const s=await session();
try {
  const {page,logs,P}=await open(s,place,{look});
  const out=await page.evaluate(size=>{
    const w=window.rebel.world,H=window.rebel.home,tx=(x,z)=>[Math.round((x-H.x+size/2)*10)/10,Math.round((z-H.z+size/2)*10)/10];
    const ins=(x,z)=>x>-20 && x<size+20 && z>-20 && z<size+20;
    const ts=[...w.tiles.values()];
    const islands=ts.flatMap(t=>t.meta?.streetscape?.islands ?? []).map(i=>({...i,at:tx(i.x,i.z),ring:(i.ring ?? []).map(q=>tx(...q))})).filter(i=>ins(...i.at));
    const medians=ts.flatMap(t=>t.meta?.streetscape?.medians ?? []).map(m=>{const c=m.ring.reduce((a,p)=>[a[0]+p[0]/m.ring.length,a[1]+p[1]/m.ring.length],[0,0]);return {fill:m.fill,at:tx(...c),n:m.ring.length};}).filter(m=>ins(...m.at));
    const wear=ts.flatMap(t=>t.meta?.ground?.wear ?? t.meta?.wear ?? []).map(q=>({...q,at:tx(q.x,q.z)})).filter(q=>ins(...q.at));
    return {islands,medians,wear,keys:Object.keys(ts[0]?.meta ?? {})};
  },P.size);
  const j=process.argv.indexOf('--json');
  if (j>0) await (await import('node:fs/promises')).writeFile(process.argv[j+1],JSON.stringify(out));
  else console.log(JSON.stringify(out,null,0).replace(/\},\{/g,'},\n{'));
  console.log(logs.join('\n'));
} finally {await s.close();}
