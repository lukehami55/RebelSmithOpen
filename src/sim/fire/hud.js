// What is on the picture while it is played: the homes as a row of marks, the wind, a bar that says how far along it is, and rings over
// what is about to catch. Few words, read from across a room. And the sheets: pause, end, replay.
import './hud.css';
import {brand,el,exitChoice} from '../dom.js';
import {creditsLink} from '../../ui/dom.js';
import {reduced} from '../../ui/dom.js';

const NS='http://www.w3.org/2000/svg';
const svg=(tag,at={},...kids)=>{const n=document.createElementNS(NS,tag);for (const [k,v] of Object.entries(at)) n.setAttribute(k,v);n.append(...kids);return n;};
const set=(node,text)=>{if (node.textContent!==text) node.textContent=text;};
const GLYPH={home:'M4 23 L4 13 L2.5 13 L16 2.5 L22 7.2 L22 4 L25.5 4 L25.5 10 L29.5 13 L28 13 L28 23 Z',tall:'M7 23 L7 3 L25 3 L25 23 Z',barn:'M3 23 L3 12 L7 5.5 L16 2 L25 5.5 L29 12 L29 23 Z'};
let ids=0;

export function createHud({hosted,onPause,onResume,onRetry,onSetup,onReplay,onExitReplay,charge=null}) {
  const homes=el('div',{className:'fire-homes',role:'img'}),bar=el('i'),track=el('div',{className:'fire-track'},bar,el('span'),el('span'));
  const needle=svg('svg',{viewBox:'-20 -20 40 40',class:'fire-vane','aria-hidden':'true'},svg('path',{d:'M0 -15 L9 4 L0 0 L-9 4 Z'}));
  const wind=el('div',{className:'fire-wind',title:'Wind'},needle,el('span',{textContent:'Wind'}));
  const menu=el('button',{className:'key','aria-label':'Pause',title:'Pause (Esc)',onclick:onPause},el('i'),el('i'));
  const call=el('p',{className:'fire-call',role:'status'}),hint=el('p',{className:'fire-hint'}),marks=el('div',{className:'fire-marks'});
  const root=el('div',{className:'hud fire',hidden:true},marks,el('div',{className:'fire-top'},homes,track),el('div',{className:'fire-right'},wind,menu),call,hint,charge?.node);
  const button=(text,onclick,primary=false)=>el('button',{className:'btn'+(primary?' primary':''),onclick},el('span',{textContent:text}));
  const lead=el('p',{className:'lead'}),resume=button('Resume',onResume,true);
  const modal=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':'fire-title'},
    el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Fire Brigade'}),el('h1',{id:'fire-title',textContent:'Paused'}),lead,
      el('div',{className:'row'},resume,button('Start over',onRetry),button('New place',()=>onSetup()),exitChoice()),creditsLink()));

  const title=el('h1',{id:'fire-verdict'}),count=el('b'),put=el('b'),hits=el('b'),grade=el('strong'),paid=el('b',{'data-rs':''}),detail=el('span'),row=el('div',{className:'fire-homes big'});
  const stat=(value,label)=>el('div',{},value,el('span',{textContent:label}));
  const retry=button('Play again',onRetry,true),replay=button('Watch best save',onReplay),exit=button('End replay',onExitReplay),progress=el('i');
  const finish=el('section',{className:'sheet fire-end',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':title.id},
    el('div',{className:'fire-recap'},el('div',{className:'fire-mark'},brand().firstElementChild),title,row,
      el('div',{className:'fire-totals'},stat(count,'Buildings saved'),stat(put,'Fires put out'),stat(hits,'Throws that helped')),
      el('div',{className:'fire-rating'},grade,el('div',{},paid,detail)),
      el('div',{className:'fire-actions'},retry,replay,button('New place',()=>onSetup()),exitChoice())));
  const film=el('section',{className:'fire-film',hidden:true},el('div',{},brand().firstElementChild,el('span',{textContent:'Best save'})),exit,progress);
  const cover=el('div',{className:'fire-cover',hidden:true},brand().firstElementChild);
  document.body.append(finish,film,cover,root,modal,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));

  let cells=[],callTimer=0;
  function glyph(u) {
    const id='fh'+(++ids),path=GLYPH[u.b?.height>13?'tall':/barn/.test(u.kind)?'barn':'home'],fill=svg('rect',{x:0,width:32,y:24,height:24});
    const node=svg('svg',{viewBox:'0 0 32 25'},svg('defs',{},svg('clipPath',{id},svg('path',{d:path}))),svg('path',{d:path,class:'body'}),svg('g',{'clip-path':`url(#${id})`},fill),svg('path',{d:path,class:'line'}),svg('path',{d:'M6 4 L26 22 M26 4 L6 22',class:'cross'}));
    return {unit:u,node,fill,state:'',level:-1};
  }
  /** done: as it came out, for the sheet at the end: green or lost, with no fire on what was saved. */
  function paint(list,done=false) {
    for (const c of list) {
      const u=c.unit,state=done?u.lost?'lost':'saved':u.lost?'lost':u.fire>0?'burning':u.state==='threatened'?'threatened':u.touched?'saved':'safe',level=u.lost?24:done?0:Math.round(u.damage*22+(u.fire>0?2:0));
      if (state!==c.state) {c.state=state;c.node.setAttribute('class',state);}
      if (level!==c.level) {c.level=level;c.fill.setAttribute('y',24-level);}
    }
  }
  const pool=[];
  return {
    root,
    begin(units) {cells=units.map(glyph);homes.replaceChildren(...cells.map(c=>c.node));hint.textContent='';call.textContent='';},
    hide() {root.hidden=modal.hidden=finish.hidden=film.hidden=cover.hidden=true;charge?.enable(false);},
    cover() {cover.hidden=false;},
    /** Draws every part of it once, all but unseen and over the loading screen: the first time letters and rings of this size are painted holds a frame up for a fifth of a second. */
    warm(on) {
      root.classList.toggle('warming',on);root.hidden=!on;
      if (on) this.show({progress:.5,left:.5,angle:20,strong:true,hint:'Point at the fire. Hold, then let go',marks:['ember','danger','main'].map((kind,i)=>({kind,x:.3+i*.2,y:.5,left:.6,off:i===1,turn:40}))},0);
      cells.forEach((c,i)=>{c.state='';c.level=-1;c.node.setAttribute('class',on?['burning','lost','saved','threatened'][i%4]:'');c.fill.setAttribute('y',on?11:24);});
      hint.textContent='';call.className='fire-call'+(on?' on bad':'');call.textContent=on?'Wind shift! Ember storm!':'';charge?.enable(false);
      if (charge) {charge.node.hidden=!on;charge.node.classList.toggle('held',on);charge.node.firstElementChild.style.setProperty('--k',on?'.6':'0');charge.node.style.transform=on?'translate(50vw,50vh)':'';}
      if (!on) for (const p of pool) p.node.setAttribute('class','none');
    },
    reveal() {cover.hidden=true;if (!reduced()) document.getElementById('scene').animate([{opacity:0},{opacity:1}],450);},
    /** angle: the wind on the picture, clockwise from up; marks: [{x,y,left,kind,off}] in shares of the picture. */
    show({progress:p,left,angle,strong,hint:text='',marks:list=[]},dt) {
      root.hidden=false;modal.hidden=true;charge?.enable(true);
      paint(cells);
      const standing=cells.filter(c=>!c.unit.lost).length;
      homes.setAttribute('aria-label',`${standing} of ${cells.length} buildings standing`);
      bar.style.transform=`scaleX(${p.toFixed(3)})`;
      track.classList.toggle('last',left!==null);
      needle.style.transform=`rotate(${angle.toFixed(1)}deg)`;wind.classList.toggle('strong',strong);
      set(hint,text);
      if (callTimer>0 && (callTimer-=dt)<=0) call.className='fire-call';
      list.forEach((m,i)=>{
        let n=pool[i];
        if (!n) {
          const ring=svg('circle',{r:17,class:'ring',pathLength:1}),tip=svg('path',{d:'M0 -31 L7 -22 L-7 -22 Z',class:'tip'});
          n=pool[i]={ring,node:svg('svg',{viewBox:'-34 -34 68 68'},svg('circle',{r:17,class:'back'}),ring,tip),tip};
          marks.append(n.node);
        }
        n.node.setAttribute('class',`${m.kind}${m.off?' off':''}`);
        n.node.style.transform=`translate(${(m.x*innerWidth).toFixed(1)}px,${((1-m.y)*innerHeight).toFixed(1)}px) translate(-50%,-50%)`;
        n.ring.style.strokeDashoffset=(1-m.left).toFixed(3);
        n.tip.style.transform=`rotate(${(m.turn ?? 0).toFixed(0)}deg)`;
      });
      for (let i=list.length;i<pool.length;i++) pool[i].node.setAttribute('class','none');
    },
    call(text,tone='',seconds=2.6) {
      call.textContent=text;call.className='fire-call';void call.offsetWidth;call.className='fire-call on '+tone;callTimer=seconds;
    },
    menu(tally) {
      root.hidden=true;modal.hidden=false;charge?.enable(false);
      lead.textContent=tally.met?`${tally.saved} of ${tally.of} buildings standing. Throws are not read while this is open.`:'Throws are not read while this is open.';
      resume.focus();
    },
    finish({tally,stats,rating,verdict,replay:can}) {
      root.hidden=modal.hidden=true;charge?.enable(false);
      finish.classList.remove('reviewed');
      finish.dataset.result=verdict.result;title.textContent=verdict.title;
      const own=cells.map(c=>glyph(c.unit));
      row.replaceChildren(...own.map(c=>c.node));paint(own,true);
      count.textContent=`${tally.saved} of ${tally.of}`;put.textContent=stats.killed+stats.embers;hits.textContent=`${rating.accuracy}%`;
      grade.textContent=rating.grade;grade.setAttribute('aria-label','Grade '+rating.grade);
      paid.textContent=''; // the launcher writes in what it pays for this round; without one there is nothing to say
      detail.textContent=verdict.detail;
      replay.hidden=!can;finish.hidden=false;retry.focus({preventScroll:true});
    },
    replay() {finish.hidden=true;film.hidden=false;progress.style.transform='scaleX(0)';exit.focus();},
    scrub(t) {progress.style.transform=`scaleX(${t})`;},
    endReplay() {film.hidden=true;finish.classList.add('reviewed');finish.hidden=false;replay.focus();},
  };
}
