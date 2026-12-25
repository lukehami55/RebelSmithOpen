// The upper floors of an office, a ward block or an inn in several masses instead of one flat wall: pavilions at the ends, a glass bay over
// the way in. Near and far shells ask the same function, so they agree. They hang on the wall above the street floor, where nothing stands.
import {facadeQuad,wallQuad} from './flat.js';
import {polygon,box} from './mesh.js';
import {lobbyBay} from './frontage.js';
import {WALL,FINISH,rgb,scale,mix,luminance} from './style.js';

const DEEP=.75,CLAD=[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete];
const PANELS=['#d9d4c7','#b9b3a6','#8e9294','#6d7277'].map(rgb),EIFS=['#d8c9ab','#b98d62','#8b5a43','#7c8686','#c9bfae'].map(rgb);

/** The projecting parts of one wall: [{s0,s1,up,style,clad,colour,entry}] in order, or [] for a plain wall. h: of the whole wall. */
export function massesOf(p,e,h) {
  const s=p.finish,f=p.f;
  if (!s || !(p.kind==='office' || p.kind==='hotel') || p.b.part || p.b.minHeight || h<(p.kind==='hotel'?9.1:7) || h>34 || e.len<21 || e.role==='rear' && e.len<40 || e.role==='other') return [];
  if (f.near?.touching || (f.near?.gap ?? 9)<2.2 || f.downtown || s.residential || /^(brutalist|curtain)$/.test(s.form ?? '') || s.style===3 || s.style===4) return [];
  if ((f.year || p.built?.year || 1980)<1950 && s.use!=='hotel') return [];
  const k=p.seed,inn=s.use==='hotel',out=[],w=Math.max(6,Math.min(inn?8.6:10.5,e.len*.2)),pale=luminance(s.colour)>.32;
  // The second skin: panels beside brick, another colour of render beside render.
  const clad=inn?0:s.clad===1?(k%3?2:3):s.clad===2?1:k%2?1:2,colour=inn?EIFS[k%EIFS.length]:clad===1?(pale?rgb('#8a5443'):rgb('#a58468')):clad===2?PANELS[k%PANELS.length]:mix(s.colour,[.55,.52,.46],.7);
  const end=(s0,s1)=>({s0,s1,up:.5+(k%4)*.25,style:s.style,clad,colour}),both=e.len>34 || inn;
  // A chain's inn has its name on a tower over the way in (highrise.js): the pavilions keep clear of it.
  const n=Math.max(1,Math.round(e.len/4.6)),c=e.len/n*(lobbyBay(p,e,n)+.5);
  if (both || k%2) out.push(end(0,w));
  if (e.role==='front' && e.len>27 && !inn) {
    const q=Math.min(5.2,e.len*.13);
    if (c-q>w+2 && c+q<e.len-w-2) out.push({s0:c-q,s1:c+q,up:1.2,style:3,clad:2,colour:rgb('#4c5a61'),entry:true});
  }
  if (both || !(k%2)) out.push(end(e.len-w,e.len));
  const tower=inn && e.role==='front' && p.brand?Math.max(4.6,Math.min(8,e.len*.24))/2+.8:0;
  return tower?out.filter(m=>m.s1<c-tower || m.s0>c+tower):out;
}

/** Upper floors of one wall from y0 to y1 (its top at `top`), masses and all. o: {floorH,bay,style,colour,seed,far,height} as facadeQuad takes them. */
export function bodyWall(sink,p,e,masses,{y0,y1,top,far=false,height=y1-y0,...look}) {
  const lod=far?'far':'all',flat=(s0,s1)=>facadeQuad(sink,e,s0,s1,y0,far?top:y1,look,lod,height);
  if (!masses.length) {flat(0,e.len);return;}
  let from=0;
  const F=(s,y,o=0)=>e.F(s,y,o+DEEP),seed=look.seed;
  for (const m of masses) {
    if (m.s0-from>.05) flat(from,m.s0);
    from=m.s1;
    const style=m.style+m.clad*16,skin=m.style===3?rgb('#7d8487'):m.colour,peak=top+m.up;
    facadeQuad(sink,{...e,F},m.s0,m.s1,y0,far?peak:y1,{...look,style,colour:m.colour,bay:m.style===3?1.5:look.bay},lod,height);
    if (far) {
      const b=sink.buf('bldgFar','far',false),x=[0,0,0,0];
      polygon(b,[e.F(m.s0,y0,0),e.F(m.s0,y0,DEEP),e.F(m.s0,peak,DEEP),e.F(m.s0,peak,0)],skin,null,x);
      polygon(b,[e.F(m.s1,y0,DEEP),e.F(m.s1,y0,0),e.F(m.s1,peak,0),e.F(m.s1,peak,DEEP)],skin,null,x);
      continue;
    }
    const code=m.style===3?WALL.panel:CLAD[m.clad],T=sink.buf('bldgTrim');
    // Its two cheeks, the head over the last windows, and a hood that carries it above the parapet behind.
    for (const [s,turn] of [[m.s0,1],[m.s1,-1]]) {
      const G=(q,y)=>e.F(s,y,turn>0?q:DEEP-q);
      wallQuad(sink,{F:G},0,DEEP,y0,peak,code,skin,seed,{top:peak,floor:y0});
    }
    wallQuad(sink,{...e,F},m.s0,m.s1,y1,peak,code,skin,seed,{top:peak,floor:y0});
    box(T,e.F,m.s0-.05,m.s1+.05,peak-.02,peak+.16,-.42,DEEP+.07,scale(skin,.62),[FINISH.metal,0],'');
    box(T,e.F,m.s0,m.s1,top-.1,peak,-.36,-.3,scale(skin,.85),[FINISH.paint,0],'fd');
    polygon(T,[e.F(m.s0,y0,0),e.F(m.s1,y0,0),e.F(m.s1,y0,DEEP),e.F(m.s0,y0,DEEP)],scale(skin,.7),null,[FINISH.paint,0]);
  }
  if (e.len-from>.05) flat(from,e.len);
}
