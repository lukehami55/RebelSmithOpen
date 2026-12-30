// The first screen: find a place, drop the two pins, play.
import {withinUsCoverage} from '../data/geography.js';
import {outsideMessage} from '../data/lower48.js';
import {addressAt,search,suggest,coverageNotice,resultDetail} from '../ui/places.js';
import {FARTHEST,NEAREST,distanceText} from './rules.js';
import './setup.css';
import {brand,el,exitButton,picture} from './dom.js';
import {leave,takeWindow,whole} from './link.js';
import {grade} from './lie.js';

const metres=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lon-b.lon)*111320*Math.cos(a.lat*Math.PI/180));
const PINS=[['start','Start','Where you hit from'],['target','Target','What you aim at']];

/** target:false: one pin, the place itself; with plan as well, what is worked out from it is found before play. words, for a game
 *  of its own: {pin,hint,find,play,ask,wait,note,fact,drag}. A plan may say what is meant by the pin: {path,summary,area: rings,name}, and
 *  its own fact for the panel. foe: the plan's path starts at a pin of its own, which can be dragged: the plan is asked again with
 *  from {lat,lon}, while it moves too. title: the game; heading: what to do here; extra: nodes between the pins and Play;
 *  tabs: the frisbee's two games, in a browser (the launcher has cards for them). */
export function createSetup({ball,onPlay,target=true,title,heading='Select a start and a target',plan=null,disc=null,foe=false,extra=[],tabs=false,words={}}) {
  const ROWS=plan && target?[['start','Start','Where the truck starts'],['target','Finish','Where the chase ends']]:target?PINS:[['start',words.pin ?? 'Place',words.hint ?? 'Where you throw from']];
  const pinName=()=>plan && active==='target'?'finish':active;
  let routing=null,journey=null,held=false,dragged=false;
  const pins={start:null,target:null,from:null},rows={},lookups={};
  let active='start',map=null,results=[],at=-1,timer=0,query=null,lookup=null;
  const status=el('p',{className:'status',role:'status'}),play=el('button',{type:'button',className:'rs-play play',disabled:true},el('span',{textContent:'Play'}));
  const input=el('input',{type:'text',id:'place',placeholder:'Golf course, stadium, park, address',autocomplete:'off',spellcheck:false,'aria-label':'Search for a place',role:'combobox','aria-expanded':'false','aria-controls':'found','aria-autocomplete':'list'});
  const list=el('ul',{className:'suggest',id:'found',role:'listbox',hidden:true}),go=el('button',{type:'submit',className:'btn'},el('span',{textContent:'Find'}));
  if (disc) input.placeholder='Course, park, city or coordinates';
  if (plan) input.placeholder='Street, address or city';
  if (words.find) input.placeholder=words.find;
  if (words.play) play.firstChild.textContent=words.play;
  const form=el('form',{className:'find'},el('div',{className:'field'},input,list),go);
  const mapBox=el('div',{className:'setup-map','aria-label':disc?'Course map. Choose a course or click open land to generate holes.':'Map. Click to drop the pins.'}),note=el('p',{className:'setup-note'});
  const factValue=words.fact?el('b'):null,fact=factValue?el('div',{className:'setup-fact'},el('h2',{textContent:words.fact}),factValue):null;
  const say=(text,bad=false)=>{status.textContent=text;status.className='status'+(bad?' bad':'');};
  const estimate=target && !plan?el('div',{className:'status',hidden:true}):null;
  const practice=estimate?el('input',{type:'checkbox'}):null;
  const practiceRow=practice?el('label',{className:'practice-line'},practice,
    el('b',{textContent:'Find a clear practice line'})):null;
  if (practiceRow) practiceRow.title='Try a short target near the start without moving your map pins.';
  let survey=null;
  function describe() {
    if (!survey || !map || root.hidden) return;
    const info=map.survey(pins.start,pins.target);
    estimate.hidden=false;
    estimate.replaceChildren([info?.start,survey.grade].filter(Boolean).join(' · '),info?.warning?el('p',{className:'status bad',textContent:`${info.warning}. Aim around it or move a pin.`}):'');
  }
  function preview(d,valid) {
    survey?.request.abort();
    survey=null;estimate.hidden=true;
    if (!valid) return;
    const a=pins.start,b=pins.target,mine=survey={...pins,request:new AbortController(),grade:'Checking grade…'};
    describe();
    // Reuse the horizon's coarse heights. A slow or unavailable survey never holds up Play.
    import('../data/terrarium.js').then(m=>m.terrariumHeights([a.lon,a.lat,b.lon,b.lat],14,mine.request.signal)).then(h=>{
      mine.grade=grade(h[1]-h[0],d);
    },()=>{mine.grade='Grade unknown';}).then(()=>{if (survey===mine) describe();});
  }

  // --- pins ---
  function refresh() {
    if (disc) return;
    for (const [which] of ROWS) {
      const r=rows[which],p=pins[which];
      r.row.setAttribute('aria-pressed',String(active===which));
      r.row.classList.toggle('set',Boolean(p));
      r.value.textContent=p?p.name ?? `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`:'Not set';
      map?.put(which,p);
    }
    map?.link(pins.start,pins.target,journey?.path);
    if (plan) map?.area(journey?.area);
    // Only what is still to be done.
    note.textContent=pins[active]?foe && journey && !dragged?words.drag:'':target?`Click the map to drop the ${pinName()} pin`:words.note ?? 'Click the map to drop the pin';
    if (plan && !target) {
      play.disabled=!journey || Boolean(routing);
      if (foe && !held) map?.put('target',journey && {lat:journey.path[0][1],lon:journey.path[0][0]});
      if (fact) {factValue.textContent=journey?.fact ?? (routing?'…':'–');factValue.className=journey?'':'none';}
      if (!pins.start) say(words.ask);
      else if (journey) say(journey.summary);
      else if (!routing) findRoute();
      return;
    }
    const both=target && pins.start && pins.target,d=both?metres(pins.start,pins.target):0,close=d<(plan?250:NEAREST),far=d>FARTHEST;
    if (plan) {
      play.disabled=!journey;
      if (!both) say('');
      else if (close || far) say(`Place the pins between ${distanceText(250)} and ${distanceText(FARTHEST)} apart.`,true);
      else if (journey) say(journey.summary);
      else if (!routing) findRoute();
      return;
    }
    play.disabled=target?!both || close || far:!pins.start;
    if (estimate && (survey?.start!==pins.start || survey?.target!==pins.target)) preview(d,!play.disabled);
    if (both) say(close?'The target is too close. Move one of the pins.':far?`The target is ${distanceText(d)} away. Keep it within ${distanceText(FARTHEST)}.`:`${distanceText(d)} to the target.`,close || far);
  }
  async function findRoute() {
    const mine=routing=new AbortController(),{from}=pins;
    say(words.wait ?? 'Finding a route on connected roads…');
    if (fact && !journey) factValue.textContent='…';
    play.disabled=true;
    try {
      const found=await plan({...pins,signal:mine.signal});
      if (mine.signal.aborted) return;
      const first=!journey;
      routing=null;journey=found;
      if (found.name) {lookups.start?.abort();pins.start.name=found.name;}
      refresh();
      if (foe && first && !from) map?.frame([...found.path,...(found.area ?? []).flat()]);
      if (held && pins.from!==from) findRoute(); // it has moved on meanwhile
    } catch (error) {
      if (mine.signal.aborted) return;
      routing=null;say(error.message,true);
      if (fact && !journey) {factValue.textContent='–';factValue.className='none';}
    }
  }
  /** The start of the way is dragged: its time and its line follow. done: it was let go of. */
  function pull(lat,lon,done) {
    if (!pins.start) return;
    pins.from={lat,lon};held=!done;dragged=true;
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
    if (disc) {disc.pick(pin);return;}
    if (target && which==='start' && !pins.target) active='target';
    refresh();
    if (!target) {if (!plan) say('');}
    else if (!pins.target) say('');
    addressAt(lat,lon,mine.signal).then(p=>{
      if (mine.signal.aborted || pins[which]!==pin || !p?.name) return;
      pin.name=p.name;
      rows[which].value.textContent=p.name;
    },()=>{});
  }
  for (const [which,label,hint] of ROWS) {
    const value=el('small'),row=el('button',{type:'button',className:`pinrow ${which}`,title:hint,onclick() {active=which;refresh();if (pins[which]) map?.fly(pins[which],Math.max(15,map.centre().zoom));}},el('i'),el('span',{},el('b',{textContent:label}),value));
    rows[which]={row,value};
  }

  // --- search ---
  const close=()=>{list.hidden=true;at=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');};
  const mark=k=>{
    at=k;
    [...list.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===k)));
    if (k>=0) {input.setAttribute('aria-activedescendant',`f${k}`);list.children[k].scrollIntoView({block:'nearest'});}
  };
  const choose=p=>{
    clearTimeout(timer);query?.abort();
    input.value=p.name;close();if (disc) input.blur();
    if (disc && p.routes) {disc.pick(p);return;}
    disc?.clear();
    map?.fly(p,p.exact || !p.kind || p.kind==='house' || p.kind==='other'?16.2:p.kind==='street'?15.5:p.kind==='city' || p.kind==='locality'?13.4:14.5);
    say('');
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
    timer=setTimeout(()=>{
      const mine=query=new AbortController(),c=map?.centre();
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
    go.disabled=true;say('Looking it up');
    try {
      const local=disc?.search(text) ?? [];
      if (local.length) {show(local);input.focus();say('Select a course to preview the round.');return;}
      const {items,outside,confirm}=await search(text,{signal:mine.signal});
      if (mine.signal.aborted) return;
      if (items.length===1 && !outside && !confirm) choose(items[0]);
      else {
        say(items.length?'Pick one.':'Nothing found in the lower 48 states. Add the city and state.',!items.length);
        show(items,outside);
        input.focus();
      }
    } catch (error) {if (!mine.signal.aborted) say(error.message,true);}
    finally {if (lookup===mine) go.disabled=false;}
  };
  play.onclick=()=>{if (disc) {disc.start(onPlay);return;}if (!play.disabled) onPlay({start:{...pins.start},target:target?{...pins.target}:null,...(practice?.checked?{practice:true}:{})},journey?.route);};

  // One header, whoever shows the page: the launcher's own when it keeps one, and then no logo and no way out here.
  const header=el('header',{},el('h1',{textContent:title}),picture('0 0 670 78','rs-rule','<path d="M24 74H512L556 2H668"/>'),whole()?exitButton('Exit',leave):null);
  header.style.setProperty('--size',Math.min(48,Math.floor(470/(.42*title.length))));
  const panel=el('div',{className:'rs-panel'},el('div',{className:'rs-inner'},header,el('h2',{textContent:heading}),
    form,disc?.panel ?? el('div',{className:'pins',role:'group','aria-label':'Pins'},...ROWS.map(([which])=>rows[which].row)),...extra,fact,estimate?el('div',{},status,estimate,practiceRow):status,play));
  const hosted=Boolean(globalThis.chrome?.webview),logo=hosted?null:brand().firstElementChild;
  if (logo) logo.className='setup-logo';
  const root=el('section',{className:'setup','aria-label':`${title} setup`},mapBox,logo,note,panel);
  takeWindow();
  if (tabs && !hosted) {
    const mode=el('div',{className:'disc-tabs'});
    for (const [key,label] of [['','Target practice'],['disc-golf','Disc golf']]) {
      const url=new URL(location.href);
      url.searchParams.set('projectile','frisbee');
      if (key) url.searchParams.set('mode',key);else url.searchParams.delete('mode');
      mode.append(el('a',{href:url.href,textContent:label,'aria-current':Boolean(key)===Boolean(disc)?'page':'false'}));
    }
    header.after(mode);
  }
  document.body.append(root);
  import('./setup-map.js').then(m=>m.createSetupMap({container:mapBox,panel,route:Boolean(plan),foe,onIdle:estimate?describe:null,onPick:(lat,lon)=>set(active,lat,lon),onMove:(which,lat,lon)=>foe && which==='target'?pull(lat,lon,true):set(which,lat,lon),onDrag:foe?(which,lat,lon)=>{if (which==='target') pull(lat,lon,false);}:null,onNear:()=>say(target?`Zooming in. Click again to drop the ${pinName()} pin.`:words.near ?? 'Zooming in. Click again to drop the pin.')})).then(made=>{map=made;disc?.init({map,say,note,play});refresh();},
    error=>{note.textContent='The map could not load. Check the connection and reload.';console.warn(error);});
  refresh();
  return {
    show(on) {
      root.hidden=!on;
      if (!on) return;
      requestAnimationFrame(()=>map?.resize());
      refresh();
    },
    say,set,
    pull:(lat,lon)=>pull(lat,lon,true),
    /** The way found, [lon,lat] from its start. */
    get path() {return journey?.path;},
    get map() {return map;},
    get pins() {return pins;},
  };
}
