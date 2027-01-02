// The first screen of every game here: a place on the map, what else there is to choose as picture cards, Play. It is drawn as RebelSmith's
// other setups are (look.js, docs/SETUP-LOOK.md); the map stands where they show their scene.
import {withinUsCoverage} from '../data/geography.js';
import {outsideMessage} from '../data/lower48.js';
import {addressAt,search,suggest,coverageNotice,resultDetail} from '../ui/places.js';
import {reduced} from '../ui/dom.js';
import {FARTHEST,NEAREST,distanceText} from './rules.js';
import './setup.css';
import {el,exitButton,picture} from './dom.js';
import {leave,takeWindow,whole} from './link.js';
import {createCard,createChoice} from './cards.js';
import {BALLS,addressOf,offered,pinsFrom,tellBall} from './balls.js';
import {panelArt,shade,sound} from './look.js';

const metres=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lon-b.lon)*111320*Math.cos(a.lat*Math.PI/180));
const AWAY=550; // ms the panel takes to leave
let kept=null; // the setup that stood before its game was there

/** target:false: one pin, the place itself; with plan as well, what is worked out from it is found before play. words, for a game
 *  of its own: {pin,find,play}. A plan may say what is meant by the pin: {path,summary,area: rings,name}, and its time, shown at the far end
 *  of the way: fact. foe: the plan's path starts at a pin of its own, which can be dragged: the plan is asked again with from {lat,lon}, while
 *  it moves too. title: the game; heading: what the pins are; extra: the next rows, each a heading and its cards; disc: the course picker.
 *  balls: which ball is chosen here too, and ball is the one the game was made for. waits: there is no game yet, onBall(id) is told of the
 *  choice; the game then calls createSetup itself and is given this one. */
export function createSetup(options) {
  const {ball,title,target=true,heading='Select a start and target',plan=null,disc=null,foe=false,words={},onBall=()=>{}}=options;
  if (options.balls && kept) {const was=kept;kept=null;was.adopt(options);return was.setup;}
  let {onPlay=null}=options,made=options.waits?null:ball?.id ?? null,wanted=false,told=false;
  const ROWS=target?[['start','Start','setup/start'],['target',plan?'Finish':'Target',plan?'setup/finish':'setup/target']]:[['start',words.pin ?? 'Place',disc?'setup/course':'setup/place']];
  let routing=null,journey=null,held=false;
  const pins={start:null,target:null,from:null},cards={},lookups={};
  let active='start',map=null,mapping=null,results=[],at=-1,timer=0,query=null,lookup=null,going=0;

  const status=el('p',{className:'status rs-frame',role:'status'});
  const say=(text,bad=false)=>{status.textContent=bad?text:'';status.className='status rs-frame'+(bad && text?' bad':'');};
  const play=el('button',{type:'button',className:'rs-play play rs-frame',disabled:true},el('i'),el('span',{textContent:words.play ?? 'Play'}));
  const factValue=el('b'),fact=el('div',{className:'setup-fact',hidden:true},el('div',{className:'rs-frame'},factValue));

  // --- the rows ---
  for (const [which,name,file] of ROWS) {
    const card=createCard({name,picture:file,className:`pinrow ${which}`,onclick() {
      sound('tap');active=which;refresh();
      if (pins[which]) map?.fly(pins[which],Math.max(15,map.centre().zoom));
    }});
    cards[which]={...card,name};
  }
  const places=el('div',{className:`rs-row of-${ROWS.length}`,role:'group','aria-label':heading},...ROWS.map(([which])=>cards[which].node));
  places.onkeydown=event=>{
    const on={ArrowRight:'target',ArrowLeft:'start'}[event.key];
    if (cards[on]) {event.preventDefault();cards[on].node.click();cards[on].node.focus();}
  };
  const h2=text=>el('h2',{textContent:text}),given=options.balls && options.waits?null:ball?.id ?? null;
  const balls=options.balls && offered()?createChoice({label:'Ball',options:BALLS,chosen:given,onPick(id) {tellBall(id);onBall(id);refresh();}}):null;
  if (options.balls && given) tellBall(given);
  const rows=[h2(heading),places,...(balls?[h2('Select a ball'),balls.node]:[]),...(disc?.rows ?? options.extra ?? [])];

  // --- pins ---
  /** One place: its card says which. */
  function label() {
    if (ROWS.length>1 || disc) return;
    const {node,caption,name}=cards.start;
    caption.textContent=pins.start?.name?.split(',')[0] || name;node.setAttribute('aria-label',caption.textContent);
  }
  function refresh() {
    const lacking=[];
    if (!disc) for (const [which] of ROWS) {
      const {node}=cards[which],p=pins[which];
      node.classList.toggle('set',Boolean(p));
      node.classList.toggle('next',ROWS.length>1 && active===which && !p);
      node.setAttribute('aria-pressed',String(Boolean(p)));
      label();
      map?.put(which,p);
      if (!p) lacking.push(places);
    }
    else if (!disc.ready) lacking.push(places);
    if (balls && !balls.value) lacking.push(balls.node);
    map?.aim(active);
    map?.link(pins.start,pins.target,journey?.path);
    if (plan) map?.area(journey?.area);
    if (foe && !held) map?.put('target',journey && {lat:journey.path[0][1],lon:journey.path[0][0]});
    const time=journey?.fact ?? journey?.summary?.match(/About [^·]*[^· ]/)?.[0] ?? '';
    factValue.textContent=time;fact.hidden=!time;
    if (time) map?.tag(fact,foe?{lat:journey.path[0][1],lon:journey.path[0][0]}:pins.target ?? pins.start);

    const both=target && pins.start && pins.target,d=both?metres(pins.start,pins.target):0;
    const apart=!both || d>=(plan?250:NEAREST) && d<=FARTHEST;
    if (!apart) {told=true;say(`Place the pins between ${distanceText(plan?250:NEAREST)} and ${distanceText(FARTHEST)} apart.`,true);}
    else if (told) {told=false;say('');}
    play.disabled=lacking.length>0 || !apart || Boolean(plan && !journey);
    play.classList.toggle('busy',Boolean(routing) || Boolean(disc?.busy));
    if (plan && apart && !lacking.length && !journey && !routing) findRoute();
    return lacking;
  }
  async function findRoute() {
    const mine=routing=new AbortController(),{from}=pins;
    play.classList.add('busy');say('');
    try {
      const found=await plan({...pins,signal:mine.signal});
      if (mine.signal.aborted) return;
      const first=!journey;
      routing=null;journey=found;
      if (found.name) {lookups.start?.abort();pins.start.name=found.name;}
      refresh();
      if (foe && first && !from) map?.frame([...found.path,...(found.area ?? []).flat()]);
      if (held && pins.from!==from) findRoute(); // it has moved on meanwhile
      else if (wanted) {wanted=false;start();}
    } catch (error) {
      if (mine.signal.aborted) return;
      routing=null;wanted=false;play.classList.remove('busy');play.disabled=true;say(error.message,true);
    }
  }
  /** The start of the way is dragged: its time and its line follow. done: it was let go of. */
  function pull(lat,lon,done) {
    if (!pins.start) return;
    pins.from={lat,lon};held=!done;
    if (done) {routing?.abort();routing=null;}
    if (!routing) findRoute();
  }
  function set(which,lat,lon) {
    if (!withinUsCoverage(lat,lon)) {
      clearTimeout(timer);query?.abort();lookup?.abort();close();
      refresh();say(outsideMessage,true);return;
    }
    lookups[which]?.abort();
    routing?.abort();routing=journey=null;
    if (which==='start') pins.from=null;
    const mine=lookups[which]=new AbortController(),pin=pins[which]={lat,lon,name:null};
    if (disc) {pins.start=null;disc.pick(pin);return;}
    if (target && which==='start' && !pins.target) active='target';
    say('');refresh();
    addressAt(lat,lon,mine.signal).then(p=>{
      if (mine.signal.aborted || pins[which]!==pin || !p?.name || pin.name) return;
      pin.name=p.name;label();
    },()=>{});
  }

  // --- search ---
  const input=el('input',{type:'text',id:'place',placeholder:words.find ?? (disc?'Course, park or city':plan?'Street, address or city':'Address, park or city'),autocomplete:'off',spellcheck:false,'aria-label':'Search for a place',role:'combobox','aria-expanded':'false','aria-controls':'found','aria-autocomplete':'list'});
  const list=el('ul',{className:'suggest',id:'found',role:'listbox',hidden:true});
  const go=el('button',{type:'submit','aria-label':'Find',innerHTML:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.2"/><path d="m14.6 14.6 6 6"/></svg>'});
  const form=el('form',{className:'find rs-frame'},go,input,list);
  const close=()=>{list.hidden=true;at=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');};
  const mark=k=>{
    at=k;
    [...list.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===k)));
    if (k>=0) {input.setAttribute('aria-activedescendant',`f${k}`);list.children[k].scrollIntoView({block:'nearest'});}
  };
  const choose=p=>{
    clearTimeout(timer);query?.abort();
    input.value=p.name;close();input.blur();say('');
    // Chosen before the map was there: as soon as it is, unless something else was asked for meanwhile.
    if (map) head(p);else mapping?.then(()=>{if (map && input.value===p.name) head(p);});
  };
  const head=p=>{
    if (disc && p.routes) {disc.pick(p);return;}
    disc?.clear();
    map?.fly(p,p.exact || !p.kind || p.kind==='house' || p.kind==='other'?16.2:p.kind==='street'?15.5:p.kind==='city' || p.kind==='locality'?13.4:14.5);
  };
  const show=(found,outside='')=>{
    list.dataset.notice=coverageNotice(outside);
    if (outside) say(list.dataset.notice,true);
    results=found;
    list.replaceChildren(...found.map((p,i)=>el('li',{id:`f${i}`,role:'option',onmousedown(e) {e.preventDefault();choose(p);},onmouseenter:()=>mark(i)},el('b',{textContent:p.title}),el('small',{textContent:resultDetail(p,outside)}))));
    list.hidden=!found.length;at=-1;
    input.setAttribute('aria-expanded',String(found.length>0));
  };
  input.oninput=()=>{
    clearTimeout(timer);query?.abort();lookup?.abort();
    const text=input.value.trim();
    results=[];
    if (list.dataset.notice) {say('');list.dataset.notice='';}
    if (text.length<3 || /^[-\d.,\s]+$/.test(text)) {close();return;}
    timer=setTimeout(async ()=>{
      const mine=query=new AbortController(),c=map?.centre();
      if (disc) {await disc.listed;if (mine.signal.aborted) return;}
      const local=disc?.search(text) ?? [];
      if (local.length) show(local);
      const take=({items,outside})=>{if (!mine.signal.aborted && document.activeElement===input) show([...local,...items],outside);};
      suggest(text,{signal:mine.signal,near:c && c.zoom>6?c:null,onMore:take}).then(take,error=>{if (!local.length && !mine.signal.aborted) {close();say(error.message,true);}});
    },200);
  };
  input.onblur=()=>setTimeout(close,120);
  input.onkeydown=event=>{
    if (event.key==='ArrowDown' || event.key==='ArrowUp') {
      event.preventDefault();
      if (list.hidden && results.length) show(results);
      if (results.length) mark((at+(event.key==='ArrowDown'?1:-1)+results.length+(at<0 && event.key==='ArrowUp'?1:0))%results.length);
    } else if (event.key==='Escape') close();
    else if (event.key==='Enter' && at>=0 && !list.hidden) {event.preventDefault();choose(results[at]);}
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    const text=input.value.trim();
    if (!text) {input.focus();return;}
    clearTimeout(timer);query?.abort();lookup?.abort();
    const mine=lookup=new AbortController();
    form.classList.add('busy');
    try {
      if (disc) {await disc.listed;if (mine.signal.aborted) return;}
      const local=disc?.search(text) ?? [];
      if (local.length) {show(local);input.focus();return;}
      const {items,outside,confirm}=await search(text,{signal:mine.signal});
      if (mine.signal.aborted) return;
      if (items.length===1 && !outside && !confirm) choose(items[0]);
      else {
        say(items.length?'':'Nothing found in the lower 48 states. Add the city and state.',!items.length);
        show(items,outside);
        input.focus();
      }
    } catch (error) {if (!mine.signal.aborted) say(error.message,true);}
    finally {if (lookup===mine) form.classList.remove('busy');}
  };

  // --- play ---
  const chosen=()=>({start:{...pins.start},target:target?{...pins.target}:null,...(new URLSearchParams(location.search).has('practice')?{practice:true}:{})});
  function start() {
    if (disc) {disc.start(onPlay);return;}
    const id=balls?.value;
    // Another ball than the game was made for: the page begins again with it and these pins, behind the same dark.
    if (id && made && id!==made) {
      root.classList.add('leaving','dark');
      setTimeout(()=>location.assign(addressOf(id,chosen())),reduced()?0:320);
      return;
    }
    // The game is still coming, or the way is still being looked for: it begins as soon as it is there.
    if (!onPlay || routing) {wanted=true;play.classList.add('busy');return;}
    onPlay(chosen(),journey?.route);
  }
  play.onclick=()=>{if (play.disabled) return;sound('open');start();};
  // A click on a Play that cannot be: the rows that still need a choice light up.
  const foot=el('div',{className:'rs-foot',onclick(event) {
    if (event.target!==foot) return;
    for (const row of refresh()) {row.classList.remove('ask');void row.offsetWidth;row.classList.add('ask');}
  }},play);

  const count=rows.filter(n=>n.tagName==='H2').length;
  const way=whole()?exitButton('Exit',()=>{sound('back');leave();}):null;
  const panel=el('div',{className:`rs-panel rows-${count}`},panelArt([446,666,782][count-1]),el('h1',{textContent:title}),way,...rows,foot);
  panel.onkeydown=event=>{
    const step={ArrowDown:1,ArrowUp:-1}[event.key];
    if (!step) return;
    const groups=[...panel.querySelectorAll('.rs-row,.rs-foot')],here=groups.findIndex(g=>g.contains(document.activeElement)),next=groups[here+step];
    const to=next?.querySelector('[tabindex="0"]') ?? next?.querySelector('button');
    if (!to || to.disabled) return;
    event.preventDefault();sound('tap');to.focus();
  };
  const mapBox=el('div',{className:'setup-map','aria-label':'Map'});
  const zoom=el('div',{className:'setup-zoom'},...[['Closer',1,'M12 6v12M6 12h12'],['Farther',-1,'M6 12h12']].map(([label,by,path])=>el('button',{type:'button',className:'rs-frame','aria-label':label,innerHTML:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`,onclick:()=>map?.zoom(by)})));
  const root=el('section',{className:'setup',hidden:true,'aria-label':title},mapBox,...shade(),el('div',{className:'setup-side'}),form,zoom,status,panel);
  takeWindow();
  document.body.append(root);

  function draw() {
    mapping ??= import('./setup-map.js').then(m=>m.createSetupMap({container:mapBox,panel,route:Boolean(plan),foe,onPick:(lat,lon)=>set(active,lat,lon),
      onMove:(which,lat,lon)=>foe && which==='target'?pull(lat,lon,true):set(which,lat,lon),onDrag:foe?(which,lat,lon)=>{if (which==='target') pull(lat,lon,false);}:null})).then(made=>{
      map=made;
      if (disc) disc.init({map,say,change:refresh,place(name) {
        const {node,caption}=cards.start;
        node.classList.toggle('set',Boolean(name));caption.textContent=name || cards.start.name;
      }}).then(()=>{if (input.value && document.activeElement===input) input.oninput();}); // typed before the list of courses was there
      refresh();
      if (pins.start) map.fly(pins.start,15.5,true);
    },error=>{mapping=null;say('The map could not load. Check the connection and reload.',true);console.warn(error);});
  }
  const setup={
    show(on) {
      clearTimeout(going);
      if (!on) {
        // The panel leaves to the right, and the dark with it.
        if (root.hidden || reduced()) {root.hidden=true;return;}
        root.classList.add('leaving');going=setTimeout(()=>{root.hidden=true;root.classList.remove('leaving');},AWAY);
        return;
      }
      root.classList.remove('leaving','dark');root.hidden=false;
      draw();
      requestAnimationFrame(()=>map?.resize());
      refresh();
    },
    say,set,
    pull:(lat,lon)=>pull(lat,lon,true),
    /** The way found, [lon,lat] from its start. */
    get path() {return journey?.path;},
    get map() {return map;},
    get pins() {return pins;},
    get ball() {return balls?.value ?? null;},
  };
  if (options.waits) kept={setup,adopt(game) {
    made=game.ball.id;onPlay=game.onPlay;
    if (wanted) {wanted=false;setTimeout(start);}
  }};
  // Sent here with a ball and its pins: straight into the game. The setup is there to come back to.
  const sent=options.balls && !options.waits?pinsFrom(location.hash):null;
  if (sent && Boolean(sent.target)===target) {
    Object.assign(pins,sent);if (target) active='target';
    history.replaceState(null,'',location.href.split('#')[0]);
    setTimeout(()=>onPlay(chosen()));
  } else setup.show(true);
  return setup;
}
