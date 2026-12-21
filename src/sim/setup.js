// The first screen: find a place, drop the two pins, play.
import {withinUsCoverage} from '../data/geography.js';
import {outsideMessage} from '../data/lower48.js';
import {addressAt,search,suggest,coverageNotice,resultDetail} from '../ui/places.js';
import {FARTHEST,NEAREST,distanceText} from './rules.js';
import {brand,el} from './dom.js';
import {creditsLink} from '../ui/dom.js';
import {grade} from './lie.js';

const metres=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lon-b.lon)*111320*Math.cos(a.lat*Math.PI/180));
const PINS=[['start','Start','Where you hit from'],['target','Target','What you aim at']];

/** target:false: one pin, the place itself; with plan as well, what is worked out from it is found before play. words, for a game
 *  of its own: {pin,hint,find,play,ask,wait}. */
export function createSetup({ball,onPlay,target=true,title='Pick your shot',plan=null,disc=null,words={}}) {
  const ROWS=plan && target?[['start','Start','Where the truck starts'],['target','Finish','Where the chase ends']]:target?PINS:[['start',words.pin ?? 'Place',words.hint ?? 'Where you throw from']];
  const pinName=()=>plan && active==='target'?'finish':active;
  let routing=null,journey=null;
  const pins={start:null,target:null},rows={},lookups={};
  let active='start',map=null,results=[],at=-1,timer=0,query=null,lookup=null;
  const status=el('p',{className:'status',role:'status'}),play=el('button',{type:'button',className:'btn primary play',disabled:true},el('span',{textContent:'Play'}));
  const input=el('input',{type:'text',id:'place',placeholder:'Golf course, stadium, park, address',autocomplete:'off',spellcheck:false,'aria-label':'Search for a place',role:'combobox','aria-expanded':'false','aria-controls':'found','aria-autocomplete':'list'});
  const list=el('ul',{className:'suggest',id:'found',role:'listbox',hidden:true}),go=el('button',{type:'submit',className:'btn'},el('span',{textContent:'Find'}));
  if (disc) {input.placeholder='Course, park, city or coordinates';play.firstChild.textContent='Start round';}
  if (plan) {input.placeholder='Street, address or city';play.firstChild.textContent='Start chase';}
  if (words.find) input.placeholder=words.find;
  if (words.play) play.firstChild.textContent=words.play;
  const form=el('form',{className:'find'},el('div',{className:'field'},input,list),go);
  const mapBox=el('div',{className:'map','aria-label':disc?'Course map. Choose a course or click open land to generate holes.':'Map. Click to drop the pins.'}),note=el('p',{className:'map-note'});
  const say=(text,bad=false)=>{status.textContent=text;status.className='status'+(bad?' bad':'');};
  const estimate=target && !plan?el('div',{className:'status',hidden:true}):null;
  const practice=estimate?el('input',{type:'checkbox'}):null;
  const practiceRow=practice?el('label',{className:'practice-line'},practice,
    el('span',{},el('b',{textContent:'Find a clear practice line'}),el('small',{textContent:'Try a short target near the start without moving your map pins.'}))):null;
  let survey=null;
  function describe() {
    if (!survey || !map || root.hidden) return;
    const info=map.survey(pins.start,pins.target);
    estimate.hidden=false;
    estimate.replaceChildren(`Map estimate · ${info?.start ?? 'Surface unknown'} · ${survey.grade}`,
      el('p',{className:info?.warning?'status bad':'status',textContent:info?.warning?`${info.warning}. Aim around it or move a pin.`:'Check the sight line at the start.'}));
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
      r.value.textContent=p?p.name ?? `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`:active===which?'Click the map to drop this pin':'Not set';
      map?.put(which,p);
    }
    map?.link(pins.start,pins.target,journey?.path);
    note.textContent=target?`Click the map to ${pins[active]?'move':'drop'} the ${pinName()} pin. Drag either pin to adjust it.`:'Click the map to drop the pin.';
    if (plan && !target) {
      play.disabled=!journey;
      if (!pins.start) say(words.ask);
      else if (journey) say(journey.summary);
      else if (!routing) findRoute();
      return;
    }
    const both=target && pins.start && pins.target,d=both?metres(pins.start,pins.target):0,close=d<(plan?250:NEAREST),far=d>FARTHEST;
    if (plan) {
      play.disabled=!journey;
      if (!both) say(pins.start?'Now drop the finish pin.':'Pick two streets. The truck will follow the road between them.');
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
    const mine=routing=new AbortController();
    say(words.wait ?? 'Finding a route on connected roads…');
    try {
      const found=await plan({...pins,signal:mine.signal});
      if (mine.signal.aborted) return;
      journey=found;
      refresh();
    } catch (error) {
      if (!mine.signal.aborted) say(error.message,true);
    } finally {if (routing===mine) routing=null;}
  }
  function set(which,lat,lon) {
    if (!withinUsCoverage(lat,lon)) {
      clearTimeout(timer);query?.abort();lookup?.abort();close();
      refresh();say(outsideMessage,true);return;
    }
    lookups[which]?.abort();
    routing?.abort();routing=journey=null;
    const mine=lookups[which]=new AbortController(),pin=pins[which]={lat,lon,name:null};
    if (disc) {disc.pick(pin);return;}
    if (target && which==='start' && !pins.target) active='target';
    refresh();
    if (!target) {if (!plan) say('');}
    else if (!pins.target) say(plan?'Now drop the finish pin.':'Now drop the target pin.');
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
    say(target?`Click the map to drop the ${pinName()} pin.`:'Click the map to drop the pin.');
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

  const root=el('section',{className:'sheet setup'},
    el('div',{className:'sheet-main'},brand(),
      el('div',{},el('p',{className:'kicker',textContent:ball.name}),el('h1',{textContent:title})),
      form,disc?.panel ?? el('div',{className:'pins',role:'group','aria-label':'Pins'},...ROWS.map(([which])=>rows[which].row)),estimate?el('div',{},status,estimate,practiceRow):status,play,creditsLink()),
    el('div',{className:'sheet-side'},mapBox,note));
  if (ball.id==='frisbee') {
    const mode=el('div',{className:'disc-tabs'});
    for (const [key,label] of [['','Target practice'],['disc-golf','Disc golf']]) {
      const url=new URL(location.href);
      url.searchParams.set('projectile','frisbee');
      if (key) url.searchParams.set('mode',key);else url.searchParams.delete('mode');
      mode.append(el('a',{href:url.href,textContent:label,'aria-current':Boolean(key)===Boolean(disc)?'page':'false'}));
    }
    root.querySelector('.brand').after(mode);
    root.classList.add('frisbee-setup');
  }
  document.body.append(root);
  import('./setup-map.js').then(m=>m.createSetupMap({container:mapBox,route:Boolean(plan),onIdle:estimate?describe:null,onPick:(lat,lon)=>set(active,lat,lon),onMove:set,onNear:()=>say(target?`Zooming in. Click again to drop the ${pinName()} pin.`:'Zooming in. Click again to drop the pin.')})).then(made=>{map=made;disc?.init({map,say,note,play});refresh();},
    error=>{note.textContent='The map could not load. Check the connection and reload.';console.warn(error);});
  refresh();
  if (disc) say('Select a course or drop a pin to create a round.');
  else if (!plan) say(target?'Find a place, then drop the start pin and the target pin.':'Find a place, then drop a pin on it.');
  return {
    show(on) {
      root.hidden=!on;
      if (!on) return;
      requestAnimationFrame(()=>map?.resize());
      refresh();
    },
    say,set,
    get map() {return map;},
    get pins() {return pins;},
  };
}
