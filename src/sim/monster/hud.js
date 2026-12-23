// What is read from across the room: how much the monster has left, how far it is from the place, and one short line at a time.
import '../chase/hud.css';
import './hud.css';
import {brand,el} from '../dom.js';
import {creditsLink,reduced} from '../../ui/dom.js';
import {distanceText} from '../rules.js';
import {gradeOf,verdictOf} from './round.js';

const set=(node,text)=>{if (node.textContent!==text) node.textContent=text;},MPH=2.23694;
const svg=(tag,attributes,...children)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for (const k in attributes) n.setAttribute(k,attributes[k]);n.append(...children);return n;};

export function createHud({onPause,onResume,onRetry,onSetup,onReplay,onExitReplay}) {
  const fill=el('i',{className:'now'}),loss=el('i',{className:'lost'}),pips=[el('i'),el('i'),el('i')],left=el('b',{className:'city-pips'},...pips),far=el('b'),place=el('small'),call=el('p',{className:'city-call',role:'status'});
  const meter=el('div',{className:'city-bar',role:'meter','aria-label':'Monster strength','aria-valuemin':0,'aria-valuemax':100},el('div',{},loss,fill));
  const menu=el('button',{className:'key','aria-label':'Pause',title:'Pause (Esc)',onclick:onPause},el('i'),el('i')),goal=el('div',{className:'city-goal'},el('div',{},far,place),menu);
  const arc=svg('circle',{class:'left',cx:50,cy:50,r:44,pathLength:1,'stroke-dasharray':'1 1'});
  const ring=svg('svg',{class:'city-ring',viewBox:'0 0 100 100','aria-hidden':'true'},svg('circle',{class:'back',cx:50,cy:50,r:44}),arc,...[0,90,180,270].map(a=>svg('path',{d:'M50 14 44 3h12z',transform:`rotate(${a} 50 50)`})));
  // Where it would come down, and whether that is good: a tick or a house struck out, over the place itself.
  const plate='M8 6h84a4 4 0 0 1 4 4v74a4 4 0 0 1-4 4H62L50 114 38 88H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z';
  const sign=svg('svg',{class:'city-sign',viewBox:'0 0 100 118','aria-hidden':'true'},svg('path',{class:'shade',d:plate}),svg('path',{class:'plate',d:plate}),svg('path',{class:'good',d:'M24 48 43 67 78 28'}),
    svg('g',{class:'bad'},svg('path',{class:'house',d:'M50 17 80 42h-8v31H56V55H44v18H28V42h-8z'}),svg('path',{class:'cross',d:'M22 20 78 74M78 20 22 74'})));
  const danger=el('div',{className:'city-danger'}),cut=el('div',{className:'city-cut'});
  let foe;
  const root=el('div',{className:'hud city',hidden:true},danger,ring,sign,foe=el('div',{className:'city-foe'},el('div',{},el('span',{textContent:'Monster'}),left),meter),goal,call);
  const title=el('div',{className:'city-title',hidden:true},el('b',{textContent:'Save the City'}),el('span'));
  const button=(text,onclick,primary=false)=>el('button',{className:primary?'btn primary':'btn',onclick},el('span',{textContent:text}));
  const line=el('p',{className:'lead'}),resume=button('Resume',onResume,true);
  const modal=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':'city-paused'},
    el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Save the City'}),el('h1',{id:'city-paused',textContent:'Paused'}),line,
      el('div',{className:'row'},resume,button('Try again',onRetry),button('New place',()=>onSetup())),creditsLink()));
  const verdict=el('h1',{id:'city-verdict'}),saved=el('b'),lost=el('b'),hit=el('b'),grade=el('strong'),rate=el('b'),detail=el('span');
  const stat=(value,label)=>el('div',{},value,el('span',{textContent:label}));
  const retry=button('Try again',onRetry,true),replay=button('Watch the fall',onReplay),exit=button('End replay',onExitReplay),progress=el('i');
  const film=el('section',{className:'chase-film',hidden:true},el('div',{},brand().firstElementChild,el('span',{textContent:'Replay'})),exit,progress);
  const cover=el('div',{className:'city-cover',hidden:true},brand().firstElementChild);
  const finish=el('section',{className:'sheet chase-end city-end',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':verdict.id},el('div',{className:'chase-light'}),
    el('div',{className:'chase-recap'},el('div',{className:'chase-mark'},brand().firstElementChild),verdict,
      el('div',{className:'chase-totals'},stat(saved,'Town standing'),stat(lost,'Buildings lost'),stat(hit,'Hardest hit')),
      el('div',{className:'chase-rating'},grade,el('div',{},rate,detail)),
      el('div',{className:'chase-actions'},retry,replay,button('New place',()=>onSetup()))));
  document.body.append(root,cut,title,finish,film,cover,modal,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  let until=0,spot=null,warming=null;
  // Every look the HUD takes in a round, as copies a hair from clear over the loading screen: the browser makes what it
  // paints them with there, not with a stall of a tenth of a second the first time each shows in play.
  function warmed() {
    const box=el('div',{className:'city-warm','aria-hidden':'true',inert:true}),copy=(node,dress)=>{const c=node.cloneNode(true);c.hidden=false;c.removeAttribute('id');for (const n of c.querySelectorAll('[id]')) n.removeAttribute('id');dress?.(c);box.append(c);};
    for (const part of ['1','2','3']) copy(root,r=>{
      r.querySelector('.city-foe').dataset.part=part;
      r.querySelectorAll('.city-pips i').forEach((p,i)=>p.classList.toggle('out',i<+part-1));
      r.querySelector('.city-foe').style.filter=`brightness(${part==='1'?1:1.6})`;
      r.querySelector('.city-goal').classList.toggle('near',part!=='1');
      r.querySelector('.city-danger').style.opacity=part==='3'?'.9':'0';
      const s=r.querySelector('.city-sign');s.style.display='block';s.classList.toggle('no',part==='2');s.style.transform='translate(50vw,70vh)';
      const g=r.querySelector('.city-ring');g.style.display='block';g.classList.add('new');g.style.transform=`translate(50vw,50vh) scale(${part})`;
      const c=r.querySelector('.city-call');c.className=`city-call ${['','hot','good high'][+part-1]}`;c.textContent='Hit it';
    });
    copy(title);copy(cut);
    // The card as it stands, but not the picture behind it greyed: that follows the card's own showing.
    for (const result of ['won','lost']) copy(finish,f=>{f.hidden=true;f.style.display='grid';f.dataset.result=result;});
    copy(film,f=>{f.hidden=true;f.style.display='block';});
    // What the card does to the picture behind it, a filter of its colours on a layer of its own: drawn once here, so that its
    // program is made before the card first comes (that cost a 50 to 65 ms frame as it did).
    for (const kind of ['won','lost']) box.append(el('i',{className:`city-warm-filter ${kind}`}));
    return box;
  }
  return {
    /** While the town is rehearsed behind the loading screen: on, then off before it is shown. */
    warm(on) {
      if (!on) {warming?.remove();warming=null;}
      else if (!warming) document.body.append(warming=warmed());
    },
    hide() {warming?.remove();warming=null;root.hidden=modal.hidden=finish.hidden=film.hidden=cover.hidden=title.hidden=true;document.body.classList.remove('city-bars');},
    cover() {cover.hidden=false;},
    reveal() {cover.hidden=true;if (!reduced()) document.getElementById('scene').animate([{opacity:0},{opacity:1}],450);},
    /** The picture changes place: a blink of dark, so the eye takes it for a cut. */
    cut() {cut.animate([{opacity:1},{opacity:0}],{duration:reduced()?1:260,easing:'ease-out'});},
    opening(name) {document.body.classList.add('city-bars');title.lastChild.textContent=`Keep it away from ${name}`;title.hidden=false;},
    begin() {document.body.classList.remove('city-bars');title.hidden=true;root.hidden=false;},
    /** One line at a time; seconds 0: until the next. */
    say(text,seconds=0,tone='') {
      if (call.textContent!==text) {call.className=`city-call ${tone}`;call.textContent=text;if (!reduced() && text) {call.style.animation='none';void call.offsetWidth;call.style.animation='';}}
      until=seconds?performance.now()+seconds*1000:Infinity;
    },
    /** These lines are no longer true. */
    hush(...texts) {if (texts.includes(call.textContent)) this.say('');},
    show({hp,metres,name},now) {
      if (now>until) {until=Infinity;set(call,'');}
      // One bar for each of its three parts, so that every hit is seen to count; the pips are the parts it has left.
      const value=Math.ceil(hp),part=hp>66?0:hp>33?1:2,lo=[66,33,0][part],share=Math.max(0,(hp-lo)/([100,66,33][part]-lo));
      if (meter.getAttribute('aria-valuenow')!==String(value)) {
        meter.setAttribute('aria-valuenow',value);
        pips.forEach((p,i)=>p.classList.toggle('out',i<part || hp<=0));
        foe.dataset.part=String(part+1);
        fill.style.transform=loss.style.transform=`scaleX(${share.toFixed(3)})`;
      }
      set(far,`${distanceText(metres)} away`);set(place,`from ${name}`);
      goal.classList.toggle('near',metres<170);
      danger.style.opacity=metres<170?String(Math.min(.9,(170-metres)/150)):'0';
    },
    /** A blow told: the bar jumps. big: it struck where it was open. */
    struck(big) {if (reduced()) return;foe.animate([{translate:'0 0'},{translate:big?'0 .5em':'0 .18em',filter:`brightness(${big?1.9:1.35})`},{translate:'0 0'}],{duration:big?420:220,easing:'ease-out'});},
    /** A sign where it would fall. p: {x,y} in pixels or null; bad: what stands there goes with it. */
    sign(p,bad) {
      sign.style.display=p?'block':'none';
      if (!p) return;
      sign.classList.toggle('no',bad);
      sign.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    },
    /** A ring about an open spot, closing as its time runs out. p: {id,x,y,size} in pixels or null; share of the time left. */
    ring(p,share=1) {
      if (!p) {if (spot) {spot=null;ring.style.display='none';}return;}
      if (spot!==p.id) {spot=p.id;ring.style.display='block';ring.classList.remove('new');void ring.getBoundingClientRect();ring.classList.add('new');}
      ring.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(p.size ?? 1).toFixed(2)})`;
      arc.setAttribute('stroke-dashoffset',(1-share).toFixed(3));
    },
    menu({hp,metres,name}) {root.hidden=true;modal.hidden=false;line.textContent=`Monster ${Math.ceil(hp)}% · ${distanceText(metres)} from ${name}`;resume.focus();},
    resume() {modal.hidden=true;root.hidden=false;},
    finish(won,r) {
      root.hidden=modal.hidden=true;
      finish.classList.remove('reviewed');finish.dataset.result=won?'won':'lost';
      verdict.textContent=verdictOf({won,...r});
      saved.textContent=`${Math.round(r.saved*100)}%`;lost.textContent=`${r.lost} of ${r.buildings}`;hit.textContent=r.hardest?`${Math.round(r.hardest*MPH)} mph`:'None';
      const letter=gradeOf({won,...r}),minutes=Math.floor(r.seconds/60),seconds=Math.floor(r.seconds%60);
      grade.textContent=letter;grade.setAttribute('aria-label','Grade '+letter);
      rate.textContent=`${r.hits} of ${r.throws} on target`;
      detail.textContent=`${r.opens} in the open · ${minutes}:${String(seconds).padStart(2,'0')}`;
      replay.hidden=!won;finish.hidden=false;
      retry.focus({preventScroll:true});
    },
    replay() {finish.hidden=true;film.hidden=false;progress.style.transform='scaleX(0)';exit.focus();},
    scrub(t) {progress.style.transform=`scaleX(${t})`;},
    endReplay() {film.hidden=true;finish.classList.add('reviewed');finish.hidden=false;replay.focus();},
  };
}
